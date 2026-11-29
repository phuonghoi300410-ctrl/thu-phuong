// Đọc file .env cạnh server.mjs (nếu có) vào process.env. Biến đã đặt sẵn ở hệ thống thì giữ nguyên.
// Phải import đầu tiên trong server.mjs vì store.mjs đọc KHUNG_DATA ngay khi nạp.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const file = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', '.env');
try {
  for (const line of fs.readFileSync(file, 'utf8').split(/\r?\n/)) {
    const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*?)\s*$/);
    if (m && process.env[m[1]] === undefined) process.env[m[1]] = m[2].replace(/^(['"])(.*)\1$/, '$2');
  }
} catch {}
