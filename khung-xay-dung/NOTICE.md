# Ghi công

Cách xử lý kết nối Zalo Bot / Telegram trong `lib/gateway.mjs` và `lib/channels/` (nhịp hết giờ chờ của Zalo, chống trùng
theo message_id, nuốt tin tồn khi bật, tách tin theo trần ký tự, bot trong nhóm chỉ lên tiếng khi được gọi, ghép nối
bằng mã 4 số, đèn đỏ chỉ khi chủ phải ra tay) được học từ lớp cổng bot của **Javis OS**
(https://github.com/blogminhquy/javis-os, MIT License, Copyright (c) 2026 Nguyễn Minh Quý), qua bản đóng gói Phanes SME.
Khung Xây dựng viết lại bằng Node, không chép nguyên mã và không phụ thuộc Phanes hay Javis lúc chạy.

Tài liệu API: Zalo Bot Platform (https://bot.zaloplatforms.com/docs), Telegram Bot API (https://core.telegram.org/bots/api).
