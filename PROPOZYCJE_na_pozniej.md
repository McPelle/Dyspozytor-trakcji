# Propozycje nowych rzeczy – czekają na hasło od użytkownika (zapisane 16.12.2026, Łatka 10)

## E. PROPOZYCJE (realne, proste, jeden wspólny mechanizm)

**41. PROPOZYCJA – Imię i nazwisko dyspozytora przy pierwszym uruchomieniu.**
- Dziś pole Ustawienia → Dyspozytor jest puste, na pasku jest ogólne „Dyspozytor trakcji”, a powiadomienia w podglądzie mówią „Dyspozytor Trakcji PRS Gdynia dokonał zmiany”. W PALIWIE nazwisko w kolumnie DYSPOZYTOR wpisuje się ręcznie przy każdym tankowaniu.
- Propozycja: jedno pytanie na starcie i wartość domyślna w kolumnie DYSPOZYTOR (wpis ręczny zawsze wygrywa).

**42. PROPOZYCJA – Szukaj (Ctrl+F) z wyborem zakresu.**
- Przełącznik „ta zakładka / cały miesiąc / wszystkie miesiące” i lista trafień z nazwą zakładki, jak „W: Skoroszyt” w Excelu.
- Jeden mechanizm dla Pracy, Sytuacji, PALIWA i PK+PH.

**43. PROPOZYCJA – Duży tryb dla słabszego wzroku.**
- Jeden przełącznik w Ustawieniach: większe przyciski (min. 40 px), komunikaty 8 s, podpowiedzi w dymku także po dotknięciu.
- Nie zmienia czcionek ani układu SYTUACJI TABOROWEJ – dotyczy tylko pasków i okien.

**44. PROPOZYCJA – „Co nowego w tej wersji”.**
- Po aktualizacji (zmiana „✓ wersja”) jedno okienko z 3–5 zmianami prostym językiem i przyciskiem „Pokaż mi”.
- Zamiast dopisywania kolejnych rozdziałów „Nowości” do samouczka (pkt 21).

**45. PROPOZYCJA – Przegląd tygodnia w oknie „✔ Jutro”.**
- Strzałki ◀ ▶ już są. Brakuje widoku „najbliższe 7 dni”: braki taboru i drużyn, przeglądy P1/P2/PH oraz świadectwa kończące się w ciągu 30 dni.
- Dziś SA136-009 ma w PK+PH napis „ŚWIADECTWO WYGASŁO 15.11.2026” tylko w Uwagach (`A/t2.out`). Takiego ostrzeżenia nie ma ani w „Jutro”, ani w Kontroli.

**46. PROPOZYCJA – Ostrzeżenie przed drukiem.**
- Przed „🖨 Drukuj A4” Sytuacji pokazać, ile pól jest jeszcze szarych (niewpisanych podpowiedzi) i ile pojazdów nie ma położenia. Przyciski: „Wpisz szare i drukuj” / „Drukuj tak jak jest”.

**47. PROPOZYCJA – Kosz zakładek.**
- Usunięte zakładki trafiają na 30 dni do „🗑 Kosz” (prawy przycisk na pasku zakładek → Kosz → Przywróć). Także po odświeżeniu strony, gdy Ctrl+Z już nie działa.
- Jeden mechanizm dla Pracy, PALIWA, PK+PH, Sytuacji i Liczników.

**48. PROPOZYCJA – Telefon: widok „Dziś” do podglądu.**
- Na wąskim ekranie domyślnie lista obiegów na dziś (obieg → pojazd → maszynista → położenie) zamiast szerokiej tabeli.
- Dla naczelnika i mistrza z linkiem podglądu, tylko do odczytu.

**49. PROPOZYCJA – Kontrola: reguły, których dziś brak.**
- Rodzaj pociągu niezgodny z serią (ROJ przy SA – pkt 26).
- Pojazd z wygasłym świadectwem wpisany do Pracy.
- Pojazd w Chojnicach lub wyłączony (X) wpisany do Pracy na dany dzień.
- Ten sam maszynista w dwóch służbach jednocześnie.
- Każda reguła z przyciskiem „Pokaż”.

**50. PROPOZYCJA – Samouczek: krótka ścieżka „pierwszy dzień”.**
- 6–8 rozdziałów do przejścia po kolei (otwórz program → wybierz miesiąc → wpisz pojazd → Kontrola → Sytuacja → drukuj → kopia na pendrive). Każdy z „Pokaż mi”.
- Pozostałe ~200 rozdziałów schować pod „Więcej tematów”.

---

### Pliki dowodowe (wszystkie w `/tmp/claude-0/-home-user/b1e11463-6058-54be-b163-a09a8adbf319/scratchpad/auditC/`)
- **Zrzuty:**
  - start: `start_1366.png`, `start_1920.png`, `start_phone.png`
  - zakładki i widoki: `v_tab_*.png`, `v_view_*.png`
  - okna: `d_*.png`
  - menu „⋯ Więcej”: `m_*.png`
  - telefon: `p_*.png`
  - tryb pełny: `full_1366.png`
  - skróty: `k_f1.png`, `k_ctrlg.png`

# Drobne poprawki z audytu – na później (Łatka 11)
1. Kontrola: jedna liczba błędów wszędzie; „brak pojazdu” zwinięte do jednej linii na obieg (audyt C9).
2. Menu prawego przycisku w Pracy: krótsze w trybie prostym, bez powtórzonych skrótów, podpisy przy ikonach (C17).
3. Telefon: przycisk „☰ Menu”, krótszy zegar (C18 – częściowo: menu się zawija).
4. Telefon: niższe wiersze Sytuacji (C19 – ostrożnie, wygląd Sytuacji na komputerze bez zmian).
5. Tabor: kafelki z klawiatury (Tab, Enter), wyraźna obwódka zaznaczenia; fokus w oknie wyboru miesiąca (C20).
6. Samouczek: rozdział o domyślnych czcionkach Sytuacji jako jedna tabela (C22).
7. Samouczek: poprawić przykłady PWM/ROJ (rozdz. 70, 185) + reguła Kontroli rodzaj pociągu vs typ pojazdu (C26).
8. Samouczek: więcej „👉 Pokaż mi” i naprawa dla „Zapisywanie” i „Mapa 3D” (C27).
9. Ucięte napisy przy 1366×768 (tytuł, PALIWO „Usuń tankowanie”) (C31).
10. Większe pola: rok/miesiąc, wstążka „Szybki dostęp”, przycisk ⌨ bez podpisu (C32 – częściowo: przyciski powiększenia).
11. Okna pytań: przyciski nazwane czynnością (C33).
12. Ta sama stacja dwiema nazwami (Gdynia Cis./Cisowa) – NIE ruszać danych grudnia (C34).
13. Kopie zapasowe: jedna nazwa wszędzie, opis zmiany w kopii (C36).
14. Okienko „Szukaj” pod paskiem, nie zasłania „Aa Formatowanie”; szukanie w całym miesiącu (C38).
15. Mapa 3D: pole czasu = bieżąca godzina przy „● teraz” (C39).
16. Alt+= w Pracy = Autosumowanie (jak Excel), czcionka tylko Alt++ / Alt+− (C40).
17. Import z Excela: zachowanie formatowania z pliku (B19).
18. Formuły przy wstawianiu wierszy – przesunięcie albo ostrzeżenie (B24).
19. Import PALIWA z pliku (B23).
20. Liczniki: sprawdzanie, czy licznik nie jest za duży / za mały (B13 – w PK+PH już jest).
