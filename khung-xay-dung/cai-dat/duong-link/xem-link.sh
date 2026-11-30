#!/usr/bin/env bash
# In link điện thoại hiện tại của từng bản. Dùng: bash xem-link.sh 4747 4748
for p in "${@:-4747}"; do
  u=$(sudo journalctl -u khung-link@$p --no-pager -b | grep -oE 'https://[a-z0-9-]+\.trycloudflare\.com' | grep -v '//api\.' | tail -1)
  echo "$p  $u"
done
