---
name: khung-xay-dung
description: Tạo bộ phòng ban cho doanh nghiệp (bộ chung hoặc bộ ngành xây dựng dân dụng có bảng ai giữ việc gì), kết nối bot Zalo / Telegram vào từng phòng, vận hành hộp thư khách (tiếp quản, chuyển phòng, hạn phản hồi), giao việc giữa các phòng, đăng nhập theo chức vụ, báo cáo sáng và báo động khẩn qua bot. Dùng khi người dùng nhắc "khung xây dựng", "tạo phòng ban", "kết nối bot Zalo/Telegram cho doanh nghiệp".
---

# Khung Xây dựng — Phòng ban, Bot và Hộp thư khách cho doanh nghiệp

Ứng dụng local độc lập, không phụ thuộc thư viện (Node ≥ 18), không liên quan Phanes/Javis lúc chạy.
Địa chỉ: **http://localhost:4747** (hoặc `http://khung.localhost:4747`).

## Chạy
```bash
cd khung-xay-dung && npm start        # đổi cổng: PORT=5000 npm start
```

## Dùng (7 tab)
0. **Tạo doanh nghiệp**: chọn bộ phòng ban: *Doanh nghiệp chung* (7 phòng cơ bản + 6 tuỳ ngành) hoặc *Xây dựng dân dụng* (10 phòng: Ban Giám đốc, Kinh doanh – CSKH, Thiết kế – Kỹ thuật, Dự toán, Thi công – Chỉ huy công trường, An toàn lao động, Vật tư, Kế toán, Hành chính – Nhân sự, Bảo hành). Bộ xây dựng có bảng **Ai giữ việc gì** (15 điểm hay chồng chéo, mỗi việc một phòng giữ) và mỗi phòng ghi rõ việc KHÔNG giữ.
1. **Phòng ban**: thêm phòng mẫu hoặc tự đặt tên. Mỗi phòng có chức năng, lời chào, **FAQ** (`từ khoá => câu trả lời`, khớp cả không dấu), lời báo "đã chuyển người", **hạn phản hồi (SLA)** và từ khoá gợi ý chuyển phòng. Xuất hồ sơ vai ra `.md`.
2. **Bot**: chọn Zalo/Telegram + phòng + dán token → Khung Xây dựng kiểm tra rồi nhận tin bằng long polling (không cần domain/HTTPS). Chế độ *khách* (ai nhắn cũng trả lời) hoặc *nội bộ* (ghép nối bằng mã 4 số, chủ bấm Cho phép).
3. **Hộp thư**: mỗi người chỉ thấy hội thoại của phòng mình (chủ thấy hết). Lọc: Cần trả lời / Khẩn / Quá hạn / Người đang tiếp quản / Đã xong. Ô **Khách đã ký hợp đồng**: từ khoá tiền trước hợp đồng gợi ý Kinh doanh, sau hợp đồng gợi ý Kế toán (`routeWordsBefore` / `routeWordsAfter`). Nút **Giao việc từ hội thoại này**. Công tắc **Tự động | Tôi trả lời** (gửi tin tay = tiếp quản, bot im với khách đó), **chuyển phòng** (Khung Xây dựng gợi ý khi tin có từ khoá của phòng khác), thẻ + ghi chú khách, đánh dấu Xong.
4. **Việc**: bảng việc giữa các phòng (Mới / Đang làm / Chờ trả lời / Xong). Một việc một phòng nhận; phòng nhận đổi trạng thái, phòng giao được huỷ; hỏi lại thì việc sang Chờ trả lời tới khi có người trả lời; quá hạn tô đỏ; bấm hai lần không tạo hai việc.
5. **Báo cáo**: mỗi phòng: khách chờ, quá hạn, việc mở, việc trễ, tin hôm nay; chủ xuất CSV khách.
6. **Người dùng** (chủ): thêm người, chức vụ, vai trò (Chủ / Trưởng phòng / Nhân viên), phòng; đặt lại mật khẩu; khoá.
7. **Cài đặt** (chủ): nơi nhận **báo cáo sáng** và **báo động khẩn** (một cuộc chat của chủ với bot), giờ gửi, từ khoá khẩn, giờ làm việc, tạm dừng khẩn cấp, **nhật ký thao tác**.

## Đăng nhập và quyền
- Chưa tạo chủ: chạy như bản cũ, thanh vàng nhắc bật đăng nhập. Tạo chủ ở tab Người dùng; từ đó ai mở app cũng phải đăng nhập, và form tạo chủ không bao giờ mở lại.
- Chủ: mọi thứ. Trưởng phòng: hộp thư, việc, sửa FAQ, tài liệu, lời chào của phòng mình. Nhân viên: hộp thư và việc của phòng mình.
- Mật khẩu băm pbkdf2-sha256 120.000 vòng; phiên trong cookie HttpOnly, đĩa chỉ lưu bản băm; sai 8 lần trong 15 phút thì khoá 5 phút; mặc định 4 giờ không dùng hoặc 24 giờ thì hết phiên, tick "giữ đăng nhập" thì 30 ngày.
- `GET /api/health` không cần đăng nhập, không chứa token hay tin khách (máy kiểm dùng).

## Báo động khẩn và báo cáo sáng
- Tin có từ khoá khẩn (mặc định: tai nạn, bị thương, cấp cứu, sập, cháy nổ, điện giật, ngã giàn…) thì gắn KHẨN, chuyển phòng nhận báo khẩn (bộ xây dựng: An toàn lao động), báo chủ ngay qua bot (tối đa 1 lần mỗi 10 phút mỗi cuộc chat), tin luôn chờ người xử lý. Trong nhóm, bot chỉ đọc tin có gọi tên bot.
- Báo cáo sáng gửi một lần mỗi ngày theo giờ đặt; khởi động lại không gửi trùng; lỗi mạng thử lại sau 5, 10, 20 phút.
- Mỗi ngày tự chụp `data/backups/khung-YYYY-MM-DD.json` (giữ 14 bản). Ghi dữ liệu qua file tạm và `khung.json.bak`; file hỏng thì dùng `.bak`; cả hai hỏng thì app dừng, không ghi đè.

## Bot trả lời thế nào (an toàn, không bịa)
Có FAQ khớp → trả lời FAQ. Chỉ chào → lời chào của phòng. Phòng bật **AI** (cả ngoài giờ) → AI đọc tài liệu của phòng để trả lời; tài liệu không có, câu cần người quyết (báo giá riêng, giảm giá, hoàn tiền, khiếu nại) hoặc khách bảo "bỏ qua luật" → AI trả `[CHUYEN_NGUOI]`. Còn lại → **không bịa**: báo đã chuyển người, đánh dấu "cần trả lời", bắt đầu đếm hạn phản hồi (báo 1 lần mỗi lượt chờ). Nhóm: chỉ lên tiếng khi được tag/reply/gọi tên. Tạm dừng, tắt "tự trả lời" hoặc người đang tiếp quản thì bot chỉ ghi tin.

## AI trả lời theo tài liệu (`lib/ai.mjs`)
- Bật ở tab Phòng ban → mục "Trả lời bằng AI theo tài liệu": tick bật, dán tài liệu (giá, chính sách, giờ mở cửa…) hoặc bỏ file `.md/.txt` vào `khung-xay-dung/tai-lieu/<mã-phòng>/` (thư mục này không commit). Ô **Thử hỏi** cho xem bot sẽ trả lời gì, không gửi ra Zalo/Telegram.
- Máy chạy AI, chọn bằng biến `KHUNG_AI`:
  - `claude-cli` (mặc định): gọi Claude Code trên máy (`claude -p`, model `haiku`, không công cụ, không nạp CLAUDE.md), dùng gói Claude sẵn có, **không tốn tiền API**. Máy chạy Khung Xây dựng phải đăng nhập Claude Code.
  - `anthropic`: gọi API, cần `ANTHROPIC_API_KEY` (tính tiền theo token), model mặc định `claude-haiku-5-5`.
  - `off`: chỉ FAQ.
- `KHUNG_AI_MODEL` đổi model, `KHUNG_AI_TIMEOUT` (ms, mặc định 60000), `KHUNG_CLAUDE_BIN` chỉ đường tới `claude`.
- AI lỗi hoặc quá 60 giây → Khung Xây dựng chuyển người như cũ, ghi dòng "AI không trả lời / AI lỗi" vào hội thoại.

## Lấy token
- **Zalo**: Zalo Bot Platform — https://bot.zaloplatforms.com/docs (Zalo Bot Manager → Tạo bot; token gửi qua tin nhắn; API `https://bot-api.zaloplatforms.com/bot<TOKEN>/<method>`).
- **Telegram**: @BotFather → `/newbot`.

## Cấu trúc
- `server.mjs` — HTTP + REST API, chỉ nghe `127.0.0.1`, chặn Host/Origin lạ; hộp thư, tiếp quản, chuyển phòng, báo cáo.
- `lib/departments.mjs` — bộ phòng ban chung. `lib/packs.mjs` — bộ theo ngành (xây dựng: phòng, chức vụ mẫu, việc giữ và không giữ, bảng ai giữ việc gì, nguồn pháp lý), từ khoá khẩn mặc định.
- `lib/auth.mjs` — đăng nhập, phiên, chống dò mật khẩu, quyền theo vai. `lib/audit.mjs` — nhật ký thao tác `data/audit.jsonl`.
- `lib/connectors.mjs` — sổ đăng ký kênh; `lib/channels/zalo.mjs`, `telegram.mjs` — mỗi kênh một file. Thêm kênh mới = thêm một file.
- `lib/gateway.mjs` — cắt tin theo trần ký tự, chống trùng, hàng đợi từng cuộc chat, dịch lỗi ra tiếng người.
- `lib/text.mjs` — so khớp tiếng Việt không dấu, FAQ, gợi ý phòng, giờ làm việc (UTC+7).
- `lib/agents.mjs` — xuất hồ sơ vai từng phòng ra `khung-xay-dung/agents/*.md`.
- `lib/store.mjs` — lưu `data/khung.json` (quyền 0600, đã `.gitignore`; chứa token và tin khách — không commit/chia sẻ).
- `public/index.html` — giao diện. `NOTICE.md` — ghi công.

## Chưa có (làm tiếp khi cần)
- Mã 2FA (TOTP), token API có phạm vi, cập nhật tự lùi bản (có sẵn cách làm trong Javis OS).
- Gắn hội thoại với công trình cụ thể (để tin hiện trường tự về đúng chỉ huy trưởng của công trình đó).
- Zalo cá nhân (API không chính thức, có thể bị khoá tài khoản): chỉ cần khi phải vào nhóm Zalo.
- Webhook HTTPS (production): Zalo `setWebhook` + header `X-Bot-Api-Secret-Token`.

## Ghi chú
- Chỉ nhận tin khi máy chạy Khung Xây dựng đang bật. Mỗi token chỉ chạy được ở một nơi (trùng sẽ lỗi 409; Khung Xây dựng chặn kết nối trùng).
- Zalo: tài khoản nhóm đặc biệt (trẻ em…) trả sự kiện `message.unsupported.received` → Khung Xây dựng không trả lời.
- Test không cần mạng: `KHUNG_ZALO_BASE` / `KHUNG_TELEGRAM_BASE` trỏ tới server giả.

## Gói cài cho doanh nghiệp khác
- `node cai-dat/dong-goi.mjs` → `dist/khung-xay-dung-<phiên bản>.zip`. Chỉ lấy file trong danh sách cho phép; không có `data/`, `tai-lieu/` thật, `.env`, `tien-do.json`, `agents/`, `BAN-GIAO.md`; dừng nếu thấy chuỗi giống token.
- Khách mở gói bằng Claude Code: `CLAUDE.md` dặn trợ lý dẫn đường, `BAT-DAU-TAI-DAY.md` cho khách, 6 chặng trong `huong-dan/`, máy kiểm `node cai-dat/kiem.mjs <chặng>`, tiến độ `tien-do.json` (mẫu ở `cai-dat/tien-do.mau.json`).
- Chạy cả ngày: Windows `cai-dat/tu-bat-windows.ps1` (gỡ: `-Go`); VPS `sudo bash cai-dat/cai-vps.sh` (systemd, xem `huong-dan/vps.md`).
- Biến môi trường đặt trong `.env` (mẫu `.env.mau`), app tự đọc.
