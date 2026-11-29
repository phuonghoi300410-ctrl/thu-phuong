---
name: khung-xay-dung
description: Tạo bộ phòng ban chuẩn cho doanh nghiệp (Ban Giám đốc, Kinh doanh, Marketing, CSKH, Kế toán–Tài chính, Nhân sự, Hành chính + các phòng tuỳ chọn), kết nối bot Zalo / Telegram vào từng phòng và vận hành hộp thư khách hàng (tiếp quản, chuyển phòng, hạn phản hồi, giờ làm việc, báo cáo). Dùng khi người dùng nhắc "khung xây dựng", "tạo phòng ban", "kết nối bot Zalo/Telegram cho doanh nghiệp".
---

# Khung Xây dựng — Phòng ban, Bot và Hộp thư khách cho doanh nghiệp

Ứng dụng local độc lập, không phụ thuộc thư viện (Node ≥ 18), không liên quan Phanes/Javis lúc chạy.
Địa chỉ: **http://localhost:4747** (hoặc `http://khung.localhost:4747`).

## Chạy
```bash
cd khung-xay-dung && npm start        # đổi cổng: PORT=5000 npm start
```

## Dùng (5 tab)
1. **Phòng ban**: tạo doanh nghiệp, chọn phòng (7 phòng cơ bản `core` + 6 phòng tuỳ ngành, hoặc tự đặt tên). Mỗi phòng có chức năng, lời chào, **FAQ** (`từ khoá => câu trả lời`, khớp cả không dấu), lời báo "đã chuyển người", **hạn phản hồi (SLA)** và từ khoá gợi ý chuyển phòng. Xuất hồ sơ vai ra `.md`.
2. **Bot**: chọn Zalo/Telegram + phòng + dán token → Khung Xây dựng kiểm tra rồi nhận tin bằng long polling (không cần domain/HTTPS). Chế độ *khách* (ai nhắn cũng trả lời) hoặc *nội bộ* (ghép nối bằng mã 4 số, chủ bấm Cho phép).
3. **Hộp thư**: mọi hội thoại theo phòng. Lọc: Cần trả lời / Quá hạn / Người đang tiếp quản / Đã xong. Công tắc **Tự động | Tôi trả lời** (gửi tin tay = tiếp quản, bot im với khách đó), **chuyển phòng** (Khung Xây dựng gợi ý khi tin có từ khoá của phòng khác), thẻ + ghi chú khách, đánh dấu Xong.
4. **Báo cáo**: mỗi phòng: đang chờ, quá hạn, tin khách và tin bot hôm nay; xuất CSV danh sách khách.
5. **Cài đặt**: giờ làm việc (ngoài giờ bot báo đã ghi nhận), **Tạm dừng khẩn cấp** tất cả bot.

## Bot trả lời thế nào (an toàn, không bịa)
Có FAQ khớp → trả lời FAQ. Chỉ chào → lời chào của phòng. Còn lại → **không bịa**: báo đã chuyển người, đánh dấu "cần trả lời", bắt đầu đếm hạn phản hồi (báo 1 lần mỗi lượt chờ). Nhóm: chỉ lên tiếng khi được tag/reply/gọi tên. Tạm dừng, tắt "tự trả lời" hoặc người đang tiếp quản thì bot chỉ ghi tin.

## Lấy token
- **Zalo**: Zalo Bot Platform — https://bot.zaloplatforms.com/docs (Zalo Bot Manager → Tạo bot; token gửi qua tin nhắn; API `https://bot-api.zaloplatforms.com/bot<TOKEN>/<method>`).
- **Telegram**: @BotFather → `/newbot`.

## Cấu trúc
- `server.mjs` — HTTP + REST API, chỉ nghe `127.0.0.1`, chặn Host/Origin lạ; hộp thư, tiếp quản, chuyển phòng, báo cáo.
- `lib/departments.mjs` — mẫu phòng ban (chức năng, lời chào, từ khoá chuyển phòng, SLA). Sửa file này để đổi bộ chuẩn.
- `lib/connectors.mjs` — sổ đăng ký kênh; `lib/channels/zalo.mjs`, `telegram.mjs` — mỗi kênh một file. Thêm kênh mới = thêm một file.
- `lib/gateway.mjs` — cắt tin theo trần ký tự, chống trùng, hàng đợi từng cuộc chat, dịch lỗi ra tiếng người.
- `lib/text.mjs` — so khớp tiếng Việt không dấu, FAQ, gợi ý phòng, giờ làm việc (UTC+7).
- `lib/agents.mjs` — xuất hồ sơ vai từng phòng ra `khung-xay-dung/agents/*.md`.
- `lib/store.mjs` — lưu `data/khung.json` (quyền 0600, đã `.gitignore`; chứa token và tin khách — không commit/chia sẻ).
- `public/index.html` — giao diện. `NOTICE.md` — ghi công.

## Chưa có (làm tiếp khi cần)
- Trả lời bằng AI (cần API key và tài liệu của từng phòng; nếu làm phải có bước "chỉ trả lời theo tài liệu").
- Việc nội bộ giữa phòng ban (kanban), nhắc hẹn/báo cáo định kỳ gửi về Telegram của chủ.
- Zalo cá nhân (API không chính thức, có thể bị khoá tài khoản): chỉ cần khi phải vào nhóm Zalo.
- Webhook HTTPS (production): Zalo `setWebhook` + header `X-Bot-Api-Secret-Token`.

## Ghi chú
- Chỉ nhận tin khi máy chạy Khung Xây dựng đang bật. Mỗi token chỉ chạy được ở một nơi (trùng sẽ lỗi 409; Khung Xây dựng chặn kết nối trùng).
- Zalo: tài khoản nhóm đặc biệt (trẻ em…) trả sự kiện `message.unsupported.received` → Khung Xây dựng không trả lời.
- Test không cần mạng: `KHUNG_ZALO_BASE` / `KHUNG_TELEGRAM_BASE` trỏ tới server giả.
