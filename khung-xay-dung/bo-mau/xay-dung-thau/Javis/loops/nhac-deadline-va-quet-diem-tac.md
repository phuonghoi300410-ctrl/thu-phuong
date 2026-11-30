# Việc lặp mẫu: Nhắc deadline và quét điểm tắc

> Tư duy: nhắc việc là việc của hệ thống, không phải của sếp. Hệ thống nhắc đúng người, đúng việc, đúng lúc; sếp chỉ xử lý ngoại lệ.

## Nhắc deadline
- **Trước hạn 1 ngày:** nhắc người phụ trách qua kênh của họ (Telegram/Zalo), kèm đầu ra cần nộp.
- **Quá hạn:** nhắc lại mỗi sáng cho tới khi đóng việc hoặc được gia hạn có duyệt; việc quá hạn tự vào báo cáo sáng.
- **Chưa xác nhận nhận việc sau 1 ngày làm việc:** nhắc người phụ trách + báo tổng điều phối.
- Gia hạn phải có người giao việc duyệt và ghi lý do vào thẻ — không tự dời hạn âm thầm.

## Quét điểm tắc (mỗi sáng, trước báo cáo)
Quét 5 loại theo `workflows/09-canh-bao-som.md`: task quá hạn/sắp hạn chưa cập nhật; chờ duyệt quá ngưỡng; người quá tải; vật tư sắp thiếu 7 ngày; tiền tới hạn/công nợ quá hạn. Kết quả đưa vào báo cáo sáng 5 mục (`workflows/06-bao-cao-sang.md`).

## Kỹ thuật
- Việc nền chạy bằng model việc nền (khóa API riêng), không dùng gói cá nhân chạy 24/7.
- Ưu tiên sự kiện (webhook: task đổi trạng thái, đề xuất mới) thay vì quét liên tục; quét theo lịch chỉ dùng cho báo cáo sáng.
- Ngưỡng chờ duyệt/quá tải điền theo chính sách công ty thật ở `workflows/09-canh-bao-som.md` (chỗ [ĐIỀN]).
