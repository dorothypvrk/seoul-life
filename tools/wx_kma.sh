#!/bin/sh
# 기상청 날씨누리에서 이태원1동(행정동 코드 1117065000)의 현재 날씨와 동네예보를 받아 날씨 문서(JSON)를 낸다.
# 쓰는 법: sh tools/wx_kma.sh > wx.json      (시험 서버에서는 20~30분마다 돌려 wx.json 을 갈아 준다)
set -e
D=$(mktemp -d); trap 'rm -rf "$D"' EXIT
CODE=${GOLMOK_WX_CODE:-1117065000}
curl -fsS -m 25 -o "$D/now.html" "https://www.weather.go.kr/w/wnuri-fct2021/main/current-weather.do?code=$CODE&unit=m%2Fs&aws=N"
curl -fsS -m 25 -o "$D/fct.html" "https://www.weather.go.kr/w/wnuri-fct2021/main/digital-forecast.do?code=$CODE&unit=m%2Fs&hr1=Y"
node "$(dirname "$0")/wx_kma.js" "$D/now.html" "$D/fct.html"
