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
