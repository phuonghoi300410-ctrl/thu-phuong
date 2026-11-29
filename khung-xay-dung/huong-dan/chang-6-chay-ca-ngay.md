# Chặng 6: Chạy cả ngày

Bot chỉ trả lời khi app đang chạy. Hai cách:

## Cách A: tự bật cùng máy Windows (máy phải luôn bật)
Chạy `powershell -ExecutionPolicy Bypass -File cai-dat/tu-bat-windows.ps1`. Script tạo lối tắt trong thư mục
Startup để app tự bật ẩn khi đăng nhập Windows, app dừng vì lỗi thì tự bật lại (nhật ký ở
`data/giu-chay.log`). Gỡ: chạy lại với `-Go`.
Nhắc khách tắt chế độ ngủ của máy nếu muốn bot trả lời ban đêm.

## Cách B: VPS (khuyên dùng khi bán cho khách)
Làm theo `huong-dan/vps.md`. Mỗi doanh nghiệp một VPS riêng, token và dữ liệu riêng.

## Báo cáo sáng và báo động khẩn
Khách (chủ) nhắn một tin cho bot nội bộ, rồi ở tab Cài đặt chọn bot và cuộc chat đó làm nơi nhận, bật báo cáo sáng (giờ
mặc định 7:30), bấm "Gửi thử ngay". Từ khoá khẩn sửa theo công ty (tai nạn, sập, cháy nổ…).

Máy kiểm: `node cai-dat/kiem.mjs 6` (chạy trên máy đang chạy app).
