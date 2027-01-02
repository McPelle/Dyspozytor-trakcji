# NADRZĘDNA ZASADA DYSPOZYTORA – PRIORYTET NR 1, czytać PRZED każdą zmianą (23.12.2026)

## PRIORYTET NADRZĘDNY: OSZCZĘDNOŚĆ LIMITU TYGODNIOWEGO (dyspozytor 23.12.2026)
Jak najmniej zużycia, jak najwięcej zrobione, łatki jak najszybciej – bez obcinania tego, co zaplanowane, i bez pomijania testów. Krótkie odpowiedzi, mało wywołań, testy w dużych kawałkach, bez zbędnych zrzutów i agentów.

## NAJWIĘKSZY MECHANIZM (NR 1, NAD WSZYSTKIM): TESTY JAK W DZIEWIĄTCE – NA ZAWSZE, NIGDY NIE ZMIENIAĆ (dyspozytor 23.12.2026)
**KAŻDA łatka i KAŻDA, nawet najmniejsza zmiana (przecinek, kolor, nazwa, komentarz) przechodzi CAŁY zestaw przed wydaniem i CAŁY zestaw po wydaniu. Bez wyjątków.**
Testy jak w Dziewiątce, 1:1: stały zestaw skryptów, każdy kończy się **OK** albo **XX** – od razu widać, co działa, a co nie.
1. **PRZED wydaniem:** `testy/ZESTAW.sh <poprzednia.html> <nowa.html> <dane.json>` – cały zestaw, zawsze ten sam, na DOKŁADNIE tym pliku, który idzie do wydania (po każdej zmianie – przebudować i puścić od nowa). Jedno XX = NIE WYDAWAĆ.
2. **PO wydaniu:** `testy/PO_WYDANIU.sh <poprzednia.html> <dane.json>` – ściąga z GitHuba plik, który dostali ludzie, sprawdza, że jest bajt w bajt taki jak przetestowany, i puszcza na nim ten sam zestaw. XX = od razu powiedzieć dyspozytorowi i naprawić.
3. Nowa funkcja = nowy skrypt w `testy/` dopisany do ZESTAW.sh i zostaje tam na zawsze (zestaw tylko rośnie, nic się z niego nie usuwa).

**PO KAŻDEJ ŁATCE, PRZED WYDANIEM: `testy/ZESTAW.sh <poprzednia.html> <nowa.html> <dane.json>` – cały zestaw, zawsze ten sam (jak w Dziewiątce). Jedno XX = NIE WYDAWAĆ.** Przy testach szukać też innych rzeczy, które nie działają – zgłosić dyspozytorowi, poprawiać tylko za jego zgodą.

**WYDRUK SYTUACJI TABOROWEJ (dyspozytor 23.12.2026): druk z programu, PDF i Excel – kartka wypełniona NA CAŁEJ STRONIE A4 od brzegu do brzegu (ramka 7 mm od krawędzi papieru), wszystkie trzy IDENTYCZNE 1:1 (ten sam rozmiar, to samo położenie, ta sama czcionka, zielona ramka tytułu, czerwona zaokrąglona data). Sprawdzać pomiarem ramki na A4 przy każdej łatce.**
**Gdy pojazdów (wszystkie w Gdyni + wagony) jest więcej niż mieści 1 kartka: 2 kartki A4, każda na całej stronie, BEZ zmiany czcionki, szerokości kolumn i wysokości wierszy – dokładnie te same zasady co na 1 kartce. 1. kartka zapełniona MAKSYMALNIE do końca (wiersz po wierszu), reszta na 2. kartce; pasek grupy nigdy sam na dole kartki. CAŁE formatowanie Sytuacji (kolory komórek, pogrubienia, kolory czcionek, kreski grup, zielona ramka tytułu, czerwona data) 1:1 na każdej kartce – druk, PDF, Excel. Druk/PDF/Excel identyczne. Mechanizm niezawodny, zawsze.**
**Zwinięta grupa (np. WAGONY ROWEROWE poza sezonem) NIE drukuje się (druk/PDF/Excel); rozwinięta – drukuje się. Wydruk = to, co na ekranie (dyspozytor 23.12.2026).**

1. **NIE DOTYKAĆ TEGO, CO DZIAŁA.** Zmieniać WYŁĄCZNIE to, o co dyspozytor prosi. Żadnych „przy okazji”, porządków, skracania nazw, przerabiania działających funkcji.
2. Jeśli poprawka MUSI dotknąć wspólnego kawałka kodu (np. nazwy dokumentu, funkcji używanej w kilku miejscach) – najpierw znaleźć WSZYSTKIE miejsca, które z niego korzystają, i sprawdzić każde.
3. **Testy przy KAŻDEJ łatce (jak w Dziewiątce – stały zestaw, zawsze ten sam, przed każdym wydaniem):**
   - porównanie wszystkich zakładek z poprzednią wersją (allcmp: 20 zakładek, 0 różnic poza poprawianą rzeczą),
   - wydruki Sytuacji/Liczników: druk z programu, PDF i Excel – porównane z poprzednią wersją i ze sobą (1:1, ta sama kartka A4),
   - podgląd na żywo: nowe urządzenie ORAZ urządzenie, które kiedyś edytowało (zapisane ustawienia), PC/iPhone/Android,
   - Praca: wpis, F2, Delete/Backspace, czcionki,
   - aktualizacja (chk.js): zgodne, bez błędów.
   Każdy test na starej i nowej wersji – różnica tylko w tym, o co prosił dyspozytor.
4. Gdy test nie wychodzi 100% – NIE WYDAWAĆ. Znaleźć przyczynę, poprawić, powtórzyć.
5. Nie wydawać „na ślepo” rzeczy, których nie da się sprawdzić (np. prawdziwy Excel) – poprosić dyspozytora o zdjęcie.

Historia błędów z łamania tej zasady:
- 10.62: skrócona nazwa dokumentu Sytuacji (syDocBase) → zniknęła zielona ramka tytułu na druku/PDF/Excelu.
- 10.62: blokada podglądu na komputerze edytora (liveInit) → podgląd mógł się nie włączać na urządzeniu, które kiedyś edytowało.
- 10.64: kolor daty w tytule zmieniony bez prośby → cofnięte w 10.68.

## MECHANIZM: 3 KOLORY DNI (na zawsze, 23.12.2026)
- Dzień roboczy = BIAŁY, sobota = ZIELONY, niedziela i każde święto = CZERWONY.
- Gdzie: zakładki dni w programie i karty arkuszy w Excelu. Data w tytule zostaje ZAWSZE czerwona (potwierdzone 23.12.2026). Nigdy nie zmieniać.
- Nazwa pobranej Sytuacji i karty w Excelu = „22/23” (łamane kreską, znak U+2215), jak zakładka w programie.

## ZAPLANOWANE (decyzja dyspozytora 23.12.2026)
- Przebudowa mapy 3D od nowa NA SILNIKU GRY (np. Babylon.js – kamera, światło, płynny ruch pociągów jak GPS, stacje, tabor). Silnik + mechanika + grafika jako JEDNA CAŁOŚĆ (jeden organizm – dyspozytor 23.12). Osobna łatka, po bieżących łatkach, pełny zestaw testów. Reszta programu (Praca, Sytuacja, wydruki, Excel) BEZ silnika gry – nie ruszać.
- Narzędzia do mapy (sprawdzone 23.12): Dziewiątka NIE ma silnika 3D (to gra 2D: React Native + Expo + SVG) – z niej bierzemy 1:1 sposób testów i budowania. Do mapy: Babylon.js + fizyka Havok (darmowe, działa offline w jednym pliku, PC/Android/iOS).

## 10.71 (23.12.2026) – MECHANIZMY (nie usuwać)
- ŁATKA OD RAZU: sprawdzanie ver.txt co 60 s + po powrocie do okna/focus/online/pageshow; pasek „Jest nowa wersja” wraca, dopóki nie odświeżone; „Później” = 15 min (safety.js). Test: testy/upd71.js (ZESTAW pkt 11).
- EWIDENCJA Z GOOGLE (agEG.js): link tylko w localStorage 'pracaSA.ewGLink' (nigdy w czacie, chmurze, kopiach). Co 60 s eksport xlsx → ewImport({auto}). Logowanie/brak sieci/pusty arkusz = nic nie zmienia. Test: testy/ewg.js (pkt 9), udawany Google.
- POWIĘKSZANIE: --gfs wchodzi razem z przerysowaniem; natychmiastowy podgląd transform: scale; wynik 1:1 jak 10.70. Test: testy/zoom1.js (pkt 10).
- APLIKACJA Z IKONKI (agH.js aghViewRestore + safety.js updGo): te same linki; ikonka bez „#” → zapamiętany link (podgląd/edycja); blokada tylko gdy komputer EDYTUJE na żywo (cfg.mode edit → zwykła edycja bez ponownego Dołącz); własne dane NIE blokują podglądu; po łatce hash podglądu zostaje. Test: testy/pwa71.js (pkt 12).
- UWAGI (Sytuacja): kilka spacji zostaje (sytuSet k==='uw'), na ekranie twarde spacje (ta sama długość). Test: testy/spc71.js (pkt 13).
- NAPIS WERSJI: „łatka 10.xx · wydana DD.MM.RRRR GG:MM” – numer z agZ.js (build.py), DATA I GODZINA WYDANIA z pliku wydanie.txt w repo {"v":"<app-ver>","t":"DD.MM.RRRR GG:MM"} – ZAPISYWAĆ PRZY KAŻDYM WYDANIU (TZ=Europe/Warsaw), program przetestowany zostaje ten sam.
- NOWY DZIEŃ 1:1 (wybór A dyspozytora 23.12): sytuCopyExact kopiuje to, co widać (pr/pol też), o._pin[k]=syWorkSig w chwili kopii; sytuGet0 zwraca kopię, dopóki podpis Pracy jednostki się nie zmieni – potem stary mechanizm ściągania z Pracy. Test testy/nd71.js (ZESTAW 16).
- SCHOWEK: program kopiuje wszystkie wiersze (testy kop71.js, clip71.js – ZESTAW 15). Arkusz TAB ma ukryte wiersze → „📋 Kopiuj do TAB”. Dymków „Skopiowano” NIE MA (zasada 10.44) – nie pytać o nie użytkownika.
- KOPIUJ DO TAB (10.71): arkusz TAB.XII.2026, karta gd – między pojazdami Gdyni UKRYTE wiersze innych pojazdów (EN57 1112…, EN90, 31Webb); Google wkleja też do ukrytych. agZ.js SY_TAB_GD = pełna lista bloku (126 wierszy), syTabListFor zastępuje listę z samych widocznych; dopasowanie serii w 3 przejściach (najpierw dokładne); bez pustych na końcu. Test testy/tab71.js (ZESTAW 17).

- TESTY WYDRUKÓW (decyzja użytkownika 24.12.2026): w ZESTAW.sh wydruki Sytuacji po 300 powtórzeń (nie 1000), żeby zestaw szedł szybciej. Reszta zasady bez zmian: cały zestaw przed wydaniem, jeden XX = nie wydawać.

- OZNACZENIA SA → PRACA (10.72): oznAliasSync() w sheet.js, wołane w save(). Numer z Oznaczeń = stały alias pojazdu w Pracy; nowy pojazd trafia do taboru; pierwsze uruchomienie tylko zapamiętuje stan (S.oznSig/S.oznAl). Nie usuwać.
- KRATKA KM (10.72): w Sytuacji kratka „km” zawsze fioletowa (sykmbg) – też „245 km” i inny tekst.
- PWJ + HANDLOWY (10.72): syPrTail() w sheet.js – wpis samego pociągu handlowego nie zasłania planu „PWJ - handlowy” z Pracy. Nie usuwać.
- PRZYCISK Z GOOGLE (10.72): ogólny przechwytywacz [data-act^="xt-"] w sheet.js musi przekazywać xt-ewg do ewgSetup(). Test testy/ewg72.js. Nie usuwać.

- NOCKA – PODZIAŁ SŁUŻBY (10.73): agsSplit() w agS.js najpierw liczy jak dawniej (tylko wiersze pojedyncze), potem razem z wierszami łączonymi („52 / 53”), na końcu reguła „wieczór po północy i >12 h od poranka”. Wpis wieczorem nie zmienia poranka. Test testy/nocka73.js. Nie usuwać.
- SEZON (10.73): testy/sez73.js – zmyślony sezon 36 służb (dniówki, nocki, nocki jak 52, łączone). Musi przechodzić przed każdym wydaniem. Nie usuwać.
- ZESTAW 10.73+: uruchamiać z PSW=<sw.js poprzedniej wersji> (np. b71/sw.js) i SEZ="$S/sezon26/obiegi.json $S/sezon25/obiegi.json" (plany sezonu – tylko lokalnie, nigdy w repo).
- PK+PH BLOKADA (10.74): pkLocked(id,date) w sheet.js – kratki dni pojazdu poza Gdynią (CH, BYD, każda inna) zablokowane (readonly + lock dla formatu);
  Gdynia, NAPR, X, UTK = wolne. Odblokowanie: Lokalizacja → „Lokalizacja od dnia do dnia…” → Gdynia. Test testy/pklock74.js (ZESTAW 25: Gdynia = poprzednia wersja, 0 różnic). Nie usuwać.
- PALETA (10.74): fmtPalette/fmtColorDlg w fmt.js – 1:1 jak Excel (FMT_XL_TINTS = dokładne odcienie motywu Office). Test testy/pal74.js (ZESTAW 26). Nie usuwać.
- MOST GOOGLE (10.74): agEG.js ewgIsBridge/ewgPullBridge – link script.google.com/…/exec (Apps Script EWG_CODE), JSONP, skrót MD5; wczytanie przez ewImport 1:1.
  Test testy/ewgmost74.js (udawany most, ZESTAW 27). Nie usuwać.
- ROZMIAR FRAGMENTU (10.74): agM.js fmtApply – fsN/fcM nie mogą przełączać formatu fragmentu na całą kratkę. Test testy/rt74.js (ZESTAW 28). Nie usuwać.
- PASKI ✕ (10.74): grid.js dupWarn (localStorage dupHide:<id> = liczba), safety.js bkNote i updbar. Test testy/x74.js (ZESTAW 29). Nie usuwać.
- WIERSZ ŁĄCZONY (10.74): agE.js ageRowPairs – „ / X” należy do drugiej służby (pozycja po ukośniku). Test testy/sezprz74.js (ZESTAW 30, plany SEZ). Nie usuwać.

- DECYZJA DYSPOZYTORA 26.12.2026: pytanie o przejście służby na następny dzień i o 3. nockę z rzędu (S.settings.ageAsk) ZOSTAJE WYŁĄCZONE. Nie włączać, dopóki dyspozytor sam nie poprosi.

- 10.75 (26.12.2026): agmPaintTd – przy szukaniu fragmentu twarda spacja (\u00a0, kilka spacji w Uwagach od 10.71) = zwykła spacja; bez tego „P2   ZDEMONTOWANO…” traciło rozmiar fragmentu po wyjściu z edycji. Test testy/rt75.js (ZESTAW pkt 31).
- 10.75: agmPaintTd szuka też środka napisu bez spacji na początku/końcu (przebiegi przesunięte). Test testy/rtall75.js – KAŻDA zakładka i kolumna, kolor/rozmiar/pogrubienie kawałka (ZESTAW pkt 32). Nie usuwać.
- 10.75 (26.12.2026): sytuAuto – POŁOŻENIE = start pierwszego kursu na D+1 (gdy jest plan na D+1), nie koniec ostatniego kursu w D. Test testy/pol75.js (ZESTAW pkt 33). Nie usuwać.
- 10.75 (26.12.2026): pasteTSV – blok skopiowany w tej samej Pracy, którego wiersze nie leżą już po kolei (filtr/inny widok/inne okno – localStorage pracaSA.clipRows), wkleja się do SWOICH wierszy (uid). Po kolei leżące = jak Excel. Test testy/wkl75.js (ZESTAW pkt 34). Nie usuwać.
- 10.76 (27.12.2026): agXH.js – Wysokość wiersza / Szerokość kolumny / Ukryj-Odkryj kolumny / menu nagłówka kolumny jak Excel; PK+PH miniony dzień (Gdynia) ZAWSZE zielony (pkPastPaint); Uwagi PK+PH bez UTK; Nowy dzień 31→1 zakłada LICZNIKI przełomu. ZESTAW pkt 35/36/37. Nie usuwać.
- 10.77 (27.12.2026): agXI.js – ukrywanie dni w Pracy (S.settings.ukryte klucz d:<praca>:<data>), podwójna kreska przy ukrytych kolumnach, numery wierszy (Widok → Numery wierszy, domyślnie wył.). ZESTAW pkt 38. Nie usuwać.
- NADRZĘDNY PRIORYTET (dyspozytor 27.12.2026): pracować CIĄGLE (24/7) nad zgodnością z Excelem – stale porównywać program z Excelem (wstążka, menu prawego przycisku, nagłówki, karta arkusza, klawiatura, wszystko co potrafi komórka) i dokładać brakujące. Lista: 31 pkt (2 były, 3 w 10.77, przegląd zrobiony, 25 do zrobienia). Łatki można łączyć (więcej punktów w jednej). Zawsze: nie ruszać tego, co działa; testy kilkaset razy; ZESTAW 0 XX przed wydaniem; Nowości + Samouczek.

- ZASADA (27.12, dyspozytor): łączenie łatek to nadrzędny priorytet i robię to AUTOMATYCZNIE, bez pytania. Jeśli łatka nie przejdzie ZESTAWU, a kolejna jest gotowa – łączę je w jedną większą (np. 10.77+10.78+10.79) i wydaję po pełnym ZESTAWIE na tym pliku. Nie pytać o to dyspozytora.
- MECHANIZM (28.12): kontener usypia się, gdy sesja nic nie robi – długi ZESTAW (setsid) ZAWSZE pilnować strażnikiem run_in_background (pętla sleep ≤ ~1h55m, potem następny strażnik). Bez tego ZESTAW ginie w nocy.

## 28.12 – Łatka 10.80 = 10.77+10.78+10.79+10.80 jako JEDNA łatka (scalanie automatyczne)
- ZESTAW 10.78 dał 2 XX (pkt 39, 41) – to były błędy testów (komórki z własnym tłem, mysz w zamrożonej kolumnie); poprawione testy.
- 10.80: Excel – wpisy wielolinijkowe NIGDY nie mają zmniejszanej czcionki (MECHANIZM 10.80 w agX.js), wiersz rośnie minimalnie; test xl80.js = pkt 50 ZESTAWU.
- 10.80 (dyspozytor 28.12): DRUK i PDF Sytuacji też NIE zmniejszają długich wpisów (sheet.js lay/fit, MECHANIZM 10.80) – zawijanie + wyższy wiersz, kartka skaluje się równo. Excel: kkLayout zawsze beforeprint. Test fs80.js = pkt 51 (druk=PDF=Excel komórka po komórce). UWAGA: ExcelJS przy ODCZYCIE obcina 9,5→9 – testy porównują arkusz przed zapisem.
- 10.80 (dyspozytor 28.12, popołudnie): agXL.js – MECHANIZM „poprawka przechodzi na kolejne dni” (diff przy save() otwartego dnia Sytuacji → D+1, D+2… tylko gdzie komórka = stara wartość; tylko po zdarzeniu isTrusted < 5 s; pr/pol tylko gdy D+1 ma zapisaną kopię) + MECHANIZM „cała komórka = cały tekst” (fmtApply zdejmuje dotkniętą cechę z części rt, też przy ponownym ustawieniu tej samej wartości) + CSS fmtff dla .agmr. Testy fd80.js (pkt 52), rt80.js (pkt 53) na k19, k26, k28 (kopia dyspozytora 28.12 – tylko lokalnie). Okienko wyboru dyspozytora w testach zamyka Esc.

## 10.81 (w toku, 28.12.2026) – Excel do edycji (zdjęcie IMG_8280)
- agX.js kkRounds: ramka kartki = 4 wąskie paski na brzegu (nie jeden obraz na całej tabeli) – środek tabeli klikalny.
- agXN.js: herb (znak wodny) z xlWmAll przeniesiony z kratek do nagłówka strony (&C&G, legacyDrawingHF + VML), dopisywany do .xlsx po writeBuffer (własny zip, DecompressionStream). Do sprawdzenia: LibreOffice → PDF (herb widoczny), brak obrazów nad kratkami danych, ExcelJS load OK, druk = PDF = Excel.
- Jeszcze: rozmiar CZĘŚCI tekstu w edycji (PK 24 / reszta 22, IMG_8278/8279 – pole rozmiaru puste), kółko myszy w PODGLĄDZIE.
- Rdzeń 10.80: undoTrimLater (core.js) – limit 300 kroków przycinany po operacji; agXK axkPass po zmianie ostatniego wpisu.

## MECHANIZM „NOWY TEST BEZBŁĘDNY PRZED ZESTAWEM” (dyspozytor 28.12.2026, Nie usuwać)
- Każdy NOWY lub zmieniony test, ZANIM trafi do ZESTAW.sh: 100 powtórzeń, 2–3 uruchomienia naraz (obciążenie), na k19, k26 i k28 – 0 błędów.
- W teście zawsze: przed klawiszem zamknąć okienka programu (.modal-bg, np. wybór dyspozytora); czekać na stan programu (pętla), nie na stałą pauzę;
  brak elementu / przycisk nieaktywny = wynik w JSON, nigdy awaria Node; zachowanie jak w Excelu (np. 2 z 2 wartości = brak filtra) uwzględnione.
- Dopiero potem cały ZESTAW na pliku wydania. Błąd w teście = moja wina, nie wolno nim blokować łatki drugi raz.

## MECHANIZM „WYDAJ TO, CO BEZBŁĘDNE” (dyspozytor 28.12.2026, Nie usuwać)
- Gdy ZESTAW pokaże XX w NOWEJ funkcji tej łatki: tej funkcji NIE poprawiamy w biegu – wyłączamy ją (jej przełącznik, np. AXL_ON=false) albo usuwamy z łatki,
  przenosimy do KOLEJNEJ łatki, a resztę (bez błędów) wydajemy. Bez czekania dniami.
- Wydanie po wyłączeniu: przebudowa pliku + ponowne punkty z XX i punkty podstawowe (druk/PDF/Excel, wpisy, dane nietknięte) – 0 XX – wydanie.
- XX w tym, co już działało (stare funkcje) = nadal NIE wydajemy, najpierw naprawa.

## 10.81 – zrobione (29.12.2026)
- Excel do edycji: agXN.js (herb w nagłówku strony przez VML, bez obrazków na danych). Test: testy/xn81.js (+xn81img.py), ZESTAW pkt 55.
- Rozmiar części tekstu: agM.js agmRtHtml – em liczone od USTAWIONEGO rozmiaru (px/--gfs), edytor dostaje --gfs komórki. Test: testy/rt81.js, ZESTAW pkt 56.
- Kółko w PODGLĄDZIE: w testach działa (Praca, Sytuacja, Paliwo, Liczniki, PK+PH, Shift, po zmianie na żywo) – test stały testy/pv81.js, ZESTAW pkt 57.
- Samouczek podglądu (agT.js, agU.js) zgodny z 10.80; Nowości N55 + T81x, T81r (agZ.js).
- Też agM.js:275 (arkusz danych „_d” w Excelu) – rozmiar części liczony od ustawionego (px/--gfs). ExcelJS przy WCZYTYWANIU ucina 7.5→7: testy czytają rozmiary z xl/sharedStrings.xml.
- Testy 10.81 nie wywracają Node (unhandledRejection → {"crash":[0,1]}); rt81 używa tekstu „PK - KILOMETRY TST81” (w danych dyspozytora bywa „PK - KILOMETRY” z innym rozmiarem); wstążkę włącza tylko gdy schowana (przycisk przełącza).

- NADRZĘDNY PRIORYTET (dyspozytor 29.12.2026 wieczór): AUDYT EXCEL A–Z – pełne porównanie Excela z programem (każda karta wstążki, grupa, polecenie, okna, menu prawego przycisku, skróty, mysz, formuły, pasek stanu). Wynik: scratchpad/audyt_excel_AZ.md (JEST / CZĘŚCIOWO / BRAK). Wszystko, czego brakuje, dokładać w kolejnych łatkach (paczki ~8–12 punktów), aż będzie 1:1. Każda: testy 100×, ZESTAW 0 XX, Nowości + Samouczek, nie ruszać tego, co działa.
- DYSPOZYTOR 29.12 19:40: robimy WSZYSTKIE 342 pozycje z audytu (BRAK + CZĘŚCIOWO) – do skutku, paczkami w kolejnych łatkach; błędy ze zdjęć dyspozytora uzupełniane na bieżąco.
- NADRZĘDNY PRIORYTET (dyspozytor 29.12, nie powtarza więcej): pracować jak najOSZCZĘDNIEJ – więcej za mniej (limit dzielony z drugim projektem dyspozytora). Krótkie odpowiedzi, mniej sprawdzeń stanu, bez zbędnych agentów; testy tylko te, których wymagają zasady.
- MECHANIZM 10.82 „JEDNA SŁUŻBA = JEDNO NAZWISKO” (dyspozytor 29.12, BEZBŁĘDNY, każda służba, Praca D i C): wpis maszynisty w jednym kursie → wszystkie kursy tej służby (ta sama część nocki). Wyjątek tylko „NN-NAZWISKO”. Test: każda służba w k19/k26/k28/k29, nazwisko fikcyjne, 100×. grid.js crewChanges. Nie usuwać.
- 10.82 (29.12 wieczór): grid.js crewChanges – mx pomija tylko kursy z „NN-NAZWISKO” (testy/sl82.js pkt 58); sheet.js syOff – tylko wyłączenie całego pojazdu (testy/sy82.js pkt 59); sytuAuto – ręczne położenie, które przegrało z Pracą, nie wybiera numeru wyjazdowego (EN57-1392 556222 - 55724). Bieżący kolor w palecie (fmt.js fmtEffColor, testy/pal82.js pkt 60). Paczka Excel → 10.83.
- 10.82: agM.js – długi tekst w kratce z zawijaniem: pole edycji zawija (szerokość kratki), kursor z dwukliku, fx zachowuje formatowanie fragmentów (testy/uw82.js pkt 61).
- 10.82: PALIWO fuelCrew0 – wpis z flagą a82 (nowy wiersz / edycja godz., pojazdu, nazwiska): służba z pojazdu jadącego kurs ≤4 h od godziny; puste po Delete (ssOv sl '') znika przy nowym wpisie. Stare wpisy bez a82 bez zmian (testy/fu82.js pkt 62).
- 10.82: PALIWO fuelTrainAfter – Obieg/pociąg = ostatni handlowy (RO…) pojazdu zakończony przed godziną; fuelTailBlank – puste wiersze (dclr / data ≥ ostatniego tankowania) na końcu wg o (testy/fd82.js pkt 63, fu82 train_after).
- 10.83 (30.12): sheet.js syProp – w UWAGACH dopisany fragment z dnia D dopisuje się też na kolejnych dniach z innym tekstem („P2” → „P2 OKOŁO 15 m² GRAFFITI”, EN57-1280), Delete / już zawiera / zamiana – bez zmian (testy/uwp83.js). ribbon.js xrSymbol – okno Symbol jak Excel (podzbiory, siatka, ostatnio używane, kod U+, Znaki specjalne), wstawia w miejscu kursora, listy bez fokusu (testy/sym83.js).

## ZESTAW pkt 8 (druk Sytuacji 2 kartki) – kiedy (dyspozytor 31.12.2026)
- Pkt 8 (k2pg, ~2–3 h) uruchamiać TYLKO, gdy łatka zmienia Sytuację taborową, Liczniki albo druk / PDF / Excel (czcionki, kolumny, wiersze, wydruk).
- Łatka bez związku z Sytuacją i drukiem → pkt 8 pominięty (zgoda dyspozytora), reszta ZESTAWU jak zawsze.
- Limit czasu pkt 8: 3 h (10800 s, zgoda 31.12.2026).

## DATA TESTÓW – udawana data 30.12.2026 (zgoda dyspozytora 01.01.2027)
- Wiele starych testów ma na sztywno grudzień 2026 (zakładki `y:2026-12-…`, PK+PH grudzień). Od stycznia program pokazuje bieżący miesiąc i te testy dają fałszywe XX (sprawdzone: 10.83 i 10.84 – identyczne XX, z udawaną datą OK).
- Dlatego ZESTAW i PO_WYDANIU puszczamy z udawaną datą (narzędzie `faketime`, zegar płynie od tej chwili):
  `faketime -f '@2026-12-30 12:00:00' bash testy/ZESTAW.sh <poprzednia.html> <nowa.html> <dane.json>`
  (gdy brak: `apt-get install -y faketime`). Starych testów NIE zmieniamy. Nowe testy, które sprawdzają styczeń/dowolny miesiąc, same biorą datę z programu (todayIso) – działają w każdej dacie.
- ZESTAW 10.85 pkt 2 (allcmp): jedyna różnica – Sytuacja, pojazd wpisany w Pracy tylko do PWJ 556117 (Gdynia Gł. 12:23 → Gdynia Cis., w środku obiegu): 10.84 „556117 - …”, 10.85 bez zmiany. Zamierzony skutek „TYLKO PIERWSZA CZYNNOŚĆ” – uznane przez dyspozytora 01.01.2027 („Tak”).

## 01.01.2027 – dozwolona różnica Sytuacji sztywnej 10.85 (zgoda dyspozytora „Ok”)
Punkt 2 (ZESTAW.sh) i punkt 50 (xl80.js) przepuszczają TYLKO wiersz, który w 10.84 zaczynał się od „556117 - ”, a w 10.85 ma resztę tego tekstu (pierwsza czynność dnia). Każda inna różnica = XX.

## PLAN 10.86 (dyspozytor 01.01.2027: „rób w kolejnej łatce te 9 punktów”) – po wydaniu 10.85
1) 122 dokończenie 10.81 (herb w nagłówku Excela, ramka paski, rozmiar części tekstu, kółko w PODGLĄDZIE)
2) 123 Sytuacja: kratka km (fiolet) i każda kratka – własny kolor wypełnienia zawsze działa
3) 124 paleta / Więcej kolorów pokazuje AKTUALNY kolor zaznaczonej kratki (cały program)
4) 125 maszynista przy służbie → WSZYSTKIE kursy służby (blokada „tylko ten kurs” nie blokuje)
5) 126 Sytuacja: Uwagi „wyłącza się …” nie blokują planu z Pracy
6) 118 menu prawego przycisku na nagłówkach wierszy/kolumn 1:1 Excel + audyt braków
7) tezaurus (wyrazy bliskoznaczne, offline)
8) 11 opóźnienia PKP PLK online
9) 51 mapa 3D na silniku gry (na końcu)
Kolejność: najpierw 123–126 (codzienna praca). Każdy punkt: Nowości + Samouczek + test 100× + ZESTAW 0 XX.
10) AUDYT EXCELA A–Z ($S/audyt_excel_AZ.md, stan 10.81): 656 pozycji, JEST 280, CZĘŚCIOWO 132, BRAK 210, NIE DOTYCZY 34 → 342 do zrobienia. Robić sekcjami w kolejnych łatkach (10.86+), najpierw to, czego dyspozytor używa na co dzień.

## PRIORYTET NADRZĘDNY (dyspozytor 01.01.2027): EXCEL_DO_ZROBIENIA.md
Lista 340 pozycji (E001–E340) z audytu Excela A–Z. KAŻDA kolejna łatka robi kolejne pozycje i odhacza je w pliku: `- [ ]` → `- [x] (10.xx)`. Nie usuwać listy ani pozycji. Przy każdym raporcie podać: ile zrobione / ile zostało.

## ZMIANA PLANU 10.86 (dyspozytor 01.01.2027): punkt 8 (11 – opóźnienia PKP PLK) i punkt 9 (51 – mapa 3D na silniku gry) NIE ROBIĆ → OCZEKUJĄCE (tylko na wyraźne polecenie dyspozytora). 10.86 = 122–126, 118, tezaurus + lista EXCEL_DO_ZROBIENIA.md.
OCZEKUJĄCE: 11 opóźnienia PKP PLK, 51 mapa 3D silnik gry, 92 plik mistrzów, 106 Excel Sytuacji przesunięte kolumny (plik), 63 plan sezonowy.
KOREKTA 01.01.2027: punkty 122–126 były już zrobione w 10.81–10.82 (testy ZESTAW pkt 56–61). 10.86 = 118 + tezaurus + lista EXCEL_DO_ZROBIENIA.md.

## PRIORYTET NADRZĘDNY – PRACA RÓWNOLEGŁA (dyspozytor 01.01.2027)
Gdy jedna łatka jest w testach (ZESTAW/PO_WYDANIU), od razu robić następną łatkę w osobnym katalogu (bNN+1) – bez przeglądarki w czasie zestawu (tylko testy w node). Maksymalna oszczędność limitu. Tak zawsze.

## SCHEMAT ZMIAN DYSPOZYTORÓW (dyspozytor 01.01.2027 – nie zmieniać)
- Sytuacja taborowa d/d+1 (np. 1/2) jest zdawana do 7:00 dnia d+1 (2.01). Od 7:00 jest zamrożona – jej się nie rusza (mechanizm 10.86 „SYTUACJA ZAMARZA O 7:00”, agXW.js, S.syFz).
- Dyspozytorzy na zmianie dziennej 7–19 i nocnej 19–7 dnia d+1 (2.01) pracują już na następnej sytuacji d+1/d+2 (2/3) i wszystkim innym na ten dzień. I tak dzień po dniu.
- Sytuacja bierze z Pracy tylko pierwszą czynność pojazdu w d+1 (10.85 „TYLKO PIERWSZA CZYNNOŚĆ”); wpis ręczny zawsze wygrywa.
- 10.86 (01.01.2027): każda edycja w poprzedniej Sytuacji (wpis, Delete, wklejanie, wycinanie, przeciąganie, wypełnianie, KOLOR/format) przechodzi na następne dni, gdzie kratka była kopią (10.44 + syProp-Uwagi + syfProp format, agXW.js). Przed ZESTAWEM 10.86: test w przeglądarce (zamrożenie 7:00, Uwagi poprawka/usunięcie, kolor menu/wklejanie/Ctrl+Z) 100× 0 błędów; uwp83 rozszerzony za zgodą.
