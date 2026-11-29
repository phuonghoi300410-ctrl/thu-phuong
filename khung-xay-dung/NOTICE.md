# Ghi công

Cách xử lý kết nối Zalo Bot / Telegram trong `lib/gateway.mjs` và `lib/channels/` (nhịp hết giờ chờ của Zalo, chống trùng
theo message_id, nuốt tin tồn khi bật, tách tin theo trần ký tự, bot trong nhóm chỉ lên tiếng khi được gọi, ghép nối
bằng mã 4 số, đèn đỏ chỉ khi chủ phải ra tay) được học từ lớp cổng bot của **Javis OS**
(https://github.com/blogminhquy/javis-os, MIT License, Copyright (c) 2026 Nguyễn Minh Quý), qua bản đóng gói Phanes SME.
Từ Javis OS cũng học thêm (viết lại, không chép mã): cổng đăng nhập và chống dò mật khẩu (`server/main.py`, `server/config.py`),
nhật ký an ninh (`server/security_log.py`), ghi file nguyên tử có bản dự phòng (`server/config.py`), bảng việc có lịch sử và hỏi đáp
(`server/task_store.py`), lịch báo cáo có đánh dấu đã gửi và thử lại khi lỗi mạng (`server/reminders.py`), bộ cài systemd nhiều bản
và không chạy bằng root (`install.sh`), watchdog trên Windows.
Khung Xây dựng viết lại bằng Node, không chép nguyên mã và không phụ thuộc Phanes hay Javis lúc chạy.

Bộ phòng ban ngành xây dựng (`lib/packs.mjs`) dựng từ tra cứu công khai 29/11/2026 (EasyHRM, Accgroup, LegalZone bản NĐ 207/2026,
hethongphapluat: Luật Nhà ở 2023 Điều 129 và NĐ 39/2016 Điều 36, VietnamPlus). Phần chia việc là đề xuất, không phải tư vấn pháp lý.

Tài liệu API: Zalo Bot Platform (https://bot.zaloplatforms.com/docs), Telegram Bot API (https://core.telegram.org/bots/api).
