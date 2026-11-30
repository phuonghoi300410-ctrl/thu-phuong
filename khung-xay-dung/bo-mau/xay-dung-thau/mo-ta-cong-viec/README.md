# Mô tả công việc 7 phòng

Bảy file trong thư mục này viết theo cùng một khuôn, để người trong công ty đọc là biết mình làm gì. Sau này cũng dựa vào đây để giao việc lặp lại cho trợ lý (agent).

## Khuôn mỗi file

1. **Phòng này để làm gì.** Một câu mục tiêu và các con số dùng để đo.
2. **Các vị trí.** Mỗi chức danh báo cáo cho ai, làm việc gì, được quyết gì, không được quyết gì.
3. **Việc lặp lại.** Mỗi việc ghi rõ: khi nào làm, ai làm, lấy số từ đâu, ra cái gì, ai duyệt, trợ lý giúp được đến đâu.
4. **Việc theo sự kiện.** Việc chỉ phát sinh khi có chuyện.
5. **Nhận việc từ ai, giao việc cho ai.**
6. **Cổng duyệt và lúc phải gọi người thật.**
7. **Nhập một lần.** Số liệu do ai nhập, nhập ở đâu, để không ai phải gõ lại hai lần.
8. **Chỗ cần điền khi cài cho công ty thật.**

## Ba mức trợ lý giúp

| Mức | Nghĩa |
|---|---|
| **Làm hộ** | Trợ lý tự làm, người xem lại khi cần. Chỉ dùng cho việc không ra ngoài công ty và không động tới tiền. |
| **Soạn nháp** | Trợ lý soạn, người duyệt rồi mới dùng hoặc gửi đi. |
| **Chỉ nhắc** | Người tự làm. Trợ lý chỉ nhắc hạn và gom kết quả. |

Giai đoạn đầu, mọi thứ gửi ra ngoài công ty đều ở mức **Soạn nháp**. Chỉ nới khi tỷ lệ phải sửa đã giảm rõ sau 2 đến 4 tuần, và giám đốc đồng ý (`memory/facts/quy-tac-lam-viec.md`).

## Hôm nay app làm được gì, sau này mới có gì

- **Hôm nay:**
  - Bảng việc có hạn và người giữ.
  - Việc mẫu từng phòng.
  - Bước giám đốc duyệt, có ô giá chốt.
  - Báo cáo sáng.
  - Bot trả lời khách bằng tài liệu đã nạp.
  - Sổ tay này.
- **Chưa có:**
  - Trợ lý tự chạy việc lặp theo lịch.
  - Bot đọc nhóm công trường để tự ghi nhật ký.
  - Nối với phần mềm kế toán.

  Các cột "Trợ lý giúp" trong từng file là kế hoạch cho phần này, chưa phải tính năng đã chạy.

## Ngưỡng dùng chung cho cả 7 phòng

Sửa ở đây thì sửa luôn ở `workflows/09-canh-bao-som.md`.

| Ngưỡng | Mặc định | Nguồn |
|---|---|---|
| Công nợ quá hạn thì soạn tin nhắc | 15 ngày | `memory/facts/chinh-sach-gia-va-thanh-toan.md` (đã chốt) |
| Vật tư phải đủ cho | 7 ngày tới theo tiến độ | `workflows/09-canh-bao-som.md` |
| Nhắc hạn nộp hồ sơ thầu | trước 3 ngày và trước 1 ngày | `workflows/02-dau-thau.md` |
| Chờ duyệt lâu | [ĐIỀN, gợi ý 2 ngày làm việc] | `workflows/09-canh-bao-som.md` |
| Một người quá tải | [ĐIỀN, gợi ý quá 8 việc đang mở] | `workflows/09-canh-bao-som.md` |
| Chưa xác nhận nhận việc | 1 ngày làm việc | `Javis/loops/nhac-deadline-va-quet-diem-tac.md` |
