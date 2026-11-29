// Nhật ký thao tác: ai làm gì, lúc nào. Ý tưởng từ security_log của Javis OS (MIT): mỗi sự kiện một dòng JSONL,
// xoay vòng ở 1 MB, KHÔNG BAO GIỜ ghi mật khẩu, token hay nội dung khoá.
import fs from 'node:fs';
import path from 'node:path';
import { DATA_DIR } from './store.mjs';

const FILE = path.join(DATA_DIR, 'audit.jsonl');
const MAX = 1024 * 1024;
// Mức: info (thường), warn (đáng để ý), alert (báo chủ ngay).
export const EVENTS = {
  login_ok: 'info', login_fail: 'warn', login_locked: 'alert', logout: 'info', setup_owner: 'warn',
  user_add: 'warn', user_change: 'warn', user_password: 'warn', user_disable: 'warn',
  company_create: 'info', dept_add: 'info', dept_change: 'info', dept_delete: 'warn',
  bot_add: 'warn', bot_remove: 'warn', bot_toggle: 'info', bot_change: 'info', bot_pairing: 'warn',
  conv_reply: 'info', conv_mode: 'info', conv_transfer: 'info', conv_change: 'info',
  task_add: 'info', task_change: 'info', task_ask: 'info', task_answer: 'info',
  settings_change: 'info', pause: 'warn', export_csv: 'warn', urgent: 'alert', notify_fail: 'warn', backup_fail: 'warn',
};
export function record(event, { user, ip, target, detail } = {}) {
  const row = { at: new Date().toISOString(), event, level: EVENTS[event] || 'info', user: user?.username || null, ip: ip || null,
    target: target ?? null, detail: detail == null ? null : String(detail).slice(0, 300) };
  try {
    fs.mkdirSync(DATA_DIR, { recursive: true });
    if (fs.existsSync(FILE) && fs.statSync(FILE).size > MAX) fs.renameSync(FILE, FILE.replace(/\.jsonl$/, '.1.jsonl'));
    fs.appendFileSync(FILE, JSON.stringify(row) + '\n', { mode: 0o600 });
  } catch (e) { console.error('Không ghi được nhật ký:', e.message); }
  return row;
}
export function recent(limit = 200, { event, user } = {}) {
  let rows = [];
  for (const f of [FILE.replace(/\.jsonl$/, '.1.jsonl'), FILE]) {
    try { rows = rows.concat(fs.readFileSync(f, 'utf8').split('\n').filter(Boolean).map((l) => { try { return JSON.parse(l); } catch { return null; } }).filter(Boolean)); } catch {}
  }
  if (event) rows = rows.filter((r) => r.event === event);
  if (user) rows = rows.filter((r) => r.user === user);
  return rows.slice(-limit).reverse();
}
