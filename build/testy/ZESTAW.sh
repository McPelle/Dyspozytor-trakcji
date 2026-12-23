#!/bin/bash
# STAŁY ZESTAW TESTÓW PO KAŻDEJ ŁATCE (23.12.2026, polecenie dyspozytora – jak w Dziewiątce, zawsze ten sam, zawsze w całości).
# Użycie: testy/ZESTAW.sh <poprzednia_wersja.html> <nowa_wersja.html> <dane_testowe.json>
# Każdy punkt kończy się OK albo XX. Choć jedno XX = NIE WYDAWAĆ. Nie usuwać punktów, można tylko dokładać.
T=$(cd "$(dirname "$0")" && pwd); B=$(dirname "$T"); P=$1; N=$2; D=$3; X=0
ok() { echo "OK  $1"; }; xx() { echo "XX  $1"; X=1; }

echo "== 1. Sprawdzenie kodu (każdy plik .js bez błędów składni)"
E=0; for f in "$B"/*.js; do node --check "$f" >/dev/null 2>&1 || { echo "   błąd: $(basename "$f")"; E=1; }; done
[ $E = 0 ] && ok "kod" || xx "kod"

echo "== 2. Wszystkie zakładki: nowa = poprzednia (poza poprawianą rzeczą)"
R=$(timeout 2400 node "$T/allcmp_nofs.js" "$P" "$N" "$D" 2>&1 | tail -1); echo "   $R"
echo "$R" | grep -q '"diff":0' && ok "zakładki 1:1" || xx "zakładki – są różnice, sprawdzić czy tylko poprawiana rzecz"

echo "== 3. Wydruki Sytuacji: druk z programu, PDF, Excel – po 1000 (zielona ramka tytułu, czerwona data)"
R=$(timeout 7000 node "$T/k1000.js" "$N" "$D" 1000 2>&1 | tail -1); echo "   ${R:0:200}"
echo "$R" | grep -q '"druk":\[1000,0\],"pdf":\[1000,0\],"excel":\[1000,0\]' && ok "wydruki 3×1000" || xx "wydruki"

echo "== 4. Podgląd na żywo: nowe urządzenie, urządzenie które kiedyś edytowało, komputer edytujący; PC + iPhone + Android"
for dev in "" "iPhone 13" "Pixel 7"; do
  R=$(timeout 300 node "$T/view2.js" "$N" "$D" $dev 2>&1 | grep -o '"mode":"[a-z]*","got":[a-z]*'); echo "   nowe ${dev:-PC}: $R"
  echo "$R" | grep -q '"mode":"view","got":true' && ok "podgląd nowe ${dev:-PC}" || xx "podgląd nowe ${dev:-PC}"
done
R=$(STALE=off timeout 300 node "$T/view2.js" "$N" "$D" 2>&1 | grep -o '"mode":"[a-z]*","got":[a-z]*'); echo "   kiedyś edytowało: $R"
echo "$R" | grep -q '"mode":"view","got":true' && ok "podgląd – urządzenie, które kiedyś edytowało" || xx "podgląd – urządzenie, które kiedyś edytowało"
R=$(STALE=edit timeout 300 node "$T/view2.js" "$N" "$D" 2>&1 | grep -o '"mode":"[a-z]*"'); echo "   edytuje teraz: $R"
echo "$R" | grep -q '"mode":"edit"' && ok "komputer edytujący zostaje w edycji" || xx "komputer edytujący"

echo "== 5. Praca: wpis, F2, Backspace/Delete, czcionka 17 (42 kratki na zakładkę) – nowa MUSI dać to samo co poprzednia"
RP=$(timeout 3000 node "$T/k17.js" "$P" "$D" 42 21 2>&1 | tail -1 | sed -E 's/"ex":.*//')
RN=$(timeout 3000 node "$T/k17.js" "$N" "$D" 42 21 2>&1 | tail -1 | sed -E 's/"ex":.*//')
echo "   poprzednia: ${RP:0:200}"; echo "   nowa:       ${RN:0:200}"
[ -n "$RN" ] && [ "$RP" = "$RN" ] && ok "Praca = poprzednia" || xx "Praca – inaczej niż w poprzedniej wersji"
echo "$RN" | grep -qE '"js":0,' || xx "Praca – błędy JavaScript"
echo "$RN" | grep -qE '\[[0-9]+,[1-9][0-9]*\]' && echo "   UWAGA (do zgłoszenia dyspozytorowi): są kratki z błędem – lista ex w pełnym wyniku k17"

echo "== 7. Nazwy pobieranych plików (Excel/PDF) = poprzednia wersja"
R=$(timeout 600 node "$T/fname.js" "$P" "$N" "$D" 2>&1 | tail -1); echo "   ${R:0:220}"
echo "$R" | grep -q '"same":true' && ok "nazwy plików" || xx "nazwy plików inne niż w poprzedniej wersji"

echo "== 8. Sytuacja – dużo pojazdów (cała Gdynia + wagony): max 2 kartki, 1. kartka pełna, zwinięta grupa się nie drukuje, druk = PDF = Excel 1:1 (od 10.70)"
R=$(EVERY=5 timeout 7000 node "$T/k2pg.js" "$N" "$D" 300 0,20,40,60,80,100,120,140,160,180 2>&1 | tail -1); echo "   ${R:0:220}"
echo "$R" | grep -q '"druk":\[300,0\],"pdf":\[300,0\]' && echo "$R" | grep -q '"rows":\[300,0\],"max2":\[300,0\],"coll":\[300,0\],"err":\[\]' && ok "2 kartki ×300" || xx "2 kartki"

echo "== 6. Aktualizacja programu (chk.js na lokalnym serwerze z nową wersją)"
echo "   (uruchamiany przy wydaniu: serwer 127.0.0.1:8765 w repo, oczekiwane zgodne:true, upd none, bledy 0)"

echo; [ $X = 0 ] && echo "WYNIK: WSZYSTKO OK – można wydać" || echo "WYNIK: JEST XX – NIE WYDAWAĆ, znaleźć przyczynę, poprawić, powtórzyć cały zestaw"
exit $X
