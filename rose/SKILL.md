---
name: rose
description: Tạo bộ phòng ban chuẩn cho doanh nghiệp (Ban Giám đốc, Kinh doanh, Marketing, CSKH, Kế toán–Tài chính, Nhân sự, Hành chính + các phòng tuỳ chọn) và kết nối bot Zalo / Telegram vào từng phòng. Dùng khi người dùng nhắc "rose", "tạo phòng ban", "kết nối bot Zalo/Telegram cho doanh nghiệp".
---

# Rose — Phòng ban & Bot cho doanh nghiệp

Ứng dụng local, không phụ thuộc thư viện (Node ≥ 18). Địa chỉ: **http://localhost:4747** (hoặc `http://rose.localhost:4747`).

## Chạy
```bash
cd rose && npm start        # đổi cổng: PORT=5000 npm start
```

## Dùng
1. Mở trang → nhập tên doanh nghiệp → tick phòng ban → **Tạo**. Mặc định chọn sẵn 7 phòng cơ bản (`core`); thêm được 6 phòng tuỳ ngành (Mua hàng, Kho vận, Sản xuất–Vận hành, CNTT, Pháp chế, R&D) hoặc phòng tự đặt tên.
2. Mỗi phòng có mô tả, danh sách chức năng và **tin nhắn tự trả lời** sửa được (`{{company}}`, `{{department}}`).
3. **Kết nối bot**: chọn Zalo/Telegram + phòng ban + dán token → Rose gọi `getMe` kiểm tra rồi bật nhận tin bằng long polling (không cần domain/HTTPS).
4. Tin khách nhắn vào bot được ghi vào mục "Tin nhắn gần đây" theo đúng phòng và tự trả lời.

## Lấy token
- **Zalo**: Zalo Bot Platform — https://bot.zaloplatforms.com/docs (API: `https://bot-api.zaloplatforms.com/bot<TOKEN>/<method>`; `getUpdates` và webhook loại trừ nhau — Rose tự `deleteWebhook` trước khi polling).
- **Telegram**: @BotFather → `/newbot`.

## Cấu trúc
- `server.mjs` — HTTP server + REST API (`/api/state|company|departments|bots`), chỉ nghe `127.0.0.1`, chặn Host/Origin lạ.
- `lib/departments.mjs` — mẫu phòng ban (sửa file này để đổi bộ chuẩn).
- `lib/connectors.mjs` — sổ đăng ký kênh; `lib/channels/zalo.mjs`, `telegram.mjs` — mỗi kênh một file (verify, nhận tin, gửi, trạng thái). Thêm kênh mới = thêm một file ở đây.
- `lib/gateway.mjs` — phần dùng chung: cắt tin theo trần ký tự, chống trùng, hàng đợi từng cuộc chat, dịch lỗi ra tiếng người.
- `lib/agents.mjs` — xuất hồ sơ vai từng phòng ban ra file `.md` (`rose/agents/`).
- `lib/store.mjs` — lưu `data/rose.json` (quyền 0600, đã `.gitignore`; chứa token — không commit/chia sẻ).
- `public/index.html` — giao diện.

## Ghi chú
- Chỉ bot đang chạy khi máy chạy Rose. Production nên chuyển sang webhook HTTPS (Zalo: `setWebhook` + header `X-Bot-Api-Secret-Token`).
- Zalo: tài khoản nhóm đặc biệt (trẻ em…) trả sự kiện `message.unsupported.received` → Rose không trả lời.
- Test không cần mạng: `ROSE_ZALO_BASE` / `ROSE_TELEGRAM_BASE` trỏ tới server giả.
