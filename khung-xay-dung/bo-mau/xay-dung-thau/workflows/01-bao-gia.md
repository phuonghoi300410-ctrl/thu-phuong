# Quy trình: Báo giá

**Phòng phụ trách:** 01 Kinh doanh & Đấu thầu (02 hỗ trợ khối lượng) | **Người duyệt cuối:** giám đốc

1. Nhận yêu cầu khách: ghi rõ hạng mục, địa điểm, thời gian mong muốn, bản vẽ/file kèm theo → lưu vào `sources/<ten-khach>/`.
2. Phòng 02 bóc khối lượng theo bản vẽ (skill `boc-khoi-luong-du-toan`); thiếu bản vẽ thì liệt kê thông tin cần hỏi lại, không tự giả định.
3. Lập dự toán theo bảng đơn giá duy nhất; chỗ chưa có đơn giá để trống và đánh dấu.
4. Phòng 01 soạn báo giá theo mẫu công ty, **để trống ô giá chốt**.
5. Giám đốc duyệt giá chốt và điều khoản → mới gửi khách.
6. Lưu bản đã gửi + phản hồi khách vào `sources/<ten-khach>/`; cập nhật `memory/facts/` nếu có quyết định mới.

**Kiểm tra đạt:** báo giá khớp khối lượng và đơn giá nguồn; không số nào không tra được nguồn; bản gửi khách có dấu duyệt của giám đốc.
**Lỗi hay gặp:** nhập đơn giá hai nơi → lệch. Chỉ sửa ở bảng đơn giá duy nhất.
