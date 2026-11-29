#!/usr/bin/env bash
# Cài Khung Xây dựng thành dịch vụ chạy liên tục trên VPS Ubuntu/Debian (tự bật lại khi VPS khởi động lại hoặc app lỗi).
# Chạy trong thư mục app:  sudo bash cai-dat/cai-vps.sh
set -euo pipefail
APP="$(cd "$(dirname "$0")/.." && pwd)"
USER_RUN="${SUDO_USER:-$(whoami)}"
[ "$(id -u)" = 0 ] || { echo "Cần chạy bằng sudo"; exit 1; }

need_node() { ! command -v node >/dev/null || [ "$(node -p 'process.versions.node.split(".")[0]')" -lt 18 ]; }
if need_node; then
  echo "== Cài Node 20"
  apt-get update -y && apt-get install -y ca-certificates curl gnupg
  install -d -m 0755 /etc/apt/keyrings
  curl -fsSL https://deb.nodesource.com/gpgkey/nodesource-repo.gpg.key | gpg --dearmor -o /etc/apt/keyrings/nodesource.gpg --yes
  echo "deb [signed-by=/etc/apt/keyrings/nodesource.gpg] https://deb.nodesource.com/node_20.x nodistro main" > /etc/apt/sources.list.d/nodesource.list
  apt-get update -y && apt-get install -y nodejs
fi
echo "Node $(node -v)"
command -v curl >/dev/null || apt-get install -y curl

[ -f "$APP/.env" ] || { cp "$APP/.env.mau" "$APP/.env"; echo "== Tạo .env từ .env.mau"; }
chown -R "$USER_RUN" "$APP"; chmod 600 "$APP/.env"

sed -e "s#__APP__#$APP#g" -e "s#__USER__#$USER_RUN#g" "$APP/cai-dat/khung-xay-dung.service" > /etc/systemd/system/khung-xay-dung.service
systemctl daemon-reload
systemctl enable khung-xay-dung
systemctl restart khung-xay-dung
PORT="$(grep -E '^PORT=' "$APP/.env" | tail -1 | cut -d= -f2)"; PORT="${PORT:-4747}"
for i in $(seq 1 15); do curl -fs -o /dev/null "http://localhost:$PORT/" && break; sleep 1; done
if ! curl -fs -o /dev/null "http://localhost:$PORT/"; then
  echo "LỖI: app chưa chạy. Nhật ký:"; journalctl -u khung-xay-dung -n 20 --no-pager; exit 1
fi
echo
echo "Xong: app chạy ở 127.0.0.1:$PORT trong VPS, tự bật lại khi VPS khởi động hoặc app dừng."
echo "Mở giao diện từ máy mình bằng đường hầm SSH:"
echo "  ssh -L $PORT:localhost:$PORT $USER_RUN@<địa-chỉ-VPS>   rồi mở http://localhost:$PORT"
