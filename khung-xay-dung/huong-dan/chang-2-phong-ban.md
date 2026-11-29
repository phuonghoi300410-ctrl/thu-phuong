# Chặng 2: Công ty và phòng ban

1. Ở tab đầu tiên nhập tên công ty, chọn bộ phòng ban rồi bấm "Tạo doanh nghiệp":
   - **Xây dựng dân dụng** (công ty xây nhà, sửa chữa): 10 phòng, có bảng "Ai giữ việc gì" để không chồng chéo.
   - **Doanh nghiệp chung**: 7 phòng cơ bản (Ban Giám đốc, Kinh doanh, Marketing, CSKH, Kế toán, Nhân sự, Hành chính).
   Đọc bảng "Ai giữ việc gì" cùng khách; chỗ nào công ty làm khác thì sửa từ khoá và việc KHÔNG giữ của phòng.
2. Hỏi khách công ty có phòng nào trong 6 phòng theo ngành: Mua hàng, Kho vận, Sản xuất – Vận hành, Công nghệ thông
   tin, Pháp chế, R&D. Thêm đúng phòng họ có. Phòng không có trong danh sách thì thêm bằng tên riêng.
   Công ty xây dựng thường cần thêm: Kỹ thuật – Thi công, Dự toán – Đấu thầu, An toàn lao động (thêm bằng tên riêng).
3. Phòng nào công ty KHÔNG có người thật phụ trách thì xoá đi, để bot không hứa chuyển tới một phòng không ai trực.
4. Với từng phòng còn lại, đọc lời chào mẫu cho khách nghe, sửa theo cách nói của công ty.
5. Hạn phản hồi (phút): hỏi khách mỗi phòng thường trả lời trong bao lâu, điền số thật.

6. **Bật đăng nhập**: tab Người dùng, tạo tài khoản chủ (khách tự gõ mật khẩu). Rồi thêm từng người: chức vụ, vai trò
   (Trưởng phòng hoặc Nhân viên), phòng. Mật khẩu tạm khách tự gửi cho nhân viên, không qua nhóm chat.

Máy kiểm: `node cai-dat/kiem.mjs 2` (cần đã bật đăng nhập).
