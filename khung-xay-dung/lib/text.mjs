// Xử lý chữ tiếng Việt: bỏ dấu để so khớp từ khoá (khách gõ có dấu hay không dấu đều khớp).
export const norm = (s) => String(s ?? '').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/gi, 'd')
  .toLowerCase().replace(/[^a-z0-9@\/ ]+/g, ' ').replace(/\s+/g, ' ').trim();

const has = (hay, kw) => { const k = norm(kw); return !!k && ` ${hay} `.includes(` ${k} `); };

// FAQ của phòng: mỗi mục { keywords:[…], answer }. Từ khoá dài (cụm) thắng từ khoá ngắn.
export function matchFaq(dept, text) {
  const t = norm(text); let best = null, bestLen = 0;
  for (const f of dept.faq || []) for (const kw of f.keywords || []) {
    if (has(t, kw) && norm(kw).length > bestLen) { best = f; bestLen = norm(kw).length; }
  }
  return best;
}

// Tin này có vẻ thuộc phòng khác? Chỉ GỢI Ý để người quyết, không tự chuyển.
// contract: khách đã ký hợp đồng chưa. routeWordsBefore chỉ tính khi CHƯA ký, routeWordsAfter chỉ khi ĐÃ ký
// (ví dụ tiền: trước hợp đồng là Kinh doanh, sau hợp đồng là Kế toán). Phòng hiện tại cũng được xét: nếu từ khoá
// dài nhất thuộc chính phòng đang giữ khách thì không gợi ý chuyển.
export function suggestDepartment(depts, currentId, text, contract = false) {
  const t = norm(text); let best = null, bestLen = 0;
  for (const d of depts) {
    const words = [...(d.routeWords || []), ...(contract ? d.routeWordsAfter || [] : d.routeWordsBefore || [])];
    for (const kw of words) if (has(t, kw) && norm(kw).length > bestLen) { best = d; bestLen = norm(kw).length; }
  }
  return best && best.id !== currentId ? best : null;
}
export const matchAny = (text, words) => { const t = norm(text); return (words || []).find((w) => has(t, w)) || null; };

export const isGreeting = (text) => { const t = norm(text); return t.split(' ').length <= 4 && /^(\/start|xin chao|chao|hello|hi|alo|ad oi|shop oi|em oi|chi oi|anh oi)\b/.test(t); };

// "từ khoá 1, từ khoá 2 => câu trả lời" mỗi dòng một mục.
export function parseFaq(textBlock) {
  return String(textBlock || '').split('\n').map((l) => l.trim()).filter(Boolean).map((l) => {
    const i = l.indexOf('=>'); if (i < 0) return null;
    const keywords = l.slice(0, i).split(',').map((s) => s.trim()).filter(Boolean), answer = l.slice(i + 2).trim();
    return keywords.length && answer ? { keywords, answer } : null;
  }).filter(Boolean);
}
export const faqToText = (faq) => (faq || []).map((f) => `${f.keywords.join(', ')} => ${f.answer}`).join('\n');

// Giờ làm việc theo múi giờ Việt Nam. days: 1=Thứ hai … 7=Chủ nhật.
export function withinHours(h, now = new Date()) {
  if (!h?.enabled) return true;
  const p = Object.fromEntries(new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Ho_Chi_Minh', weekday: 'short', hour: '2-digit', minute: '2-digit', hour12: false })
    .formatToParts(now).map((x) => [x.type, x.value]));
  const day = { Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6, Sun: 7 }[p.weekday];
  const cur = Number(p.hour) % 24 * 60 + Number(p.minute);
  const [sh, sm] = String(h.start).split(':').map(Number), [eh, em] = String(h.end).split(':').map(Number);
  return (h.days || []).includes(day) && cur >= sh * 60 + sm && cur < eh * 60 + em;
}
