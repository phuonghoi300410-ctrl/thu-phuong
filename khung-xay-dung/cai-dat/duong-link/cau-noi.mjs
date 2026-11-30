// Cầu nối cho cloudflared trên máy chỉ ra mạng qua proxy HTTP (vd box Simular: 127.0.0.1:3128).
// Mỗi cổng local được nối thẳng (CONNECT) tới đúng một đích cố định của Cloudflare; không nhận đích nào khác.
// Chạy: node cau-noi.mjs   (dịch vụ khung-cau-noi.service). Đổi proxy: KHUNG_PROXY=host:port
import net from 'node:net';
const [ph, pp] = String(process.env.KHUNG_PROXY || '127.0.0.1:3128').split(':');
const PROXY = { host: ph, port: Number(pp) };
const MAP = { 8443: 'api.trycloudflare.com:443', 7844: 'region1.v2.argotunnel.com:7844', 7845: 'region2.v2.argotunnel.com:7844' };
for (const [port, target] of Object.entries(MAP)) {
  net.createServer((c) => {
    const p = net.connect(PROXY, () => p.write(`CONNECT ${target} HTTP/1.1\r\nHost: ${target}\r\n\r\n`));
    let buf = Buffer.alloc(0), ready = false;
    p.on('data', (d) => {
      if (ready) return;
      buf = Buffer.concat([buf, d]); const i = buf.indexOf('\r\n\r\n'); if (i < 0) return;
      if (!/^HTTP\/1\.[01] 200/.test(buf.toString('latin1', 0, i))) { c.destroy(); p.destroy(); return; }
      ready = true; const rest = buf.subarray(i + 4); if (rest.length) c.write(rest);
      c.pipe(p); p.pipe(c);
    });
    const end = () => { c.destroy(); p.destroy(); }; c.on('error', end); p.on('error', end); c.on('close', end); p.on('close', end);
  }).listen(Number(port), '127.0.0.1', () => console.log(`cau-noi ${port} -> ${target}`));
}
