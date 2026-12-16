// Samouczek: pytania własnymi słowami → najlepsza odpowiedź (oczekiwany fragment tytułu)
const { chromium } = require('playwright');
const Q = [
 ['jak wydrukować sytuację', /drukow|Wydrukować/i], ['drukowac sytuacje', /drukow|Wydrukować/i], ['nie wiem jak dodać nowy pojazd', /nowy pojazd/i],
 ['cofnąć pomyłkę', /Cofnąć|złe miejsce/i], ['jak cofnac', /Cofnąć|złe miejsce/i], ['wpisać pojazd do pociągu', /Wpisać pojazd/i],
 ['tankowanie', /PALIWO|tankowanie/i], ['paliwo', /PALIWO|paliwo/i], ['jak zmienić miesiąc', /miesiąc/i], ['styczeń 2027', /miesiąc|rok/i],
 ['gdzie jest kopia zapasowa', /Kopie zapasowe|kopi/i], ['pendrive', /pendrive/i], ['maszynista', /Maszynista|maszynist/i],
 ['druga nocka', /nock/i], ['205 nocka', /nock/i], ['skróty klawiszowe', /skrót/i], ['podgląd dla naczelnika', /Podgląd|podgląd/i],
 ['telefon', /telefon/i], ['mapa sterowanie', /Mapa 3D/i], ['pogoda', /Pogoda/i], ['kolor służby', /kolor/i],
 ['zapisać do excela', /Excel/i], ['przegląd p1', /przegląd|PK\+PH/i], ['co znaczy PWJ', /Słowniczek/i], ['słowniczek', /Słowniczek/i],
 ['większe litery', /napisy|Większe/i], ['program sie zawiesil', /nie reaguje/i], ['brak prądu', /prąd/i], ['nie widze zakladki', /zakładk/i],
 ['zaznaczyć cały dzień', /Zaznaczyć/i], ['kopiuj wklej', /Kopiuj/i], ['wypelnic w dol', /Wypełn/i], ['notatka', /Notatka/i],
 ['zmienić godzinę odjazdu', /Edycja rozkładu/i], ['lokomotywa skład dwa pojazdy', /Skład|pojazd/i], ['liczniki km', /Liczniki|licznik/i],
 ['szare podpowiedzi', /szare|podpowied/i], ['nowa wersja', /wersj/i], ['usunąć zakładkę', /zakładk/i], ['dyspozytor kolor', /dyspozytor/i],
 ['kontrola błędów', /Kontrola/i], ['jak wpisać ą ę', /Polskie litery/i], ['polskie znaki', /Polskie litery/i], ['przesunąć tabelę w bok', /Przewijanie/i], ['zniknęły dane', /Zniknęły|Kopie/i], ['za małe literki', /za małe|napisy/i], ['jak włączyć program', /otworzyć program|Ikonka/i], ['hasło', /Bezpieczeństwo/i], ['co to jest komórka', /Komórka/i], ['gdzie jest ctrl', /klawisze Ctrl/i], ['wydruk ucięty', /Wydruk wychodzi/i], ['jutro', /Jutro|jutro/i], ['import rozkładu', /rozkład/i], ['znajdź pociąg', /Znaleźć|Przejść/i],
];
(async () => { const b = await chromium.launch(); const pg = await b.newPage({ viewport: { width: 1366, height: 768 } }); const errs = []; pg.on('pageerror', e => errs.push(e.message));
 await pg.route(/open-meteo|firebase/, r => r.abort()); await pg.goto('file://' + process.argv[2]); await pg.waitForTimeout(2500);
 let bad = 0; await pg.evaluate(() => tutOpen()); await pg.waitForTimeout(300);
 for (const [q, re] of Q) { await pg.fill('.tutq', q); await pg.waitForTimeout(250);
   const r = await pg.evaluate(() => ({ best: (document.querySelector('.tutlist .tutit') || {}).innerText || '', pane: (document.querySelector('.tutpane h3') || {}).innerText || '', none: !!document.querySelector('.tutnone') }));
   const ok = re.test(r.pane) && r.pane.length > 0; if (!ok) bad++; console.log((ok ? 'OK  ' : 'ZLE ') + q + ' → ' + r.pane.replace(/\s+/g, ' ').slice(0, 90)); }
 await pg.fill('.tutq', 'xyzqwe'); await pg.waitForTimeout(250); const none = await pg.evaluate(() => !!document.querySelector('.tutnone')); console.log((none ? 'OK  ' : 'ZLE ') + 'brak wyników → podpowiedź słów'); if (!none) bad++;
 await pg.fill('.tutq', ''); await pg.waitForTimeout(250); const all = await pg.evaluate(() => document.querySelectorAll('.tutlist .tutit').length); const n = await pg.evaluate(() => TUT.length);
 console.log((all === n ? 'OK  ' : 'ZLE ') + 'pusty → pełna lista ' + all + '/' + n); if (all !== n) bad++;
 await pg.fill('.tutq', 'jak wydrukować sytuację'); await pg.waitForTimeout(300); await pg.screenshot({ path: process.argv[3] + '/tut_pytanie.png' });
 await pg.keyboard.press('Escape'); await pg.evaluate(() => document.querySelectorAll('.tutov').forEach(x => x.remove()));
 const shows = await pg.evaluate(() => TUT.map((c, i) => [i, c.t, !!c.show]).filter(x => x[2] && TUT[x[0]]._n >= 0));
 let miss = [];
 for (const [i, t] of shows) { await pg.evaluate(i => { document.querySelectorAll('.tutring,.tutbub').forEach(x => x.remove()); tutShow(TUT[i], i); }, i); await pg.waitForFunction(() => !!document.querySelector(".tutring"), null, { timeout: 4000 }).catch(() => {}); const ring = await pg.evaluate(() => !!document.querySelector('.tutring')); if (!ring) miss.push(t); await pg.evaluate(() => { document.querySelectorAll('.tutring,.tutbub,.uiov').forEach(x => x.remove()); try { showView('grid'); } catch (e) { } }); }
 console.log((miss.length ? 'ZLE ' : 'OK  ') + '„Pokaż mi” trafia w miejsce: ' + (shows.length - miss.length) + '/' + shows.length + (miss.length ? ' brak: ' + miss.join(' | ') : '')); if (miss.length) bad++;
 console.log((errs.length ? 'ZLE ' : 'OK  ') + 'bez błędów JS ' + errs.join(' | ')); if (errs.length) bad++;
 console.log('rozdziałów: ' + n); console.log(bad ? 'WYNIK ZLE ' + bad : 'WYNIK OK'); await b.close(); })();
