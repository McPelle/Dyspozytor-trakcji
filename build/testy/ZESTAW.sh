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
if echo "$R" | grep -q '"diff":0'; then ok "zakładki 1:1"; elif echo "$R" | python3 -c 'import json,sys; d=json.loads(sys.stdin.read()); ex=d.get("ex",[]); sys.exit(0 if d.get("diff",0)==len(ex) and ex and all((e.startswith("y: ") and " kol 8 " in e) or (e.startswith("f: ") and " kol 0 " in e and e.split(" B=",1)[-1].split("|")[1]=="rgb(255, 255, 255)") or (e.startswith("f: ") and " kol 11 " in e and " · " in e.split(" B=",1)[-1].split("|")[0]) or (e.startswith("k: ") and " kol 34 " in e and "UTK" in e.split(" B=")[0] and "UTK" not in e.split(" B=",1)[-1]) or (e.startswith("y: ") and " kol 7 " in e and e.split(" A=",1)[-1].split(" B=")[0].startswith("556117 - ") and e.split(" A=",1)[-1].split(" B=")[0][9:] == e.split(" B=",1)[-1]) for e in ex) else 1)' 2>/dev/null; then ok "zakładki 1:1 poza Sytuacją sztywną 10.85 (556117, zgoda 01.01.2027), Położeniem z 10.75 (pkt 33), białym DZIEŃ MIESIĄCA w Paliwie z 10.80 (pkt 54) i Uwagami PK+PH bez UTK z 10.76 (pkt 36) i Obiegiem/pociągiem w Paliwie z 10.82 – ostatni handlowy przed tankowaniem (pkt 62)"; else xx "zakładki – są różnice, sprawdzić czy tylko poprawiana rzecz"; fi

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

if [ "$SKIP8" = 1 ]; then echo "== 8. pominięty – łatka bez zmian w Sytuacji i druku (zgoda dyspozytora 31.12.2026)"; else
echo "== 8. Sytuacja – dużo pojazdów (cała Gdynia + wagony): max 2 kartki, 1. kartka pełna, zwinięta grupa się nie drukuje, druk = PDF = Excel 1:1 (od 10.70)"
R=$(EVERY=5 timeout 10800 node "$T/k2pg.js" "$N" "$D" 300 0,20,40,60,80,100,120,140,160 2>&1 | tail -1); echo "   ${R:0:220}"
# 10.71: przy +180 zmyślonych pojazdów (więcej niż cała Gdynia + wagony) bez zmiany czcionek bywają 3 kartki – tak samo w 10.70; wymagane: wynik = poprzednia wersja
R1=$(EVERY=5 timeout 3000 node "$T/k2pg.js" "$P" "$D" 30 180 2>&1 | tail -1); R2=$(EVERY=5 timeout 3000 node "$T/k2pg.js" "$N" "$D" 30 180 2>&1 | tail -1); echo "   +180: poprzednia ${R1:0:120}"; echo "   +180: nowa      ${R2:0:120}"
[ -n "$R2" ] && [ "$R1" = "$R2" ] && echo "$R2" | grep -q '"druk":\[30,0\],"pdf":\[30,0\]' && ok "+180 pojazdów = poprzednia wersja" || xx "+180 pojazdów = poprzednia wersja"
echo "$R" | grep -qE '"druk":\[[0-9]+,0\],"pdf":\[[0-9]+,0\]' && echo "$R" | grep -qE '"rows":\[[0-9]+,0\],"max2":\[[0-9]+,0\],"coll":\[[0-9]+,0\],"err":\[\]' && ok "2 kartki" || xx "2 kartki" # 10.71: liczba rund = 9 grup × 34 = 306 (nie 300)
fi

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
echo "== 38. Excel 10.77: ukrywanie dni w Pracy + Odkryj + Ctrl+Z, podwójna kreska przy ukrytych kolumnach, numery wierszy (Widok → Numery wierszy), dane nietknięte"
R=$(timeout 1800 node "$T/xi77.js" "$N" "$D" 200 2>&1 | tail -1); echo "   ${R:0:300}"
echo "$R" | grep -q '"data":\[1,0\]' && echo "$R" | grep -q '"errs":\[\]' && echo "$R" | grep -q '"hid_pr":\[[1-9]' && echo "$R" | grep -q '"rn_on":\[[1-9]' && ! echo "$R" | grep -qE ',[1-9][0-9]*\]' && ok "Excel dni/kreska/numery" || xx "Excel dni/kreska/numery"
echo "== 39. Excel 10.78: podwójne podkreślenie, x², x₂, Księgowe, Przejdź do – specjalnie, lista ▾ (Poprawność danych), Formatuj jako tabelę – każde z Ctrl+Z, dane nietknięte"
R=$(timeout 3000 node "$T/xj78.js" "$N" "$D" 200 2>&1 | tail -1); echo "   ${R:0:300}"
echo "$R" | grep -q '"data":\[1,0\]' && echo "$R" | grep -q '"errs":\[\]' && echo "$R" | grep -q '"u2":\[[1-9]' && echo "$R" | grep -q '"dd_write":\[[1-9]' && echo "$R" | grep -q '"tbl_undo":\[[1-9]' && ! echo "$R" | grep -qE '"[a-z0-9_]+":\[[0-9]+,[1-9]' && ok "Excel 10.78 formaty/lista/tabela" || xx "Excel 10.78 formaty/lista/tabela"
echo "== 40. Excel 10.78: Autouzupełnianie w arkuszach – wyłączone = pisanie jak dotąd, włączone = jedyny pasujący wpis, Enter, Ctrl+Z"
R=$(timeout 3000 node "$T/ac78.js" "$N" "$D" 200 2>&1 | tail -1); echo "   ${R:0:300}"
echo "$R" | grep -q '"data":\[1,0\]' && echo "$R" | grep -q '"errs":\[\]' && echo "$R" | grep -q '"ac_on":\[[1-9]' && echo "$R" | grep -q '"ac_off":\[[1-9]' && ! echo "$R" | grep -qE '"[a-z0-9_]+":\[[0-9]+,[1-9]' && ok "Autouzupełnianie" || xx "Autouzupełnianie"
echo "== 41. Excel 10.78: Paski danych / Skale kolorów / Zestawy ikon (zostają po przerysowaniu, Wyczyść usuwa) + Rysuj / Wymaż obramowanie myszą, Esc, Ctrl+Z"
R=$(timeout 3000 node "$T/cf78.js" "$N" "$D" 200 2>&1 | tail -1); echo "   ${R:0:300}"
echo "$R" | grep -q '"data":\[1,0\]' && echo "$R" | grep -q '"errs":\[\]' && echo "$R" | grep -q '"cfx_none":\[1,0\]' && echo "$R" | grep -q '"cf_mark_bar":\[[1-9]' && echo "$R" | grep -q '"draw_out":\[[1-9]' && ! echo "$R" | grep -qE '"[a-z0-9_]+":\[[0-9]+,[1-9]' && ok "Paski/skale/ikony + rysowanie obramowania" || xx "Paski/skale/ikony + rysowanie obramowania"
echo "== 42. Excel 10.78: Kopiuj jako obraz – PNG w schowku (z uprawnieniem), bez uprawnienia pobranie zaznaczenie.png; dane nietknięte"
R=$(timeout 2400 node "$T/cp78.js" "$N" "$D" 100 2>&1 | tail -1); echo "   ${R:0:300}"
echo "$R" | grep -q '"data_clip":\[1,0\]' && echo "$R" | grep -q '"data_dl":\[1,0\]' && echo "$R" | grep -q '"errs":\[\]' && echo "$R" | grep -q '"clip_png":\[[1-9]' && echo "$R" | grep -q '"download":\[[1-9]' && ! echo "$R" | grep -qE '"[a-z0-9_]+":\[[0-9]+,[1-9]' && ok "Kopiuj jako obraz" || xx "Kopiuj jako obraz"
echo "== 43. Excel 10.78: nowe funkcje formuł (matematyczne, tekstowe, daty, finansowe PMT/FV/PV/NPV/NPER/RATE) – wyniki jak w Excelu, stare funkcje bez zmian, wstawianie z wstążki"
R=$(timeout 600 node "$T/fx78.js" "$N" "$D" 2>&1 | tail -1); echo "   ${R:0:300}"
echo "$R" | grep -q '"bad":\[\]' && echo "$R" | grep -q '"ins":"=PMT("' && echo "$R" | grep -q '"data":true' && echo "$R" | grep -q '"errs":\[\]' && ok "Funkcje formuł" || xx "Funkcje formuł"
echo "== 44. Excel 10.79: Komentarz z odpowiedziami (wątek, odpowiedź, rozwiąż, dymek, usuń, Ctrl+Z/Ctrl+Y, menu komórki), Okno czujki (na żywo), Szacuj formułę; dane nietknięte"
R=$(timeout 3600 node "$T/xk79.js" "$N" "$D" 200 2>&1 | tail -1); echo "   ${R:0:300}"
echo "$R" | grep -q '"data":\[1,0\]' && echo "$R" | grep -q '"errs":\[\]' && echo "$R" | grep -q '"cth_none":\[1,0\]' && echo "$R" | grep -q '"th_reply":\[[1-9]' && echo "$R" | grep -q '"w_live":\[[1-9]' && echo "$R" | grep -q '"ev_ok":\[1,0\]' && ! echo "$R" | grep -qE '"[a-z0-9_]+":\[[0-9]+,[1-9]' && ok "Komentarze/czujka/szacuj" || xx "Komentarze/czujka/szacuj"
echo "== 45. Excel 10.79: Widoki niestandardowe (Dodaj, Pokaż = zakładka, komórka, powiększenie; Usuń); dane nietknięte"
R=$(timeout 2400 node "$T/vw79.js" "$N" "$D" 100 2>&1 | tail -1); echo "   ${R:0:300}"
echo "$R" | grep -q '"data":\[1,0\]' && echo "$R" | grep -q '"errs":\[\]' && echo "$R" | grep -q '"v_tab":\[[1-9]' && ! echo "$R" | grep -qE '"[a-z0-9_]+":\[[0-9]+,[1-9]' && ok "Widoki niestandardowe" || xx "Widoki niestandardowe"
echo "== 46. Excel 10.79: Mini wykresy (liniowy, kolumnowy, zysk/strata; okno, zmiana liczby, Ctrl+Z/Ctrl+Y, Wyczyść, druk bez wykresu); dane nietknięte"
R=$(timeout 3000 node "$T/sp79.js" "$N" "$D" 120 2>&1 | tail -1); echo "   ${R:0:300}"
echo "$R" | grep -q '"data":\[1,0\]' && echo "$R" | grep -q '"errs":\[\]' && echo "$R" | grep -q '"spark_none":\[1,0\]' && echo "$R" | grep -q '"add":\[[1-9]' && echo "$R" | grep -q '"live":\[[1-9]' && ! echo "$R" | grep -qE '"[a-z0-9_]+":\[[0-9]+,[1-9]' && ok "Mini wykresy" || xx "Mini wykresy"
echo "== 47. Excel 10.79: Zablokuj komórkę (chroniony arkusz: odblokowana przyjmuje wpis i Ctrl+Z/Ctrl+Y, zablokowana i formatowanie dalej zablokowane); dane nietknięte"
R=$(timeout 3000 node "$T/lk79.js" "$N" "$D" 100 2>&1 | tail -1); echo "   ${R:0:300}"
echo "$R" | grep -q '"data":\[1,0\]' && echo "$R" | grep -q '"errs":\[\]' && echo "$R" | grep -q '"ulk_none":\[1,0\]' && echo "$R" | grep -q '"ul_type":\[[1-9]' && echo "$R" | grep -q '"lk_type":\[[1-9]' && ! echo "$R" | grep -qE '"[a-z0-9_]+":\[[0-9]+,[1-9]' && ok "Zablokuj komórkę" || xx "Zablokuj komórkę"
echo "== 48. Excel 10.79: Fragmentator (klik = jedna wartość, Ctrl+klik = kilka, ⨯ = wszystko, zamknięcie zdejmuje filtr, druk bez okienka); dane nietknięte"
R=$(timeout 3000 node "$T/fr79.js" "$N" "$D" 100 2>&1 | tail -1); echo "   ${R:0:300}"
echo "$R" | grep -q '"data":\[1,0\]' && echo "$R" | grep -q '"errs":\[\]' && echo "$R" | grep -q '"one":\[[1-9]' && echo "$R" | grep -q '"close":\[[1-9]' && ! echo "$R" | grep -qE '"[a-z0-9_]+":\[[0-9]+,[1-9]' && ok "Fragmentator" || xx "Fragmentator"
echo "== 49. Excel 10.79: Szybka analiza – nowe karty (stare bez zmian), Inteligentne wyszukiwanie, Z tekstu/CSV (wstawienie, Ctrl+Z); dane nietknięte"
R=$(timeout 2400 node "$T/qa79.js" "$N" "$D" 40 2>&1 | tail -1); echo "   ${R:0:300}"
echo "$R" | grep -q '"data":\[1,0\]' && echo "$R" | grep -q '"errs":\[\]' && echo "$R" | grep -q '"qa_old":\[[1-9]' && echo "$R" | grep -q '"csv_ins":\[[1-9]' && ! echo "$R" | grep -qE '"[a-z0-9_]+":\[[0-9]+,[1-9]' && ok "Szybka analiza/CSV" || xx "Szybka analiza/CSV"
echo "== 50. Excel 10.80: wpisy w kilku liniach (Uwagi) = ta sama czcionka co w programie/PDF (bez zmniejszania), ta sama liczba kartek, wysokość +≤5%, dane nietknięte"
R=$(timeout 2400 node "$T/xl80.js" "$P" "$N" "$D" 8 2>&1 | tail -1); echo "   ${R:0:300}"
echo "$R" | grep -q '"data":\[1,0\]' && echo "$R" | grep -q '"errs":\[\]' && echo "$R" | grep -q '"pages":\[[1-9]' && echo "$R" | grep -q '"fixed":\[1,0\]' && ! echo "$R" | grep -qE '"[a-z0-9_]+":\[[0-9]+,[1-9]' && ok "Excel czcionki 1:1" || xx "Excel czcionki 1:1"
echo "== 51. 10.80 (dyspozytor 28.12): Sytuacja – każdy dzień/wiersz/kolumna: rozmiar i rodzaj czcionki = ustawione (długie wpisy NIE maleją), druk = PDF = Excel komórka po komórce, nic nie ucięte, max 2 kartki"
R=$(timeout 3000 node "$T/fs80.js" "$N" "$D" 60 2>&1 | tail -1); echo "   ${R:0:300}"
echo "$R" | grep -q '"data":\[1,0\]' && echo "$R" | grep -q '"errs":\[\]' && echo "$R" | grep -q '"druk_size":\[[1-9]' && echo "$R" | grep -q '"xl_size":\[[1-9]' && echo "$R" | grep -q '"pdf_eq_druk":\[[1-9]' && ! echo "$R" | grep -qE '"[a-z0-9_]+":\[[0-9]+,[1-9]' && ok "Czcionki druk=PDF=Excel" || xx "Czcionki druk=PDF=Excel"
R=$(timeout 3000 node "$T/fs80.js" "$N" "$T/../../u26/k26.json" 60 2>&1 | tail -1); echo "   k26: ${R:0:200}"
[ -f "$T/../../u26/k26.json" ] && { echo "$R" | grep -q '"data":\[1,0\]' && ! echo "$R" | grep -qE '"[a-z0-9_]+":\[[0-9]+,[1-9]' && ok "Czcionki druk=PDF=Excel (kopia 26.12)" || xx "Czcionki druk=PDF=Excel (kopia 26.12)"; }
for DD in "$D" "$T/../../u26/k26.json" "$T/../../u28/k28.json"; do [ -f "$DD" ] || continue
echo "== 52. 10.80 (dyspozytor 28.12): poprawka w 27/28 przechodzi 1:1 do 28/29 i dalej (wpis, rozmiar, rodzaj, pogrubienie, wklejenie, Praca); osobny wpis w 28/29 zostaje; plan z Pracy zostaje; Ctrl+Z; inne dni nietknięte – $(basename "$DD")"
R=$(timeout 900 node "$T/fd80.js" "$N" "$DD" 2>&1 | tail -1); echo "   ${R:0:300}"
echo "$R" | grep -q '"wpis_D1":\[1,0\]' && echo "$R" | grep -q '"rozmiar_D1":\[1,0\]' && echo "$R" | grep -q '"osobny_D1_zostaje":\[1,0\]' && echo "$R" | grep -q '"errs":\[\]' && ! echo "$R" | grep -qE '"[a-z0-9_]+":\[[0-9]+,[1-9]' && ok "Poprawka → kolejne dni ($(basename "$DD"))" || xx "Poprawka → kolejne dni ($(basename "$DD"))"
echo "== 53. 10.80: zaznaczone komórki → rozmiar / rodzaj / kolor = CAŁY tekst każdej komórki (też części wyróżnione), kolor części zostaje, Ctrl+Z – $(basename "$DD")"
R=$(timeout 900 node "$T/rt80.js" "$N" "$DD" 2>&1 | tail -1); echo "   ${R:0:300}"
echo "$R" | grep -q '"caly_tekst_fs":\[[1-9]' && echo "$R" | grep -q '"errs":\[\]' && ! echo "$R" | grep -qE '"[a-z0-9_]+":\[[0-9]+,[1-9]' && ok "Cała komórka = cały tekst ($(basename "$DD"))" || xx "Cała komórka = cały tekst ($(basename "$DD"))"
done
echo "== 6. Aktualizacja programu (chk.js na lokalnym serwerze z nową wersją)"
echo "   (uruchamiany przy wydaniu: serwer 127.0.0.1:8765 w repo, oczekiwane zgodne:true, upd none, bledy 0)"

echo "== 54. 10.80 wygląd (28.12): suwaki szare także po najechaniu, PODGLĄD bez ramek „było”, Paliwo białe tło (Σ SŁUŻBA żółta), kropka = nazwisko dyspozytora; dane nietknięte"
for DD in "$D" "$T/../../u28/k28.json"; do [ -f "$DD" ] || continue; R=$(timeout 600 node "$T/xm81.js" "$N" "$DD" 2>&1 | tail -1); echo "   ${R:0:300}"
echo "$R" | grep -q '"data":\[1,0\]' && echo "$R" | grep -q '"errs":\[\]' && echo "$R" | grep -q '"fuel_white":\[[1-9]' && echo "$R" | grep -q '"dysp_same":\[[1-9]' && ! echo "$R" | grep -qE '"[a-z0-9_]+":\[[0-9]+,[1-9]' && ok "Wygląd 10.80 ($(basename "$DD"))" || xx "Wygląd 10.80 ($(basename "$DD"))"; done
echo "== 55. 10.81 (dyspozytor 28.12, IMG_8280): pobrany Excel do edycji – brak obrazków na danych, herb w nagłówku strony, ramka zostaje, otwiera się (ExcelJS, openpyxl), tyle samo kartek co 10.80, dane nietknięte"
for DD in "$D" "$T/../../u28/k28.json"; do [ -f "$DD" ] || continue; R=$(timeout 1500 node "$T/xn81.js" "$N" "$P" "$DD" 2>&1 | tail -1); echo "   ${R:0:300}"
echo "$R" | grep -q '"data":\[1,0\]' && echo "$R" | grep -q '"errs":\[1,0\]' && echo "$R" | grep -q '"herb_header":\[[1-9]' && echo "$R" | grep -q '"no_img_on_data":\[[1-9]' && ! echo "$R" | grep -qE '"[a-z0-9_]+":\[[0-9]+,[1-9]' && ok "Excel do edycji ($(basename "$DD"))" || xx "Excel do edycji ($(basename "$DD"))"; done
echo "== 56. 10.81 (IMG_8278/8279): rozmiar CZĘŚCI tekstu („PK” 24 w „PK - KILOMETRY”) – lista / wpisany / A+, F2 / dwuklik / Shift; edycja = komórka = wydruk = Excel; pole rozmiaru pokazuje rozmiar; inne dane nietknięte"
for DD in "$D" "$T/../../u28/k28.json"; do [ -f "$DD" ] || continue; R=$(timeout 1500 node "$T/rt81.js" "$N" "$DD" 2>&1 | tail -1); echo "   ${R:0:300}"
echo "$R" | grep -q '"grid_ratio":\[[1-9]' && echo "$R" | grep -q '"print_ratio":\[[1-9]' && echo "$R" | grep -q '"excel_runs":\[[1-9]' && echo "$R" | grep -q '"other_data_untouched":\[1,0\]' && ! echo "$R" | grep -qE '"[a-z0-9_]+":\[[0-9]+,[1-9]' && ok "Rozmiar części tekstu ($(basename "$DD"))" || xx "Rozmiar części tekstu ($(basename "$DD"))"; done
echo "== 57. 10.81 (IMG_8273): kółko myszy w PODGLĄDZIE – Praca, Sytuacja, Paliwo, Liczniki, PK+PH; pionowo i Shift; po zmianie na żywo"
R=$(timeout 900 node "$T/pv81.js" "$N" "$D" 2>&1 | tail -1); echo "   ${R:0:300}"
echo "$R" | grep -q '"wheel_down":\[[1-9]' && echo "$R" | grep -q '"wheel_after_live":\[[1-9]' && ! echo "$R" | grep -qE '"[a-z0-9_]+":\[[0-9]+,[1-9]' && ok "Kółko w podglądzie" || xx "Kółko w podglądzie"
echo "== 58. 10.82 (dyspozytor 29.12, IMG_8289/8290): JEDNA SŁUŻBA = JEDNO NAZWISKO – każda służba, każda Praca: wpis w 1 kurs → wszystkie kursy tej służby (ta sama część nocki), „NN-NAZWISKO” = tylko ten kurs"
for DD in "$D" "$T/../../u28/k28.json" "$T/../../u29/k29.json"; do [ -f "$DD" ] || continue; R=$(timeout 1500 node "$T/sl82.js" "$N" "$DD" 3 2>&1 | tail -1); echo "   ${R:0:300}"
echo "$R" | grep -q '"errs":\[\]' && echo "$R" | grep -q '"all":\[[1-9]' && echo "$R" | grep -q '"dash_only_this":\[[1-9]' && ! echo "$R" | grep -qE '"[a-z0-9_]+":\[[0-9]+,[1-9]' && ok "Służba = jedno nazwisko ($(basename $DD))" || xx "Służba = jedno nazwisko ($(basename $DD))"; done
echo "== 59. 10.82 (dyspozytor 29.12, IMG_8291/8292): Sytuacja – usterka w Uwagach („wyłącza się…”) nie blokuje planu z Pracy; „wyłączony z ruchu / decyzją / pojazd wyłączony” blokuje"
for DD in "$D" "$T/../../u28/k28.json" "$T/../../u29/k29.json"; do [ -f "$DD" ] || continue; R=$(timeout 900 node "$T/sy82.js" "$N" "$DD" 10 2>&1 | tail -1); echo "   ${R:0:300}"
echo "$R" | grep -q '"errs":\[\]' && echo "$R" | grep -q '"fault_not_off":\[[1-9]' && echo "$R" | grep -q '"uw_off":\[[1-9]' && ! echo "$R" | grep -qE '"[a-z0-9_]+":\[[0-9]+,[1-9]' && ok "Usterka nie blokuje planu ($(basename $DD))" || xx "Usterka nie blokuje planu ($(basename $DD))"; done
echo "== 60. 10.82 (dyspozytor 29.12): BIEŻĄCY KOLOR – paleta wypełnienia/czcionki i „Więcej kolorów…” pokazują kolor kratki (km fiolet, czarny, własny, kolor służby w Pracy)"
for DD in "$D" "$T/../../u29/k29.json"; do [ -f "$DD" ] || continue; R=$(timeout 900 node "$T/pal82.js" "$N" "$DD" 3 2>&1 | tail -1); echo "   ${R:0:300}"
echo "$R" | grep -q '"errs":\[\]' && echo "$R" | grep -q '"own_bg":\[[1-9]' && echo "$R" | grep -q '"praca_sl_current":\[[1-9]' && ! echo "$R" | grep -qE '"[a-z0-9_]+":\[[0-9]+,[1-9]' && ok "Bieżący kolor ($(basename $DD))" || xx "Bieżący kolor ($(basename $DD))"; done
echo "== 61. 10.82 (film IMG_8295): długie Uwagi – pole edycji zawija w kratce, dwuklik = kursor w słowie, strzałki ←→↑↓, Esc bez zmian, pasek fx: spacja trafia do kratki i czerwony fragment zostaje"
for DD in "$D" "$T/../../u29/k29.json"; do [ -f "$DD" ] || continue; R=$(timeout 900 node "$T/uw82.js" "$N" "$DD" 6 2>&1 | tail -1); echo "   ${R:0:300}"
echo "$R" | grep -q '"errs":\[\]' && echo "$R" | grep -q '"caret_at_click":\[[1-9]' && echo "$R" | grep -q '"fx_keeps_red":\[[1-9]' && ! echo "$R" | grep -qE '"[a-z0-9_]+":\[[0-9]+,[1-9]' && ok "Długie Uwagi – edycja ($(basename $DD))" || xx "Długie Uwagi – edycja ($(basename $DD))"; done
echo "== 62. 10.82 (kopia 29.12): PALIWO – nowe tankowanie: służba z pojazdu jadącego kurs o tej godzinie (także przy nazwisku innej służby), puste po Delete znika po nowym wpisie, ręczna służba zostaje, stare wpisy bez zmian"
for DD in "$D" "$T/../../u30/k30.json"; do [ -f "$DD" ] || continue; R=$(timeout 900 node "$T/fu82.js" "$N" "$DD" 8 2>&1 | tail -1); echo "   ${R:0:300}"
echo "$R" | grep -q '"errs":\[\]' && echo "$R" | grep -q '"sl_from_vehicle":\[[1-9]' && echo "$R" | grep -q '"old_unchanged":\[1,0\]' && ! echo "$R" | grep -qE '"[a-z0-9_]+":\[[0-9]+,[1-9]' && ok "PALIWO służba z pojazdu ($(basename $DD))" || xx "PALIWO służba z pojazdu ($(basename $DD))"; done
echo "== 63. 10.82 (film IMG_8298): PALIWO – nowy dzień (np. 30) w pierwszym pustym wierszu zostaje na miejscu, po wpisaniu godziny staje zaraz za ostatnim tankowaniem; inne wpisy bez zmian"
for DD in "$D" "$T/../../u30/k30.json"; do [ -f "$DD" ] || continue; R=$(timeout 900 node "$T/fd82.js" "$N" "$DD" 3 2>&1 | tail -1); echo "   ${R:0:300}"
echo "$R" | grep -q '"errs":\[\]' && echo "$R" | grep -q '"day_stays":\[[1-9]' && ! echo "$R" | grep -qE '"[a-z0-9_]+":\[[0-9]+,[1-9]' && ok "PALIWO nowy dzień na miejscu ($(basename $DD))" || xx "PALIWO nowy dzień na miejscu ($(basename $DD))"; done
echo "== 64. 10.83 (EN57 29/30 → 30/31): Uwagi – dopisek (np. „OKOŁO 15 m² GRAFFITI”) przechodzi na kolejne dni także do innego tekstu (P2 → P2 OKOŁO…), z przodu też; zamiana/usunięcie/krótszy tekst nie ruszają kolejnych dni; Ctrl+Z cofa"
for DD in "$D" "$T/../../u31/k31.json"; do [ -f "$DD" ] || continue; R=$(timeout 900 node "$T/uwp83.js" "$N" "$DD" 2 2>&1 | tail -1); echo "   ${R:0:300}"
echo "$R" | grep -q '"errs":\[\]' && echo "$R" | grep -q '"append_diff":\[[1-9]' && ! echo "$R" | grep -qE '"[a-z0-9_]+":\[[0-9]+,[1-9]' && ok "Dopisek w Uwagach na kolejne dni ($(basename $DD))" || xx "Dopisek w Uwagach na kolejne dni ($(basename $DD))"; done
echo "== 65. 10.83: Wstawianie → Symbol jak w Excelu (podzbiory, ², °, strzałki, Znaki specjalne, kod znaku, ostatnio używane) – wstawia w miejscu kursora, okno zostaje, Esc zamyka"
for DD in "$D" "$T/../../u31/k31.json"; do [ -f "$DD" ] || continue; R=$(timeout 900 node "$T/sym83.js" "$N" "$DD" 2 2>&1 | tail -1); echo "   ${R:0:300}"
echo "$R" | grep -q '"errs":\[\]' && echo "$R" | grep -q '"end_caret":\[[1-9]' && ! echo "$R" | grep -qE '"[a-z0-9_]+":\[[0-9]+,[1-9]' && ok "Symbol ($(basename $DD))" || xx "Symbol ($(basename $DD))"; done
echo "== 66. 10.84 (dyspozytor 31.12): PK+PH Lokalizacja TAK/NIE zostaje w Sytuacji (autobus CH, EZT Inna, stare zapisy), skrót miejscowości do edycji; PALIWO bez przesuwania komórek; żółta godzina tylko z PALIWEM; te same kolumny w każdej Pracy, Kursuje = szerokość godziny; CH w obiegach bez czerwonego (X zostaje)"
for DD in "$D" "$T/../../u31/k31.json"; do [ -f "$DD" ] || continue; R=$(timeout 1800 node "$T/t84.js" "$N" "$DD" 2 2>&1 | tail -1); echo "   ${R:0:300}"
echo "$R" | grep -q '"errs":\[\]' && echo "$R" | grep -q '"bus_ch_tak_zostaje":\[[1-9]' && echo "$R" | grep -q '"fuel_usuwa_cale":\[[1-9]' && ! echo "$R" | grep -qE '"[a-z0-9_]+":\[[0-9]+,[1-9]' && ok "10.84 – 9 zmian ($(basename $DD))" || xx "10.84 – 9 zmian ($(basename $DD))"; done
echo "== 67. 10.85 (dyspozytor 31.12): Sytuacja sztywna – tylko pierwsza czynność (późniejszy kurs, przejazd, P/MAN nie zmieniają); kopiuj/wklej szarej podpowiedzi (Sytuacja, Liczniki, też Ctrl+C/Ctrl+V); podgląd = najnowsza Sytuacja; PK+PH zielone tylko minione dni przy schowanych kolumnach licznika"
for DD in "$D" "$T/../../u31/k31.json"; do [ -f "$DD" ] || continue; R=$(timeout 1800 node "$T/t85.js" "$N" "$DD" 2 2>&1 | tail -1 | sed -E 's/[A-ZŁŚŻŹĆŃÓĘĄ]{4,}/X/g'); echo "   ${R:0:300}"
echo "$R" | grep -q '"errs":\[\]' && echo "$R" | grep -q '"sztywna_tylko_P_MAN":\[[1-9]' && echo "$R" | grep -q '"pk_przyszle_nie_zielone":\[[1-9]' && ! echo "$R" | grep -qE '"[a-z0-9_]+":\[[0-9]+,[1-9]' && ok "10.85 – 4 zmiany ($(basename $DD))" || xx "10.85 – 4 zmiany ($(basename $DD))"; done
echo "== 68. 10.86 (dyspozytor 01.01.2027): Sytuacja zamarza o 7:00 (plan z Pracy zapamiętany, później bez zmian); poprawka/usunięcie w Uwagach poprzedniej Sytuacji idzie dalej; format kratki idzie dalej (inny format zostaje, Ctrl+Z); menu kolumny Wstaw/Usuń"
for DD in "$D" "$T/../../u31/k31.json"; do [ -f "$DD" ] || continue; R=$(timeout 1800 node "$T/t86s.js" "$N" "$DD" 2 2>&1 | tail -1 | sed -E 's/[A-ZŁŚŻŹĆŃÓĘĄ]{4,}/X/g'); echo "   ${R:0:300}"
echo "$R" | grep -q '"errs":\[\]' && echo "$R" | grep -q '"fz_dzis_7":\[[1-9]' && echo "$R" | grep -q '"uw_zamiana_dalej":\[[1-9]' && echo "$R" | grep -q '"fmt_dalej":\[[1-9]' && echo "$R" | grep -q '"menu_wstaw_usun":\[[1-9]' && ! echo "$R" | grep -qE '"[a-z0-9_]+":\[[0-9]+,[1-9]' && ok "10.86 – Sytuacja 7:00, poprawki dalej, menu ($(basename $DD))" || xx "10.86 – Sytuacja 7:00, poprawki dalej, menu ($(basename $DD))"; done
echo; [ $X = 0 ] && echo "WYNIK: WSZYSTKO OK – można wydać" || echo "WYNIK: JEST XX – NIE WYDAWAĆ, znaleźć przyczynę, poprawić, powtórzyć cały zestaw"
exit $X
