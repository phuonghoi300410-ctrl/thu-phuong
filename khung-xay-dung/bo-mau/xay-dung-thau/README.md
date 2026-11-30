# Sổ tay nội bộ: bộ "Xây dựng thi công & đấu thầu (7 phòng)"

Bộ mẫu cho công ty xây dựng 7 phòng (Tổng điều phối và 6 phòng chuyên môn). Trong app, bộ này có mã là `xay-dung-thau`.

- Nguồn: bộ "Hệ điều hành công ty xây dựng" do đội Muse dựng ngày 30/11/2026. Bộ dựng theo khung brain của Javis OS (github.com/blogminhquy/javis-os, giấy phép MIT; xem NOTICE.md).
- Đã chạy thử dạng A trên dữ liệu giả định, đạt 10/10 tác vụ. Chưa chạy với công ty thật.
- Mọi chỗ ghi `[ĐIỀN]` phải thay bằng thông tin thật của công ty.
- Bộ này là **sổ tay cho người trong công ty** (vai từng phòng, quy trình, kỹ năng, việc lặp). App mở sổ tay ở thẻ từng phòng, mục "Sổ tay nội bộ".
- Sổ tay **không** tự đưa vào tài liệu bot trả lời khách. Muốn bot trả lời khách một ý nào, chép đúng ý đó vào ô "Tài liệu" của phòng.

| Thư mục | Nội dung |
|---|---|
| `MEMORY.md`, `memory/facts/` | Hồ sơ công ty, luật cứng, chính sách giá và thanh toán (mẫu trống) |
| `mo-ta-cong-viec/` | Mô tả công việc 7 phòng, cùng một khuôn: vị trí, việc lặp, cổng duyệt, nhập một lần, trợ lý giúp đến đâu (Claude viết 30/11) |
| `agents/` | Vai từng phòng: được làm, không được làm, khi nào chuyển người thật |
| `workflows/` | 9 quy trình: báo giá, đấu thầu, nhật ký, mua vật tư, thanh quyết toán, báo cáo sáng, họp thành việc, hỏi hệ thống, cảnh báo sớm |
| `skills/` | 6 kỹ năng đóng gói |
| `Javis/loops/` | Việc lặp mẫu: báo cáo sáng thứ Hai, nhắc hạn và quét điểm tắc |
| `wiki/`, `sources/` | Tri thức đã chưng cất, cách nạp tài liệu thô |
