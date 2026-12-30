'use strict';
/* ====================== POWŁOKA APLIKACJI ====================== */
const VIEWS = [
  { id: 'grid', t: 'Praca', ic: 'grid' },
  { id: 'gantt', t: 'Wykres dnia', ic: 'gantt', hid: 1 },
  { id: 'dysp', t: 'Dyspozycja dnia', ic: 'calendar', hid: 1 },
  { id: 'mapa', t: 'Mapa 3D', ic: 'cube' },
  { id: 'tabor', t: 'Tabor', ic: 'fleet' },
  { id: 'druzyny', t: 'Drużyny', ic: 'users', hid: 1 },
  { id: 'rozklad', t: 'Rozkład / import', ic: 'route' },
  { id: 'ust', t: 'Ustawienia', ic: 'settings' },
];
const NAV = VIEWS.filter(v => !v.hid); // widoczne w górnym menu (Alt+1…)
const GV = { date: null, sel: null }, DV = { sel: null }, VR = {};
const icon = (n, s) => (window.GFX && GFX.icon) ? GFX.icon(n, s || 16) : '';
function toast(msg, kind) {
  const t = h('div', { class: 'toast ' + (kind || '') }, msg); $('#toasts').append(t);
  /* czas zależny od długości tekstu – starsza osoba zdąży przeczytać; ostrzeżenia dłużej; komunikat nie przechwytuje myszy (klik trafia w komórkę pod nim) */
  const len = String(t.textContent || '').length; const ms = Math.min(kind === 'warn' || kind === 'err' ? 12000 : 8000, Math.max(kind === 'warn' || kind === 'err' ? 6000 : 3500, 2000 + len * 55));
  setTimeout(() => t.remove(), ms); while ($('#toasts').children.length > 4) $('#toasts').firstChild.remove();
}
let ctxEl = null;
function showContext(x, y, items) {
  closeContext();
  ctxEl = h('div', { class: 'ctx', tabindex: '-1' });
  const act = [];
  for (const it of items) {
    if (it.sep) ctxEl.append(h('hr'));
    else if (it.hd) ctxEl.append(h('div', { class: 'hd' }, it.hd));
    else { const el = h('div', { class: 'it' + (it.dis ? ' dis' : ''), onclick: () => { closeContext(); it.f(); } }, h('span', {}, it.t), h('span', {}, it.k || '')); ctxEl.append(el); if (!it.dis) act.push({ el, it }); }
  }
  document.body.append(ctxEl);
  const rw = ctxEl.offsetWidth, rh = ctxEl.offsetHeight;
  ctxEl.style.left = Math.max(8, Math.min(x, innerWidth - rw - 8)) + 'px'; ctxEl.style.top = Math.max(8, Math.min(y, innerHeight - rh - 8)) + 'px';
  let i = -1; const paint = () => act.forEach((a, j) => { a.el.classList.toggle('on', j === i); if (j === i) a.el.scrollIntoView({ block: 'nearest' }); });
  ctxEl.addEventListener('keydown', ev => {
    if (ev.key === 'ArrowDown') { i = (i + 1) % act.length; paint(); ev.preventDefault(); }
    else if (ev.key === 'ArrowUp') { i = (i - 1 + act.length) % act.length; paint(); ev.preventDefault(); }
    else if (ev.key === 'Enter' && i >= 0) { ev.preventDefault(); closeContext(); act[i].it.f(); }
    else if (ev.key === 'Escape') { closeContext(); }
  });
  ctxEl.focus();
}
/* fokus do widocznego arkusza: Praca (siatka) albo PALIWO / PK+PH */
function gridFocus() { if (S.view !== 'grid') return; const k = curTabKey(); if (k.startsWith('p:')) $('#gridwrap').focus({ preventScroll: true }); else if (SimpleSheet.active && SimpleSheet.active.wrap) SimpleSheet.active.wrap.focus({ preventScroll: true }); }
function closeContext() { if (ctxEl) { ctxEl.remove(); ctxEl = null; gridFocus(); } }
document.addEventListener('mousedown', ev => { if (ctxEl && !ctxEl.contains(ev.target)) closeContext(); });

/* ---------- modal ---------- */
function modal(title, body, foot, opts = {}) {
  closeModal();
  const bg = h('div', { class: 'modal-bg', onmousedown: ev => { if (ev.target === bg) closeModal(); } });
  const m = h('div', { class: 'modal ' + (opts.cls || ''), style: opts.w ? `width:${opts.w}` : '' },
    title ? h('h2', {}, title, h('button', { class: 'btn sm', onclick: closeModal, title: 'Zamknij (Esc)' }, '✕')) : null, body, foot ? h('div', { class: 'foot' }, foot) : null);
  bg.append(m); document.body.append(bg);
  bg.addEventListener('keydown', ev => { if (ev.key === 'Escape') { ev.stopPropagation(); closeModal(); } });
  setTimeout(() => { const f = m.querySelector('[autofocus],input,select,button.pri'); try { (f || m).focus({ preventScroll: true }); } catch (e) { } m.scrollTop = 0; for (const c of m.children) c.scrollTop = 0; }, 0);
  return m;
}
function closeModal() { const b = $('.modal-bg'); if (b) { b.remove(); refocus(); } }
function refocus() { if (S.view === 'grid') gridFocus(); else { const f = $(`#v-${S.view} [data-focus]`); if (f) f.focus(); } }

/* ---------- widoki ---------- */
function showView(id) {
  const prev = S.view; S.view = id; _viewSave = true; try { save(); } finally { _viewSave = false; }
  $$('.nav .tab').forEach(t => t.classList.toggle('on', t.dataset.v === id));
  const toEl = $('#v-' + id); const pv = $('#v-' + prev); const fromEl = pv && pv.classList.contains('on') ? pv : $('.view.on');
  // przerwij trwające przejścia – na ekranie zostaje wyłącznie widok bieżący (i ten, z którego wychodzimy)
  $$('.view').forEach(v => { v.getAnimations().forEach(a => a.cancel()); v.classList.remove('fx-leaving', 'fx-entering'); if (v !== toEl && v !== fromEl) v.classList.remove('on'); });
  const dir = VIEWS.findIndex(v => v.id === id) >= VIEWS.findIndex(v => v.id === prev) ? 1 : -1;
  if (fromEl && fromEl !== toEl) FX.swap(fromEl, toEl, S.settings.fx || 'cube', dir); else toEl.classList.add('on');
  if (id === 'grid') {
    const gk = [DATA_REV, curTabKey(), innerWidth, innerHeight, S.settings.gfs, (S.settings.ukryte || []).join(), (S.settings.fmtHide ? 1 : 0)].join('|');
    const host = curTabKey().startsWith('p:') ? $('#gridwrap') : $('#sheethost');
    if (prev !== 'grid' && G._vk === gk && Date.now() - (G._vt || 0) < 180000 && host && host.childElementCount) { const w = curTabKey().startsWith('p:') ? $('#gridwrap') : (SimpleSheet.active && SimpleSheet.active.wrap); if (w && w.isConnected) w.focus({ preventScroll: true }); }
    else { renderSheet(); G._vk = gk; G._vt = Date.now(); }
  }
  else if (VR[id]) VR[id]();
  document.body.dataset.view = id;
  if (typeof XL !== 'undefined' && XL.fill && (id !== 'grid' || !curTabKey().startsWith('p:'))) XL.fill.style.display = 'none';
}
function renderAll() {
  const sel = $('#pracaSel'); sel.innerHTML = '';
  for (const p of S.prace) sel.append(h('option', { value: p.id, selected: p.id === S.cur }, p.name));
  renderDyspName();
  showView(NAV.some(v => v.id === S.view) ? S.view : 'grid'); try { renderMonthSel(); } catch (e) {}
}
function renderDyspName() {
  { const n = String(S.settings.dyspozytor || '').trim(), el = $('#dyspName'); el.textContent = n; el.style.cssText = n ? `background:${dyspColor(n)};color:#fff;padding:1px 8px;border-radius:4px;margin-left:6px` : 'display:none'; }
}
function switchPraca(dir) {
  const i = S.prace.findIndex(p => p.id === S.cur); const n = S.prace[(i + dir + S.prace.length) % S.prace.length];
  S.cur = n.id; S.tab = 'p:' + n.id; undoStack.length = 0; redoStack.length = 0; renderAll(); toast('Arkusz: ' + n.name);
}
/* ---------- kontrola ---------- */
function updateIssueBadge() {
  const e = G.issues.filter(i => i.lv === 'err').length, w = G.issues.filter(i => i.lv === 'warn').length;
  const b = $('#issBadge'); b.textContent = (e + w) || '✓'; b.className = 'badge ' + (e ? 'err' : w ? 'warn' : 'ok');
  b.title = `Do sprawdzenia: ${e + w} (${e} błędów, ${w} ostrzeżeń)`;
}
let issSel = 0;
function renderIssues() {
  const list = $('#issList'); list.innerHTML = '';
  const f = $('#issFilter').value;
  const items = G.issues.filter(i => f === 'all' || i.lv === f).sort((a, b) => ({ err: 0, warn: 1, info: 2 }[a.lv] - { err: 0, warn: 1, info: 2 }[b.lv]) || String(a.d || '').localeCompare(String(b.d || '')));
  { const ew = items.filter(i => i.lv !== 'info').length, inf = items.length - ew; $('#issCnt').textContent = f === 'info' ? inf : ew + (inf ? ` (+${inf} inf.)` : ''); $('#issCnt').title = 'Ta sama liczba co przy przycisku Kontrola (błędy + ostrzeżenia); informacje osobno'; }
  items.slice(0, 600).forEach((it, i) => list.append(h('div', { class: `issue ${it.lv}${i === issSel ? ' on' : ''}`, onclick: () => { issSel = i; gotoRowUid(it.u, it.d); renderIssues(); } },
    h('span', { class: 'ic' }, it.lv === 'err' ? '✖' : it.lv === 'warn' ? '▲' : 'ℹ'),
    h('div', {}, it.txt, h('small', {}, `${it.cat}${it.d ? ' · ' + DOW_S[dow(it.d)] + ' ' + plDate(it.d) : ''}`)))));
}
function toggleSide(on) { const s = $('#side'); const v = on ?? !s.classList.contains('on'); s.classList.toggle('on', v); if (v) { renderIssues(); $('#issList').focus(); } else refocus(); }

/* ---------- paleta poleceń ---------- */
function commands() {
  const p = curPraca();
  const cmds = [
    ...NAV.map((v, i) => ({ t: 'Przejdź: ' + v.t, k: 'Alt+' + (i + 1), f: () => showView(v.id) })),
    ...S.prace.map(x => ({ t: 'Arkusz: ' + x.name, k: '', f: () => { S.cur = x.id; S.tab = 'p:' + x.id; renderAll(); } })),
    { t: 'Eksport do Excela (cały skoroszyt)', k: 'Ctrl+S', f: () => exportExcel() },
    { t: 'Drukuj bieżący widok', k: 'Ctrl+P', f: () => printView() },
    { t: 'Utwórz następny miesiąc teraz (kopia planu, drużyny i formatowania)', k: '', f: () => monthNow() },
    { t: 'Formatowanie warunkowe (podświetl jednostkę / puste / X)', k: '', f: () => { showView('grid'); cfDialog(); } },
    { t: 'Kontrola / lista problemów', k: 'F8', f: () => toggleSide(true) },
    { t: 'Gotowość na jutro (braki taboru, drużyn, przeglądy)', k: 'F9', f: () => readyDlg() },
    { t: 'Gotowość na dziś', k: '', f: () => readyDlg(todayIso()) },
    { t: 'PK+PH: pokaż też EZT / tylko spalinowe', k: '', f: () => pkToggleAll() },
    { t: 'Cykle przeglądów P1 / P2 / PH (edycja)', k: '', f: () => cykleDlg() },
    { t: 'Paliwo: zbiorniki, spalanie, rezerwa', k: '', f: () => fuelCfgDlg() },
    { t: 'Szukaj w arkuszu', k: 'Ctrl+F', f: () => openSearch() },
    { t: 'Zatwierdź propozycje obsady z poprzedniej Pracy EZT + SA', k: '', f: acceptProposals },
    { t: 'Importuj nowy plan obiegów (xlsx)', k: '', f: () => { showView('rozklad'); setTimeout(() => { const i = $('.gen input[type=file]'); if (i) i.click(); }, 80); } },
    { t: 'Kopie zapasowe – zapisz do pliku', k: '', f: backupSave },
    { t: 'Kopie zapasowe – przywróć / zrób kopię', k: '', f: () => showBackups() },
    { t: 'Praca na żywo – udostępnij innym / link podglądu', k: '', f: () => showLive() },
    { t: 'Skróty klawiszowe', k: 'F1', f: showHelp },
    { t: 'Cofnij', k: 'Ctrl+Z', f: () => undoRedo(false) }, { t: 'Ponów', k: 'Ctrl+Y', f: () => undoRedo(true) },
  ];
  for (const ob of p.obiegi) cmds.push({ t: 'Obieg ' + ob.id, k: ob.rows[0].seria, f: () => gotoRowUid(ob.rows[0].uid) });
  for (const ob of p.obiegi) for (const r of ob.rows) if (r.nr) cmds.push({ t: `Pociąg ${r.nr}  ${r.od} ${r.odj} → ${r.do}`, k: ob.id, f: () => gotoRowUid(r.uid) });
  for (const d of pracaDates(p)) cmds.push({ t: `Dzień ${DOW_S[dow(d)]} ${plDate(d)}`, k: holName(d) || '', f: () => { showView('grid'); if (S.tab && !/^p:/.test(S.tab) && typeof openTab === 'function') openTab('p:' + S.cur); const ci = G.cols.findIndex(c => c.date === d); if (ci >= 0) setSel(G.sel.r, ci); } });
  return cmds;
}
function openPalette() {
  const all = commands(); let sel = 0, shown = [];
  const inp = h('input', { placeholder: 'Wpisz polecenie, nr pociągu, obieg lub datę…  (↑↓ Enter)', autofocus: true });
  const list = h('div', { class: 'list' });
  const paint = () => {
    const q = norm(inp.value).split(/\s+/).filter(Boolean);
    shown = all.filter(c => q.every(w => norm(c.t + ' ' + c.k).includes(w))).slice(0, 60);
    sel = Math.min(sel, shown.length - 1); if (sel < 0) sel = 0;
    list.innerHTML = '';
    shown.forEach((c, i) => list.append(h('div', { class: 'it' + (i === sel ? ' on' : ''), onmousedown: ev => { ev.preventDefault(); closeModal(); c.f(); } }, h('span', {}, c.t), h('small', {}, c.k))));
    const on = list.querySelector('.on'); if (on) on.scrollIntoView({ block: 'nearest' });
  };
  inp.addEventListener('input', () => { sel = 0; paint(); });
  inp.addEventListener('keydown', ev => {
    if (ev.key === 'ArrowDown') { sel = Math.min(shown.length - 1, sel + 1); paint(); ev.preventDefault(); }
    else if (ev.key === 'ArrowUp') { sel = Math.max(0, sel - 1); paint(); ev.preventDefault(); }
    else if (ev.key === 'Enter') { ev.preventDefault(); const c = shown[sel]; closeModal(); c && c.f(); }
  });
  modal(null, h('div', { class: 'pal' }, inp, list), null, { cls: 'pal' }); paint(); inp.focus();
}
function showHelp() {
  const sec = (t, rows) => [h('h4', {}, t), ...rows.map(([k, d]) => h('div', {}, h('span', {}, d), h('span', { html: k.split(' ').map(x => x === '/' ? '/' : `<kbd>${esc(x)}</kbd>`).join(' ') })))];
  const body = h('div', { class: 'body keys' },
    ...sec('Ogólne', [['Ctrl+K', 'Paleta poleceń / szybkie przejście'], [`Alt+1 … Alt+${NAV.length}`, 'Przełączanie widoków (' + NAV.map(v => v.t || v.name || v.id).join(', ') + ')'], ['Alt+PgUp / Alt+PgDn', 'Poprzednia / następna zakładka arkusza'], ['F8', 'Kontrola (konflikty, braki)'], ['F9', 'Gotowość na jutro (tabor, drużyny, przeglądy)'], ['Ctrl+S', 'Eksport do Excela'], ['Ctrl+P', 'Drukuj widok'], ['Ctrl+Z / Ctrl+Y', 'Cofnij / ponów'], ['F1 / ?', 'Ta pomoc'], ['Esc', 'Zamknij okno / anuluj']]),
    ...sec('Poruszanie w arkuszu', [['← ↑ → ↓', 'Przejście o komórkę'], ['Shift+strzałki', 'Rozszerz zaznaczenie'], ['Ctrl+↑ / Ctrl+↓', 'Początek / koniec obiegu, kolejny obieg'], ['Ctrl+← / Ctrl+→', 'Pierwsza / ostatnia kolumna'], ['Home / End', 'Początek / koniec wiersza'], ['Ctrl+Home / Ctrl+End', 'Początek / koniec arkusza'], ['PgUp / PgDn', 'Strona w górę / w dół'], ['Shift+Alt+PgDn / PgUp', '5 dni w prawo / lewo'], ['Tab / Shift+Tab', 'Następna / poprzednia kolumna'], ['Ctrl+Spacja / Shift+Spacja', 'Zaznacz kolumnę / wiersz'], ['Ctrl+A', 'Zaznacz wszystko']]),
    ...sec('Edycja', [['dowolny znak', 'Nadpisz komórkę (tryb wprowadzania)'], ['Enter / F2', 'Edytuj komórkę (zatwierdza propozycję)'], ['Enter', 'W edycji: zatwierdź i w dół'], ['Ctrl+Enter', 'Wypełnij cały obieg tym pojazdem'], ['Ctrl+D / Ctrl+R', 'Wypełnij w dół / w prawo'], ['Ctrl+Shift+D', 'Kopiuj obsadę z dnia poprzedniego'], ['Del', 'Wyczyść zaznaczenie'], ['Ctrl+C / X / V', 'Kopiuj / wytnij / wklej (zgodne z Excelem)'], ['Ctrl+E', 'Edycja kolumn rozkładu'], ['↑ ↓ Enter', 'Wybór z podpowiedzi']]),
    ...sec('Zapis i kopie', [['automatycznie', 'Każda zmiana zapisuje się sama po ułamku sekundy – zanik prądu nic nie zabiera'], ['co godzinę', 'Kopia w przeglądarce (24 ostatnie + po jednej z dnia przez 30 dni)'], ['„Zapisano …” na dole', 'Kliknij – lista kopii, Przywróć, kopia do pliku'], ['niezatwierdzony wpis', 'Po ponownym uruchomieniu program zaproponuje jego wpisanie'], ['raz na dobę', 'Przypomnienie o kopii do pliku (np. na pendrive)']]),
    ...sec('Praca na żywo', [['● na górze', 'Kliknij – udostępnij pracę innym komputerom, kopiuj link'], ['link PODGLĄDU', 'Inni dyspozytorzy widzą wszystko na żywo, bez możliwości zmian'], ['link EDYCJI', 'Dyspozytorzy trakcji – pracują razem na tej samej pracy'], ['bez kont', 'Nikt się nie loguje – wystarczy link']]),
    ...sec('Jak w Excelu', [['Ctrl+Enter', 'W edycji przy zaznaczeniu wielu komórek: wpis do wszystkich'], ['F4', 'Powtórz ostatni wpis w zaznaczeniu'], ['Ctrl+H', 'Znajdź i zamień'], ['Ctrl+G', 'Przejdź do pociągu / obiegu / dnia'], ['Ctrl+F', 'Znajdź'], ['Ctrl+B / Ctrl+I / Ctrl+U', 'Pogrubienie / kursywa / podkreślenie'], ['Ctrl+kółko', 'Powiększ / pomniejsz arkusz'], ['Shift+F10', 'Menu kontekstowe'], ['kwadracik w rogu', 'Przeciągnij – wypełnij w dół / w prawo'], ['krawędź nagłówka', 'Przeciągnij – szerokość kolumny, 2× klik – automatyczna']]),
    ...sec('Adnotacje (komórki dni)', TAGS.map(t => ['Alt+' + t.alt.toUpperCase(), t.label])),
    ...sec('PK+PH i Paliwo', [['Alt+1 / Alt+2 / Alt+H', 'Wpisz P1 / P2 / PH w dniu'], ['Alt+P', 'Przyjmij prognozę przeglądu'], ['Alt+X', 'Pojazd wyłączony (X)'], ['Ctrl+Del', 'Usuń wiersz (paliwo)'], ['ostatni wiersz', 'Nowe tankowanie']]),
    ...sec('Inne skróty', [['Ctrl+0', 'Zerówka (wpis zerowy w komórce dnia)'], ['Alt+− / Alt++', 'Mniejsza / większa czcionka arkusza (też Ctrl+kółko)'],['Alt+=', 'Autosumowanie zaznaczenia (jak w Excelu)'], ['Shift+F2', 'Notatka w komórce'], ['Ctrl+1', 'Formatowanie komórek'], ['Ctrl+Shift+L', 'Autofiltr (arkusze Pracy)'], ['Alt+K', 'Dopisek PK+PM (przegląd kontrolny + mycie) w komórce Pracy'], ['Alt+C', 'Pojazd w Chojnicach'], ['F9', 'Gotowość taboru na jutro'], ['Shift+Spacja / Ctrl+Spacja', 'Zaznacz wiersz / kolumnę'], ['Ctrl+; / Ctrl+Shift+;', 'Wpisz dzisiejszą datę / godzinę'], ['Esc', 'Zwiń zaznaczenie / zamknij okno']]),
    ...sec('Skład pociągu (Praca)', [['1450+1250', 'EZT – numery pojazdów, do 3 jednostek (EN57 + ALd/AP też)'], ['63+66+67', 'SA – skróty (np. 24 = SA138-001), także „136-013+016” lub pełne numery; do 3 jednostek'], ['22+1450', 'Dowolne połączenie – każdy z każdym: EZT + SA, SA + hybryda 36WEhb (85–88), EZT + hybryda; do 3 jednostek'], ['Sytuacja', 'Pociąg i położenie każdej jednostki składu wpisują się same']]),
    ...sec('Sytuacja taborowa i Liczniki', [['＋ Sytuacja / ＋ Liczniki', 'Nowa zakładka (kopia ostatniej) – nowy miesiąc tworzy je sam'], ['szare pola', 'Podpowiedź programu – Alt+P wpisuje w zaznaczeniu'], ['⬇ Pobierz PDF / Excel', 'Ta zakładka albo cały miesiąc (sytuacje + liczniki) – okno „Zapisz jako”: pulpit albo dowolny folder'], ['＋ Dodaj wiersz / Ctrl+Shift++', 'Nowy pojazd (np. SA134-012) albo kolejny wiersz w hali; Ctrl+Delete usuwa dodany wiersz; dwuklik na nazwie grupy – zmiana nazwy'], ['🖨 Drukuj A4 / Ctrl+P', 'Wydruk na 1 stronie A4 pionowo, jak w programie'], ['📥 Wczytaj z Excela', 'Plik „Sytuacja taborowa” – tylko nasze jednostki'], ['⇢ Przepisz km do programu', 'Liczniki: przepisz km do licznika (PK+PH)'], ['🗑', 'Usuń zakładkę (Ctrl+Z przywraca)']]),
    ...sec('Mysz', [['klik', 'Wybór komórki'], ['przeciągnij', 'Zaznacz zakres'], ['Shift+klik', 'Rozszerz zaznaczenie'], ['2×klik', 'Edycja'], ['prawy', 'Menu kontekstowe'], ['klik w nagłówek dnia', 'Zaznacz cały dzień'], ['klik w obieg', 'Zaznacz obieg (Alt – cały wiersz)']]),
    ...sec('Wykres dnia / mapa', [['← / →', 'Dzień wstecz / dalej'], ['↑ / ↓', 'Poprzedni / następny kurs'], ['Enter', 'Pokaż kurs w arkuszu'], ['+ / − / 0', 'Powiększ / pomniejsz / reset'], ['WASD, Q/E, R, F', 'Kamera 3D: ruch, obrót, reset, śledź pociąg']]),
  );
  modal('Skróty klawiszowe i obsługa myszy', body, [h('button', { class: 'btn pri', onclick: closeModal }, 'OK')], { w: 'min(980px,96vw)' });
}
/* ---------- wyszukiwanie ---------- */
function openSearch() { if (S.view !== 'grid') showView('grid'); if (!curTabKey().startsWith('p:')) openTab('p:' + S.cur); const s = $('#search'); s.classList.add('on'); try { const gw = $('#gridwrap'); if (gw && gw.offsetParent === s.offsetParent) s.style.top = (gw.offsetTop + 6) + 'px'; } catch (e) { } const i = $('#searchInp'); i.focus(); i.select(); }
function closeSearch() { $('#search').classList.remove('on'); $('#searchInp').value = ''; G.hits = []; applyHits(); gridFocus(); }

/* ---------- globalne skróty ---------- */
document.addEventListener('keydown', ev => { // w polu edycji / oknie: nie otwieraj okien przeglądarki (zapis strony, wydruk, źródło, pomoc)
  const t = ev.target; if (!t || !t.closest || !t.closest('.editor,.uiov,.modal-bg,.xpov')) return; const c = ev.ctrlKey || ev.metaKey, k = (ev.key || '').toLowerCase();
  if ((c && !ev.altKey && (k === 's' || k === 'p' || k === 'u')) || ev.key === 'F1') ev.preventDefault();
}, true);
document.addEventListener('keydown', ev => {
  const k = ev.key, ctrl = ev.ctrlKey || ev.metaKey;
  if ($('.modal-bg')) { if (k === 'Escape') closeModal(); return; }
  { const uo = $$('.uiov'); const top = uo[uo.length - 1]; if (top && !top.contains(document.activeElement)) { // okno otwarte, fokus poza nim – klawisze nie trafiają do arkusza
    if ((ctrl && k.toLowerCase() === 'c') || k === 'F5') return;
    ev.preventDefault(); const f = top.querySelector('input,select,textarea') || top.querySelector('.btn.pri,button') || top.querySelector('[tabindex]'); if (f) f.focus();
    if (k === 'Escape') (f || top).dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true })); // zamknięcie przez samo okno (rozwiązuje oczekiwanie)
    return; } }
  if (ctrl && k.toLowerCase() === 'k') { ev.preventDefault(); openPalette(); return; }
  if (ctrl && k.toLowerCase() === 's') { ev.preventDefault(); exportExcel(); return; }
  if (ctrl && k.toLowerCase() === 'p') { ev.preventDefault(); printView(); return; }
  if (ctrl && k.toLowerCase() === 'f') { ev.preventDefault(); openSearch(); return; }
  const typing = /INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName) && !document.activeElement.classList.contains('editor');
  if (ctrl && !typing && k.toLowerCase() === 'z' && !G.ed) { ev.preventDefault(); undoRedo(false); return; }
  if (ctrl && !typing && (k.toLowerCase() === 'y' || (ev.shiftKey && k.toLowerCase() === 'z')) && !G.ed) { ev.preventDefault(); undoRedo(true); return; }
  if (ev.altKey && /^[1-9]$/.test(k) && !ev.defaultPrevented && S.view === 'grid' && curTabKey().startsWith('k:') && SimpleSheet.active && document.activeElement !== document.body) { ev.preventDefault(); try { document.activeElement && document.activeElement.blur(); } catch (e) { } toast('W PK+PH Alt+1 / Alt+2 wpisują P1 / P2 – kliknij komórkę dnia i naciśnij jeszcze raz', 'warn'); return; } // w PK+PH Alt+cyfra nigdy nie przełącza widoku
  if (ev.altKey && /^[1-9]$/.test(k) && !ev.defaultPrevented && !(S.view === 'grid' && !curTabKey().startsWith('p:') && document.activeElement === document.body && SimpleSheet.active)) { ev.preventDefault(); const v = NAV[+k - 1]; if (v) showView(v.id); return; }
  if (ev.altKey && !ev.shiftKey && (k === 'PageDown' || k === 'PageUp')) { ev.preventDefault(); if (S.view !== 'grid') showView('grid'); cycleTab(k === 'PageDown' ? 1 : -1); return; }
  if (k === 'F1' || (k === '?' && !typing && !G.ed && !ev.defaultPrevented)) { ev.preventDefault(); showHelp(); return; }
  if (k === 'F8') { ev.preventDefault(); toggleSide(); return; }
  if (k === 'F9') { ev.preventDefault(); readyDlg(); return; }
  if (k === 'Escape' && $('#side').classList.contains('on') && !G.ed) { toggleSide(false); return; }
  // arkusz Pracy EZT + SA widoczny, a fokus „zgubiony” (np. po kliknięciu w pasek) – klawisze trafiają do arkusza
  if (S.view === 'grid' && !G.ed && document.activeElement === document.body && $('#gridwrap').offsetParent && !ev.defaultPrevented) { $('#gridwrap').focus({ preventScroll: true }); gridKey(ev); }
  else if (S.view === 'grid' && document.activeElement === document.body && !ev.defaultPrevented && !curTabKey().startsWith('p:') && SimpleSheet.active && SimpleSheet.active.wrap && SimpleSheet.active.wrap.offsetParent) { SimpleSheet.active.wrap.focus({ preventScroll: true }); SimpleSheet.active.key(ev); }
});

/* ---------- zegar + "teraz w ruchu" ---------- */
function liveTrains(dateIso, minutes) {
  if (minutes < 120) dateIso = addDays(dateIso, -1); // 00:00–01:59 = doba obiegowa poprzedniego dnia
  const ps = S.prace.filter(x => pracaDates(x).includes(dateIso)); const p = ps[0] || null; if (!p) return { p: null, list: [] };
  const list = [];
  for (const p of ps) for (const ob of p.obiegi) for (const r of ob.rows) {
    if (!runsOn(r, dateIso) || r.strike) continue; const sp = rowSpan(r, dateIso); if (!sp) continue;
    let m = minutes < 120 ? minutes + 1440 : minutes;
    if (m >= sp[0] && m <= sp[1]) list.push({ ob, r, frac: sp[1] > sp[0] ? (m - sp[0]) / (sp[1] - sp[0]) : 0, veh: getCell(p, r.uid, dateIso) });
  }
  return { p, list };
}
function tickClock() {
  const p = plParts(new Date()); $('#clock').textContent = (innerWidth <= 820 ? `${pad(p.h)}:${pad(p.mi)}` : `${pad(p.h)}:${pad(p.mi)}:${pad(p.s)}`);
  const { list } = liveTrains(todayIso(), p.h * 60 + p.mi);
  $('#liveCnt').textContent = list.length;
}
/* ---------- druk ---------- */
let PRN_OWN = false;
function printFill() { const pr = $('#print'); pr.innerHTML = ''; const fn = VIEW_PRINT[S.view] || VIEW_PRINT._any; try { fn(pr); } catch (e) { console.warn('print', e); } }
function printView() {
  printFill(); PRN_OWN = true;
  setTimeout(() => { try { window.print(); } catch (e) { } setTimeout(() => { PRN_OWN = false; }, 1500); }, 50);
}
addEventListener('beforeprint', () => { if (PRN_OWN) { PRN_OWN = false; return; } printFill(); });
addEventListener('afterprint', () => { PRN_OWN = false; const pr = $('#print'); if (pr) pr.innerHTML = ''; });
const VIEW_PRINT = {};
function backupSave() {
  const blob = new Blob([JSON.stringify(S)], { type: 'application/json' });
  saveBlob(dlName(`Kopia programu ${monTxt(todayIso())} dzień ${todayIso().slice(8)}`, 'json'), blob).then(ok => { if (ok) { toast('Zapisano kopię zapasową', 'ok'); if (typeof fileBkMark === 'function') fileBkMark(); } });
}

/* ---------- START ---------- */
/* wielkość czcionki rozkładu: A− / A+ (Alt+− / Alt++), zapamiętywana */
function applyGfs() { const g = +(S.settings.gfs || 1); document.body.style.setProperty('--gfs', g); const el = $('#fsVal'); if (el) el.textContent = Math.round(g * 100) + '%'; }
function setGfs(d) {
  const g = Math.min(1.5, Math.max(0.65, Math.round(((+(S.settings.gfs || 1)) + d * 0.05) * 100) / 100));
  if (S.view === 'grid') { /* 10.71: natychmiastowy podgląd powiększenia (sama grafika, bez przeliczania) – zaraz potem dokładne rysowanie 1:1 */
    try { if (setGfs._g0 == null) setGfs._g0 = +(S.settings.gfs || 1); const w = $('#gridwrap'), c = w && w.firstElementChild; if (setGfs._c !== false && c && w.style.display !== 'none') { c.style.transformOrigin = w.scrollLeft + 'px ' + w.scrollTop + 'px'; c.style.transform = 'scale(' + (g / setGfs._g0) + ')'; setGfs._c = c; } } catch (e) { } }
  S.settings.gfs = g; save(); if (S.view !== 'grid') applyGfs(); else { const el = $('#fsVal'); if (el) el.textContent = Math.round(g * 100) + '%'; } G.fitW = {}; G._fitK = null; /* 10.62: zapamiętane szerokości są osobno dla każdego powiększenia (sprawdzane znak w znak), więc ich nie kasujemy */
  /* 10.62 MECHANIZM SZYBKOŚCI (22.12.2026): kilka kroków powiększania pod rząd (kółko z Ctrl, Alt+/−) = JEDNO przerysowanie Pracy po 0,18 s spokoju,
     zamiast pełnego rysowania przy każdym kroku. Wynik końcowy 1:1 taki sam. Nie usuwać. */
  /* 10.71 MECHANIZM SZYBKOŚCI POWIĘKSZANIA (dyspozytor 23.12.2026): nowa wielkość czcionki (--gfs) wchodzi RAZEM z nowym rysowaniem Pracy –
     przeglądarka nie układa już starej tabeli w nowym rozmiarze (to była połowa czasu). Pozycja/zaznaczenie zapamiętane przed zmianą. Wynik 1:1 ten sam. Nie usuwać. */
  if (S.view === 'grid') { clearTimeout(setGfs._t); setGfs._t = setTimeout(() => { setGfs._t = 0; setGfs._g0 = null; { const c = setGfs._c; setGfs._c = null; if (c && c !== false) { c.style.transform = ''; c.style.transformOrigin = ''; } } if (S.view !== 'grid') { applyGfs(); return; } try { if (typeof vstCap === 'function' && VST_SHOWN && !VST_BUSY) { clearTimeout(VST_Q); vstCap(); } } catch (e) { } applyGfs(); if (typeof VST_BUSY !== 'undefined') { VST_BUSY++; try { renderSheet(); } finally { VST_BUSY--; } } else renderSheet(); }, 180); }
  toast('Czcionka rozkładu: ' + Math.round(g * 100) + '%');
}
function applyBrand() {
  const A = (typeof ASSETS !== 'undefined') ? ASSETS : {};
  const wm = A.herbPR || S.settings.watermark || A.herb || A.logo || (window.GFX ? 'data:image/svg+xml;utf8,' + encodeURIComponent(GFX.emblem(400)) : '');
  if (wm) document.body.style.setProperty('--wm', `url("${wm}")`);
  document.body.style.removeProperty('--wm2'); /* tylko herb POLREGIO – bez drugiego herbu */
}
function buildShell() {
  const nav = $('#nav');
  NAV.forEach((v, i) => nav.append(h('button', { class: 'tab', 'data-v': v.id, title: `${v.t} (Alt+${i + 1})`, onclick: () => showView(v.id), html: `${icon(v.ic)}<span>${v.t}</span><kbd>${i + 1}</kbd>` })));
  nav.append(h('div', { class: 'sp' }));
  nav.append(h('button', { class: 'btn sm', title: 'Gotowość na jutro: czy każdy kurs ma tabor i drużynę, przeglądy po zjeździe, pojazdy poza Gdynią (F9)', onclick: () => readyDlg(), html: '✔ Jutro' }));
  nav.append(h('button', { class: 'btn sm', title: 'Kontrola (F8)', onclick: () => toggleSide(), html: `${icon('alert')} Kontrola <span id="issBadge" class="badge">–</span>` }));
  nav.append(h('button', { class: 'btn sm adv', title: 'Paleta poleceń (Ctrl+K)', onclick: openPalette, html: `${icon('command')} Ctrl+K` }));
  nav.append(h('button', { class: 'btn sm adv', title: 'Skróty (F1)', onclick: showHelp, html: `${icon('keyboard')}` }));
  nav.append(h('button', { class: 'btn sm stut', title: 'Samouczek – instrukcja obsługi krok po kroku, z wyszukiwarką', onclick: () => tutOpen(), html: '📖 Samouczek' }));
  nav.append(h('button', { class: 'btn sm skal', title: 'Kalendarz – soboty, niedziele i wszystkie święta w Polsce, na każdy rok', onclick: () => kalOpen(), html: '📅 Kalendarz' }));
  nav.append(h('button', { class: 'btn sm shelp', title: 'Pomoc – jak zrobić najczęstsze rzeczy', onclick: () => simpleHelp(), html: '❓ Pomoc' }));
  $('#gridTools').addEventListener('mousedown', e => { if (e.target.closest('.btn,button')) e.preventDefault(); });
  $('#pracaSel').addEventListener('change', e => { S.cur = e.target.value; S.tab = 'p:' + S.cur; renderAll(); });
  $('#searchInp').addEventListener('input', e => runSearch(e.target.value));
  $('#searchInp').addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); nextHit(e.shiftKey ? -1 : 1); } if (e.key === 'Escape') { e.preventDefault(); closeSearch(); } });
  $('#issFilter').addEventListener('change', renderIssues);
  $('#issList').addEventListener('keydown', ev => {
    const items = $$('#issList .issue');
    if (ev.key === 'ArrowDown') { issSel = Math.min(items.length - 1, issSel + 1); ev.preventDefault(); renderIssues(); $('#issList .on')?.scrollIntoView({ block: 'nearest' }); }
    if (ev.key === 'ArrowUp') { issSel = Math.max(0, issSel - 1); ev.preventDefault(); renderIssues(); $('#issList .on')?.scrollIntoView({ block: 'nearest' }); }
    if (ev.key === 'Enter') { ev.preventDefault(); items[issSel]?.click(); }
  });
  if (!S.settings.logo && typeof ASSETS !== 'undefined' && ASSETS.logo) $('#logoSlot').innerHTML = `<img src="${ASSETS.logo}" alt="POLREGIO">`;
  else if (S.settings.logo && /^data:image\/(png|jpe?g|gif|webp|svg\+xml);/i.test(S.settings.logo)) { $('#logoSlot').innerHTML = ''; $('#logoSlot').append(h('img', { src: S.settings.logo, alt: 'logo', style: 'height:30px' })); }
  else if (!$("#logoSlot").innerHTML && window.GFX && GFX.emblem) $('#logoSlot').innerHTML = GFX.emblem(30);
}
function prepState(s) {
  if (!s.pkph) s.pkph = {}; if (!s.avail) s.avail = {};
  s.fleet = s.fleet || []; if (!s.fleet.length || !s.fleet[0].cyk || !s.fleet3) { s.fleet = seedFleet(s.fleet); s.fleet3 = true; if (Array.isArray(s.fleetDel)) s.fleet = s.fleet.filter(f => !s.fleetDel.includes(f.id)); }
  if (!s.fleetSA133b) { const del = Array.isArray(s.fleetDel) ? s.fleetDel : []; s.fleet.push(...seedFleet([]).filter(f => (f.id === 'SA133-004' || f.id === 'SA133-005') && !del.includes(f.id) && !s.fleet.some(x => x.id === f.id))); s.fleetSA133b = true; } /* SA133-004/005 dokładane raz do zapisanego taboru */
  if (!s.fleetSA133ch) { (s.fleet || []).forEach(f => { if ((f.id === 'SA133-004' || f.id === 'SA133-005') && f.cyk === 'SA133') { f.cyk = 'SA133-CH'; if (/brak danych o P1\/P2/.test(f.uw || '')) f.uw = 'Chojnice – cykl: PK co 10 dni, PH co 5 dni, P2 co 3 miesiące (wpisz ostatni przegląd w PK+PH)'; } }); s.fleetSA133ch = true; }
  if (!s.fleet120A) { const del = Array.isArray(s.fleetDel) ? s.fleetDel : []; s.fleet.push(...seedFleet([]).filter(f => isCoachVeh(f) && !del.includes(f.id) && !s.fleet.some(x => x.id === f.id))); s.fleet120A = true; } /* wagony rowerowe 120A – dopisane raz do taboru */
  if (!s.sySoft1) { for (const [d, D] of Object.entries(s.sytu || {})) for (const [id, o] of Object.entries(D || {})) { if (id.startsWith('_') || !o || typeof o !== 'object') continue; const x = {}; if (o.pr) x.pr = 1; if (o.pol) x.pol = 1; if (Object.keys(x).length) o._s = x; } s.sySoft1 = true; }
  if (!s.alias1) { for (const f of s.fleet) if (DEFAULT_ALIAS[f.id]) { const L = String(f.alias || '').split(/[,\s]+/).filter(Boolean); if (!L.includes(DEFAULT_ALIAS[f.id])) L.unshift(DEFAULT_ALIAS[f.id]); f.alias = L.join(', '); } s.alias1 = true; }
  if (!s.rawPlans) s.rawPlans = BOOT.plans;
  // usunięcie wszystkich nazwisk maszynistów + wyczyszczenie ewidencji paliwa za grudzień (jednorazowo, także w chmurze)
  if (!s.noNames1) {
    for (const p of s.prace || []) for (const ob of p.obiegi || []) for (const r of ob.rows || []) { r.m1 = ''; r.m2 = ''; delete r.mx; }
    s.drivers = [];
    s.fuel = (s.fuel || []).map(f => ({ ...f, masz: '' }));
    s.noNames1 = true; s._t = Date.now();
    setTimeout(() => { try { save(); } catch (e) {} }, 0);
  }
  // obieg „TUR” (PRS Chojnice: Chojnice – Szczecinek – Gdynia – Hel i z powrotem, SA136) – w Pracy (D) i (C)
  if (!s.tur1) {
    const T = [['ROS', '80981', 'R14', 61.184, 'Chojnice', '04:30', 'Szczecinek', '05:34'], ['ROS', '85228/9', 'RE7', 206.993, 'Szczecinek', '06:35', 'Gdynia Gł.', '10:02'],
      ['ROS', '90307', 'R12', 76.213, 'Gdynia Gł.', '10:51', 'Hel', '12:18'], ['ROS', '90412', 'R12', 76.213, 'Hel', '13:32', 'Gdynia Gł.', '15:08'],
      ['ROS/ROM', '58206/7', 'RE7', 206.993, 'Gdynia Gł.', '16:11', 'Szczecinek', '19:41'], ['ROM', '80994', 'R14', 61.184, 'Szczecinek', '20:30', 'Chojnice', '21:33']];
    for (const p of s.prace || []) {
      if ((p.obiegi || []).some(o => /^"?TUR"?$/i.test(o.id))) continue;
      const g = (p.obiegi.find(o => /^803-/.test(o.id)) || {}).group;
      p.obiegi.push({ id: 'TUR', group: g || 'ZESPOŁY TRAKCYJNE', rows: T.map(([rodz, nr, linia, km, od, odj, dd, prz]) => ({ uid: uid(), rodz, nr, linia, kurs: 'H', od, odj, do: dd, prz, km, vmax: '100', seria: 'SA136', ile: '1', sl: 'CH', m1: 'CHOJNICE', m2: '', uw: '', dk: 'Chojnice', dt: 'Chojnice', mpu: 'Chojnice', uwagi: 'drużyna PRS Chojnice' })) });
    }
    s.tur1 = true; s._t = Date.now(); setTimeout(() => { try { save(); } catch (e) {} }, 0);
  }
  if (s.settings && s.settings.zwin) delete s.settings.zwin; // zwijanie obiegów usunięte – wszystko rozwinięte
  if (!s.impFix4) { try { let n = 0; for (const p of s.prace || []) for (const ob of p.obiegi || []) for (const r of ob.rows || []) if (!r.uw && /paliw/i.test(r.uwagi || '')) { r.uw = 'PALIWO'; n++; } if (n) { s._t = Date.now(); (s.log = s.log || []).unshift({ t: new Date().toISOString(), who: 'auto', txt: `Zjazd po paliwo z planu obiegów („*)”) → PALIWO w uwagach przejścia: uzupełniono ${n} kursów` }); } } catch (e) { console.warn(e); } s.impFix4 = true; }
  if (!s.impFix3) { try { let n = 0; for (const p of s.prace || []) for (const ob of p.obiegi || []) for (const r of ob.rows || []) if (r.fix && r.nr !== '?') { delete r.fix; n++; } if (n) { s._t = Date.now(); (s.log = s.log || []).unshift({ t: new Date().toISOString(), who: 'auto', txt: `Usunięto stare oznaczenia „!” ze Szkicu przy ${n} kursach (plan obiegów jest aktualny)` }); } } catch (e) { console.warn(e); } s.impFix3 = true; }
  if (!s.impFix2) { try { let n = 0; const comp = r => { const k = parseInt(String(r.ile ?? '').trim(), 10); if (k >= 2 && k <= 6 && r.seria && !/\+/.test(r.seria)) { r.seria = Array(k).fill(r.seria).join('+'); n++; } };
      for (const p of s.prace || []) if (/Generator|dodatek:|z rozkładu/.test(p.source || '')) for (const ob of p.obiegi) ob.rows.forEach(comp);
      if (s.planFile && s.planFile.obs) for (const [, L] of s.planFile.obs) L.forEach(comp);
      if (n) { s._t = Date.now(); (s.log = s.log || []).unshift({ t: new Date().toISOString(), who: 'auto', txt: `Zestawienia z planu obiegów (Liczba pojazdów): poprawiono ${n} kursów, np. EN57 → EN57+EN57` }); setTimeout(() => { try { save(); } catch (e) {} }, 300); } } catch (e) {} s.impFix2 = true; }
  if (!s.impFix1) { try { const r = repairImport1(s); if (r) { s._t = Date.now(); s._impFixMsg = r; setTimeout(() => { try { save(); toast('Naprawiono rozkład: ' + r, 'ok'); } catch (e) {} }, 300); } } catch (e) {} s.impFix1 = true; }
  /* 10.23: każdy kurs ma wszystkie pola (brak „rodzaju” psuł widok); puste miesiące założone automatycznie ze złego planu (np. styczeń z podwójnymi kursami) – zbudowane od nowa z obiegów. Wpisy zostają nietknięte. */
  try { for (const p of s.prace || []) for (const ob of p.obiegi || []) for (const r of ob.rows || []) for (const f of ['rodz', 'nr', 'kurs', 'od', 'odj', 'do', 'prz', 'seria', 'km']) if (r[f] == null) r[f] = ''; } catch (e) { }
  /* 10.38: obiegi spoza Gdyni (np. PO1/PO2 Krzyż – Chojnice – Piła, obiegi Chojnic) wczytane wcześniej – usunięte z Prac i z zapamiętanego rozkładu; wpisy w kratkach takiego obiegu = zostaje */
  if (!s.impFix6) { try { const out = new Set(); const hasC = (p, ob) => ob.rows.some(r => p.cells && p.cells[r.uid] && Object.values(p.cells[r.uid]).some(v => v != null && v !== ''));
      for (const p of s.prace || []) if (p.obiegi) p.obiegi = p.obiegi.filter(ob => { if (obIsHome(ob.rows) || hasC(p, ob)) return true; out.add(ob.id); for (const r of ob.rows) if (p.cells) delete p.cells[r.uid]; return false; });
      const fP = P => { if (P && Array.isArray(P.obs)) P.obs = P.obs.filter(([id, L]) => { if (obIsHome(L)) return true; out.add(id); return false; }); };
      fP(s.planFile); if (s.planFileCal) for (const k of Object.keys(s.planFileCal)) fP(s.planFileCal[k]);
      if (out.size) { s._t = Date.now(); (s.log = s.log || []).unshift({ t: new Date().toISOString(), who: 'auto', txt: 'Usunięto obiegi spoza Gdyni: ' + [...out].join(', ') }); setTimeout(() => { try { save(); } catch (e) { } }, 300); } } catch (e) { } s.impFix6 = true; }
  if (!s.impFix5) { try { const used = q => Object.values(q.cells || {}).some(c => c && Object.keys(c).length); let n = []; for (const p of s.prace || []) if (p.auto && !used(p) && s.planFile && planFillMonth(s, p, p.cal, p.from.slice(0, 7))) n.push(p.name);
      if (n.length) { s._t = Date.now(); (s.log = s.log || []).unshift({ t: new Date().toISOString(), who: 'auto', txt: 'Odbudowano z obiegów puste miesiące: ' + n.join(', ') }); setTimeout(() => { try { save(); } catch (e) { } }, 300); } } catch (e) { } s.impFix5 = true; }
  s._newMonths = ensureMonths(s);
  if (s._newMonths.length) setTimeout(() => { try { save(); } catch (e) {} }, 0);
  return s;
}
/* co godzinę: czy nie trzeba założyć Pracy na kolejny miesiąc */
function monthWatch() {
  if (G.ed || (SimpleSheet.active && SimpleSheet.active.ed)) return; // nie przerywaj wpisywania – sprawdzi przy następnej okazji
  const made = ensureMonths(S); if (!made.length) { if (S.view === 'grid' && curPraca().auto) renderGrid(); return; }
  MECH.invalidate(); save(); if (S.view === 'grid') renderSheet(); else renderSheetTabs();
  if (typeof renderAll === 'function' && S.view !== 'grid') try { renderAll(); } catch (e) {}
  toast('Utworzono automatycznie: ' + made.join(', ') + ' (+ PALIWO i PK+PH) – szczegóły w Dzienniku zmian', 'ok');
}
/* ręcznie: „Utwórz następny miesiąc teraz” (bez czekania na 5 dni przed końcem) */
function monthNow() {
  if (typeof LIVE !== 'undefined' && LIVE.mode === 'view') { liveRoWarn(); return; }
  const before = JSON.stringify({ prace: S.prace, fmt: S.fmt || {} }); const cur0 = S.cur;
  const made = ensureMonths(S, null, true);
  if (!made.length) { toast('Następny miesiąc już istnieje (albo brak pełnego miesiąca, z którego można go utworzyć)', 'warn'); return; }
  const after = JSON.stringify({ prace: S.prace, fmt: S.fmt || {} }); const cur1 = S.cur;
  const put = (js, c) => { const o = JSON.parse(js); S.prace = o.prace; S.fmt = o.fmt; S.cur = S.prace.some(p => p.id === c) ? c : S.prace[0].id; S.tab = 'p:' + S.cur; save(); MECH.invalidate(); renderAll(); };
  undoStack.push({ label: 'Utworzenie miesiąca: ' + made.join(', '), custom: true, snap: true, undo: () => put(before, cur0), redo: () => put(after, cur1) }); redoStack.length = 0;
  MECH.invalidate(); save(); renderAll();
  toast('Utworzono: ' + made.join(', ') + ' – szczegóły w Dzienniku zmian (Ctrl+Z cofa)', 'ok');
}
function boot() {
  BOOT = JSON.parse($('#bootData').textContent);
  S = prepState(load());
  buildShell(); applyGfs(); if (typeof fmtInit === "function") fmtInit(); if (typeof mapExtBoot === "function") mapExtBoot(); G.planEdit = true; delete S.settings.planLock; { const b = $("#btnPlanEdit"); if (b) b.classList.toggle("on", G.planEdit); }
  initGridEvents();
  // nowy miesiąc się zaczął, a otwarty jest arkusz z poprzedniego – przejdź na ten sam arkusz bieżącego miesiąca
  try { const nowM = todayIso().slice(0, 7), m = curMonth(); if (m < nowM && months().includes(nowM)) { const k = curTabKey(); const cp = k.startsWith('p:') ? S.prace.find(x => x.id === k.slice(2)) : null; const tabs = sheetTabsAll().filter(x => monthOfKey(x.key) === nowM); const t = (cp ? tabs.find(x => x.key.startsWith('p:') && (S.prace.find(p => p.id === x.key.slice(2)) || {}).cal === cp.cal) : tabs.find(x => x.key[0] === k[0])) || tabs[0]; if (t) { S.tab = t.key; if (t.key.startsWith('p:')) S.cur = t.key.slice(2); } } } catch (e) { console.warn(e); }
  if (typeof initViews === 'function') initViews();
  renderAll();
  setTimeout(() => { try { if (typeof syMakeSample === 'function') syMakeSample(); } catch (e) { } }, 2500); /* przykłady po pełnym wczytaniu danych */
  tickClock(); setInterval(tickClock, 1000);
  setInterval(monthWatch, 3600e3); document.addEventListener('visibilitychange', () => { if (!document.hidden) monthWatch(); });
  { const nm = S._newMonths || []; if (nm.length) setTimeout(() => toast('Utworzono automatycznie: ' + nm.join(', ') + ' (+ PALIWO i PK+PH)', 'ok'), 1200); }
  delete S._newMonths;
  if (S.settings.firstRun) { S.settings.firstRun = false; save(); if (!document.body.classList.contains('simple')) setTimeout(() => toast('Witaj! F1 – skróty, Ctrl+K – paleta poleceń. Dane: Szkic planu obiegów (stan 26.11) + służby z Pracy EZT + SA.', 'ok'), 400); }
  applyBrand(); try { simpleApply(); } catch (e) { }
  if (typeof cloudInit === 'function') setTimeout(cloudInit, 0);
  if (typeof liveInit === 'function') try { liveInit(); } catch (e) { console.warn('live', e); }
  if (typeof safeInit === 'function') try { safeInit(); } catch (e) { console.warn('safe', e); }
}
window.addEventListener('DOMContentLoaded', boot);

/* po zamknięciu dowolnego okna fokus wraca do bieżącego arkusza (klawiatura działa od razu) */
(function () {
  const isDlg = n => n.nodeType === 1 && (n.classList.contains('modal-bg') || n.classList.contains('uiov') || n.classList.contains('modal'));
  new MutationObserver(ms => {
    if (!ms.some(m => [...m.removedNodes].some(isDlg))) return;
    setTimeout(() => {
      if (document.querySelector('.modal-bg,.uiov')) return; const a = document.activeElement;
      if (a && a !== document.body && a.isConnected && a.tagName !== 'IFRAME') return;
      if (S.view === 'grid') { const sh = typeof SimpleSheet !== 'undefined' && SimpleSheet.active; if (!curTabKey().startsWith('p:') && sh && sh.wrap && sh.wrap.isConnected) sh.wrap.focus({ preventScroll: true }); else gridFocus(); }
      else if (typeof refocus === 'function') refocus();
    }, 30);
  }).observe(document.body, { childList: true });
})();


/* ====================== TRYB PROSTY ======================
   Ten sam program i te same funkcje – tylko mniej przycisków na wierzchu, większe napisy.
   Rzadziej używane polecenia są w menu „⋯ Więcej”. Wyłączenie: Ustawienia albo „⋯ Więcej → Tryb pełny”. */
function simpleOn() { return !(S && S.settings && S.settings.simple === false); }
function simpleApply() {
  document.body.classList.toggle('simple', simpleOn());
  if (simpleOn() && S.settings.simple1 !== 1 && !(typeof LIVE !== 'undefined' && LIVE.mode === 'view')) { S.settings.simple1 = 1; S.settings.fmtHide = true; const b = $('#fmtBar'); if (b) b.style.display = 'none'; $('#btnFmt') && $('#btnFmt').classList.remove('on'); try { save(); } catch (e) { } }
}
function simpleSet(on) { S.settings.simple = !!on; save(); simpleApply(); if (S.view === 'grid') renderSheet(); toast(on ? 'Tryb prosty – mniej przycisków, reszta w „⋯ Więcej”' : 'Tryb pełny – wszystkie przyciski na wierzchu', 'ok'); }
function simpleMore(ev) {
  const r = ev.currentTarget.getBoundingClientRect();
  showContext(r.left, r.bottom + 4, [
    { hd: 'Wypełnianie' },
    { t: 'Wypełnij cały obieg tym pojazdem', k: 'Ctrl+Enter', f: () => fillObieg() },
    { t: 'Zatwierdź propozycje (stan z poprzedniej Pracy)', k: '', f: () => acceptProposals() },
    { t: 'Wpisz PK+PM w komórce', k: 'Alt+K', f: () => toggleTag('PK+PM') },
    { sep: 1 }, { hd: 'Widok' },
    { t: 'Pasek formatowania (kolory, czcionka) – pokaż / ukryj', k: 'Ctrl+F1', f: () => fmtToggleBar() },
    { t: 'Większe napisy w tabeli', k: 'Alt++', f: () => setGfs(1) },
    { t: 'Mniejsze napisy w tabeli', k: 'Alt+−', f: () => setGfs(-1) },
    { sep: 1 }, { hd: 'Inne' },
    { t: 'Szukaj poleceń', k: 'Ctrl+K', f: () => openPalette() },
    { t: 'Wszystkie skróty klawiszowe', k: 'F1', f: () => showHelp() },
    { t: simpleOn() ? 'Tryb pełny (wszystkie przyciski na wierzchu)' : 'Tryb prosty (mniej przycisków)', k: '', f: () => simpleSet(!simpleOn()) },
  ]);
}
function simpleHelp() {
  const Q = [
    ['Wpisać pojazd do pociągu', 'Kliknij komórkę dnia przy pociągu i wpisz numer, np. <b>1450</b> albo <b>22+1450</b>. Zatwierdź klawiszem <b>Enter</b>.'],
    ['Wpisać ten sam pojazd na cały obieg', 'Wpisz pojazd w pierwszej komórce, potem <b>⋯ Więcej → Wypełnij cały obieg</b> (albo Ctrl+Enter).'],
    ['Skopiować dzień z wczoraj', 'Kliknij w kolumnę dnia i naciśnij <b>Z dnia poprzedniego</b>.'],
    ['Cofnąć pomyłkę', 'Przycisk <b>↶ Cofnij</b> albo <b>Ctrl+Z</b>. Można cofać wiele razy.'],
    ['Znaleźć pociąg lub pojazd', 'Przycisk <b>Szukaj</b> (Ctrl+F), wpisz numer i naciśnij Enter.'],
    ['Zrobić sytuację taborową na nowy dzień', 'Na dole zakładka <b>SYTUACJA TABOROWA</b>, potem <b>＋ Nowy dzień</b>.'],
    ['Wydrukować / wysłać mailem', 'W sytuacji: <b>🖨 Drukuj A4</b> albo <b>⬇ Pobierz PDF / Excel</b>. W Pracy: <b>💾 Zapisz do Excela</b>.'],
    ['Sprawdzić, czy wszystko jest dobrze', 'Przycisk <b>Kontrola</b> u góry – lista błędów. Kliknij błąd, a program pokaże komórkę.'],
    ['Kolory w tabeli', 'Czerwona ramka – konflikt (ten sam pojazd w dwóch miejscach). Pomarańczowa – ostrzeżenie. Kreskowane – pociąg nie kursuje.'],
  ];
  const ov = h('div', { class: 'uiov', onclick: e => { if (e.target === ov) ov.remove(); } });
  const dl = h('div', { class: 'uidlg shelpdlg' });
  dl.innerHTML = '<h2>❓ Pomoc – jak to zrobić?</h2>' + Q.map(([t, d]) => `<details><summary>${t}</summary><p>${d}</p></details>`).join('') + '<p class="muted">Wszystkie skróty klawiszowe: klawisz F1. Każdą zmianę można cofnąć (Ctrl+Z).</p>';
  dl.append(h('button', { class: 'btn', style: 'margin-right:8px', onclick: () => { ov.remove(); tutOpen(); } }, '📖 Pełny samouczek krok po kroku'));
  const cl = h('button', { class: 'btn pri', onclick: () => ov.remove() }, 'Zamknij');
  dl.append(cl); ov.append(dl); document.body.append(ov);
  ov.addEventListener('keydown', e => { if (e.key === 'Escape') ov.remove(); }); { const f1 = dl.querySelector('summary'); (f1 || cl).focus({ preventScroll: true }); dl.scrollTop = 0; } /* otwiera się od góry – tytuł i pierwsze pytania widać */
}


/* ====================== PASEK FORMUŁY + SUWAK POWIĘKSZENIA (jak w Excelu) ====================== */

function fxCur() {
  if (S.view !== 'grid') return null;
  const sh = typeof SimpleSheet !== 'undefined' && SimpleSheet.active && SimpleSheet.active.wrap && SimpleSheet.active.wrap.isConnected ? SimpleSheet.active : null;
  if (sh && $('#gridwrap').style.display === 'none') { const row = sh.rows[sh.sel.r], col = sh.cols[sh.sel.c]; if (!row || !col) return null;
    return { name: colName(sh.sel.c) + (sh.sel.r + 1), val: String(sh.val(row, col) ?? ''), ro: !sh.canEdit(row, col) || fxRo(), sh }; }
  if (typeof G === 'undefined' || !G.rows) return null; const row = G.rows[G.sel.r], col = G.cols[G.sel.c]; if (!row || !col) return null;
  const td = $(`#gridwrap td[data-r="${G.sel.r}"][data-c="${G.sel.c}"]`);
  const tx = () => td ? td.textContent.replace(/^[−+–]\s*/, '').replace(/[▾▸✎]/g, '').trim() : '';
  let v = ''; try { v = col.date && !row.sum ? getCell(curPraca(), row.r.uid, col.date) || '' : String(cellText(row, col, curPraca()) ?? ''); } catch (e) { v = tx(); }
  return { name: colName(G.sel.c) + (G.sel.r + 4), val: String(v), ro: !isEditable(row, col) || fxRo() };
}
document.addEventListener('input', e => { try { if (e.target && e.target.id !== 'fxInp' && e.target.classList && e.target.classList.contains('editor') || (e.target && e.target.closest && e.target.closest('.gridwrap.ss') && e.target.tagName === 'INPUT')) fxUpdate(); } catch (er) { } }, true);
function fxRo() { return typeof LIVE !== 'undefined' && LIVE.mode === 'view'; }
function fxUpdate() {
  const bar = $('#fxBar'); if (!bar) return; const inp = $('#fxInp');
  if (document.activeElement === inp) { const c0 = fxCur(); if (c0) { inp.readOnly = c0.ro; inp.classList.toggle('ro', c0.ro); } return; }
  const c = fxCur(); bar.style.display = c ? '' : 'none'; if (!c) return;
  const ei = c.sh ? (c.sh.ed && c.sh.ed.inp) : (typeof G !== 'undefined' && G.ed && G.ed.inp); $('#fxName').textContent = c.name; inp.value = ei ? ei.value : c.val; inp.readOnly = c.ro; inp.classList.toggle('ro', c.ro);
}
function fxCommit() {
  const inp = $('#fxInp'); const v = inp.value; const c = fxCur(); inp.blur(); if (!c || c.ro) return fxUpdate();
  if (v === c.val) return fxUpdate();
  window._fxEdit = c.val; /* 10.82: poprawka z paska fx – formatowanie fragmentów zostaje (agM.js agmPost) */
  if (c.sh) { c.sh.wrap.focus(); c.sh.edit(v); setTimeout(() => { c.sh.ed && c.sh.commit(); window._fxEdit = null; fxUpdate(); }, 0); }
  else { $('#gridwrap').focus(); startEdit(v); setTimeout(() => { G.ed && commitEdit(); window._fxEdit = null; fxUpdate(); }, 0); }
}
(function fxInit() {
  const go = () => {
    const inp = $('#fxInp'); if (!inp) return;
    inp.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); fxCommit(); } else if (e.key === 'Escape') { e.preventDefault(); inp.blur(); fxUpdate(); ($('#gridwrap').style.display === 'none' && SimpleSheet.active ? SimpleSheet.active.wrap : $('#gridwrap')).focus(); } e.stopPropagation(); });
    // jak w Excelu: kliknięcie poza paskiem fx zatwierdza poprawkę (do komórki, którą poprawiano – zanim zmieni się zaznaczenie)
    let fxC = null; inp.addEventListener('focus', () => { fxC = fxCur(); });
    document.addEventListener('mousedown', e => { if (document.activeElement !== inp || e.target === inp) return; const c = fxC, v = inp.value; fxC = null; if (!c || c.ro || v === c.val) return; try { window._fxEdit = c.val; const sh = c.sh; if (sh) { sh.edit(v); sh.ed && sh.commit(); } else { startEdit(v); G.ed && commitEdit(); } } catch (er) { console.warn('fx', er); } window._fxEdit = null; }, true);
    $('#fxName').addEventListener('click', () => { typeof xlGoto === 'function' && xlGoto(); });
    const r = $('#zoomR'); r.addEventListener('input', () => { $('#zoomV').textContent = r.value + '%'; }); r.addEventListener('change', () => { const g = Math.min(1.5, Math.max(0.65, +r.value / 100)); const d = g - (S.settings.gfs || 1); if (Math.abs(d) > 0.001) { S.settings.gfs = g; save(); applyGfs(); G.fitW = {}; G._fitC = {}; if (S.view === 'grid') renderSheet(); } zoomUpd(); });
    let last = '';
    setInterval(() => { try { const c = fxCur(); const k = c ? c.name + '|' + c.val + '|' + S.view : 'x' + S.view; if (k !== last) { last = k; fxUpdate(); } zoomUpd(); } catch (e) { } }, 250);
  };
  document.readyState === 'loading' ? document.addEventListener('DOMContentLoaded', go) : setTimeout(go, 0);
})();
function zoomUpd() { const r = $('#zoomR'); if (!r || document.activeElement === r) return; const p = Math.round((S.settings.gfs || 1) * 100); if (+r.value !== p) r.value = p; const t = p + '%'; if ($('#zoomV').textContent !== t) $('#zoomV').textContent = t; const d = S.view === 'grid' ? '' : 'none'; if ($('#zoomSl').style.display !== d) $('#zoomSl').style.display = d; }

/* ZNAK WODNY – herb POLREGIO zawsze: strażnik przywraca go po każdym otwarciu zakładki, widoku, nowego miesiąca */
function wmEnsure() { try { if (!document.body.style.getPropertyValue('--wm')) applyBrand(); document.body.style.removeProperty('--wm2'); } catch (e) { } }
renderSheet = (f => function () { const r = f.apply(this, arguments); wmEnsure(); return r; })(renderSheet);
showView = (f => function () { const r = f.apply(this, arguments); wmEnsure(); return r; })(showView);
if (typeof ensureMonths === 'function') ensureMonths = (f => function () { const r = f.apply(this, arguments); wmEnsure(); return r; })(ensureMonths);

/* ====================== SAMOUCZEK – instrukcja obsługi krok po kroku (dla każdego) ====================== */
/* Każdy rozdział: tytuł, słowa do szukania, proste kroki, wskazówka i „Pokaż mi” (otwiera miejsce w programie i podświetla przycisk). */
const TUT = [
  { g: 'Na początek', t: 'Jak wygląda program – co gdzie jest', ic: '🧭', kw: 'ekran start początek menu gdzie wygląd',
    s: ['Na <b>samej górze</b> (czerwony pasek) jest nazwa programu, wybrany <b>miesiąc</b> i zegar.',
      'Pod spodem jest <b>menu</b>: <b>Praca</b>, <b>Mapa 3D</b>, <b>Tabor</b>, <b>Rozkład / import</b>, <b>Ustawienia</b>. Kliknij, aby przejść.',
      'Po prawej: <b>✔ Jutro</b> (czy wszystko gotowe na jutro), <b>Kontrola</b> (lista błędów), <b>❓ Pomoc</b> i ten <b>📖 Samouczek</b>.',
      'Na <b>dole ekranu</b> są <b>zakładki</b> – tak jak arkusze w Excelu: prace, PALIWO, PK+PH, SYTUACJA TABOROWA.',
      'Na samym dole jest <b>pasek stanu</b>: „Zapisano …” i suwak wielkości tabeli.'],
    tip: 'Nie bój się klikać – każdą zmianę można cofnąć przyciskiem <b>↶ Cofnij</b>.', show: { view: 'grid', sel: '#nav' } },
  { g: 'Na początek', t: 'Zapisywanie – czy muszę coś zapisywać?', ic: '💾', kw: 'zapis zapisz zapisać zapisywanie utrata danych zamknąć',
    s: ['<b>Nie musisz.</b> Program zapisuje wszystko sam, od razu po każdej zmianie.',
      'Na dole po prawej widać napis <b>„Zapisano 09:47”</b> – to znaczy, że zapisane.',
      'Możesz spokojnie zamknąć program i otworzyć go później – wszystko będzie na miejscu.'],
    tip: 'Program robi też sam kopie zapasowe – rozdział „Kopie zapasowe”.', show: { view: 'grid', sel: '#saveInd' } },
  { g: 'Na początek', t: 'Wybór miesiąca', ic: '📅', kw: 'miesiąc styczeń luty grudzień zmiana miesiąca rok',
    s: ['U góry kliknij przycisk z nazwą miesiąca, np. <b>GRUDZIEŃ 2026</b>.',
      'Wybierz miesiąc z listy.',
      'Na dole pokażą się zakładki tego miesiąca.'],
    tip: 'Nowe miesiące program przygotowuje sam.', show: { view: 'grid', sel: '#monSel' } },
  { g: 'Na początek', t: 'Zakładki na dole (D, C, PALIWO, PK+PH, SYTUACJA)', ic: '🗂', kw: 'zakładka zakładki arkusz dół (d) (c) dni robocze weekend święta',
    s: ['Kliknij zakładkę na dole, aby ją otworzyć.',
      '<b>w (D)</b> – praca na <b>dni robocze</b> (poniedziałek–piątek).',
      '<b>w (C)</b> – praca na <b>soboty, niedziele i święta</b>.',
      '<b>PALIWO</b> – tankowania, <b>PK+PH</b> – przeglądy, <b>SYTUACJA TABOROWA</b> – stan taboru na dany dzień.'],
    show: { view: 'grid', sel: '#sheettabs' } },
  { g: 'Praca – codzienne wpisy', t: 'Wpisać pojazd do pociągu', ic: '🚆', kw: 'wpisz pojazd pociąg obsada skład numer jednostka komórka dzień wpisać',
    s: ['Otwórz zakładkę pracy na dole (np. <b>GRUDZIEŃ w (D)</b>).',
      'Znajdź wiersz z pociągiem i kolumnę z dniem (u góry tabeli są dni).',
      'Kliknij tę komórkę <b>jeden raz</b>.',
      'Wpisz numer pojazdu, np. <b>1450</b>. Gdy jedzie kilka pojazdów razem, wpisz z plusem: <b>22+1450</b>.',
      'Naciśnij <b>Enter</b>. Gotowe.'],
    tip: 'Podczas pisania program pokazuje listę podpowiedzi – możesz kliknąć właściwy pojazd.', show: { view: 'grid', tab: 'p', sel: '#gridwrap .gmain td.d' } },
  { g: 'Praca – codzienne wpisy', t: 'Poprawić albo usunąć wpis', ic: '✏️', kw: 'popraw poprawić zmień zmienić usuń usunąć skasuj delete błąd pomyłka',
    s: ['<b>Zmienić:</b> kliknij komórkę i po prostu wpisz nowy numer – stary zniknie. Enter.',
      '<b>Dopisać coś na końcu:</b> kliknij komórkę dwa razy (albo klawisz F2), dopisz, Enter.',
      '<b>Czcionki w Pracy (10.61)</b>: rozkład od Rodzaju poc. do Przyj. – zawsze 17 (każda Praca D/C, każdy miesiąc i rok); numery jednostek w dniach – 16. Sytuacja – wszystko od Lp do UWAG – 22. Nic nie trzeba ustawiać.', '<b>Sprawdź plan (10.61)</b>: Ustawienia → zaznacz „✔ Sprawdź plan”. W Pracy kliknij „✔ Sprawdź plan” – z prawej lista błędów; wybierz „Zaznaczony dzień”, „Od dziś” albo „Cały miesiąc”. Kliknij pozycję – komórka zostanie zaznaczona; popraw i kliknij 🔄, Esc zamyka listę.', '<b>Awaria – zastępstwo (10.61)</b>: Ustawienia → zaznacz „🛠 Podpowiedź zastępstwa przy awarii”. W Pracy prawy przycisk na komórce z pojazdem → „🛠 Awaria – podpowiedz zastępstwo”. Najlepsze pojazdy są na górze (żółte = ostrzeżenie, np. mało km do P1). „Podmień” – zmiana tylko w tym obiegu od tego kursu; Ctrl+Z cofa.', '<b>Przekazanie zmiany (10.61)</b>: Ustawienia → zaznacz „Raport przekazania zmiany”. W Sytuacji kliknij „📋 Przekazanie zmiany” – dzień i zmiana (7–19 / 19–7) ustawią się same. Dopisz notatki → „Drukuj” (1 kartka A4). Kolega wpisuje nazwisko lub inicjały → „Przyjąłem”.', '<b>Komunikaty (10.61)</b>: paski z komunikatami nie wyskakują (żadna zakładka). Zostają tylko paski błędów i pytania.', '<b>Czcionki (10.60)</b>: Sytuacja – Lp…Położenie 22, Uwagi 20 (zawsze, same); hala domyślnie 22 (zmienisz wstążką: Aa Formatowanie → rozmiar). PALIWO 17. Nic nie trzeba ustawiać.', '<b>Prognoza przeglądów EZT (10.60)</b>: PK+PH → w nagłówku kliknij „🔢 Prognoza EZT: WYŁ.” – zmieni się na WŁ. i w kalendarzu pojawią się przewidywane P1/P2/PH dla EZT. Drugi klik wyłącza.', '<b>Dopisać coś na początku albo w środku</b> (np. w Uwagach Sytuacji): kliknij dwa razy dokładnie w miejscu, gdzie chcesz pisać – kursor stanie tam, jak w Excelu (10.59). F2 stawia kursor na końcu.',
      '<b>Usunąć:</b> kliknij komórkę i naciśnij klawisz <b>Delete</b>.'],
    show: { view: 'grid', tab: 'p', sel: '#gridwrap .gmain td.d' } },
  { g: 'Praca – codzienne wpisy', t: 'Cofnąć pomyłkę', ic: '↶', kw: 'cofnij cofnąć pomyłka ponów ctrl+z przywróć',
    s: ['Kliknij przycisk <b>↶ Cofnij</b> (albo klawisze <b>Ctrl+Z</b>).',
      'Możesz cofać wiele razy – krok po kroku.',
      'Jeśli cofniesz za dużo – <b>↷ Ponów</b> przywraca.'],
    show: { view: 'grid', tab: 'p', sel: '#gridTools button[onclick^="undoRedo(false)"]' } },
  { g: 'Praca – codzienne wpisy', t: 'Skopiować obsadę z dnia poprzedniego', ic: '📋', kw: 'kopiuj wczoraj dzień poprzedni z dnia poprzedniego powiel',
    s: ['Kliknij komórkę w kolumnie dnia, który chcesz wypełnić (możesz zaznaczyć kilka myszką).',
      'Kliknij przycisk <b>Z dnia poprzedniego</b>.',
      'Program wpisze te same pojazdy co w poprzednim dniu kursowania.'],
    show: { view: 'grid', tab: 'p', sel: '#gridTools button[onclick^="copyPrevDay"]' } },
  { g: 'Praca – codzienne wpisy', t: 'Ten sam pojazd na cały obieg', ic: '🔁', kw: 'obieg cały wypełnij obieg ctrl+enter',
    s: ['Wpisz pojazd w pierwszej komórce obiegu i zostań w niej.',
      'Kliknij <b>⋯ Więcej</b> → <b>Wypełnij obieg</b> (albo Ctrl+Enter).',
      'Pojazd wpisze się do wszystkich pociągów tego obiegu w tym dniu.'],
    show: { view: 'grid', tab: 'p', sel: '#gridTools .smore' } },
  { g: 'Praca – codzienne wpisy', t: 'Oznaczyć PALIWO albo NAPRAWĘ', ic: '⛽', kw: 'paliwo tankowanie naprawa oznacz znacznik pk+pm',
    s: ['Kliknij komórkę z pojazdem.',
      'Kliknij <b>⛽ PALIWO</b> albo <b>NAPRAWA</b> – program dopisze to do pojazdu.',
      'Kliknij ten sam przycisk jeszcze raz, aby zdjąć oznaczenie.'],
    show: { view: 'grid', tab: 'p', sel: '#gridTools button[onclick^="toggleTag(\'PALIWO\')"]' } },
  { g: 'Praca – codzienne wpisy', t: 'Maszynista i numer służby', ic: '👤', kw: 'maszynista służba drużyna nazwisko nr służby',
    s: ['Kolumny <b>NR SŁUŻBY</b> i <b>MASZYNISTA 1</b> są po lewej stronie tabeli.',
      'Kliknij komórkę, wpisz i naciśnij Enter – tak samo jak pojazd.'],
    show: { view: 'grid', tab: 'p', sel: '#gridwrap .fzpane td.m' } },
  { g: 'Szukanie i sprawdzanie', t: 'Znaleźć pociąg, pojazd albo obieg', ic: '🔎', kw: 'szukaj znajdź gdzie jest pociąg pojazd przejdź ctrl+f ctrl+g',
    s: ['Kliknij <b>Szukaj</b> (albo Ctrl+F).',
      'Wpisz numer pociągu albo pojazdu i naciśnij <b>Enter</b>.',
      'Strzałki <b>↑ ↓</b> obok przechodzą do następnego wyniku. <b>✕</b> zamyka szukanie.'],
    tip: 'Klawisze Ctrl+G – „Przejdź do”: numer pociągu, obieg albo dzień miesiąca.', show: { view: 'grid', tab: 'p', sel: '#gridTools button[onclick^="openSearch"]' } },
  { g: 'Szukanie i sprawdzanie', t: 'Kontrola – czy wszystko dobrze?', ic: '⚠️', kw: 'kontrola błędy błąd konflikt ostrzeżenie czerwona ramka sprawdź',
    s: ['Kliknij <b>Kontrola</b> u góry po prawej (liczba obok = ile jest uwag).',
      'Otworzy się lista. Kliknij uwagę – program pokaże tę komórkę.',
      'Kolory w tabeli: <b>czerwona ramka</b> – ten sam pojazd w dwóch miejscach naraz; <b>pomarańczowa</b> – ostrzeżenie; <b>kreskowane tło</b> – pociąg tego dnia nie jedzie.'],
    show: { view: 'grid', sel: '#issBadge' } },
  { g: 'Szukanie i sprawdzanie', t: 'Gotowość na jutro', ic: '✔', kw: 'jutro gotowość następny dzień plan sprawdź',
    s: ['Kliknij <b>✔ Jutro</b> u góry.',
      'Program pokaże, czy każdy kurs na jutro ma pojazd i drużynę, czy są przeglądy i pojazdy poza Gdynią.'],
    show: { view: 'grid', sel: '#nav button[onclick]', text: 'Jutro' } },
  { g: 'Sytuacja taborowa i liczniki', t: 'Sytuacja taborowa na nowy dzień', ic: '🗓', kw: 'sytuacja taborowa nowy dzień dodaj dzień stan taboru',
    s: ['Na dole kliknij zakładkę <b>SYTUACJA TABOROWA</b>.',
      'Otwórz dzień, z którego robisz kopię (np. <b>13/14</b> na dole), i kliknij <b>＋ Nowy dzień</b> – program zrobi <b>14/15</b> jako kopię 13/14 i od razu go otworzy. Działa tak samo przez koniec miesiąca i roku (31/01 → 01/02).',
      'Popraw to, co się zmieniło: kliknij komórkę, wpisz, Enter.',
      '<b>Szare</b> wpisy to podpowiedzi programu – przycisk <b>Wpisz podpowiedzi</b> wpisuje je na stałe.'],
    show: { view: 'grid', tab: 'y', sel: '.syadd' } },
  { g: 'Sytuacja taborowa i liczniki', t: 'Wydrukować albo wysłać sytuację', ic: '🖨', kw: 'drukuj druk wydruk pdf mail wyślij wysłać excel pobierz',
    s: ['Otwórz zakładkę <b>SYTUACJA TABOROWA</b>.',
      '<b>🖨 Drukuj A4</b> – drukuje na kartce A4.',
      '<b>⬇ Pobierz PDF / Excel</b> – <b>ta zakładka</b> albo <b>cały miesiąc</b> (każdy dzień + liczniki). Otworzy się okno <b>Zapisz jako</b> – wybierz pulpit albo dowolny folder. W Firefoksie: Ustawienia → Ogólne → Pobieranie → „Zawsze pytaj, gdzie zapisać pliki”; w Safari: Ustawienia → Ogólne → „Pytaj przy każdym pobieraniu”.',
      'Druk z Excela: Plik → Drukuj – cała kartka mieści się w ramce (10.57: ramka przypięta do komórek, na każdym komputerze tak samo).', 'Wydruk z Excela i z PDF jest tej samej wielkości co z programu (10.58): Excel – Plik → Drukuj, zostaw „Dopasuj arkusz do jednej strony”; PDF – Drukuj, rozmiar „Rzeczywisty” lub „Dopasuj”.', 'Plik wygląda jak w programie: kolory, pogrubienia, znak wodny, nazwy grup, także szare podpowiedzi (po wczytaniu pliku z powrotem nadal są tylko podpowiedziami). W Excelu każdy dzień to osobna zakładka (kolor jak na pasku dni), ustawiona do druku na 1 stronie A4.'],
    show: { view: 'grid', tab: 'y', sel: '#sheethost', text: 'Drukuj' } },
  { g: 'Arkusze', t: 'Usunąć zakładkę (dzień sytuacji, liczniki, PALIWO, PK+PH, Praca D/C)', ic: '🗑', kw: 'usuń zakładkę usunąć arkusz dzień sytuacji liczniki paliwo pk ph praca miesiąc skasuj zakładka przywróć',
    s: ['Każdą zakładkę, w każdym miesiącu, usuniesz tak jak w Excelu: <b>prawy przycisk myszy na nazwie zakładki</b> (na dolnym pasku albo na pasku dni sytuacji: 13/14, 14/15…) → <b>🗑 Usuń zakładkę</b>.',
      'Albo otwórz zakładkę i kliknij <b>🗑 Usuń zakładkę</b> w prawym dolnym rogu.',
      'Pomyłka? <b>Ctrl+Z</b> przywraca. Usunięte PALIWO / PK+PH przywrócisz też z menu prawego przycisku (↺ Przywróć).',
      'Usuniętą zakładkę przywrócisz od razu klawiszami <b>Ctrl+Z</b>. Później: <b>⋯ Więcej → Kopie zapasowe…</b> – przed usunięciem Pracy program sam robi kopię. Nową Pracę utworzysz: prawy przycisk na zakładce → <b>＋ Utwórz Pracę (D/C) na następny miesiąc</b>.'],
    show: { view: 'grid', sel: '#sheettabs', text: 'Usuń zakładkę' } },
  { g: 'Sytuacja taborowa i liczniki', t: 'Oznaczenia pojazdów spalinowych (numery z tablicy)', ic: '🏷', kw: 'oznaczenia spalinowe numer pojazdu 60 sa136 sa133 sa137 sa138 36wehb pkm chojnice gdynia wykaz tablica karton',
    s: ['Na dolnym pasku, w każdym miesiącu, jest zakładka <b>OZNACZENIA SA</b> – mała tabelka: numer z wykazu i pojazd (np. <b>60 = SA136-007</b>), pojazdy z Gdyni i z Chojnic.',
      'To jedna lista dla wszystkich miesięcy – zmiana w grudniu jest od razu w styczniu, lutym i dalej.',
      'Edytujesz jak w Excelu. Nowy pojazd: wpisz w ostatnim wierszu <b>＋</b> albo <b>＋ Dodaj wiersz</b>. Usuwanie: <b>Ctrl+Delete</b>. <b>Ctrl+Z</b> cofa.'],
    show: { view: 'grid', sel: '#sheettabs', text: 'OZNACZENIA SA' } },
  { g: 'Arkusze', t: 'Wstążka jak w Excelu (Narzędzia główne, Wstawianie, Układ strony, Formuły, Dane, Recenzja, Widok)', ic: '🎀', kw: 'wstążka excel narzędzia główne wstawianie układ strony formuły dane recenzja widok wykres tabela przestawna sortuj filtr autosumowanie marginesy orientacja nagłówek stopka linie siatki powiększenie zablokuj okienka komentarze poprawność danych usuń duplikaty tekst jako kolumny',
    s: ['Kliknij <b>Aa Formatowanie</b> – pod paskiem pojawia się wstążka z kartami jak w Excelu: <b>Narzędzia główne, Wstawianie, Układ strony, Formuły, Dane, Recenzja, Widok</b>.',
      'Działa na każdej zakładce (Praca, PALIWO, PK+PH, Liczniki, Sytuacja, Oznaczenia) i w każdym miesiącu. Zaznacz komórki, potem wybierz polecenie z karty.',
      'Przykłady: <b>Formuły → Autosumowanie</b>, <b>Wstawianie → Wykres / Tabela przestawna</b>, <b>Dane → Sortuj, Filtr, Usuń duplikaty, Poprawność danych</b>, <b>Układ strony → Marginesy, Orientacja, Obszar wydruku</b>, <b>Widok → Linie siatki, Powiększenie, Zablokuj okienka</b>.',
      'Wszystko cofasz <b>Ctrl+Z</b>.'],
    show: { view: 'grid', tab: 'p', sel: '#btnFmt' } },
  { g: 'Arkusze', t: 'Menu prawego przycisku na komórce (Wytnij, Wstaw, Usuń, Filtruj ▸, Sortuj ▸, Hiperłącze…)', ic: '🖱', kw: 'prawy przycisk menu komórki wytnij kopiuj wklej specjalnie wstaw usuń przesuń komórki wyczyść zawartość filtruj sortuj komentarz formatuj komórki lista rozwijana definiuj nazwę hiperłącze ctrl+k',
    s: ['Kliknij <b>prawym przyciskiem</b> na komórce – u góry jest mały pasek formatowania, niżej polecenia jak w Excelu.',
      '<b>Wstaw… / Usuń…</b> – przesuń komórki w dół / w prawo, cały wiersz albo kolumnę. <b>Filtruj ▸</b> – po wartości, kolorze komórki lub czcionki. <b>Sortuj ▸</b> – A→Z, Z→A, kolor na górze, sortowanie niestandardowe.',
      '<b>Wybierz z listy rozwijanej…</b> (Alt+↓) podpowiada wartości z kolumny. <b>Definiuj nazwę…</b> – nazwa wpisana potem w polu adresu (lewy górny róg) skacze do komórki. <b>Hiperłącze…</b> (Ctrl+K) – Ctrl+klik otwiera.'],
    show: { view: 'grid', tab: 'p', sel: '#gridwrap' } },
  { g: 'Arkusze', t: 'Menu prawego przycisku na zakładce (Zmień nazwę, Kolor karty, Ukryj, Chroń arkusz…)', ic: '📑', kw: 'zakładka karta arkusz zmień nazwę przenieś kopiuj kolor karty ukryj odkryj chroń arkusz ochrona wyświetl kod zaznacz wszystkie arkusze wstaw',
    s: ['Kliknij <b>prawym przyciskiem na zakładce</b> na dolnym pasku: <b>Wstaw…, Usuń, Zmień nazwę, Przenieś lub kopiuj…, Wyświetl kod (tylko w trybie pełnym), Chroń arkusz…, Kolor karty ▸, Ukryj, Odkryj…, Zaznacz wszystkie arkusze</b>.',
      '<b>Chroń arkusz</b> blokuje wpisy, wklejanie i formatowanie na tej zakładce (🔒 przy nazwie). Odblokujesz tak samo.',
      '<b>Zaznacz wszystkie arkusze</b> + <b>Zapisz do Excela</b> zapisuje cały miesiąc razem z sytuacją taborową.'],
    show: { view: 'grid', sel: '#sheettabs' } },
  { g: 'Arkusze', t: 'Wstawić / usunąć kolumnę z dniem w Pracy (D, C, H)', ic: '📅', kw: 'kolumna dzień wstaw kolumnę usuń kolumnę dodaj dzień grudzień praca d c h wigilia święto przenieś dzień',
    s: ['W Pracy kliknij <b>prawym przyciskiem na nagłówek dnia</b> (np. 16) → <b>Wstaw kolumnę z dniem…</b> albo <b>Usuń kolumnę</b>. To samo jest w menu prawego przycisku na komórce.',
      'Jak w Excelu: kliknij nagłówek dnia (cała kolumna) i naciśnij <b>Ctrl+Shift++</b> (wstaw następny dzień) albo <b>Ctrl+-</b> (usuń).',
      'Dzień spoza kalendarza, np. 24.12 dopisany do (D), kursuje w tym arkuszu jak (D) i sam znika z (C). Usunięcie oddaje go z powrotem do (C).',
      'Wpisy taboru w usuniętej kolumnie są zapamiętane – <b>Ctrl+Z</b> albo ponowne wstawienie dnia je przywraca.'],
    show: { view: 'grid', tab: 'p', sel: '#gridwrap thead', text: 'nagłówek dnia' } },
  { g: 'Arkusze', t: 'Wpisać ręcznie km w żółtym wierszu „stan na koniec dnia”', ic: '✎', kw: 'stan na koniec dnia żółty wiersz km od p1 licznik kilometry ręcznie wpisz korekta podsumowanie obiegu',
    s: ['W Pracy kliknij <b>żółtą komórkę</b> pod obiegiem (wiersz „stan na koniec dnia”) w danym dniu i zacznij pisać liczbę km albo naciśnij <b>Enter</b>.',
      'Kilka pojazdów w obiegu – wpisz po kolei, oddzielone <b>;</b> (np. <b>12 345; 8 000</b>).',
      'Wpis ręczny ma znaczek <b>✎</b>; kolejne dni liczą się dalej od wpisanej liczby. <b>Delete</b> – znowu liczy program. <b>Ctrl+Z</b> cofa.'],
    show: { view: 'grid', tab: 'p', sel: '#gridwrap tr.sumr', text: 'stan na koniec dnia' } },
  { g: 'Sytuacja taborowa i liczniki', t: 'Dodać / usunąć wiersz, zmienić nazwę grupy', ic: '➕', kw: 'dodaj wiersz wstaw wiersz nowy pojazd jednostka z innego zakładu hala rzut usuń wiersz nazwa grupy zmień nazwę edytuj formatuj',
    s: ['Nowy pojazd (np. z innego zakładu): <b>＋ Dodaj wiersz</b> (albo <b>Ctrl+Shift++</b>, jak w Excelu) i wpisz serię z numerem, np. <b>SA134-012</b>. Wiersz trafi do właściwej grupy i przejdzie na kolejne dni.',
      'Kolejny wiersz w hali: zaznacz wiersz w <b>I / II / III RZUT – HALA</b> i kliknij <b>＋ Dodaj wiersz</b>.',
      'Usunięcie wiersza (dowolnego pojazdu albo wiersza w hali): zaznacz go i <b>Ctrl+Delete</b> (Ctrl+Z cofa). Tak samo w <b>Licznikach</b> (＋ Dodaj wiersz / Ctrl+Delete). Nowy pojazd w całym taborze: <b>PK+PH</b> → prawy przycisk → <b>Wstaw pojazd do taboru</b> (Ctrl+Shift++), usunięcie: Ctrl+Delete.',
      'Nazwa grupy (np. ELEKTRYCZNE ZESPOŁY TRAKCYJNE): <b>dwuklik</b> na nazwie albo zaznacz ją i zacznij pisać.',
      'Każdą komórkę można nadpisać jak w Excelu – także <b>Lp, Seria, Numer</b> (w Licznikach <b>Lp, Pojazd</b>). Delete przywraca wartość z programu.',
      'Kolory, pogrubienia, podkreślenia, czcionki, ramki – w każdej komórce, także na paskach grup: <b>Aa Formatowanie</b>, Ctrl+B / Ctrl+U albo prawy przycisk myszy – jak w Excelu.'],
    show: { view: 'grid', tab: 'y', sel: '#sheethost', text: 'Dodaj wiersz' } },
  { g: 'Sytuacja taborowa i liczniki', t: 'Liczniki kilometrów', ic: '🔢', kw: 'licznik liczniki kilometry km stan licznika motogodziny',
    s: ['Liczniki spisujemy w <b>ostatnim dniu miesiąca</b>. Na dole otwórz ostatnie liczniki (np. <b>30.11-01.12</b>).',
      'Kliknij <b>＋ Nowe liczniki</b> – program zrobi liczniki na koniec następnego miesiąca (<b>31.12-01.01</b>): ta sama tabela pojazdów, a kilometry, motogodziny i położenie są puste.',
      'Przy każdym pojeździe wpisz położenie i stan licznika – <b>same cyfry</b>, np. <b>245532</b>. Pojazdy spalinowe: także motogodziny. Enter.',
      'Pola bez wpisu są puste – wpisujesz tylko to, co odczytałeś z licznika (bez szarych podpowiedzi).',
      'Gdy wszystko jest wpisane, kliknij <b>⇢ Przepisz km do programu</b> – stany liczników trafią do kolumny <b>Licznik dziś</b> w PK+PH i do kart pojazdów.'],
    show: { view: 'grid', tab: 'l', sel: '#sheethost' } },
  { g: 'Paliwo i przeglądy', t: 'CYKL PRZEGLĄDÓW krok po kroku (PK / P1, P2, PH) – jak to działa', ic: '🚦', kw: 'cykl przeglądów międzyprzeglądowy pk p1 p2 ph hamulec tolerancja granica dni km kolor zielony żółty czerwony jak działa krok po kroku',
    s: [
      '<b>1. Włączanie:</b> w tytule PK+PH przycisk <b>🚦 Licznik przeglądów: WYŁ. / WŁ.</b> – domyślnie WYŁ. (kalendarz wygląda jak wcześniej). Kliknij, żeby włączyć licznik dni i km, kolory i P1? w kalendarzu; kliknij jeszcze raz – wyłączy.', '<b>1. Co to jest.</b> Każdy pojazd musi mieć przegląd co jakiś czas: <b>P1</b> (to samo co <b>PK</b>), <b>P2</b> (większy) i <b>PH</b> (próba hamulca). Granica to <b>km</b> albo <b>dni</b> – <b>co pierwsze wypadnie, to obowiązuje</b>.',
      '<b>2. Przykład SA138-001:</b> P1 co <b>3 600 km</b> albo co <b>6 dni</b>, tolerancja km +10% = <b>3 960 km</b>, tolerancja dni +12 h. Przegląd zrobiony 11-go → następny najpóźniej 17-go albo po 3 600 km, jeśli przejedzie je wcześniej.',
      '<b>3. Co robisz Ty:</b> wejdź w zakładkę <b>PK+PH</b> danego miesiąca, kliknij dzień przy pojeździe i wpisz <b>P1</b> (albo PK, P2, PH) – w dniu, w którym przegląd był zrobiony. Skróty: Alt+1 = P1, Alt+2 = P2, Alt+H = PH. Nic więcej nie musisz wpisywać.',
      '<b>4. Co robi program:</b> od następnego dnia liczy sam. W każdym dniu (do dziś) w kalendarzu widać 2 linijki: <b>P1 · 4/6 dni</b> = 4 dni od przeglądu, granica 6 dni; pod spodem <b>2 100/3 600</b> = km od przeglądu (z Pracy taborowej) / granica km.',
      '<b>5. Kolory</b> (napis i pasek na dole dnia): <b>🟢 zielony</b> – wszystko dobrze. <b>🟡 żółty</b> – blisko granicy (85%) / dzień terminu – przegląd trzeba zaplanować. <b>🔴 czerwony</b> – pojazd <b>jedzie na tolerancji</b> (granica krytyczna). <b>🔴 z „!”</b> – ponad tolerancję, przegląd zaległy.',
      '<b>6. Tolerancja:</b> po przekroczeniu zwykłej granicy km program pokazuje granicę z tolerancją, np. <b>3 700/3 960 tol.</b> Pojazdy bez tolerancji (np. EN57 1 700 km, EN57ALd „ani km więcej”) od razu są czerwone po granicy.',
      '<b>7. P1, P2, PH razem:</b> domyślnie widać P1. Gdy P2 albo PH jest pilniejszy (żółty / czerwony), w dniu pokazuje się P2 / PH. <b>Najedź myszą na dzień</b> – zobaczysz wszystkie trzy, z granicami i tolerancją. P2 liczy się też jako P1 (po P2 cykl P1 zaczyna się od nowa); P1 i P2 obejmują próbę hamulca.',
      '<b>8. Dzień następnego przeglądu:</b> w kalendarzu jest oznaczony – szynobusy SA mają prognozę (wg km i dni), EZT i hybrydy „<b>P1?</b>” w ramce. Po terminie dziś świeci czerwone „<b>P1!</b>”. To podpowiedź – gdy przegląd zrobiony, wpisz P1 (albo Alt+P na prognozie).',
      '<b>9. Km:</b> program bierze km z <b>Pracy taborowej</b> (obiegi, w których jechał pojazd). Gdy chcesz poprawić km dnia, wpisz w dniu np. <b>412 km</b>. Samo <b>412</b> (bez „km”) = korekta <b>km od PK</b>. Przycisk <b>🔢 Wyliczanie km EZT</b>: WŁ. – EZT i hybrydy liczą km jak SA; WYŁ. – tylko dni.',
      '<b>10. Chojnice:</b> w dniach, w których pojazd jest w Chojnicach (CH), kalendarz nie liczy w tym dniu – ale przegląd nadal obowiązuje; wszystko widać w tabeli <b>CYKL PRZEGLĄDÓW</b> na końcu kalendarza (przewiń w prawo).',
      '<b>11. Tabela na końcu kalendarza:</b> dla każdej jednostki P1, P2, PH: <b>cykl</b> (co ile km / dni), <b>ostatni</b> (data), <b>następny</b> (kiedy), <b>zostało</b> (km / dni, kolor).',
      '<b>12. Granice każdej serii</b> są w menu <b>⋯ Więcej → Cykle przeglądów</b> (w zakładce PK+PH) – tam można je też zmienić. Np.: EN57 P1 1 700 km / 8 dni licząc dzień przeglądu (P1 16-go → najpóźniej 23-go), P2 10 000 km / 42 dni · EN57AP P1 2 500 km / 5 dób +12 h, P2 25 000 km / 45 +5 dni · EN57ALd P1 2 500 km twardo · SA137, SA138 P1 3 600 km +10% / 6 dni +12 h, P2 30 000 km +10% / 60 +6 dni · SA133 P1 15 000 km +10% / 15 dni, P2 30 000 km +10%, PH 7 dni +1 · SA136 P1 15 000 km +10%, PH 7 dni · 36WEhb P1 5 000 km, P2 50 000 km.',
      '<b>13. Przegląd zrobiony później albo wcześniej:</b> program zawsze liczy od <b>ostatniego wpisanego</b> przeglądu. Np. SA133-029 PH w 7. dobie nie zjechał – jutro (8. doba) wpisz PH w jutrzejszym dniu; następne PH policzy od jutra + 7 dób. SA138 zjechał wieczorem w 6. dniu, przegląd zrobiony 7. dnia – wpisz P1 w 7. dniu; następny = 7. dzień + 6 dni. Prognoza przesuwa się sama, stary wpis możesz zostawić albo usunąć. Działa też przez przełom miesiąca.',
      '<b>14. Godzina przeglądu i tolerancja w godzinach</b> (SA137, SA138: 6 dni +12 h; EN57AP: 5 dób +12 h): wpisz przegląd z godziną, np. <b>PK 9:30</b>. Program pokaże: <b>ważny najpóźniej 16.12 do 21:30 (z tolerancją +12 h)</b> (najedź myszą na dzień albo tabela na końcu). Dziś po 9:30 pojazd jedzie na tolerancji – 🔴. Bez godziny program liczy całe dni.'
    ] },
  { g: 'Paliwo i przeglądy', t: 'Wpisać tankowanie (PALIWO)', ic: '⛽', kw: 'paliwo tankowanie litry olej napędowy on stacja',
    s: ['Na dole kliknij zakładkę <b>PALIWO</b>.',
      'Kliknij ostatni wiersz oznaczony <b>+</b> – tam dopisuje się nowe tankowanie.',
      'Wpisuj po kolei: <b>dzień</b> (np. 3), <b>godzinę</b> (np. 6:30), miejsce, numer pojazdu, litry. Po każdym polu Enter albo Tab.'],
    tip: 'Po prawej program liczy litry razem i szacuje stan paliwa w pojazdach.', show: { view: 'grid', tab: 'f', sel: '#sheethost' } },
  { g: 'Paliwo i przeglądy', t: 'Przeglądy PK+PH (P1, P2, PH)', ic: '🔧', kw: 'przegląd przeglądy p1 p2 ph pk kalendarz cykle km od pk',
    s: ['Na dole kliknij zakładkę <b>PK+PH</b>.',
      'Wiersze to pojazdy, kolumny to dni miesiąca.',
      'Kliknij dzień przy pojeździe i wpisz <b>P1</b>, <b>P2</b> albo <b>PH</b>. Enter.',
      'Program sam podpowiada, kiedy wypada następny przegląd (kolumna „Prognoza”).',
      'Przycisk <b>⋯ Więcej</b> ma dodatkowe rzeczy: <b>Km od PK – zestawienie</b> (ile km każdy pojazd przejechał od przeglądu), <b>Wpisz przeglądy z prognozy (zaznaczone dni)</b>, <b>Oznacz pojazd w Chojnicach (CH)</b>, <b>Oznacz pojazd wyłączony (X)</b>.',
      'Kolumna <b>Lokalizacja</b> pokazuje, gdzie jest pojazd (Gdynia / Chojnice). Kliknij ją, żeby zmienić lokalizację od dnia do dnia albo na stałe.'],
    show: { view: 'grid', tab: 'k', sel: '#sheethost' } },
  { g: 'Wygląd i wygoda', t: 'Większe albo mniejsze napisy', ic: '🔍', kw: 'większe mniejsze napisy litery czcionka powiększ zoom wzrok',
    s: ['Na dole po prawej jest <b>suwak</b> z <b>−</b> i <b>+</b>.',
      'Kliknij <b>+</b>, aby powiększyć tabelę, <b>−</b> aby pomniejszyć.',
      'Można też trzymać <b>Ctrl</b> i kręcić kółkiem myszy.'],
    show: { view: 'grid', tab: 'p', sel: '#zoomSl' } },
  { g: 'Wygląd i wygoda', t: 'Kolory i pogrubienie (formatowanie)', ic: '🎨', kw: 'formatowanie kolor kolory pogrub pogrubienie tło czcionka zaznacz wyróżnij',
    s: ['Kliknij komórkę (albo zaznacz kilka myszką).',
      'Kliknij <b>Aa Formatowanie</b> – u góry pojawi się wstążka jak w Excelu (karta <b>Narzędzia główne</b>: kolory, czcionka, ramki).',
      'Wybierz <b>B</b> (pogrubienie), kolor tła albo kolor liter.',
      'Pasek chowasz tym samym przyciskiem <b>Aa Formatowanie</b>.'],
    tip: 'Działa w każdej zakładce. Ctrl+Z cofa kolor.', show: { view: 'grid', tab: 'p', sel: '#btnFmt' } },
  { g: 'Wygląd i wygoda', t: 'Sortowanie, filtr, ukrycie kolumny', ic: '⇅', kw: 'sortuj sortowanie filtr filtruj ukryj kolumnę a-z',
    s: ['W zakładkach SYTUACJA, LICZNIKI, PALIWO, PK+PH kliknij <b>prawym przyciskiem myszy</b> na nagłówek kolumny (szary napis u góry).',
      'Wybierz: <b>Sortuj A→Z</b>, <b>Filtruj</b> albo <b>Ukryj kolumnę</b>.',
      'Aby wrócić: prawy klik na nagłówku → <b>Wyłącz filtr i sortowanie</b> / <b>Odkryj wszystkie</b>.'],
    tip: 'Wydruk i Excel zawsze zawierają wszystkie wiersze.', show: { view: 'grid', tab: 'y', sel: '#sheethost thead' } },
  { g: 'Wygląd i wygoda', t: 'Tryb prosty i „⋯ Więcej”', ic: '⋯', kw: 'więcej tryb prosty pełny przyciski schowane gdzie jest brakuje przycisku',
    s: ['Rzadziej używane polecenia są schowane pod przyciskiem <b>⋯ Więcej</b>.',
      'Tam jest też <b>Tryb pełny</b> – pokazuje wszystkie przyciski naraz – i powrót do <b>Trybu prostego</b>.'],
    show: { view: 'grid', tab: 'p', sel: '#gridTools .smore' } },
  { g: 'Excel, kopie, udostępnianie', t: 'Zapisać pracę do Excela', ic: '📗', kw: 'excel xlsx zapisz do excela eksport plik wyślij',
    s: ['Otwórz zakładkę pracy (np. GRUDZIEŃ w (D)).',
      'Kliknij czerwony przycisk <b>💾 Zapisz do Excela</b>.',
      'Plik zapisze się w folderze <b>Pobrane</b> na komputerze.'],
    show: { view: 'grid', tab: 'p', sel: '#gridTools button[onclick^="exportExcel"]' } },
  { g: 'Excel, kopie, udostępnianie', t: 'Kopie zapasowe – przywrócić wcześniejszy stan', ic: '🛟', kw: 'kopia kopie zapasowa przywróć backup zniknęło zgubione stary stan',
    s: ['Kliknij na dole napis <b>„Zapisano …”</b>.',
      'Otworzy się lista kopii automatycznych z godzinami.',
      'Wybierz godzinę sprzed problemu i kliknij <b>Przywróć</b>.',
      'Kopię do pliku (np. na pendrive) zrobisz w <b>Ustawienia → 💾 Zapisz kopię do pliku</b>.'],
    show: { view: 'grid', sel: '#saveInd' } },
  { g: 'Excel, kopie, udostępnianie', t: 'Praca na żywo – kilka komputerów naraz', ic: '📡', kw: 'na żywo link udostępnij podgląd edycja inny komputer koledzy',
    s: ['Kliknij u góry napis <b>„na żywo”</b>.',
      'Program da <b>link do podglądu</b> (tylko oglądanie) i <b>link do edycji</b>.',
      'Linki zostają te same także po aktualizacjach programu.'],
    tip: '⚠️ Linki pokazują dane z pracy – wysyłaj je <b>tylko osobom z firmy</b>.', show: { view: 'grid', sel: '#liveInd' } },
  { g: 'Pozostałe ekrany', t: 'Tabor – karty pojazdów', ic: '🚃', kw: 'tabor pojazdy karty przebieg przeglądy stan pojazdu 3d model obrót zdjęcie',
    s: ['Kliknij w menu <b>Tabor</b>.',
      'Każdy pojazd ma kartę: zdjęcie, kilometry do przeglądów P1 / P2, licznik.',
      'Kolorowe kółka pokazują, ile zostało: <b>1,7k</b> = 1 700 km do przeglądu, <b>1379d</b> = 1379 dni ważności świadectwa. <b>Czerwone</b> = pilne, <b>żółte</b> = niedługo, <b>zielone</b> = w porządku.',
      'Zielony albo czerwony napis w rogu (<b>Gdynia</b> / <b>Chojnice</b>) to lokalizacja pojazdu – kliknij go, żeby zmienić.',
      'Kliknij <b>2 razy</b> w pojazd – otworzy się jego pełna karta. U góry karty jest pojazd w <b>🧊 3D</b>, w barwach swojej serii: przeciągnij myszą, żeby go obrócić, kółkiem przybliżasz. Przycisk <b>📷 Zdjęcie</b> pokazuje zdjęcie.',
      'U góry po prawej wpisz numer pojazdu, aby go szybko znaleźć.'],
    show: { view: 'tabor', sel: '#app .view.on input, .main input[placeholder*="Szukaj"]' } },
  { g: 'Pozostałe ekrany', t: 'Mapa 3D', ic: '🗺', kw: 'mapa 3d gdzie są pociągi trasy pogoda przybliż oddal malowanie numer prawdziwy pojazd światła kabina manewry',
    s: ['Kliknij w menu <b>Mapa 3D</b>.',
      'Widać trasy, stacje i pogodę. Myszką przesuwasz i obracasz, kółkiem przybliżasz. Przyciski <b>🔍＋ Przybliż</b> i <b>🔍－ Oddal</b> robią to samo – z bliska widać sam pociąg, z daleka całą sieć.',
      'Na torach jeżdżą <b>nasze prawdziwe jednostki</b> – każda w swoim malowaniu (np. SA136-007 czerwono-pomarańczowa POLREGIO, SA133 biała „Pomorskie”), z numerem na boku i na czole – te, które są wpisane w Pracy. Pociągi jadą wg rozkładu w obie strony; na stacji końcowej (np. Hel) jednostka się nie obraca – wraca drugą kabiną.',
      'Światła jak w przepisach: jazda pociągowa (też zjazd i wyjazd, np. Gdynia Gł. ↔ Cisowa, Gdynia Gł. ↔ GP) – z przodu 3 białe (Pc 1), z tyłu 2 czerwone (Pc 5); jazda manewrowa – po jednym białym z przodu i z tyłu od strony maszynisty (Tb 1), wg instrukcji Ie-1.'],
    show: { view: 'mapa', sel: '#v-mapa .vhead' } },
  { g: 'Pozostałe ekrany', t: 'Nowy rozkład jazdy (import z pliku)', ic: '📥', kw: 'rozkład import nowy plan obiegów wczytaj plik excel pdf sezon',
    s: ['Kliknij w menu <b>Rozkład / import</b>.',
      'Przeciągnij plik (Excel albo PDF) na duże pole albo kliknij je i wybierz plik.',
      'Program pokaże zmiany przed wczytaniem. Wszystko można cofnąć (Ctrl+Z).',
      'Niżej jest mapa tras: <b>🌐 Rozbuduj mapę automatycznie</b> dociąga brakujące linie kolejowe z internetu, <b>Odśwież mapę 3D</b> rysuje ją od nowa, a <b>Cofnij rozbudowę</b> wraca do poprzedniej mapy.'],
    show: { view: 'rozklad', sel: '.gdrop' } },
  { g: 'Pozostałe ekrany', t: 'Ustawienia', ic: '⚙️', kw: 'ustawienia dyspozytor nazwisko kolory kopia klucz pkp plk',
    s: ['Kliknij w menu <b>Ustawienia</b>.',
      'Tu wpiszesz dyspozytorów i ich kolory, zrobisz kopię zapasową do pliku, ustawisz cykle przeglądów.',
      'Klucz <b>Opóźnienia PKP PLK</b> wpisuje się tylko tutaj – nigdy nie wysyłaj go nikomu.',
      '<b>🎨 Generuj kolory od nowa</b> – nadaje służbom nowe kolory. <b>💾 Zapisz kopię do pliku</b> – zapisuje całą pracę do jednego pliku (kiedy chcesz – program nie przypomina). <b>📂 Wczytaj kopię z pliku</b> – przywraca pracę z takiego pliku.',
      'Przejście między widokami, logo, czasy pracy i <b>Reset danych</b> są widoczne po wyłączeniu trybu prostego. Reset kasuje wszystko w tym komputerze – używaj tylko, gdy ktoś każe, i najpierw zrób kopię zapasową.'],
    show: { view: 'ust', sel: '#nav' } },
  { g: 'Gdy coś pójdzie nie tak', t: 'Coś poszło nie tak – co robić?', ic: '🆘', kw: 'problem nie działa zawiesił błąd pomoc ratunku zniknęło odśwież',
    s: ['<b>Pomyłka w tabeli?</b> → ↶ Cofnij (Ctrl+Z).',
      '<b>Otworzyło się okienko i nie wiesz co dalej?</b> → klawisz <b>Esc</b> zamyka.',
      '<b>Program dziwnie wygląda?</b> → naciśnij <b>F5</b> (odświeżenie). Dane zostają.',
      '<b>Coś zniknęło?</b> → kopie zapasowe (kliknij „Zapisano …” na dole).',
      'Nigdy nikomu nie podawaj swojego <b>hasła</b> – program go nie potrzebuje.'],
    show: { view: 'grid', sel: '#saveInd' } },
  { g: 'Nowości', t: 'Wagony rowerowe 120A w PK+PH', ic: '🚲', kw: 'wagon rowerowy rowery 120a pm przegląd 5 dni b kreska 115b dane wagonów miejsca wieszaki kable fotele',
    s: ['W zakładce <b>PK+PH</b>, pod autobusami SA, jest pasek <b>WAGONY ROWEROWE 120A</b>. Kliknij <b>▸</b> – rozwiną się wagony (005, 045, 115, 136, 244, 367, 372, 385). <b>▾</b> zwija. Program pamięta, czy pasek jest zwinięty.', 'Przegląd wagonu to <b>PM co 5 dni</b>. Wpisz <b>PM</b> w dniu wykonania – program sam pokaże następny PM (za 5 dni). P2 wpisuj jak zwykle.', 'W <b>Pracy</b> wagon wpisuj między autobusami: <b>18+115b+19</b> albo <b>18+115-+19</b>. Kilometry liczą się dla obu autobusów i dla wagonu.', 'Przycisk <b>📋 Dane wagonów</b> na pasku pokazuje: kable, miejsca siedzące, wieszaki na rowery i fotele. To samo jest w karcie wagonu.'] },
  { g: 'Nowości', t: 'Nowa zakładka: PARAMETRY EZT (zmiana parametrów na EZT)', ic: '🚆', kw: 'parametry ezt zmiana pojazd pierwotny po zmianie przyczyna dyspozytor prdt prd en57 en90 31webb 36wehb',
    s: ['W każdym miesiącu, obok <b>PARAMETRY TABORU</b>, jest zakładka <b>ZMIANY PARAMETRÓW EZT</b>.', 'To ta sama tabela co w Excelu „Zmiana parametrów na EZT”: data, nr pociągu, pojazd pierwotny, pojazd po zmianie, przyczyna i nazwiska dyspozytorów.', 'Wpisujesz jak w Excelu. Wpis w ostatnim wierszu (＋) dodaje nowy wiersz, <b>Ctrl+Del</b> usuwa, <b>Ctrl+Z</b> cofa.', '<b>🖨 Drukuj A4</b> – jedna kartka pionowo. <b>⬇ Pobierz PDF / Excel</b> – plik na komputer.'] },
  { g: 'Nowości', t: 'Nowa zakładka: PRZEKROCZENIE GODZIN (druk poziomo)', ic: '⏱', kw: 'przekroczenie godzin czas pracy maszynista polecenie podpis stacja poziomo',
    s: ['W każdym miesiącu jest zakładka <b>PRZEKROCZENIE GODZIN</b> – taka sama tabela jak w Excelu.', 'Kolumny: data, godzina, nr polecenia, imię i nazwisko maszynisty, numer pociągu, czas przekroczenia, nazwa stacji, przyczyna, podpis.', 'Nazwiska wpisujesz sam – program ich nie podpowiada.', '<b>🖨 Drukuj A4 poziomo</b> drukuje kartkę <b>poziomo</b>. PDF i Excel też są poziomo.'] },
  { g: 'Nowości', t: 'Nowa zakładka: TAŚMY PRĘDKOŚCIOMIERZY (4 albo 6 na kartce)', ic: '🎞', kw: 'taśmy taśma prędkościomierz prędkościomierza owijanie karta pracy archiwum formularz 4 6 na kartce',
    s: ['W każdym miesiącu jest zakładka <b>TAŚMY PRĘDKOŚCIOMIERZY</b>.', 'Jeden wiersz = jedna taśma: seria i nr pojazdu, maszynista, nr karty pracy, data, nr pociągu i stacja, nr w księdze archiwum.', 'Kliknij <b>🖨 Drukuj taśmy</b> i wybierz, ile formularzy ma być na kartce A4: <b>1</b>, <b>4</b> albo <b>6</b>.', 'Możesz wydrukować wszystkie wiersze, tylko zaznaczone albo <b>puste formularze</b> do wypełnienia długopisem. Linie przerywane – do cięcia.'] },
  { g: 'Nowości', t: 'Menu pod prawym przyciskiem zawsze mieści się na ekranie', ic: '🖱', kw: 'menu prawy przycisk myszy przewijanie kółko ucięte',
    s: ['Kliknij komórkę <b>prawym przyciskiem myszy</b>.', 'Gdy menu jest długie (np. w Sytuacji), mieści się na ekranie – <b>przewiń je kółkiem myszy</b>, żeby zobaczyć dolne pozycje (np. „Wczytaj z Excela…”, „Nowa sytuacja”).', 'Pasek formatowania (B, I, U, kolory) zostaje zawsze u góry menu.'] },
  { g: 'Nowości', t: 'PK+PH: „⚠ ile na tolerancji” jednym kliknięciem', ic: '⚠', kw: 'tolerancja na tolerancji czerwony licznik pk ph przegląd zaległy',
    s: ['Włącz <b>🚦 Licznik przeglądów</b> w zakładce PK+PH.', 'Obok pojawi się czerwony przycisk <b>⚠ 3 na tolerancji</b> – tyle pojazdów DZIŚ jedzie na tolerancji albo jest po tolerancji.', 'Kliknij – program przejdzie do pierwszego takiego pojazdu. Kliknij znowu – do następnego.', 'Gdy nikt nie jedzie na tolerancji, jest zielone <b>✓ 0 na tolerancji</b>. Pojazdy w Chojnicach się nie liczą.'] },
  { g: 'Nowości', t: 'Sytuacja: kiedy ostatnio wczytano z Excela', ic: '🕒', kw: 'ostatnio wczytano excel data godzina plik sytuacja',
    s: ['Obok przycisku <b>📥 Wczytaj z Excela</b> widać napis <b>ostatnio: 11.12 16:40 · nazwa pliku</b>.', 'Od razu wiesz, czy sytuacja jest świeża i z którego pliku.', 'Najedź myszką – zobaczysz ile dób i liczników wczytano.'] },
  { g: 'Nowości', t: 'Nazwy pobieranych plików: miesiąc i rok', ic: '🏷', kw: 'nazwa pliku pobierz pdf excel zapisz miesiąc rok pulpit',
    s: ['Przy pobieraniu PDF albo Excela program sam podpowiada ładną nazwę z miesiącem i rokiem, np. <b>Sytuacja taborowa grudzień 2026</b>.', 'Jedna zakładka: <b>Sytuacja taborowa grudzień 2026 dzień 13-14</b>, liczniki: <b>Liczniki grudzień 2026 dzień 01</b>, inne: <b>Paliwo grudzień 2026</b>, <b>PK+PH grudzień 2026</b>, <b>Praca EZT SA grudzień 2026</b>.', 'To tylko podpowiedź – w okienku zapisu możesz wpisać własną nazwę.'] },
  { g: 'Nowości', t: 'Po wczytaniu z Excela: lista pominiętych pojazdów', ic: '⏭', kw: 'wczytaj excel pominięte pominięto pojazdy lista tabor',
    s: ['Wczytaj sytuację przyciskiem <b>📥 Wczytaj z Excela</b>.', 'Na końcu pokaże się okienko: ile <b>naszych</b> pojazdów się wczytało i <b>lista pominiętych</b> (seria + numery).', 'Pominięte = pojazdy, których nie ma w naszym taborze (np. odeszły do innego przewoźnika).', 'Jeśli na liście jest nasz pojazd – dodaj go (Tabor albo ＋ Dodaj wiersz) i wczytaj plik jeszcze raz.'] },
  { g: 'Nowości', t: 'Sytuacja: przycisk „📥 Wczytaj z Excela” zawsze widoczny', ic: '📥', kw: 'wczytaj excel import sytuacja taborowa liczniki plik xlsx',
    s: ['Otwórz zakładkę <b>SYTUACJA TABOROWA</b> (albo Liczniki).', 'Na zielonym pasku u góry, obok <b>⬇ Pobierz PDF / Excel</b>, kliknij <b>📥 Wczytaj z Excela</b>.', 'Wskaż plik z sytuacją taborową (np. cały miesiąc). Każda doba z pliku trafia do swojej zakładki, 1:1 – PK, P2, PUC4, praca, położenie, uwagi.', 'Wczytują się tylko pojazdy z naszego taboru – inne są pomijane.', 'Pomyłka? <b>Ctrl+Z</b> cofa całe wczytanie.'] },
  { g: 'Nowości', t: 'Ikonka programu na pulpicie (instalacja jak aplikacja)', ic: '📲', kw: 'ikonka pulpit aplikacja zainstaluj instalacja skrót herb chrome edge start',
    s: ['Otwórz program w przeglądarce <b>Chrome</b> albo <b>Edge</b> (ten sam adres co zawsze).',
      'Na górze, w pasku adresu po prawej stronie, kliknij ikonkę <b>⊕ / komputer ze strzałką</b> „Zainstaluj”. Albo: kliknij <b>Aa Formatowanie</b> → karta <b>Widok</b> → <b>📲 Zainstaluj aplikację</b>.',
      'Kliknij <b>Zainstaluj</b>. Na pulpicie i w menu Start pojawi się ikonka z herbem POLREGIO: <b>Dyspozytor Trakcji PRS Gdynia</b>.',
      'Od teraz otwierasz program dwuklikiem na ikonkę – jak każdy program. Dane są te same, nic nie trzeba przenosić. Robisz to tylko raz.'],
    show: { view: 'grid', sel: '#btnFmt' } },
  { g: 'Nowości', t: 'Sytuacja taborowa – domyślne rozmiary czcionek', ic: '🔠', kw: 'sytuacja czcionka rozmiar 22 18 uwagi praca położenie pasek grupy hala rzut druk a4',
    s: ['Każda Sytuacja taborowa (każdy dzień, każdy miesiąc), czcionka <b>Calibri</b>:<table class="tbl" style="margin:6px 0"><tr><th>Kolumna</th><th>Rozmiar</th><th>Pogrubiona?</th></tr><tr><td>Lp, Seria, Numer, Termin PK, Godz., P2, Mycie, Położenie</td><td>22</td><td>tak</td></tr><tr><td>PRACA / USTERKA / REZERWA / PO</td><td>20</td><td>tak</td></tr><tr><td>UWAGI</td><td>20</td><td>tak</td></tr></table>',
      'Paski grup (Elektryczne, Hybrydowe, Spalinowe, I/II/III RZUT – HALA) są wyższe i mają większy napis.',
      'Chcesz inaczej w jednej komórce? Zaznacz ją i zmień rozmiar w <b>Formatowaniu</b> – Twój wybór ma pierwszeństwo.',
      '<b>🖨 Drukuj A4</b> zawsze mieści całą sytuację na jednej kartce pionowo.',
      'Tytuł, nagłówki kolumn i paski grup są pogrubione, w Calibri. Zmiana tekstu: <b>dwuklik</b> na tytule, nagłówku kolumny albo pasku grupy (np. ELEKTRYCZNE…, I RZUT – HALA). Puste pole = tekst domyślny. Zmiana obowiązuje we wszystkich dniach.',
      'Domyślne czcionki Sytuacji (każdy dzień, wszystkie grupy): Calibri. Lp, Seria, Numer, Termin PK, Godz., P2, Mycie, Praca, Położenie – 22; Uwagi – 20. <b>Pogrubione</b>: od Serii do Mycia, Praca i Uwagi. Lp i Położenie – zwykłe. Wiersze hal (I, II, III RZUT – HALA 1, 2, 3) – całe pogrubione. Własne formatowanie z wstążki ma pierwszeństwo.',
      '<b>Excel 1:1</b>: przy zapisie do Excela (Praca, PALIWO, PK+PH, Sytuacja, Liczniki i inne zakładki) każda komórka dostaje tę samą czcionkę, rozmiar i pogrubienie co w programie – rozmiar w Excelu = rozmiar widoczny na wstążce. Zmienisz czcionkę w programie → Excel zmieni się sam.',
      'Wiersze hal (I, II, III RZUT – HALA, wiersze 1, 2, 3): od Serii do Uwag to <b>jedna scalona komórka</b> – piszesz cały tekst w jednej linii. Tak samo na wydruku, w PDF i w Excelu.',
      'Pole <b>km</b> i kropki <b>……</b>: kolor tła ich nie usuwa. Chcesz je przywrócić – wpisz <b>km</b> (albo skopiuj z innego pojazdu i wklej). Chcesz je zdjąć – Delete na pustym polu km. Zapamiętane na stałe dla pojazdu.',
      'Tytuł Sytuacji (nazwa, miesiąc, data) i nagłówki kolumn (Lp, Seria… UWAGI) mają tę samą czcionkę co paski grup: <b>Calibri 22, pogrubione</b> – na ekranie, na wydruku i w Excelu, w każdej Sytuacji.',
      'Obok tytułu Sytuacji zawsze stoi <b>nazwa miesiąca</b> (zielona), a potem data, np. GRUDZIEŃ 11/12.12.2026r.',
      'Pojazdy na km mają w kolumnie „PK Godz.” kropki <b>……</b> – tak jak w Excelu. Wpisz godzinę, jeśli trzeba.',
      'Pojazdy rozliczane tylko na km (SA133-029…031, SA136-013…019, EN57ALd, 36WEhb) mają w kolumnie Termin PK samo fioletowe pole <b>km</b>. SA133-029…031 mają jasnoniebieski wiersz. Własny kolor z Formatowania ma pierwszeństwo.'],
    show: { view: 'grid', sel: '#sheettabs', text: 'SYTUACJA' } },
  { g: 'Nowości', t: 'Kopiowanie i wklejanie razem z kolorami (Ctrl+C / Ctrl+V)', ic: '📋', kw: 'kopiuj wklej ctrl+c ctrl+v format kolor km pole sytuacja taborowa przeciągnij',
    s: ['Zaznacz komórkę albo kilka komórek (przytrzymaj <b>Shift</b> i kliknij ostatnią).',
      'Naciśnij <b>Ctrl+C</b>. Kliknij miejsce docelowe i naciśnij <b>Ctrl+V</b>.',
      'Wkleja się tekst <b>i formatowanie</b>: kolor tła, kolor czcionki, pogrubienie. Tak samo fioletowe pole <b>km</b> w Sytuacji taborowej – po wklejeniu pojazd też jest rozliczany na km.',
      'Działa na każdej zakładce: Praca, Sytuacja taborowa, PK+PH, Liczniki, PALIWO, Oznaczenia SA, Parametry taboru.',
      'Pomyłka: <b>Ctrl+Z</b> cofa wklejenie razem z formatem.'],
    show: { view: 'grid', sel: '#sheettabs', text: 'SYTUACJA' } },
  { g: 'Nowości', t: 'PK+PH – skąd są liczby i jak je poprawić lub usunąć', ic: '🔧', kw: 'pk ph prognoza przeglądów licznik do p1 km od pk usuń wyczyść edytuj delete wyliczone',
    s: ['<b>Licznik dziś</b> = stan licznika z karty pojazdu (Tabor) + kilometry z zakładki <b>Praca</b> od dnia spisania. Wpisz nową liczbę, gdy spiszesz licznik.',
      '<b>Prognoza przeglądów</b>, <b>Do P1</b> i <b>Km od PK</b> program liczy sam: ostatni wpisany przegląd (P1, P2, PH) + cykl serii (menu ⋯ Więcej → Cykle przeglądów) + kilometry z Pracy.',
      'Każdą z tych komórek możesz zmienić: kliknij, wpisz swój tekst i naciśnij <b>Enter</b>.',
      'Kliknij komórkę i naciśnij <b>Delete</b> – komórka będzie pusta. Naciśnij <b>Delete</b> drugi raz – wróci wartość wyliczona przez program.',
      'Prognozę w dniu (np. P1 16-go) też usuniesz klawiszem <b>Delete</b>. Pomyłka: <b>Ctrl+Z</b>.',
      'Przegląd hamulca <b>PH</b> liczy się od ostatniego PH, P1 albo P2 (P1 i P2 obejmują próbę hamulca). Przykład SA133-025: P1 1-go, P2 5-go → PH 12-go, 19-go, P1 20-go, PH 27-go.',
      'Prognoza sama przechodzi na kolejne miesiące (styczeń, luty…) – otwórz zakładkę PK+PH nowego miesiąca, przeglądy już tam są. Działa dla każdego pojazdu spalinowego i elektrycznego.',
      'Inna miejscowość (np. naprawa w Bydgoszczy): w okienku lokalizacji kliknij <b>Inna…</b>, wpisz miejscowość, daty od–do i <b>Zapisz</b>. Program sam zrobi skrót (Bydgoszcz → <b>BYD</b>) i zaznaczy dni jak Chojnice – bez przeglądów. Skrót możesz potem wpisywać prosto w dzień. Działa dla każdego pojazdu, także EZT.',
      'Pojazd wyłączony decyzją UTK, który stoi np. w Chojnicach, pokazuje Chojnice i CH (położenie z Sytuacji taborowej).',
      'Lokalizacja na kilka dni: kliknij kolumnę <b>Lokalizacja</b>, wybierz np. <b>Chojnice</b>, wpisz „od dnia” i „do dnia”, kliknij <b>Zapisz</b>. Przykład: Chojnice 11–27 → dni 1–10 Gdynia (białe), 11–27 CH, od 28 znów Gdynia. Kilka zakresów może być naraz. Pomyłka: <b>Ctrl+Z</b>.',
      'Wpisz samo <b>P2</b> – program dopisze pod spodem GDYNIA albo CHOJN. wg lokalizacji pojazdu. Możesz też wpisać „P2 G” albo „P2 CH”.'],
    show: { view: 'grid', sel: '#sheettabs', text: 'PK+PH' } },
  { g: 'Nowości', t: 'Parametry taboru – miejsca, masy, długość, prędkość', ic: '📋', kw: 'parametry taboru miejsca siedzące stojące masa długość prędkość seria en57 sa133 sa136 sa137 sa138 hybryda',
    s: ['Na dolnym pasku, w każdym miesiącu, jest zakładka <b>PARAMETRY TABORU</b>.',
      'Kliknij ją. Zobaczysz tabelkę: seria pojazdu, miejsca siedzące i stojące, masy, długość i prędkość maksymalna.',
      'Żeby coś poprawić – kliknij komórkę dwa razy, wpisz i naciśnij <b>Enter</b>.',
      'Nowa seria: wpisz ją w ostatnim wierszu ze znakiem <b>+</b>. Usunięcie wiersza: <b>Ctrl+Delete</b>. Pomyłka: <b>Ctrl+Z</b>.',
      'Ta sama tabelka jest w każdym miesiącu – poprawka w jednym miesiącu jest widoczna wszędzie.'],
    show: { view: 'grid', sel: '#sheettabs', text: 'PARAMETRY TABORU' } },
  { g: 'Nowości', t: 'Nowy rozkład jazdy z pliku Excel – jak wczytać i jak cofnąć', ic: '📅', kw: 'rozkład import wczytaj plik excel xlsx plan obiegi nowy rozkład cofnij przywróć kopia przed wczytaniem',
    s: ['Kliknij <b>Rozkład / import</b> u góry i wybierz plik Excel z nowym planem. Poczekaj spokojnie – duży plik czyta się do pół minuty. Nie zamykaj i nie odświeżaj strony.',
      'Program czyta <b>tylko arkusze z rozkładem</b> (np. „PKM D”, „PKM C”, „SA”). Strony tytułowe, zasady, zapotrzebowanie i <b>ukryte stare arkusze</b> pomija sam.',
      'Program <b>tylko poprawia</b> godziny, numery pociągów, relacje i kilometry oraz <b>dokłada</b> nowe pociągi i obiegi. Wpisane służby i maszyniści zostają.',
      'Coś poszło nie tak? Od razu naciśnij <b>Ctrl+Z</b> (Cofnij).',
      'Jeśli strona była już odświeżona: <b>⋯ Więcej → Kopie zapasowe…</b>, znajdź wpis „<b>Przed wczytaniem rozkładu</b>” i kliknij <b>Przywróć</b>. Program sam robi taką kopię przed każdym wczytaniem.'],
    show: { view: 'grid' } },
  { g: 'Nowości', t: 'Zgasł prąd / padł komputer / nie ma internetu – co wtedy?', ic: '🔌', kw: 'prąd awaria wyłączenie komputer internet offline bez internetu zapis dane przepadły odzyskaj niezatwierdzony wpis',
    s: ['<b>Nic nie musisz zapisywać.</b> Każda zmiana zapisuje się na komputerze sama, od razu po Enter.',
      'Po włączeniu komputera kliknij ikonkę programu. Program otworzy się <b>nawet bez internetu</b>, na tej samej zakładce, ze wszystkimi wpisami.',
      'Jeśli w chwili awarii coś pisałeś i nie nacisnąłeś Enter – ten tekst <b>czeka w tej samej komórce</b>. Naciśnij <b>Enter</b>, żeby go wpisać, albo <b>Esc</b>, żeby zrezygnować.',
      'Gdy internet wróci, program sam wyśle zmiany (praca na żywo). Nie czyść danych przeglądarki – tam są zapisane dane programu.'],
    show: { view: 'grid', sel: '#saveInd' } },
  { g: 'Nowości', t: 'Delete – usuwanie wpisu do końca', ic: '⌫', kw: 'delete usuń wyczyść skasuj szara podpowiedź zniknie p4 położenie',
    s: ['Kliknij komórkę (albo zaznacz kilka) i naciśnij klawisz <b>Delete</b>.',
      'Wpis znika całkowicie – nie zostaje żaden szary napis. Działa na każdej zakładce: Praca, PALIWO, PK+PH, Sytuacja, Liczniki, Oznaczenia.',
      'Pomyłka? <b>Ctrl+Z</b> albo ↶ Cofnij przywraca.',
      'Działa w każdej kolumnie, także w Serii, Numerze, kolumnach liczonych przez program (np. „następny przegląd”, suma litrów, służba z Pracy) – komórka zostaje pusta. Cały pojazd (wiersz) usuwasz <b>Ctrl+Delete</b>.'],
    show: { view: 'grid', sel: '#sheettabs' } },
  { g: 'Nowości', t: 'Pasek u góry i Aa Formatowanie na każdej zakładce', ic: '🧰', kw: 'pasek przyciski cofnij ponów szukaj zapisz do excela więcej formatowanie każda zakładka paliwo pk ph sytuacja oznaczenia kolory',
    s: ['Na <b>każdej</b> zakładce (Praca, PALIWO, PK+PH, Sytuacja, Liczniki, Oznaczenia) i w każdym miesiącu u góry są te same przyciski: <b>↶ Cofnij, ↷ Ponów, Szukaj, 💾 Zapisz do Excela, ⋯ Więcej, Aa Formatowanie</b>.',
      'Chcesz pokolorować komórkę? Kliknij komórkę → <b>Aa Formatowanie</b> → wybierz kolor. Nie musisz przechodzić do innej zakładki.',
      '<b>💾 Zapisz do Excela</b> zapisuje zakładkę, którą masz otwartą. <b>⋯ Więcej</b> pokazuje pozostałe polecenia tej zakładki.',
      'Przyciski „Z dnia poprzedniego”, „PALIWO”, „NAPRAWA” są tylko w Pracy, bo wpisują oznaczenia w dni Pracy.'],
    show: { view: 'grid', sel: '#gridTools' } },
  { g: 'Nowości', t: 'Pasek „Szybki dostęp” (małe przyciski nad wstążką)', ic: '⚡', kw: 'szybki dostęp pasek cofnij ponów zapisz otwórz drukuj dostosuj strzałka',
    s: ['Kliknij <b>Aa Formatowanie</b>. Nad kartami wstążki są małe przyciski: <b>Cofnij ▾, Ponów ▾, Szybkie drukowanie, Zapisz, Otwórz</b>.',
      'Strzałka ▾ przy Cofnij pokazuje listę ostatnich zmian – możesz cofnąć kilka naraz.',
      'Ostatnia strzałka ▾ <b>„Dostosuj pasek narzędzi Szybki dostęp”</b>: zaznacz, które przyciski mają być widoczne (Nowy, E-mail, Pisownia, Sortuj…). <b>Więcej poleceń…</b> – dodaj dowolne polecenie. <b>Pokaż poniżej Wstążki</b> – przenosi pasek niżej.'],
    show: { view: 'grid', sel: '#btnFmt' } },
  { g: 'Nowości', t: 'Mapa – nazwy stacji i przystanków', ic: '🗺', kw: 'mapa nazwy stacje przystanki chałupy czcionka wyraźne',
    s: ['Kliknij <b>Mapa 3D</b>. Duże, grube napisy to <b>stacje</b>, mniejsze to <b>przystanki osobowe</b> (np. Chałupy, Kuźnica).',
      'Kółko myszy przybliża, przeciągnięcie przesuwa mapę.'],
    show: { view: 'mapa' } },
  { g: 'Nowości', t: 'Przykładowa Sytuacja taborowa do wydruku', ic: '🖨', kw: 'przykład przykładowa sytuacja wydruk kolory test 12/13',
    s: ['Po odświeżeniu (Ctrl+F5) w Sytuacji taborowej pojawia się nowa zakładka <b>12/13</b> – wypełniona przykładowa sytuacja.',
      'Ma <b>te same kolory i położenia</b> co Twoja ostatnia sytuacja; puste pola są wypełnione przykładowym tekstem.',
      'Kliknij <b>Drukuj A4</b> albo <b>Pobierz PDF / Excel</b>, żeby sprawdzić wydruk. Niepotrzebną usuń przyciskiem <b>Usuń zakładkę</b>.'] },
  { g: 'Nowości', t: 'Oficjalne kolory Sytuacji taborowej', ic: '🎨', kw: 'kolory barwy sytuacja zielony niebieski tytuł nagłówek grupy hala domyślne',
    s: ['Każda Sytuacja taborowa ma od razu te same kolory: <b>tytuł</b> na jasnozielonym tle w jasnozielonej ramce, ciemnozielony napis, data na czerwono z białym tekstem.',
      '<b>Nagłówki kolumn</b> (Lp, Seria, Numer…) – jasnozielone. <b>Paski grup</b> (EZT, hybrydowe, spalinowe, I/II/III rzut hala) – jasnoniebieskie. Reszta biała.',
      'Tak samo na ekranie, na wydruku, w PDF i w Excelu. Możesz dowolnie kolorować po swojemu (Formatowanie) – Twój kolor zawsze wygrywa.'] },
  { g: 'Nowości', t: 'Znak wodny na wydruku Sytuacji', ic: '💧', kw: 'znak wodny herb logo wydruk excel pdf drukuje',
    s: ['Znak wodny (herb) jest zawsze na środku tabeli Sytuacji taborowej – na ekranie, na wydruku A4, w PDF i w Excelu.',
      'W Excelu to przezroczysty obrazek na środku tabeli, więc <b>drukuje się</b>, a linie i tekst są pod nim widoczne.',
      'Działa w <b>każdej zakładce i każdym miesiącu</b>: Praca D i C, PALIWO, PK+PH, Sytuacja taborowa, Liczniki, Oznaczenia SA, Parametry taboru. Zawsze <b>dokładnie na środku</b>.',
      'Gdy wydruk ma kilka kartek (np. hala na 2. kartce), herb jest na środku <b>każdej</b> kartki.'] },
  { g: 'Nowości', t: 'Sytuacja: wydruk dopasowuje się do kartki', ic: '📄', kw: 'jedna kartka strona wydruk zmniejsza ściska nowe pojazdy chojnice przepisane',
    s: ['Gdy dopisujesz nowe pojazdy (np. przepisane z Chojnic do Gdyni), wydruk Sytuacji <b>sam się zmniejsza</b>, żeby wszystko zmieściło się na <b>jednej kartce A4</b>.',
      'Dopiero gdy pojazdów byłoby tak dużo, że tekst stałby się nieczytelny, wydruk przechodzi na drugą kartkę. Możesz też wybrać wersję <b>z halą na 2. kartce</b>. Excel drukuje się tak samo.'] },
  { g: 'Nowości', t: 'Długie uwagi i hala na drugiej kartce', ic: '📝', kw: 'uwagi długie usterki wiersz rośnie hala druga kartka wydruk przykład 11/12 12/13',
    s: ['Gdy w <b>Uwagach</b> wpiszesz dużo usterek, wiersz sam robi się <b>wyższy</b> – na ekranie i na wydruku. Gdy skrócisz tekst, wiersz wraca do normalnej wysokości.',
      'Na wydruku pozostałe wiersze trochę się ściskają, żeby wszystko zmieściło się na kartce.',
      'Gdy na jednej kartce byłoby za ciasno, <b>I, II i III RZUT – HALA</b> przechodzą na drugą kartkę.',
      'Do porównania są dwie przykładowe sytuacje: <b>11/12</b> – wszystko na 1 kartce, <b>12/13</b> – hala na 2. kartce. Wydrukuj obie i wybierz. Usuwasz je przyciskiem <b>Usuń zakładkę</b>.'] },
  { g: 'Nowości', t: 'Pobierz PDF / Excel – cały miesiąc', ic: '⬇', kw: 'pobierz pdf excel cały miesiąc ta zakładka liczniki wszystkie dni',
    s: ['W Sytuacji kliknij <b>Pobierz PDF / Excel</b>. <b>Ta zakładka</b> = tylko otwarty dzień. <b>Cały miesiąc</b> = wszystkie sytuacje tego miesiąca + liczniki, niezależnie od tego, który dzień masz otwarty.',
      'Po zapisaniu na dole pojawia się lista dni, które trafiły do pliku (i ewentualnie pominiętych).',
      'Sytuacja ustawiona „hala na 2. kartce” ma w PDF i Excelu halę na osobnej stronie.'] },
  { g: 'Nowości', t: 'Liczniki – jak Sytuacja taborowa', ic: '🔢', kw: 'liczniki kolory znak wodny wydruk excel pdf jedna kartka uwagi',
    s: ['Zakładka <b>LICZNIKI</b> wygląda i drukuje się tak samo jak Sytuacja: tytuł na jasnozielonym tle w ramce, jasnozielone nagłówki, jasnoniebieskie paski grup, reszta biała.',
      'Herb (znak wodny) na środku każdej kartki – wydruk, PDF i Excel. Wydruk sam ściska się na 1 kartkę, długie uwagi powiększają wiersz, numery pojazdów są czarne.',
      'Pobierz PDF / Excel: ta zakładka albo cały miesiąc (sytuacje + liczniki).'] },
  { g: 'Nowości', t: 'Liczniki – położenie z Sytuacji taborowej', ic: '📍', kw: 'liczniki położenie sytuacja ostatni dzień miesiąca pierwszy gdynia chojnice',
    s: ['Liczniki na koniec miesiąca (np. 31.12–01.01, 30.11–01.12, 28.02–01.03) same biorą <b>Położenie</b> z Sytuacji taborowej z tej samej nocy (31/1, 30/1, 28/1…). Tak w każdym miesiącu, wg kalendarza.',
      'Tylko pojazdy w Gdyni – elektryczne i spalinowe. Pojazdy w Chojnicach są pomijane.',
      'Zmienisz położenie w Sytuacji – w Licznikach zmieni się samo. Wpisz coś ręcznie w Licznikach – Twój wpis ma pierwszeństwo (Ctrl+Z cofa).'] },
  { g: 'Nowości', t: 'PK+PH – pojazd poza Gdynią wykreślony', ic: '➖', kw: 'chojnice poza gdynią kreska licznik do p1 km od pk prognoza',
    s: ['Gdy pojazd jest w Chojnicach albo w innym miejscu poza Gdynią (także wyłączony), w PK+PH kolumny <b>Licznik dziś, Do P1, Km od PK i Prognoza przeglądów</b> mają kreskę „—”.', 'Działa samo, każdego dnia i w każdym miesiącu – wystarczy zmienić lokalizację pojazdu.'] },
  { g: 'Nowości', t: 'Próba hamulca (PH) – cykle autobusów', ic: '🛑', kw: 'ph próba hamulca przegląd hamulca sa133 sa136 cykl 7 dni 8 dzień',
    s: ['<b>SA133-025…028</b>: PH co 7 dni – najpóźniej 8. dnia.', '<b>SA133-029…031</b> i <b>SA136-013…019</b>: PH co 7 dni.', '<b>SA136-007, 008, 009</b>: osobny cykl P1/P2 (3 200 km / 7 dni; 25 000 km / 2 m-ce). Każdy pojazd ma swój cykl P1, P2 (i PH, gdzie jest) – także w Chojnicach.'] },
  { g: 'Nowości', t: 'PK+PH – prognoza przeglądów w kalendarzu', ic: '🧹', kw: 'prognoza przeglądów p2 usunięta autobusy pk ph',
    s: ['Prognozę przeglądów program liczy sam (gdy wyliczanie km jest włączone). W kalendarzu każdy autobus (także w Chojnicach) ma swój cały cykl: <b>P1 (PK)</b>, <b>P2</b> i – gdzie jest – <b>PH</b> (próba hamulca). Terminy liczą się od Twojego wpisu.'] },
  { g: 'Nowości', t: 'Autobusy – termin PK i PH liczony od wpisu', ic: '📆', kw: 'pk ph przegląd hamulca cykl dni termin autobusy szynowe sa prognoza',
    s: ['Wszystkie autobusy szynowe: kolejny przegląd liczy się od dnia, w którym go wpiszesz. PK 1. dnia przy cyklu 6 dni = PK najpóźniej 7. dnia; PH 1. dnia przy cyklu 7 dni = PH najpóźniej 8. dnia.',
      'Jeśli termin już minął, program zaznacza go na czerwono W DNIU TERMINU (np. 7. lub 8.), a nie dopiero dziś.', 'Kolejne terminy idą dalej co cykl od dnia terminu: PK 1. → 7. → 13. → 19. → 25. → 31. (cykl 6 dni); PH 1. → 8. → 15. → 22. → 29. (cykl 7 dni).',
      'Wpisz wykonany przegląd w dniu wykonania – od niego liczy się następny. Tak w każdym miesiącu, bez końca.', 'Dotyczy też autobusów stojących w Chojnicach, przypisanych do Gdyni.'] },
  { g: 'Nowości', t: 'PK+PH – wyliczanie km wyłączone', ic: '⏸️', kw: 'pk ph licznik dziś do p1 km od pk prognoza przeglądów wyłączone wyliczanie',
    s: ['Gdy <b>🔢 Wyliczanie km EZT</b> jest wyłączone, program <b>nie wylicza</b> dla jednostek elektrycznych i hybryd: Licznik dziś, Do P1, Km od PK i Prognoza przeglądów – te kolumny są puste, w kalendarzu nie ma prognoz.', '<b>Wszystkie autobusy szynowe (SA133, SA136, SA137, SA138)</b> – Licznik dziś, Do P1, Km od PK, prognoza i rozpiska przeglądów P1/P2/PH w kalendarzu liczą się automatycznie jak dotąd, zawsze.',
      'Twoje wpisy przeglądów (P1, P2, PH, PK) i lokalizacje zostają jak były – wpisujesz je jak dotąd.',
      'Przycisk <b>🔢 Wyliczanie km EZT: WYŁ./WŁ.</b> w tytule PK+PH włącza je z powrotem, kiedy zechcesz.'] },
  { g: 'Nowości', t: 'Liczniki – bez szarych kilometrów', ic: '🔢', kw: 'liczniki kilometry szare podpowiedź usunięta',
    s: ['W zakładce LICZNIKI kolumna KILOMETRY nie pokazuje już szarych liczb programu. Widać tylko to, co sam wpiszesz – w każdym miesiącu, bez końca.', 'MOTOGODZ. CZŁON A i B w jednostkach elektrycznych są zablokowane – nie da się nic wpisać, ale kolor i formatowanie zmienisz jak w Excelu.'] },
  { g: 'Nowości', t: 'Wydruk Sytuacji – szerokie UWAGI, równe linie', ic: '📏', kw: 'wydruk pdf uwagi szerokość wąska tabela krzywe linie równe wiersze',
    s: ['Na wydruku i w PDF kolumna <b>UWAGI</b> jest zawsze szeroka (co najmniej ok. 1/3 kartki), nawet jeśli na ekranie jest węższa. Tabela zawsze na całą szerokość kartki.',
      'Wszystkie wiersze mają tę samą wysokość – linie siatki są proste i równe. Wyższy jest tylko wiersz z długą uwagą.'] },
  { g: 'Nowości', t: 'EZT – bez podpowiedzi terminu PK', ic: '🚫', kw: 'termin pk dzień ezt elektryczne podpowiedź szara usunięta',
    s: ['W Sytuacji taborowej przy <b>elektrycznych zespołach (EZT)</b> program nie podpowiada już sam „Termin PK – Dzień”.',
      'To, co sam wpiszesz, zostaje i przechodzi na następny dzień, gdy tworzysz nową sytuację.'] },
  { g: 'Nowości', t: 'Dopisany pojazd – numer na czarno', ic: '⚫', kw: 'dopisany pojazd czerwony numer czarny chojnice dodaj wiersz',
    s: ['Gdy dopiszesz do Sytuacji pojazd (np. z Chojnic), jego seria i numer są <b>czarne</b> jak wszystkie inne – na ekranie, wydruku i w Excelu.'] },
  { g: 'Nowości', t: 'Sytuacja: wydruk na jednej kartce (albo hala na 2. kartce)', ic: '🖨', kw: 'sytuacja wydruk drukuj jedna kartka hala rzut a4 pdf',
    s: ['Wydruk Sytuacji taborowej mieści się na <b>jednej kartce A4</b> – pojazdy i hala (I, II, III rzut) razem. Jeśli wolisz, wybierz wersję <b>„hala na 2. kartce”</b> (dwie kartki).', 'Program sam dopasowuje wysokość wierszy i wielkość liter, żeby wszystko było czytelne. Dane i formatowanie w programie się nie zmieniają.', '<b>Excel:</b> Sytuacja pobrana do Excela drukuje się z Excela tak samo – na jednej kartce A4, tabela na całą szerokość, razem z halą. Kolory, ramki i treść 1:1 jak w programie.'] },
  { g: 'Nowości', t: 'Sytuacja i Liczniki: pojazd wraca z Chojnic – sam dostaje kolor swojej grupy', ic: '🎨', kw: 'kolor grupa chojnice powrót sytuacja liczniki formatowanie sa133 sa136 sa137 sa138 automatycznie',
    s: ['Gdy pojazd wróci z Chojnic (w PK+PH ustawisz Gdynię), pojawia się w Sytuacji taborowej i Licznikach <b>w kolorze swojej grupy</b> – takim, jaki mają pozostałe pojazdy z grupy w tym dniu.', 'Grupy: <b>SA133-025…028</b> · <b>SA133-029…031</b> · <b>SA137-001…SA138-005</b> · <b>SA136-007…009</b> · <b>SA136-013…019</b> · pozostałe wg serii (np. EN57, 36WEhb).', '<b>Ręczny kolor ma pierwszeństwo</b> – gdy ktoś pokoloruje pojazd inaczej, zostaje jego kolor. Kolor grupy program daje tylko raz; usunięty ręcznie – nie wraca.'] },
  { g: 'Nowości', t: 'PK+PH: LEGENDA – kolory, wpisy, cykle i tolerancje', ic: '📘', kw: 'legenda kolory cykle tolerancje pk ph objaśnienie co oznacza',
    s: ['W zakładce PK+PH u góry jest zawsze widoczny pasek <b>LEGENDA</b> – co znaczą kolory i skróty.', 'Niebieski przycisk <b>📘 LEGENDA i CYKLE</b> otwiera pełne objaśnienie: kolory, co wpisywać, jak liczy program i tabelę cykli wszystkich pojazdów z tolerancjami (km, dni, godziny, miesiące).'] },
  { g: 'Nowości', t: 'Formuły z innej zakładki: =\'PARAMETRY TABORU\'!C1', ic: '🔗', kw: 'formuła inna zakładka arkusz odwołanie wykrzyknik parametry taboru suma między zakładkami',
    s: ['W komórce wpisz np. <b>=\'PARAMETRY TABORU\'!C1</b> – nazwa zakładki w apostrofach, potem <b>!</b> i adres komórki. Działa w każdej zakładce i każdym miesiącu.', 'Zakres też: <b>=SUMA(\'PARAMETRY TABORU\'!C1:D1)</b>. Nazwa bez spacji może być bez apostrofów.', 'Gdy zmienisz wartość w tamtej zakładce, wynik przelicza się sam przy wejściu do zakładki z formułą. Zła nazwa zakładki → <b>#ADR!</b>.'] },
  { g: 'Nowości', t: 'PK+PH: kalendarz sam liczy przegląd – dni i km, kolory', ic: '🚦', kw: 'cykl przegląd kalendarz kolor zielony żółty czerwony tolerancja dni km p1 p2 ph licznik',
    s: ['Wpisz <b>P1</b> (albo P2, PH) w dniu, w którym przegląd był zrobiony. Od następnego dnia kalendarz liczy sam.', 'W każdym dniu (do dziś) widać 2 linijki, np. <b>P1 · 4/6 dni</b> i <b>2 100/3 600</b> – dni od przeglądu / granica dni oraz km od przeglądu / granica km (km z Pracy).', 'Pasek na dole dnia i kolor napisu: <b>zielony</b> – dobrze, <b>żółty</b> – blisko granicy albo już w tolerancji, <b>czerwony</b> – ponad granicę górną (ponad tolerancję).', 'Domyślnie widać P1. Gdy P2 albo PH jest pilniejszy (żółty / czerwony) – pokazuje się P2 / PH.', 'Najedź myszą na dzień – zobaczysz wszystkie przeglądy (P1, P2, PH), granice i tolerancje.'] },
  { g: 'Nowości', t: 'PK+PH: w kalendarzu „1 535/1 700” – km od przeglądu / granica', ic: '🧮', kw: 'przelicznik km granica 1700 od pk p1 kalendarz kolor licznik prosty',
    s: ['W kalendarzu PK+PH <b>codziennie</b> od dnia z PK widać np. <b>1 535/1 700</b> – ile km od ostatniego P1 / granica km z cyklu. Po przekroczeniu granicy pokazuje granicę z tolerancją, np. <b>1 750/1 870 tol.</b> Najedź myszą – zobaczysz granicę, tolerancję i datę następnego przeglądu wg dni.', 'Kolor: zielony – dobrze, żółty – blisko granicy, czerwony – przekroczona.', 'Granica dni: dzień następnego przeglądu jest oznaczony w kalendarzu (P1? / prognoza). Co pierwsze – km czy dni – to obowiązuje.', 'Wpis P1 (PK) w dniu = przegląd zrobiony → km liczą się od 0. Km biorą się z Pracy taborowej.'] },
  { g: 'Nowości', t: 'PK+PH: km dzienne wpisane ręcznie (np. 412 km) – EZT, hybrydy, SA', ic: '🛤', kw: 'km dzienne ręczne wpis 412 km ezt 36wehb hybryda sa przegląd km od pk wyliczanie km',
    s: ['W dniu w kalendarzu PK+PH wpisz np. <b>412 km</b> (albo <b>P1 412 km</b>). Program liczy te km zamiast km z Pracy w tym dniu – do P1, P2, PH i licznika.', 'Samo <b>412</b> (bez „km”) dalej znaczy <b>km od PK</b> – jak dotąd.', 'Przycisk <b>🔢 Wyliczanie km EZT: WŁ.</b> – EZT i hybrydy 36WEhb liczą się tak jak szynobusy SA: przegląd wg km <b>albo</b> dni, co pierwsze. WYŁ. – tylko wg dni (P1?, P2?).'] },
  { g: 'Nowości', t: 'PK+PH: prognoza przeglądu EZT w kalendarzu (P1?, P2!)', ic: '📅', kw: 'pk ph prognoza p1? p2? ezt en57 36wehb kalendarz termin po terminie cykl dni',
    s: ['W kalendarzu PK+PH przy jednostkach <b>EZT i 36WEhb</b> (gdy „Wyliczanie km” jest wyłączone) program sam pokazuje dzień następnego przeglądu wg dni cyklu: <b>P1?</b>, <b>P2?</b> w ramce.', 'Po terminie – czerwone <b>P1!</b> w dniu dzisiejszym.', 'To <b>prognoza, nie wpis</b>. Gdy przegląd zrobiony, wpisz P1 / P2 (Alt+P) – cykl liczy się od nowa. Szynobusy SA bez zmian (prognoza z km jak dotąd).'] },
  { g: 'Nowości', t: 'PK+PH: tabela CYKL PRZEGLĄDÓW (P1, P2, PH) dla każdej jednostki', ic: '🔧', kw: 'pk ph p1 p2 cykl przegląd następny ostatni zostało km dni chojnice tabela koniec kalendarza',
    s: ['W zakładce <b>PK+PH</b> przewiń w prawo za kalendarz i Uwagi – jest tabela <b>CYKL PRZEGLĄDÓW</b> dla <b>każdej jednostki</b> (także w Chojnicach).', 'Dla <b>P1, P2 i PH</b>: <b>cykl</b> (np. 1 700 km lub 8 dni), <b>ostatni</b> (data z kalendarza), <b>następny</b> (co pierwsze: wg dni albo wg km z Pracy; gdy tylko km – przy jakim stanie licznika) i <b>zostało</b> (km / dni; czerwone = po terminie).', 'Wszystko liczy się samo – wpisz przegląd w kalendarzu w dniu wykonania (P1, P2, PH), a tabela się przeliczy.'] },
  { g: 'Nowości', t: 'Liczniki współgrają z PK+PH i Sytuacją', ic: '🔢', kw: 'liczniki chojnice pk+ph lokalizacja położenie sytuacja przełom miesiąca automatycznie',
    s: ['Pojazd, który w <b>PK+PH</b> ma lokalizację <b>Chojnice</b>, nie pojawia się w <b>Licznikach</b> (tak jak w Sytuacji) – także dopisany ręcznie. Wróci do Gdyni – sam wróci do Liczników.', '<b>Położenie</b> w Licznikach bierze się samo z <b>Sytuacji taborowej</b> (np. Liczniki 31.12-01.01 z Sytuacji 31.12/01.01 – także na przełomie miesiąca). Twój wpis ma pierwszeństwo; Delete przywraca podpowiedź.'] },
  { g: 'Nowości', t: 'Formuły: kopiowanie, wypełnianie, $ i F4', ic: '🧮', kw: 'formuła kopiuj wklej wypełnij ctrl+d ctrl+r uchwyt dolar stały adres f4 względny',
    s: ['Skopiujesz komórkę z formułą (Ctrl+C → Ctrl+V), wypełnisz w dół / w prawo (<b>Ctrl+D</b>, <b>Ctrl+R</b>, uchwyt w rogu) albo wpiszesz formułę do kilku komórek (<b>Ctrl+Enter</b>) – adresy przesuwają się jak w Excelu: <b>=C1+D1</b> → <b>=C2+D2</b>.', 'Znak <b>$</b> blokuje adres: <b>=$C$1+D1</b> → <b>=$C$1+D2</b>. W trakcie pisania formuły <b>F4</b> przełącza: C1 → $C$1 → C$1 → $C1.'] },
  { g: 'Nowości', t: 'Żywe formuły w komórkach (=SUMA, =A1+B2…)', ic: '🧮', kw: 'formuła formuły żywe przelicz suma jeżeli średnia odwołanie a1 komórka pokaż formuły śledź poprzedniki zależności f9 obliczanie ręczne automatyczne excel',
    s: ['W dowolnej zakładce wpisz w komórkę znak <b>=</b> i formułę, np. <b>=B5+B6</b>, <b>=SUMA(C2:C10)</b>, <b>=JEŻELI(D3>100;"dużo";"mało")</b> → Enter. W komórce pojawi się wynik.', 'Zmienisz liczbę, z której liczy formuła – wynik <b>sam się przeliczy</b>. <b>Ctrl+Z</b> cofa wpis razem z przeliczeniem. Wpiszesz w komórkę zwykłą wartość – formuła znika (jak w Excelu).', 'Adresy jak w polu nazwy po lewej od paska fx (np. N12). Funkcje: SUMA, ŚREDNIA, MIN, MAX, ILE.LICZB, ILE.NIEPUSTYCH, JEŻELI, ORAZ, LUB, ZAOKR, SUMA.JEŻELI, LICZ.JEŻELI, ZŁĄCZ.TEKSTY, DZIŚ, JEŻELI.BŁĄD. Argumenty rozdziela średnik <b>;</b>.', 'Formułę widać w pasku <b>fx</b> i po <b>F2</b>. <b>Ctrl+`</b> (lub Formuły → Pokaż formuły) – formuły zamiast wyników. Formuły → <b>Śledź poprzedniki / zależności</b> – kolorowe ramki na komórkach. <b>Opcje obliczania</b>: automatyczne albo ręczne (przelicz <b>F9</b>).'] },
  { g: 'Nowości', t: 'Tabela przestawna i Konsoliduj (pełne, jak w Excelu)', ic: '⊞', kw: 'tabela przestawna konsoliduj suma ile średnia min max wiersze wartości zakładki d c km obieg pojazd excel',
    s: ['<b>Tabela przestawna:</b> zaznacz kolumny (np. od Obiegu do KM) → Wstawianie → ⊞ Tabela przestawna. Wybierz <b>Wiersze</b> (np. Obieg), <b>Wartości</b> (np. KM) i funkcję: SUMA, ILE, ŚREDNIA, MIN, MAX → Pokaż.', '<b>Konsoliduj:</b> Dane → Konsoliduj. Zaznacz kolumny w jednej zakładce (np. D) → <b>＋ Dodaj</b>. Przejdź do innej zakładki (np. C), zaznacz → Dane → Konsoliduj → <b>＋ Dodaj</b>. <b>Pokaż wynik</b> – suma wg etykiety z każdej zakładki i razem.', 'Wynik można skopiować do Excela albo zrobić wykres. Dane w zakładkach się nie zmieniają.'] },
  { g: 'Nowości', t: 'Ostatnio używane funkcje (★)', ic: '★', kw: 'ostatnio używane funkcje formuły suma średnia excel biblioteka funkcji',
    s: ['Wstążka → <b>Formuły → ★ Ostatnio używane</b> – lista funkcji (SUMA, ŚREDNIA, MAX…), których używałeś ostatnio. Kliknij, a policzy się dla zaznaczenia.', 'W oknie <b>ƒx Wstaw funkcję</b> ostatnio używane są na górze z gwiazdką ★.'] },
  { g: 'Nowości', t: 'Suma częściowa (np. km dla każdego obiegu)', ic: 'Σ', kw: 'suma częściowa sumy częściowe konspekt km obieg grupa excel dane',
    s: ['Zaznacz kolumny od <b>grupy</b> do <b>liczb</b>, np. od Obiegu do KM (w każdej zakładce).', 'Wstążka → <b>Dane → Konspekt → Suma częściowa</b>.', 'Program pokaże sumę dla każdej grupy i <b>SUMĘ KOŃCOWĄ</b>. Puste komórki grupy liczą się do grupy powyżej (jak scalone komórki obiegu).', 'Przyciski: ⧉ Kopiuj tabelę (do Excela) i 📊 Wykres. Dane w zakładce się nie zmieniają.'] },
  { g: 'Nowości', t: 'Wczytaj rozkład tylko do D albo tylko do C', ic: '📅', kw: 'wczytaj rozkład import plan obiegów tylko d tylko c dni robocze soboty niedziele święta przełącznik',
    s: ['Rozkład → przeciągnij plik planu. Na górze podglądu jest pole <b>📅 Wczytaj do</b>.', '<b>wszystko (D i C)</b> – jak dotąd, rozkład wchodzi do wszystkich zakładek.', '<b>tylko D</b> albo <b>tylko C</b> – zmieni się tylko ta zakładka (np. same godziny w C). Druga zostaje bez zmian.', 'Kolejne miesiące tego kalendarza program też założy z tego pliku. Przed wczytaniem robi się kopia – Ctrl+Z cofa.'] },
  { g: 'Nowości', t: 'Skróty Excela we wszystkich zakładkach (Ctrl+R, Ctrl+strzałka, Ctrl+−)', ic: '⌨️', kw: 'skróty excel ctrl+r wypełnij w prawo ctrl+strzałka skok koniec danych ctrl+minus usuń wiersz ctrl+plus wstaw wiersz ctrl+insert oznaczenia paliwo sytuacja liczniki',
    s: ['Działa w Paliwie, PK+PH, Sytuacji, Licznikach, Oznaczeniach i Parametrach – tak jak w Excelu.', '<b>Ctrl+R</b> – wypełnij w prawo: zaznacz kilka komórek w wierszu, pierwsza wartość skopiuje się w prawo (Ctrl+D – w dół).', '<b>Ctrl+strzałka</b> – skok do końca wypełnionych komórek, a potem do następnej wypełnionej (Ctrl+Shift+strzałka zaznacza po drodze).', '<b>Ctrl+Insert</b> albo <b>Ctrl++</b> – wstaw wiersz (Paliwo, Oznaczenia SA, Parametry taboru; w Sytuacji i Licznikach otwiera okienko „Dodaj pojazd”). <b>Ctrl+−</b> albo Ctrl+Del – usuń wiersz. Ctrl+Z cofa.'] },
  { g: 'Nowości', t: 'PALIWO: wiersze jak w Excelu (wstaw, usuń kilka naraz)', ic: '⛽', kw: 'paliwo usuń wiersz wstaw wiersz kilka wierszy nazwisko wyczyść ctrl+del ctrl+insert',
    s: ['<b>Wstaw wiersz:</b> Ctrl+Insert albo prawy przycisk → Wstaw wiersz (ten sam dzień). Nowy wiersz dopisuje się też sam na dole, gdy zaczniesz pisać.', '<b>Usuń wiersze:</b> zaznacz jeden albo kilka wierszy (Shift+strzałki lub myszką) i naciśnij <b>Ctrl+Del</b> – usuwa wszystkie zaznaczone.', '<b>Wyczyść komórkę</b> (np. nazwisko): klawisz Delete.', 'Formatowanie (kolory, pogrubienie, Ctrl+1) i kopiuj / wklej jak w innych zakładkach. <b>Ctrl+Z</b> cofa wszystko.'] },
  { g: 'Nowości', t: 'Sytuacja: numer wyjazdowy - numer handlowy', ic: '🚉', kw: 'sytuacja praca numer pociągu wyjazd postojowa cisowa gp cis pwj pwm handlowy',
    s: ['Gdy pojazd wyjeżdża z <b>GP (Gdynia Postojowa)</b> albo <b>Cisowej</b> pociągiem wyjazdowym (PWJ / PWM), w Sytuacji taborowej wpisuje się np. <b>556226 - 55394</b> – najpierw wyjazdowy, potem handlowy.', 'Numer wyjazdowy program dobiera do <b>miejsca, gdzie pojazd stoi</b> (Położenie z poprzedniego dnia): stoi na GP – wyjazd z GP, stoi na Cisowej – wyjazd z Cisowej (np. PKM 2: GP → 556120 - 50508, Cisowa → 556158 - 50508).', 'Gdy położenie nie jest znane, a obieg ma dwa możliwe wyjazdy – program nie zgaduje: wpisze sam numer handlowy. Wpisz Położenie, a numer wyjazdowy dobierze się sam.', 'Bez pociągu wyjazdowego – sam numer handlowy. Wpis ręczny zawsze ma pierwszeństwo.'] },
  { g: 'Nowości', t: 'Kopiuj, wytnij, wklej – w każdej zakładce, także godziny', ic: '📋', kw: 'kopiuj wklej wytnij ctrl+c ctrl+v ctrl+x godziny rozkład blokada ctrl+e edycja rozkładu',
    s: ['<b>Ctrl+C</b> kopiuj, <b>Ctrl+X</b> wytnij, <b>Ctrl+V</b> wklej – działa w każdej zakładce: Praca (D), (C), PALIWO, PK+PH, Sytuacja, Liczniki, Oznaczenia, Parametry.', 'W Pracy także <b>godziny, stacje, km i serie</b> – np. godzinę z jednego obiegu wklejasz w inny.', 'Stara blokada rozkładu (Ctrl+E) została <b>usunięta</b> – wszystkie kolumny zawsze edytowalne jak w Excelu. <b>Ctrl+Z</b> cofa każdą zmianę.'] },
  { g: 'Nowości', t: 'Paliwo z planu zawsze w UWAGACH PRZEJŚCIA', ic: '⛽', kw: 'paliwo zjazd gwiazdka uwagi przejścia 556305 pkm 8',
    s: ['Gdy w planie obiegów przy pociągu jest <b>„*)”</b> albo uwaga „zjazd po paliwo”, program wpisuje <b>PALIWO</b> w kolumnę UWAGI PRZEJŚCIA – także przy kursach, które już były w zakładce (np. 556305 w PKM 8).', 'Wcześniej wczytane plany program uzupełnił sam przy otwarciu.'] },
  { g: 'Nowości', t: 'Przesuwanie zakładek myszką (jak w Excelu)', ic: '↔️', kw: 'przesuń zakładkę kolejność przeciągnij myszką arkusz grudzień d c',
    s: ['Na dolnym pasku <b>chwyć zakładkę</b> lewym przyciskiem myszy, przesuń w lewo albo w prawo i <b>puść</b>.', 'Czerwona kreska pokazuje, gdzie zakładka wskoczy. Esc przerywa.', 'Kolejność zostaje zapamiętana dla danego miesiąca. <b>Ctrl+Z</b> cofa.', 'Działa dla wszystkich zakładek: Praca (D), (C), PALIWO, PK+PH, Sytuacja, Oznaczenia, Parametry.'] },
  { g: 'Nowości', t: 'SYTUACJA: „+ Nowy dzień” = dokładna kopia', ic: '📋', kw: 'nowy dzień kopia identyczna sytuacja taborowa poprzedni dzień 1:1',
    s: ['Kliknij <b>+ Nowy dzień</b> – nowa zakładka (np. 15/16) jest <b>identyczną kopią</b> poprzedniej (14/15): praca, położenie, uwagi, kolory.', 'Potem poprawiasz tylko to, co się zmieniło.', 'Ctrl+Z cofa zmiany jak zwykle.'] },
  { g: 'Nowości', t: 'PK+PH: przy P2 samo „P2”, w Chojnicach samo „CH”', ic: '🛠️', kw: 'pk ph p2 gdynia chojnice ch km liczba numer',
    s: ['Wpis P2 / PU2 pokazuje tylko <b>P2</b> – bez „GDYNIA” i bez liczby km.', 'Pojazd stacjonujący w Chojnicach ma w dniach tylko <b>CH</b> – bez prognoz i km.'] },
  { g: 'Nowości', t: 'Zmiana nazwy każdej zakładki', ic: '🏷️', kw: 'nazwa zakładki zmień nazwę zakładka karta arkusz pk ph paliwo sytuacja',
    s: ['Kliknij <b>dwa razy</b> w zakładkę na dolnym pasku (albo prawy przycisk → <b>Zmień nazwę</b>).', 'Wpisz nową nazwę i naciśnij Enter.', 'Działa w każdej zakładce: Praca, PALIWO, PK+PH, Sytuacja, Oznaczenia, Parametry i w każdej nowej. Nazwa zostaje na stałe.'] },
  { g: 'Nowości', t: 'Bez czerwonych linii, bez ucinania, równa czcionka', ic: '📏', kw: 'czerwona linia podkreślenie ucięte obcięte kropki czcionka 18 calibri równa wielkość',
    s: ['Nigdzie nie ma już czerwonych linii ani czerwonego podkreślania pisowni.', 'Długi tekst nie jest ucinany („…”) – komórka przechodzi do drugiej linii.', 'Ustawiona czcionka (np. 18 Calibri) jest wszędzie dokładnie taka sama – także w paskach grup.'] },
  { g: 'Nowości', t: 'SYTUACJA: P2 bordo, PUC4 granat', ic: '🎨', kw: 'p2 puc4 kolor bordo granat sytuacja mycie',
    s: ['Daty w kolumnie <b>„P2”</b> są domyślnie <b>bordowe</b>, a w <b>„PUC4”</b> – <b>granatowe</b> (na ekranie, w wydruku i w Excelu).', 'Kolor ustawiony ręcznie ma zawsze pierwszeństwo.'] },
  { g: 'Nowości', t: 'Czcionka i rozmiar widoczne na pasku', ic: '🔤', kw: 'czcionka rozmiar pasek calibri wielkość widać zaznaczenie',
    s: ['Kliknij dowolną komórkę – na pasku <b>Czcionka</b> widać jej nazwę i rozmiar (jak w Excelu).', 'Działa w Pracy, Sytuacji, Licznikach i wszystkich innych zakładkach.'] },
  { g: 'Nowości', t: 'Pasek fx – poprawianie i usuwanie treści', ic: 'ƒ', kw: 'fx pasek formuły poprawić usunąć treść komórki edycja',
    s: ['Kliknij komórkę, potem w pasek <b>fx</b> nad tabelą.', 'Popraw lub skasuj tekst i naciśnij <b>Enter</b> – albo po prostu kliknij gdzie indziej (zapisze się jak w Excelu).', '<b>Esc</b> – anuluj.'] },
  { g: 'Nowości', t: 'PALIWO: wiersze stoją w miejscu', ic: '⛽', kw: 'paliwo wiersz skacze przesuwa kolejność godzina dyspozytor lista dni kolor dyspozytora',
    s: ['Wiersze tankowań stoją <b>w kolejności wpisywania</b> – wiersz pod wierszem, dzień po dniu.', 'Gdy w tym samym dniu wpiszesz w niższym wierszu <b>wcześniejszą godzinę</b>, program po Enterze sam ustawi go wyżej (godziny od 00:00 do 23:59). Wiersze bez godziny zostają na swoim miejscu.', 'Wpisanie dyspozytora czy litrów nic nie przesuwa; nic nie ucieka na dół.', 'Lista dni (strzałka w DZIEŃ MIESIĄCA) zawsze mieści się na ekranie – widać wszystkie dni do końca miesiąca, dzisiejszy jest podświetlony.', 'Każdy nowy dyspozytor dostaje na stałe <b>własny kolor</b> (bez limitu).'] },
  { g: 'Nowości', t: 'SA133-004 i SA133-005 – własny cykl przeglądów', ic: '🔧', kw: 'sa133-004 sa133-005 chojnice cykl pk ph p2 10 dni 5 dni 3 miesiące',
    s: ['<b>PK</b> co 10 dni (tylko dni), <b>PH</b> co 5 dni, <b>P2</b> co 30 000 km ±10% <b>albo</b> co równe 3 miesiące – co pierwsze (np. P2 19.01 → termin do 19.04).', 'Wpisz w PK+PH ostatni zrobiony przegląd – kalendarz sam policzy kolejne terminy i pokoloruje dni.', 'Cykl możesz zmienić w Ustawieniach: ⚙ Cykle przeglądów.'] },
  { g: 'Nowości', t: 'Wpisy z datą i godziną same się układają – w każdej tabeli', ic: '📅', kw: 'data godzina kolejność sortowanie układa przeszłość wstecz paliwo przekroczenie taśmy parametry 13 grudnia',
    s: ['Działa w PALIWIE, PRZEKROCZENIU GODZIN, TAŚMACH, PARAMETRACH EZT i w każdej nowej tabeli z datą.', 'Wpisz datę (np. <b>13.12</b>) – po Enterze wpis sam przejdzie do 13 grudnia, także wstecz, do przeszłości.', 'W tym samym dniu wpisy z godziną układają się od 00:00 do 23:59. Wiersze bez godziny i bez daty zostają tam, gdzie je wpisałeś.', 'Kursor idzie za wpisem – od razu widzisz, gdzie trafił.'] },
  { g: 'Nowości', t: 'PRACA: pojazdy duże i czytelne', ic: '🔠', kw: 'kafelek ramka kropka czcionka wielkość pojazd komórka środek gp cis plakietka',
    s: ['Pojazd w komórce dnia jest bez „kafelka” i bez kropek – sam duży tekst, idealnie na środku.', 'Wielkość dopasowuje się sama: 1 jednostka – największa, 2 i 3 jednostki – tak, żeby się zmieściły.', 'Ręcznie ustawiony rozmiar czcionki ma pierwszeństwo.', 'Plakietki „↓GP +3” / „↓CIS +7” usunięte – km i tak się doliczają (opis w dymku po najechaniu).'] },
  { g: 'Nowości', t: 'KM: dopiski nie zerują licznika, dojazd do GP / CIS', ic: '🧮', kw: 'km kilometry zero zeruje dopisek pk oba pk gp cis zajezdnia zjazd wrzeszcz pruszcz osowa',
    s: ['Dopisek w komórce (np. <b>1250+1367-OBA PK!</b> albo <b>1392+1482/1482-PK</b>) <b>nie zeruje</b> km – liczą się dalej.', 'Licznik zeruje się tylko po wpisaniu PK / P1 w kalendarzu <b>PK+PH</b> (albo w ewidencji).', 'Na końcu dnia dopisz w ostatniej komórce <b>GP</b> albo <b>CIS</b> (np. „1603+1618 GP”) – program doliczy km dojazdu z ostatniej stacji do zajezdni (wg km kursów z planu, np. Wrzeszcz → GP ok. 20 km).'] },
  { g: 'Nowości', t: 'PRACA: małe litery', ic: '🔡', kw: 'małe litery wielkie caps lock wpis',
    s: ['W komórkach dni możesz pisać małymi literami – zostaje tak, jak wpiszesz (pojazdy są rozpoznawane bez względu na wielkość liter).', 'Samo „x” nadal oznacza „X”. Nazwiska maszynistów zostają wielkimi literami.'] },
  { g: 'Nowości', t: 'Obiegi zawsze w całości – bez zwijania', ic: '📋', kw: 'zwiń rozwiń obieg ukryj strzałka minus plus grupuj',
    s: ['Przycisk <b>−/+</b> przy numerze obiegu (zwijanie / ukrywanie obiegu) został <b>usunięty</b> z całego programu.', 'Wszystkie obiegi są zawsze widoczne w całości. Jeśli coś było zwinięte – program sam to rozwinął.'] },
  { g: 'Nowości', t: 'Zestawienia pociągów z planu (np. EN57+EN57)', ic: '🚃', kw: 'zestawienie skład liczba pojazdów w obiegu dwa en57 sa136 seria plus podwójny',
    s: ['Przy wczytaniu planu program czyta kolumnę <b>„Liczba pojazdów w obiegu”</b>.',
        'Gdy jest 2, seria wpisuje się jako skład, np. <b>EN57+EN57</b> (obieg 803-30), a nie pojedyncze EN57. Tak samo w D i w C.',
        'Gdy jest 1 – zostaje jedna seria, tak jak w pliku.',
        'Plan wczytany wcześniej, bez zestawień, program <b>poprawi sam</b> przy pierwszym otwarciu – nic nie musisz robić.',
        'Dodatki do planu też trafiają we właściwe dni w D i w C, a kursy kończą się dokładnie w dniu podanym w pliku.',
        'Stare wykrzykniki <b>„!”</b> przy kursach (np. obiegi helskie – uwagi ze starego Szkicu) program usuwa sam: raz przy otwarciu i zawsze przy wczytaniu planu.'] },
  { g: 'Nowości', t: 'Wczytanie planu obiegów – 1:1, bez dubli', ic: '📥', kw: 'import wczytaj plan obiegów rozkład dubel zdublowane chojnice tur hel styczeń luty marzec zakładki podpowiedzi',
    s: ['Rozkład / import → wybierz plik z planem obiegów → <b>Nanieś</b>.',
        'Każdy arkusz wchodzi tylko w swoje dni: „PKM D do 31.12” – grudzień (D), „PKM C do 27.12” – grudzień (C), „PKM od 01.01.27” – od stycznia. Pociąg nie pojawia się dwa razy.',
        'Ukryte arkusze w pliku (stare plany) są pomijane.',
        'Obiegi Chojnic <b>nie są wczytywane</b> – poza turem Chojnice – Hel (on dojeżdża do Gdyni).',
        'Rozkład wchodzi do miesięcy, które już masz (i do bieżącego). Kolejne miesiące z pliku (np. styczeń, luty, marzec) program zakłada <b>od razu</b> przy wczytaniu (10.23) – bieżący miesiąc zostaje nietknięty.' /* 10.59: opis poprawiony – wcześniej mówił „5 dni przed końcem miesiąca”, niezgodnie z działaniem programu */,
        'Puste zakładki przyszłych miesięcy z wcześniejszego wczytania są usuwane. Podpowiedzi pojazdów (szare numery z poprzedniego miesiąca) znikają po wczytaniu.',
        'Twoje wpisy pojazdów, służby i maszyniści przy tych samych pociągach zostają. Ctrl+Z cofa całe wczytanie.'] },
];
/* kolejność dopisywania rozdziałów (Nowości: od najstarszej do najnowszej – sortowanie w tutOpen, agH.js) */
TUT.forEach((c, i) => { c._n = i; }); for (const m of ['push', 'unshift', 'splice']) { const o = TUT[m]; Object.defineProperty(TUT, m, { configurable: true, writable: true, value: function () { const r = o.apply(this, arguments); this.forEach(c => { if (c && c._n == null) c._n = TUT._seq++; }); return r; } }); } TUT._seq = 10000;
const TUTN = s => String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/ł/g, 'l').replace(/<[^>]+>/g, ' ');
function tutOpen(start) {
  document.querySelectorAll('.tutov').forEach(x => x.remove());
  let cur = typeof start === 'number' ? start : (S.settings.tutLast | 0); if (!TUT[cur]) cur = 0;
  const ov = h('div', { class: 'uiov tutov', onclick: e => { if (e.target === ov) close(); } });
  const dl = h('div', { class: 'uidlg tutdlg' });
  dl.innerHTML = `<div class="tuthd"><h2>📖 Samouczek – instrukcja krok po kroku</h2><button class="btn tutx" title="Zamknij (Esc)">✕ Zamknij</button></div>
    <div class="tutsrch"><span>🔎</span><input class="tutq" placeholder="Czego szukasz? Wpisz np. paliwo, drukuj, cofnij, licznik…" spellcheck="false"></div>
    <div class="tutbody"><div class="tutlist"></div><div class="tutpane"></div></div>`;
  ov.append(dl); document.body.append(ov);
  const list = dl.querySelector('.tutlist'), pane = dl.querySelector('.tutpane'), q = dl.querySelector('.tutq');
  function close() { ov.remove(); }
  function paintList() {
    const w = TUTN(q.value).trim().split(/\s+/).filter(Boolean);
    const hit = i => { if (!w.length) return true; const t = TUTN(TUT[i].t + ' ' + TUT[i].kw + ' ' + TUT[i].s.join(' ') + ' ' + (TUT[i].tip || '')); return w.every(x => t.includes(x)); };
    let html = '', g = '', n = 0;
    const item = (c, i) => `<button class="tutit${i === cur ? ' on' : ''}" data-i="${i}"><span class="tutic">${c.ic}</span><span>${i + 1}. ${esc(c.t)}</span></button>`;
    if (w.length) { const sc = i => w.reduce((a, x) => a + (TUTN(TUT[i].t).includes(x) ? 4 : TUTN(TUT[i].kw).includes(x) ? 2 : 1), 0);
      const ids = TUT.map((c, i) => i).filter(hit).sort((a, b) => sc(b) - sc(a) || a - b); n = ids.length; if (n) html = `<div class="tutg">Znaleziono: ${n}</div>` + ids.map(i => item(TUT[i], i)).join('');
      if (n && !ids.includes(cur)) { cur = ids[0]; paintPane(); html = html.replace(`data-i="${cur}"`, `data-i="${cur}" aria-current="true"`).replace(`class="tutit" data-i="${cur}"`, `class="tutit on" data-i="${cur}"`); } }
    else TUT.forEach((c, i) => { n++; if (c.g !== g) { g = c.g; html += `<div class="tutg">${esc(g)}</div>`; } html += item(c, i); });
    list.innerHTML = n ? html : `<div class="tutnone">Nic nie znaleziono dla „${esc(q.value)}”.<br>Spróbuj innego słowa, np. <b>pojazd</b>, <b>paliwo</b>, <b>druk</b>, <b>kopia</b>.</div>`;
  }
  function paintPane() {
    const c = TUT[cur]; S.settings.tutLast = cur;
    pane.innerHTML = `<div class="tutnum">Rozdział ${cur + 1} z ${TUT.length} · ${esc(c.g)}</div><h3><span class="tutic">${c.ic}</span> ${esc(c.t)}</h3>
      <ol class="tutsteps">${c.s.map(x => `<li>${x}</li>`).join('')}</ol>${c.tip ? `<div class="tuttip">💡 ${c.tip}</div>` : ''}
      <div class="tutbtns"><button class="btn tutprev"${cur ? '' : ' disabled'}>◀ Poprzedni</button>${c.show ? '<button class="btn pri tutshow">👉 Pokaż mi w programie</button>' : ''}<button class="btn tutnext"${cur < TUT.length - 1 ? '' : ' disabled'}>Następny ▶</button></div>`;
    pane.scrollTop = 0;
  }
  list.addEventListener('click', e => { const b = e.target.closest('.tutit'); if (!b) return; cur = +b.dataset.i; list.querySelectorAll('.tutit').forEach(x => x.classList.toggle('on', x === b)); paintPane(); });
  pane.addEventListener('click', e => {
    if (e.target.closest('.tutprev') && cur > 0) { cur--; paintList(); paintPane(); }
    else if (e.target.closest('.tutnext') && cur < TUT.length - 1) { cur++; paintList(); paintPane(); }
    else if (e.target.closest('.tutshow')) { close(); tutShow(TUT[cur], cur); }
  });
  dl.querySelector('.tutx').onclick = close;
  q.addEventListener('input', paintList);
  ov.addEventListener('keydown', e => { e.stopPropagation(); if (e.key === 'Escape') close(); });
  paintList(); paintPane(); setTimeout(() => q.focus(), 30);
}
function tutTab(pre) {
  const ks = sheetTabs().map(t => t.key); let k = ks.find(x => x.startsWith(pre + ':'));
  if (pre === 'p' && S.cur && ks.includes('p:' + S.cur)) k = 'p:' + S.cur;
  if (!k && pre === 'l' && typeof lkDays === 'function') { const d = lkDays(); if (d.length) k = 'l:' + d[d.length - 1]; }
  if (!k && pre === 'l') k = ks.find(x => x.startsWith('y:'));
  if (k) openTab(k);
}
function tutFind(sh) {
  const vis = el => { if (!el) return false; const b = el.getBoundingClientRect(); return b.width > 2 && b.height > 2 && getComputedStyle(el).visibility !== 'hidden'; };
  if (sh.text) { const root = document.querySelector(sh.sel) || document; const b = [...root.querySelectorAll('button, .btn, span')].find(x => vis(x) && x.textContent.includes(sh.text)); if (b) return b; }
  for (const s of String(sh.sel || '').split(',')) { try { const el = [...document.querySelectorAll(s.trim())].find(vis); if (el) return el; } catch (e) { } }
  return null;
}
function tutShow(c, i) {
  const sh = c.show || {};
  try { if (sh.view && S.view !== sh.view) showView(sh.view); } catch (e) { }
  setTimeout(() => {
    try { if (sh.tab) tutTab(sh.tab); } catch (e) { }
    setTimeout(() => {
      document.querySelectorAll('.tutring, .tutbub').forEach(x => x.remove());
      let el = tutFind(sh);
      if (!el && !(c._try > 0)) { c._try = 1; setTimeout(() => tutShow(c, i), 900); return; } /* ekran jeszcze się otwiera – spróbuj ponownie */
      c._try = 0;
      if (!el) { toast(c.t + ' – patrz kroki w samouczku', 'ok'); return; }
      try { el.scrollIntoView({ block: 'nearest', inline: 'nearest' }); } catch (e) { }
      const b = el.getBoundingClientRect(); const big = b.width > innerWidth * .6 || b.height > innerHeight * .5;
      const ring = h('div', { class: 'tutring' + (big ? ' big' : ''), style: `left:${b.left - 6}px;top:${b.top - 6}px;width:${b.width + 12}px;height:${b.height + 12}px` });
      const bub = h('div', { class: 'tutbub' }); bub.innerHTML = `<b>${c.ic} ${esc(c.t)}</b><br>${c.s[Math.min(c.s.length - 1, big ? 0 : 0)]}<div class="tutbubb"><button class="btn sm tutback">📖 Wróć do samouczka</button> <button class="btn sm pri tutok">Rozumiem</button></div>`;
      document.body.append(ring, bub);
      const bw = Math.min(420, innerWidth - 20); let x = Math.min(Math.max(10, b.left), innerWidth - bw - 10); let y = big ? Math.max(10, Math.min(b.top + 20, innerHeight - 200)) : (b.bottom + 14 + 170 < innerHeight ? b.bottom + 14 : Math.max(10, b.top - 190));
      bub.style.left = x + 'px'; bub.style.top = y + 'px'; bub.style.width = bw + 'px';
      const done = () => { ring.remove(); bub.remove(); document.removeEventListener('keydown', kd, true); };
      const kd = e => { if (e.key === 'Escape') done(); };
      document.addEventListener('keydown', kd, true);
      bub.querySelector('.tutok').onclick = done; bub.querySelector('.tutback').onclick = () => { done(); tutOpen(i); };
      setTimeout(() => { if (ring.isConnected) ring.classList.add('fade'); }, 12000); setTimeout(() => { if (ring.isConnected) ring.remove(); }, 14000);
    }, 450);
  }, 250);
}
/* pierwsze uruchomienie – zaproszenie do samouczka (raz) */
setTimeout(() => { try { if (!S.settings.tut0 && !(typeof LIVE !== 'undefined' && LIVE.mode === 'view')) { S.settings.tut0 = 1; save(); toast('Pierwszy raz? Kliknij 📖 Samouczek u góry – instrukcja krok po kroku.', 'ok'); } } catch (e) { } }, 2500);

/* ===== Kalendarz polski: cały rok, soboty, niedziele, wszystkie święta ustawowe (dni wolne od pracy) ===== */
function kalStats(y) {
  let n = 0, sb = 0, nd = 0, sw = 0, swWd = 0, pr = 0;
  for (let d = y + '-01-01'; +d.slice(0, 4) === y; d = addDays(d, 1)) {
    n++; const w = dow(d); if (w === 6) sb++; if (w === 0) nd++;
    if (isHol(d)) { sw++; if (w >= 1 && w <= 5) swWd++; } if (isWork(d)) pr++;
  }
  return { n, sb, nd, sw, swWd, pr };
}
function kalOpen(y) {
  y = y || +todayIso().slice(0, 4);
  const old = document.querySelector('.kalov'); if (old) old.remove();
  const today = todayIso(), H = holidays(y), st = kalStats(y);
  const MN = ['Styczeń', 'Luty', 'Marzec', 'Kwiecień', 'Maj', 'Czerwiec', 'Lipiec', 'Sierpień', 'Wrzesień', 'Październik', 'Listopad', 'Grudzień'];
  let months = '';
  for (let m = 1; m <= 12; m++) {
    const first = `${y}-${pad(m)}-01`, nd = monLast(first.slice(0, 7)).slice(8) * 1, off = (dow(first) + 6) % 7;
    let cells = '<i></i>'.repeat(off);
    for (let d = 1; d <= nd; d++) {
      const s = `${y}-${pad(m)}-${pad(d)}`, w = dow(s), hn = H[s];
      const cls = (hn ? 'kh' : w === 0 ? 'kn' : w === 6 ? 'ks' : '') + (s === today ? ' kt' : '');
      cells += `<b class="${cls}" title="${DOW[w].toLowerCase()} ${plDate(s)}${hn ? ' – ' + esc(hn) + ' (dzień wolny)' : w === 0 || w === 6 ? ' (dzień wolny)' : ' (dzień roboczy)'}">${d}</b>`;
    }
    months += `<div class="kalm"><div class="kalmt">${MN[m - 1]}</div><div class="kalg"><u>pn</u><u>wt</u><u>śr</u><u>cz</u><u>pt</u><u class="ks">sb</u><u class="kn">nd</u>${cells}</div></div>`;
  }
  const list = Object.entries(H).sort().map(([d, n]) => { const w = dow(d); return `<tr class="${d < today ? 'kpast' : ''}"><td>${plDate(d)}</td><td class="${w === 0 ? 'kn' : w === 6 ? 'ks' : ''}">${DOW[w].toLowerCase()}</td><td>${esc(n)}</td></tr>`; }).join('');
  const ov = h('div', { class: 'kalov', onclick: e => { if (e.target === ov) ov.remove(); } });
  const dl = h('div', { class: 'kaldlg' });
  dl.innerHTML = `<div class="kalhd"><button class="btn" data-k="-1" title="Poprzedni rok">◀ ${y - 1}</button><h2>📅 Kalendarz ${y}</h2><button class="btn" data-k="1" title="Następny rok">${y + 1} ▶</button><button class="btn" data-k="0" title="Wróć do bieżącego roku">Dziś</button><button class="btn kalx" title="Zamknij (Esc)">✕ Zamknij</button></div>
    <div class="kalsum"><span><b>${st.n}</b> dni w roku${st.n === 366 ? ' (rok przestępny – luty ma 29 dni)' : ''}</span><span class="ks"><b>${st.sb}</b> sobót</span><span class="kn"><b>${st.nd}</b> niedziel</span><span class="kh"><b>${st.sw}</b> świąt ustawowych (${st.swWd} wypada w dni robocze)</span><span><b>${st.pr}</b> dni roboczych</span></div>
    <div class="kalbody"><div class="kalyr">${months}</div><div class="kalside"><h3>Święta – dni wolne od pracy w ${y}</h3><table class="kalt">${list}</table>
    <p class="kalleg"><b class="kh">12</b> święto &nbsp; <b class="kn">12</b> niedziela &nbsp; <b class="ks">12</b> sobota &nbsp; <b class="kt">12</b> dziś</p>
    <p class="kalnote">Kalendarz liczy się sam na każdy rok (bez końca): Wielkanoc z reguły kościelnej, a od niej Poniedziałek Wielkanocny, Zielone Świątki (+49 dni) i Boże Ciało (+60 dni). Wigilia jest wolna od 2025 r. Czas programu to czas polski (Warszawa), także przy zmianie na czas letni i zimowy.</p></div></div>`;
  dl.querySelectorAll('[data-k]').forEach(b => b.onclick = () => { const k = +b.dataset.k; kalOpen(k ? y + k : 0); });
  dl.querySelector('.kalx').onclick = () => ov.remove();
  ov.append(dl); document.body.append(ov);
  ov.tabIndex = -1; ov.focus();
  ov.addEventListener('keydown', e => { if (e.key === 'Escape') { e.stopPropagation(); ov.remove(); } else if (e.key === 'ArrowLeft') kalOpen(y - 1); else if (e.key === 'ArrowRight') kalOpen(y + 1); });
}
(function () {
  try {
    const st = document.createElement('style');
    st.textContent = `.kalov{position:fixed;inset:0;background:rgba(15,23,42,.45);z-index:9000;display:flex;align-items:center;justify-content:center}
.kaldlg{background:#fff;border-radius:12px;box-shadow:0 20px 60px rgba(0,0,0,.35);width:min(1180px,96vw);max-height:94vh;overflow:auto;padding:14px 18px;color:#111}
.kalhd{display:flex;gap:8px;align-items:center;flex-wrap:wrap}.kalhd h2{margin:0 10px;font-size:22px;color:#006600}.kalhd .kalx{margin-left:auto}
.kalsum{display:flex;flex-wrap:wrap;gap:8px 16px;margin:10px 0;font-size:14px}.kalsum span{padding:4px 10px;border-radius:8px;background:#f1f5f9}
.kalsum .kh{background:#fee2e2;color:#991b1b}.kalsum .kn{background:#fde8e8;color:#b91c1c}.kalsum .ks{background:#dcefd0;color:#2f5a17}
.kalbody{display:flex;gap:16px;align-items:flex-start}.kalyr{display:grid;grid-template-columns:repeat(4,1fr);gap:10px;flex:1}
.kalm{border:1px solid #e2e8f0;border-radius:8px;padding:6px}.kalmt{font-weight:800;text-align:center;color:#006600;margin-bottom:3px}
.kalg{display:grid;grid-template-columns:repeat(7,1fr);gap:1px;font-size:12px;text-align:center}.kalg u{text-decoration:none;color:#64748b;font-weight:700}
.kalg b{font-weight:600;padding:2px 0;border-radius:4px}.kalg .ks,.kalt .ks,.kalleg .ks{color:#2f5a17;background:#cfeabd}
.kalg .kn,.kalt .kn,.kalleg .kn{color:#b91c1c;background:#fee2e2}.kalg .kh,.kalleg .kh{color:#fff;background:#dc2626}.kalg u.ks,.kalg u.kn{background:none}
.kalg .kt,.kalleg .kt{outline:2px solid #1d4ed8;outline-offset:-1px}
.kalside{width:330px;flex:0 0 330px}.kalside h3{margin:0 0 6px;font-size:15px}.kalt{border-collapse:collapse;width:100%;font-size:13px}
.kalt td{border-bottom:1px solid #eef2f7;padding:3px 5px}.kalt tr.kpast{color:#94a3b8}.kalleg{font-size:12px}.kalleg b{padding:1px 4px;border-radius:4px}
.kalnote{font-size:12px;color:#475569}
@media (max-width:1100px){.kalbody{flex-direction:column}.kalside{width:auto;flex:none}.kalyr{grid-template-columns:repeat(3,1fr)}}
body.simple .kalg{font-size:14px}`;
    document.head.append(st);
  } catch (e) { }
  try {
    const _ki = TUT.map(c => c.g).lastIndexOf('Pozostałe ekrany') + 1; TUT.splice(_ki || TUT.length, 0, { g: 'Pozostałe ekrany', t: 'Kalendarz – soboty, niedziele, święta', ic: '📅', kw: 'kalendarz święta wolne dni sobota niedziela wielkanoc boże ciało boże narodzenie wigilia rok przestępny 366 365 dni robocze',
      s: ['Kliknij u góry przycisk <b>📅 Kalendarz</b>.', 'Widać cały rok: <b>czerwone</b> = święta, <b>różowe</b> = niedziele, <b>zielone</b> = soboty. Dzisiejszy dzień ma niebieską ramkę.', 'Po prawej jest lista wszystkich świąt w tym roku z dniem tygodnia.', 'Strzałki <b>◀ ▶</b> zmieniają rok. Przycisk <b>Dziś</b> wraca do bieżącego roku.', 'Najedź myszą na dzień – pokaże się, czy to dzień wolny, czy roboczy.'],
      tip: 'Program sam zna wszystkie polskie święta na każdy rok – nic nie trzeba wpisywać.', show: { sel: '.skal' } });
  } catch (e) { }
})();
