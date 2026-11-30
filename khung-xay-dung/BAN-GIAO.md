# Bàn giao: Khung Xây dựng (phiên cloud → phiên laptop)

Chị Phương chốt **nhập làm một**: từ giờ phiên laptop làm tiếp toàn bộ, phiên cloud dừng.
Trả lời chị bằng tiếng Việt, ngắn, nói thẳng việc nào chưa test bot thật.

## 1. Đổi tên (làm trước)
Rose đã đổi thành **Khung Xây dựng** (tên tạm, vì nhầm với Rose của Phanes).
- Thư mục `rose/` → `khung-xay-dung/`. Sau `git pull`, nếu `rose/` cũ còn `data/` hoặc `tai-lieu/` thì chuyển sang `khung-xay-dung/`, đổi `rose.json` thành `khung.json`, rồi xoá `rose/`.
- Biến môi trường `ROSE_*` → `KHUNG_*`: `KHUNG_AI`, `KHUNG_AI_MODEL`, `KHUNG_AI_TIMEOUT`, `KHUNG_CLAUDE_BIN`, `KHUNG_ANTHROPIC_BASE`, `KHUNG_DATA`, `KHUNG_ZALO_BASE`, `KHUNG_TELEGRAM_BASE`.
- Địa chỉ: http://localhost:4747 hoặc http://khung.localhost:4747.
- Commit AI của phiên laptop (09192b3) đã được merge và đổi tên; HEAD nhánh `claude/kind-shannon-d2mund`. Cập nhật bộ nhớ của phiên laptop (tên mới, thư mục mới).

## 2. Đã có (chỉ test bằng bot Zalo/Telegram GIẢ, CHƯA thử bot thật)
- Kênh Zalo Bot chính thức + Telegram, mỗi kênh một file (`lib/channels/`), sổ đăng ký `lib/connectors.mjs`.
- `lib/gateway.mjs`: chống trùng message_id, nuốt tin tồn khi bật, cắt tin theo trần ký tự (Zalo 1900, Telegram 3500), hàng đợi từng cuộc chat, dịch lỗi ra tiếng người.
- Zalo: "Request timeout" của long-poll là nhịp rảnh, không báo lỗi; chỉ báo đỏ khi 401/403/404/429 hoặc gãy 3 vòng liên tiếp.
- Chặn kết nối trùng token; chế độ ghép nối nhân viên bằng mã 4 số; nhóm chỉ trả lời khi được gọi.
- Hộp thư hội thoại: tiếp quản / trả lại bot, chuyển phòng (có gợi ý theo từ khoá), thẻ, ghi chú, đánh dấu xong, lọc cần trả lời / quá hạn.
- FAQ không dấu theo phòng, giờ làm việc (UTC+7), hạn phản hồi (SLA) theo phòng, báo cáo theo phòng, xuất CSV khách, nút tạm dừng khẩn cấp.
- Xuất hồ sơ vai từng phòng ra `khung-xay-dung/agents/*.md`.
- AI trả lời theo tài liệu từng phòng (`lib/ai.mjs`, của phiên laptop).
- `NOTICE.md` ghi công Javis OS (MIT). Không còn phụ thuộc Phanes lúc chạy.

## 3. Việc tiếp theo chị yêu cầu
a) Chạy thử với bot thật và sửa lỗi tìm được.
b) **Đóng gói để chị copy cài cho doanh nghiệp khác**, như người bán Phanes bán cho chị. Khuôn học từ gói Phanes-SME-HocVien: `CLAUDE.md` dặn trợ lý dẫn đường (khách chỉ nói chuyện, trợ lý tự cài và hướng dẫn tạo token Zalo/Telegram), `BAT-DAU-TAI-DAY.md`, "câu lệnh bắt đầu", `cai-dat/`, `tien-do.json`. Không đóng gói `data/khung.json`, token, tài liệu thật của chị.
c) Thêm vào gói **hướng dẫn cài lên VPS** (tự khởi động lại khi máy khởi động lại, ví dụ systemd).
d) Sau khi ổn định: **chuyển toàn bộ lên Google Drive** (thư mục riêng tư, không chia sẻ công khai) vì laptop chị yếu. Tuyệt đối không đưa lên Drive: `data/khung.json`, `tai-lieu/` thật, `.env`, file khoá. Chị xác nhận đã thấy đủ file trên Drive rồi mới được xoá bản trùng trên laptop (`E:\Rose`, thư mục tạm `rose-src`...); **hỏi chị trước khi xoá**. Báo chị link thư mục Drive.
e) Chị chưa trả lời câu "chép ra `E:\Rose`?": tạm thời **để sau**, vì máy yếu và sẽ chuyển lên Drive/VPS.

## 4. Lưu ý khi bán / cài cho khách
- Mỗi khách token và dữ liệu riêng, mỗi khách nên một VPS riêng.
- Bot phải chạy liên tục (long polling). Laptop yếu không nên làm chỗ chạy. Lựa chọn đã tra (29/11/2026, giá nên đối chiếu lại trang nhà cung cấp): VPS Việt Nam 1 CPU 1GB khoảng 90–135 nghìn đồng/tháng (Hostingviet, Cloudfly); VPS nước ngoài khoảng 4–5,5 USD/tháng; Oracle Cloud miễn phí **không nên** (hay thu hồi máy rảnh, đã giảm gói); Cloudflare Workers miễn phí 100.000 lượt/ngày nhưng phải viết lại vì app nhận tin bằng polling và lưu bằng file; máy "box" của chị có thể ngủ nên không hợp.
- AI trả lời: hiện chạy bằng Claude Code đăng nhập trên máy (tính vào hạn mức gói Claude). Trên VPS phải đăng nhập Claude Code ở đó hoặc dùng khoá API (trả tiền theo lượt). Chỉ dùng FAQ thì VPS 1GB là đủ; có AI nên chừa 2GB (ước chừng, chưa đo).
- Zalo cá nhân (API không chính thức) **chưa làm**, có thể bị khoá tài khoản. Nếu làm: tắt sẵn, dùng số đăng ký tên công ty, không nhắn trước, không hàng loạt, tách hai số (nội bộ và chăm sóc khách). Khách chỉ nhắn riêng thì dùng Zalo Bot chính thức.
- Bot đọc tin nhóm và gửi cho AI: không đưa vào nhóm nhạy cảm (lương, hợp đồng).
- Bản quyền: phần học từ Javis OS là MIT (giữ `NOTICE.md`). Phần Phanes SME thuộc bản quyền Phạm Duy Anh: không chép nguyên tài liệu/mã riêng của Phanes vào gói bán; chị nên đọc điều khoản gói Phanes trước khi bán lại.

## 5. Phiên laptop đã làm (29/11/2026)
- Gói cài (mục 3b) và hướng dẫn VPS (mục 3c): xong. Thử: gói sạch giải nén chạy đạt máy kiểm chặng 1 đến 4 với bot Telegram giả; `cai-vps.sh` chạy thật trên Ubuntu 24.04 (máy box), app tự bật lại sau khi bị tắt ngang; script tự bật Windows thử cài rồi gỡ. Bản thử trên box đã gỡ sạch.
- Chưa làm: 3a (bot thật, cần chị tạo bot và dán token), 3d (lên Drive, chờ ổn định), AI trên VPS cần `claude setup-token` hoặc khoá API (chưa thử, cần chị đăng nhập).

## 6. Bản 1.2.0 (29 đến 30/11/2026): xem bằng điện thoại
- Chị muốn tắt laptop vẫn xem được trên điện thoại, chọn chạy trên **box Simular "main"**. Hai bản ở box:
  `/workspace/khung/trang-ho` (cổng 4747) và `/workspace/khung/minh-an` (4748), dịch vụ `khung-trang-ho`, `khung-minh-an`.
- `KHUNG_PUBLIC_HOST`: tên miền công khai được nhận. Từ ngoài: bắt buộc đăng nhập, không chế độ mở, không tạo chủ,
  cookie Secure, chống dò mật khẩu theo IP thật (`cf-connecting-ip`). Thử 12/12 đạt.
- Link https bằng cloudflared quick tunnel (`cai-dat/duong-link/`). Box chỉ ra mạng qua proxy 3128 nên có thêm
  `cau-noi.mjs` nối đúng 3 đích cố định của Cloudflare. Link đổi khi box khởi động lại: `xem-link.sh`.
- Chưa xong: chị tạo tài khoản chủ trên box (localhost) cho cả hai bản; AI trên box chưa đăng nhập Claude; bot thật
  chưa thử; nâng image box sẽ mất unit systemd trong /etc, phải cài lại.

## 7. Bản 1.3.0 (30/11/2026): ghép bộ "Hệ điều hành công ty xây dựng" của Muse

- Nguồn: chị gửi file `he-dieu-hanh-cong-ty-xay-dung.zip`, do May dựng ở Muse theo khung brain của Javis OS. Bộ này đã chạy thử dạng A trên dữ liệu giả định, đạt 10/10.
- App có thêm bộ phòng ban thứ ba, mã `xay-dung-thau`, tên "Xây dựng thi công & đấu thầu (7 phòng)". Bộ gồm Tổng điều phối và 6 phòng: Kinh doanh & Đấu thầu, Kỹ thuật & Dự toán, Thi công & QLDA, Vật tư & Thiết bị, Tài chính & Kế toán, Hành chính & Nhân sự.
- Mỗi phòng có:
  - Mục đích, việc chính, việc không giữ, chức vụ mẫu, từ khoá chuyển tin, câu chào.
  - 4 việc mẫu kèm hạn và đầu ra. Bấm "Giao việc này" là việc lên bảng việc. Bấm hai lần trong cùng một ngày vẫn chỉ ra một việc.
  - Sổ tay nội bộ.
- Có bảng "ai giữ việc gì" gồm 10 điểm. Phòng Thi công nhận báo khẩn.
- Bộ "Xây dựng dân dụng" 10 phòng cũ giữ nguyên. Công ty đã tạo trước đây (Trang Hồ, Minh An) không bị đổi.
- Sổ tay (vai từng phòng, 9 quy trình, 6 kỹ năng, việc lặp) nằm ở `bo-mau/xay-dung-thau/`. App đọc qua `GET /api/handbook?f=`, chỉ đọc file .md trong thư mục của đúng bộ công ty đang dùng, và phải đăng nhập.
- Sổ tay KHÔNG nằm trong tài liệu bot trả lời khách.
- Không ghép dữ liệu giả định (công ty Minh Phát, số tiền thử) và không ghép kết quả chạy thử. Hai phần đó vẫn nằm trong file zip gốc.
- Đã kiểm:
  - Bài thử bộ mới đạt 17/17, gồm cả việc chặn đọc file ngoài sổ tay.
  - Bài thử mở ra ngoài đạt 12/12.
  - Bài thử trọn bộ cũ (bot Telegram giả) đạt 37/37.
  - Bấm thử giao diện trên một bản trống.
- Chưa làm:
  - Thử bot thật.
  - Chạy lại 10 tác vụ của May để đối chiếu chéo.
  - Điền thông tin thật vào chỗ [ĐIỀN] khi có công ty thật.

## 8. Bản 1.4.0 (30/11/2026): giao diện kiểu Phanes, mở như app

- **Giao diện mới.** Nền tối, màu nhấn xanh chanh, theo bảng màu của Phanes: nền #050704, nhấn #c8f542, chữ Plus Jakarta Sans nếu máy có. Thanh điều hướng dọc bên trái có biểu tượng, chia nhóm Vận hành / Công ty / Quản trị; người đang đăng nhập hiện ở chân thanh. Trên màn hình hẹp, thanh trái chuyển thành thanh trên cùng.
  - CSS và biểu tượng em tự viết, không chép mã hay tệp của Phanes.
  - Phần chạy bên dưới không đổi.
- **Mở như app.** Biểu tượng app là cai-dat/khung.ico và public/icon.png.
  - `cai-dat/mo-app.vbs <cổng> [file dữ liệu] [/nen]`: app chưa chạy thì bật ngầm qua giu-chay.mjs (không có cửa sổ đen, lỗi thì tự bật lại); app đang chạy thì không bật lại. Sau đó mở bằng Edge chế độ --app (cửa sổ riêng, không thanh địa chỉ). `/nen` chỉ bật app, không mở cửa sổ.
  - `cai-dat/tao-loi-tat.ps1 -Ten ... -Cong ... [-DuLieu ...] [-TuBat] [-Go]` tạo biểu tượng trên màn hình nền. Thêm -TuBat thì app tự bật ngầm khi mở máy.
  - Tên lối tắt có dấu tiếng Việt: kịch bản lưu tên tạm rồi mới đổi tên.
- **Chỗ chạy thật đã chuyển sang Tòa nhà:** `E:\TOA-NHA\02-CAC-CONG-TY\khung-xay-dung`.
  - Trang Hồ: cổng 4747, data/khung.json.
  - Minh Phát (chạy thử, dữ liệu giả): cổng 4749, data/thu/minh-phat.json.
  - Trên màn hình nền có hai biểu tượng: "Khung Xây dựng - Trang Hồ" và "Khung Xây dựng - Minh Phát (chạy thử)".
  - Mã nguồn có git vẫn ở thư mục tạm rose-src. Mỗi bản mới chép phần mã sang Tòa nhà, không chép dữ liệu.
- **Đã kiểm:**
  - Ba bài thử 37/37, 12/12, 17/17.
  - Tắt ngang app thì sau khoảng 5 giây app tự bật lại.
  - Bấm biểu tượng thì mở được cửa sổ "Khung Xây dựng".
  - Dữ liệu ở Tòa nhà trùng khớp với bản tạm trước khi chuyển.
- **Tự bật khi mở máy:** đã cài 30/11 theo lời chị, mỗi bản một lối trong thư mục Startup (chạy ngầm, không mở cửa sổ). Đã thử: tắt hẳn hai bản rồi chạy hai lối tự bật, cả hai đều lên lại. Muốn gỡ thì chạy tao-loi-tat.ps1 với -Go.
- **Chưa làm:** thử bot thật.

## 9. Bản 1.5.0 (30/11/2026): trang Sơ đồ luồng việc

- Thêm mục "Sơ đồ" trên thanh trái, nằm ngay dưới "Việc".
- Cách xếp ô:
  - Mỗi phòng là một ô. Ô trên cùng là người duyệt cuối: Ban Giám đốc nếu công ty có phòng này, không có thì hiện ô "Giám đốc" nét đứt.
  - Hàng thứ hai là Tổng điều phối, nếu có. Các phòng còn lại xếp mỗi hàng tối đa 4 ô.
- Đường nối:
  - Luồng khai báo sẵn trong `FLOWS` ở lib/packs.mjs, khoá theo mã phòng, áp cho cả ba bộ.
  - Việc đang giao thật giữa hai phòng cũng thành đường nối.
  - Phòng chưa có đường vào thì nhận đường "giao việc" từ ô trên cùng.
  - Màu: cam là có việc trễ; đỏ là điểm tắc (việc gấp trễ, hoặc từ 3 việc trễ trở lên) hoặc luồng khẩn (sự cố).
- Bấm một phòng:
  - Luồng đi ra từ phòng đó sáng lên, nét chấm chạy, đi tối đa 3 bước và không vòng lại phòng đã qua. Đường vào phòng đó hiện nét liền.
  - Khung bên phải liệt kê từng bước, kèm số việc đang mở hoặc trễ, và nơi phòng nhận việc từ.
  - Có việc mẫu để giao ngay.
- Đã kiểm:
  - Ba bài thử 37/37, 12/12, 17/17.
  - 44 luồng đều đúng mã phòng.
  - Bấm thử trên bộ 7 phòng có việc trễ và việc gấp trễ.
- Chưa có: ô công trình (CT-A, CT-B…) như ảnh mẫu, vì app chưa lưu công trình. Luồng là đề xuất, công ty thật sửa trong `FLOWS`.

## 10. Bản 1.6.0 (30/11/2026): bước duyệt của giám đốc (theo phiếu PHIEU-MAY-20261130-01)

- Việc có `loai` (viec | bao-gia), `canDuyet` và `giaChot`. Báo giá thì luôn cần duyệt. Có thêm trạng thái "Chờ duyệt"; bảng việc giờ có 5 cột.
- Luồng duyệt:
  - Phòng nhận làm xong thì bấm Gửi duyệt. Phòng nhận không tự chuyển sang Xong được, và khi việc đang chờ duyệt thì cũng không tự kéo về được.
  - Chỉ Chủ (giám đốc) được: Duyệt (việc sang Xong), Trả lại (bắt buộc ghi lý do, việc về Đang làm), điền giá chốt.
  - Báo giá chưa có giá chốt thì không duyệt được.
- Lệnh mới: `POST /api/tasks/:id/gia-chot`, `/duyet`, `/tra-lai`.
- Báo cáo sáng có thêm mục "Chờ giám đốc duyệt".
- Trong bộ 7 phòng: việc mẫu "Soạn báo giá nháp" (Kinh doanh) là báo giá; việc mẫu "Công nợ quá hạn, tin nhắc nháp" (Tài chính) là việc cần duyệt.
- Đã kiểm: bài thử bước duyệt 15/15; ba bài thử cũ 37/37, 12/12, 17/17.

## 11. Bản 1.6.1 (30/11/2026): sửa lỗi sao lưu

- **Lỗi thật.** Bản sao lưu luôn tên `khung-<ngày>.json`. Hai bản app dùng chung thư mục data (Trang Hồ và Minh An khi còn chạy ở thư mục tạm) đã ghi đè lên nhau: bản ngày 29/11 của Trang Hồ bị hỏng (hai JSON dính nhau), bản ngày 30/11 lại chứa Minh An. Lỗi lộ ra khi diễn tập khôi phục theo phiếu của May.
- **Đã sửa.** Tên bản sao lưu đặt theo tên file dữ liệu, ghi qua file tạm rồi đổi tên, đọc lại JSON để kiểm.
- **Đã kiểm.** Hai bản chạy chung một thư mục ra hai file riêng, cả hai đọc được. Bốn bài thử: 37/37, 12/12, 17/17, 15/15.
- **Hướng dẫn khôi phục:** `huong-dan/khoi-phuc.md`.

## 12. Bỏ bản mẫu Minh An (30/11/2026)

- Theo lời chị: bỏ bản mẫu Minh An (cổng 4748). Từ nay chỉ còn hai bản trên laptop: Trang Hồ (4747, thật) và Minh Phát (4749, dữ liệu giả để chạy thử).
- Đã tắt app và bộ giữ chạy của bản mẫu, gỡ biểu tượng và lối tự bật. Dữ liệu `data\mau\` cùng bản sao lưu dính Minh An được chuyển vào Thùng rác của Windows, chưa xoá hẳn.
- Các dòng nhắc Minh An ở mục 6 đến mục 11 là lịch sử, giữ nguyên.
- Từ nay Claude tự viết toàn bộ nội dung (sổ tay phòng, mô tả công việc, câu hỏi thường gặp, dữ liệu giả), không giao Muse nữa, để giọng và số liệu thống nhất.

## 13. Bản 1.7.0: mô tả công việc 7 phòng (30/11/2026)

- Thêm 7 file `bo-mau/xay-dung-thau/mo-ta-cong-viec/<phòng>.md` cùng một khuôn và một README. Mỗi file có:
  - mục tiêu và con số đo;
  - từng vị trí, ghi được quyết gì và không được quyết gì;
  - việc lặp lại: khi nào, ai làm, lấy số từ đâu, ra cái gì, ai duyệt, trợ lý giúp đến đâu;
  - việc theo sự kiện;
  - nhận việc từ ai, giao việc cho ai;
  - cổng duyệt;
  - nhập một lần;
  - chỗ cần điền.
- Claude viết, không qua Muse. Vị trí, số người và lịch việc khớp với `lib/packs.mjs` (máy kiểm: 0 chỗ lệch). Các ngưỡng lấy từ quy trình và chính sách đã có. Chỗ chưa có căn cứ ghi [ĐIỀN].
- Trên app: nút "Mô tả công việc" đứng đầu mục Sổ tay nội bộ của từng phòng.
  - Sổ tay giờ hiện có định dạng: tiêu đề, danh sách, bảng. Bảng nhiều cột hiện thành từng thẻ việc. Nội dung được thoát HTML trước khi hiện.
  - Công ty đã tạo từ trước tự nhận thêm file sổ tay mới của bộ mẫu.
- Đã kiểm:
  - Bốn bộ thử: 37/37, 12/12, 17/17, 15/15.
  - Bản sao dữ liệu Trang Hồ nhận đủ 7 mô tả.
  - Xem trên trình duyệt.
  - Chặn đọc file ngoài thư mục sổ tay vẫn hoạt động.
- Cột "Trợ lý giúp" là kế hoạch. App chưa có trợ lý tự chạy việc theo lịch.
