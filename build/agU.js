/* agU: SAMOUCZEK OD A DO Z
   1) Wyszukiwarka rozumie zwykłe pytanie („jak wydrukować sytuację”, „nie wiem jak dodać pojazd”):
      pomija słowa typu „jak, gdzie, chcę, nie wiem”, rozumie odmianę (drukować / wydruk / drukuj), literówki,
      pisanie bez polskich liter i słowa bliskoznaczne (lokomotywa / jednostka / skład → pojazd).
      Od razu otwiera NAJLEPSZĄ odpowiedź krok po kroku (z „👉 Pokaż mi w programie”), niżej inne pasujące rozdziały.
   2) Rozdziały uzupełnione o wszystko, co jest w programie – prostym językiem, krok po kroku, wg ekranów.
   Jeden mechanizm: dopisuje rozdziały do TUT (te same grupy), nic nie usuwa. */
(function () {
  if (typeof TUT === 'undefined') return;
  const NOW = 'Nowości';
  const add = (g, e) => {
    if (TUT.some(t => t.t === e.t)) return;
    let at = -1; TUT.forEach((t, i) => { if (t.g === g) at = i; });
    if (at < 0) { at = TUT.findIndex(t => t.g === NOW); at = at < 0 ? TUT.length : at; TUT.splice(at, 0, { g, ...e }); }
    else TUT.splice(at + 1, 0, { g, ...e });
  };
  const fix = (title, patch) => { const c = TUT.find(t => t.t === title); if (c) Object.assign(c, patch); };
  const G0 = 'Na początek', GP = 'Praca – codzienne wpisy', GS = 'Szukanie i sprawdzanie', GY = 'Sytuacja taborowa i liczniki', GA = 'Arkusze',
    GF = 'Paliwo i przeglądy', GW = 'Wygląd i wygoda', GE = 'Excel, kopie, udostępnianie', GO = 'Pozostałe ekrany', GN = 'Gdy coś pójdzie nie tak',
    GK = 'Klawiatura i mysz', GZ = 'Słowniczek od A do Z';

  /* ---------- aktualizacja rozdziałów, które opisywały stary wygląd ---------- */
  fix('Zapisać pracę do Excela', { show: { view: 'grid', tab: 'p', sel: '#gridTools button[onclick^="x2TbExport"], #gridTools button[onclick^="exportExcel"]' } });
  fix('Nowy rozkład jazdy z pliku Excel – jak wczytać i jak cofnąć', { show: { view: 'rozklad', sel: '.gdrop' } });
  fix('Mapa – nazwy stacji i przystanków', { show: { view: 'mapa', sel: '#mapa, #view-mapa, canvas, body' } });
  fix('Wybór miesiąca', {
    t: 'Wybór roku i miesiąca', kw: 'miesiąc rok styczeń luty marzec kwiecień maj czerwiec lipiec sierpień wrzesień październik listopad grudzień zmiana miesiąca kalendarz przejść',
    s: ['Na górnym czerwonym pasku są dwa przyciski: <b>rok</b> (np. <b>2026 ▾</b>) i <b>miesiąc</b> (np. <b>GRUDZIEŃ ▾</b>).',
      'Kliknij którykolwiek – rozwinie się lista lat.',
      'Kliknij rok (np. <b>2027</b>) – pod nim pokaże się jego 12 miesięcy.',
      'Kliknij miesiąc z napisem <b>✓ otwórz</b> – na dole pojawią się zakładki tego miesiąca.',
      'Miesiąc z napisem <b>＋ utwórz</b> jeszcze nie istnieje – program zapyta i założy go. Wcześniejsze miesiące zostają bez zmian.'],
    tip: 'Rok 2026 ma tylko Grudzień – od niego zaczyna się program. Esc zamyka listę.',
    show: { view: 'grid', sel: '#monSel' } });

  /* ---------- NA POCZĄTEK ---------- */
  add(G0, { t: 'Jak szukać pomocy w samouczku – wpisz pytanie własnymi słowami', ic: '🙋', kw: 'pomoc samouczek szukaj pytanie nie wiem jak zrobić instrukcja',
    s: ['Kliknij u góry <b>📖 Samouczek</b>.',
      'W polu wyszukiwania na górze samouczka (z lupką 🔎) wpisz zwykłymi słowami, czego potrzebujesz, np. <b>jak wydrukować sytuację</b>, <b>dodać nowy pojazd</b>, <b>cofnąć pomyłkę</b>.',
      'Program sam otworzy <b>najlepszą odpowiedź</b> – kroki po kolei. Niżej na liście są inne pasujące rozdziały.',
      'Kliknij <b>👉 Pokaż mi w programie</b> – program pokaże miejsce na ekranie (czerwona ramka).',
      'Możesz pisać bez polskich liter i z literówkami – program i tak zrozumie.'],
    tip: 'Przyciski <b>◀ Poprzedni</b> i <b>Następny ▶</b> prowadzą po kolei przez cały samouczek.', show: { view: 'grid', sel: 'body', text: 'Samouczek' } });
  add(G0, { t: 'Górny czerwony pasek – co oznaczają napisy', ic: '🟥', kw: 'pasek górny napisy zegar wersja dzwonek zielony na żywo podgląd logo',
    s: ['Po lewej: nazwa programu, a obok przyciski <b>roku</b> i <b>miesiąca</b>.',
      '<b>Zielony napis</b> („● NA ŻYWO” albo „● PODGLĄD”) – praca na żywo działa, zmiany idą do innych.',
      '<b>🔔 Dzwonek</b> (w podglądzie) – lista zmian od dyspozytora.',
      '<b>✓ wersja …</b> – data i godzina wersji programu.',
      'Po prawej <b>zegar</b> – czas polski.',
      '<b>Telefon i tablet</b> pokazują to samo co laptop (1:1), pomniejszone – przybliżasz dwoma palcami (od 10.46).'],
    show: { view: 'grid', sel: '.top' } });
  add(G0, { t: 'Nowa wersja programu – „✓ wersja” i Ctrl+F5', ic: '🔄', kw: 'nowa wersja aktualizacja odświeżyć ctrl+f5 f5 łatka update',
    s: ['Po wydaniu nowej wersji program pobiera ją sam, zwykle w ciągu ~10 minut.',
      'Żeby mieć ją od razu: naciśnij <b>Ctrl+F5</b> (albo zamknij i otwórz program).',
      'Sprawdź napis <b>✓ wersja …</b> na górze – data i godzina muszą być nowe.',
      'Twoje dane zostają – aktualizacja niczego nie kasuje.'] });
  add(G0, { t: 'Pomoc ❓ i szukanie poleceń (Ctrl+K)', ic: '❓', kw: 'pomoc help f1 skróty polecenia paleta ctrl+k szukaj poleceń',
    s: ['<b>❓ Pomoc</b> (u góry po prawej) – najczęstsze pytania „jak to zrobić?”.',
      '<b>F1</b> – lista wszystkich skrótów klawiszowych i obsługi myszy.',
      '<b>Ctrl+K</b> – okienko „szukaj poleceń”: wpisz np. <b>drukuj</b> albo <b>paliwo</b> i naciśnij Enter – polecenie wykona się od razu.'],
    show: { view: 'grid', sel: 'body', text: 'Pomoc' } });
  add(G0, { t: 'Tryb prosty i tryb pełny – mniej albo więcej przycisków', ic: '🎚', kw: 'tryb prosty pełny przyciski więcej menu ukryte',
    s: ['W <b>trybie prostym</b> (domyślnie) na ekranie są tylko najważniejsze przyciski.',
      'Pozostałe polecenia są w menu <b>⋯ Więcej</b>.',
      'Chcesz wszystkie przyciski na wierzchu? <b>⋯ Więcej → Tryb pełny</b>. Powrót tak samo: <b>Tryb prosty</b>.'],
    show: { view: 'grid', sel: 'body', text: 'Więcej' } });

  add(G0, { t: 'Dzień pracy dyspozytora – krok po kroku', ic: '☀', kw: 'dzień pracy plan kolejność od czego zacząć codziennie rano zmiana dyżur krok po kroku',
    s: ['Otwórz program (ikonka na pulpicie albo link). Sprawdź u góry <b>rok i miesiąc</b>.',
      'Zakładka <b>Praca (D)</b> albo <b>(C)</b> – wpisz pojazdy na dziś i jutro. Szare podpowiedzi przyjmiesz Enterem.',
      'Wpisz <b>maszynistów</b> przy służbach – program zapyta przy nockach.',
      'Kliknij <b>Kontrola</b> (F8) – popraw czerwone i pomarańczowe pola.',
      'Kliknij <b>✔ Jutro</b> (F9) – czy tabor i drużyny są gotowe na jutro.',
      'Zakładka <b>SYTUACJA TABOROWA</b> → <b>＋ Nowy dzień</b> → <b>⤵ Wpisz szare podpowiedzi</b> → <b>🖨 Drukuj A4</b>.',
      'PALIWO i PK+PH uzupełniaj na bieżąco. Zapisywać nie trzeba – program robi to sam.'] });
  add(G0, { t: 'Okna z pytaniem – TAK / NIE, OK / Anuluj', ic: '💬', kw: 'okno pytanie tak nie ok anuluj potwierdź komunikat dialog enter esc',
    s: ['Czasem program zadaje pytanie w okienku na środku ekranu.',
      'Przeczytaj pytanie i kliknij odpowiedź: <b>TAK</b> / <b>NIE</b> albo <b>OK</b> / <b>Anuluj</b>.',
      '<b>Enter</b> wybiera wyróżniony (kolorowy) przycisk. <b>Esc</b> = rezygnacja – nic się nie zmieni.',
      'Pomyłka? Każdą odpowiedź cofniesz <b>Ctrl+Z</b>.'] });
  add(G0, { t: 'Dolny pasek – „Zapisano”, suma i powiększenie', ic: '▁', kw: 'pasek dolny stan zapisano suma powiększenie suwak procent zoom',
    s: ['Na samym dole widać, co jest zaznaczone (pociąg, relacja, godziny).',
      'Napis <b>„Zapisano …”</b> – dane są zapisane. Kliknij go – lista kopii zapasowych.',
      'Po zaznaczeniu kilku komórek – <b>suma</b> liczb i km.',
      'Po prawej <b>suwak</b> i <b>−</b> / <b>+</b> – powiększenie tabeli (np. 100%).'],
    show: { view: 'grid', sel: '#saveInd' } });

  /* ---------- KLAWIATURA I MYSZ ---------- */
  add(GK, { t: 'Mysz – podstawy (klik, dwuklik, prawy przycisk, przeciąganie)', ic: '🖱', kw: 'mysz klik kliknięcie dwuklik prawy przycisk przeciągnij kółko zaznacz',
    s: ['<b>Klik</b> – wybierasz komórkę.',
      '<b>Dwuklik</b> – wchodzisz do komórki i poprawiasz tekst.',
      '<b>Przeciągnij</b> z wciśniętym przyciskiem – zaznaczasz kilka komórek.',
      '<b>Prawy przycisk</b> – menu: kopiuj, wklej, wstaw, usuń, kolory, notatka…',
      '<b>Kółko myszy</b> – przewijanie. <b>Ctrl + kółko</b> – powiększenie tabeli.'] });
  add(GK, { t: 'Klawiatura – podstawy (Enter, Esc, strzałki, Delete)', ic: '⌨', kw: 'klawiatura enter esc escape strzałki delete backspace tab f2 klawisze',
    s: ['<b>Strzałki</b> – przejście o jedną komórkę.',
      'Zacznij pisać – wpis trafia do zaznaczonej komórki. <b>Enter</b> zatwierdza i schodzi w dół.',
      '<b>F2</b> – poprawianie wpisu bez kasowania. <b>Esc</b> – rezygnacja z wpisu albo zamknięcie okna.',
      '<b>Delete</b> – czyści zaznaczone komórki. <b>Tab</b> – następna kolumna.',
      '<b>Ctrl+Z</b> – cofnij, <b>Ctrl+Y</b> – ponów.'] });
  add(GK, { t: 'Najważniejsze skróty – ściągawka', ic: '📋', kw: 'skróty klawiszowe ściągawka ctrl lista klawisze',
    s: ['<b>Ctrl+Z / Ctrl+Y</b> – cofnij / ponów. <b>Ctrl+C / Ctrl+X / Ctrl+V</b> – kopiuj / wytnij / wklej.',
      '<b>Ctrl+F</b> – szukaj. <b>Ctrl+G</b> – przejdź do pociągu. <b>Ctrl+H</b> – znajdź i zamień.',
      '<b>Ctrl+S</b> – zapisz do Excela. <b>Ctrl+P</b> – drukuj.',
      '<b>Ctrl+Enter</b> – wypełnij cały obieg. <b>Ctrl+D / Ctrl+R</b> – wypełnij w dół / w prawo. <b>Ctrl+Shift+D</b> – obsada z dnia poprzedniego.',
      '<b>F8</b> – Kontrola. <b>F9</b> – Gotowość na jutro. <b>F1</b> – wszystkie skróty.',
      '<b>Alt+PgUp / Alt+PgDn</b> – poprzednia / następna zakładka.'] });
  add(GK, { t: 'Zaznaczyć kilka komórek, cały dzień albo cały wiersz', ic: '▦', kw: 'zaznacz zaznaczenie kilka komórek shift ctrl dzień wiersz kolumna wszystko suma',
    s: ['<b>Shift + strzałki</b> albo przeciągnięcie myszą – zaznacza obszar.',
      '<b>Ctrl + klik</b> – dodaje kolejne, osobne komórki.',
      'Klik w <b>nagłówek dnia</b> (np. 16) – zaznacza cały dzień. <b>Shift+Spacja</b> – cały wiersz, <b>Ctrl+Spacja</b> – cała kolumna.',
      '<b>Ctrl+A</b> – wszystko.',
      'Na dole ekranu widać <b>sumę</b> zaznaczonych liczb i km – jak w Excelu.'] });

  /* ---------- PRACA ---------- */
  add(GP, { t: 'Tabela Praca – co jest w kolumnach', ic: '🗂', kw: 'kolumny tabela praca obieg służba maszynista rodzaj numer pociągu kursuje km seria relacja odjazd przyjazd uwagi dni',
    s: ['<b>OBIEG</b> – numer obiegu (pionowo po lewej). <b>NR SŁUŻBY</b> i <b>MASZYNISTA 1</b> – kto jedzie.',
      '<b>RODZAJ POC.</b> (ROJ, PWJ, MAN…) i <b>NR POC.</b> – numer pociągu. <b>KURSUJE</b> – D, C…',
      '<b>KM</b> – długość kursu. <b>SERIA TABORU</b> – jakim taborem.',
      '<b>RELACJA OD / ODJ.</b> i <b>RELACJA DO / PRZYJ.</b> – skąd, o której, dokąd, o której.',
      '<b>UWAGI PRZEJŚCIA</b>, a dalej <b>kolumny dni</b> (14, 15, 16…) – tu wpisujesz pojazdy.',
      'Żółty wiersz <b>„stan na koniec dnia”</b> pod obiegiem – km pojazdu od przeglądu (Σ km od P1).'],
    show: { view: 'grid', tab: 'p', sel: '#gridwrap' } });
  add(GP, { t: 'Skład z kilku pojazdów (np. 1450+1250, 63+66)', ic: '🔗', kw: 'skład kilka pojazdów plus łączenie dwa trzy jednostki ezt sa szynobus hybryda numer',
    s: ['W komórkę dnia wpisz pojazdy połączone znakiem <b>+</b>.',
      'EZT: np. <b>1450+1250</b>. SA (szynobusy): skróty, np. <b>63+66+67</b>, albo pełne numery.',
      'Można łączyć każdy z każdym, np. <b>22+1450</b> – najwyżej 3 jednostki.',
      'Zatwierdź <b>Enter</b>. Sytuacja taborowa sama dostanie pociąg i położenie każdej jednostki.'] });
  add(GP, { t: 'Kolory i ramki w Pracy – co oznaczają', ic: '🎨', kw: 'kolory ramka czerwona pomarańczowa kreskowane szare znaczenie konflikt ostrzeżenie nie kursuje',
    s: ['<b>Czerwona ramka</b> – konflikt, np. ten sam pojazd w dwóch miejscach naraz.',
      '<b>Pomarańczowa ramka</b> – ostrzeżenie, sprawdź wpis.',
      '<b>Kreskowane pole</b> – pociąg tego dnia nie kursuje.',
      '<b>Szary numer</b> – podpowiedź programu (jeszcze niewpisana).',
      'Każda <b>służba</b> i każdy <b>dyspozytor</b> ma swój stały kolor (Ustawienia).',
      'Listę wszystkich błędów pokazuje przycisk <b>Kontrola</b> (F8).'] });
  add(GP, { t: 'Szare podpowiedzi – jak je przyjąć', ic: '💭', kw: 'szare podpowiedź propozycja przyjąć zatwierdzić obsada poprzednia praca',
    s: ['Szary numer w komórce to <b>podpowiedź</b> – np. ten sam pojazd co w poprzedniej Pracy.',
      'Jedna komórka: kliknij ją i naciśnij <b>Enter</b> – podpowiedź się wpisze.',
      'Wszystkie naraz: <b>⋯ Więcej → Zatwierdź propozycje</b>.',
      'Podpowiedź nie pasuje? Po prostu wpisz inny pojazd.'] });
  add(GP, { t: 'Dopiski w komórce: PALIWO, PK+PM, ADBLUE, NAPRAWA, NB, ŁĄCZ.', ic: '🏷', kw: 'dopisek adnotacja paliwo pk+pm adblue naprawa nb łączenie składów oznaczenie komórka',
    s: ['Kliknij komórkę z pojazdem w danym dniu.',
      'Dopisek wstawisz przyciskiem na pasku (⛽ PALIWO, NAPRAWA) albo skrótem: <b>Alt+P</b> paliwo, <b>Alt+K</b> PK+PM, <b>Alt+A</b> AdBlue, <b>Alt+N</b> naprawa, <b>Alt+B</b> NB, <b>Alt+L</b> łączenie.',
      'Ten sam przycisk / skrót drugi raz – zdejmuje dopisek.',
      'PK+PM jest też w menu <b>⋯ Więcej → Wpisz PK+PM w komórce</b>.'] });
  add(GP, { t: 'Nocki – zasady, których pilnuje program', ic: '🌙', kw: 'nocka noc nocna druga trzecia z rzędu maszynista służba 205 odpoczynek przejście służb',
    s: ['Maszynista wpisany przy służbie pojawia się we <b>wszystkich wierszach tej służby</b>.',
      'Służba nocna (np. <b>205</b>) ma część <b>u góry</b> (koniec nocki rano) i <b>na dole</b> (początek kolejnej nocki wieczorem). Wpis nie przechodzi sam z góry na dół.',
      'Program zapyta: <b>„Czy maszynista … robi drugą nockę z rzędu?”</b> – <b>TAK</b> wpisze go też w drugiej części, <b>NIE</b> zostawi tam myślniki („—”).',
      'Przy <b>trzeciej nocce z rzędu</b> program ostrzeże i zapyta.',
      'Program pilnuje też, żeby następnego dnia służba nie zaczynała się wcześniej niż dziś (przejście służb do przodu).',
      'Każdą odpowiedź cofniesz <b>Ctrl+Z</b>.'] });
  add(GP, { t: 'Kopiuj, wytnij, wklej (Ctrl+C, Ctrl+X, Ctrl+V)', ic: '📋', kw: 'kopiuj wklej wytnij schowek ctrl+c ctrl+v ctrl+x przenieś excel',
    s: ['Zaznacz komórki i naciśnij <b>Ctrl+C</b> (kopiuj) albo <b>Ctrl+X</b> (wytnij).',
      'Kliknij miejsce docelowe i naciśnij <b>Ctrl+V</b>.',
      'Działa między zakładkami, miesiącami i z Excelem – razem z kolorami.',
      'To samo jest pod prawym przyciskiem myszy.'] });
  add(GP, { t: 'Wypełnianie: Ctrl+D, Ctrl+R, F4', ic: '⬇', kw: 'wypełnij wypełnianie ctrl+d ctrl+r uchwyt kwadracik róg f4 powtórz seria w dół w prawo',
    s: ['<b>Ctrl+D</b> – kopiuje górną komórkę w dół zaznaczenia. <b>Ctrl+R</b> – lewą w prawo.',
      'Niebieskiego kwadracika w rogu zaznaczenia już nie ma (od 10.44) – wypełniasz klawiszami <b>Ctrl+D</b> (w dół) i <b>Ctrl+R</b> (w prawo) albo z menu prawego przycisku.',
      '<b>F4</b> – powtarza ostatni wpis w zaznaczonych komórkach.',
      '<b>Ctrl+Enter</b> – ten sam pojazd na cały obieg.'] });
  add(GP, { t: 'Edycja rozkładu – poprawić godzinę, relację albo numer pociągu', ic: '✎', kw: 'edycja rozkładu godzina odjazd przyjazd relacja numer pociągu poprawić zmienić kolumny',
    s: ['Kolumny rozkładu (numer pociągu, relacja, godziny, km) są <b>zawsze</b> do poprawienia – jak zwykłe komórki w Excelu. Nie trzeba niczego włączać.',
      'Kliknij komórkę, wpisz nową wartość i naciśnij <b>Enter</b> (albo kliknij dwa razy, żeby poprawić tylko część tekstu).',
      'Pomyłkę cofniesz <b>Ctrl+Z</b>.'],
    show: { view: 'grid', tab: 'p', sel: '#gridwrap' } });
  add(GP, { t: 'Notatka w komórce (Shift+F2)', ic: '🗒', kw: 'notatka komentarz uwaga komórka shift+f2 dopisać informację',
    s: ['Kliknij komórkę i naciśnij <b>Shift+F2</b> (albo prawy przycisk → notatka).',
      'Wpisz tekst i zatwierdź.',
      'Komórka z notatką ma znaczek w rogu – najedź myszą, żeby przeczytać.'] });

  /* ---------- SZUKANIE ---------- */
  add(GS, { t: 'Przejść do pociągu, obiegu albo dnia (Ctrl+G)', ic: '🎯', kw: 'przejdź idź do pociągu obiegu dnia ctrl+g skocz',
    s: ['Naciśnij <b>Ctrl+G</b>.', 'Wpisz numer pociągu, obieg albo dzień.', 'Naciśnij <b>Enter</b> – program przeskoczy we właściwe miejsce.'] });
  add(GS, { t: 'Znajdź i zamień (Ctrl+H)', ic: '🔁', kw: 'znajdź zamień zamiana ctrl+h podmień wszystkie',
    s: ['Naciśnij <b>Ctrl+H</b>.', 'W górnym polu wpisz, co szukasz, w dolnym – na co zamienić.', 'Zamień jedno albo wszystkie. Ctrl+Z cofa całość.'] });

  /* ---------- SYTUACJA / LICZNIKI ---------- */
  add(GY, { t: 'Sytuacja: wpisać szare podpowiedzi (⤵)', ic: '⤵', kw: 'sytuacja szare podpowiedzi wpisz alt+p położenie pociąg automatycznie',
    s: ['Szare napisy w Sytuacji to podpowiedzi programu (z Pracy: pociąg, położenie).',
      'Kliknij <b>⤵ Wpisz szare podpowiedzi</b> – wpiszą się do pustych pól.',
      'Tylko część? Zaznacz pola i naciśnij <b>Alt+P</b>.',
      'Twoje ręczne wpisy zostają – podpowiedzi ich nie nadpisują.'],
    show: { view: 'grid', tab: 'y', sel: '#sheethost', text: 'Wpisz szare' } });
  add(GY, { t: 'Sytuacja: wczytać z pliku Excel (📥)', ic: '📥', kw: 'wczytaj excel plik sytuacja import xlsx',
    s: ['Otwórz zakładkę SYTUACJA danego dnia.', 'Kliknij <b>📥 Wczytaj z Excela</b> i wybierz plik „Sytuacja taborowa”.',
      'Program wczyta tylko nasze jednostki i pokaże listę pominiętych.', 'Ctrl+Z cofa wczytanie.'],
    show: { view: 'grid', tab: 'y', sel: '#sheethost', text: 'Wczytaj z Excela' } });
  add(GY, { t: 'Liczniki: przepisać km do programu (⇢)', ic: '⇢', kw: 'liczniki km przepisz kilometry licznik pk+ph stan',
    s: ['Otwórz zakładkę LICZNIKI.', 'Wpisz stany liczników.', 'Kliknij <b>⇢ Przepisz km do programu</b> – km trafią do PK+PH.'] });

  /* ---------- ARKUSZE ---------- */
  add(GA, { t: 'Zakładki stałe w każdym miesiącu', ic: '📑', kw: 'zakładki oznaczenia sa parametry taboru ezt przekroczenie godzin taśmy prędkościomierzy stałe',
    s: ['Oprócz Prac, PALIWA, PK+PH i SYTUACJI każdy miesiąc ma zakładki stałe:',
      '<b>OZNACZENIA SA</b> – numery z tablicy pojazdów spalinowych.',
      '<b>PARAMETRY TABORU</b> i <b>ZMIANY PARAMETRÓW EZT</b> – miejsca, masy, długości, prędkości.',
      '<b>PRZEKROCZENIE GODZIN</b> (druk poziomo) i <b>TAŚMY PRĘDKOŚCIOMIERZY</b> (4 albo 6 na kartce).',
      'Wpisujesz w nich tak samo jak w Excelu.'] });
  add(GA, { t: 'Przełączanie, przesuwanie i odkrywanie zakładek', ic: '↔', kw: 'zakładka przełącz następna poprzednia przesuń kolejność ukryj odkryj kolor nazwa',
    s: ['Kliknij zakładkę na dole – otworzy się. <b>Alt+PgUp / Alt+PgDn</b> – poprzednia / następna.',
      'Zakładkę można <b>przeciągnąć myszą</b> w inne miejsce.',
      'Prawy przycisk na zakładce: zmień nazwę, kolor karty, ukryj, <b>Odkryj zakładkę</b>.',
      'Usuniętą zakładkę przywrócisz <b>Ctrl+Z</b>.'] });

  /* ---------- PALIWO / PRZEGLĄDY ---------- */
  add(GF, { t: 'PALIWO: nowe tankowanie i usuwanie wiersza', ic: '⛽', kw: 'paliwo tankowanie nowy wiersz usuń wiersz ctrl+del litry',
    s: ['Otwórz zakładkę <b>PALIWO</b>.', 'Nowe tankowanie wpisz w <b>ostatnim, pustym wierszu</b>.',
      'Usunięcie wiersza: kliknij go i naciśnij <b>Ctrl+Delete</b> (albo prawy przycisk → Usuń).', 'Ctrl+Z cofa.'],
    show: { view: 'grid', tab: 'f', sel: '#sheethost' } });
  add(GF, { t: 'PK+PH: szybkie wpisy (Alt+1, Alt+2, Alt+H, Alt+X)', ic: '🛠', kw: 'pk+ph przegląd p1 p2 ph wpis alt+1 alt+2 alt+h alt+x wyłączony prognoza alt+p',
    s: ['Otwórz zakładkę <b>PK+PH</b> i kliknij dzień przy pojeździe.',
      '<b>Alt+1</b> – P1, <b>Alt+2</b> – P2, <b>Alt+H</b> – PH (próba hamulca).',
      '<b>Alt+X</b> – pojazd wyłączony. <b>Alt+P</b> – przyjmij prognozę przeglądu.',
      'Kolory i znaczenie wpisów są w LEGENDZIE pod tabelą.'],
    show: { view: 'grid', tab: 'k', sel: '#sheethost' } });

  /* ---------- WYGLĄD ---------- */
  add(GW, { t: 'Pasek formatowania (Aa) i Ctrl+1', ic: 'Aa', kw: 'formatowanie pasek kolor czcionka pogrubienie kursywa podkreślenie ctrl+b ctrl+i ctrl+u ctrl+1 ctrl+f1',
    s: ['Kliknij <b>Aa Formatowanie</b> (albo <b>Ctrl+F1</b>) – pokaże się pasek: kolor, tło, czcionka, rozmiar.',
      '<b>Ctrl+B</b> pogrubienie, <b>Ctrl+I</b> kursywa, <b>Ctrl+U</b> podkreślenie.',
      '<b>Ctrl+1</b> – okno „Formatowanie komórek”.',
      'Twoje ręczne formatowanie ma pierwszeństwo – program go nie zmienia.'],
    show: { view: 'grid', sel: 'body', text: 'Formatowanie' } });

  /* ---------- EXCEL / KOPIE / UDOSTĘPNIANIE ---------- */
  add(GE, { t: 'Kopia na pendrive i wczytanie kopii z pliku', ic: '💽', kw: 'kopia plik pendrive zapisz kopię wczytaj kopię backup przenieść inny komputer',
    s: ['Wejdź w <b>Ustawienia → Dane</b>.',
      '<b>💾 Zapisz kopię do pliku</b> – zapisze wszystko do jednego pliku (np. na pendrive).',
      '<b>📂 Wczytaj kopię z pliku</b> – przywróci dane z takiego pliku (np. na innym komputerze).',
      'Program raz na dobę sam przypomni o kopii do pliku.'],
    show: { view: 'ust', sel: 'body', text: 'Zapisz kopię do pliku' } });
  add(GE, { t: 'Drukowanie (Ctrl+P)', ic: '🖨', kw: 'drukuj wydruk drukarka kartka a4 ctrl+p papier',
    s: ['Otwórz zakładkę, którą chcesz wydrukować.',
      'Naciśnij <b>Ctrl+P</b> (w Sytuacji: <b>🖨 Drukuj A4</b>).',
      'Wybierz drukarkę i kliknij <b>Drukuj</b>. Sytuacja mieści się na jednej kartce A4.',
      'Zamiast drukować możesz zapisać PDF: w Sytuacji <b>⬇ Pobierz PDF / Excel</b>.'] });
  add(GE, { t: 'Podgląd na żywo – co widzi osoba z linkiem podglądu', ic: '👀', kw: 'podgląd naczelnik link widzi powiadomienia dzwonek podkreślenie tylko do odczytu',
    s: ['Z linkiem <b>podglądu</b> widać całą pracę na żywo, ale <b>nic nie da się zmienić</b> (napis „PODGLĄD – tylko do odczytu”).',
      'Zmiana od dyspozytora przychodzi w 1–2 sekundy i pojawia się <b>powiadomienie</b> „było → jest”.',
      'Tabela wygląda tak samo jak w edycji (bez ramek i napisów „było”). Kliknij <b>OK</b> w powiadomieniu – powiadomienie znika. Kółko myszy przewija (z Shift – w bok).',
      '<b>🔔 Dzwonek</b> – lista ostatnich zmian.',
      'Linki wysyłaj tylko osobom z firmy.'] });

  /* ---------- POZOSTAŁE EKRANY ---------- */
  add(GO, { t: 'Tabor: dodać nowy pojazd', ic: '🚆', kw: 'nowy pojazd dodaj tabor jednostka lokomotywa szynobus ezt karta',
    s: ['Kliknij u góry <b>Tabor</b>.', 'Kliknij <b>＋ Nowy pojazd</b>.', 'Wpisz numer i serię, zatwierdź.',
      'Pojazd od razu jest wszędzie: w Pracy, Sytuacji, Licznikach i PK+PH.'],
    show: { view: 'tabor', sel: 'body', text: 'Nowy pojazd' } });
  add(GO, { t: 'Rozkład / import – co robią przyciski', ic: '🧰', kw: 'rozkład import generator dodatków sprawdź popraw mapa rozbuduj odśwież cofnij rozbudowę',
    s: ['<b>⚙ Generator dodatków i nowych obiegów</b> – dokłada nowe kursy i obiegi z pliku.',
      '<b>🔍 Sprawdź i popraw bieżącą Pracę</b> – szuka błędów w obecnej Pracy.',
      '<b>🗺 Generator mapy</b>, <b>🌐 Rozbuduj mapę automatycznie</b> – nowe linie i stacje na mapie; <b>🗑 Cofnij rozbudowę</b> – wraca do poprzedniej mapy.',
      '<b>↻ Odśwież mapę 3D</b> – przerysowuje mapę.',
      'Nowy rozkład z pliku – rozdział „Nowy rozkład jazdy (import z pliku)”.'],
    show: { view: 'rozklad', sel: 'body', text: 'Generator dodatków' } });
  add(GO, { t: 'Mapa 3D – sterowanie', ic: '🕹', kw: 'mapa 3d sterowanie kamera obrót powiększ śledź pociąg wasd strzałki dzień',
    s: ['<b>Mysz</b>: przeciągnij – przesuwasz mapę, kółko – przybliżasz.',
      '<b>W A S D</b> – ruch kamery, <b>Q / E</b> – obrót, <b>R</b> – widok od nowa, <b>F</b> – śledź pociąg.',
      '<b>+ / − / 0</b> – powiększ / pomniejsz / reset.',
      '<b>← / →</b> – dzień wstecz / dalej, <b>↑ / ↓</b> – poprzedni / następny kurs, <b>Enter</b> – pokaż kurs w tabeli.'],
    show: { view: 'mapa', sel: 'body' } });
  add(GO, { t: 'Pogoda na mapie', ic: '🌦', kw: 'pogoda temperatura deszcz śnieg wiatr prognoza miejscowość',
    s: ['Na mapie widać aktualną pogodę w miejscowościach.', 'Kliknij nazwę miejscowości – pokaże się prognoza na 6 godzin.', 'Pogoda odświeża się sama.'] });
  add(GO, { t: 'Ustawienia: dyspozytorzy i kolory', ic: '🧑‍💼', kw: 'ustawienia dyspozytor dodaj dyspozytora kolor dyspozytorów nazwisko',
    s: ['Kliknij <b>Ustawienia</b>.', 'W części <b>Dyspozytorzy – kolory</b> każdy dyspozytor ma swój kolor.',
      'Kliknij nazwisko, żeby zmienić kolor. <b>Dodaj dyspozytora</b> – nowa osoba.',
      'W części <b>Ogólne</b>, w polu <b>Dyspozytor</b>, wpisujesz nazwę pokazywaną na górnym pasku.'],
    show: { view: 'ust', sel: 'body', text: 'Dodaj dyspozytora' } });
  add(GO, { t: 'Ustawienia: kolory służb', ic: '🌈', kw: 'kolor służby służba barwa generuj kolory ustawienia',
    s: ['<b>Ustawienia → Służby – kolory</b>.', 'Kliknij numer służby (np. 51), żeby zmienić jej kolor.',
      '<b>🎨 Generuj kolory od nowa</b> – program dobierze wszystkie kolory od nowa.'],
    show: { view: 'ust', sel: 'body', text: 'Generuj kolory' } });
  add(GO, { t: 'Ustawienia: cykle przeglądowe', ic: '🔧', kw: 'cykle przeglądowe p1 p2 ph km dni tabela ustawienia przegląd',
    s: ['<b>Ustawienia → Cykle przeglądowe</b> – tabela: co ile km / dni jest P1, P2, PH dla każdej serii.',
      'Według tych cykli PK+PH liczy terminy przeglądów.',
      'Szczegóły – rozdział „CYKL PRZEGLĄDÓW krok po kroku”.'] });

  /* ---------- GDY COŚ POJDZIE NIE TAK ---------- */
  add(GN, { t: 'Wpisałem coś w złe miejsce', ic: '↶', kw: 'pomyłka złe miejsce błąd cofnij źle wpisałem skasowałem usunąłem przez przypadek',
    s: ['Naciśnij <b>Ctrl+Z</b> (albo <b>↶ Cofnij</b> u góry) – ostatnia zmiana zniknie.',
      'Naciskaj dalej, żeby cofać kolejne zmiany.',
      'Cofnąłeś za dużo? <b>Ctrl+Y</b> (albo <b>↷ Ponów</b>).'] });
  add(GN, { t: 'Nie widzę zakładki albo danych', ic: '🔍', kw: 'zniknęła zakładka nie widzę danych brak miesiąc rok ukryta',
    s: ['Sprawdź u góry <b>rok i miesiąc</b> – zakładki pokazują się tylko dla wybranego miesiąca.',
      'Zakładka mogła zostać ukryta: prawy przycisk na dowolnej zakładce → <b>Odkryj zakładkę</b>.',
      'Usunąłeś ją przed chwilą? <b>Ctrl+Z</b>.',
      'Starszy stan: kliknij na dole „Zapisano …” – lista kopii zapasowych.'] });
  add(GN, { t: 'Program się zawiesił, nie reaguje albo okno się nie zamyka', ic: '🧊', kw: 'zawiesił nie reaguje okno nie zamyka zacięło esc f5 odśwież',
    s: ['Naciśnij <b>Esc</b> – zamyka okna i przerywa wpisywanie.',
      'Dalej nic? Naciśnij <b>F5</b> – program uruchomi się ponownie.',
      'Dane są bezpieczne – program zapisuje każdą zmianę od razu i wraca w to samo miejsce.'] });
  add(GN, { t: 'Nie widzę zmian kolegi (praca na żywo)', ic: '📡', kw: 'nie widzę zmian kolega na żywo internet podgląd nie odświeża połączenie',
    s: ['Spójrz na górny pasek: <b>zielony napis</b> = połączenie działa.',
      'Napis czerwony („brak internetu”)? Sprawdź internet – zmiany przyjdą same po jego powrocie.',
      'Nadal nic? Naciśnij <b>F5</b>.'] });

  /* ---------- DLA POCZĄTKUJĄCYCH: podstawy komputera ---------- */
  add(G0, { t: 'Jak otworzyć program – ikonka albo link', ic: '🚪', kw: 'otworzyć uruchomić włączyć start program link adres ikonka pulpit chrome edge przeglądarka',
    s: ['Najprościej: kliknij dwa razy <b>ikonkę programu na pulpicie</b> (jeśli ją zainstalowałeś – rozdział „Ikonka programu na pulpicie”).',
      'Bez ikonki: otwórz przeglądarkę <b>Chrome</b> albo <b>Edge</b> i w górnym pasku adresu wpisz adres programu, który dostałeś od kolegi, potem <b>Enter</b>.',
      'Program otwiera się zawsze tam, gdzie skończyłeś – ten sam miesiąc, ta sama zakładka.',
      'Na górze widać <b>✓ wersja</b>. Gdy ktoś mówi o nowej wersji, a jej nie widzisz – naciśnij <b>Ctrl+F5</b>.'],
    tip: 'Adres programu dawaj tylko kolegom z pracy.' });
  add(G0, { t: 'Bezpieczeństwo – link, hasła i dane z pracy', ic: '🔒', kw: 'bezpieczeństwo hasło link udostępnić dane prywatne google klucz plk nikomu',
    s: ['Link do edycji i link podglądu pokazują dane z pracy – dawaj je <b>tylko kolegom z firmy</b>.', 'Link podglądu działa na każdym urządzeniu – także na takim, które kiedyś edytowało pracę na żywo (od 10.69). Nie przełączy się w podgląd tylko komputer, który właśnie edytuje na żywo.',
      'Program <b>nigdy</b> nie pyta o Twoje hasło do Google ani do poczty. Nikomu go nie podawaj.',
      'Klucz PKP PLK wpisujesz tylko w <b>Ustawieniach</b> – nie wysyłaj go mailem ani SMS-em.',
      'Pliki z pracy (Excel, zdjęcia) trzymaj na komputerze w pracy albo na pendrive firmowym.'] });
  add(GK, { t: 'Komórka, wiersz, kolumna – co to jest', ic: '🔲', kw: 'komórka wiersz kolumna kratka pole tabela co to jest podstawy początkujący',
    s: ['Tabela składa się z małych prostokątów – to są <b>komórki</b>. W każdą komórkę wpisujesz jedną rzecz (np. numer pojazdu).',
      '<b>Wiersz</b> to komórki obok siebie, od lewej do prawej – w Pracy jeden wiersz to jeden pociąg.',
      '<b>Kolumna</b> to komórki jedna pod drugą, od góry do dołu – w Pracy jedna kolumna to jeden dzień.',
      'Komórka, w której jesteś, ma <b>grubą ramkę</b>. Jej adres (np. A4) widać na górze, po lewej od <b>fx</b>.'],
    show: { view: 'grid', tab: 'p', sel: '#gridwrap' } });
  add(GK, { t: 'Przewijanie tabeli – w dół, w bok, powiększenie', ic: '🖱', kw: 'przewijanie przewiń w dół w bok kółko myszy pasek przewijania shift powiększ pomniejsz zoom nie widzę dni',
    s: ['<b>Kółko myszy</b> – tabela przesuwa się w górę i w dół.',
      '<b>Shift + kółko myszy</b> (trzymasz Shift i kręcisz) – tabela przesuwa się w bok, do kolejnych dni.',
      'Możesz też chwycić myszą <b>pasek przewijania</b> po prawej stronie albo na dole i go przeciągnąć.',
      '<b>Ctrl + kółko myszy</b> – powiększa albo zmniejsza tabelę. To samo robi suwak w prawym dolnym rogu (np. <b>100%</b>).'],
    tip: 'Pierwsze kolumny (obieg, pociąg, godziny) zostają zawsze na miejscu – przesuwają się tylko dni.',
    show: { view: 'grid', tab: 'p', sel: '#gridwrap' } });
  add(GK, { t: 'Polskie litery (ą, ć, ę, ł, ń, ó, ś, ź, ż)', ic: '🇵🇱', kw: 'polskie litery ogonki znaki ą ę ł ó ś ż ź ć ń alt prawy altgr klawiatura wpisać',
    s: ['Trzymaj <b>prawy Alt</b> (po prawej stronie spacji) i naciśnij literę:',
      '<b>Alt+A</b> = ą, <b>Alt+C</b> = ć, <b>Alt+E</b> = ę, <b>Alt+L</b> = ł, <b>Alt+N</b> = ń, <b>Alt+O</b> = ó, <b>Alt+S</b> = ś, <b>Alt+X</b> = ź, <b>Alt+Z</b> = ż.',
      'Wielka litera: dodatkowo trzymaj <b>Shift</b>.',
      'Uwaga: <b>lewy Alt</b> z literą (np. Alt+P) to w programie skrót (np. dopisek PALIWO) – do polskich liter używaj <b>prawego</b> Alt.'] });
  add(GK, { t: 'Gdzie są klawisze Ctrl, Shift, Alt, Enter, Esc, Delete, F5', ic: '⌨', kw: 'gdzie jest klawisz ctrl shift alt enter esc delete f5 tab klawiatura początkujący',
    s: ['<b>Ctrl</b> – w lewym dolnym rogu klawiatury (także w prawym).',
      '<b>Shift</b> – nad Ctrl, ze strzałką w górę. <b>Alt</b> – obok spacji.',
      '<b>Enter</b> – duży klawisz po prawej. <b>Esc</b> – w lewym górnym rogu.',
      '<b>Delete</b> (Del) – po prawej, nad strzałkami. <b>F5</b> – w górnym rzędzie (F1 … F12).',
      'Skrót „Ctrl+Z” znaczy: trzymaj <b>Ctrl</b>, naciśnij <b>Z</b>, puść oba.'] });
  add(GN, { t: 'Czy trzeba się logować? – Nie', ic: '🔑', kw: 'logowanie zaloguj wyloguj login hasło konto wejść',
    s: ['Program <b>nie wymaga logowania</b> ani hasła – otwierasz go ikonką albo linkiem i od razu pracujesz.',
      'Nie ma też wylogowania – wystarczy zamknąć okno. Wszystko zapisuje się samo.',
      'Nigdy nie podawaj nikomu hasła do swojej poczty ani konta Google – program o nie nie prosi.'] });
  add(GN, { t: 'Zniknęły dane albo tabela jest pusta', ic: '🫙', kw: 'zniknęły dane pusta tabela nic nie ma brak wpisów skasowane przywróć kopia',
    s: ['Spokojnie – dane nie giną. Najpierw sprawdź u góry <b>rok i miesiąc</b> i zakładkę na dole.',
      'Przed chwilą coś usunąłeś? Naciśnij <b>Ctrl+Z</b>.',
      'Dalej pusto? Kliknij na dole napis <b>„Zapisano …”</b> – otworzy się lista kopii zapasowych. Wybierz kopię sprzed kłopotu.',
      'Masz kopię na pendrive? Rozdział „Kopia na pendrive i wczytanie kopii z pliku”.'],
    show: { view: 'grid', sel: '#saveInd' } });
  add(GN, { t: 'Za małe albo za duże litery i napisy', ic: '🔎', kw: 'za małe za duże napisy litery literki nie widzę powiększ pomniejsz zoom suwak',
    s: ['Przesuń <b>suwak</b> w prawym dolnym rogu – w prawo większe, w lewo mniejsze.',
      'Albo: trzymaj <b>Ctrl</b> i kręć <b>kółkiem myszy</b>.',
      'Większe napisy tylko w tabeli: <b>⋯ Więcej → Większe napisy w tabeli</b> (albo <b>Alt</b> i <b>+</b>). W trybie pełnym są też przyciski <b>A−</b> / <b>A+</b> na pasku.'],
    show: { view: 'grid', tab: 'p', sel: 'input[type=range]' } });
  add(GN, { t: 'Wydruk wychodzi źle (kilka kartek, ucięty)', ic: '🖨', kw: 'wydruk źle ucięty kilka kartek drukarka skala pionowo poziomo a4',
    s: ['Sytuację drukuj przyciskiem <b>🖨 Drukuj A4</b> – program sam ustawia jedną kartkę.',
      'W oknie drukowania sprawdź: papier <b>A4</b>, skala <b>Domyślna</b> albo <b>Dopasuj</b>.',
      'Inne zakładki: w oknie drukowania wybierz układ <b>poziomy</b>, gdy tabela jest szeroka.',
      'Zamiast drukarki możesz wybrać <b>Zapisz jako PDF</b> i wysłać plik.'] });

  /* ---------- SŁOWNICZEK ---------- */
  add(GZ, { t: 'Słowniczek – skróty i nazwy w programie', ic: '🔤', kw: 'słowniczek skróty znaczenie co znaczy obieg służba pk p1 p2 ph roj rom pwj pwm man gp cis d c nb adblue ezt sa pk+pm puc4 byd x',
    s: ['<b>ADBLUE</b> – uzupełnienie płynu AdBlue w pojeździe spalinowym.',
      '<b>CH</b> – Chojnice (pojazd przebywa w Chojnicach).',
      '<b>D</b> – kursuje w dni robocze pn–pt. <b>C</b> – w soboty, niedziele i święta.',
      '<b>EZT</b> – elektryczny zespół trakcyjny. <b>SA</b> – szynobus / autobus szynowy.',
      '<b>GP</b> – Gdynia Postojowa. <b>CIS</b> – Gdynia Cisowa.',
      '<b>MAN</b> – jazda manewrowa. <b>PWJ</b> – przejazd bez pasażerów zespołem elektrycznym (EZT), np. zjazd na GP / Cisową. <b>PWM</b> – to samo szynobusem (SA).',
      '<b>ROJ</b> – pociąg pasażerski prowadzony zespołem elektrycznym (EZT). <b>ROM</b> – pociąg pasażerski szynobusem (SA).',
      '<b>PK+PH</b> – zakładka przeglądów i lokalizacji pojazdów. <b>PK+PM</b> – to coś innego: dopisek w Pracy „przegląd kontrolny + mycie”.',
      '<b>PUC4</b> – mycie okresowe (kolumna „Mycie PUC4” w Sytuacji).',
      '<b>BYD, TOR…</b> – skróty innych miejscowości (Bydgoszcz, Toruń…) w kalendarzu PK+PH. <b>X</b> – pojazd wyłączony.',
      '<b>NB</b> – nieobsadzony / do decyzji. <b>ŁĄCZ.</b> – łączenie składów.',
      '<b>Obieg</b> – kolejne kursy jednego składu. <b>Służba</b> – praca jednego maszynisty.',
      '<b>PK+PM</b> – przegląd kontrolny + mycie. <b>P1, P2</b> – przeglądy okresowe. <b>PH</b> – próba hamulca.',
      '<b>Σ km od P1</b> – ile km pojazd przejechał od ostatniego przeglądu P1.'] });
})();

/* ================= WYSZUKIWARKA: pytanie własnymi słowami ================= */
const AGU = {
  stop: new Set('a albo aby ale bo by byc chce chcialbym chcialabym chciałbym co czy dla do gdzie i ja jak jaki jaka jakie jest jestem juz kiedy ktory ktora ktore mam mi mnie moge mozna moj na nie niby nic o od on ona po pod pomoz pomocy prosze przez sie so ta tak te tego tej ten to tu tutaj w we wiem z za ze zeby zrobic robic zrobie mi program programie programu trzeba musze potrzebuje zmienic zmiana zmienia przejsc wejsc otworzyc ustawic'.split(' ')),
  syn: [
    ['pojazd', 'pojazdy pojazdu lokomotyw jednostk sklad skład ezt szynobus wagon tabor maszyna numer'],
    ['druk', 'drukow drukuj wydruk drukark kartk papier a4 pdf'],
    ['usun', 'usuń usunąć kasow skasow wymaz delete wyczysc wyczyść'],
    ['cofn', 'cofnij cofać cofnąć wróć wroc pomyłk pomylk'],
    ['zapis', 'zapisz zapisać zachow save'],
    ['excel', 'xls xlsx arkusz plik'],
    ['paliw', 'tankow ropa olej diesel'],
    ['przegl', 'pk p1 p2 ph serwis cykl'],
    ['maszyn', 'maszynist drużyn druzyn służb sluzb obsad kierow'],
    ['nock', 'noc nocna nocny'],
    ['szuk', 'znajdz znajdź wyszuk szukac'],
    ['kolor', 'barw pomaluj tło tlo'],
    ['miesi', 'styczen styczeń luty marzec kwiecien kwiecień maj czerwiec lipiec sierpien sierpień wrzesien wrzesień pazdziernik październik listopad grudzien grudzień rok'],
    ['podgl', 'żywo zywo link udostęp udostep naczelnik powiadom dzwon'],
    ['telefon', 'smartfon komórkowy android iphone'],
    ['mapa', 'mapy map 3d'],
    ['kopia', 'backup zapasow przywróć przywroc pendrive'],
    ['pogod', 'deszcz śnieg snieg temperatur wiatr'],
    ['licznik', 'kilometr przebieg km'],
    ['sytuac', 'taborow'],
    ['czcionk', 'litery napis większe wieksze mniejsze powiększ powieksz zoom'],
    ['prąd', 'prad zasilan awari internet offline wyłącz wylacz'],
    ['dodaj', 'nowy nowa nowe wstaw utworz utwórz załóż zaloz dopisz'],
    ['skrót', 'skrot klawisz klawiatur'],
    ['mysz', 'klik kliknięc przeciąg przeciag'],
    ['kopiuj', 'wklej wytnij schowek'],
  ],
  N: s => String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/ł/g, 'l').replace(/<[^>]+>/g, ' ').replace(/[^a-z0-9+]+/g, ' ').trim(),
};
AGU.synN = AGU.syn.map(([a, b]) => [AGU.N(a), ...AGU.N(b).split(' ')]);
function aguStem(w) { return w.length <= 4 ? w : w.slice(0, Math.max(4, Math.min(6, w.length - 2))); }
function aguLev1(a, b) { // odległość ≤ 1 (literówka)
  if (a === b) return true; const la = a.length, lb = b.length; if (Math.abs(la - lb) > 1) return false;
  let i = 0, j = 0, d = 0; while (i < la && j < lb) { if (a[i] === b[j]) { i++; j++; continue; } if (++d > 1) return false; if (la > lb) i++; else if (lb > la) j++; else { i++; j++; } }
  return d + (la - i) + (lb - j) <= 1;
}
function aguTerms(q) {
  q = String(q).replace(/(^|\s)[ąćęłńóśźżĄĆĘŁŃÓŚŹŻ](?=\s|$)/g, ' ogonki '); /* samo „ą”, „ę” → pytanie o polskie litery */
  const ws = AGU.N(q).split(' ').filter(w => w && !AGU.stop.has(w) && (w.length > 1 || /\d/.test(w)));
  return ws.map(w => { const alt = new Map([[w, 1], [aguStem(w), 1]]);
    for (const g of AGU.synN) if (g.some(x => x && x.length >= 3 && (w.startsWith(aguStem(x)) || x.startsWith(aguStem(w))))) g.forEach(x => { x = aguStem(x); if (x && x.length >= 3 && !alt.has(x)) alt.set(x, 0.55); });
    return [...alt]; });
}
function aguIndex() {
  if (AGU.ix && AGU.ixN === TUT.length) return AGU.ix;
  AGU.ixN = TUT.length;
  AGU.ix = TUT.map(c => { const t = AGU.N(c.t), k = AGU.N(c.kw), b = AGU.N((c.s || []).join(' ') + ' ' + (c.tip || '')); return { t, k, b, tw: t.split(' '), kw: k.split(' ') }; });
  return AGU.ix;
}
function aguSearch(q) {
  const T = aguTerms(q); if (!T.length) return [];
  const ix = aguIndex(), res = [];
  ix.forEach((d, i) => {
    let sc = 0, hit = 0, own = 0;
    for (const alts of T) {
      let best = 0;
      for (const [a, wt] of alts) {
        let v = 0;
        if (d.tw.includes(a)) v = 10; else if (d.tw.some(w => w.startsWith(a))) v = 8;
        else if (d.kw.some(w => w.startsWith(a))) v = 5;
        else if (d.b.includes(a)) v = 2;
        else if (wt === 1 && a.length >= 5 && d.tw.concat(d.kw).some(w => w.length >= 4 && aguLev1(a, w.slice(0, a.length)))) v = 3;
        v *= wt; if (v > best) best = v;
      }
      if (best) { hit++; if (best >= 5) own++; } sc += best;
    }
    if (!hit) return;
    sc *= hit / T.length; if (hit === T.length) sc += 6; if (own === T.length) sc += 4;
    if (TUT[i].g === 'Nowości') sc -= 1.5; sc -= d.tw.length * 0.12; // krótszy, trafny tytuł wyżej
    res.push([i, sc]);
  });
  return res.sort((a, b) => b[1] - a[1] || a[0] - b[0]).map(x => x[0]);
}
/* Łatka 10: typowe pytania → właściwy rozdział na pierwszym miejscu; pytanie bez słów kluczowych („pomocy”, „nie wiem co robić”) → rozdziały ratunkowe */
const AGU_PHR = [
  [/\b(naprawe do|na naprawe|jedzie na napraw|toczeni|emilian|bydgoszcz|torun)/, ['Pojazd jedzie na naprawę (Bydgoszcz, Toruń, Emilianowo…) – Sytuacja i PK+PH same się zgadzają']],
  [/\b(z innego zakladu|przyszedl|przyszla|nowa jednostk|nowy pojazd)/, ['Nowy pojazd z innego zakładu (np. EN57-1990) – dodaj raz, jest wszędzie', 'Tabor: dodać nowy pojazd']],
  [/\b(zawies|nie reaguj)/, ['Program się zawiesił, nie reaguje albo okno się nie zamyka']],
  [/\bnock/, ['Nocki – zasady, których pilnuje program', 'Nocki: pewniejsze pytanie o drugą nockę']],
  [/\b(nie dziala|nie dzia|zawies|nie wiem|pomoc|ratunk|co robic|zepsul)/, ['Coś poszło nie tak – co robić?']],
  [/\b(ctrl z|wstecz|cofn|pomyl)/, ['Cofnąć pomyłkę']],
  [/\bhasl/, ['Bezpieczeństwo – link, hasła i dane z pracy', 'Czy trzeba się logować? – Nie']],
  [/\b(zaloguj|logow|wyloguj|login)/, ['Czy trzeba się logować? – Nie', 'Bezpieczeństwo – link, hasła i dane z pracy']],
  [/\b(naczelnik|link dla|podglad dla)/, ['Praca na żywo – udostępnij innym / link podglądu', 'Podgląd na żywo – co widzi osoba z linkiem podglądu']],
  [/\bmaszynist/, ['Maszynista i numer służby']],
  [/\bpendriv/, ['Kopia na pendrive i wczytanie kopii z pliku', 'Kopia na koniec dyżuru']], /* 10.44: „pendrive” → najpierw rozdział o kopii na pendrive (test tU) */
  [/\b(zmien\w* miesiac|inny miesiac|wybor miesiac|zmien\w* rok|inny rok)/, ['Wybór roku i miesiąca', 'Wybór miesiąca']],
  [/\b(drukow\w* sytuac|wydruk\w* sytuac|drukuj\w* sytuac)/, ['Wydrukować albo wysłać sytuację']],
  [/\b(awari\w* pojazd|usterk|napraw)/, ['Oznaczyć PALIWO albo NAPRAWĘ', 'Dopiski w komórce: PALIWO, PK+PM, ADBLUE, NAPRAWA, NB, ŁĄCZ.']],
  [/\b(zatank|tankow|tankuj)/, ['Wpisać tankowanie (PALIWO)', 'PALIWO: nowe tankowanie i usuwanie wiersza']],
  [/\b(usun\w* pojazd|skasow\w* pojazd)/, ['Tabor – karty pojazdów', 'Nowy pojazd']],
];
const aguSearch0 = aguSearch;
aguSearch = function (q) {
  const n = AGU.N(q); let r = [];
  try { r = aguSearch0(q); } catch (e) { r = []; }
  const top = []; for (const [re, titles] of AGU_PHR) if (re.test(n)) for (const t of titles) { const i = TUT.findIndex(x => x.t === t); if (i >= 0 && !top.includes(i)) top.push(i); }
  return [...top, ...r.filter(i => !top.includes(i))];
};
if (typeof tutOpen === 'function') tutOpen = (o => function () {
  const r = o.apply(this, arguments);
  try {
    const dl = document.querySelector('.tutdlg'); if (!dl || dl._agu) return r; dl._agu = 1;
    const q = dl.querySelector('.tutq'), list = dl.querySelector('.tutlist');
    q.placeholder = 'Wpisz pytanie własnymi słowami, np. jak wydrukować sytuację, dodać pojazd, cofnąć pomyłkę…';
    const run = () => {
      if (!q.value.trim()) return false;
      const ids = aguSearch(q.value);
      const item = i => `<button class="tutit" data-i="${i}"><span class="tutic">${TUT[i].ic}</span><span>${i + 1}. ${esc(TUT[i].t)}</span></button>`;
      if (!ids.length) {
        list.innerHTML = `<div class="tutnone">Nic nie znaleziono dla „${esc(q.value)}”.<br><br>Spróbuj prościej, jednym–dwoma słowami, np.:<br><b>pojazd</b>, <b>drukuj</b>, <b>paliwo</b>, <b>cofnij</b>, <b>maszynista</b>, <b>miesiąc</b>, <b>kopia</b>, <b>podgląd</b>.</div>`;
        return true;
      }
      list.innerHTML = `<div class="tutg">✅ Najlepsza odpowiedź</div>${item(ids[0])}` + (ids.length > 1 ? `<div class="tutg">Inne pasujące (${ids.length - 1})</div>` + ids.slice(1, 40).map(item).join('') : '');
      const b = list.querySelector('.tutit'); if (b) b.click(); // otwórz najlepszą odpowiedź od razu
      return true;
    };
    let tm = 0;
    dl.addEventListener('input', e => { if (e.target !== q) return; if (q.value.trim()) { e.stopImmediatePropagation(); clearTimeout(tm); tm = setTimeout(run, 120); } }, true);
    q.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); clearTimeout(tm); run(); } });
  } catch (e) { console.warn('agU', e); }
  return r;
})(tutOpen);
try {
  const i = TUT.findIndex(t => t.g === 'Nowości');
  TUT.splice(i < 0 ? TUT.length : i, 0,
    { g: 'Nowości', t: 'PK+PH: zaległe przeglądy osobno, na czerwono', ic: '⚠', kw: 'zaległe przeglądy najbliższe pk+ph czerwone po terminie pasek',
      s: ['Pod tytułem PK+PH są teraz dwie części: <b>⚠ ZALEGŁE</b> (czerwone – przegląd po terminie) i <b>🔧 Najbliższe</b> (na dziś i 2 kolejne dni).',
        'Pokazują się tylko pojazdy w Gdyni – bez Chojnic, wyłączonych i tych na naprawie w innym mieście.'] },
    { g: 'Nowości', t: 'Łatka 10.34 – czerwony ekran startowy, pasek łatki, nowe tło menu', ic: '🚦', kw: 'ekran startowy wczytywanie czerwony herb barwy polregio łatka aktualizacja pobieranie pasek procent tło menu grafit tory górny pasek kolor',
      s: ['Przy <b>każdym uruchomieniu</b> na około sekundę pokazuje się czerwony ekran startowy w oficjalnych barwach POLREGIO: duży biały herb, „DYSPOZYTOR TRAKCJI”, „PRS Gdynia” i „Wczytywanie…”. Potem otwiera się menu tytułowe.', '<b>Nowa łatka pobiera się na tym ekranie</b>: zamiast „Wczytywanie…” widać „Pobieranie nowej łatki… %” i pasek. Po pobraniu: „Instaluję łatkę… Wczytywanie…”, program otwiera się w nowej wersji, a w menu widać „✓ Zainstalowano łatkę …”. Dane zostają bez zmian.', 'Gdy nie ma internetu albo pobieranie się nie uda – program po chwili otwiera się normalnie na obecnej wersji.', '<b>Menu tytułowe</b> ma nowe tło: ciemny grafit POLREGIO z torami – nasze czerwone pociągi są dużo wyraźniejsze (zamiast zdjęcia dworca).', '<b>Górny pasek programu</b> (POLREGIO, nazwa, na żywo, wersja, zegar) jest teraz w oficjalnej czerwieni POLREGIO, takiej jak ekran startowy.', 'Z menu zniknęła czarna tablica (dziś / jutro / przeglądy / rozkład) – „Rozpocznij pracę” jest od razu pod „Miłej służby!” i zegarem.', 'Menu pokazuje się przy <b>każdym uruchomieniu</b> (bez opcji wyłączania). Z dołu menu zniknął opis pojazdów w tle.', '<b>„Czy wiesz, że…”</b> – nowe ciekawostki kolejowe (EN57, szynobusy SA, sieć 3 kV, rozstaw 1435 mm) i porady do programu. Przycisk <b>Następna ›</b> pokazuje kolejną.', '<b>Nic nie jest ucięte</b>: pełna nazwa „Dyspozytor Trakcji PRS Gdynia” na górnym pasku, pełny opis obok miesiąca (w razie potrzeby w dwóch linijkach), pełny opis kursu na dolnym pasku telefonu.'] },
    { g: 'Nowości', t: 'Łatka 10.33 – menu tytułowe (ekran startowy)', ic: '🏠', kw: 'menu tytułowe start ekran powitalny herb zegar tablica pociągi zdjęcia tło rozpocznij pracę telefon gdynia główna dworzec łatka aktualizacja pobieranie pasek wczytywanie',
      s: ['Po otwarciu programu (ikona na pulpicie, telefon albo strona) pokazuje się <b>menu tytułowe</b> w barwach POLREGIO: herb, „Dyspozytor Trakcji”, zegar dworcowy (czas polski) i data.', 'W tle zdjęcia naszych jednostek: SA138-005, EN57ALd-2224, EN57-1380 i SA136-007 – na komputerze i na telefonie każde w swoim miejscu, nigdy na siebie nie nachodzą.', '<b>Rozpocznij pracę</b> (Enter) – wchodzisz tam, gdzie skończyłeś. Kafelki 1–9 i 0: Praca, Sytuacja, PK+PH, Paliwo, Liczniki, Mapa, Tabor, Rozkład, Samouczek, Ustawienia.', 'Menu otworzysz zawsze przyciskiem <b>🏠 Menu</b> na górnym pasku. Od łatki 10.34 menu pokazuje się przy każdym uruchomieniu.', 'Na telefonie menu przewija się palcem.', 'Tło: grafit POLREGIO z torami (od łatki 10.34). Na zdjęciach pojazdów nie ma żadnych tablic z kierunkiem ani numerem pociągu.', '<b>Nowa łatka pobiera się sama</b>: na czerwonym ekranie startowym widać pasek „Pobieranie nowej łatki… %”. Po pobraniu pokazuje się ekran „Wczytywanie…” i program otwiera się już w nowej wersji – dane zostają bez zmian. Potem w menu widać „✓ Zainstalowano łatkę …”.', 'Po <b>Rozpocznij pracę</b> na chwilę pokazuje się ekran „Wczytywanie…” z herbem.'] },
    { g: 'Na początek', t: 'Menu tytułowe – ekran startowy', ic: '🏠', kw: 'menu tytułowe start ekran powitalny rozpocznij pracę kafelki tablica ekran startowy czerwony łatka pobieranie',
      s: ['Najpierw na około sekundę widać <b>czerwony ekran startowy</b> z herbem POLREGIO. Jeśli jest nowa łatka, tu pokazuje się pasek pobierania – poczekaj, program sam otworzy się w nowej wersji.', 'Potem widzisz <b>menu tytułowe</b>. Naciśnij <b>Rozpocznij pracę</b> albo <b>Enter</b> – program otworzy się tam, gdzie skończyłeś.', 'Kafelki (albo klawisze <b>1–9 i 0</b>) prowadzą prosto do: Pracy, Sytuacji, PK+PH, Paliwa, Liczników, Mapy, Taboru, Rozkładu, Samouczka i Ustawień.', 'Menu otworzysz w każdej chwili przyciskiem <b>🏠 Menu</b> na górnym pasku. Na dole menu jest <b>„Czy wiesz, że…”</b> – ciekawostki kolejowe i porady; przycisk <b>Następna ›</b> pokazuje kolejną, <b>Pokaż ›</b> otwiera instrukcję w Samouczku.', 'Gdy jest <b>nowa łatka</b>, na menu pojawia się pasek pobierania z procentami. Nic nie rób – po 100% program sam się wczyta w nowej wersji. Twoje dane zostają.'] },
    { g: 'Nowości', t: 'Łatka 10.32 – nowy rozkład obiegów wchodzi 1:1', ic: '🛠️', kw: 'rozkład obiegów import plik nowy okres ważny od do zakładki miesiąc marzec kwiecień',
      s: ['<b>Wczytanie nowego rozkładu obiegów</b> (Rozkład → plik): każdy kurs z pliku trafia do Pracy 1:1 od dnia, od którego rozkład obowiązuje. Wcześniejsze dni, służby i wpisy pojazdów zostają bez zmian.', 'Program zapamiętuje nowy okres ważności rozkładu (np. 14.03–12.06.2027), więc komunikaty „do kiedy ważny rozkład” mówią prawdę.', 'Puste zakładki na miesiące, których plik nie obejmuje, już nie znikają. Ponowne wczytanie tego samego pliku nie dubluje obiegów.'] },
    { g: 'Nowości', t: 'Łatka 10.32 – klawiatura, mysz i wstążka jak w Excelu', ic: '⌨️', kw: 'klawiatura mysz wstążka excel f5 f10 f12 end wytnij wklej wyrównanie sortuj cofnij ctrl+z filtr alt strzałka plk opóźnienia',
      s: ['<b>F5</b> = Przejdź do (Ctrl+F5 dalej odświeża program), <b>F10</b> = skróty wstążki, <b>F12</b> = Zapisz jako, <b>End + strzałka</b> = skok do końca danych – jak w Excelu, w każdej zakładce.', '<b>Ctrl+Shift+L</b> (filtr) i <b>Alt+↓</b> (lista wyboru) działają teraz w każdej zakładce, nie tylko w Pracy.', '<b>Wytnij (Ctrl+X)</b> jak w Excelu: komórka zostaje do chwili wklejenia, Ctrl+V przenosi, Esc anuluje, jedno Ctrl+Z cofa całe przeniesienie.', 'Wyrównanie do lewej / środka / prawej: drugie kliknięcie wyłącza (jak w Excelu).', '<b>Dane → Sortuj</b> w arkuszach: Ctrl+Z cofa sortowanie.', 'Sytuacja: pogrubienie/kolor jednego wiersza nie rozlewa się już na inne wiersze grupy, Ctrl+Z działa.', 'Opis „Przelicz formuły” pokazuje właściwy skrót Shift+F9 (F8 i F9 bez zmian).', 'Sprawdzono każdą literę, cyfrę i klawisz (także ą ć ę ł ń ó ś ź ż), mysz (kółko, boczne przyciski, prawy przycisk) i wstążkę – te same wyniki i to samo Ctrl+Z z klawiatury, myszy i wstążki, w każdej zakładce.', 'Opóźnienia PKP PLK sprawdzone na serwerze testowym: pobieranie, odwołane pociągi, błędy klucza i limity – wszystko działa.'] },
    { g: 'Nowości', t: 'Łatka 10.31 – zapis do Excela zostaje w tym samym miejscu', ic: '🛠️', kw: 'excel zapisz jako skoroszyt nazwa pliku miesiąc eksport praca bieżąca menu plik',
      s: ['<b>Plik → Zapisz jako → Skoroszyt Excel</b>: po zapisie program wraca do tej samej Pracy (D/C) i miesiąca, a nazwa pliku ma miesiąc, który oglądasz (wcześniej np. „marzec 2027” przy otwartym grudniu).', '<b>Prawy przycisk na „SYTUACJA TABOROWA”</b> (zakładka miesiąca): Otwórz, Zmień nazwę, Nowy dzień, Nowe liczniki, Zapisz cały miesiąc do Excela, Praca na następny miesiąc. „Rozgrupuj arkusze” pokazuje komunikat.', 'Sprawdzono każdą pozycję menu Plik (zapis, otwórz, informacje, nowe, drukuj, wyślij, pomoc) – wszystkie działają bez błędów.'] },
    { g: 'Nowości', t: 'Łatka 10.30 – Ctrl+Z po kopii zakładki, wstążka', ic: '🛠️', kw: 'cofnij ctrl+z kopia zakładki przeciąganie ctrl wstążka strzałki śledzenia formuły',
      s: ['Kopia zakładki Pracy przeciągnięta z Ctrl: jedno Ctrl+Z zawsze usuwa całą kopię – także po długiej pracy (wcześniej czasem cofało tylko przesunięcie).', 'Formuły → „Usuń strzałki” pokazuje teraz komunikat. Sprawdzono każdy przycisk wstążki w każdej zakładce oraz klawiaturę i mysz (zaznaczanie, przeciąganie, wypełnianie, Ctrl+klik) na miesiącach 2026–2030.'] },
    { g: 'Nowości', t: 'Łatka 10.29 – pełny przegląd programu 2026–2030', ic: '🛠️', kw: 'przegląd test miesiąc rok rozkład obiegów ważny utworzyć miesiąc kwiecień',
      s: ['<b>Nowy miesiąc, gdy rozkład obiegów się kończy</b> – program mówi wprost, do kiedy ważny jest wczytany rozkład (np. do 13.03.2027) i że trzeba wczytać nowy rozkład (Rozkład / import). Wcześniej komunikat mylnie mówił o braku poprzedniego miesiąca.',
          '<b>Przegląd</b>: na kopii sprawdzono wszystkie zakładki wszystkich miesięcy do grudnia 2030 (542 zakładki), wpisy klawiaturą, Delete, Ctrl+Z/Y i kopiuj-wklej w każdej zakładce oraz zgodność Praca → Sytuacja → km → PK+PH → PALIWO (końce miesięcy, Nowy Rok, 29 lutego) – bez błędów.'] },
    { g: 'Nowości', t: 'Łatka 10.28 – Chojnice ↔ Gdynia: lokalizacja trwa po Nowym Roku', ic: '🛠️', kw: 'chojnice gdynia lokalizacja oddanie naprawa nowy rok sytuacja liczniki ostatni dzień miesiąca autobus',
      s: ['<b>Autobus w Chojnicach do końca miesiąca</b> (np. wpisane Chojnice 1–31.12) zostaje w Chojnicach także w kolejnych miesiącach i latach – nie pojawia się sam w Sytuacji 31.12/01.01 ani w Licznikach, dopóki nie zmienisz mu lokalizacji. Zakres kończący się w środku miesiąca (np. 11–20) – po nim jak dotąd Gdynia.',
          '<b>Gdynia na kilka dni</b> dla autobusu z Chojnic (okno „Lokalizacja”, od–do) – po tym zakresie autobus sam wraca do Chojnic.',
          '<b>Wyłączony decyzją UTK</b> (np. stojący w Chojnicach): zmiana lokalizacji w oknie „Lokalizacja” wygrywa ze starszym położeniem wpisanym w Sytuacji – także w Licznikach.',
          'Sprawdzone na kopii, lata 2026–2031 (ponad 900 przypadków): oddanie do Chojnic na stałe i na zakres, naprawa w Chojnicach, powrót do Gdyni, tam i z powrotem; pojazd znika / wraca w Sytuacji we właściwą noc, stoi we właściwym miejscu (seria, potem numer); Liczniki biorą położenie z Sytuacji z ostatniego dnia miesiąca (także 31.12/01.01 i 29.02 w roku przestępnym).'] },
    { g: 'Nowości', t: 'Łatka 10.27 – Łamana służba „12 / 13”, „km” tylko przy pojazdach na km, powiadomienia tylko o pociągach', ic: '🛠️', kw: 'powiadomienia podgląd zmiana pociągowa łamana służba 12/13 kreska spacja km termin pk ald hybryda sa133 sa136 daty',
      s: ['<b>Łamana służba</b> zawsze wygląda tak: <b>12 / 13</b> (spacja, kreska, spacja). Wpisz „12/13” albo „12 / 13” – program sam zapisze „12 / 13”. Tak samo we wszystkich Pracach, w PALIWIE, w wydruku i w Excelu, także w starych wpisach i po wczytaniu obiegów.',
          '<b>Sytuacja – Termin „PK” Dzień:</b> fioletowe „km” jest tylko przy pojazdach, które jeżdżą wyłącznie na kilometry (wg wpisu przeglądowego): EN57ALd, hybrydy 36WEhb, SA133-029…031, SA136-013…019. Reszta (EN57, SA133/SA134/SA137/SA138 i inne) ma daty – tak jak było.',
          '<b>Powiadomienia w podglądzie</b> tylko przy <b>zmianie pociągowej</b>: inny pojazd na pociągu (np. „pociąg 556222 – było 1367 z GP, jest 1380 z Cisowej”), dodany lub usunięty pociąg, zmiana numeru pociągu. Zmiana służby, maszynisty, godzin, relacji, uwag, km, nazwy i dni Pracy – bez powiadomień.'] },
    { g: 'Nowości', t: 'Łatka 10.26 – Delete wszędzie, szybkie wczytywanie obiegów, kolory służb, Sytuacja pogrubiona', ic: '🛠️', kw: 'delete backspace usuń wyczyść wczytywanie obiegów strona nie odpowiada kolory służb unikalne pogrubienie sytuacja czcionka 20 22 vmax skład trzy jednostki',
      s: ['<b>Delete i Backspace</b> czyszczą komórkę w każdej zakładce i każdej kolumnie – także Seria i Numer w Sytuacji, kolumny pojazdu w Licznikach, kolumny cyklu w PK+PH oraz służba, obieg, suma i dzień w PALIWIE. Komórka zostaje pusta, <b>Ctrl+Z</b> przywraca.',
          '<b>Wczytywanie pliku z obiegami</b> trwa ok. 1 sekundy zamiast ok. 20 – okno „Strona nie odpowiada” już się nie pokazuje. Wynik wczytania bez zmian.',
          '<b>Kolory służb</b>: każda służba ma własny, wyraźnie inny kolor – także od służb z innych obiegów (np. 221 i 53, 52 i 11 nie są już podobne). Nowe służby w przyszłości same dostają kolor najbardziej różny od wszystkich.',
          '<b>Sytuacja</b>: wszystkie kolumny pogrubione (także Lp i Położenie). Rozmiar: PRACA / USTERKA / REZERWA / PO i UWAGI – 20, pozostałe – 22. Tak samo w PDF i Excelu.',
          '<b>Praca</b>: z paska pod tabelą zniknęło „linia … · Vmax …”.',
          'Sprawdzone na kopii: skład z 1, 2 i 3 jednostek – każda jednostka dostaje w Sytuacji numer wyjazdowy i handlowy (np. „556224 - 55744”) oraz położenie; planowanie nie zmienia Twoich kolorów w Sytuacji; godziny i stacje w Pracy nie są ucięte; wydruki Excel / PDF / z programu takie same w każdej zakładce.'] },
    { g: 'Nowości', t: 'Łatka 10.25 – Pusty wiersz w Sytuacji bez dubla, nagłówek, Samouczek', ic: '🛠️', kw: 'pusty wiersz dubel sytuacja seria numer uwaga przeciąganie przenieś samouczek pokaż mi',
      s: ['<b>Sytuacja – pusty wiersz:</b> gdy wpiszesz w nim serię i numer pojazdu, który już jest w sytuacji, wiersze łączą się w jeden – uwaga i inne wpisy przechodzą do pojazdu, dubla nie ma. Stare duble też znikają.',
          '<b>Przeciąganie krawędzi zaznaczenia</b> (przenoszenie) trafia dokładnie w miejsce, gdzie puścisz mysz, także przy wysokich wierszach.',
          '<b>Samouczek:</b> „Pokaż mi” przy tematach o wpisywaniu i usuwaniu w Pracy otwiera Pracę i pokazuje miejsce.',
          '<b>Sytuacja – nagłówek tabeli:</b> przy przewijaniu napis grupy (np. „I RZUT – HALA”) chowa się pod nagłówkiem i nie nachodzi na „PRACA / USTERKA / REZERWA / PO”.'] },
    { g: 'Nowości', t: 'Łatka 10.24 – Przycisk „Zawijaj tekst” w każdej zakładce', ic: '🛠️', kw: 'zawijaj tekst zawijanie przycisk formatowanie praca pk oba pk',
      s: ['Przycisk <b>„Zawijaj tekst”</b> (Formatowanie) działa w Pracy, Sytuacji, PK+PH, Licznikach, Paliwie i każdej innej zakładce – każdy miesiąc i rok.',
          '<b>Praca</b>: wpis typu „1250+1367-OBA PK” z zawijaniem ma pełną czcionkę i przechodzi do nowej linii zamiast się zmniejszać.'] },
    { g: 'Nowości', t: 'Łatka 10.23 – Długi tekst przechodzi do nowej linii + obiegi na kilka miesięcy naraz', ic: '🛠️', kw: 'zawijanie tekst uwagi nowa linia ucięte obiegi import styczeń luty marzec rozkład miesiące',
      s: ['<b>Długi tekst w kratce</b> (np. Uwagi w Sytuacji) sam przechodzi do nowej linii, a wiersz robi się wyższy – jak w Excelu. Działa w każdej zakładce (PK+PH zostaje w jednej linii).', '<b>Praca</b>: wpis typu „1185+1280/1185 …” także przy ręcznie ustawionej czcionce łamie się do nowej linii – nic nie jest ucięte.',
          '<b>Wczytanie obiegów</b>: program od razu robi Pracę na wszystkie miesiące z pliku (np. od 13 grudnia do 13 marca → styczeń, luty, marzec). Bieżący miesiąc zostaje nietknięty.',
          'Nowy plik obiegów (np. od 15 marca) poprawia miesiące od swojej daty i robi kolejne.',
          'Obiegi Chojnice–Krzyż/Piła nie trafiają już do Pracy Gdyni.',
          'Naprawiona Praca na styczeń zrobiona wcześniej z obiegów (puste pola, błąd zakładki) – odbudowuje się sama przy starcie.'] },
    { g: 'Nowości', t: 'Łatka 10.22 – Wydruk, PDF i Excel identyczne w każdej zakładce + kolor nazwiska służby', ic: '🛠️', kw: 'druk wydruk pdf excel paliwo pk ph oznaczenia parametry zmiany przekroczenia taśmy kartka służba kolor nazwisko',
      s: ['<b>Każda zakładka</b> (Paliwo, PK+PH, Oznaczenia, Parametry, Zmiany EZT, Przekroczenia, Taśmy i każda nowa): <b>wydruk z programu (Ctrl+P), PDF i Excel to te same kartki A4</b> – na całej kartce, nic nie ucięte. Szeroka tabela drukuje się poziomo, bardzo długa – na kolejnych kartkach.',
          '<b>PDF</b> z menu „⋯ Więcej” → „Pobierz PDF”; w PDF są zakładki (spis kartek).',
          '<b>Praca:</b> nazwisko wpisane tylko w jednym kursie ma zawsze <b>kolor swojej służby</b> (nie czarny).'] },
    { g: 'Nowości', t: 'Łatka 10.21 – Excel: Sytuacja i Liczniki drukują się na całej kartce', ic: '🛠️', kw: 'excel druk wydruk kartka a4 sytuacja liczniki kreska',
      s: ['<b>Excel</b> – każdy dzień Sytuacji i Liczników drukuje się na <b>całej kartce A4</b>, tak samo jak PDF i wydruk z programu. Dolna kreska ramki i stopka są zawsze widoczne. Excel sam dopasowuje kartkę do każdej drukarki.'] },
    { g: 'Nowości', t: 'Łatka 10.20 – Sytuacja: pole „km” znów fioletowe (SA i hybrydy)', ic: '🛠️', kw: 'sytuacja km fiolet kolor grupa',
      s: ['<b>Pole „km”</b> (Termin PK) jest zawsze fioletowe – przy SA133, SA136, SA137, SA138 i hybrydach. Kolor grupy pojazdów to tylko tło domyślne: fiolet „km”, inne kolory automatyczne i Twój kolor zawsze wygrywają.'] },
    { g: 'Nowości', t: 'Łatka 10.19 – PK+PH: P2 z miejscem („P2 - Gdynia”, „P2 - Chojnice”)', ic: '🛠️', kw: 'pk ph p2 gdynia chojnice miejsce kolor',
      s: ['<b>P2 z miejscem:</b> wpisz „P2 Gdynia” (albo „P2 G”) – w kratce widać „P2 - Gdynia” na niebiesko; „P2 Chojnice” (albo „P2 CH”) – „P2 - Chojnice” na brązowo. Samo „P2” – miejsce wg lokalizacji pojazdu.'] },
    { g: 'Nowości', t: 'Łatka 10.18 – PK+PH równe wiersze, kolory grup w Sytuacji, druk: zakładki w PDF i Excel 1:1', ic: '🖨️', kw: 'pk ph wiersz wysokość sytuacja kolor grupa sa133 sa136 sa137 sa138 pdf zakładki excel druk',
      s: ['<b>PK+PH:</b> każdy wiersz pojazdu ma tę samą wysokość. Długi tekst (cykl, ile zostało) jest w jednej linii – całość po najechaniu myszą.',
        '<b>Sytuacja – kolory grup:</b> SA133-025…028, SA133-029…031, SA136-007…009, SA136-013…019, SA137-001…009, SA138 – każda grupa ma swój kolor. Pojazd bez własnego koloru (np. nowo dodany) dostaje kolor swojej grupy. Twój kolor komórki zawsze wygrywa.',
        '<b>PDF Sytuacji:</b> po lewej stronie zakładki – osobno każdy dzień i liczniki (jak arkusze w Excelu). „PDF – ta zakładka” pobiera sam bieżący dzień.',
        '<b>Excel Sytuacji:</b> każdy arkusz dnia drukuje się dokładnie jak w programie i PDF (1 kartka A4). Drukuj dowolny arkusz albo cały skoroszyt.'] },
    { g: 'Nowości', t: 'Łatka 10.17 – Sytuacja: ponowne wpisanie pojazdu w Pracy przywraca plan', ic: '🛠️', kw: 'sytuacja wyczyść praca plan ponownie wpisz położenie',
      s: ['<b>Wpisałeś pojazd w Pracy na nowo (albo zmieniłeś go) po wyczyszczeniu pól w Sytuacji</b> – Sytuacja pokazuje plan i położenie. Wygrywa to, co zrobione później.',
        '<b>Pola wyczyszczone w starszych wersjach</b> pokazują teraz plan z Pracy.'] },
    { g: 'Nowości', t: 'Łatka 10.16 – Sytuacja: plan z Pracy po wyczyszczeniu, lokalizacja bez planu', ic: '🛠️', kw: 'sytuacja wyczyść praca plan położenie lokalizacja gdynia cisowa pusto',
      s: ['<b>Plan z Pracy wygrywa nad wyczyszczeniem:</b> wyczyściłeś kiedyś PRACA albo Położenie, a potem zaplanowałeś pojazd w Pracy (np. 1185+1280 na 512) – Sytuacja pokaże pociąg i położenie, np. „556084 - 50512”, GDYNIA CIS.',
        '<b>Bez planu jest lokalizacja:</b> EZT niezaplanowany pokazuje GDYNIA CIS. zwykłym tekstem.',
        '<b>Twoje czyszczenie dalej działa:</b> wyczyścisz pole i nie zmienisz planu w Pracy – zostaje puste.'] },
    { g: 'Nowości', t: 'Łatka 10.15 – Sytuacja: wygrywa to, co zrobione później; numery wyjazdowe; usuwanie wierszy; kolory', ic: '🛠️', kw: 'sytuacja usuń wiersz plan praca wyjazd pwj gp cisowa kartuzy rezerwa podpowiedź szare kolory czcionka 20',
      s: ['<b>Usuwanie wiersza działa:</b> usunięty pojazd zostaje usunięty (także gdy jeździ w Pracy). Wraca sam dopiero wtedy, gdy POTEM zmienisz mu plan w Pracy albo lokalizację w PK+PH.',
        '<b>Późniejszy plan wygrywa:</b> wyczyściłeś pole PRACA, a potem zaplanowałeś pojazd w Pracy – Sytuacja pokaże pociąg. Przepisane z wczoraj „REZERWA” nie dokleja się do pociągu.',
        '<b>Numer wyjazdowy z każdej stacji:</b> gdy dzień zaczyna się wyjazdem (GP, Cisowa, Kartuzy…), w Sytuacji jest np. „556162 - 50214”, „556170 - 96553/2”, a położenie to stacja wyjazdu.',
        '<b>Bez szarych podpowiedzi w PRACA:</b> wczorajsze pociągi i PK nie przechodzą na szaro. EZT bez pociągów w Pracy – pole puste, położenie GDYNIA CIS.',
        '<b>Kolory idą za pojazdem:</b> przy naprawie przesuniętych wierszy i przy wklejaniu kolory trafiają do tego samego pojazdu co dane.',
        '<b>Czcionka 20</b> w kolumnie PRACA / USTERKA / REZERWA / PO – okienko rozmiaru pokazuje 20 przy każdym powiększeniu.'] },
    { g: 'Nowości', t: 'Łatka 10.14 – Sytuacja naprawiona: właściwe pojazdy, kopiowanie, prawy przycisk, kolory', ic: '🛠️', kw: 'sytuacja dubel przesunięcie sa133 029 030 sa138 005 kopiuj wklej inny dzień prawy przycisk zaznaczenie kolory służb paliwo praca',
      s: ['<b>Sytuacja sama się naprawia:</b> gdy wklejenie przesunęło numery (np. wiersz SA133 029 pokazywał SA136 013), program przenosi dane do właściwych pojazdów. Znikają duble (np. dwa SA138 005), wracają SA133 029 i 030, a pociągi i położenia z Pracy znów wchodzą.',
        '<b>Kopiowanie z innego dnia:</b> skopiuj wiersze np. z 14/15 i wklej w 17/18 – każdy pojazd dostaje swoje dane, nawet gdy kolejność wierszy jest inna.',
        '<b>Prawy przycisk jak w Excelu:</b> zaznaczasz myszą kilka komórek, klikasz prawym w zaznaczenie – zaznaczenie zostaje, „Kopiuj” kopiuje całość.',
        '<b>Kolory służb:</b> każda służba ma wyraźny, inny kolor (bez prawie czarnych) – w Pracy i w PALIWIE tak samo.',
        '<b>PRACA / USTERKA / REZERWA / PO</b> w Sytuacji – czcionka 20 w każdym wierszu.',
        '<b>Praca – pojazdy się zawijają:</b> gdy wpis się nie mieści (np. „1250+1367-OBA PK”), przechodzi do drugiej linii, a wiersz sam się powiększa – jak przy nazwiskach.'] },
    { g: 'Nowości', t: 'Łatka 10.13 – powiadomienia tylko o zmianach w Pracach', ic: '🔔', kw: 'powiadomienia podgląd dzwonek zmiany praca obiegi d c sytuacja pk+ph tylko',
      s: ['<b>Powiadomienia tylko z Prac:</b> w podglądzie powiadomienia (🔔) przychodzą wyłącznie o zmianach w Pracach z obiegami – D i C, w każdym miesiącu i roku.',
        'Zmiany w Sytuacji taborowej, PK+PH, Licznikach, Paliwie, Taborze i innych zakładkach nie dają powiadomień – dane i tak odświeżają się same.'] },
    { g: 'Nowości', t: 'Łatka 10.13 – Sytuacja: wygrywa to, co zrobione później; bez dubli; pojazdy po kolei', ic: '✨', kw: 'sytuacja plan praca 9400 90404 położenie władysławowo wpis ręczny później dubel pusty wiersz kolejność seria numer pk+ph tabor liczniki',
      s: ['<b>Plan z Pracy a wpis w Sytuacji – wygrywa to, co później:</b> wpisałeś (albo wkleiłeś) w Sytuacji np. 90404 i położenie, a potem w Pracy zaplanowałeś pojazd inaczej (np. 9400 we Władysławowie) – Sytuacja pokaże 9400 i WŁADYSŁAWOWO. Gdy wpiszesz coś ręcznie PO zaplanowaniu – zostaje Twój wpis.',
        '<b>Bez dubli z pustego wiersza:</b> gdy w pusty wiersz wpiszesz serię i numer pojazdu, który już jest (np. SA138 / 005), program łączy to w jeden wiersz – Twoje wpisy przechodzą do pojazdu. Stare duble znikają same. Pojazd, którego nie było widać, zostaje dodany.',
        '<b>Odstępy jak w Sytuacji:</b> numer pociągu i dopisek zawsze ze spacją, myślnikiem i spacją – np. „90404 - PH”, „90404 - PH + PK”, numer wyjazdowy z GP/Cisowej, potem „ - ” i numer handlowy. Bez względu na to, jak wpiszesz (90404-PH, 90404 -PH) – program pokaże równo.',
        '<b>Sytuacja – Delete i Backspace zawsze działają:</b> usuniesz numer pociągu z Pracy (np. „556328 - 96517/6”) i zostawisz dopisek – numer już nie wraca. Wróci tylko wtedy, gdy później zmienisz plan tego pojazdu w Pracy.',
        '<b>Pojazd wyłączony nie dostaje planu:</b> wyłączony decyzją UTK, wyłączony albo w naprawie (PK+PH → Lokalizacja) albo z dopiskiem „WYŁĄCZONY” w Sytuacji – nie dostaje z Pracy ani pociągu, ani położenia; stoi tam, gdzie stał (np. Chojnice). Krótki numer w Pracy (np. „4”) nigdy nie trafia w pojazd wyłączony.',
        '<b>Plan na dany dzień zmienia tylko ten dzień:</b> pojazd wpisany w Pracy na 18 uzupełnia Sytuację 17/18 – wcześniejsze dni (16/17 i starsze) zostają nietknięte. Sprawdzone na każdym obiegu D i C.',
        '<b>PALIWO – służba maszynisty:</b> wpisz maszynistę przy tankowaniu, a program sam znajdzie w Pracy JEGO służbę z tego dnia i godziny (np. 53) – także gdy w Pracy jest „52 / 53” z dwoma nazwiskami albo „53-NAZWISKO”, i gdy pojazd był zaplanowany w innej służbie. Kolor służby taki sam jak w Pracy. Służbę wpisaną ręcznie też widać w jej kolorze; Delete przywraca służbę z Pracy.',
        '<b>Jednakowa wielkość czcionki:</b> liczby wklejone z Excela (np. pomarańczowe „51”) mają teraz ten sam rozmiar co wpisane w programie („50”) – w Pracy i w każdej zakładce. Rozmiar wybrany ręcznie z menu (Narzędzia główne → rozmiar) dalej działa.',
        '<b>Pojazdy po kolei:</b> w PK+PH, Sytuacji, Licznikach i Taborze pojazdy stoją po kolei – seria, potem numer (SA136, SA137, SA138; 137-001 przed 137-006). Tak samo każdy pojazd dodany później.'] },
    { g: 'Nowości', t: 'Łatka 10.12 – „90404-PH”: numer pociągu z Pracy przed wpisem w Sytuacji; bez czerwonych ramek w Pracy', ic: '✨', kw: 'sytuacja praca usterka rezerwa ph przegląd hamulca numer pociągu dopisek 90404 ramka czerwona kontrola konflikt',
      s: ['<b>Numer pociągu przed wpisem:</b> gdy w Sytuacji w kolumnie PRACA / USTERKA / REZERWA jest wpis (np. „PH” – przegląd hamulca), a pojazd ma w Pracy pociąg nazajutrz (np. 90404), program pokazuje „90404-PH” – wpis zostaje, numer pociągu jest z przodu. Działa przy każdym wpisie, pojeździe i dniu.',
        'Gdy sam wpiszesz inny numer pociągu (np. „9999-PH”), Twój wpis wygrywa. Położenie dalej przychodzi z Pracy.',
        '<b>Kolory w Sytuacji:</b> data w kolumnie „P2” zawsze bordowa, w kolumnie „Mycie PUC4” zawsze jasnoniebieska (od 10.48) – w każdej komórce, na ekranie, w wydruku i w Excelu, także gdy wkleisz, skopiujesz dzień, wczytasz z Excela albo wybierzesz inny kolor czcionki.',
        '<b>Bez dubli:</b> ten sam pojazd jest w Sytuacji i w Licznikach tylko raz, nawet jeśli w taborze był zapisany dwa razy (np. „SA138-005” i „SA 138-5”). Zostaje wiersz z Twoimi wpisami.',
        '<b>Pojazd zawsze da się dodać do Sytuacji:</b> „＋ Dodaj wiersz” i wpisz np. 133-029 – jeśli pojazdu nie widać w tym dniu (z jakiegokolwiek powodu), program go dodaje i zostaje w kolejnych dniach.',
        '<b>PK+PH – zmiana lokalizacji „na stałe”:</b> np. Gdynia na stałe od 17 – usuwa stare wpisy Chojnic (i innych miejscowości) w kolejnych dniach, więc pojazd od razu wraca do Sytuacji.',
        '<b>Bez czerwonych ramek w Pracy:</b> ramki wokół komórek (pojazd w dwóch obiegach naraz, pojazd na PK / poza Gdynią) zniknęły. Te same ostrzeżenia są dalej w przycisku <b>⚠ Kontrola</b> u góry.'] },
    { g: 'Nowości', t: 'Łatka 10.11 – Sytuacja: plan z Pracy na jutro, pojazdy z Gdyni zawsze widoczne, wiersz wstawia się w miejscu', ic: '✨', kw: 'sytuacja plan praca jutro 90404 pociąg położenie pk+ph gdynia brak pojazdu 133-029 wstaw wiersz nad usunięty wraca',
      s: ['<b>Plan z Pracy na jutro zawsze w Sytuacji:</b> zaplanujesz pojazd w Pracy np. na 18 (np. 136-013 jako 90404) – Sytuacja 17/18 pokazuje numer pociągu i położenie. Stare wartości przepisane z poprzedniego dnia już tego nie blokują. Twój własny, inny wpis zawsze wygrywa.',
        '<b>Pojazd z Gdyni zawsze w Sytuacji:</b> pojazd, który według PK+PH jest w Gdyni (np. SA133-029, SA133-030), jest w Sytuacji. Wiersze usunięte wcześniej wróciły. Gdy usuniesz wiersz teraz, zostaje usunięty – dopóki nie zmienisz pojazdowi lokalizacji w PK+PH albo nie zaplanujesz go w Pracy.',
        '<b>Wstawianie wiersza w miejscu:</b> kliknij wiersz (np. SA133-013), Wstaw → Cały wiersz (albo Ctrl+Shift++), zostaw pole puste i OK – pusty wiersz pojawia się NAD klikniętym wierszem, nie na dole. Zostaje w tym miejscu w kolejnych dniach.'] },
    { g: 'Nowości', t: 'Łatka 10.10 – Sytuacja taborowa: druk z Excela jak z programu, PDF zawsze się otwiera, kopiowanie wierszy, brakujący pojazd', ic: '✨', kw: 'kopiuj wiersze ctrl+c ctrl+v dzień sa133 brak pojazdu dodaj wiersz excel wydruk druk pdf uszkodzony nie można otworzyć acrobat sytuacja taborowa arkusz druk 1:1 pobierz',
      s: ['<b>Excel:</b> pierwszy arkusz nazywa się <b>DRUK</b> i zawiera gotowe kartki A4, dokładnie takie jak wydruk z programu i PDF (te same czcionki, wielkości, kolory). Otwórz plik i wybierz Plik → Drukuj. Przy całym miesiącu każdy dzień jest na osobnej kartce.',
        'Dalsze arkusze (SYTUACJA…, LICZNIKI…) to dane do poprawiania i do ponownego wczytania do programu. Na dole kartki nie ma już dopisku z nazwą programu i datą.',
        '<b>PDF:</b> plik w wybranym miejscu nigdy nie jest pusty. Dopóki program go tworzy (cały miesiąc trwa około minuty), w środku jest napis „Ten plik jest jeszcze tworzony”. <b>Otwórz go, gdy w programie pojawi się napis „Zapisano PDF”.</b> Jeśli plik jest wtedy otwarty w Acrobacie, program zapisze go w folderze Pobrane.',
        '<b>Pojazd z Gdyni zawsze w Sytuacji:</b> jeśli wiersz pojazdu był kiedyś usunięty, a pojazd jeździ w Pracy w tym dniu albo następnym – wiersz wraca sam. Ręcznie: „＋ Dodaj wiersz” i wpisz np. <b>133-029</b>, <b>133 29</b> albo SA133-029 – program sam rozpozna pojazd z taboru.',
        '<b>Koniec okienka „Zapisać hasło?”:</b> przeglądarka nie pyta już o zapisywanie hasła przy kopiowaniu i wpisywaniu w Pracy (pole klucza PKP PLK w Ustawieniach nie jest już traktowane jak hasło).',
        '<b>Bez okienek o kopii zapasowej:</b> program nie wyświetla już przypomnienia „💾 Kopia do pliku”. Kopie robią się same w tle (kliknij na dole „Zapisano …” – lista kopii). Kopię do pliku zrobisz, kiedy chcesz: Ustawienia → 💾 Zapisz kopię do pliku.',
        '<b>Praca – jednostki czcionką Segoe UI 17 (od 10.67):</b> w komórkach, gdzie wpisujesz jednostki (dni robocze i nierobocze, każda Praca D i C, każdy miesiąc), tekst ma domyślnie Segoe UI 17 – na pasku Formatowanie widać „Segoe UI” i „17”. Chcesz większą – zaznacz komórki i wybierz rozmiar; ręczny rozmiar zawsze wygrywa. Długie wpisy (np. 3 jednostki) same się zmniejszają, żeby zmieściły się w komórce.',
        '<b>Plan z Pracy zawsze trafia do Sytuacji:</b> gdy zaplanujesz pojazd w Pracy na jutro (np. na 18), Sytuacja 17/18 sama pokazuje jego pierwszy pociąg i położenie – także wtedy, gdy zakładkę 17/18 założyłeś wcześniej. Numer i położenie przepisane z poprzedniego dnia („＋ Nowy dzień”) są tylko podpowiedzią i ustępują Pracy. To, co wpiszesz ręcznie w danym dniu, zawsze wygrywa.',
        '<b>Pusty wiersz do wpisania ręcznie:</b> „＋ Dodaj wiersz”, zostaw pole PUSTE i kliknij OK (albo prawy przycisk → „Wstaw pusty wiersz”). Pojawia się pusty wiersz w grupie, w której stoi kursor – wpisz Serię, Numer, Pracę, Położenie, Uwagi. Zostaje w kolejnych dniach; usuwanie: Ctrl+Delete, Ctrl+Z cofa.',
        '<b>Kopiowanie całych wierszy między dniami:</b> zaznacz wiersze w jednym dniu (np. 14/15), Ctrl+C, otwórz inny dzień (np. 17/18), kliknij dowolną komórkę i Ctrl+V. Każdy wiersz trafia do <b>tego samego pojazdu</b> (seria + numer), nawet gdy kolejność wierszy jest inna albo w zaznaczeniu jest pasek grupy. Działa w Sytuacji i Licznikach, w każdym miesiącu i roku.'] },
    { g: 'Nowości', t: 'Łatka 10.9 – kopiowanie kilku X naraz, „51-Nazwisko”, wyraźne kolory służb', ic: '✨', kw: 'kopiuj wklej ctrl+c ctrl+v x kilka komórek służba 51 maszynista wyjątek kolor służby dniówka nocka kolory zlewają',
      s: ['<b>Kilka X naraz:</b> zaznacz myszą kilka „X” (w wierszu albo blok), Ctrl+C, kliknij miejsce docelowe, Ctrl+V – wklejają się wszystkie. Szare „X” z dni, w których kurs nie kursuje, nie są wklejane.',
        '<b>Inny maszynista w jednym kursie:</b> w kolumnie Maszynista wpisz np. <b>51-Kowalski</b> (numer służby, kreska, nazwisko). Zmienia się <b>tylko ten kurs</b> (np. 90305 albo zjazd na GP) – reszta służby zostaje. Nazwisko jest w <b>kolorze służby 51</b>, a godziny liczą się do służby 51.',
        '<b>Kolory służb:</b> każdy numer ma swój stały, niepowtarzalny kolor, a kolejne numery (np. 206 i 207) mają kolory maksymalnie różne. <b>Dniówki</b> mają kolory ciemne, głębokie, <b>nocki</b> – jasne, żywe. Działa w każdej Pracy, miesiącu i roku. Własny kolor z Ustawień ma pierwszeństwo.',
        '<b>Wczytaj z Excela – hala:</b> wiersz hali (scalona komórka, np. „SA138-002 - PK”) wczytuje się jako jeden tekst, a nie w każdej kolumnie osobno.'] },
    { g: 'Nowości', t: 'Łatka 10.9 – dopisek „0 km” przy jednostce w Pracy liczy km od nowa', ic: '✨', kw: 'km dopisek 0 km zero kilometry ręcznie praca jednostka ezt 2233 km od pk licznik od zera kilometrów',
      s: ['Przykład: EN57AL 2233 wyjechała dziś po PK. W Pracy (D albo C) w jej kursie wpisz <b>2233-0 km</b> (albo „2233 - 0 km”, „2233-0 kilometrów”).',
        'Program od tego kursu liczy <b>km od PK od zera</b>: do 0 dolicza km tego i kolejnych kursów jednostki w tym dniu, a potem dalej dzień po dniu.',
        'Można wpisać każdą liczbę, np. <b>2233-1 250 km</b> – wtedy liczy od 1 250 km. W składzie (np. 2208+2233-0 km) dopisek dotyczy jednostki tuż przed nim.',
        'Działa w każdej Pracy – D, C, w każdym miesiącu i roku, także w nowych zakładkach. Widać to w PK+PH (km od PK) i w żółtym wierszu „stan na koniec dnia”.',
        'Usuniesz dopisek – program znowu liczy sam. Ręczny wpis w żółtym wierszu albo w PK+PH ma pierwszeństwo.'] },
    { g: 'Nowości', t: 'Łatka 10.8 – przegląd przesunięty na następny dzień (PH, P1)', ic: '✨', kw: 'ph p1 pk przesunięcie 8 doba 7 doba przegląd hamulca jutro prognoza następny cykl ręcznie',
      s: ['Przykład: SA133-029 ma dziś 7. dobę PH, ale nie zjedzie – zjedzie jutro. Wpisz <b>PH w jutrzejszym dniu</b> (możesz już dziś, z wyprzedzeniem).',
        'Program od razu: <b>znika</b> stara prognoza „PH?” z dzisiaj, a następne PH liczy <b>od jutra + 7 dób</b>.',
        'Tak samo P1/PK w autobusach (np. SA138 zjechał wieczorem w 6. dniu, przegląd zrobiony 7. dnia – wpisz P1 w 7. dniu, następny = 7. dzień + 6 dni).',
        'Jeśli wpiszesz przegląd dużo później niż pozwala termin, program dalej pokaże ostrzeżenie „po terminie” – przesunięcie działa tylko o dzień (albo w tolerancji).'] },
    { g: 'Nowości', t: 'Klucz PKP PLK – skąd go wziąć (krok po kroku)', ic: '🔑', kw: 'klucz pkp plk skąd wziąć zdobyć rejestracja formularz api otwarte dane opóźnienia mail',
      s: ['Klucz jest <b>darmowy</b>. Wydaje go PKP PLK w programie „API Otwarte Dane”.',
        '<b>1.</b> W przeglądarce wejdź na stronę <b>pdp-api.plk-sa.pl</b> (link jest też na plk-sa.pl → Nasze otoczenie → API Otwarte Dane).',
        '<b>2.</b> Wypełnij tam <b>formularz rejestracji</b> (najlepiej służbowym e-mailem) i wyślij.',
        '<b>3.</b> Odbierz e-mail od PKP PLK (sprawdź też folder Spam). W mailu jest <b>klucz</b> – długi ciąg znaków.',
        '<b>4.</b> W programie: <b>Ustawienia</b> → karta <b>Opóźnienia PKP PLK</b> → wklej klucz → <b>Zapisz klucz</b> → <b>🔌 Sprawdź klucz</b>.',
        '<b>5.</b> Gotowe: na mapie pojawią się opóźnienia z PKP PLK. Klucz zostaje tylko w tej przeglądarce – na innym komputerze wklej go jeszcze raz.',
        '<b>Ważne:</b> klucza nie wysyłaj nikomu i nie wklejaj go w czat ani do plików – tylko w Ustawieniach programu.'] },
    { g: 'Nowości', t: 'Łatka 10.7 – wydruk z programu = PDF = Excel (1:1, cała kartka)', ic: '✨', kw: 'wydruk pdf excel identyczny 1:1 cała kartka a4 sytuacja liczniki pobierz drukuj',
      s: ['<b>Jeden wygląd wszędzie:</b> Sytuacja taborowa i Liczniki drukują się <b>dosłownie tak samo</b> – z programu (🖨 Drukuj), z pobranego PDF i z pobranego Excela. Te same kreski, kolory, czcionki, herb, na <b>całą kartkę A4</b> – w każdym dniu, miesiącu i roku, przy każdej liczbie pojazdów (także w sezonie z wagonami).',
        '<b>Excel:</b> po lewej są dane (można je poprawiać i wczytać z powrotem do programu), a do druku Excel bierze gotową kartkę A4 – tę samą co PDF. Drukuj normalnie: Plik → Drukuj.',
        'Jeśli zmienisz dane w samym Excelu, kartka do druku się nie zmieni – wczytaj plik do programu i pobierz/wydrukuj jeszcze raz.'] },
    { g: 'Nowości', t: 'Łatka 10.6 – wagony rowerowe: pełny numer w Sytuacji, równe kreski na wydruku', ic: '✨', kw: 'wagon rowerowy 120a seria pełny numer 50 51 21-18 sytuacja taborowa',
      s: ['<b>Wagony rowerowe w Sytuacji taborowej:</b> w kolumnie <b>Seria</b> jest teraz pełny numer wagonu z tabeli (np. <b>50 51 21-18</b>), a w kolumnie <b>Numer</b> końcówka z cyfrą kontrolną (np. <b>045-7</b>). Tak samo na wydruku.', '<b>Wydruk Sytuacji:</b> kreska nad nagłówkiem każdej grupy (hybrydy, SA, wagony, I/II/III rzut hali) jest tak samo gruba jak kreska pod nim – w każdym dniu, miesiącu i roku.'] },
    { g: 'Nowości', t: 'Łatka 10.5 – wiersze i komórki bez limitu (jak w Excelu)', ic: '✨', kw: 'wiersze komórki bez limitu nieskończenie wstaw wiersz wstaw komórki przesuń w dół paliwo hala sezon',
      s: ['<b>Bez limitu:</b> w każdej zakładce (Praca, PALIWO, Sytuacja z halą, Liczniki, PK+PH, Oznaczenia, Parametry i każdej nowej) można dodać dowolnie dużo wierszy – każdego miesiąca i roku. W sezonie wpisuj paliwo ile trzeba.',
        '<b>Kilka wierszy naraz:</b> zaznacz np. 5 wierszy → prawy przycisk albo Narzędzia główne → Wstaw → <b>Wstaw wiersze arkusza</b> – wstawi się 5 pustych wierszy.',
        '<b>Wstaw komórki (przesuń w dół):</b> nic nie wypada – arkusz sam się wydłuża o nowe wiersze. Gdzie wierszy dodać się nie da, program odmówi i nic nie zmieni (jak Excel). Ctrl+Z cofa.'] },
    { g: 'Nowości', t: 'Łatka 10.4 – telefon, nazwy stacji, wygląd i wydruk Sytuacji, wagony', ic: '✨', kw: 'telefon menu ☰ zegar sytuacja wiersze niskie stacja gp gdynia postojowa post cisowa cis cisowa postojowa go gdynia główna pk godz seria p2 mycie uwagi czcionka',
      s: ['<b>Telefon – ☰ Menu:</b> u góry jest przycisk <b>☰ Menu</b>. Są w nim wszystkie zakładki (Praca, Mapa 3D, Tabor, Ustawienia…), „Na żywo” i „w ruchu teraz”. Zegar na telefonie pokazuje samą godzinę i minuty, np. 14:52.',
        '<b>Telefon – Sytuacja:</b> wiersze są niskie, bo długie uwagi mają szerszą kolumnę (przesuń palcem w bok). Na komputerze Sytuacja bez zmian.',
        '<b>Jedna stacja – kilka nazw:</b> program wie, że to to samo miejsce: <b>GP</b> = Gdynia Postojowa = Gdynia Post.; <b>Cisowa</b> = Gdynia Cisowa = Gdynia Cis. = Gdynia Cisowa Postojowa = Cisowa Postojowa; <b>GO</b> = Gdynia Główna = Gdynia Gł. Wpisz jak wolisz – Twoje wpisy się nie zmieniają.',
        '<b>Sytuacja taborowa – nowy stały wygląd:</b> czcionki bez zmian (jak zawsze), zmieniły się tylko <b>szerokości kolumn</b>: Seria, „PK” Godz., P2, Mycie i Położenie są węższe (P2 i Mycie tej samej szerokości), a <b>PRACA / USTERKA</b> i <b>UWAGI</b> – szersze. Wydruk A4 – jedna kartka. To jest teraz wygląd domyślny – zmienia się tylko na Twoją prośbę.',
        '<b>Wydruk Sytuacji:</b> pod ostatnim pojazdem każdej grupy (EZT, hybrydy, SA, wagony) jest kreska zamykająca – także w grupach, które dojdą później.',
        '<b>Wagony rowerowe 120A:</b> mają własną grupę „WAGONY ROWEROWE – 120A” po SA (własne Lp, kreska zamykająca). Wagon pokazuje się w Sytuacji i Licznikach Gdyni <b>dopiero, gdy w PK+PH wpiszesz mu lokalizację Gdynia</b> (od–do). Bez tego wpisu albo z lokalizacją Chojnice – nie wyświetla się (tak jak szynobusy w Chojnicach). Numer wagonu z cyfrą kontrolną, np. <b>005-3</b>.'] },
    { g: 'Nowości', t: 'Łatka 10.3 – 5 ułatwień (Szukaj, formuły, pytania, menu, miesiąc)', ic: '✨', kw: 'szukaj ctrl+f cały miesiąc druga praca formuły adresy wstaw wiersz usuń wiersz przesunięcie okna pytań przyciski usuń nie zostaw menu prawy przycisk więcej poleceń rok miesiąc klawiatura strzałki',
      s: ['<b>Szukaj (Ctrl+F):</b> okienko stoi pod paskiem – nie zasłania „Aa Formatowanie”. Gdy to samo jest w drugiej Pracy tego miesiąca (D albo C), obok liczby wyników pojawia się np. „też w: GRUDZIEŃ w (C) (3)” – kliknij, a program tam przejdzie i pokaże pierwszy wynik.',
        '<b>Formuły:</b> gdy wstawisz albo usuniesz wiersze, adresy w formułach <b>same się przesuwają</b> (jak w Excelu), np. =A5+A6 po wstawieniu wiersza nad nimi zmieni się na =A6+A7. Działa w każdej zakładce.',
        '<b>Okna pytań:</b> przyciski mówią, co zrobią – np. <b>Usuń</b> / <b>Nie, zostaw</b>, <b>Przywróć</b>, <b>Utwórz</b> – zamiast samego „OK / Anuluj”.',
        '<b>Prawy przycisk w Pracy:</b> w trybie prostym menu jest krótkie – najczęstsze polecenia, reszta pod <b>⋯ Więcej poleceń</b>. Ten sam skrót klawiszowy nie powtarza się. Ikony na górnym pasku menu mają podpisy (Tło, Ramka, Malarz).',
        '<b>Rok i miesiąc u góry:</b> przyciski są większe. Po kliknięciu lista od razu reaguje na klawiaturę: <b>strzałki</b> – wybór miesiąca, <b>Enter</b> – otwórz, <b>Esc</b> – zamknij.'] },
    { g: 'Nowości', t: 'Łatka 10.2 – 10 ułatwień', ic: '✨', kw: 'kontrola liczba błędów brak pojazdu liczniki mniejszy większy ostrzeżenie kopie zapasowe paliwo usuń tankowanie tabor klawiatura tab mapa teraz godzina alt+= autosumowanie rodzaj pociągu roj rom pwj pwm',
      s: ['<b>Kontrola:</b> przy przycisku i w panelu jest teraz <b>ta sama liczba</b> (błędy + ostrzeżenia). „Brak przydzielonego pojazdu” pokazuje się <b>raz na obieg</b>, z liczbą dni (np. „– 5 dni”).',
        '<b>Kontrola – rodzaj pociągu:</b> gdy przy <b>ROJ / PWJ</b> (EZT) stoi szynobus SA albo przy <b>ROM / PWM</b> (szynobus) stoi EZT – pojawia się informacja „sprawdź”. Hybryda pasuje do obu. Nic się samo nie zmienia.',
        '<b>Liczniki:</b> gdy wpiszesz stan <b>mniejszy niż poprzednio</b> albo <b>podejrzanie duży</b> (więcej niż ok. 2500 km / 40 motogodzin na dzień) – wyskoczy żółte „⚠ Sprawdź licznik”. Wpis zostaje – Ty decydujesz.',
        '<b>PALIWO:</b> przycisk <b>🗑 Usuń tankowanie</b> stoi zaraz przy tytule – nic go nie zasłania, także na mniejszym ekranie.',
        '<b>Kopie zapasowe:</b> wszędzie ta sama nazwa „Kopie zapasowe”. Kopia co godzinę ma w opisie <b>ostatnią zmianę</b> – łatwiej znaleźć właściwą.',
        '<b>Tabor:</b> kafelki wybierzesz też klawiszem <b>Tab</b> i strzałkami – wybrany ma niebieską obwódkę, <b>Enter</b> otwiera kartę pojazdu.',
        '<b>Mapa 3D:</b> po kliknięciu <b>● teraz</b> pole godziny pokazuje aktualną godzinę i dzisiejszą datę.',
        '<b>Alt+=</b> w Pracy = <b>Autosumowanie</b> zaznaczenia (jak w Excelu). Czcionka: <b>Alt++</b> większa, <b>Alt+−</b> mniejsza.',
        'Samouczek: czcionki Sytuacji w prostej tabeli, „👉 Pokaż mi” przy Mapie 3D wskazuje mapę.'] },
    { g: 'Nowości', t: 'Drobne ułatwienia (Łatka 10.1)', ic: '✨', kw: 'zmiany parametrów ezt nazwa zakładki pomoc słowniczek przyciski powiększenie',
      s: ['Zakładka <b>PARAMETRY EZT</b> nazywa się teraz <b>ZMIANY PARAMETRÓW EZT</b> – żeby nie myliła się z PARAMETRY TABORU. Dane bez zmian.',
        '<b>❓ Pomoc</b> otwiera się od góry – od razu widać pierwsze pytania.',
        'Przyciski powiększenia (− / +) na dole są większe.',
        '<b>Słowniczek</b> ma nowe hasła: PWM, ROM, PK+PM (to nie PK+PH!), PUC4, skróty miejscowości (BYD, TOR), X.'] },
    { g: 'Nowości', t: 'Pojazd jedzie na naprawę (Bydgoszcz, Toruń, Emilianowo…) – Sytuacja i PK+PH same się zgadzają', ic: '📍', kw: 'naprawa bydgoszcz emilianowo toruń toczenie zestawów lokalizacja położenie wyjazd inna miejscowość pk+ph sytuacja ezt hybryda autobus wraca',
      s: ['Dotyczy <b>każdego pojazdu</b>: EZT, hybrydy i autobusu szynowego. Pojazd na naprawie <b>nie znika</b> z Sytuacji – zostaje, tylko zmienia się jego położenie.',
        '<b>Sposób 1 – w PK+PH:</b> kliknij kolumnę <b>Lokalizacja</b> przy pojeździe → <b>Inna…</b> → wpisz miejscowość (np. Bydgoszcz) → wybierz dni <b>od</b> i <b>do</b> → <b>Zapisz</b>.',
        'Od tego dnia w Sytuacji w polu <b>Położenie</b> samo pojawi się „BYDGOSZCZ”. Ty dopisujesz tylko w Uwagach, po co pojechał (np. toczenie zestawów, silnik).',
        '<b>Sposób 2 – w Sytuacji:</b> w polu <b>Położenie</b> wpisz np. „TORUŃ – NAPRAWA SILNIKA” albo „BYDGOSZCZ EMILIANOWO”. Sytuację robisz z dnia na dzień (np. 15/16), więc PK+PH pokaże Toruń <b>od następnego dnia</b> (16-go) – sam.',
        'Zwykłe stacje postoju (Słupsk, Malbork, Smętowo, Cisowa, Gdynia) <b>nie</b> zmieniają lokalizacji – to normalny nocleg pojazdu.',
        'Powrót: gdy pojazd znowu jeździ w Pracy albo w PK+PH ustawisz Gdynię – wraca do Gdyni. <b>Ręczna zmiana w PK+PH zawsze wygrywa.</b>',
        'To samo położenie widać w Sytuacji, PK+PH, Licznikach i Paliwie – wszystkie zakładki czytają to samo miejsce.'] },
    { g: 'Nowości', t: 'Autobus do Chojnic: oddanie czy naprawa w PRS Chojnice', ic: '🔧', kw: 'chojnice oddanie naprawa prs chojnice autobus szynowy przekładnia silnik znika sytuacja pk+ph lokalizacja',
      s: ['W PK+PH kliknij <b>Lokalizacja</b> przy autobusie → <b>Chojnice</b>. Program zapyta:',
        '<b>🔄 Oddanie do PRS Chojnice</b> – autobus jeździ u nich, więc <b>znika z naszej Sytuacji</b> (jak dotąd).',
        '<b>🔧 Naprawa w PRS Chojnice</b> – np. wymiana przekładni czy silnika, autobus <b>wróci do nas</b>, więc <b>zostaje w Sytuacji</b> z położeniem „NAPRAWA W PRS CHOJNICE”.',
        'Wybierz dni od–do i <b>Zapisz</b>. Po tych dniach pojazd sam wraca do Gdyni.',
        'W Sytuacji możesz też wpisać „CHOJNICE – NAPRAWA” – PK+PH od następnego dnia pokaże naprawę w PRS Chojnice. Samo „CHOJNICE” (oddanie) ustawia się tylko w PK+PH.',
        'Zespoły elektryczne (EZT) i hybrydy nigdy nie znikają z Sytuacji.'] },
    { g: 'Nowości', t: 'Skróty miejscowości (BYD, TOR, CH…)', ic: '🏷️', kw: 'skrót miejscowości skróty lokalizacja kalendarz pk+ph byd tor ch bydgoszcz toruń',
      s: ['Każda miejscowość ma swój <b>skrót</b> – tak jak <b>CH</b> = Chojnice. Np. <b>BYD</b> = Bydgoszcz, <b>TOR</b> = Toruń.',
        'Skrót widać w kalendarzu PK+PH w każdym dniu, gdy pojazd jest w tej miejscowości.',
        'Program sam podpowiada skrót, gdy wpisujesz nową miejscowość (PK+PH → Lokalizacja → Inna…). Możesz go zmienić w okienku obok nazwy (2–5 liter).',
        'Raz wpisana miejscowość zostaje zapamiętana na zawsze – następnym razem wybierzesz ją z listy.'] },
    { g: 'Nowości', t: 'Nowy pojazd z innego zakładu (np. EN57-1990) – dodaj raz, jest wszędzie', ic: '🚆', kw: 'nowy pojazd dodaj pojazd jednostka z innego zakładu przekazanie en57 sa hybryda dodaj wiersz pk+ph sytuacja kolejność sortowanie',
      s: ['Możesz dodać pojazd w <b>Sytuacji</b> (przycisk <b>＋ Dodaj wiersz</b>) albo w <b>PK+PH</b> (przycisk <b>＋ Dodaj pojazd</b>) – obojętnie gdzie.',
        'Wpisz serię i numer, np. <b>EN57-1990</b>, i naciśnij Enter.',
        'Pojazd sam pojawi się w <b>PK+PH, Sytuacji, Licznikach, Taborze i Pracy</b> (autobusy i hybrydy też w Paliwie).',
        'Staje na <b>swoim miejscu</b>: EN57-1990 na końcu EN57 (przed EN57AP), SA133-012 między SA133-005 a SA133-025. Nowa seria trafia na koniec swojej grupy (EZT / hybrydy / autobusy).',
        'Cykl przeglądów dobiera się sam wg serii. Ostatnie P1 / P2 wpisz ręcznie w PK+PH.',
        'Do Liczników pojazd wchodzi od najbliższej nocy. Pomyłka? Ctrl+Z cofa.'] },
    { g: 'Nowości', t: 'PALIWO: program pilnuje wpisów', ic: '⛽', kw: 'paliwo godzina litry błąd zbiornik przełom miesiąca 24 godziny wpis',
      s: ['Godzinę możesz wpisać skrótem: „7:5” → <b>07:05</b>. Zła godzina (np. 25:00) – program powie i nie zapisze.',
        'Litry muszą być liczbą. Za dużo jak na zbiornik danego pojazdu – dostaniesz ostrzeżenie.',
        'Tankowanie po północy z poprzedniego dnia samo przechodzi na kolejny dzień, także na 1. dzień następnego miesiąca.',
        'Nazwisko dyspozytora samo zamienia się na wielkie litery.'] },
    { g: 'Nowości', t: 'Usuwanie bezpieczniejsze: „Nie usuwaj” jest domyślne', ic: '🛡️', kw: 'usuwanie usuń zakładkę nie usuwaj enter potwierdzenie kopia',
      s: ['Gdy coś usuwasz (wiersze, dni, zakładkę), okienko ma podświetlony przycisk <b>Nie usuwaj</b>. Enter = nic nie usuwa.',
        'Żeby usunąć, kliknij czerwony <b>🗑 Usuń</b>.',
        'Przed usunięciem zakładki Pracy program robi kopię zapasową (⋯ Więcej → Kopie zapasowe).'] },
    { g: 'Nowości', t: 'Excel i wydruk wyglądają jak w programie', ic: '🖨️', kw: 'excel wydruk drukuj liczby tytuł poziomo kolory',
      s: ['W pliku Excel liczby są prawdziwymi liczbami (można je sumować), tytuł jest czysty, szerokie arkusze drukują się poziomo.',
        'Wydruk każdej zakładki ma te same kolory, pogrubienia i kreski co na ekranie.'] },
    { g: 'Nowości', t: 'Klawisze: F9, Ctrl+K i komunikaty', ic: '⌨️', kw: 'f9 shift f9 ctrl k alt strzałka komunikaty toasty skróty',
      s: ['<b>F9</b> = Jutro. Przeliczenie formuł to teraz <b>Shift+F9</b>.',
        '<b>Ctrl+K</b> zawsze otwiera wyszukiwarkę poleceń.',
        'Kursy przesuwasz w menu prawego przycisku: „Przesuń kurs w górę / w dół”.',
        'Komunikaty na dole ekranu wiszą dłużej i nie zasłaniają kliknięć.',
        'W <b>⋯ Więcej</b> na każdej zakładce są te same rzeczy: Znajdź, Drukuj, Zapisz do Excela, Kopie zapasowe, Skróty.'] },
    { g: 'Nowości', t: 'PK+PH: pilnowanie licznika i lokalizacji', ic: '🔢', kw: 'pk+ph licznik mniejszy lokalizacja ostrzeżenie km nie liczone p1 8 dni',
      s: ['Licznik mniejszy niż poprzedni – program ostrzeże.',
        'Nieznana lokalizacja wpisana z klawiatury – ostrzeżenie, nic nie zapisze.',
        'EN57: P1 co <b>8 dni licząc dzień przeglądu</b> (P1 16-go → najpóźniej 23-go) albo 1 700 km.',
        'Gdy „Wyliczanie km EZT” jest wyłączone, zobaczysz napis „km: nie liczone”.'] },
    { g: 'Nowości', t: 'PALIWO: gruba kreska przy zmianie dyspozytora', ic: '⛽', kw: 'paliwo kreska linia zmiana dyspozytora oddzielenie zmiana zmiany noc dniówka 24 godziny',
      s: ['W zakładce <b>PALIWO</b> program sam rysuje <b>grubą czarną kreskę</b> tam, gdzie zaczyna wpisywać inny dyspozytor.',
        'Przykład: nocka od 19:00 do 7:00 – wszystkie tankowania jednej osoby są razem. Pierwsze tankowanie następnej osoby (np. o 7:01) ma kreskę nad sobą.',
        'Liczy się tylko <b>nazwisko</b>, nie godziny: czy zmiana trwa 12, 24 czy 48 godzin – tankowania tej samej osoby idą jednym ciągiem, kreska staje dopiero przy innym nazwisku.',
        'Nazwisko wpisane małymi literami albo bez polskich liter (np. „Gorski”) to ta sama osoba. Tankowanie dopisane później samo staje na swoje miejsce wg godziny.',
        'Gdy posortujesz tabelę po innej kolumnie (np. po pojeździe), kreski chowają się, żeby nie myliły; wracają po wyłączeniu sortowania.',
        'Nic nie musisz robić – wystarczy wpisywać swoje nazwisko w kolumnie <b>DYSPOZYTOR</b>. Puste pole nie przerywa ciągu.',
        'Kreska jest też na wydruku i w pliku Excel.'],
      show: { view: 'grid', tab: 'f', sel: '#sheethost' } },
    { g: 'Nowości', t: 'Bezpieczniejsze usuwanie i czyszczenie w Pracy', show: { view: 'grid', tab: 'p', sel: '#gridwrap' }, ic: '🛡️', kw: 'usuwanie wiersza kolumny pytanie potwierdzenie ctrl minus delete czyszczenie przypadkiem skasowane',
      s: ['Program <b>zawsze pyta</b>, zanim usunie wiersz z obiegu (Ctrl + minus albo menu prawego przycisku) – także gdy to tylko jeden wiersz.',
        'Tak samo pyta przed usunięciem <b>kolumny z dniem</b>.',
        'Gdy zaznaczysz bardzo dużo wypełnionych komórek (ponad 200) i naciśniesz <b>Delete</b>, program zapyta, czy na pewno wyczyścić.',
        'Pomyłkę zawsze cofniesz klawiszami <b>Ctrl + Z</b>.'],
    },
    { g: 'Nowości', t: 'Podgląd naprawdę tylko do oglądania', ic: '👁️', kw: 'podgląd tylko do odczytu zmiana danych cofnij ctrl z zerówka nic nie zmienia',
      s: ['W trybie <b>podglądu</b> nie da się już niczego zmienić – nawet skrótami (Ctrl + Z, Ctrl + 0, polskie litery z prawym Alt).',
        'Jeśli chcesz coś wpisać, potrzebny jest link do <b>edycji</b>.'] },
    { g: 'Nowości', t: 'Cofanie (Ctrl + Z) nie kasuje wpisów innego dyspozytora', ic: '↩️', kw: 'cofnij ctrl z praca na żywo inny dyspozytor wpis zniknął nadpisał',
      s: ['Przy pracy na żywo kilku osób: gdy cofasz swój wpis (Ctrl + Z), a w tej samej komórce w międzyczasie coś wpisał <b>inny dyspozytor</b>, program <b>zostawia jego wpis</b>.',
        'Na dole pojawi się wtedy żółta informacja, ile takich komórek zostawiono.'] },
    { g: 'Nowości', t: 'Literówka w dacie nie tworzy dziesiątek miesięcy', ic: '📅', kw: 'data literówka miesiące same się tworzą zakładki rok 2099 przyszłość',
      s: ['Gdy przez pomyłkę wpiszesz datę daleko w przyszłości (np. rok 2099), program <b>nie tworzy</b> już sam zakładek na wszystkie miesiące po drodze.',
        'Sam przygotowuje tylko bieżący i <b>następny</b> miesiąc. Dalsze miesiące dodajesz jak dotąd, w wyborze miesiąca na górze.'] },
    { g: 'Nowości', t: 'Nocki: pewniejsze pytanie o drugą nockę', ic: '🌙', kw: 'nocka druga nocka pytanie ctrl enter maszynista służba podział',
      s: ['Pytanie o drugą nockę <b>czeka na Twoją odpowiedź</b> tak długo, jak trzeba (wcześniej znikało po 30 sekundach).',
        'Zasada nocek działa też przy wpisie przez <b>Ctrl + Enter</b> (wpis do wielu komórek naraz).',
        'Przeciąganie maszynisty uchwytem w dół nie przepisuje go już do <b>drugiej części nocki</b> tej samej służby – program to wyjaśni na dole ekranu.'] },
    { g: 'Nowości', t: 'Szybsze i pewniejsze wpisywanie w Pracy', show: { view: 'grid', tab: 'p', sel: '#gridwrap' }, ic: '⚡', kw: 'szybkość wpisywanie przycisk kliknięcie w trakcie wpisu zgubiony wpis km liczba suma',
      s: ['Wpis w komórce zapisuje się szybciej, także w pełnym miesiącu.',
        'Gdy w trakcie pisania klikniesz przycisk na górze (np. inną zakładkę), program <b>najpierw zapisze</b> to, co wpisałeś – nic nie ginie.',
        'W kolumnie <b>km</b> przy poprawianiu widać pełną liczbę (np. 123,5). Jeśli wpiszesz tam coś, co nie jest liczbą, program ostrzeże i nic nie zapisze (wcześniej po cichu wpisywał 0).',
        'Suma km na dolnym pasku nie liczy już <b>przekreślonych</b> kursów.',
        'Powiadomienia o zmianach w Pracy podają teraz także <b>rok</b> (np. „Praca styczeń 2027”).'],
    },
    { g: 'Nowości', t: 'Samouczek od A do Z – pytaj własnymi słowami', ic: '📖', kw: 'samouczek pomoc pytanie szukaj własnymi słowami nowe rozdziały słowniczek',
      s: ['Samouczek opisuje teraz cały program od A do Z: każdy ekran, przycisk i skrót, prostymi słowami.',
        'W polu wyszukiwania na górze samouczka (z lupką 🔎) wpisz pytanie tak, jak mówisz, np. <b>jak wydrukować sytuację</b> albo <b>nie wiem jak dodać pojazd</b>.',
        'Program od razu otworzy <b>najlepszą odpowiedź</b> krok po kroku. Niżej są inne pasujące rozdziały.',
        'Działa też bez polskich liter i z literówkami (np. „drukowac sytuacje”).',
        'Nowe działy: <b>Klawiatura i mysz</b>, <b>Słowniczek od A do Z</b>, więcej rozdziałów o Pracy, Sytuacji, Ustawieniach i o tym, co robić, gdy coś pójdzie nie tak.',
        'Dla początkujących: jak otworzyć program, co to jest komórka, przewijanie tabeli, polskie litery, gdzie są klawisze, za małe napisy, zniknięte dane, wydruk.'],
      show: { view: 'grid', sel: 'body', text: 'Samouczek' } });
} catch (e) { console.warn('agU TUT', e); }
