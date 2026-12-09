# Praca na żywo (Firebase) – instrukcja

„Praca na żywo” pozwala kilku komputerom pracować na tej samej pracy. Zmiana trafia na serwer po ok. 1 sekundzie i od razu widzą ją wszyscy, którzy mają link. Nikt nie zakłada kont ani się nie loguje, wystarczy link.

Serwerem jest darmowa baza **Firebase Realtime Database** (Google). Adres bazy PRS Gdynia i klucz są już wpisane w programie, więc zwykle niczego nie trzeba zmieniać.

---

## Część 1. Jednorazowe ustawienie bazy (robi tylko właściciel bazy)

Wystarczy zrobić to raz. Jeśli zostało już zrobione, przejdź do części 2.

1. Wejdź na **https://console.firebase.google.com** i zaloguj się kontem Google, na którym założona jest baza.
2. Otwórz projekt **dyspozytor-trakcji**.
3. **Włącz logowanie anonimowe** (program loguje się w tle sam, bez kont):
   - w menu po lewej, w sekcji **Project shortcuts**, kliknij **Authentication** (w starszym wyglądzie: Build → Authentication);
   - jeśli widzisz przycisk **Get started / Rozpocznij**, kliknij go;
   - przejdź do zakładki **Sign-in method / Metoda logowania**;
   - jeśli na liście nie ma **Anonymous**: kliknij niebieski przycisk **Add new provider**, wybierz **Anonymous**, włącz przełącznik **Enable** i kliknij **Save**;
   - gotowe, gdy przy **Anonymous** jest napis **Enabled**. Żółtej sugestii „Sign in with Google” nie trzeba włączać.
4. **Wklej reguły bazy** (zabezpieczenie: zmieniać może tylko ktoś z linkiem EDYCJI):
   - otwórz w nowej karcie https://github.com/McPelle/Dyspozytor-trakcji/blob/main/firebase-rules.json i kliknij ikonę **dwóch kwadracików** obok przycisku **Raw** (podpis „Copy raw file”) – reguły zostaną skopiowane;
   - w Firebase, w menu po lewej (sekcja **Project shortcuts**), kliknij **Realtime Database**, a u góry zakładkę **Rules** (NIE „Data” – tam są dane, niczego tam nie ruszaj);
   - kliknij w tekst w okienku, naciśnij **Ctrl+A**, **Delete**, potem **Ctrl+V**;
   - kliknij **Publish** nad okienkiem;
   - sprawdzenie: odśwież stronę (F5) – w okienku ma zostać długi tekst z `secrets`, `owners`, `editors`.
5. W programie naciśnij **Ctrl+F5**. Jeśli zapyta o przeniesienie pracy do nowego pokoju – kliknij **OK** i roześlij innym NOWE linki (napis **● NA ŻYWO** → **Kopiuj**).
6. Gotowe – na górze ma być zielone **● NA ŻYWO**.

> Adres bazy i „klucz Web API” (zaczyna się od `AIza…`) nie są hasłami: w aplikacjach internetowych muszą być jawne. Bezpieczeństwo zapewniają reguły z punktu 4 i tajny „sekret edycji” w linku EDYCJI.
> Nigdy nie podawaj nikomu hasła do swojego konta Google.

---

## Część 2. Codzienne używanie

### Włączenie (dyspozytor, który prowadzi pracę)
1. Otwórz program: https://mcpelle.github.io/Dyspozytor-trakcji/
2. Na górnym pasku kliknij **○ na żywo: wył.** (albo naciśnij F1 i wybierz „Praca na żywo”).
3. Kliknij **Włącz pracę na żywo**.
4. Jeśli na serwerze jest już praca, program zapyta:
   - **WCZYTAJ** (zalecane): pracujesz na wersji z serwera, a Twój obecny stan trafia do kopii zapasowej;
   - **ZASTĄP**: Twoja praca zastępuje wersję na serwerze u wszystkich. Kopia wersji z serwera zostaje zapisana.
5. Pojawi się okno z dwoma linkami:
   - **Link EDYCJI** dostają dyspozytorzy trakcji, którzy mają zmieniać pracę;
   - **Link PODGLĄDU** dostają osoby, które mają tylko oglądać (np. dyspozytor drużyn konduktorskich).
   Przycisk **Kopiuj** kopiuje link. Wyślij go np. komunikatorem firmowym lub mailem służbowym.

### Dołączenie (inny komputer)
- Otwórz otrzymany link. Przy linku EDYCJI kliknij **Dołącz**. Link PODGLĄDU działa od razu i jest tylko do odczytu.
- Każdy komputer musi raz otworzyć link. Później program sam pamięta połączenie.

### Co znaczą napisy na górnym pasku

| Napis | Znaczenie |
|---|---|
| ● NA ŻYWO · zsynchronizowano / wysłano | Wszystko działa |
| ● NA ŻYWO · wysyłam… | Zmiana jest właśnie wysyłana |
| ● NA ŻYWO · brak połączenia – ponowię | Brak internetu. Pracuj dalej, program sam wyśle zmiany po powrocie sieci |
| ● PODGLĄD NA ŻYWO · połączono | Podgląd działa (tylko do odczytu) |
| ○ na żywo: wył. | Praca na żywo jest wyłączona na tym komputerze |

### Bezpieczeństwo
- **Kto ma link, widzi całą pracę.** Wysyłaj linki tylko osobom z firmy.
- Jeśli link EDYCJI trafił do niewłaściwej osoby, kliknij w oknie „Praca na żywo” **Unieważnij stare linki edycji** (widzi to tylko komputer, który założył pracę). Potem roześlij nowy link edycji.
- Dane są też zapisywane na każdym komputerze. Mimo to raz na jakiś czas zrób **kopię do pliku** (program przypomina).

### Wyłączenie
Kliknij napis **● NA ŻYWO**, a potem **Wyłącz**. Dane zostają w programie, ale inni przestają widzieć Twoje nowe zmiany.

---

## Gdy coś nie działa

| Komunikat | Co zrobić |
|---|---|
| „serwer nie pozwala na zapis – ten komputer nie ma sekretu edycji” | Otwórz aktualny **link EDYCJI** od dyspozytora, który prowadzi pracę |
| „…sprawdź, czy w Firebase włączone jest logowanie anonimowe” | Właściciel bazy: część 1, punkt 3 |
| „Serwer odmówił odczytu – sprawdź reguły bazy” | Właściciel bazy: część 1, punkt 4 (wklej reguły jeszcze raz i kliknij Publish) |
| „Ta praca na żywo została założona przed nowymi zabezpieczeniami…” | Zgódź się na przeniesienie do nowego pokoju i roześlij nowe linki |
| „Pamięć przeglądarki jest pełna” | Zrób kopię do pliku. Dane są bezpieczne na serwerze |
| Ciągle „brak połączenia” | Sprawdź internet. Sieć firmowa może blokować adres `firebasedatabase.app`, wtedy poproś dział IT o odblokowanie |

Darmowy plan Firebase (Spark) w zupełności wystarcza do tej pracy.
