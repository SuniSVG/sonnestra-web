#!/usr/bin/env bash
# Chạy trên máy bạn để lấy thông tin API của Space Gradio, rồi gửi kết quả cho người phát triển.
# Cách dùng: ./scripts/artes-probe.sh https://9e5f92fc70ba734265.gradio.live
set -euo pipefail
URL="${1:?Thiếu URL Gradio}"
URL="${URL%/}"
echo "== /gradio_api/info"
curl -fsS "$URL/gradio_api/info" | python3 -c '
import sys, json
d = json.load(sys.stdin)
for name, ep in (d.get("named_endpoints") or {}).items():
    print("endpoint:", name)
    for p in ep.get("parameters", []):
        print("  param:", p.get("parameter_name"), "| label:", p.get("label"), "| default:", p.get("parameter_has_default"))
    for r in ep.get("returns", []):
        print("  returns:", r.get("component") or r.get("label"))
print("unnamed endpoints:", len(d.get("unnamed_endpoints") or {}))
'
echo "== ghi chú: nếu endpoint chat có tham số lịch sử tên 'history' thì đặt ARTES_GRADIO_HISTORY=pairs"
