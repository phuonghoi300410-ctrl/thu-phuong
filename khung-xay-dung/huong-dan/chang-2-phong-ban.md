# Chặng 2: Công ty và phòng ban

1. Ở tab đầu tiên nhập tên công ty, bấm "Tạo doanh nghiệp". App tạo sẵn 7 phòng cơ bản: Ban Giám đốc, Kinh doanh, Marketing,
   Chăm sóc khách hàng, Kế toán – Tài chính, Nhân sự, Hành chính.
2. Hỏi khách công ty có phòng nào trong 6 phòng theo ngành: Mua hàng, Kho vận, Sản xuất – Vận hành, Công nghệ thông
   tin, Pháp chế, R&D. Thêm đúng phòng họ có. Phòng không có trong danh sách thì thêm bằng tên riêng.
   Công ty xây dựng thường cần thêm: Kỹ thuật – Thi công, Dự toán – Đấu thầu, An toàn lao động (thêm bằng tên riêng).
3. Phòng nào công ty KHÔNG có người thật phụ trách thì xoá đi, để bot không hứa chuyển tới một phòng không ai trực.
4. Với từng phòng còn lại, đọc lời chào mẫu cho khách nghe, sửa theo cách nói của công ty.
5. Hạn phản hồi (phút): hỏi khách mỗi phòng thường trả lời trong bao lâu, điền số thật.

Máy kiểm: `node cai-dat/kiem.mjs 2`.
