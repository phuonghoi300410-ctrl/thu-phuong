#!/usr/bin/env node
// Giữ app chạy trên Windows (VPS đã có systemd lo): app dừng vì lỗi thì 5 giây sau bật lại.
// Dừng hẳn 5 lần trong 2 phút thì thôi, ghi lỗi vào data/giu-chay.log để trợ lý đọc.
// (Ý tưởng học từ watchdog của Javis OS, MIT.)
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const APP = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const LOG = path.join(APP, 'data', 'giu-chay.log');
const log = (t) => { fs.mkdirSync(path.dirname(LOG), { recursive: true }); fs.appendFileSync(LOG, `${new Date().toISOString()} ${t}\n`); };
let deaths = [];
function start() {
  const p = spawn(process.execPath, ['server.mjs'], { cwd: APP, stdio: ['ignore', 'ignore', 'pipe'], windowsHide: true });
  let err = ''; p.stderr.on('data', (d) => { err = (err + d).slice(-2000); });
  p.on('exit', (code) => {
    log(`app dừng (mã ${code}). ${err.trim().split('\n').slice(-3).join(' | ')}`);
    deaths = deaths.filter((t) => Date.now() - t < 120000).concat(Date.now());
    if (deaths.length >= 5) return log('dừng 5 lần trong 2 phút, thôi không bật lại. Trợ lý cần xem lỗi.');
    setTimeout(start, 5000);
  });
}
start();
