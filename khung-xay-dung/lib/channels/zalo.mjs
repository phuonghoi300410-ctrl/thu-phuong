// Zalo Bot Platform (API chính thức): https://bot.zaloplatforms.com/docs
// Khác Telegram ở 5 chỗ, cả 5 đều đổi hành vi (rút từ cổng Zalo của Javis OS):
//  1. getUpdates không có offset/update_id → tự chống trùng theo message_id.
//  2. Hết giờ chờ trả {ok:false, description:"Request timeout"} — đó là nhịp rảnh, KHÔNG phải lỗi.
//  3. Tin tối đa 2000 ký tự. 4. Không sửa/xoá được tin. 5. Mỗi lần getUpdates trả một sự kiện.
import { Dedupe, splitText, sleep, classifyError } from '../gateway.mjs';

const BASE = () => process.env.KHUNG_ZALO_BASE || 'https://bot-api.zaloplatforms.com';
export const MAX_TIN = 1900; // trần thật 2000, chừa chỗ an toàn
const NEED_OWNER = new Set([401, 403, 404, 429]);
const IDLE_CODES = new Set([408, 504]);
const IDLE_WORDS = ['request timeout', 'timeout', 'no update', 'no new update', 'empty'];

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

// Hết giờ chờ do CHÍNH máy chủ Zalo đáp mới tính là nhịp rảnh (lỗi mạng của mình thì không).
export function isIdle(d) {
  if (!d || d.network) return false;
  if (NEED_OWNER.has(d.error_code)) return false;
  if (d.error_code != null && !IDLE_CODES.has(d.error_code)) return false;
  const desc = String(d.description || '').trim().toLowerCase();
  return !!desc && IDLE_WORDS.some((w) => desc.includes(w));
}

// Nhận cả ba khuôn phản hồi có thể có thay vì đoán một: result là 1 sự kiện, hoặc mảng, hoặc {updates:[…]}.
export function extractEvents(data) {
  const res = data?.result;
  let raw = [];
  if (Array.isArray(res)) raw = res;
  else if (res && typeof res === 'object') {
    if (res.message || res.event_name) raw = [res];
    else for (const k of ['updates', 'messages', 'events', 'data']) if (Array.isArray(res[k])) { raw = res[k]; break; }
  }
  const out = [];
  for (const it of raw) {
    if (!it || typeof it !== 'object') continue;
    const msg = (it.message && typeof it.message === 'object') ? it.message : (it.message_id ? it : null);
    if (msg) out.push({ event: String(it.event_name || 'message.text.received'), msg });
  }
  return out;
}

// PRIVATE/GROUP → private/group. Thiếu type thì không tin: chat riêng có chat.id trùng id người gửi.
export function chatType(raw, chatId = '', senderId = '') {
  const s = String(raw || '').trim().toLowerCase();
  if (s.startsWith('group')) return 'group';
  if (s) return 'private';
  return chatId && senderId && chatId !== senderId ? 'group' : 'private';
}

function pickUrl(msg, keys) {
  for (const k of keys) {
    const v = msg?.[k];
    if (typeof v === 'string' && v.startsWith('http')) return v;
    if (v && typeof v === 'object') for (const kk of ['url', 'download_url', 'file_url', 'link'])
      if (typeof v[kk] === 'string' && v[kk].startsWith('http')) return v[kk];
  }
  return '';
}

export function normalize(event, msg, botName = '') {
  const chatId = String(msg.chat?.id ?? '');
  const senderId = String(msg.from?.id ?? '');
  const type = chatType(msg.chat?.chat_type, chatId, senderId);
  const unsupported = event.includes('unsupported'); // nhóm đối tượng đặc biệt: Zalo cố ý không chuyển nội dung
  const attach = pickUrl(msg, ['photo_url', 'voice_url', 'file_url', 'sticker_url', 'link_url']);
  const text = String(msg.text || msg.caption || '').trim();
  const addressed = type === 'private' || (!!botName && text.toLowerCase().includes(botName.toLowerCase()));
  return { messageId: String(msg.message_id || ''), chatId, chatType: type, from: msg.from?.display_name || senderId,
    kind: event, text: text || (unsupported ? '' : `[${event.replace('message.', '').replace('.received', '')}]`),
    unsupported, attachment: attach, addressed };
}

export function createChannel(bot, hooks) {
  const ac = new AbortController();
  const dedupe = new Dedupe();
  let botName = bot.info?.name || '';
  let failStreak = 0;
  const status = (state, err) => hooks.onStatus({ state, ...(err || {}) });

  async function who() {
    for (let i = 0; i < 3; i++) {
      const d = await api(bot.token, 'getMe', {}, ac.signal);
      if (d.result?.id) { botName = d.result.account_name || botName; return; }
      await sleep(2 ** i * 1000, ac.signal);
    }
  }

  async function loop() {
    status('starting');
    await api(bot.token, 'deleteWebhook', {}, ac.signal); // webhook bật thì getUpdates không nhận được gì
    await who();
    // Nuốt tin tồn trước lúc bật để khỏi trả lời dội lại câu hỏi từ hôm trước.
    const old = await api(bot.token, 'getUpdates', { timeout: 1 }, ac.signal);
    for (const e of extractEvents(old)) dedupe.seen(e.msg.message_id);
    while (!ac.signal.aborted) {
      const t0 = Date.now();
      const d = await api(bot.token, 'getUpdates', { timeout: 25 }, ac.signal);
      if (ac.signal.aborted) return;
      if (!d.ok && isIdle(d)) {
        failStreak = 0; status('polling');
        if (Date.now() - t0 < 5000) await sleep(2000, ac.signal); // Zalo đáp tức thì: tự ghìm kẻo ăn 429
        continue;
      }
      if (!d.ok) {
        const c = classifyError({ code: d.error_code, description: d.description, network: d.network });
        if (NEED_OWNER.has(d.error_code)) { failStreak = 0; status('error', { error: c.message, kind: c.kind }); await sleep(d.error_code === 429 ? 60000 : 10000, ac.signal); continue; }
        failStreak++; // một vòng gãy lẻ là chuyện đường truyền; chỉ đỏ khi gãy liên tiếp
        if (failStreak >= 3) status('error', { error: `${c.message} (gãy ${failStreak} vòng liên tiếp)`, kind: c.kind });
        await sleep(Math.min(10000, 2000 * failStreak), ac.signal); continue;
      }
      failStreak = 0; status('polling');
      for (const { event, msg } of extractEvents(d)) {
        if (msg.from?.is_bot) continue;              // tin của chính bot dội lại
        if (dedupe.seen(msg.message_id)) continue;
        const m = normalize(event, msg, botName);
        if (!m.chatId) continue;
        try { await hooks.onMessage(m); } catch (e) { hooks.onLog?.(`[zalo] xử lý tin lỗi: ${e.message}`); }
      }
    }
  }
  (async () => { while (!ac.signal.aborted) { try { await loop(); } catch (e) { status('error', { error: e.message }); await sleep(5000, ac.signal); } } })();

  return {
    stop: () => ac.abort(),
    async typing(chatId) { await api(bot.token, 'sendChatAction', { chat_id: chatId, action: 'typing' }); },
    async send(chatId, text) {
      // Chữ trơn: markdown của Zalo có thẻ màu {red}…{/red}, một dấu ngoặc lạc là cả tin bị từ chối.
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
  return { id: String(d.result.id), name: d.result.account_name, canJoinGroups: !!d.result.can_join_groups };
}
