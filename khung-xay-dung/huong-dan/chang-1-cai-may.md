# Chặng 1: Làm quen và cài máy

## Làm quen (chỉ lần đầu)
Hỏi lần lượt, mỗi lần một câu, rồi ghi vào `tien-do.json` → `ho_so`:
1. Gọi anh/chị là gì, trợ lý xưng gì.
2. Tên công ty (để bot giới thiệu đúng tên).
3. Ngành nghề và quy mô (bao nhiêu người, có những bộ phận nào đang làm thật).
4. Muốn chạy ở đâu: trên máy này (máy phải bật thì bot mới trả lời) hay thuê VPS (chạy cả ngày). Mặc định: thử trên
   máy trước, ổn rồi mới lên VPS (chặng 6).

## Cài
1. Chạy `node cai-dat/kiem.mjs 1`. Thiếu Node (cần bản 18 trở lên):
   - Windows: `winget install OpenJS.NodeJS.LTS` (có thể hiện hộp UAC, nhờ khách bấm Yes), mở lại phiên.
   - Mac: `brew install node` hoặc tải ở nodejs.org.
2. Thiếu Claude Code dòng lệnh (`claude`) thì AI trả lời chưa chạy được, FAQ vẫn chạy. App Claude desktop đã có
   sẵn thì thường `claude` đã đăng nhập; kiểm bằng `claude -p "chào"`.
3. Bật app ở nền: `npm start` (cổng 4747; trùng cổng thì `PORT=4848`). Mở `http://localhost:4747` cho khách xem.
4. `node cai-dat/kiem.mjs 1` báo DAT thì qua chặng.

Không có gì phải cài thêm: app không dùng thư viện ngoài.
