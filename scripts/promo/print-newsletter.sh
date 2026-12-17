#!/bin/zsh
# 환자 소식지 끼움 1쪽(2026-12-17) — HTML 을 A4 PDF 와 미리보기 PNG 로.
# file:// 로 열면 구글 폰트가 막히므로 HTTP 로 띄워 찍는다(print-launch.sh 와 같은 까닭).
set -e
cd "$(dirname "$0")/../../docs/홍보/소식지"
CHROME="/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"
PORT=8794
python3 -m http.server $PORT --bind 127.0.0.1 >/dev/null 2>&1 &
SRV=$!
trap 'kill $SRV 2>/dev/null' EXIT
sleep 1
u() { echo "http://127.0.0.1:$PORT/$(python3 -c "import urllib.parse,sys; print(urllib.parse.quote(sys.argv[1]))" "$1")" }
mkdir -p 미리보기
for h in 하루차림-소식지-*.html; do
  f="${h%.html}"
  "$CHROME" --headless=new --disable-gpu --no-pdf-header-footer --virtual-time-budget=8000 \
    --print-to-pdf="$PWD/$f.pdf" "$(u $h)" 2>/dev/null
  echo "$f.pdf"
done
# 미리보기 그림(카카오톡으로 먼저 보내 보실 때) — 1호와 공통 쪽
for f in 하루차림-소식지-01-*.html 하루차림-소식지-공통-*.html; do
  "$CHROME" --headless=new --disable-gpu --hide-scrollbars --virtual-time-budget=8000 --window-size=794,1123 \
    --force-device-scale-factor=2 --screenshot="$PWD/미리보기/${f%.html}.png" "$(u $f)" 2>/dev/null && echo "미리보기/${f%.html}.png"
done
