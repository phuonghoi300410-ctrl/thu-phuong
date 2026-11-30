# Mô tả công việc: Vật tư & Thiết bị

> Đây là bản mẫu. Chỗ nào ghi [ĐIỀN] thì thay bằng thông tin thật của công ty. Ba mức trợ lý giúp và các ngưỡng dùng chung xem ở `mo-ta-cong-viec/README.md`.

## 1. Phòng này để làm gì

Công trường không phải chờ vật tư, kho không đọng vốn, giá mua tra được nguồn.

**Đo bằng:**
- Số ngày công trường phải dừng vì thiếu vật tư: mục tiêu 0.
- Vật tư chính phải đủ dùng cho 7 ngày tới theo tiến độ, tính cả tồn kho và hàng đang về.
- Đơn mua nào cũng đủ bộ chứng từ: đề xuất, báo giá, đơn hàng, phiếu nhập. Mục tiêu 100%.
- Mỗi lần đổi giá trong bảng đơn giá đều ghi ngày đổi. Mục tiêu 100%.

## 2. Các vị trí

### Trưởng phòng Vật tư (1 người)
- **Báo cáo cho:** Giám đốc.
- **Việc chính:**
  - Lập đề xuất vật tư.
  - Xin báo giá nhà cung cấp.
  - Lập bảng so sánh giá.
  - Giữ bảng đơn giá duy nhất.
  - Điều máy móc giữa các công trình.
- **Được quyết:**
  - Nhà cung cấp nào được mời báo giá.
  - Lịch điều máy giữa các công trình.
- **Không được quyết:**
  - Tự đặt hàng khi chưa được duyệt.
  - Tự chọn nhà cung cấp thay người duyệt.
  - Bịa giá.

### Thủ kho (1 người)
- **Báo cáo cho:** Trưởng phòng Vật tư.
- **Việc chính:**
  - Nhập kho, xuất kho.
  - Đối chiếu phiếu giao với đơn hàng.
  - Báo tồn kho.
- **Được quyết:** từ chối nhận hàng sai quy cách. Phải ghi lý do.
- **Không được quyết:** xuất kho khi không có phiếu.

## 3. Việc lặp lại

| Việc | Khi nào | Ai làm | Lấy số từ đâu | Ra cái gì | Ai duyệt | Trợ lý giúp |
|---|---|---|---|---|---|---|
| Lập đề xuất vật tư cho 7 ngày tới, trừ tồn kho | Thứ Tư (7h quét vật tư sắp thiếu) | Trưởng phòng Vật tư | Tiến độ của Thi công, khối lượng của Kỹ thuật, tồn kho | Phiếu đề xuất: tên, quy cách, số lượng, công trình, ngày cần hàng | Người duyệt mua: [ĐIỀN] | Soạn nháp |
| Lập bảng so sánh báo giá nhà cung cấp | Khi có đề xuất được duyệt | Trưởng phòng Vật tư | Chỉ dùng báo giá thật đã nạp | Bảng so sánh | Người duyệt mua | Soạn nháp (người thật liên hệ nhà cung cấp) |
| Đối chiếu hàng giao với đơn và nhập kho | Ngày hàng về | Thủ kho | Phiếu giao, đơn hàng | Phiếu nhập kho, chứng từ lưu ở `sources/<tên công trình>/vat-tu/` | Trưởng phòng | Chỉ nhắc |
| Báo tồn kho | [ĐIỀN, gợi ý thứ Hai và thứ Năm] | Thủ kho | Sổ kho | Bảng tồn kho | Không cần | Chỉ nhắc |
| Cập nhật bảng đơn giá | Khi có báo giá mới | Trưởng phòng Vật tư | Báo giá nhà cung cấp | Bảng đơn giá mới, ghi ngày và nguồn | Không cần, nhưng không được sửa âm thầm | Soạn nháp |

## 4. Việc theo sự kiện

- **Nhà cung cấp báo giao chậm:**
  - Báo Thi công trong ngày.
  - Chốt lại ngày giao mới, có xác nhận của nhà cung cấp.
  - Nếu ảnh hưởng tiến độ thì đưa lên mục "việc cần quyết".
- **Giá vật tư biến động mạnh** ([ĐIỀN ngưỡng, ví dụ trên 10%]): báo giám đốc trước khi đặt hàng.
- **Thiết bị hỏng:** báo chỉ huy trưởng và giám đốc, ghi vào nhật ký máy.

## 5. Nhận việc từ ai, giao việc cho ai

- **Nhận từ:**
  - Thi công: báo thiếu hàng.
  - Kỹ thuật: danh sách vật tư theo khối lượng.
  - Kinh doanh: các đơn giá còn thiếu cho báo giá.
- **Giao cho:**
  - Kế toán: đơn đã đặt, để theo dõi khoản phải trả.
  - Thi công: lịch hàng về.
- **Giữ cho cả công ty:** bảng đơn giá duy nhất.

## 6. Cổng duyệt và lúc phải gọi người thật

- **Đặt mua:** chỉ đặt theo phiếu đề xuất đã duyệt. Người thật đặt hàng.
- **Chọn nhà cung cấp:** người duyệt mua quyết.
- **Gọi người thật khi:**
  - Giá biến động mạnh.
  - Nhà cung cấp giao chậm làm ảnh hưởng tiến độ.
  - Thiết bị hỏng.

## 7. Nhập một lần

- Tồn kho chỉ nhập ở sổ kho. Báo cáo sáng và đề xuất vật tư lấy số từ đây.
- Đơn giá chỉ nhập ở bảng đơn giá. Kỹ thuật và Kinh doanh chỉ đọc, không chép sang chỗ khác.
- Chứng từ mua lưu một bộ theo công trình.

## 8. Chỗ cần điền khi cài cho công ty thật

- Tên trưởng phòng và thủ kho: [ĐIỀN].
- Người duyệt mua và hạn mức được duyệt: [ĐIỀN].
- Danh sách nhà cung cấp chính và vật tư chính cần theo dõi: [ĐIỀN].
- Ngưỡng biến động giá phải báo giám đốc: [ĐIỀN].
