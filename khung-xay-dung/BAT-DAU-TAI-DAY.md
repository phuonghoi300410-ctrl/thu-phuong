# Bắt đầu tại đây

Chào anh/chị. Đây là bộ **Khung Xây dựng**: dựng sẵn các phòng ban cho công ty, nối bot Zalo và Telegram vào từng
phòng, gom mọi tin nhắn khách về một hộp thư, và cho bot tự trả lời những câu đã có trong tài liệu của công ty.

Anh/chị không cần biết lập trình. Chỉ cần nói chuyện với trợ lý. Trợ lý tự cài, tự cấu hình và chỉ từng bước.
Anh/chị chỉ làm vài việc bắt buộc phải là người thật: đăng nhập, tạo bot, dán mã bot, thanh toán.

## Việc duy nhất tự làm trước
1. Có gói **Claude Pro** trở lên và cài app **Claude** từ `claude.ai/download`.
2. Giải nén gói vào thư mục ngắn, không dấu, ví dụ `C:\KhungXayDung`. Đừng để trong OneDrive hay thư mục có dấu.
3. Mở app Claude, chọn **Code**, chọn thư mục vừa giải nén.
4. Nói: **Bắt đầu**.

## 6 chặng
| Chặng | Anh/chị sẽ có | Thời gian |
|---|---|---|
| 1. Cài máy | App mở được ở `http://localhost:4747` | 15 đến 30 phút |
| 2. Công ty, phòng ban, người dùng | Bộ phòng ban theo ngành (xây dựng có sẵn bảng ai giữ việc gì), mỗi nhân viên một tài khoản thấy đúng phòng mình | 30 phút |
| 3. Tài liệu và câu hỏi thường gặp | Bot biết trả lời giờ làm, giá, chính sách… theo đúng tài liệu | 30 đến 60 phút |
| 4. Bot Telegram | Bot Telegram trả lời khách, tin về hộp thư | 10 phút |
| 5. Bot Zalo | Bot Zalo chính thức trả lời khách | 15 phút |
| 6. Chạy cả ngày | App chạy liên tục trên VPS hoặc tự bật cùng máy | 30 đến 60 phút |

Làm dở thì cứ tắt. Lần sau nói "tiếp tục", trợ lý nhớ chỗ đang làm.

## Câu lệnh bắt đầu
Nói hoặc gõ một trong các câu:
- **Bắt đầu**: làm từ chặng 1.
- **Tiếp tục**: làm tiếp chặng đang dở.
- **Thử bot**: hỏi thử bot như khách, không gửi gì ra ngoài.
- **Bot lỗi rồi**: trợ lý tự kiểm và sửa.

## Chi phí cần biết
- Gói Claude (bot dùng nó để trả lời bằng AI; mỗi câu AI trả lời tính vào hạn mức gói).
- Bot Zalo chính thức và bot Telegram: miễn phí tạo.
- VPS nếu muốn bot chạy cả ngày khi tắt máy: khoảng 90 đến 135 nghìn đồng/tháng cho máy 1 CPU 1GB ở Việt Nam
  (giá tham khảo 11/2026, xem lại trang nhà cung cấp). Có AI thì nên chọn 2GB.
