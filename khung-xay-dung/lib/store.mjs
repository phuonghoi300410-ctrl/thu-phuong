// Lưu dữ liệu vào một file JSON. Cách ghi học từ Javis OS (MIT, xem NOTICE.md), viết lại cho Node:
// - Ghi ra file tạm, fsync, giữ bản tốt trước đó ở .bak, rồi rename: mất điện giữa chừng không làm hỏng file thật.
// - Đọc hỏng thì thử .bak; cả hai hỏng thì DỪNG, không bao giờ khởi tạo dữ liệu rỗng rồi ghi đè lên file thật
//   (Javis từng mất tên miền, mật khẩu, khoá của khách vì đọc hỏng trả về mặc định rồi lần ghi sau đè lên).
// - Mỗi ngày chụp một bản vào data/backups/, giữ 14 bản.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const DIR = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'data');
export const FILE = process.env.KHUNG_DATA || path.join(DIR, 'khung.json');
export const DATA_DIR = path.dirname(FILE);
const BAK = FILE + '.bak';
const EMPTY = { company: null, departments: [], bots: [], inbox: [] };

let db;
function readJson(f) { return JSON.parse(fs.readFileSync(f, 'utf8')); }
export function load() {
  if (db) return db;
  if (!fs.existsSync(FILE) && !fs.existsSync(BAK)) { db = structuredClone(EMPTY); return db; }
  try { db = { ...EMPTY, ...readJson(FILE) }; return db; }
  catch (e1) {
    try { db = { ...EMPTY, ...readJson(BAK) }; console.error(`⚠️ ${FILE} hỏng (${e1.message}). Đã dùng bản dự phòng ${BAK}.`); return db; }
    catch {
      const msg = `Không đọc được dữ liệu: ${FILE} và ${BAK} đều hỏng hoặc thiếu. Dừng để không ghi đè. ` +
        `Lấy bản gần nhất trong ${path.join(DATA_DIR, 'backups')} chép đè lên ${FILE} rồi bật lại.`;
      const err = new Error(msg); err.fatal = true; throw err;
    }
  }
}
export function save() {
  fs.mkdirSync(DATA_DIR, { recursive: true });
  const tmp = FILE + '.tmp', body = JSON.stringify(db, null, 2);
  const fd = fs.openSync(tmp, 'w', 0o600);
  try { fs.writeSync(fd, body); fs.fsyncSync(fd); } finally { fs.closeSync(fd); }
  if (fs.existsSync(FILE)) { try { fs.copyFileSync(FILE, BAK); } catch {} }
  for (let i = 0; ; i++) { // Windows: file có thể đang bị chương trình khác (diệt virus, OneDrive) giữ trong chốc lát
    try { fs.renameSync(tmp, FILE); return; }
    catch (e) { if (i >= 5 || !['EPERM', 'EBUSY', 'EACCES'].includes(e.code)) throw e; Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 100); }
  }
}
// Bản chụp hằng ngày. Trả về đường dẫn vừa ghi, hoặc null nếu hôm nay đã có.
// Tên bản sao lưu theo tên file dữ liệu (khung.json → khung-YYYY-MM-DD.json, minh-phat.json → minh-phat-…), để hai bản app
// dùng chung một thư mục không ghi đè nhau (lỗi thật 29/11: hai bản cùng ghi khung-<ngày>.json, file dính vào nhau, hỏng).
// Ghi qua file tạm rồi đổi tên (không bao giờ có file ghi dở), đọc lại kiểm tra JSON trước khi coi là xong.
const BASE = path.basename(FILE).replace(/\.json$/i, '').replace(/[^\w.-]/g, '_') || 'khung';
const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
export function dailyBackup(day, keep = 14) {
  const dir = path.join(DATA_DIR, 'backups'); fs.mkdirSync(dir, { recursive: true });
  const f = path.join(dir, `${BASE}-${day}.json`);
  if (fs.existsSync(f)) return null;
  const tmp = `${f}.${process.pid}.tmp`, body = JSON.stringify(db);
  fs.writeFileSync(tmp, body, { mode: 0o600 });
  JSON.parse(fs.readFileSync(tmp, 'utf8'));
  fs.renameSync(tmp, f);
  const re = new RegExp(`^${esc(BASE)}-\\d{4}-\\d{2}-\\d{2}\\.json$`);
  const all = fs.readdirSync(dir).filter((x) => re.test(x)).sort();
  for (const old of all.slice(0, Math.max(0, all.length - keep))) fs.rmSync(path.join(dir, old), { force: true });
  return f;
}
export const uid = () => Math.random().toString(36).slice(2, 10);
