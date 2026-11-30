# Mô tả công việc: Kinh doanh & Đấu thầu

> Đây là bản mẫu. Chỗ nào ghi [ĐIỀN] thì thay bằng thông tin thật của công ty. Ba mức trợ lý giúp và các ngưỡng dùng chung xem ở `mo-ta-cong-viec/README.md`.

## 1. Phòng này để làm gì

Có việc đều, báo giá nhanh mà không sai giá, không lỡ hạn thầu.

**Đo bằng:**
- Thời gian từ lúc nhận yêu cầu đến lúc có báo giá nháp trình giám đốc: [ĐIỀN, gợi ý dưới 2 ngày làm việc nếu đã có bản vẽ].
- Báo giá gửi khách mà chưa có giám đốc duyệt: mục tiêu 0.
- Gói thầu lỡ hạn nộp hoặc thiếu giấy tờ lúc nộp: mục tiêu 0.
- Tin khách nhắn được phản hồi trong 60 phút giờ làm việc (đây là hạn phản hồi đặt sẵn của phòng trên app).

## 2. Các vị trí

### Trưởng phòng Kinh doanh (1 người)
- **Báo cáo cho:** Giám đốc.
- **Việc chính:**
  - Nhận yêu cầu của khách lớn.
  - Duyệt nội dung báo giá nháp trước khi trình giám đốc.
  - Quyết có theo một gói thầu hay không, rồi đề xuất lên giám đốc.
  - Chia khách cho nhân viên.
- **Được quyết:**
  - Nhận hay từ chối khảo sát.
  - Thứ tự ưu tiên khách.
  - Nội dung hồ sơ năng lực, nhưng chỉ theo hồ sơ thật.
- **Không được quyết:**
  - Giá chốt.
  - Điều khoản thanh toán.
  - Ngày khởi công, ngày bàn giao.

### Nhân viên kinh doanh, hồ sơ thầu (2 người)
- **Báo cáo cho:** Trưởng phòng Kinh doanh.
- **Việc chính:**
  - Trả lời khách.
  - Ghi đủ thông tin yêu cầu.
  - Soạn báo giá nháp theo mẫu.
  - Lập checklist hồ sơ thầu.
  - Chăm lại khách cũ.
- **Được quyết:** hẹn lịch khảo sát trong khung giờ phòng đã chốt.
- **Không được quyết:**
  - Hứa giá.
  - Hứa tiến độ.
  - Gửi báo giá hay hồ sơ ra ngoài khi chưa được duyệt.

## 3. Việc lặp lại

| Việc | Khi nào | Ai làm | Lấy số từ đâu | Ra cái gì | Ai duyệt | Trợ lý giúp |
|---|---|---|---|---|---|---|
| Soạn báo giá nháp, để trống ô giá chốt | Khi có yêu cầu và bản vẽ | Nhân viên kinh doanh | Khối lượng do Kỹ thuật bóc; bảng đơn giá duy nhất do Vật tư giữ | Báo giá nháp trên bảng việc (loại Báo giá), chuyển "Chờ duyệt" | Giám đốc điền giá chốt và duyệt | Soạn nháp |
| Lập checklist hồ sơ thầu | Ngay khi theo gói; xong trước hạn nộp 3 ngày | Nhân viên hồ sơ thầu | Hồ sơ mời thầu; hồ sơ năng lực trong `sources/` | Bảng checklist kèm giấy tờ còn thiếu, ai lo, hạn | Trưởng phòng | Soạn nháp |
| Nhắc hạn nộp hồ sơ thầu | Trước hạn 3 ngày và 1 ngày | Hệ thống | Bảng gói thầu | Tin nhắc tới người giữ từng giấy tờ | Không cần | Làm hộ |
| Cập nhật trạng thái gói thầu đang chờ kết quả | Thứ Sáu hằng tuần | Nhân viên hồ sơ thầu | Thông báo của chủ đầu tư, nguồn công khai | Bảng trạng thái gói thầu | Không cần | Soạn nháp |
| Chăm lại khách cũ | [ĐIỀN, gợi ý mỗi tháng] | Nhân viên kinh doanh | Danh sách khách trong hộp thư và trong sổ khách | Nhật ký chăm khách, có ghi phản hồi | Không cần | Soạn nháp (tin chăm khách vẫn do người gửi) |
| Trả lời tin khách hỏi chung (dịch vụ, khu vực làm, cách tính giá) | Khi khách nhắn | Bot của phòng | Ô "Tài liệu" và câu hỏi thường gặp của phòng | Câu trả lời. Không trả lời được thì chuyển người | Người xem lại câu bot trả lời sai | Làm hộ (chỉ trong phạm vi tài liệu đã nạp) |

## 4. Việc theo sự kiện

- **Trúng thầu:** chuyển sang ký hợp đồng. Báo Tổng điều phối để mở công trình, báo Kế toán để theo dõi các mốc thanh toán.
- **Trượt thầu:** ghi bài học vào `wiki/bai-hoc-dau-thau.md`.
- **Khách thương lượng giá hoặc điều khoản:** chuyển giám đốc, không tự trả lời.

## 5. Nhận việc từ ai, giao việc cho ai

- **Nhận từ:**
  - Khách (Zalo, Telegram, điện thoại).
  - Tổng điều phối giao việc.
  - Thông báo mời thầu.
- **Giao cho:**
  - Kỹ thuật & Dự toán: bóc khối lượng, dự toán dự thầu.
  - Vật tư: đơn giá còn thiếu.
  - Hành chính: giấy tờ năng lực, chứng chỉ.
- **Gom về:** báo giá nháp và hồ sơ thầu, trình giám đốc.

## 6. Cổng duyệt và lúc phải gọi người thật

- **Báo giá:** trên app chỉ giám đốc điền được giá chốt và bấm duyệt. Thiếu giá chốt thì app không cho duyệt.
- **Giá dự thầu và hồ sơ thầu:** giám đốc duyệt, người thật nộp.
- **Gọi người thật khi:**
  - Khách hỏi giá chốt.
  - Khách thương lượng điều khoản.
  - Khách khiếu nại.
  - Gói thầu có điều kiện lạ, nằm ngoài hồ sơ năng lực.

## 7. Nhập một lần

- Thông tin khách nhập một lần vào hộp thư hoặc việc báo giá. Không chép lại sang sổ riêng.
- Đơn giá chỉ có một nguồn là bảng đơn giá của Vật tư. Không gõ đơn giá vào báo giá bằng tay.
- Bản báo giá đã gửi và phản hồi của khách lưu ở `sources/<tên khách>/`.

## 8. Chỗ cần điền khi cài cho công ty thật

- Tên trưởng phòng và nhân viên: [ĐIỀN].
- Mẫu báo giá và hồ sơ năng lực thật: nạp vào `sources/`.
- Khu vực nhận làm, loại công trình nhận, giá trị công trình tối thiểu: [ĐIỀN].
- Khung giờ hẹn khảo sát: [ĐIỀN].
