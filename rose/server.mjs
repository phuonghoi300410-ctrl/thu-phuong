#!/usr/bin/env node
// Rose — tạo phòng ban & kết nối bot Zalo / Telegram cho doanh nghiệp. Chạy local, không phụ thuộc thư viện.
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { DEPARTMENT_TEMPLATES } from './lib/departments.mjs';
import { load, save, uid } from './lib/store.mjs';
import * as conn from './lib/connectors.mjs';
import { exportProfiles } from './lib/agents.mjs';
import { ChatQueue, classifyError } from './lib/gateway.mjs';

const PORT = Number(process.env.PORT || 4747);
const HOST = '127.0.0.1'; // chỉ máy chị truy cập được — token bot nằm ở đây
const PUB = path.join(path.dirname(fileURLToPath(import.meta.url)), 'public');
const db = load();
const channels = new Map(); // botId -> kênh đang chạy { stop, send, typing }
const queue = new ChatQueue();
const status = new Map(); // botId -> { running, error }

const mask = (t) => (t.length > 10 ? t.slice(0, 4) + '…' + t.slice(-4) : '••••');
const pub = (b) => ({ id: b.id, platform: b.platform, label: b.label, departmentId: b.departmentId, info: b.info,
  autoReply: b.autoReply, mode: b.mode || 'public', allowed: b.allowed || [], pending: b.pending || [],
  token: mask(b.token), ...(status.get(b.id) || { running: false }) });
const render = (s, d) => s.replaceAll('{{company}}', db.company?.name || 'công ty').replaceAll('{{department}}', d?.name || '');

const log = (b, entry) => { db.inbox.unshift({ at: Date.now(), botId: b.id, platform: b.platform,
  department: db.departments.find((d) => d.id === b.departmentId)?.name, ...entry }); db.inbox.length = Math.min(db.inbox.length, 200); };

// Một tin đến từ kênh (đã chuẩn hoá). Luật an toàn: nhóm chỉ trả lời khi được gọi; chế độ ghép nối chỉ nhận người được cho phép.
async function handleMessage(bot, m) {
  const ch = channels.get(bot.id);
  const dept = db.departments.find((d) => d.id === bot.departmentId);
  if (m.unsupported) { log(bot, { from: m.from, text: '[tin không hỗ trợ: nền tảng không chuyển nội dung]' }); return save(); }
  if (m.chatType === 'group' && !m.addressed) return; // trong nhóm: im khi không ai gọi bot
  if ((bot.mode || 'public') === 'pairing' && !(bot.allowed || []).includes(m.chatId)) {
    bot.pending ||= [];
    let p = bot.pending.find((x) => x.chatId === m.chatId);
    if (!p) { p = { chatId: m.chatId, name: m.from, code: String(1000 + Math.floor(Math.random() * 9000)), at: Date.now() }; bot.pending.push(p);
      try { await ch?.send(m.chatId, `Mã ghép nối của bạn: ${p.code}. Hãy đọc mã này cho quản trị viên để được cho phép.`); } catch {} }
    log(bot, { from: m.from, text: `[chờ ghép nối, mã ${p.code}]` }); return save();
  }
  log(bot, { from: m.from, text: m.text });
  const entry = db.inbox[0];
  if (bot.autoReply && dept && m.text !== '') {
    ch?.typing(m.chatId).catch(() => {});
    const reply = render(dept.autoReply, dept);
    try { await ch.send(m.chatId, reply); entry.reply = reply; } catch (e) { entry.error = e.message; }
  }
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
  'GET /api/state': () => ({ company: db.company, departments: db.departments, bots: db.bots.map(pub), inbox: db.inbox.slice(0, 50),
    templates: DEPARTMENT_TEMPLATES }),

  // Tạo doanh nghiệp + áp bộ phòng ban (mặc định: nhóm core).
  'POST /api/company': ({ name, keys }) => {
    if (!name?.trim()) throw httpErr(400, 'Thiếu tên doanh nghiệp');
    db.company = { name: name.trim(), createdAt: Date.now() };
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
  'PATCH /api/departments/:id': ({ autoReply, name, description }, { id }) => {
    const d = need(db.departments, id);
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
  // Xuất hồ sơ vai từng phòng ban ra file .md (mặc định rose/agents/).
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
  if (!['localhost', '127.0.0.1', 'rose.localhost'].includes(host)) return send(403, { error: 'Host không hợp lệ' });
  if (url.startsWith('/api/')) {
    const r = match(req.method, url);
    if (!r) return send(404, { error: 'Không có API này' });
    if (req.method !== 'GET' && req.headers.origin && new URL(req.headers.origin).host !== req.headers.host)
      return send(403, { error: 'Origin không hợp lệ' });
    try {
      let raw = ''; for await (const c of req) raw += c;
      send(200, (await r.fn(raw ? JSON.parse(raw) : {}, r.params)) ?? {});
    } catch (e) { send(e.code >= 400 && e.code < 600 ? e.code : 500, { error: e.message }); }
    return;
  }
  const file = path.join(PUB, url === '/' ? 'index.html' : url);
  if (!file.startsWith(PUB) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) return send(404, 'Not found', 'text/plain');
  send(200, fs.readFileSync(file), TYPES[path.extname(file)] || 'application/octet-stream');
});

server.listen(PORT, HOST, () => {
  console.log(`🌹 Rose đang chạy: http://localhost:${PORT}  (hoặc http://rose.localhost:${PORT})`);
  for (const b of db.bots) run(b); // bật lại các bot đã kết nối
});
for (const s of ['SIGINT', 'SIGTERM']) process.on(s, () => { for (const id of [...channels.keys()]) stop(id); process.exit(0); });
