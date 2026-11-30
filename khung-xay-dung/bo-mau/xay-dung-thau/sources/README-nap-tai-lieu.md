# Cách nạp tài liệu vào sources/

Thả file vào chat với Javis và nói rõ **"lưu vào source"** (hoặc "ingest") thì Javis mới lưu thành file sạch trong thư mục này, rút ý chính và cập nhật wiki. Không nói rõ thì Javis chỉ đọc để trả lời, không lưu.

## Danh mục nạp đầu tiên (theo thứ tự)
1. Hồ sơ năng lực công ty (bản mới nhất)
2. Bảng đơn giá vật tư / đơn giá nhân công (nguồn duy nhất — ghi ngày cập nhật)
3. Mẫu hợp đồng, mẫu báo giá, mẫu nhật ký, mẫu biên bản nghiệm thu
4. Một bộ hồ sơ công trình đã quyết toán (làm mẫu chuẩn)
5. Danh sách nhà cung cấp vật tư + báo giá gần nhất
6. Định mức công ty đang dùng

## Quy tắc nạp (bài học từ bot thật)
- File dài: tách nhỏ theo mục, thêm tên công trình/tên tài liệu vào tiêu đề con — bot chỉ đọc được phần đầu mỗi file, tách nhỏ mới tra đúng.
- Mỗi công trình một thư mục con: `sources/<ten-cong-trinh>/` gồm ban-ve, hop-dong, nhat-ky, vat-tu, nghiem-thu, quyet-toan.
- Tài liệu quý không để ở `attachments/`/`inbox/` (tự dọn sau 30 ngày, trần 300MB).
- Nạp ít trước, hỏi thử 3 câu, sửa dần — không nạp ồ ạt rồi tin ngay.
