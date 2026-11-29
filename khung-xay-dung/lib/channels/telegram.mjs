// Telegram Bot API: https://core.telegram.org/bots/api
import { splitText, sleep, classifyError } from '../gateway.mjs';

const BASE = () => process.env.KHUNG_TELEGRAM_BASE || 'https://api.telegram.org';
export const MAX_TIN = 3500; // trần 4096, chừa chỗ an toàn

async function api(token, method, payload = {}, signal) {
  try {
    const r = await fetch(`${BASE()}/bot${token}/${method}`, {
      method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(payload), signal });
    try { return (await r.json()) || {}; }
    catch { return { ok: false, description: `HTTP ${r.status}`, error_code: r.status }; }
  } catch (e) {
    if (signal?.aborted) return { ok: false, aborted: true };
    return { ok: false, description: `${e.name}: ${e.message}`, network: true };
  }
}

// Trong nhóm bot chỉ lên tiếng khi được gọi: tag @bot, reply vào tin của bot, hoặc gõ lệnh /.
export function normalize(upd, me = {}) {
  const m = upd.message;
  if (!m?.chat) return null;
  const type = m.chat.type === 'private' ? 'private' : 'group';
  const text = String(m.text || m.caption || '').trim();
  const mentioned = !!me.username && text.toLowerCase().includes('@' + me.username.toLowerCase());
  const replyToBot = !!m.reply_to_message?.from?.is_bot && String(m.reply_to_message.from.id) === String(me.id);
  return { messageId: `${m.chat.id}:${m.message_id}`, chatId: String(m.chat.id), chatType: type,
    from: m.from?.first_name || m.from?.username || String(m.from?.id ?? ''), kind: 'message',
    text: text || '[tệp/đa phương tiện]', unsupported: false, attachment: '',
    addressed: type === 'private' || mentioned || replyToBot || text.startsWith('/') };
}

export function createChannel(bot, hooks) {
  const ac = new AbortController();
  let offset = 0, failStreak = 0, me = { id: bot.info?.id, username: (bot.info?.name || '').replace(/^@/, '') };
  const status = (state, err) => hooks.onStatus({ state, ...(err || {}) });

  async function loop() {
    status('starting');
    await api(bot.token, 'deleteWebhook', {}, ac.signal); // còn webhook thì getUpdates trả 409
    const first = await api(bot.token, 'getUpdates', { offset: -1, timeout: 0 }, ac.signal); // nuốt tin tồn
    if (first.ok && first.result?.length) offset = first.result.at(-1).update_id + 1;
    while (!ac.signal.aborted) {
      const d = await api(bot.token, 'getUpdates', { offset, timeout: 25, allowed_updates: ['message'] }, ac.signal);
      if (ac.signal.aborted) return;
      if (!d.ok) {
        const c = classifyError({ code: d.error_code, description: d.description, network: d.network });
        if (d.error_code === 409) { status('conflict', { error: c.message, kind: c.kind }); await sleep(15000, ac.signal); continue; }
        if ([401, 403, 404].includes(d.error_code)) { status('error', { error: c.message, kind: c.kind }); await sleep(10000, ac.signal); continue; }
        if (d.error_code === 429) { await sleep((d.parameters?.retry_after || 30) * 1000, ac.signal); continue; }
        failStreak++;
        if (failStreak >= 3) status('error', { error: `${c.message} (gãy ${failStreak} vòng liên tiếp)`, kind: c.kind });
        await sleep(Math.min(10000, 2000 * failStreak), ac.signal); continue;
      }
      failStreak = 0; status('polling');
      for (const upd of d.result || []) {
        offset = upd.update_id + 1; // xác nhận đã nhận
        if (upd.message?.from?.is_bot) continue;
        const m = normalize(upd, me);
        if (!m) continue;
        try { await hooks.onMessage(m); } catch (e) { hooks.onLog?.(`[telegram] xử lý tin lỗi: ${e.message}`); }
      }
    }
  }
  (async () => { while (!ac.signal.aborted) { try { await loop(); } catch (e) { status('error', { error: e.message }); await sleep(5000, ac.signal); } } })();

  return {
    stop: () => ac.abort(),
    async typing(chatId) { await api(bot.token, 'sendChatAction', { chat_id: chatId, action: 'typing' }); },
    async send(chatId, text) {
      for (const chunk of splitText(text, MAX_TIN)) {
        const d = await api(bot.token, 'sendMessage', { chat_id: chatId, text: chunk });
        if (!d.ok) throw new Error(d.description || 'sendMessage lỗi');
      }
    },
  };
}

export async function verify(token) {
  const d = await api(token, 'getMe');
  if (!d.ok) { const e = new Error(d.description || 'getMe lỗi'); e.code = d.error_code; e.network = d.network; throw e; }
  return { id: String(d.result.id), name: '@' + d.result.username };
}
