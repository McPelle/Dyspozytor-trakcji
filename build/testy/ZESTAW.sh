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
# 10.75: jedyna dozwolona różnica = Położenie w Sytuacji (kol 8) z poprawki 10.75 (start pierwszego kursu D+1) – każda taka różnica sprawdzana osobno w pkt 33 (pol75.js). Każda inna różnica = XX.
if echo "$R" | grep -q '"diff":0'; then ok "zakładki 1:1"; elif echo "$R" | python3 -c 'import json,sys; d=json.loads(sys.stdin.read()); ex=d.get("ex",[]); sys.exit(0 if d.get("diff",0)==len(ex) and ex and all((e.startswith("y: ") and " kol 8 " in e) or (e.startswith("k: ") and " kol 34 " in e and "UTK" in e.split(" B=")[0] and "UTK" not in e.split(" B=",1)[-1]) for e in ex) else 1)' 2>/dev/null; then ok "zakładki 1:1 poza Położeniem z 10.75 (pkt 33) i Uwagami PK+PH bez UTK z 10.76 (pkt 36)"; else xx "zakładki – są różnice, sprawdzić czy tylko poprawiana rzecz"; fi

echo "== 3. Wydruki Sytuacji: druk z programu, PDF, Excel – po 300 (decyzja użytkownika 24.12: 300 zamiast 1000; zielona ramka tytułu, czerwona data)"
R=$(timeout 7000 node "$T/k1000.js" "$N" "$D" 300 2>&1 | tail -1); echo "   ${R:0:200}"
echo "$R" | grep -q '"druk":\[300,0\],"pdf":\[300,0\],"excel":\[300,0\]' && ok "wydruki 3×300" || xx "wydruki"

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
R=$(EVERY=5 timeout 7000 node "$T/k2pg.js" "$N" "$D" 300 0,20,40,60,80,100,120,140,160 2>&1 | tail -1); echo "   ${R:0:220}"
# 10.71: przy +180 zmyślonych pojazdów (więcej niż cała Gdynia + wagony) bez zmiany czcionek bywają 3 kartki – tak samo w 10.70; wymagane: wynik = poprzednia wersja
R1=$(EVERY=5 timeout 3000 node "$T/k2pg.js" "$P" "$D" 30 180 2>&1 | tail -1); R2=$(EVERY=5 timeout 3000 node "$T/k2pg.js" "$N" "$D" 30 180 2>&1 | tail -1); echo "   +180: poprzednia ${R1:0:120}"; echo "   +180: nowa      ${R2:0:120}"
[ -n "$R2" ] && [ "$R1" = "$R2" ] && echo "$R2" | grep -q '"druk":\[30,0\],"pdf":\[30,0\]' && ok "+180 pojazdów = poprzednia wersja" || xx "+180 pojazdów = poprzednia wersja"
echo "$R" | grep -qE '"druk":\[[0-9]+,0\],"pdf":\[[0-9]+,0\]' && echo "$R" | grep -qE '"rows":\[[0-9]+,0\],"max2":\[[0-9]+,0\],"coll":\[[0-9]+,0\],"err":\[\]' && ok "2 kartki" || xx "2 kartki" # 10.71: liczba rund = 9 grup × 34 = 306 (nie 300)

echo "== 9. Ewidencja z Google sama się odświeża – udawany Google (logowanie, brak sieci, pusty arkusz nic nie zmieniają; link tylko na urządzeniu) (od 10.71)"
EWX="${EWX:-$T/../../mistrz/ew.xlsx}"
if [ -f "$EWX" ]; then R=$(timeout 900 node "$T/ewg.js" "$N" "$D" "$EWX" 200 2>&1 | tail -1 | cut -c1-200); echo "   ${R:0:200}"
  echo "$R" | grep -q '"bad":0,"err":\[\],"js":0' && ok "ewidencja z Google ×200" || xx "ewidencja z Google"
else xx "brak pliku ewidencji do testu (EWX)"; fi

echo "== 10. Powiększanie Pracy – wynik 1:1 jak w poprzedniej wersji (kroki, serie, zmiana zakładki w trakcie) (od 10.71)"
R=$(timeout 900 node "$T/zoom1.js" "$P" "$N" "$D" 2>&1 | tail -1 | cut -c1-120); echo "   $R"
echo "$R" | grep -q '"diff":\[\]' && ok "powiększanie 1:1" || xx "powiększanie inne niż w poprzedniej wersji"

echo "== 11. Nowa łatka zauważona od razu (pasek ≤ 70 s, wraca po powrocie do okna i internetu) (od 10.71)"
R=$(timeout 300 node "$T/upd71.js" "$N" 2>&1 | tail -1); echo "   $R"
echo "$R" | grep -q '"bad":\[\]' && ok "nowa łatka od razu" || xx "powiadomienie o nowej łatce"

echo "== 12. Te same linki (podgląd i edycja) jako APLIKACJA z ikonki – czyste urządzenie i z własnymi danymi, bez ponownego Dołącz (od 10.71)"
R=$(timeout 600 node "$T/pwa71.js" "$N" "$D" 2>&1 | grep '^{' | tail -1); echo "   ${R:0:300}"
echo "$R" | grep -q '"bad":\[\]' && ok "aplikacja z ikonki: podgląd + edycja" || xx "aplikacja z ikonki"

echo "== 13. Sytuacja – Uwagi: spacja wiele razy (1–12), Backspace, Delete w środku, tekst z formatowaniem, wydruk (od 10.71)"
R=$(timeout 300 node "$T/spc71.js" "$N" "$D" 2>&1 | grep '^{' | tail -1); echo "   ${R:0:300}" | sed -E 's/[A-ZŁŚŻŹĆŃÓĘĄ]{5,}/X/g'
echo "$R" | grep -q '"bad":\[\]' && ok "spacje / Backspace / Delete w Uwagach" || xx "spacje w Uwagach"

echo "== 14. Nowa łatka przez pamięć przeglądarki: poprzednia → serwer ma nową → F5 = NOWA, wolny internet (od 10.71)"
PSW="${PSW:-$(dirname "$P")/sw.js}"; [ -f "$PSW" ] || xx "brak sw.js poprzedniej wersji: $PSW (podaj PSW=...)"
R=$(KBPS=600 timeout 590 node "$T/swupd.js" "$P" "$PSW" "$N" "$B/sw.js" 2>&1 | grep '"nowa"' | tail -1); echo "   $R"
echo "$R" | grep -q '"ok":true' && ok "łatka po F5" || xx "łatka po F5 (service worker)"

echo "== 15. Kopiuj / Wklej / Delete w Sytuacji 1:1 – każda kolumna, od pierwszego do ostatniego pojazdu; Ctrl+C i „Kopiuj” z menu, też gdy przeglądarka blokuje schowek (od 10.71)"
R=$(timeout 590 node "$T/kop71.js" "$N" "$D" 2>&1 | tail -1); echo "   ${R:0:120}"
echo "$R" | grep -q '"bad":\[\]' && ok "kopiuj/wklej/Delete 1:1" || xx "kopiuj/wklej/Delete"
R=$(timeout 590 node "$T/clip71.js" "$N" "$D" 2>&1 | tail -1); echo "   ${R:0:120}"
echo "$R" | grep -q '"bad":\[\]' && ok "schowek Ctrl+C i menu" || xx "schowek"

echo "== 16. „＋ Nowy dzień” = kopia 1:1 (bez zmian z Pracy); po zmianie w Pracy – Praca wchodzi jak dawniej (od 10.71)"
R=$(OD=${OD71:-2026-12-17} timeout 590 node "$T/nd71.js" "$N" "$D" 2>&1 | tail -1); echo "   $(echo "${R:0:160}" | sed -E 's/[A-ZŁŚŻŹĆŃÓĘĄ]{4,}/X/g')"
echo "$R" | grep -q '"diff":{}' && echo "$R" | grep -qE '"poZmianiePracy":[1-9]' && ok "nowy dzień 1:1" || xx "nowy dzień 1:1"

echo "== 17. „Kopiuj do TAB” – pełna lista TAB z ukrytymi wierszami, dokładne dopasowanie serii (od 10.71)"
R=$(timeout 590 node "$T/tab71.js" "$N" "$D" 2>&1 | tail -1); echo "   $(echo "${R:0:200}" | sed -E 's/[A-ZŁŚŻŹĆŃÓĘĄ]{4,}/X/g')"
echo "$R" | grep -q '"lista":126' && ! echo "$R" | grep -q '"bad":\[\[' && echo "$R" | grep -q '"ukryte1112":true' && ok "kopiuj do TAB" || xx "kopiuj do TAB"

echo "== 18. Sytuacja – kratka „km” zawsze fioletowa (liczba, „245 km”, tekst) (od 10.72)"
R=$(timeout 590 node "$T/km72.js" "$N" "$D" 2>&1 | tail -1); echo "   ${R:0:160}"
echo "$R" | grep -q '"bad":\[\]' && ok "kratka km fioletowa" || xx "kratka km fioletowa"
echo "== 19. OZNACZENIA SA → Praca (nowy pojazd 70 = SA136-020 klawiaturą, zmiana numeru, Ctrl+Z, F5) (od 10.72)"
R=$(timeout 590 node "$T/ozn72.js" "$N" "$D" 2>&1 | tail -1); echo "   $(echo "${R:0:200}" | sed -E 's/[A-ZŁŚŻŹĆŃÓĘĄ]{4,}/X/g')"
echo "$R" | grep -q '"bad":\[\],"errs":\[\]' && ok "oznaczenia → Praca" || xx "oznaczenia → Praca"
echo "== 20. Sytuacja – wyjazd z GP: PWJ + handlowy („556122 - 50510”) zamiast samego „50510” (od 10.72)"
R=$(timeout 590 node "$T/pwj72.js" "$N" "${D72:-$D}" 2>&1 | tail -1); echo "   ${R:0:200}"
echo "$R" | grep -q '"bad":\[\]' && ok "PWJ przed pociągiem handlowym" || xx "PWJ przed pociągiem handlowym"
echo "== 21. EWIDENCJA NAPRAW – przycisk „🔗 Z Google” reaguje na kliknięcie myszą (od 10.72)"
R=$(timeout 590 node "$T/ewg72.js" "$N" "$D" 2>&1 | tail -1); echo "   ${R:0:200}"
echo "$R" | grep -q '"bad":\[\],"errs":\[\]' && ok "Z Google otwiera okienko" || xx "Z Google otwiera okienko"
echo "== 22. Nocka: wpis wieczorem (52 od 22:25) nie zmienia poranka (05:46 „52 / 53”), Praca D i C, 50× (od 10.73)"
R=$(timeout 900 node "$T/nocka73.js" "$N" "${D72:-$D}" 2>&1 | tail -1); echo "   ${R:0:200}" | sed -E 's/[A-ZŁŚŻŹĆŃÓĘĄ]{4,}/X/g'
echo "$R" | grep -q '"bad":\[\],"errs":\[\]' && ok "nocka: wieczór nie zmienia poranka" || xx "nocka: wieczór nie zmienia poranka"
echo "== 23. Zmyślony sezon: 36 służb (dniówki, nocki góra/dół, nocki jak 52, łączone ze zmianą na szlaku), TAK/NIE, 3 rundy, każdy wiersz sprawdzany (od 10.73)"
R=$(timeout 900 node "$T/sez73.js" "$N" "$D" 2>&1 | tail -1); echo "   ${R:0:200}" | sed -E 's/[A-ZŁŚŻŹĆŃÓĘĄ]{4,}/X/g'
echo "$R" | grep -q '"nbad":0,"errs":\[\]' && ok "sezon: służby i nocki" || xx "sezon: służby i nocki"
echo "== 24. Prawdziwe plany sezonu (pliki tylko lokalnie, SEZ=\"plik1.json plik2.json\"): każda służba – dniówki, nocki, łączone (od 10.73)"
if [ -n "$SEZ" ]; then for F in $SEZ; do R=$(timeout 1700 node "$T/sezreal73.js" "$N" "$D" "$F" 2>&1 | tail -1); echo "   ${R:0:160}" | sed -E 's/[A-ZŁŚŻŹĆŃÓĘĄ]{4,}/X/g'; echo "$R" | grep -q '"nbad":0,"errs":\[\]' && ok "sezon z planu $(basename $(dirname $F))" || xx "sezon z planu $(basename $(dirname $F))"; done; else echo "   (brak SEZ – pominięte)"; fi
echo "== 25. PK+PH: pojazdy poza Gdynią zablokowane, pojazdy w Gdyni = poprzednia wersja (1000 prób, od 10.74)"
LK=$(mktemp -d); LOCK=1 timeout 2500 node "$T/pklock74.js" "$P" "$D" 1000 > "$LK/p.json" 2>&1 & LOCK=1 timeout 2500 node "$T/pklock74.js" "$N" "$D" 1000 > "$LK/n.json" 2>&1; wait
R=$(python3 -c "
import json,sys
a=json.load(open('$LK/p.json'));b=json.load(open('$LK/n.json'))
d=sum(1 for x,y in zip(a['steps'],b['steps']) if x!=y)
print(json.dumps({'gdynia':len(b['steps']),'roznic':d,'lockBad':b['lockBad'],'unlock':b['unlock'],'errs':b['errs'],'nL':b['nL']}))" 2>&1); echo "   $R"
echo "$R" | grep -q '"roznic": 0, "lockBad": 0, "unlock": "P2", "errs": \[\]' && ok "PK+PH blokada poza Gdynią" || xx "PK+PH blokada poza Gdynią"
echo "== 26. Paleta kolorów jak w Excelu – każda zakładka (od 10.74)"
R=$(timeout 1500 node "$T/pal74.js" "$N" "$D" 2>&1 | tail -1 | sed -E 's/[A-ZŁŚŻŹĆŃÓĘĄ]{4,}/X/g'); echo "   ${R:0:200}"
echo "$R" | grep -q '"bad":\[\],"errs":\[\]' && ok "paleta kolorów" || xx "paleta kolorów"
echo "== 27. Most Google (udawany) – ewidencja 1:1, błędy nic nie zmieniają (od 10.74)"
if [ -f "$EWX" ]; then R=$(timeout 1800 node "$T/ewgmost74.js" "$N" "$D" "$EWX" 60 2>&1 | tail -1 | cut -c1-200); echo "   ${R:0:200}"
  echo "$R" | grep -q '"bad":0,"err":\[\],"js":0' && ok "most Google" || xx "most Google"
else xx "brak pliku ewidencji do testu (EWX)"; fi
echo "== 28. Rozmiar czcionki fragmentu tekstu (np. „PK” 24 obok reszty 20) – F2, lista i wpis, 100 prób (od 10.74)"
R=$(timeout 2400 node "$T/rt74.js" "$N" "$D" 100 2>&1 | tail -1); echo "   ${R:0:200}"
echo "$R" | grep -q '"nbad":0,"errs":\[\]' && ok "rozmiar fragmentu tekstu" || xx "rozmiar fragmentu tekstu"
echo "== 29. Paski komunikatów zamykane ✕ (zdublowane kursy: nie wraca po F5, wraca przy nowym dublu) (od 10.74)"
R=$(timeout 600 node "$T/x74.js" "$N" "$D" 2>&1 | tail -1); echo "   ${R:0:200}"
echo "$R" | grep -q '"ok":true' && echo "$R" | grep -q '"errs":\[\]' && ok "paski komunikatów ✕" || xx "paski komunikatów ✕"
echo "== 30. Plany sezonu: 3. nocka z rzędu („Sprawdź plan”) i przejście służb do przodu, każda służba (od 10.74)"
for F in $SEZ; do R=$(timeout 2400 node "$T/sezprz74.js" "$N" "$D" "$F" 2>&1 | tail -1); echo "   ${R:0:200}"
echo "$R" | grep -q '"nbad":0,"errs":\[\]' && ok "sezon: nocki z rzędu i przejścia ($(basename $(dirname $F)))" || xx "sezon: nocki z rzędu i przejścia ($(basename $(dirname $F)))"; done
echo "== 31. Rozmiar fragmentu tekstu przy KILKU SPACJACH z rzędu (np. „P2   ZDEMONTOWANO…” – P2 na 22 zostaje po kliknięciu obok), 100 prób (od 10.75)"
R=$(timeout 2400 node "$T/rt75.js" "$N" "$D" 100 2>&1 | tail -1); echo "   ${R:0:200}"
echo "$R" | grep -q '"nbad":0,"errs":\[\]' && ok "rozmiar fragmentu przy kilku spacjach" || xx "rozmiar fragmentu przy kilku spacjach"
echo "== 32. Formatowanie KAWAŁKA napisu (kolor / rozmiar / pogrubienie) zostaje po kliknięciu obok – KAŻDA zakładka, KAŻDA kolumna, wiersze góra/środek/dół, trudne napisy (kilka spacji, spacja na początku/końcu, nowa linia, polskie litery, długi tekst) (od 10.75)"
R=$(timeout 2400 node "$T/rtall75.js" "$N" "$D" 2>&1 | tail -1); echo "   ${R:0:200}"
echo "$R" | grep -q '"nbad":0' && echo "$R" | grep -q '"errs":\[\]' && ! echo "$R" | grep -q '"cells":0,' && ok "kawałek napisu: każda zakładka i kolumna" || xx "kawałek napisu: każda zakładka i kolumna"
echo "== 33. Praca → Sytuacja: POŁOŻENIE = stacja, z której rusza PIERWSZY kurs jednostki następnego dnia (każda jednostka, każdy dzień; późny wpis w innym obiegu nie zmienia) (od 10.75)"
R=$(timeout 900 node "$T/pol75.js" "$N" "$D" 2>&1 | tail -1); echo "   ${R:0:200}"
echo "$R" | grep -q '"zle":0,' && ! echo "$R" | grep -q '"n":0,' && ok "położenie z pierwszego kursu" || xx "położenie z pierwszego kursu"
echo "== 34. Praca: Ctrl+C przy filtrze → Ctrl+V bez filtra (też z innego okna) – każdy numer do SWOJEGO pociągu; obieg na obieg i przesunięcie – po kolei (od 10.75, wklejenie 206 kratek 26.12)"
R=$(timeout 1500 node "$T/wkl75.js" "$N" "$D" 60 2>&1 | tail -1); echo "   ${R:0:200}"
echo "$R" | grep -q '"A":\[60,0\],"B":\[60,0\],"C":\[60,0\],"L":\[60,0\]' && echo "$R" | grep -q '"errs":\[\]' && ok "wklejanie do swoich pociągów" || xx "wklejanie do swoich pociągów"
echo "== 35. Excel: Wysokość wiersza…, Szerokość kolumny…, Ukryj/Odkryj kolumny, menu nagłówka kolumny, menu komórki – Praca i arkusze, każda operacja + Ctrl+Z, dane nietknięte (od 10.76)"
R=$(timeout 3600 node "$T/xh76.js" "$N" "$D" 200 2>&1 | tail -1); echo "   ${R:0:300}"
echo "$R" | grep -q '"data":true' && echo "$R" | grep -q '"errs":\[\]' && ! echo "$R" | grep -qE ',[1-9][0-9]*\]' && echo "$R" | grep -q '"rowH_sh"' && ok "Excel wiersze/kolumny" || xx "Excel wiersze/kolumny"
echo "== 36. PK+PH: miniony dzień (pojazd w Gdyni) zawsze zielony mimo ręcznego koloru; przyszły dzień – kolor ręczny; Uwagi bez UTK (od 10.76, 26.12)"
R=$(timeout 2400 node "$T/pk76.js" "$N" "$D" 300 2>&1 | tail -1); echo "   ${R:0:200}"
echo "$R" | grep -q '"bad":0,' && echo "$R" | grep -q '"utk":0,' && echo "$R" | grep -q '"errs":\[\]' && ! echo "$R" | grep -q '"ok":0,' && ok "PK+PH minione dni zielone" || xx "PK+PH minione dni zielone"
echo "== 37. Sytuacja: „＋ Nowy dzień” na przełomie miesiąca (31.12 → 01.01) zakłada Sytuację w nowym miesiącu i LICZNIKI 31.12-01.01 (od 10.76)"
R=$(timeout 900 node "$T/mies76.js" "$N" "$D" 2>&1 | tail -1); echo "   ${R:0:300}"
echo "$R" | grep -q '"d0101":true' && echo "$R" | grep -q '"lk0101":true' && echo "$R" | grep -q '"errs":\[\]' && ok "nowy miesiąc: Sytuacja + Liczniki" || xx "nowy miesiąc: Sytuacja + Liczniki"
echo "== 6. Aktualizacja programu (chk.js na lokalnym serwerze z nową wersją)"
echo "   (uruchamiany przy wydaniu: serwer 127.0.0.1:8765 w repo, oczekiwane zgodne:true, upd none, bledy 0)"

echo; [ $X = 0 ] && echo "WYNIK: WSZYSTKO OK – można wydać" || echo "WYNIK: JEST XX – NIE WYDAWAĆ, znaleźć przyczynę, poprawić, powtórzyć cały zestaw"
exit $X
