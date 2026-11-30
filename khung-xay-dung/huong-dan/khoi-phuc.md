# Sao lưu và khôi phục dữ liệu

## App tự sao lưu thế nào

- Mỗi ngày, lần đầu app chạy trong ngày, app chụp một bản dữ liệu vào thư mục `backups` nằm cạnh file dữ liệu. App giữ 14 bản gần nhất.
- Tên bản sao lưu đặt theo tên file dữ liệu:
  - `data\khung.json` → `data\backups\khung-2026-12-01.json`
  - `data\thu\minh-phat.json` → `data\thu\backups\minh-phat-2026-12-01.json`
- Từ bản 1.6.1, hai bản app dùng chung một thư mục cũng không ghi đè lên nhau. Bản sao lưu ghi qua file tạm rồi mới đổi tên, nên không có file ghi dở.

## Khôi phục (làm trên máy chạy app)

1. **Tắt bản app cần khôi phục.** Chuột phải biểu tượng Node trong Task Manager, hoặc nhờ trợ lý tắt đúng cổng (Trang Hồ 4747, Minh Phát 4749). Phải tắt cả bộ giữ chạy `giu-chay.mjs` của bản đó, nếu không nó tự bật lại sau 5 giây.
2. **Giữ lại bản đang hỏng**, không xoá: đổi tên file dữ liệu hiện tại, ví dụ `khung.json` thành `khung.hong-<ngày>.json`.
3. **Chép bản sao lưu muốn dùng** từ `backups` ra đúng tên file dữ liệu cũ (ví dụ `khung-2026-12-01.json` → `data\khung.json`).
4. **Bật lại app** bằng biểu tượng trên màn hình nền.
5. **Kiểm**: mở app, xem tên công ty, số phòng, số việc, số người dùng có đúng không.

## Diễn tập ngày 30/11/2026

- Đã chép một bản sao lưu ra thư mục riêng, bật một bản app tạm từ bản đó, kiểm tên công ty và số phòng khớp. Không đụng dữ liệu đang dùng.
- Lần diễn tập này phát hiện lỗi tên trùng ở bản 1.6.0 trở về trước:
  - Bản sao lưu ngày 29/11 của Trang Hồ bị hỏng, vì hai bản ghi vào cùng một file.
  - Bản ngày 30/11 lại chứa dữ liệu của bản mẫu Minh An (bản mẫu này đã bỏ ngày 30/11).
- Đã sửa ở bản 1.6.1. Hai file cũ được đổi tên có chữ `SAI-` / `HONG-`, giữ lại, không xoá.
