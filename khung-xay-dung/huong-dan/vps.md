# Cài lên VPS (chạy cả ngày, tự bật lại)

Dành cho trợ lý. Khách chỉ: thuê VPS, đăng nhập trang nhà cung cấp, thanh toán, và đăng nhập Claude.

## 1. Chọn VPS
- Ubuntu 22.04 hoặc 24.04. Chỉ FAQ: 1 CPU, 1GB RAM là đủ. Có AI trả lời: nên 2GB (ước chừng, chưa đo).
- Mỗi doanh nghiệp một VPS riêng: token bot và tin khách không dùng chung.
- Giá tham khảo 11/2026 (xem lại trang nhà cung cấp): VPS Việt Nam 1 CPU 1GB khoảng 90 đến 135 nghìn đồng/tháng;
  VPS nước ngoài khoảng 4 đến 5,5 USD/tháng. Không dùng gói máy miễn phí hay thu hồi máy rảnh: bot phải chạy liên tục.
- Khách gửi cho bạn địa chỉ IP và tên đăng nhập. Mật khẩu VPS khách tự gõ khi SSH hỏi, hoặc khách thêm khoá SSH của máy
  này vào trang nhà cung cấp.

## 2. Đưa app lên VPS
Từ máy có gói (thay IP):
```
scp -r <thư-mục-gói> user@IP:~/khung-xay-dung
```
Không chép `data/`, `tai-lieu/`, `.env` của doanh nghiệp khác. Gói tạo bằng `node cai-dat/dong-goi.mjs` đã sạch sẵn.
Chuyển một doanh nghiệp từ máy lên VPS: chép thêm `data/khung.json` và `tai-lieu/` của chính họ, bằng scp, không qua
email hay Drive.

## 3. Cài dịch vụ
```
ssh user@IP
cd ~/khung-xay-dung && sudo bash cai-dat/cai-vps.sh
```
Script cài Node 20 nếu thiếu, tạo `.env`, cài dịch vụ systemd `khung-xay-dung` (tự chạy khi VPS khởi động, tự chạy
lại sau 5 giây nếu app dừng).

## 4. AI trả lời trên VPS (tuỳ chọn)
Hai cách, chọn một:
- **Dùng gói Claude của khách**: cài Claude Code trên VPS (`npm install -g @anthropic-ai/claude-code`), chạy
  `claude setup-token`, khách mở đường dẫn hiện ra và đăng nhập. Lấy mã nhận được, nhờ khách dán vào `.env` dòng
  `CLAUDE_CODE_OAUTH_TOKEN=` (bạn mở sẵn file bằng `nano .env`). Mỗi câu AI trả lời tính vào hạn mức gói Claude.
- **Dùng khoá API**: `.env` đặt `KHUNG_AI=anthropic`, khách dán `ANTHROPIC_API_KEY=`. Trả tiền theo lượt.
- Không cần AI: `.env` đặt `KHUNG_AI=off`, bot trả lời bằng FAQ.
Sửa `.env` xong: `sudo systemctl restart khung-xay-dung`.

## 5. Mở giao diện
App chỉ nghe trong VPS, không mở cổng ra Internet (token bot nằm trong app). Từ máy khách:
```
ssh -L 4747:localhost:4747 user@IP
```
rồi mở `http://localhost:4747`. Không mở cổng 4747 trên tường lửa, không đặt app sau tên miền công khai khi chưa có
đăng nhập riêng.

## 6. Chăm sóc
- Xem nhật ký: `journalctl -u khung-xay-dung -n 50`.
- Khởi động lại: `sudo systemctl restart khung-xay-dung`.
- Kiểm: `node cai-dat/kiem.mjs 6`.
- Sao lưu: `data/khung.json` và `tai-lieu/` (chứa token và tin khách) chép về máy chủ doanh nghiệp, không để công khai.
- Cập nhật app: chép đè file mới, giữ nguyên `data/`, `tai-lieu/`, `.env`, rồi restart.
