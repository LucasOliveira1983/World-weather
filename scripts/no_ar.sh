#!/bin/bash
# Confere o site no ar, de fora. Cada endereço é pedido duas vezes: na segunda, a resposta deve vir guardada na rede da Vercel (HIT).
# Uso: bash scripts/no_ar.sh   (no GitHub: Actions → No ar → Run workflow)
SITE=${SITE:-https://www.worldweather.com.br} API=${API:-https://world-weather-api.vercel.app} bad=0
ask() { # endereço → "código segundos bytes cache"
  local r; r=$(curl -s --compressed --max-time 60 -o /tmp/no_ar_body -D /tmp/no_ar_head -w '%{http_code} %{time_total} %{size_download}' "$1")
  echo "$r $(grep -i '^x-vercel-cache:' /tmp/no_ar_head | tail -1 | tr -d '\r' | awk '{print $2}')"
}
check() { # nome, endereço, "HIT" quando a segunda resposta tem de vir guardada
  local a b; a=$(ask "$2"); sleep 1; b=$(ask "$2")
  local ok="ok"; [[ $b == 200\ * ]] || ok="FALHOU"; [[ $3 == HIT && $b != *HIT ]] && ok="NÃO GUARDOU"; [[ $ok == ok ]] || bad=1
  printf '%-14s 1ª %-34s 2ª %-34s %s\n' "$1" "$a" "$b" "$ok"
}
C="lat=-23.961&lon=-46.334"
check "Início"       "$SITE/"
check "Santos"       "$SITE/previsao/santos-sp"
check "Réveillon"    "$SITE/reveillon"
check "Mapa"         "$SITE/mapa"
check "Previsão"     "$API/v1/forecast/compare?$C&mode=consensus&days=15" HIT
check "pelo site"    "$SITE/api/v1/forecast/compare?$C&mode=consensus&days=15"
check "Mar"          "$API/v1/marine?$C" HIT
check "Pontos mapa"  "$API/v1/map" HIT
check "Busca"        "$API/v1/geocode?q=santos&lang=pt" HIT
check "Câmeras"      "$API/v1/livecams/capitals"
check "API"          "$API/health"
exit $bad
