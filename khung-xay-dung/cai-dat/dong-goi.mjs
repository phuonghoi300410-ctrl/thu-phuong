#!/usr/bin/env node
// Đóng gói sạch để cài cho doanh nghiệp khác: node cai-dat/dong-goi.mjs  →  dist/khung-xay-dung-<phiên bản>.zip
// Chỉ lấy file trong DANH SÁCH CHO PHÉP. Không bao giờ có: data/ (token, tin khách), tai-lieu/ thật, .env, tien-do.json, agents/.
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const APP = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const ver = JSON.parse(fs.readFileSync(path.join(APP, 'package.json'), 'utf8')).version;
const name = `khung-xay-dung-${ver}`, DIST = path.join(APP, 'dist'), OUT = path.join(DIST, name);
const ALLOW = ['server.mjs', 'package.json', 'lib', 'public', 'bo-mau', 'cai-dat', 'huong-dan', 'tai-lieu/README.md',
  'CLAUDE.md', 'BAT-DAU-TAI-DAY.md', 'SKILL.md', 'NOTICE.md', '.env.mau', '.gitignore', '.gitattributes'];
const DENY = [/(^|\/)data\//, /(^|\/)\.env$/, /tien-do\.json$/, /chay-an\.vbs$/, /^agents\//, /\.tmp$/]; // agents/ ở gốc là hồ sơ xuất riêng; bo-mau/*/agents là sổ tay, được đóng gói
// Dấu hiệu khoá bị lọt: token Telegram, khoá Anthropic, token Claude.
const SECRET = [/\b\d{6,12}:[A-Za-z0-9_-]{30,}\b/, /sk-ant-[A-Za-z0-9_-]{20,}/, /CLAUDE_CODE_OAUTH_TOKEN=[A-Za-z0-9_-]{20,}/];
const CRLF = /\r\n/g;

fs.rmSync(OUT, { recursive: true, force: true }); fs.mkdirSync(OUT, { recursive: true });
const copied = [];
function copy(rel) {
  const src = path.join(APP, rel), st = fs.statSync(src);
  if (st.isDirectory()) { for (const f of fs.readdirSync(src)) copy(path.posix.join(rel, f)); return; }
  if (DENY.some((re) => re.test(rel))) return;
  let text = fs.readFileSync(src);
  if (/\.(sh|service)$/.test(rel)) text = Buffer.from(text.toString('utf8').replace(CRLF, '\n')); // chạy trên Linux: bắt buộc LF
  if (SECRET.some((re) => re.test(text.toString('utf8')))) { console.error(`DỪNG: ${rel} có chuỗi giống khoá/token. Gỡ ra rồi đóng gói lại.`); process.exit(1); }
  fs.mkdirSync(path.dirname(path.join(OUT, rel)), { recursive: true });
  fs.writeFileSync(path.join(OUT, rel), text); copied.push(rel);
}
for (const rel of ALLOW) if (fs.existsSync(path.join(APP, rel))) copy(rel);
fs.copyFileSync(path.join(APP, 'cai-dat', 'tien-do.mau.json'), path.join(OUT, 'cai-dat', 'tien-do.mau.json'));
fs.writeFileSync(path.join(OUT, 'PHIEN-BAN.txt'), `Khung Xây dựng ${ver}\nĐóng gói: ${new Date().toISOString().slice(0, 10)}\n`);

const zip = path.join(DIST, name + '.zip');
fs.rmSync(zip, { force: true });
// Windows: tar.exe của Windows (tar của Git Bash không tạo được zip). macOS: tar (bsdtar). Linux: zip, thiếu thì python3.
// GNU tar trên Linux KHÔNG tạo zip (nó ghi tar mang đuôi .zip), nên Linux không dùng tar.
const run = (cmd, args) => execFileSync(cmd, args, { cwd: DIST, stdio: 'ignore' });
if (process.platform === 'win32') run(path.join(process.env.SystemRoot || 'C:\\Windows', 'System32', 'tar.exe'), ['-a', '-c', '-f', name + '.zip', name]);
else if (process.platform === 'darwin') run('tar', ['-a', '-c', '-f', name + '.zip', name]);
else { try { run('zip', ['-qr', name + '.zip', name]); } catch { run('python3', ['-m', 'zipfile', '-c', name + '.zip', name]); } }
if (fs.readFileSync(zip).subarray(0, 2).toString() !== 'PK') { console.error('DỪNG: file tạo ra không phải zip.'); process.exit(1); }
console.log(`Đã đóng gói ${copied.length + 1} file → ${zip}`);
