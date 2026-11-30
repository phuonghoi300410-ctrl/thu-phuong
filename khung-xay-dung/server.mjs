#!/usr/bin/env node
// Khung Xây dựng — phòng ban, bot Zalo / Telegram, hộp thư khách, bảng việc giữa các phòng cho doanh nghiệp. Chạy local, không phụ thuộc thư viện.
import './lib/env.mjs'; // phải đứng đầu
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { DEPARTMENT_TEMPLATES, DEFAULT_HANDOFF } from './lib/departments.mjs';
import { INDUSTRY_PACKS, findTemplate, DEFAULT_URGENT_WORDS, FLOWS } from './lib/packs.mjs';
import { load, save, uid, dailyBackup } from './lib/store.mjs';
import * as conn from './lib/connectors.mjs';
import { exportProfiles } from './lib/agents.mjs';
import { ChatQueue, classifyError } from './lib/gateway.mjs';
import { aiAnswer, engineInfo, docsFor, docsFolder } from './lib/ai.mjs';
import { matchFaq, suggestDepartment, isGreeting, parseFaq, faqToText, withinHours, matchAny } from './lib/text.mjs';
import * as auth from './lib/auth.mjs';
import * as audit from './lib/audit.mjs';

const PORT = Number(process.env.PORT || 4747);
const HOST = '127.0.0.1'; // chỉ máy này truy cập được (VPS: mở bằng đường hầm SSH) — token bot nằm ở đây
const PUB = path.join(path.dirname(fileURLToPath(import.meta.url)), 'public');
const HANDBOOK = path.join(path.dirname(fileURLToPath(import.meta.url)), 'bo-mau');
let db;
try { db = load(); } catch (e) { console.error('\n' + e.message + '\n'); process.exit(2); }
db.conversations ||= []; db.settings ||= { paused: false }; db.users ||= []; db.tasks ||= []; db.auth ||= {}; db.meta ||= {};
db.settings.notify ||= { dailyEnabled: false, dailyTime: '07:30', urgentEnabled: true, botId: null, chatId: null, chatName: '' };
db.settings.urgentWords ||= DEFAULT_URGENT_WORDS;
for (const d of db.departments) { // dữ liệu cũ: bổ sung trường mới theo đúng bộ ngành của công ty, không đè trường đã có
  const t = (INDUSTRY_PACKS[db.company?.pack] || INDUSTRY_PACKS.chung).departments.find((x) => x.key === d.key);
  if (t) { d.routeWords ??= t.routeWords; d.slaMinutes ??= t.slaMinutes; d.notOwns ??= t.notOwns; d.roles ??= t.roles;
    d.routeWordsBefore ??= t.routeWordsBefore; d.routeWordsAfter ??= t.routeWordsAfter; d.urgent ??= t.urgent;
    d.tasks ??= t.tasks;
    if (t.handbook) d.handbook = [...new Set([...t.handbook, ...(d.handbook || [])])]; } } // sổ tay mới của bộ mẫu (vd mô tả công việc) hiện cả ở công ty đã tạo
const DEFAULT_HOURS = { enabled: false, start: '08:00', end: '17:30', days: [1, 2, 3, 4, 5, 6],
  afterHoursMessage: 'Dạ, hiện {{company}} đang ngoài giờ làm việc. Em đã ghi nhận tin nhắn của bạn và sẽ phản hồi ngay khi vào giờ làm việc ạ.' };
const channels = new Map(); // botId -> kênh đang chạy { stop, send, typing }
const queue = new ChatQueue();
const status = new Map(); // botId -> { running, error }
const OPEN_OWNER = { id: 'open', username: '(chưa bật đăng nhập)', name: 'Chủ', role: 'chu', deptIds: [] };

const mask = (t) => (t.length > 10 ? t.slice(0, 4) + '…' + t.slice(-4) : '••••');
const pub = (b) => ({ id: b.id, platform: b.platform, label: b.label, departmentId: b.departmentId, info: b.info,
  autoReply: b.autoReply, mode: b.mode || 'public', allowed: b.allowed || [], pending: b.pending || [],
  token: mask(b.token), ...(status.get(b.id) || { running: false }) });
const render = (s, d) => s.replaceAll('{{company}}', db.company?.name || 'công ty').replaceAll('{{department}}', d?.name || '');
const deptName = (id) => db.departments.find((d) => d.id === id)?.name || '?';
// Giờ Việt Nam: { day: 'YYYY-MM-DD', hm: 'HH:MM' }
const vnNow = (t = new Date()) => { const p = Object.fromEntries(new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Ho_Chi_Minh', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hour12: false }).formatToParts(t).map((x) => [x.type, x.value]));
  return { day: `${p.year}-${p.month}-${p.day}`, hm: `${String(Number(p.hour) % 24).padStart(2, '0')}:${p.minute}` }; }; // một số máy trả "24" lúc nửa đêm

// ---- Hộp thư hội thoại (học từ Hòm thư bot của Javis OS: tiếp quản / trả lại bot / chưa đọc / cần trả lời) ----
const convId = (botId, chatId) => `${botId}:${chatId}`;
function getConv(bot, m) {
  let c = db.conversations.find((x) => x.id === convId(bot.id, m.chatId));
  if (!c) {
    c = { id: convId(bot.id, m.chatId), botId: bot.id, chatId: m.chatId, chatType: m.chatType, platform: bot.platform, name: m.from,
      departmentId: bot.departmentId, mode: 'auto', unread: 0, needsHuman: false, waitingSince: null, handoffSent: false,
      tags: [], note: '', done: false, contract: false, createdAt: Date.now(), lastAt: Date.now(), messages: [] };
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

// Hỏi AI theo tài liệu của phòng. Lỗi hay ngoài tài liệu → null, đi tiếp đường chuyển người (không bịa).
async function tryAi(dep, c, text) {
  try {
    const r = await aiAnswer({ dept: dep, company: db.company?.name || 'công ty', history: c.messages.slice(0, -1), text });
    if (!r.answer) addMsg(c, 'system', `AI không trả lời: ${r.reason}`);
    return r.answer;
  } catch (e) { addMsg(c, 'system', `AI lỗi: ${e.message}`); return null; }
}
async function botSay(ch, c, text, who = 'bot') { await ch.send(c.chatId, text); addMsg(c, who, text); }

// ---- Báo cho chủ qua bot (báo cáo sáng, báo động khẩn) ----
// Chỉ nói "đã báo" khi gửi được thật (bài học Javis: lời hứa với khách phải trung thực).
async function notifyOwner(text) {
  const n = db.settings.notify; const ch = n?.botId && channels.get(n.botId);
  if (!ch || !n.chatId) throw new Error('Chưa chọn nơi nhận báo cáo, hoặc bot nhận báo cáo đang dừng');
  await ch.send(n.chatId, text);
}

// Báo động khẩn: tin có từ khoá tai nạn, sự cố → gắn KHẨN, chuyển phòng An toàn (nếu có), báo chủ ngay.
async function handleUrgent(c, text, word) {
  c.urgent = true; c.needsHuman = true; if (!c.tags.includes('KHẨN')) c.tags.unshift('KHẨN');
  const safety = db.departments.find((d) => d.urgent);
  if (safety && c.departmentId !== safety.id) { addMsg(c, 'system', `Báo động khẩn ("${word}"): chuyển từ ${deptName(c.departmentId)} sang ${safety.name}`); c.departmentId = safety.id; }
  audit.record('urgent', { target: c.id, detail: `${c.name}: ${text}` });
  if (db.settings.notify.urgentEnabled === false) return;
  if (c.urgentNotifiedAt && Date.now() - c.urgentNotifiedAt < 10 * 60e3) return; // mỗi cuộc chat tối đa 1 lần / 10 phút
  try {
    await notifyOwner(`🚨 KHẨN – ${db.company?.name || ''}\n${c.name} (${c.platform === 'zalo' ? 'Zalo' : 'Telegram'}${c.chatType === 'group' ? ', nhóm' : ''}):\n"${text.slice(0, 500)}"\nĐã chuyển phòng: ${deptName(c.departmentId)}. Mở hộp thư để xử lý.`);
    c.urgentNotifiedAt = Date.now(); addMsg(c, 'system', 'Đã báo khẩn cho chủ qua bot');
  } catch (e) { addMsg(c, 'system', `Không báo khẩn được: ${e.message}`); audit.record('notify_fail', { target: c.id, detail: e.message }); }
}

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
  c.done = false; c.unread++;
  if (m.unsupported) { addMsg(c, 'customer', '[tin không hỗ trợ: nền tảng không chuyển nội dung]'); return save(); }
  addMsg(c, 'customer', m.text);
  c.waitingSince ||= Date.now();
  const urgentWord = matchAny(m.text, db.settings.urgentWords);
  if (urgentWord) await handleUrgent(c, m.text, urgentWord);
  const dep = db.departments.find((d) => d.id === c.departmentId) || dept;
  const sug = urgentWord ? null : suggestDepartment(db.departments, c.departmentId, m.text, c.contract); c.suggestDepartmentId = sug?.id || null;
  const silent = db.settings.paused || c.mode === 'human' || !bot.autoReply || !dep || m.text === '';
  if (silent) { c.needsHuman = true; return save(); }
  ch?.typing(m.chatId).catch(() => {});
  let ai;
  try {
    const faq = matchFaq(dep, m.text);
    const fresh = !c.messages.some((x) => x.who !== 'customer' && Date.now() - x.at < 12 * 3600e3);
    const keepWaiting = () => { if (!c.urgent) { c.waitingSince = null; c.needsHuman = false; } }; // tin khẩn luôn chờ người xử lý
    if (faq) { await botSay(ch, c, render(faq.answer, dep)); keepWaiting(); c.handoffSent = false; }
    else if (isGreeting(m.text)) { await botSay(ch, c, render(dep.autoReply, dep)); keepWaiting(); }
    else if (!c.urgent && dep.aiEnabled && (ai = await tryAi(dep, c, m.text))) {
      await botSay(ch, c, ai, 'bot'); c.messages.at(-1).ai = true; keepWaiting(); c.handoffSent = false;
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

// ---- Bảng việc giữa các phòng (ý tưởng từ task_store của Javis OS: trạng thái, lịch sử, hỏi đáp lưu riêng, chống tạo trùng) ----
const TASK_STATUS = { moi: 'Mới', 'dang-lam': 'Đang làm', cho: 'Chờ trả lời', 'cho-duyet': 'Chờ duyệt', xong: 'Xong', huy: 'Huỷ' };
// Việc cần duyệt (canDuyet) hoặc báo giá (loai 'bao-gia'): phòng nhận chỉ Gửi duyệt; chỉ Chủ (giám đốc) Duyệt / Trả lại;
// báo giá phải có giá chốt (chỉ Chủ điền) mới duyệt được. Luật bộ não xây dựng: bot, phòng soạn nháp; giám đốc chốt giá.
const needsApproval = (t) => !!(t.canDuyet || t.loai === 'bao-gia');
const taskOverdue = (t) => !!(t.due && !['xong', 'huy'].includes(t.status) && t.due < vnNow().day);
const taskEvent = (t, user, type, msg) => { t.events.push({ at: Date.now(), by: user.name || user.username, type, msg }); t.updatedAt = Date.now(); if (t.events.length > 100) t.events.splice(0, t.events.length - 100); };
const taskView = (t) => ({ ...t, overdue: taskOverdue(t), openQuestion: t.qa.some((q) => !q.a) });
const canSeeTask = (u, t) => auth.isOwner(u) || auth.inDept(u, t.fromDeptId) || auth.inDept(u, t.toDeptId) || t.assigneeId === u.id;

// ---- Báo cáo ----
function reportFor(user) {
  const t0 = new Date(); t0.setHours(0, 0, 0, 0);
  return { at: Date.now(), departments: db.departments.filter((d) => auth.inDept(user, d.id)).map((d) => {
    const cs = db.conversations.filter((c) => c.departmentId === d.id);
    const waiting = cs.filter((c) => c.waitingSince && !c.done);
    const tasks = db.tasks.filter((t) => t.toDeptId === d.id && !['xong', 'huy'].includes(t.status));
    return { id: d.id, name: d.name, slaMinutes: d.slaMinutes ?? 120, conversations: cs.length, waiting: waiting.length,
      overdue: waiting.filter(overdue).length, oldestWaitMin: waiting.length ? Math.round((Date.now() - Math.min(...waiting.map((c) => c.waitingSince))) / 60000) : 0,
      urgent: cs.filter((c) => c.urgent && !c.done).length, tasksOpen: tasks.length, tasksOverdue: tasks.filter(taskOverdue).length,
      customerMsgsToday: cs.reduce((n, c) => n + c.messages.filter((m) => m.who === 'customer' && m.at >= t0).length, 0),
      botRepliesToday: cs.reduce((n, c) => n + c.messages.filter((m) => m.who === 'bot' && m.at >= t0).length, 0) };
  }) };
}
function morningText() {
  const r = reportFor(OPEN_OWNER), { day } = vnNow();
  const w = r.departments.reduce((n, d) => n + d.waiting, 0), o = r.departments.reduce((n, d) => n + d.overdue, 0);
  const lines = [`☀️ Báo cáo sáng ${day.split('-').reverse().join('/')} – ${db.company?.name || ''}`,
    `Khách đang chờ: ${w}${o ? ` (quá hạn ${o})` : ''}`];
  const urgent = db.conversations.filter((c) => c.urgent && !c.done);
  if (urgent.length) lines.push(`🚨 Tin khẩn chưa xong: ${urgent.length} (${urgent.slice(0, 3).map((c) => c.name).join(', ')})`);
  for (const d of r.departments.filter((d) => d.waiting || d.tasksOpen))
    lines.push(`• ${d.name}: ${d.waiting} khách chờ${d.overdue ? `, ${d.overdue} quá hạn` : ''}${d.waiting ? ` (lâu nhất ${d.oldestWaitMin} phút)` : ''}; ${d.tasksOpen} việc mở${d.tasksOverdue ? `, ${d.tasksOverdue} trễ hạn` : ''}`);
  const late = db.tasks.filter(taskOverdue).slice(0, 8);
  if (late.length) { lines.push('Việc trễ hạn:'); for (const t of late) lines.push(`- ${t.title} (${deptName(t.fromDeptId)} → ${deptName(t.toDeptId)}, hạn ${t.due.split('-').reverse().join('/')})`); }
  const asks = db.tasks.filter((t) => !['xong', 'huy'].includes(t.status) && t.qa.some((q) => !q.a)).length;
  if (asks) lines.push(`Việc đang chờ trả lời câu hỏi: ${asks}`);
  const waitOk = db.tasks.filter((t) => t.status === 'cho-duyet');
  if (waitOk.length) { lines.push(`Chờ giám đốc duyệt: ${waitOk.length}`); for (const t of waitOk.slice(0, 5)) lines.push(`- ${t.title}${t.loai === 'bao-gia' ? (t.giaChot ? '' : ' (chưa có giá chốt)') : ''}`); }
  if (!w && !late.length && !urgent.length) lines.push('Không có việc tồn. 👍');
  return lines.join('\n');
}

// ---- Lịch: mỗi 30 giây xét sao lưu hằng ngày và báo cáo sáng. Mỗi ngày đánh dấu đã làm để khởi động lại không gửi lần hai;
// lỗi mạng thử lại sau 5, 10, 20 phút; lỗi khác thì bỏ hôm đó và ghi nhật ký (bài học reminders của Javis OS).
let ticking = false;
async function tick() {
  if (ticking) return; ticking = true;
  try {
    const { day, hm } = vnNow();
    if (db.meta.lastBackup !== day) {
      try { dailyBackup(day); db.meta.lastBackup = day; save(); } catch (e) { audit.record('backup_fail', { detail: e.message }); db.meta.lastBackup = day; }
    }
    const n = db.settings.notify;
    if (n.dailyEnabled && n.botId && n.chatId && hm >= (n.dailyTime || '07:30') && n.lastDaily !== day && (!n.retryAt || Date.now() >= n.retryAt)) {
      try { await notifyOwner(morningText()); n.lastDaily = day; n.attempts = 0; n.retryAt = null; }
      catch (e) {
        const waits = [5, 10, 20]; n.attempts = (n.attempts || 0) + 1;
        const transient = !/401|403|404|Chưa chọn/.test(e.message);
        if (transient && n.attempts <= waits.length) n.retryAt = Date.now() + waits[n.attempts - 1] * 60e3;
        else { n.lastDaily = day; n.attempts = 0; n.retryAt = null; }
        audit.record('notify_fail', { detail: e.message });
      }
      save();
    }
  } finally { ticking = false; }
}

// ---- Quyền ----
const ownerOnly = (ctx) => { if (!auth.isOwner(ctx.user)) throw httpErr(403, 'Chỉ chủ (Ban Giám đốc) được làm việc này'); };
const convFor = (ctx, id) => { const c = need(db.conversations, decodeURIComponent(id)); if (!auth.inDept(ctx.user, c.departmentId)) throw httpErr(403, 'Hội thoại này thuộc phòng khác'); return c; };
const log = (ctx, event, target, detail) => audit.record(event, { user: ctx.user, ip: ctx.ip, target, detail });

const routes = {
  // ---- Đăng nhập ----
  'GET /api/auth/me': (_, __, ctx) => ({ user: auth.publicUser(ctx.realUser), openMode: ctx.openMode, setupNeeded: ctx.openMode, roles: auth.ROLES }),
  'POST /api/auth/setup': ({ username, name, password }, _, ctx) => {
    if (db.auth.setupDone || db.users.length) throw httpErr(409, 'Đã có tài khoản chủ. Đăng nhập để tiếp tục.');
    if (!/^[a-z0-9._-]{3,32}$/i.test(String(username || ''))) throw httpErr(400, 'Tên đăng nhập 3 đến 32 ký tự: chữ không dấu, số, . _ -');
    if (!auth.validPassword(password)) throw httpErr(400, 'Mật khẩu ít nhất 8 ký tự');
    const u = { id: uid(), username: username.toLowerCase(), name: name?.trim() || username, title: 'Chủ doanh nghiệp', role: 'chu', deptIds: [], createdAt: Date.now(), ...auth.hashPassword(password) };
    db.users.push(u); db.auth.setupDone = true;
    const token = auth.newSession(db, u, { remember: true, ip: ctx.ip, ua: ctx.req.headers['user-agent'] }); save();
    audit.record('setup_owner', { user: u, ip: ctx.ip });
    ctx.setCookie = auth.setCookie(token, true); return { user: auth.publicUser(u) };
  },
  'POST /api/auth/login': async ({ username, password, remember }, _, ctx) => {
    const key = ctx.ip + '|' + String(username || '').toLowerCase();
    if (auth.locked(key)) { audit.record('login_locked', { ip: ctx.ip, detail: username }); throw httpErr(429, 'Sai quá nhiều lần. Chờ 5 phút rồi thử lại.'); }
    const u = db.users.find((x) => x.username === String(username || '').toLowerCase().trim() && !x.disabled);
    if (!u || !auth.checkPassword(password, u)) {
      await new Promise((r) => setTimeout(r, 500));
      const nowLocked = auth.noteFail(key); audit.record(nowLocked ? 'login_locked' : 'login_fail', { ip: ctx.ip, detail: username });
      throw httpErr(401, 'Sai tên đăng nhập hoặc mật khẩu');
    }
    auth.clearFails(key);
    const token = auth.newSession(db, u, { remember, ip: ctx.ip, ua: ctx.req.headers['user-agent'] }); save();
    audit.record('login_ok', { user: u, ip: ctx.ip });
    ctx.setCookie = auth.setCookie(token, !!remember); return { user: auth.publicUser(u) };
  },
  'POST /api/auth/logout': (_, __, ctx) => { auth.dropSession(db, ctx.token); save(); log(ctx, 'logout'); ctx.setCookie = auth.clearCookie(); return { ok: true }; },
  'POST /api/auth/password': ({ oldPassword, newPassword }, _, ctx) => {
    const u = ctx.realUser; if (!u) throw httpErr(400, 'Chưa bật đăng nhập');
    if (!auth.checkPassword(oldPassword, u)) throw httpErr(401, 'Mật khẩu cũ không đúng');
    if (!auth.validPassword(newPassword)) throw httpErr(400, 'Mật khẩu mới ít nhất 8 ký tự');
    Object.assign(u, auth.hashPassword(newPassword)); auth.dropUserSessions(db, u.id);
    const token = auth.newSession(db, u, { remember: true, ip: ctx.ip, ua: ctx.req.headers['user-agent'] }); save();
    log(ctx, 'user_password', u.username); ctx.setCookie = auth.setCookie(token, true); return { ok: true };
  },
  // Cho máy kiểm và trợ lý cài đặt: không cần đăng nhập, không chứa token hay tin khách.
  'GET /api/health': () => ({ ok: true, company: db.company?.name || null, pack: db.company?.pack || null, departments: db.departments.length,
    readyDepartments: db.departments.filter((d) => (d.faq?.length || 0) > 0 || (d.aiEnabled && docsFor(d).length > 0)).length,
    loginOn: db.users.length > 0, users: db.users.filter((u) => !u.disabled).length,
    notify: !!(db.settings.notify.botId && db.settings.notify.chatId),
    bots: db.bots.map((b) => { const s = status.get(b.id) || {}; return { platform: b.platform, running: !!s.running, state: s.state || null, error: s.error || null }; }) }),

  // ---- Trạng thái chung (lọc theo quyền) ----
  'GET /api/state': (_, __, ctx) => {
    const u = ctx.user, owner = auth.isOwner(u);
    return { me: auth.publicUser(ctx.realUser) || (ctx.openMode ? auth.publicUser(OPEN_OWNER) : null), openMode: ctx.openMode,
      company: db.company, settings: owner ? { ...db.settings, notify: { ...db.settings.notify } } : { paused: db.settings.paused },
      departments: db.departments.map((d) => ({ ...d, faqText: faqToText(d.faq), docsChars: docsFor(d).length, docsFolder: docsFolder(d), mine: auth.inDept(u, d.id), canEdit: auth.canEditDept(u, d.id) })),
      bots: owner ? db.bots.map(pub) : [],
      conversations: db.conversations.filter((c) => auth.inDept(u, c.departmentId)).sort((a, b) => b.lastAt - a.lastAt).slice(0, 300).map(sumConv),
      users: owner ? db.users.map(auth.publicUser) : db.users.filter((x) => !x.disabled).map((x) => ({ id: x.id, name: x.name, title: x.title, deptIds: x.deptIds })),
      packs: Object.fromEntries(Object.entries(INDUSTRY_PACKS).map(([k, p]) => [k, { name: p.name, notes: p.notes, raci: p.raci, departments: p.departments }])), flows: FLOWS,
      templates: (INDUSTRY_PACKS[db.company?.pack] || INDUSTRY_PACKS.chung).departments, roles: auth.ROLES, taskStatus: TASK_STATUS, ai: engineInfo() };
  },
  // Thử hỏi AI của một phòng ngay trong app, không gửi gì ra Zalo/Telegram.
  'POST /api/departments/:id/ask': async ({ text }, { id }, ctx) => {
    const d = need(db.departments, id); if (!auth.inDept(ctx.user, d.id)) throw httpErr(403, 'Phòng này không thuộc quyền của bạn');
    if (!text?.trim()) throw httpErr(400, 'Chưa nhập câu hỏi');
    const faq = matchFaq(d, text);
    if (faq) return { source: 'faq', answer: render(faq.answer, d) };
    try { const r = await aiAnswer({ dept: d, company: db.company?.name || 'công ty', text: text.trim() });
      return r.answer ? { source: 'ai', answer: r.answer } : { source: 'handoff', answer: render(d.handoffReply || DEFAULT_HANDOFF, d), reason: r.reason }; }
    catch (e) { throw httpErr(502, 'AI lỗi: ' + e.message); }
  },

  // ---- Hộp thư ----
  'GET /api/conversations/:id': (_, { id }, ctx) => convFor(ctx, id),
  'POST /api/conversations/:id/read': (_, { id }, ctx) => { const c = convFor(ctx, id); c.unread = 0; save(); return { ok: true }; },
  // Tiếp quản: bot im với khách này cho tới khi trả lại. Gửi tin tay cũng là tiếp quản.
  'POST /api/conversations/:id/mode': ({ mode }, { id }, ctx) => {
    const c = convFor(ctx, id);
    if (!['auto', 'human'].includes(mode)) throw httpErr(400, 'mode phải là auto hoặc human');
    c.mode = mode; if (mode === 'auto') c.handoffSent = false; c.handler = mode === 'human' ? (ctx.user.name || ctx.user.username) : null;
    log(ctx, 'conv_mode', c.id, mode); save(); return sumConv(c);
  },
  'POST /api/conversations/:id/reply': async ({ text }, { id }, ctx) => {
    const c = convFor(ctx, id);
    if (!text?.trim()) throw httpErr(400, 'Chưa nhập nội dung');
    const ch = channels.get(c.botId); if (!ch) throw httpErr(409, 'Bot đang dừng, nhờ chủ bật bot trước');
    try { await ch.send(c.chatId, text.trim()); } catch (e) { throw httpErr(502, e.message); }
    addMsg(c, 'staff', text.trim(), { by: ctx.user.name || ctx.user.username });
    c.mode = 'human'; c.handler = ctx.user.name || ctx.user.username; c.unread = 0; c.waitingSince = null; c.needsHuman = false; c.handoffSent = false; c.suggestDepartmentId = null;
    log(ctx, 'conv_reply', c.id); save(); return sumConv(c);
  },
  'POST /api/conversations/:id/transfer': async ({ departmentId, notify }, { id }, ctx) => {
    const c = convFor(ctx, id); const to = need(db.departments, departmentId);
    const from = db.departments.find((d) => d.id === c.departmentId);
    c.departmentId = to.id; c.suggestDepartmentId = null; c.needsHuman = true; c.waitingSince ||= Date.now(); c.handoffSent = true; c.mode = 'auto'; c.handler = null;
    addMsg(c, 'system', `${ctx.user.name || ctx.user.username} chuyển từ ${from?.name ?? '?'} sang ${to.name}`);
    if (notify !== false) { try { await channels.get(c.botId)?.send(c.chatId, render(`Dạ, em đã chuyển bạn sang bộ phận ${to.name} {{company}} để hỗ trợ nhanh hơn ạ.`, to)); addMsg(c, 'bot', `Đã báo khách chuyển sang ${to.name}`); } catch {} }
    log(ctx, 'conv_transfer', c.id, `${from?.name} → ${to.name}`); save(); return sumConv(c);
  },
  'PATCH /api/conversations/:id': ({ tags, note, name, done, contract }, { id }, ctx) => {
    const c = convFor(ctx, id);
    if (Array.isArray(tags)) c.tags = [...new Set(tags.map((t) => String(t).trim()).filter(Boolean))].slice(0, 20);
    if (typeof note === 'string') c.note = note.slice(0, 2000);
    if (typeof name === 'string' && name.trim()) { c.name = name.trim().slice(0, 80); c.nameLocked = true; }
    if (contract !== undefined) c.contract = !!contract;
    if (done !== undefined) { c.done = !!done; if (c.done) { c.waitingSince = null; c.needsHuman = false; c.unread = 0; c.urgent = false; } }
    log(ctx, 'conv_change', c.id, JSON.stringify({ done, contract, tags: tags && tags.length })); save(); return sumConv(c);
  },

  // ---- Bảng việc giữa các phòng ----
  'GET /api/tasks': (_, __, ctx) => db.tasks.filter((t) => canSeeTask(ctx.user, t)).sort((a, b) => b.updatedAt - a.updatedAt).map(taskView),
  'POST /api/tasks': ({ title, detail, fromDeptId, toDeptId, assigneeId, due, priority, convId: cid, key, loai, canDuyet }, _, ctx) => {
    if (!title?.trim()) throw httpErr(400, 'Chưa nhập tên việc');
    need(db.departments, toDeptId);
    fromDeptId ||= (ctx.user.deptIds || [])[0] || toDeptId; need(db.departments, fromDeptId);
    if (!auth.inDept(ctx.user, fromDeptId)) throw httpErr(403, 'Chỉ giao việc từ phòng của mình');
    if (key) { const dup = db.tasks.find((t) => t.key === key); if (dup) return taskView(dup); } // bấm hai lần không tạo hai việc
    if (assigneeId && !db.users.some((u) => u.id === assigneeId)) throw httpErr(400, 'Người nhận không tồn tại');
    if (due && !/^\d{4}-\d{2}-\d{2}$/.test(due)) throw httpErr(400, 'Hạn phải dạng YYYY-MM-DD');
    if (cid) convFor(ctx, cid);
    const t = { id: uid(), key: key || null, title: title.trim().slice(0, 160), detail: String(detail || '').slice(0, 4000), fromDeptId, toDeptId,
      assigneeId: assigneeId || null, status: 'moi', priority: priority === 'gap' ? 'gap' : 'thuong', due: due || null, convId: cid || null,
      loai: loai === 'bao-gia' ? 'bao-gia' : 'viec', canDuyet: !!canDuyet || loai === 'bao-gia', giaChot: null,
      createdBy: ctx.user.name || ctx.user.username, createdAt: Date.now(), updatedAt: Date.now(), events: [], qa: [] };
    taskEvent(t, ctx.user, 'tao', `Giao cho ${deptName(toDeptId)}`);
    db.tasks.push(t); log(ctx, 'task_add', t.id, t.title); save(); return taskView(t);
  },
  'PATCH /api/tasks/:id': ({ status: st, assigneeId, due, priority, title, detail, note }, { id }, ctx) => {
    const t = need(db.tasks, id); if (!canSeeTask(ctx.user, t)) throw httpErr(403, 'Việc này không thuộc phòng của bạn');
    const handler = auth.isOwner(ctx.user) || auth.inDept(ctx.user, t.toDeptId) || t.assigneeId === ctx.user.id;
    if (st !== undefined) {
      if (!TASK_STATUS[st]) throw httpErr(400, 'Trạng thái không hợp lệ');
      if (st === 'huy' && !(auth.isOwner(ctx.user) || auth.inDept(ctx.user, t.fromDeptId))) throw httpErr(403, 'Chỉ phòng giao việc được huỷ');
      if (st !== 'huy' && !handler) throw httpErr(403, 'Chỉ phòng nhận việc được đổi trạng thái');
      if (st === 'xong' && needsApproval(t) && t.status !== 'xong') throw httpErr(403, 'Việc này cần giám đốc duyệt: bấm Gửi duyệt');
      if (st === 'cho-duyet' && !needsApproval(t)) throw httpErr(400, 'Việc này không cần duyệt');
      if (t.status === 'cho-duyet' && st !== 'huy' && !auth.isOwner(ctx.user)) throw httpErr(403, 'Việc đang chờ giám đốc duyệt');
      taskEvent(t, ctx.user, 'trang-thai', `${TASK_STATUS[t.status]} → ${TASK_STATUS[st]}`); t.status = st;
    }
    if (assigneeId !== undefined) { if (!handler) throw httpErr(403, 'Chỉ phòng nhận việc được giao người');
      t.assigneeId = assigneeId || null; taskEvent(t, ctx.user, 'giao', `Người làm: ${db.users.find((u) => u.id === assigneeId)?.name || 'chưa giao'}`); }
    if (due !== undefined) { if (due && !/^\d{4}-\d{2}-\d{2}$/.test(due)) throw httpErr(400, 'Hạn phải dạng YYYY-MM-DD'); t.due = due || null; taskEvent(t, ctx.user, 'han', `Hạn: ${due || 'bỏ hạn'}`); }
    if (priority !== undefined) t.priority = priority === 'gap' ? 'gap' : 'thuong';
    if (typeof title === 'string' && title.trim()) t.title = title.trim().slice(0, 160);
    if (typeof detail === 'string') t.detail = detail.slice(0, 4000);
    if (typeof note === 'string' && note.trim()) taskEvent(t, ctx.user, 'ghi-chu', note.trim().slice(0, 1000));
    t.updatedAt = Date.now(); log(ctx, 'task_change', t.id, st || 'sửa'); save(); return taskView(t);
  },
  'POST /api/tasks/:id/gia-chot': ({ giaChot }, { id }, ctx) => {
    const t = need(db.tasks, id);
    if (!auth.isOwner(ctx.user)) throw httpErr(403, 'Chỉ Giám đốc điền giá chốt');
    if (t.loai !== 'bao-gia') throw httpErr(400, 'Việc này không phải báo giá');
    const v = String(giaChot ?? '').replace(/[^\d]/g, '');
    t.giaChot = v ? Number(v) : null; taskEvent(t, ctx.user, 'gia-chot', t.giaChot ? `Giá chốt: ${t.giaChot.toLocaleString('vi-VN')}đ` : 'Bỏ giá chốt');
    log(ctx, 'task_price', t.id, String(t.giaChot)); save(); return taskView(t);
  },
  'POST /api/tasks/:id/duyet': (_, { id }, ctx) => {
    const t = need(db.tasks, id);
    if (!auth.isOwner(ctx.user)) throw httpErr(403, 'Chỉ Giám đốc được duyệt');
    if (t.status !== 'cho-duyet') throw httpErr(400, 'Việc chưa được gửi duyệt');
    if (t.loai === 'bao-gia' && !t.giaChot) throw httpErr(400, 'Báo giá chưa có giá chốt: Giám đốc điền giá chốt trước khi duyệt');
    taskEvent(t, ctx.user, 'duyet', 'Đã duyệt'); t.status = 'xong'; log(ctx, 'task_approve', t.id, t.title); save(); return taskView(t);
  },
  'POST /api/tasks/:id/tra-lai': ({ lyDo }, { id }, ctx) => {
    const t = need(db.tasks, id);
    if (!auth.isOwner(ctx.user)) throw httpErr(403, 'Chỉ Giám đốc được trả lại');
    if (t.status !== 'cho-duyet') throw httpErr(400, 'Việc chưa được gửi duyệt');
    if (!String(lyDo || '').trim()) throw httpErr(400, 'Ghi lý do trả lại');
    taskEvent(t, ctx.user, 'tra-lai', `Trả lại: ${String(lyDo).trim().slice(0, 500)}`); t.status = 'dang-lam'; log(ctx, 'task_return', t.id, t.title); save(); return taskView(t);
  },
  // Hỏi đáp lưu thành mục riêng (bài học Javis: câu hỏi lẫn trong lý do chặn thì chạy lại sẽ hỏi lại y hệt).
  'POST /api/tasks/:id/ask': ({ q }, { id }, ctx) => {
    const t = need(db.tasks, id); if (!canSeeTask(ctx.user, t)) throw httpErr(403, 'Việc này không thuộc phòng của bạn');
    if (!q?.trim()) throw httpErr(400, 'Chưa nhập câu hỏi');
    t.qa.push({ q: q.trim().slice(0, 1000), qBy: ctx.user.name || ctx.user.username, qAt: Date.now(), a: null });
    if (t.status !== 'xong') { taskEvent(t, ctx.user, 'hoi', q.trim().slice(0, 200)); t.status = 'cho'; }
    log(ctx, 'task_ask', t.id); save(); return taskView(t);
  },
  'POST /api/tasks/:id/answer': ({ i, a }, { id }, ctx) => {
    const t = need(db.tasks, id); if (!canSeeTask(ctx.user, t)) throw httpErr(403, 'Việc này không thuộc phòng của bạn');
    const item = t.qa[i]; if (!item) throw httpErr(404, 'Không có câu hỏi này'); if (!a?.trim()) throw httpErr(400, 'Chưa nhập câu trả lời');
    Object.assign(item, { a: a.trim().slice(0, 2000), aBy: ctx.user.name || ctx.user.username, aAt: Date.now() });
    taskEvent(t, ctx.user, 'tra-loi', a.trim().slice(0, 200));
    if (t.status === 'cho' && !t.qa.some((x) => !x.a)) t.status = 'dang-lam';
    log(ctx, 'task_answer', t.id); save(); return taskView(t);
  },

  // ---- Báo cáo, nhật ký ----
  // Sổ tay nội bộ của bộ mẫu (bo-mau/<bộ>/...). Chỉ đọc file .md nằm trong bo-mau, không cho đi ra ngoài thư mục.
  'GET /api/handbook': (_, __, ctx) => {
    const f = String(ctx.query.get('f') || ''), pack = db.company?.pack || '';
    const full = path.resolve(HANDBOOK, pack, f);
    if (!/^[a-z0-9-]+$/.test(pack) || !f.endsWith('.md') || !full.startsWith(path.resolve(HANDBOOK, pack) + path.sep)) throw httpErr(400, 'Tên file sổ tay không hợp lệ');
    try { return { file: f, text: fs.readFileSync(full, 'utf8') }; } catch { throw httpErr(404, 'Chưa có file sổ tay này'); }
  },
  'GET /api/report': (_, __, ctx) => reportFor(ctx.user),
  'GET /api/report/morning': (_, __, ctx) => { ownerOnly(ctx); return { text: morningText() }; },
  'GET /api/audit': (_, __, ctx) => { ownerOnly(ctx); const q = ctx.query; return audit.recent(Number(q.get('limit')) || 200, { event: q.get('event') || undefined, user: q.get('user') || undefined }); },
  'GET /api/customers.csv': (_, __, ctx) => {
    ownerOnly(ctx); log(ctx, 'export_csv');
    const q = (v) => `"${String(v ?? '').replaceAll('"', '""')}"`;
    const rows = [['Tên', 'Kênh', 'Phòng ban', 'Đã ký HĐ', 'Thẻ', 'Ghi chú', 'Tin cuối', 'Cần trả lời', 'Tạo lúc'].map(q).join(',')].concat(
      db.conversations.filter((c) => c.chatType !== 'group').map((c) => [c.name, c.platform, deptName(c.departmentId), c.contract ? 'có' : '', c.tags.join('; '),
        c.note, new Date(c.lastAt).toISOString(), c.needsHuman ? 'có' : '', new Date(c.createdAt).toISOString()].map(q).join(',')));
    return { __csv: '﻿' + rows.join('\n') };
  },

  // ---- Cài đặt ----
  'POST /api/settings': ({ paused, hours, notify, urgentWords }, _, ctx) => {
    ownerOnly(ctx);
    if (paused !== undefined) { db.settings.paused = !!paused; log(ctx, 'pause', null, paused ? 'tạm dừng' : 'bật lại'); }
    if (hours && db.company) db.company.hours = { ...DEFAULT_HOURS, ...db.company.hours, ...hours };
    if (notify) {
      const n = db.settings.notify;
      if (notify.botId !== undefined) { if (notify.botId) need(db.bots, notify.botId); n.botId = notify.botId || null; }
      if (notify.chatId !== undefined) { n.chatId = notify.chatId || null; n.chatName = String(notify.chatName || '').slice(0, 80); }
      if (notify.dailyTime !== undefined) { if (!/^\d{2}:\d{2}$/.test(notify.dailyTime)) throw httpErr(400, 'Giờ báo cáo dạng HH:MM'); n.dailyTime = notify.dailyTime; }
      if (notify.dailyEnabled !== undefined) n.dailyEnabled = !!notify.dailyEnabled;
      if (notify.urgentEnabled !== undefined) n.urgentEnabled = !!notify.urgentEnabled;
    }
    if (Array.isArray(urgentWords)) db.settings.urgentWords = urgentWords.map((w) => String(w).trim()).filter(Boolean).slice(0, 50);
    if (hours || notify || urgentWords) log(ctx, 'settings_change');
    save(); return { settings: db.settings, hours: db.company?.hours };
  },
  'POST /api/notify/test': async (_, __, ctx) => {
    ownerOnly(ctx);
    try { await notifyOwner('✅ Khung Xây dựng: thử gửi báo cáo. Nơi này sẽ nhận báo cáo sáng và báo động khẩn.\n\n' + morningText()); }
    catch (e) { throw httpErr(502, e.message); }
    return { ok: true };
  },

  // ---- Người dùng (chỉ chủ) ----
  'POST /api/users': ({ username, name, title, role, deptIds, password }, _, ctx) => {
    ownerOnly(ctx); if (ctx.openMode) throw httpErr(400, 'Tạo tài khoản chủ trước (bật đăng nhập)');
    username = String(username || '').toLowerCase().trim();
    if (!/^[a-z0-9._-]{3,32}$/.test(username)) throw httpErr(400, 'Tên đăng nhập 3 đến 32 ký tự: chữ không dấu, số, . _ -');
    if (db.users.some((u) => u.username === username)) throw httpErr(409, 'Tên đăng nhập đã có');
    if (!auth.ROLES[role]) throw httpErr(400, 'Vai trò không hợp lệ');
    if (!auth.validPassword(password)) throw httpErr(400, 'Mật khẩu ít nhất 8 ký tự');
    const ids = (deptIds || []).filter((d) => db.departments.some((x) => x.id === d));
    if (role !== 'chu' && !ids.length) throw httpErr(400, 'Chọn ít nhất một phòng cho người này');
    const u = { id: uid(), username, name: String(name || username).trim().slice(0, 60), title: String(title || '').trim().slice(0, 80), role, deptIds: role === 'chu' ? [] : ids, createdAt: Date.now(), ...auth.hashPassword(password) };
    db.users.push(u); log(ctx, 'user_add', username, `${role} ${ids.map(deptName).join(', ')}`); save(); return auth.publicUser(u);
  },
  'PATCH /api/users/:id': ({ name, title, role, deptIds, disabled, password }, { id }, ctx) => {
    ownerOnly(ctx); const u = need(db.users, id);
    const owners = () => db.users.filter((x) => x.role === 'chu' && !x.disabled);
    if ((role && role !== 'chu' && u.role === 'chu') || (disabled && u.role === 'chu'))
      if (owners().length <= 1) throw httpErr(400, 'Phải còn ít nhất một tài khoản chủ đang hoạt động');
    if (typeof name === 'string' && name.trim()) u.name = name.trim().slice(0, 60);
    if (typeof title === 'string') u.title = title.trim().slice(0, 80);
    if (role) { if (!auth.ROLES[role]) throw httpErr(400, 'Vai trò không hợp lệ'); u.role = role; }
    if (Array.isArray(deptIds)) u.deptIds = deptIds.filter((d) => db.departments.some((x) => x.id === d));
    if (disabled !== undefined) { u.disabled = !!disabled; if (u.disabled) auth.dropUserSessions(db, u.id); log(ctx, 'user_disable', u.username, String(!!disabled)); }
    if (password) { if (!auth.validPassword(password)) throw httpErr(400, 'Mật khẩu ít nhất 8 ký tự'); Object.assign(u, auth.hashPassword(password)); auth.dropUserSessions(db, u.id); log(ctx, 'user_password', u.username); }
    log(ctx, 'user_change', u.username); save(); return auth.publicUser(u);
  },

  // ---- Doanh nghiệp, phòng ban ----
  'POST /api/company': ({ name, keys, pack }, _, ctx) => {
    ownerOnly(ctx);
    if (!name?.trim()) throw httpErr(400, 'Thiếu tên doanh nghiệp');
    const P = INDUSTRY_PACKS[pack] || INDUSTRY_PACKS.chung;
    db.company = { name: name.trim(), pack: INDUSTRY_PACKS[pack] ? pack : 'chung', createdAt: Date.now(), hours: { ...DEFAULT_HOURS } };
    const want = keys ?? P.departments.filter((t) => t.core).map((t) => t.key);
    for (const t of P.departments.filter((t) => want.includes(t.key)))
      if (!db.departments.some((d) => d.key === t.key)) db.departments.push({ id: uid(), ...structuredClone(t) });
    log(ctx, 'company_create', db.company.name, db.company.pack); save(); return { ok: true };
  },
  'POST /api/departments': ({ name, description, autoReply, key }, _, ctx) => {
    ownerOnly(ctx);
    const t = key && ((INDUSTRY_PACKS[db.company?.pack] || INDUSTRY_PACKS.chung).departments.find((x) => x.key === key) || findTemplate(key));
    if (!t && !name?.trim()) throw httpErr(400, 'Thiếu tên phòng ban');
    const d = t ? { id: uid(), ...structuredClone(t) } : { id: uid(), key: 'custom-' + uid(), name: name.trim(), core: false, icon: '🏢',
      description: description || '', functions: [], autoReply: autoReply || 'Xin chào, đây là {{department}} {{company}}.' };
    db.departments.push(d); log(ctx, 'dept_add', d.name); save(); return d;
  },
  'PATCH /api/departments/:id': (b, { id }, ctx) => {
    const d = need(db.departments, id); if (!auth.canEditDept(ctx.user, d.id)) throw httpErr(403, 'Chỉ chủ hoặc trưởng phòng này được sửa');
    const { autoReply, name, description, faqText, slaMinutes, handoffReply, routeWords, routeWordsBefore, routeWordsAfter, docs, aiEnabled, functions, notOwns, urgent } = b;
    const list = (a) => a.map((w) => String(w).trim()).filter(Boolean);
    if (typeof docs === 'string') d.docs = docs.slice(0, 60000);
    if (aiEnabled !== undefined) d.aiEnabled = !!aiEnabled;
    if (typeof faqText === 'string') d.faq = parseFaq(faqText);
    if (Number.isFinite(slaMinutes) && slaMinutes >= 5) d.slaMinutes = Math.round(slaMinutes);
    if (typeof handoffReply === 'string') d.handoffReply = handoffReply;
    if (Array.isArray(routeWords)) d.routeWords = list(routeWords);
    if (Array.isArray(routeWordsBefore)) d.routeWordsBefore = list(routeWordsBefore);
    if (Array.isArray(routeWordsAfter)) d.routeWordsAfter = list(routeWordsAfter);
    if (Array.isArray(functions)) d.functions = list(functions);
    if (Array.isArray(notOwns)) d.notOwns = list(notOwns);
    if (typeof autoReply === 'string') d.autoReply = autoReply;
    if (auth.isOwner(ctx.user)) { // tên, mô tả, phòng khẩn: chỉ chủ đổi
      if (name?.trim()) d.name = name.trim();
      if (typeof description === 'string') d.description = description;
      if (urgent !== undefined) { for (const x of db.departments) x.urgent = false; d.urgent = !!urgent; }
    }
    log(ctx, 'dept_change', d.name); save(); return d;
  },
  'DELETE /api/departments/:id': (_, { id }, ctx) => {
    ownerOnly(ctx); const d = need(db.departments, id);
    if (db.conversations.some((c) => c.departmentId === id && !c.done)) throw httpErr(409, 'Phòng còn hội thoại đang mở. Chuyển hoặc đánh dấu xong trước khi xoá.');
    for (const b of db.bots.filter((b) => b.departmentId === id)) stop(b.id);
    db.bots = db.bots.filter((b) => b.departmentId !== id);
    db.departments = db.departments.filter((x) => x.id !== id);
    for (const u of db.users) u.deptIds = (u.deptIds || []).filter((x) => x !== id);
    log(ctx, 'dept_delete', d.name); save(); return { ok: true };
  },

  // ---- Bot (chỉ chủ) ----
  'POST /api/bots': async ({ platform, token, departmentId, label }, _, ctx) => {
    ownerOnly(ctx);
    if (!['zalo', 'telegram'].includes(platform)) throw httpErr(400, 'platform phải là zalo hoặc telegram');
    need(db.departments, departmentId);
    token = String(token || '').trim();
    if (!token) throw httpErr(400, 'Thiếu token bot');
    let info;
    try { info = await conn.verify(platform, token); }
    catch (e) { throw httpErr(400, `${platform === 'zalo' ? 'Zalo' : 'Telegram'}: ${classifyError({ code: e.code, description: e.message, network: e.network }).message}`); }
    const dup = db.bots.find((b) => b.platform === platform && b.info?.id === info.id);
    if (dup) throw httpErr(409, `Bot này đã được kết nối (phòng ${deptName(dup.departmentId)}). Mỗi token chỉ chạy ở một nơi, nếu không sẽ bị lỗi 409.`);
    const bot = { id: uid(), platform, token, departmentId, label: label?.trim() || info.name, info, autoReply: true, mode: 'public', allowed: [], pending: [] };
    db.bots.push(bot); log(ctx, 'bot_add', bot.label, `${platform} → ${deptName(departmentId)}`); save(); run(bot); return pub(bot);
  },
  'POST /api/bots/:id/toggle': ({ run: on }, { id }, ctx) => { ownerOnly(ctx); const b = need(db.bots, id); on ? run(b) : stop(id); log(ctx, 'bot_toggle', b.label, on ? 'bật' : 'dừng'); return pub(b); },
  'PATCH /api/bots/:id': ({ autoReply, mode }, { id }, ctx) => {
    ownerOnly(ctx); const b = need(db.bots, id);
    if (autoReply !== undefined) b.autoReply = !!autoReply;
    if (mode) { if (!['public', 'pairing'].includes(mode)) throw httpErr(400, 'mode phải là public hoặc pairing'); b.mode = mode; }
    log(ctx, 'bot_change', b.label); save(); return pub(b);
  },
  // Ghép nối: người lạ nhắn bot ở chế độ pairing nhận mã 4 số; chủ cho phép / từ chối ở đây.
  'POST /api/bots/:id/pairing': ({ chatId, allow }, { id }, ctx) => {
    ownerOnly(ctx); const b = need(db.bots, id);
    b.pending = (b.pending || []).filter((p) => p.chatId !== chatId);
    if (allow) b.allowed = [...new Set([...(b.allowed || []), String(chatId)])];
    log(ctx, 'bot_pairing', b.label, `${chatId} ${allow ? 'cho phép' : 'từ chối'}`); save(); return pub(b);
  },
  'DELETE /api/bots/:id': (_, { id }, ctx) => {
    ownerOnly(ctx); const b = need(db.bots, id); stop(id); db.bots = db.bots.filter((x) => x.id !== id);
    if (db.settings.notify.botId === id) Object.assign(db.settings.notify, { botId: null, chatId: null, chatName: '' });
    log(ctx, 'bot_remove', b.label); save(); return { ok: true };
  },
  // Xuất hồ sơ vai từng phòng ban ra file .md (mặc định khung-xay-dung/agents/).
  'POST /api/export-profiles': ({ dir, overwrite }, _, ctx) => {
    ownerOnly(ctx); if (!db.company) throw httpErr(400, 'Chưa tạo doanh nghiệp');
    try { return exportProfiles(dir?.trim() || path.join(path.dirname(fileURLToPath(import.meta.url)), 'agents'), db.departments, db.company.name, !!overwrite); }
    catch (e) { throw httpErr(400, 'Không ghi được: ' + e.message); }
  },
};

// Đường không cần đăng nhập: so KHỚP NGUYÊN, không so tiền tố (bài học Javis: tiền tố "/chat" mở luôn "/chatbots").
const PUBLIC_API = new Set(['GET /api/auth/me', 'POST /api/auth/setup', 'POST /api/auth/login', 'POST /api/auth/logout', 'GET /api/health']);

// KHUNG_PUBLIC_HOST: danh sách tên miền, cách nhau dấu phẩy; mục bắt đầu bằng "." nhận mọi tên con (vd .trycloudflare.com).
const PUBLIC_HOSTS = String(process.env.KHUNG_PUBLIC_HOST || '').toLowerCase().split(',').map((s) => s.trim()).filter(Boolean);
function isPublicHost(h) { return !!h && PUBLIC_HOSTS.some((p) => (p.startsWith('.') ? h.endsWith(p) && h.length > p.length : h === p)); }
function httpErr(code, message) { return Object.assign(new Error(message), { code }); }
function need(list, id) { const x = list.find((i) => i.id === id); if (!x) throw httpErr(404, 'Không tìm thấy'); return x; }
function match(method, url) {
  for (const key of Object.keys(routes)) {
    const [m, p] = key.split(' ');
    if (m !== method) continue;
    const re = new RegExp('^' + p.replace(/:(\w+)/g, '(?<$1>[^/]+)') + '$');
    const r = re.exec(url);
    if (r) return { key, fn: routes[key], params: r.groups || {} };
  }
}

const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.ico': 'image/x-icon' };
const server = http.createServer(async (req, res) => {
  const u = new URL(req.url, 'http://x'), url = u.pathname;
  const send = (code, body, type = 'application/json', extra = {}) => { res.writeHead(code, { 'content-type': type, 'cache-control': 'no-store', ...extra }); res.end(typeof body === 'string' || Buffer.isBuffer(body) ? body : JSON.stringify(body)); };
  // Chặn trang web lạ gọi API local (CSRF/DNS-rebinding): chỉ nhận Host là localhost.
  const host = (req.headers.host || '').replace(/:\d+$/, '').toLowerCase();
  // Mở ra ngoài (điện thoại) qua đường hầm https: tên miền phải nằm trong KHUNG_PUBLIC_HOST.
  const remote = isPublicHost(host);
  if (!remote && !['localhost', '127.0.0.1', 'khung.localhost'].includes(host)) return send(403, { error: 'Host không hợp lệ' });
  if (url.startsWith('/api/')) {
    const r = match(req.method, url);
    if (!r) return send(404, { error: 'Không có API này' });
    if (req.method !== 'GET' && req.headers.origin && new URL(req.headers.origin).host !== req.headers.host)
      return send(403, { error: 'Origin không hợp lệ' });
    const token = auth.cookieToken(req), realUser = auth.sessionUser(db, token);
    const openMode = db.users.length === 0 && !db.auth.setupDone; // chưa có chủ: chạy như trước, giao diện nhắc bật đăng nhập
    // Từ ngoài vào: không bao giờ chạy chế độ mở và không cho tạo chủ (người lạ có thể giành quyền chủ).
    if (remote && openMode && r.key !== 'GET /api/health')
      return send(403, { error: 'App chưa bật đăng nhập nên chưa mở ra ngoài. Tạo tài khoản chủ ở máy chạy app (localhost) trước.' });
    const ip = remote ? String(req.headers['cf-connecting-ip'] || req.socket.remoteAddress || '') : (req.socket.remoteAddress || '');
    const ctx = { req, ip, remote, token, realUser, openMode: remote ? false : openMode, user: realUser || (openMode && !remote ? OPEN_OWNER : null), query: u.searchParams };
    if (!ctx.user && !PUBLIC_API.has(r.key)) return send(401, { error: 'Cần đăng nhập', login: true });
    try {
      let raw = ''; for await (const c of req) raw += c;
      const out = (await r.fn(raw ? JSON.parse(raw) : {}, r.params, ctx)) ?? {};
      const extra = ctx.setCookie ? { 'set-cookie': ctx.setCookie + (remote ? '; Secure' : '') } : {};
      if (out.__csv !== undefined) { res.writeHead(200, { 'content-type': 'text/csv; charset=utf-8', 'content-disposition': 'attachment; filename="khach-hang.csv"', ...extra }); return res.end(out.__csv); }
      send(200, out, 'application/json', extra);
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
  tick(); setInterval(tick, 30e3);
});
for (const s of ['SIGINT', 'SIGTERM']) process.on(s, () => { for (const id of [...channels.keys()]) stop(id); try { save(); } catch {} process.exit(0); });
