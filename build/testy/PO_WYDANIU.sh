#!/bin/bash
# PODZIEMNY MECHANIZM (dyspozytor 23.12.2026) – test PO WYDANIU: plik z GitHuba = plik przetestowany, potem ten sam ZESTAW. Nie zmieniać.
# użycie: PO_WYDANIU.sh <poprzednia.html> <dane.json> [przetestowana.html]
T=$(cd "$(dirname "$0")" && pwd); B=$(dirname "$T"); P=$1; D=$2; N=${3:-$B/Dyspozytor_Trakcji_PRS_Gdynia.html}
W=$(mktemp -d); G="$W/wydane.html"
for i in 1 2 3 4; do curl -sSf -A "PracaSA-tool/1.0 (local)" -o "$G" "https://raw.githubusercontent.com/McPelle/Dyspozytor-trakcji/main/index.html" && break; sleep $((i*5)); done
echo "== 0. Plik z GitHuba = plik przetestowany przed wydaniem"
if cmp -s "$G" "$N"; then echo "OK  wydany plik bajt w bajt = przetestowany"; else echo "XX  wydany plik INNY niż przetestowany"; fi
bash "$T/ZESTAW.sh" "$P" "$G" "$D"
