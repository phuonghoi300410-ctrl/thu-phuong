#!/usr/bin/env node
// Máy kiểm từng chặng: node cai-dat/kiem.mjs <số chặng>. In DAT hoặc LOI kèm lý do. Không in token.
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
const chang = Number(process.argv[2] || 1);
const PORT = Number(process.env.PORT || 4747), URL = `http://localhost:${PORT}`;
const loi = [], ok = [];
const check = (cond, okMsg, errMsg) => (cond ? ok : loi).push(cond ? okMsg : errMsg);

async function state() {
  try { const r = await fetch(URL + '/api/health', { signal: AbortSignal.timeout(5000) }); return await r.json(); }
  catch { return null; }
}

const major = Number(process.versions.node.split('.')[0]);
check(major >= 18, `Node ${process.versions.node}`, `Node ${process.versions.node} quá cũ, cần 18 trở lên`);
let claude = false;
try { execFileSync(process.platform === 'win32' ? 'where' : 'which', ['claude'], { stdio: 'ignore' }); claude = true; } catch {}
ok.push(claude ? 'Có Claude Code dòng lệnh (AI trả lời được)' : 'CHÚ Ý: chưa có Claude Code dòng lệnh, AI chưa chạy, FAQ vẫn chạy');

const s = await state();
check(!!s, `App đang chạy ở ${URL}`, `App chưa chạy ở ${URL}: chạy npm start`);
if (s && chang >= 2) {
  check(!!s.company, `Công ty: ${s.company}`, 'Chưa tạo công ty');
  check(s.departments >= 1, `${s.departments} phòng ban`, 'Chưa có phòng ban');
  check(s.loginOn, `Đã bật đăng nhập (${s.users} người dùng)`, 'Chưa bật đăng nhập: tab Người dùng → Tạo tài khoản chủ');
}
if (s && chang >= 3) {
  check(s.readyDepartments >= 1, `${s.readyDepartments} phòng có FAQ hoặc tài liệu AI`, 'Chưa phòng nào có FAQ hoặc tài liệu');
}
const bots = (p) => (s?.bots || []).filter((b) => b.platform === p);
const live = (p) => bots(p).filter((b) => b.running && b.state !== 'error' && !b.error);
if (s && chang === 4) check(live('telegram').length >= 1, `${live('telegram').length} bot Telegram đang chạy`, bots('telegram').length ? `Bot Telegram có nhưng chưa chạy: ${bots('telegram')[0].error || bots('telegram')[0].state}` : 'Chưa kết nối bot Telegram');
if (s && chang === 5) check(live('zalo').length >= 1, `${live('zalo').length} bot Zalo đang chạy`, bots('zalo').length ? `Bot Zalo có nhưng chưa chạy: ${bots('zalo')[0].error || bots('zalo')[0].state}` : 'Chưa kết nối bot Zalo');
if (s && chang === 6) {
  const any = (s.bots || []).filter((b) => b.running && !b.error);
  check(any.length >= 1, `${any.length} bot đang chạy`, 'Không có bot nào đang chạy');
  check(s.notify, 'Đã chọn nơi nhận báo cáo sáng và báo động khẩn', 'Chưa chọn nơi nhận báo cáo (tab Cài đặt)');
  let auto = false;
  if (process.platform === 'win32') auto = fs.existsSync(`${process.env.APPDATA}\Microsoft\Windows\Start Menu\Programs\Startup\KhungXayDung.lnk`);
  else { try { auto = execFileSync('systemctl', ['is-enabled', process.env.KHUNG_NAME || 'khung-xay-dung'], { encoding: 'utf8' }).trim() === 'enabled'; } catch {} }
  check(auto, 'Đã cài tự bật', 'Chưa cài tự bật (Windows: cai-dat/tu-bat-windows.ps1; VPS: cai-dat/cai-vps.sh)');
}
for (const m of ok) console.log('  ✓ ' + m);
for (const m of loi) console.log('  ✗ ' + m);
console.log(loi.length ? `LOI chặng ${chang}` : `DAT chặng ${chang}`);
process.exit(loi.length ? 1 : 0);
