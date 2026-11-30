# Quy trình: Họp xong thành task (không để quyết định trôi)

**Phòng phụ trách:** 00 Tổng điều phối | **Áp dụng:** họp giao ban công trường, họp văn phòng, họp với chủ đầu tư/nhà cung cấp

> Tư duy: họp được tóm tắt nhanh chưa đủ — sau họp, quyết định phải thành đầu việc cụ thể, giao đúng người, có hạn, theo dõi đến cùng.

1. **Trong/ngay sau họp:** lưu biên bản hoặc bản chép chữ ghi âm vào `sources/<ten-cong-trinh>/hop/` (nói rõ "lưu vào source"). Họp không có biên bản thì người chủ trì ghi 5 dòng quyết định chính ngay sau họp.
2. **Bóc đầu việc:** chạy skill `boc-dau-viec-tu-hop` → danh sách đầu việc, mỗi việc đủ 4 thứ: việc cụ thể, đúng một người phụ trách, hạn, đầu ra kiểm tra được. Việc nào thiếu người/hạn thì đánh dấu "chưa giao được" và hỏi lại người chủ trì trong ngày.
3. **Tạo task:** tổng điều phối tạo thẻ Kanban cho từng đầu việc, gắn phòng phụ trách và công trình. Người phụ trách xác nhận đã nhận việc (không xác nhận sau 1 ngày làm việc thì hệ thống nhắc, xem loops nhắc deadline).
4. **Theo dõi:** việc quá hạn tự hiện trong báo cáo sáng (`workflows/06-bao-cao-sang.md`) và quét điểm tắc (`workflows/09-canh-bao-som.md`). Không để sếp phải hỏi miệng từng việc.
5. **Đóng việc:** chỉ đóng khi đầu ra đã có và người giao việc xác nhận đạt; ghi kết quả vào thẻ, bài học (nếu có) vào `wiki/`.

**Kiểm tra đạt:** 100% quyết định trong biên bản thành task trong ngày họp; không task nào thiếu người hoặc thiếu hạn.
**Lỗi hay gặp:** giao việc trong nhóm chat sau họp thay vì tạo task → trôi mất. Nhóm chat chỉ để trao đổi, task mới là nơi giao việc chính thức.
