// Kết nối ra ngoài: Telegram Bot API và Zalo Bot Platform.
// Zalo: https://bot.zaloplatforms.com/docs  (POST https://bot-api.zaloplatforms.com/bot<TOKEN>/<method>)
// Telegram: https://core.telegram.org/bots/api (POST https://api.telegram.org/bot<TOKEN>/<method>)

const BASE = {
  zalo: (t) => `${process.env.ROSE_ZALO_BASE || 'https://bot-api.zaloplatforms.com'}/bot${t}`,
  telegram: (t) => `${process.env.ROSE_TELEGRAM_BASE || 'https://api.telegram.org'}/bot${t}`,
};

async function call(platform, token, method, body = {}, signal) {
  const res = await fetch(`${BASE[platform](token)}/${method}`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(body),
    signal,
  });
  const json = await res.json().catch(() => ({}));
  if (!json.ok) {
    const e = new Error(json.description || `HTTP ${res.status}`);
    e.code = json.error_code || res.status;
    throw e;
  }
  return json.result;
}

// Kiểm tra token, trả thông tin bot.
export async function verify(platform, token) {
  const r = await call(platform, token, 'getMe');
  return platform === 'zalo'
    ? { id: r.id, name: r.account_name }
    : { id: String(r.id), name: '@' + r.username };
}

export function send(platform, token, chatId, text) {
  return call(platform, token, 'sendMessage', { chat_id: chatId, text });
}

// Chuẩn hoá về { chatId, from, text, kind } hoặc null.
export function normalize(platform, u) {
  if (platform === 'zalo') {
    const m = u?.message;
    if (!m) return null;
    return { chatId: m.chat?.id, from: m.from?.display_name || m.from?.id, kind: u.event_name,
      text: m.text || m.caption || (u.event_name?.includes('unsupported') ? '' : `[${u.event_name}]`) };
  }
  const m = u?.message;
  if (!m) return null;
  return { chatId: String(m.chat.id), from: m.from?.first_name || m.from?.username, kind: 'message.text.received',
    text: m.text || m.caption || '[tệp/đa phương tiện]' };
}

// Long polling — dùng khi chạy local, không cần domain/HTTPS.
// Zalo: getUpdates và webhook loại trừ nhau → phải xoá webhook trước. Mỗi lần trả 1 sự kiện.
// Telegram: tương tự, trả mảng và dùng offset.
export function startPolling(bot, onUpdate, onError) {
  const ac = new AbortController();
  let offset = 0;
  (async () => {
    try { await call(bot.platform, bot.token, 'deleteWebhook'); } catch { /* chưa có webhook */ }
    while (!ac.signal.aborted) {
      try {
        if (bot.platform === 'zalo') {
          const r = await call('zalo', bot.token, 'getUpdates', { timeout: 30 }, ac.signal);
          if (r && r.event_name) await onUpdate(r);
        } else {
          const r = await call('telegram', bot.token, 'getUpdates', { offset, timeout: 25 }, ac.signal);
          for (const u of r) { offset = u.update_id + 1; await onUpdate(u); }
        }
        onError(null);
      } catch (e) {
        if (ac.signal.aborted) return;
        // Zalo trả lỗi timeout (408) khi không có tin mới → bình thường.
        if (e.code !== 408) onError(e.message);
        await new Promise((r) => setTimeout(r, e.code === 408 ? 300 : 4000));
      }
    }
  })();
  return () => ac.abort();
}
