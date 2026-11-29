// Phần dùng chung của mọi kênh bot. Công thức học từ lớp cổng bot của Javis OS (MIT, xem NOTICE.md),
// viết lại cho Khung Xây dựng, không phụ thuộc Phanes.

// Cắt tin dài theo trần của nền tảng, ưu tiên cắt ở xuống dòng / khoảng trắng để không gãy giữa chữ.
export function splitText(text, max) {
  text = String(text ?? '');
  if (text.length <= max) return [text];
  const out = [];
  while (text.length > max) {
    let cut = Math.max(text.lastIndexOf('\n', max), text.lastIndexOf(' ', max));
    if (cut < max * 0.5) cut = max;
    out.push(text.slice(0, cut).trimEnd());
    text = text.slice(cut).trimStart();
  }
  if (text) out.push(text);
  return out;
}

// Zalo getUpdates không có offset → phải tự nhớ message_id đã xử lý để không trả lời hai lần.
export class Dedupe {
  constructor(max = 2000) { this.max = max; this.set = new Set(); }
  seen(id) {
    id = String(id ?? '');
    if (!id) return false; // không có id thì thà trả lời hai lần còn hơn bỏ sót
    if (this.set.has(id)) return true;
    this.set.add(id);
    if (this.set.size > this.max) this.set.delete(this.set.values().next().value);
    return false;
  }
}

// Mỗi cuộc chat xử lý lần lượt: tin đến dồn dập vẫn trả lời đúng thứ tự, không đan xen.
export class ChatQueue {
  constructor() { this.tails = new Map(); }
  run(chatId, fn) {
    const prev = this.tails.get(chatId) || Promise.resolve();
    const next = prev.catch(() => {}).then(fn);
    this.tails.set(chatId, next);
    next.finally(() => { if (this.tails.get(chatId) === next) this.tails.delete(chatId); }).catch(() => {});
    return next;
  }
}

export const sleep = (ms, signal) => new Promise((res) => {
  const t = setTimeout(res, ms);
  signal?.addEventListener('abort', () => { clearTimeout(t); res(); }, { once: true });
});

// Lỗi kỹ thuật → câu tiếng người, nói thẳng việc chủ cần làm (đèn đỏ chỉ khi chủ phải ra tay).
export function classifyError({ code, description, network }) {
  if (network) return { kind: 'network', needsOwner: false, message: `Không nối được ra nền tảng (${description}). Kiểm tra Internet của máy chạy Khung Xây dựng.` };
  switch (code) {
    case 401: return { kind: 'auth', needsOwner: true, message: 'Token sai hoặc đã bị đặt lại. Lấy token mới rồi gỡ và kết nối lại bot.' };
    case 403: return { kind: 'forbidden', needsOwner: true, message: 'Nền tảng từ chối bot này (bị chặn hoặc bị khoá). Kiểm tra bot ở trang quản lý của nền tảng.' };
    case 404: return { kind: 'gone', needsOwner: true, message: 'Không tìm thấy bot: token sai hoặc bot đã bị xoá.' };
    case 409: return { kind: 'conflict', needsOwner: true, message: 'Token này đang được chạy ở nơi khác (hoặc còn webhook). Mỗi token chỉ chạy được ở một nơi.' };
    case 429: return { kind: 'rate', needsOwner: false, message: 'Gọi quá dày, nền tảng bắt chờ. Khung Xây dựng tự nghỉ rồi thử lại.' };
    default: return { kind: 'other', needsOwner: false, message: description || `Lỗi ${code ?? ''}`.trim() };
  }
}
