# Chặng 5: Bot Zalo chính thức

Dùng **Zalo Bot chính thức** (Zalo Bot Platform), không dùng Zalo cá nhân. Tài liệu: `https://bot.zaloplatforms.com/docs`.
Giao diện Zalo hay thay đổi: mở trang thật bằng trình duyệt và chỉ theo những gì đang hiện.

1. Khách mở Zalo, vào **Zalo Bot Manager** (đường dẫn trong tài liệu trên), tạo bot, đặt tên. Zalo gửi token cho
   khách qua tin nhắn Zalo.
2. Khách mở app ở tab **Bot**, chọn Zalo, chọn phòng, tự dán token vào ô "Bot token", bấm "Kiểm tra & kết nối".
3. Thử thật như chặng 4: nhắn 3 câu từ một tài khoản Zalo khác, xem Hộp thư.
4. Lưu ý cho khách: bot Zalo chính thức trả lời tin nhắn riêng ổn định; tính năng nhóm còn ở dạng thử nghiệm của Zalo.
   Mỗi tin dài sẽ được cắt khoảng 1.900 ký tự.

Máy kiểm: `node cai-dat/kiem.mjs 5`.
