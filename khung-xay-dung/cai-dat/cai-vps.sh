#!/usr/bin/env bash
# Cài Khung Xây dựng thành dịch vụ chạy liên tục trên VPS Ubuntu/Debian (tự bật lại khi VPS khởi động lại hoặc app dừng).
# Chạy trong thư mục app:  sudo bash cai-dat/cai-vps.sh
#
# NHIỀU DOANH NGHIỆP TRÊN MỘT VPS: mỗi doanh nghiệp một thư mục riêng, đặt tên dịch vụ và cổng khác nhau:
#   sudo KHUNG_NAME=khung-congty-a PORT=4747 bash cai-dat/cai-vps.sh
#   sudo KHUNG_NAME=khung-congty-b PORT=4748 bash cai-dat/cai-vps.sh
# (Ý tưởng học từ bộ cài Javis OS, MIT: tên dịch vụ cố định thì cài bản thứ hai sẽ ghi đè bản thứ nhất.)
#
# KHÔNG CHẠY APP BẰNG ROOT: đăng nhập VPS bằng root thì script tạo tài khoản thường `khung` để chạy app
# (app đọc tin khách và gọi AI; không cần quyền cả máy). Đặt KHUNG_USER=ten để dùng tài khoản khác.
set -euo pipefail
[ "$(id -u)" = 0 ] || { echo "Cần chạy bằng sudo"; exit 1; }
APP="$(cd "$(dirname "$0")/.." && pwd)"
SVC="${KHUNG_NAME:-khung-xay-dung}"
case "$SVC" in *[!A-Za-z0-9._-]*) echo "KHUNG_NAME chỉ gồm chữ, số, . _ -"; exit 1;; esac
UNIT="/etc/systemd/system/$SVC.service"

# Tài khoản chạy app: bản đã cài thì giữ nguyên tài khoản cũ (đăng nhập Claude nằm ở đó).
if [ -f "$UNIT" ]; then USER_RUN="$(sed -n 's/^User=//p' "$UNIT" | head -1)"
elif [ -n "${KHUNG_USER:-}" ]; then USER_RUN="$KHUNG_USER"
elif [ -n "${SUDO_USER:-}" ] && [ "$SUDO_USER" != root ]; then USER_RUN="$SUDO_USER"
else USER_RUN=khung; fi
if ! id "$USER_RUN" >/dev/null 2>&1; then useradd -m -s /bin/bash "$USER_RUN"; echo "== Tạo tài khoản $USER_RUN để chạy app"; fi
HOME_RUN="$(getent passwd "$USER_RUN" | cut -d: -f6)"

# Thư mục trong /root thì tài khoản thường không đọc được: chuyển sang /opt/<tên dịch vụ>.
case "$APP" in /root/*|/root)
  DEST="/opt/$SVC"; echo "== Chuyển app từ $APP sang $DEST (tài khoản $USER_RUN không đọc được /root)"
  mkdir -p "$DEST"; cp -a "$APP/." "$DEST/"; APP="$DEST";;
esac

need_node() { ! command -v node >/dev/null || [ "$(node -p 'process.versions.node.split(".")[0]')" -lt 18 ]; }
if need_node; then
  echo "== Cài Node 20"
  apt-get update -y && apt-get install -y ca-certificates curl gnupg
  install -d -m 0755 /etc/apt/keyrings
  curl -fsSL https://deb.nodesource.com/gpgkey/nodesource-repo.gpg.key | gpg --dearmor -o /etc/apt/keyrings/nodesource.gpg --yes
  echo "deb [signed-by=/etc/apt/keyrings/nodesource.gpg] https://deb.nodesource.com/node_20.x nodistro main" > /etc/apt/sources.list.d/nodesource.list
  apt-get update -y && apt-get install -y nodejs
fi
command -v curl >/dev/null || apt-get install -y curl
echo "Node $(node -v)"

[ -f "$APP/.env" ] || { cp "$APP/.env.mau" "$APP/.env"; echo "== Tạo .env từ .env.mau"; }
[ -z "${PORT:-}" ] || { grep -q '^PORT=' "$APP/.env" && sed -i "s/^PORT=.*/PORT=$PORT/" "$APP/.env" || echo "PORT=$PORT" >> "$APP/.env"; }
PORT="$(grep -E '^PORT=' "$APP/.env" | tail -1 | cut -d= -f2)"; PORT="${PORT:-4747}"
for u in /etc/systemd/system/*.service; do   # cổng đã có dịch vụ Khung khác dùng thì dừng, tránh hai bản giành một cổng
  [ "$u" = "$UNIT" ] && continue
  d="$(sed -n 's/^WorkingDirectory=//p' "$u" 2>/dev/null | head -1)"
  [ -n "$d" ] && [ -f "$d/.env" ] && [ -f "$d/server.mjs" ] && grep -q "^PORT=$PORT$" "$d/.env" && { echo "LỖI: cổng $PORT đã dùng cho $(basename "$u"). Đặt PORT khác."; exit 1; }
done
chown -R "$USER_RUN": "$APP"; chmod 600 "$APP/.env"

sed -e "s#__APP__#$APP#g" -e "s#__USER__#$USER_RUN#g" -e "s#__HOME__#$HOME_RUN#g" "$APP/cai-dat/khung-xay-dung.service" > "$UNIT"
systemctl daemon-reload
systemctl enable "$SVC"
systemctl restart "$SVC"
for i in $(seq 1 15); do curl -fs -o /dev/null "http://localhost:$PORT/" && break; sleep 1; done
if ! curl -fs -o /dev/null "http://localhost:$PORT/"; then
  echo "LỖI: app chưa chạy. Nhật ký:"; journalctl -u "$SVC" -n 20 --no-pager; exit 1
fi
echo
echo "Xong: dịch vụ $SVC chạy bằng tài khoản $USER_RUN ở 127.0.0.1:$PORT, tự bật lại khi VPS khởi động hoặc app dừng."
echo "AI trả lời (tuỳ chọn): đăng nhập Claude bằng tài khoản chạy app:  sudo -u $USER_RUN -i claude setup-token"
echo "Mở giao diện từ máy mình bằng đường hầm SSH:"
echo "  ssh -L $PORT:localhost:$PORT <tài-khoản>@<địa-chỉ-VPS>   rồi mở http://localhost:$PORT"
