// Đăng nhập và phân quyền theo chức vụ. Cách làm học từ cổng đăng nhập của Javis OS (MIT, xem NOTICE.md), viết lại cho Node,
// và mở rộng: Javis chỉ có một chủ máy, Khung có nhiều người, mỗi người một vai và một số phòng.
//  - Mật khẩu băm pbkdf2-sha256 120.000 vòng, salt 16 byte, so bằng timingSafeEqual.
//  - Phiên: token ngẫu nhiên đưa vào cookie HttpOnly; trên đĩa chỉ lưu bản băm sha256 (chặt hơn Javis, Javis lưu thô).
//  - Sai 8 lần trong 15 phút từ một máy → khoá 5 phút; mỗi lần sai chậm 0,5 giây.
//  - Đã từng có chủ thì không bao giờ mở lại form tạo chủ (Javis 22/11: mất mật khẩu → người lạ tạo được tài khoản).
import crypto from 'node:crypto';

export const ROLES = {
  chu: { name: 'Chủ / Ban Giám đốc', desc: 'Thấy và chỉnh mọi thứ: phòng ban, bot, người dùng, cài đặt.' },
  'quan-ly': { name: 'Trưởng phòng', desc: 'Hộp thư và việc của phòng mình; sửa FAQ, tài liệu, lời chào của phòng mình.' },
  'nhan-vien': { name: 'Nhân viên', desc: 'Hộp thư và việc của phòng mình: trả lời khách, chuyển phòng, nhận việc.' },
};
const ITER = 120000, KEYLEN = 32;
export const cleanPassword = (p) => String(p ?? '').trim(); // bàn phím điện thoại hay chèn dấu cách thừa
export function hashPassword(p, salt = crypto.randomBytes(16).toString('hex')) {
  return { salt, hash: crypto.pbkdf2Sync(cleanPassword(p), salt, ITER, KEYLEN, 'sha256').toString('hex') };
}
export function checkPassword(p, user) {
  if (!user?.salt || !user?.hash) return false;
  const a = Buffer.from(hashPassword(p, user.salt).hash, 'hex'), b = Buffer.from(user.hash, 'hex');
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}
export const validPassword = (p) => cleanPassword(p).length >= 8;
const sha = (t) => crypto.createHash('sha256').update(t).digest('hex');

// ---- Phiên ----
const H = 3600e3;
export function newSession(db, user, { remember, ip, ua }) {
  const token = crypto.randomBytes(32).toString('base64url');
  db.sessions ||= {};
  db.sessions[sha(token)] = { uid: user.id, created: Date.now(), last: Date.now(), remember: !!remember, ip: ip || '', ua: String(ua || '').slice(0, 120) };
  return token;
}
export function sessionUser(db, token) {
  if (!token || !db.sessions) return null;
  const k = sha(token), s = db.sessions[k]; if (!s) return null;
  const now = Date.now();
  const dead = s.remember ? now - s.last > 30 * 24 * H : (now - s.last > 4 * H || now - s.created > 24 * H);
  const u = (db.users || []).find((x) => x.id === s.uid);
  if (dead || !u || u.disabled) { delete db.sessions[k]; return null; }
  if (now - s.last > 60e3) s.last = now; // gia hạn khi đang dùng (ghi đĩa ở lần save kế tiếp)
  return u;
}
export const dropSession = (db, token) => { if (token && db.sessions) delete db.sessions[sha(token)]; };
export const dropUserSessions = (db, uidv) => { for (const [k, s] of Object.entries(db.sessions || {})) if (s.uid === uidv) delete db.sessions[k]; };
export const cookieToken = (req) => (req.headers.cookie || '').split(';').map((x) => x.trim().split('=')).find(([k]) => k === 'khung_sid')?.[1] || null;
export const setCookie = (token, remember) => `khung_sid=${token}; HttpOnly; SameSite=Lax; Path=/${remember ? '; Max-Age=' + 30 * 24 * 3600 : ''}`;
export const clearCookie = () => 'khung_sid=; HttpOnly; SameSite=Lax; Path=/; Max-Age=0';

// ---- Chống dò mật khẩu ----
const fails = new Map(); // ip -> { n, first, lockUntil }
export function locked(ip) { const f = fails.get(ip); return !!(f?.lockUntil && f.lockUntil > Date.now()); }
export function noteFail(ip) {
  const now = Date.now(); let f = fails.get(ip);
  if (!f || now - f.first > 15 * 60e3) f = { n: 0, first: now, lockUntil: 0 };
  f.n++; if (f.n >= 8) { f.lockUntil = now + 5 * 60e3; f.n = 0; f.first = now; }
  fails.set(ip, f); return f.lockUntil > now;
}
export const clearFails = (ip) => fails.delete(ip);

// ---- Quyền ----
export const publicUser = (u) => u && { id: u.id, username: u.username, name: u.name, title: u.title || '', role: u.role, deptIds: u.deptIds || [], disabled: !!u.disabled };
export const isOwner = (u) => u?.role === 'chu';
export const inDept = (u, deptId) => isOwner(u) || (u?.deptIds || []).includes(deptId);
export const canEditDept = (u, deptId) => isOwner(u) || (u?.role === 'quan-ly' && inDept(u, deptId));
