# Chặng 4: Bot Telegram

1. Khách mở Telegram, tìm **@BotFather** (có dấu tích xanh), gửi `/newbot`, đặt tên hiển thị, rồi đặt username kết
   thúc bằng `bot`. BotFather trả một dòng token dạng `123456:ABC…`.
2. Khách mở app ở tab **Bot**, chọn Telegram, chọn phòng, **tự dán token vào ô "Bot token"**, bấm "Kiểm tra & kết nối".
   Token không dán vào chat. App kiểm token với Telegram rồi bật nhận tin.
3. Chọn chế độ: "Ai nhắn cũng trả lời" cho bot khách hàng; "Chỉ người được cho phép" cho bot nội bộ.
4. Thử thật: khách dùng điện thoại nhắn bot 3 câu (một câu chào, một câu có trong FAQ hoặc tài liệu, một câu không
   có). Mở tab Hộp thư xem tin về đúng phòng và bot trả lời đúng.
5. Ghi kết quả thử vào `tien-do.json` (ghi rõ câu nào đúng, câu nào sai).

Lỗi hay gặp: "Token này đang được chạy ở nơi khác" (409) nghĩa là token đang chạy ở máy hoặc app khác; tắt chỗ kia.
Máy kiểm: `node cai-dat/kiem.mjs 4`.
