# NADRZĘDNA ZASADA DYSPOZYTORA – PRIORYTET NR 1, czytać PRZED każdą zmianą (23.12.2026)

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
