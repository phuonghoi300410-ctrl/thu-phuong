#!/usr/bin/env node
// Khung Xây dựng — tạo phòng ban & kết nối bot Zalo / Telegram cho doanh nghiệp. Chạy local, không phụ thuộc thư viện.
import './lib/env.mjs'; // phải đứng đầu
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { DEPARTMENT_TEMPLATES, DEFAULT_HANDOFF } from './lib/departments.mjs';
import { load, save, uid } from './lib/store.mjs';
import * as conn from './lib/connectors.mjs';
import { exportProfiles } from './lib/agents.mjs';
import { ChatQueue, classifyError } from './lib/gateway.mjs';
import { aiAnswer, engineInfo, docsFor, docsFolder } from './lib/ai.mjs';
import { matchFaq, suggestDepartment, isGreeting, parseFaq, faqToText, withinHours } from './lib/text.mjs';

const PORT = Number(process.env.PORT || 4747);
const HOST = '127.0.0.1'; // chỉ máy chị truy cập được — token bot nằm ở đây
const PUB = path.join(path.dirname(fileURLToPath(import.meta.url)), 'public');
const db = load();
db.conversations ||= []; db.settings ||= { paused: false };
for (const d of db.departments) { const t = DEPARTMENT_TEMPLATES.find((x) => x.key === d.key); // dữ liệu cũ: bổ sung trường mới
  if (t) { d.routeWords ??= t.routeWords; d.slaMinutes ??= t.slaMinutes; } }
const DEFAULT_HOURS = { enabled: false, start: '08:00', end: '17:30', days: [1, 2, 3, 4, 5, 6],
  afterHoursMessage: 'Dạ, hiện {{company}} đang ngoài giờ làm việc. Em đã ghi nhận tin nhắn của bạn và sẽ phản hồi ngay khi vào giờ làm việc ạ.' };
const channels = new Map(); // botId -> kênh đang chạy { stop, send, typing }
const queue = new ChatQueue();
const status = new Map(); // botId -> { running, error }

const mask = (t) => (t.length > 10 ? t.slice(0, 4) + '…' + t.slice(-4) : '••••');
const pub = (b) => ({ id: b.id, platform: b.platform, label: b.label, departmentId: b.departmentId, info: b.info,
  autoReply: b.autoReply, mode: b.mode || 'public', allowed: b.allowed || [], pending: b.pending || [],
  token: mask(b.token), ...(status.get(b.id) || { running: false }) });
const render = (s, d) => s.replaceAll('{{company}}', db.company?.name || 'công ty').replaceAll('{{department}}', d?.name || '');

// ---- Hộp thư hội thoại (học từ Hòm thư bot của Javis OS: tiếp quản / trả lại bot / chưa đọc / cần trả lời) ----
const convId = (botId, chatId) => `${botId}:${chatId}`;
function getConv(bot, m) {
  let c = db.conversations.find((x) => x.id === convId(bot.id, m.chatId));
  if (!c) {
    c = { id: convId(bot.id, m.chatId), botId: bot.id, chatId: m.chatId, chatType: m.chatType, platform: bot.platform, name: m.from,
      departmentId: bot.departmentId, mode: 'auto', unread: 0, needsHuman: false, waitingSince: null, handoffSent: false,
      tags: [], note: '', done: false, createdAt: Date.now(), lastAt: Date.now(), messages: [] };
    db.conversations.push(c);
  }
  if (m.from && m.from !== c.name && !c.nameLocked) c.name = m.from;
  return c;
}
function addMsg(c, who, text, extra = {}) {
  c.messages.push({ at: Date.now(), who, text, ...extra }); c.lastAt = Date.now();
  const cap = c.chatType === 'group' ? 100 : 300; // nhóm chỉ giữ 100 tin gần nhất
  if (c.messages.length > cap) c.messages.splice(0, c.messages.length - cap);
}
const sla = (c) => (db.departments.find((d) => d.id === c.departmentId)?.slaMinutes ?? 120) * 60000;
const overdue = (c) => !!(c.waitingSince && !c.done && Date.now() - c.waitingSince > sla(c));
const sumConv = (c) => { const { messages, ...r } = c; const last = messages.at(-1);
  return { ...r, last: last && { who: last.who, text: last.text.slice(0, 80), at: last.at }, overdue: overdue(c), count: messages.length }; };

// Hỏi AI theo tài liệu của phòng. Lỗi hay ngoài tài liệu → null, Khung Xây dựng đi tiếp đường chuyển người (không bịa).
async function tryAi(dep, c, text) {
  try {
    const r = await aiAnswer({ dept: dep, company: db.company?.name || 'công ty', history: c.messages.slice(0, -1), text });
    if (!r.answer) addMsg(c, 'system', `AI không trả lời: ${r.reason}`);
    return r.answer;
  } catch (e) { addMsg(c, 'system', `AI lỗi: ${e.message}`); return null; }
}

async function botSay(ch, c, text, who = 'bot') { await ch.send(c.chatId, text); addMsg(c, who, text); }

// Một tin đến từ kênh (đã chuẩn hoá). Luật an toàn: nhóm chỉ trả lời khi được gọi; chế độ ghép nối chỉ nhận người được cho phép.
async function handleMessage(bot, m) {
  const ch = channels.get(bot.id);
  const dept = db.departments.find((d) => d.id === bot.departmentId);
  if (m.chatType === 'group' && !m.addressed) return; // trong nhóm: im khi không ai gọi bot
  if ((bot.mode || 'public') === 'pairing' && !(bot.allowed || []).includes(m.chatId)) {
    bot.pending ||= [];
    if (!bot.pending.some((x) => x.chatId === m.chatId)) {
      const p = { chatId: m.chatId, name: m.from, code: String(1000 + Math.floor(Math.random() * 9000)), at: Date.now() }; bot.pending.push(p);
      try { await ch?.send(m.chatId, `Mã ghép nối của bạn: ${p.code}. Hãy đọc mã này cho quản trị viên để được cho phép.`); } catch {}
    }
    return save();
  }
  const c = getConv(bot, m);
  const dep = db.departments.find((d) => d.id === c.departmentId) || dept;
  c.done = false; c.unread++;
  if (m.unsupported) { addMsg(c, 'customer', '[tin không hỗ trợ: nền tảng không chuyển nội dung]'); return save(); }
  addMsg(c, 'customer', m.text);
  c.waitingSince ||= Date.now();
  const sug = suggestDepartment(db.departments, c.departmentId, m.text); c.suggestDepartmentId = sug?.id || null;
  const silent = db.settings.paused || c.mode === 'human' || !bot.autoReply || !dep || m.text === '';
  if (silent) { c.needsHuman = true; return save(); }
  ch?.typing(m.chatId).catch(() => {});
  let ai;
  try {
    const faq = matchFaq(dep, m.text);
    const fresh = !c.messages.some((x) => x.who !== 'customer' && Date.now() - x.at < 12 * 3600e3);
    if (faq) { await botSay(ch, c, render(faq.answer, dep)); c.waitingSince = null; c.needsHuman = false; c.handoffSent = false; }
    else if (isGreeting(m.text)) { await botSay(ch, c, render(dep.autoReply, dep)); c.waitingSince = null; c.needsHuman = false; }
    else if (dep.aiEnabled && (ai = await tryAi(dep, c, m.text))) {
      await botSay(ch, c, ai, 'bot'); c.messages.at(-1).ai = true; c.waitingSince = null; c.needsHuman = false; c.handoffSent = false;
    }
    else {
      // Không có đáp án chắc chắn → không bịa: báo đã chuyển người, đánh dấu "cần trả lời" và đếm giờ phản hồi.
      c.needsHuman = true;
      if (!c.handoffSent) {
        const out = !withinHours(db.company?.hours);
        const msg = out ? (db.company.hours.afterHoursMessage || DEFAULT_HOURS.afterHoursMessage) : (dep.handoffReply || DEFAULT_HANDOFF);
        if (fresh && !out) await botSay(ch, c, render(dep.autoReply, dep));
        await botSay(ch, c, render(msg, dep)); c.handoffSent = true;
      }
    }
  } catch (e) { addMsg(c, 'system', `Lỗi gửi: ${e.message}`); c.needsHuman = true; }
  save();
}

function run(bot) {
  stop(bot.id);
  status.set(bot.id, { running: true, state: 'starting' });
  const ch = conn.createChannel(bot, {
    onStatus: ({ state, error, kind }) => status.set(bot.id, { running: true, state, error, kind }),
    onMessage: (m) => queue.run(`${bot.id}:${m.chatId}`, () => handleMessage(bot, m)),
    onLog: (t) => console.error(t),
  });
  channels.set(bot.id, ch);
}
function stop(id) { channels.get(id)?.stop(); channels.delete(id); status.set(id, { running: false }); }

const routes = {
  'GET /api/state': () => ({ company: db.company, settings: db.settings, departments: db.departments.map((d) => ({ ...d, faqText: faqToText(d.faq), docsChars: docsFor(d).length, docsFolder: docsFolder(d) })),
    bots: db.bots.map(pub), conversations: db.conversations.slice().sort((a, b) => b.lastAt - a.lastAt).slice(0, 300).map(sumConv),
    templates: DEPARTMENT_TEMPLATES, ai: engineInfo() }),
  // Thử hỏi AI của một phòng ngay trong Khung Xây dựng, không gửi gì ra Zalo/Telegram.
  'POST /api/departments/:id/ask': async ({ text }, { id }) => {
    const d = need(db.departments, id);
    if (!text?.trim()) throw httpErr(400, 'Chưa nhập câu hỏi');
    const faq = matchFaq(d, text);
    if (faq) return { source: 'faq', answer: render(faq.answer, d) };
    try { const r = await aiAnswer({ dept: d, company: db.company?.name || 'công ty', text: text.trim() });
      return r.answer ? { source: 'ai', answer: r.answer } : { source: 'handoff', answer: render(d.handoffReply || DEFAULT_HANDOFF, d), reason: r.reason }; }
    catch (e) { throw httpErr(502, 'AI lỗi: ' + e.message); }
  },
  'GET /api/conversations/:id': (_, { id }) => need(db.conversations, decodeURIComponent(id)),
  'POST /api/settings': ({ paused, hours }) => {
    if (paused !== undefined) db.settings.paused = !!paused;
    if (hours && db.company) db.company.hours = { ...DEFAULT_HOURS, ...db.company.hours, ...hours };
    save(); return { settings: db.settings, hours: db.company?.hours };
  },
  'POST /api/conversations/:id/read': (_, { id }) => { const c = need(db.conversations, decodeURIComponent(id)); c.unread = 0; save(); return { ok: true }; },
  // Tiếp quản: bot im với khách này cho tới khi trả lại. Gửi tin tay cũng là tiếp quản.
  'POST /api/conversations/:id/mode': ({ mode }, { id }) => {
    const c = need(db.conversations, decodeURIComponent(id));
    if (!['auto', 'human'].includes(mode)) throw httpErr(400, 'mode phải là auto hoặc human');
    c.mode = mode; if (mode === 'auto') c.handoffSent = false; save(); return sumConv(c);
  },
  'POST /api/conversations/:id/reply': async ({ text }, { id }) => {
    const c = need(db.conversations, decodeURIComponent(id));
    if (!text?.trim()) throw httpErr(400, 'Chưa nhập nội dung');
    const ch = channels.get(c.botId); if (!ch) throw httpErr(409, 'Bot đang dừng, hãy bật bot trước');
    try { await ch.send(c.chatId, text.trim()); } catch (e) { throw httpErr(502, e.message); }
    addMsg(c, 'staff', text.trim()); c.mode = 'human'; c.unread = 0; c.waitingSince = null; c.needsHuman = false; c.handoffSent = false; c.suggestDepartmentId = null;
    save(); return sumConv(c);
  },
  'POST /api/conversations/:id/transfer': async ({ departmentId, notify }, { id }) => {
    const c = need(db.conversations, decodeURIComponent(id)); const to = need(db.departments, departmentId);
    const from = db.departments.find((d) => d.id === c.departmentId);
    c.departmentId = to.id; c.suggestDepartmentId = null; c.needsHuman = true; c.waitingSince ||= Date.now(); c.handoffSent = true;
    addMsg(c, 'system', `Chuyển từ ${from?.name ?? '?'} sang ${to.name}`);
    if (notify !== false) { try { await channels.get(c.botId)?.send(c.chatId, render(`Dạ, em đã chuyển bạn sang bộ phận ${to.name} {{company}} để hỗ trợ nhanh hơn ạ.`, to)); addMsg(c, 'bot', `Đã báo khách chuyển sang ${to.name}`); } catch {} }
    save(); return sumConv(c);
  },
  'PATCH /api/conversations/:id': ({ tags, note, name, done }, { id }) => {
    const c = need(db.conversations, decodeURIComponent(id));
    if (Array.isArray(tags)) c.tags = [...new Set(tags.map((t) => String(t).trim()).filter(Boolean))].slice(0, 20);
    if (typeof note === 'string') c.note = note.slice(0, 2000);
    if (typeof name === 'string' && name.trim()) { c.name = name.trim().slice(0, 80); c.nameLocked = true; }
    if (done !== undefined) { c.done = !!done; if (c.done) { c.waitingSince = null; c.needsHuman = false; c.unread = 0; } }
    save(); return sumConv(c);
  },
  // Báo cáo theo phòng ban: việc đang chờ, quá hạn phản hồi, tin hôm nay.
  'GET /api/report': () => {
    const t0 = new Date(); t0.setHours(0, 0, 0, 0);
    return { at: Date.now(), departments: db.departments.map((d) => {
      const cs = db.conversations.filter((c) => c.departmentId === d.id);
      const waiting = cs.filter((c) => c.waitingSince && !c.done);
      return { id: d.id, name: d.name, slaMinutes: d.slaMinutes ?? 120, conversations: cs.length, waiting: waiting.length,
        overdue: waiting.filter(overdue).length, oldestWaitMin: waiting.length ? Math.round((Date.now() - Math.min(...waiting.map((c) => c.waitingSince))) / 60000) : 0,
        customerMsgsToday: cs.reduce((n, c) => n + c.messages.filter((m) => m.who === 'customer' && m.at >= t0).length, 0),
        botRepliesToday: cs.reduce((n, c) => n + c.messages.filter((m) => m.who === 'bot' && m.at >= t0).length, 0) };
    }) };
  },
  'GET /api/customers.csv': () => {
    const q = (v) => `"${String(v ?? '').replaceAll('"', '""')}"`;
    const rows = [['Tên', 'Kênh', 'Phòng ban', 'Thẻ', 'Ghi chú', 'Tin cuối', 'Cần trả lời', 'Tạo lúc'].map(q).join(',')].concat(
      db.conversations.filter((c) => c.chatType !== 'group').map((c) => [c.name, c.platform, db.departments.find((d) => d.id === c.departmentId)?.name, c.tags.join('; '),
        c.note, new Date(c.lastAt).toISOString(), c.needsHuman ? 'có' : '', new Date(c.createdAt).toISOString()].map(q).join(',')));
    return { __csv: '\ufeff' + rows.join('\n') };
  },

  // Tạo doanh nghiệp + áp bộ phòng ban (mặc định: nhóm core).
  'POST /api/company': ({ name, keys }) => {
    if (!name?.trim()) throw httpErr(400, 'Thiếu tên doanh nghiệp');
    db.company = { name: name.trim(), createdAt: Date.now(), hours: { ...DEFAULT_HOURS } };
    const want = keys ?? DEPARTMENT_TEMPLATES.filter((t) => t.core).map((t) => t.key);
    for (const t of DEPARTMENT_TEMPLATES.filter((t) => want.includes(t.key)))
      if (!db.departments.some((d) => d.key === t.key)) db.departments.push({ id: uid(), ...t });
    save(); return { ok: true };
  },
  'POST /api/departments': ({ name, description, autoReply, key }) => {
    const t = DEPARTMENT_TEMPLATES.find((x) => x.key === key);
    if (!t && !name?.trim()) throw httpErr(400, 'Thiếu tên phòng ban');
    const d = t ? { id: uid(), ...t } : { id: uid(), key: 'custom-' + uid(), name: name.trim(), core: false, icon: '🏢',
      description: description || '', functions: [], autoReply: autoReply || 'Xin chào, đây là {{department}} {{company}}.' };
    db.departments.push(d); save(); return d;
  },
  'PATCH /api/departments/:id': ({ autoReply, name, description, faqText, slaMinutes, handoffReply, routeWords, docs, aiEnabled }, { id }) => {
    const d = need(db.departments, id);
    if (typeof docs === 'string') d.docs = docs.slice(0, 60000);
    if (aiEnabled !== undefined) d.aiEnabled = !!aiEnabled;
    if (typeof faqText === 'string') d.faq = parseFaq(faqText);
    if (Number.isFinite(slaMinutes) && slaMinutes >= 5) d.slaMinutes = Math.round(slaMinutes);
    if (typeof handoffReply === 'string') d.handoffReply = handoffReply;
    if (Array.isArray(routeWords)) d.routeWords = routeWords.map((w) => String(w).trim()).filter(Boolean);
    if (typeof autoReply === 'string') d.autoReply = autoReply;
    if (name?.trim()) d.name = name.trim();
    if (typeof description === 'string') d.description = description;
    save(); return d;
  },
  'DELETE /api/departments/:id': (_, { id }) => {
    need(db.departments, id);
    for (const b of db.bots.filter((b) => b.departmentId === id)) stop(b.id);
    db.bots = db.bots.filter((b) => b.departmentId !== id);
    db.departments = db.departments.filter((d) => d.id !== id); save(); return { ok: true };
  },

  // Kết nối bot: kiểm tra token với nền tảng → lưu → bật nhận tin.
  'POST /api/bots': async ({ platform, token, departmentId, label }) => {
    if (!['zalo', 'telegram'].includes(platform)) throw httpErr(400, 'platform phải là zalo hoặc telegram');
    need(db.departments, departmentId);
    token = String(token || '').trim();
    if (!token) throw httpErr(400, 'Thiếu token bot');
    let info;
    try { info = await conn.verify(platform, token); }
    catch (e) { throw httpErr(400, `${platform === 'zalo' ? 'Zalo' : 'Telegram'}: ${classifyError({ code: e.code, description: e.message, network: e.network }).message}`); }
    const dup = db.bots.find((b) => b.platform === platform && b.info?.id === info.id);
    if (dup) throw httpErr(409, `Bot này đã được kết nối (phòng ${db.departments.find((d) => d.id === dup.departmentId)?.name}). Mỗi token chỉ chạy ở một nơi, nếu không sẽ bị lỗi 409.`);
    const bot = { id: uid(), platform, token, departmentId, label: label?.trim() || info.name, info, autoReply: true, mode: 'public', allowed: [], pending: [] };
    db.bots.push(bot); save(); run(bot); return pub(bot);
  },
  'POST /api/bots/:id/toggle': ({ run: on }, { id }) => { const b = need(db.bots, id); on ? run(b) : stop(id); return pub(b); },
  'PATCH /api/bots/:id': ({ autoReply, mode }, { id }) => {
    const b = need(db.bots, id);
    if (autoReply !== undefined) b.autoReply = !!autoReply;
    if (mode) { if (!['public', 'pairing'].includes(mode)) throw httpErr(400, 'mode phải là public hoặc pairing'); b.mode = mode; }
    save(); return pub(b);
  },
  // Ghép nối: người lạ nhắn bot ở chế độ pairing nhận mã 4 số; quản trị cho phép / từ chối ở đây.
  'POST /api/bots/:id/pairing': ({ chatId, allow }, { id }) => {
    const b = need(db.bots, id);
    b.pending = (b.pending || []).filter((p) => p.chatId !== chatId);
    if (allow) b.allowed = [...new Set([...(b.allowed || []), String(chatId)])];
    save(); return pub(b);
  },
  'DELETE /api/bots/:id': (_, { id }) => { need(db.bots, id); stop(id); db.bots = db.bots.filter((b) => b.id !== id); save(); return { ok: true }; },
  // Xuất hồ sơ vai từng phòng ban ra file .md (mặc định khung-xay-dung/agents/).
  'POST /api/export-profiles': ({ dir, overwrite }) => {
    if (!db.company) throw httpErr(400, 'Chưa tạo doanh nghiệp');
    try { return exportProfiles(dir?.trim() || path.join(path.dirname(fileURLToPath(import.meta.url)), 'agents'), db.departments, db.company.name, !!overwrite); }
    catch (e) { throw httpErr(400, 'Không ghi được: ' + e.message); }
  },
  'POST /api/bots/:id/send': async ({ chatId, text }, { id }) => {
    const b = need(db.bots, id);
    if (!chatId || !text) throw httpErr(400, 'Thiếu chatId hoặc text');
    try { await channels.get(b.id)?.send(chatId, text) ?? (() => { throw new Error('Bot đang dừng, hãy bật bot trước'); })(); } catch (e) { throw httpErr(502, e.message); }
    return { ok: true };
  },
};

function httpErr(code, message) { return Object.assign(new Error(message), { code }); }
function need(list, id) { const x = list.find((i) => i.id === id); if (!x) throw httpErr(404, 'Không tìm thấy'); return x; }
function match(method, url) {
  for (const key of Object.keys(routes)) {
    const [m, p] = key.split(' ');
    if (m !== method) continue;
    const re = new RegExp('^' + p.replace(/:(\w+)/g, '(?<$1>[^/]+)') + '$');
    const r = re.exec(url);
    if (r) return { fn: routes[key], params: r.groups || {} };
  }
}

const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css' };
const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, 'http://x').pathname;
  const send = (code, body, type = 'application/json') => { res.writeHead(code, { 'content-type': type }); res.end(typeof body === 'string' || Buffer.isBuffer(body) ? body : JSON.stringify(body)); };
  // Chặn trang web lạ gọi API local (CSRF/DNS-rebinding): chỉ nhận Host là localhost.
  const host = (req.headers.host || '').replace(/:\d+$/, '');
  if (!['localhost', '127.0.0.1', 'khung.localhost'].includes(host)) return send(403, { error: 'Host không hợp lệ' });
  if (url.startsWith('/api/')) {
    const r = match(req.method, url);
    if (!r) return send(404, { error: 'Không có API này' });
    if (req.method !== 'GET' && req.headers.origin && new URL(req.headers.origin).host !== req.headers.host)
      return send(403, { error: 'Origin không hợp lệ' });
    try {
      let raw = ''; for await (const c of req) raw += c;
      const out = (await r.fn(raw ? JSON.parse(raw) : {}, r.params)) ?? {};
      if (out.__csv !== undefined) { res.writeHead(200, { 'content-type': 'text/csv; charset=utf-8', 'content-disposition': 'attachment; filename="khach-hang.csv"' }); return res.end(out.__csv); }
      send(200, out);
    } catch (e) { send(e.code >= 400 && e.code < 600 ? e.code : 500, { error: e.message }); }
    return;
  }
  const file = path.join(PUB, url === '/' ? 'index.html' : url);
  if (!file.startsWith(PUB) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) return send(404, 'Not found', 'text/plain');
  send(200, fs.readFileSync(file), TYPES[path.extname(file)] || 'application/octet-stream');
});

server.listen(PORT, HOST, () => {
  console.log(`Khung Xây dựng đang chạy: http://localhost:${PORT}  (hoặc http://khung.localhost:${PORT})`);
  for (const b of db.bots) run(b); // bật lại các bot đã kết nối
});
for (const s of ['SIGINT', 'SIGTERM']) process.on(s, () => { for (const id of [...channels.keys()]) stop(id); process.exit(0); });
