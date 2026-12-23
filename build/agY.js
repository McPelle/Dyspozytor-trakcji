/* ===== Łatka 10.36 – 43 duży tryb · 47 kosz zakładek · 42 szukaj we wszystkich zakładkach ===== */
/* ---------- 43. DUŻY TRYB (tylko paski, przyciski i okna – arkusze i wydruki bez zmian) ---------- */
function bigUiOn() { return !!((S && S.settings) || {}).bigUi; }
function bigUiApply() { try { document.body.classList.toggle('bigui', bigUiOn()); } catch (e) { } }
(function () {
  try { if (typeof LIVE_KEEP_SET !== 'undefined' && !LIVE_KEEP_SET.includes('bigUi')) LIVE_KEEP_SET.push('bigUi'); } catch (e) { }
  const oT = toast; toast = function (msg, kind) { if (!bigUiOn()) return oT.apply(this, arguments); const st = window.setTimeout; window.setTimeout = (f, ms, ...a) => st(f, (+ms || 0) + 5000, ...a); try { return oT.apply(this, arguments); } finally { window.setTimeout = st; } };
  if (typeof renderAll === 'function') { const oR = renderAll; renderAll = function () { const r = oR.apply(this, arguments); bigUiApply(); return r; }; }
  setTimeout(bigUiApply, 0); setTimeout(bigUiApply, 1500);
  /* podpowiedź w dymku także po dotknięciu (telefon/tablet) */
  let tip = null, tm = 0;
  document.addEventListener('pointerdown', e => { if (!bigUiOn() || e.pointerType !== 'touch') return; const el = e.target.closest && e.target.closest('[title]'); if (!el || !el.title) return;
    if (!tip) { tip = document.createElement('div'); tip.className = 'bigtip'; document.body.append(tip); } tip.textContent = el.title; const r = el.getBoundingClientRect();
    tip.style.left = Math.max(6, Math.min(innerWidth - 300, r.left)) + 'px'; tip.style.top = Math.min(innerHeight - 60, r.bottom + 6) + 'px'; tip.style.display = 'block'; clearTimeout(tm); tm = setTimeout(() => { if (tip) tip.style.display = 'none'; }, 4000); }, true);
  if (typeof VR !== 'undefined' && VR.ust) { const oU = VR.ust; VR.ust = function () { const r = oU.apply(this, arguments); try { const box = document.querySelector('#v-ust .ust'); if (box && !box.querySelector('.bigcard')) {
    const card = h('div', { class: 'dcard bigcard' }, h('h3', {}, '👓 Duży tryb'), h('label', { class: 'ufield' }, h('span', {}, 'Większe przyciski i okna, dłuższe komunikaty (dla słabszego wzroku). Arkusze i wydruki bez zmian.'),
      h('input', { type: 'checkbox', checked: bigUiOn(), onchange: e => { S.settings.bigUi = e.target.checked; if (!S.settings.bigUi) delete S.settings.bigUi; save(); bigUiApply(); toast(e.target.checked ? 'Duży tryb włączony' : 'Duży tryb wyłączony', 'ok'); } })));
    box.prepend(card); } } catch (e) { } return r; }; }
})();

/* ---------- 47. KOSZ ZAKŁADEK (30 dni, także po odświeżeniu strony) ---------- */
const KOSZ_K = 'dtKosz', KOSZ_DNI = 30;
function koszList() { try { const a = JSON.parse(localStorage.getItem(KOSZ_K) || '[]'); const lim = Date.now() - KOSZ_DNI * 864e5; return Array.isArray(a) ? a.filter(x => x && x.t > lim) : []; } catch (e) { return []; } }
function koszSave(a) { a = a.slice(-40); for (;;) { try { localStorage.setItem(KOSZ_K, JSON.stringify(a)); return true; } catch (e) { if (!a.length) return false; a.shift(); } } }
function koszFmt(pre) { const o = {}; for (const [k, v] of Object.entries(S.fmt || {})) if (k.startsWith(pre)) o[k] = v; return o; }
function koszGrab(key) {
  const k0 = key[0], id = key.slice(2), cp = x => x == null ? x : JSON.parse(JSON.stringify(x));
  if (k0 === 'p') { const p = S.prace.find(x => x.id === id); return p ? { p: cp(p), fmt: koszFmt('g|' + id + '|') } : null; }
  if (k0 === 'f') { const f = (S.fuel || []).filter(x => String(x.date).startsWith(id)); return { fuel: cp(f) }; }
  if (k0 === 'k') { const km = {}; for (const [veh, v] of Object.entries(S.kmpk || {})) for (const [d, x] of Object.entries(v || {})) if (d.startsWith(id)) (km[veh] ||= {})[d] = x; return { pkph: cp((S.pkph || {})[id]), kmpk: cp(km) }; }
  if (k0 === 'y') return S.sytu && S.sytu[id] ? { sytu: cp(S.sytu[id]), fmt: koszFmt('s|SYTU ' + id + '|') } : null;
  if (k0 === 'l') return S.lk && S.lk[id] ? { lk: cp(S.lk[id]), fmt: koszFmt('s|LK ' + id + '|') } : null;
  return null;
}
let KOSZ_PEND = null;
(function () {
  const oD = tabDelete; tabDelete = function (key) { try { const g = koszGrab(key); KOSZ_PEND = g ? { key, name: String(tabTitle(key) || key).replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim(), d: g } : null; } catch (e) { KOSZ_PEND = null; } return oD.apply(this, arguments); };
  const wrap = f => function (label) { const r = f.apply(this, arguments); try { if (r && KOSZ_PEND && /^Usunięcie zakładki/.test(String(label || ''))) { const a = koszList(); a.push({ ...KOSZ_PEND, t: Date.now() }); koszSave(a); KOSZ_PEND = null; } } catch (e) { } return r; };
  tabUndoable = wrap(tabUndoable); sytuUndoable = wrap(sytuUndoable);
  const oM = tabMenu; tabMenu = function (e, key) { const oS = showContext; showContext = function (x, y, items) { showContext = oS; const n = koszList().length; items.push({ sep: 1 }, { t: `🗑 Kosz zakładek${n ? ' (' + n + ')' : ''}`, k: '', f: () => koszOpen() }, { t: '🔎 Szukaj we wszystkich zakładkach', k: 'Ctrl+Shift+F', f: () => kkSearch() }); return oS.call(this, x, y, items); }; try { return oM.apply(this, arguments); } finally { showContext = oS; } };
})();
function koszRestore(i) {
  if (typeof LIVE !== 'undefined' && LIVE.mode === 'view') { liveRoWarn(); return; }
  const a = koszList(); const x = a[i]; if (!x) return; const k0 = x.key[0], id = x.key.slice(2), D = x.d || {}; let ok = false;
  const done = () => { a.splice(i, 1); koszSave(a); closeModal(); toast('Przywrócono zakładkę ' + x.name, 'ok'); };
  if (k0 === 'y' || k0 === 'l') { const box = k0 === 'y' ? S.sytu : S.lk; if (box[id]) { toast('Ta zakładka już istnieje – nie nadpisuję', 'warn'); return; }
    ok = sytuUndoable('Przywrócenie z kosza ' + x.name, () => { box[id] = D[k0 === 'y' ? 'sytu' : 'lk']; Object.assign(S.fmt ||= {}, D.fmt || {}); const na = S.sytu._noAuto; if (Array.isArray(na)) S.sytu._noAuto = na.filter(m => m !== id.slice(0, 7) && m !== k0 + ':' + (k0 === 'y' && typeof syMon === 'function' ? syMon(id) : id.slice(0, 7))); S.tab = x.key; }, () => { renderAll(); openTab(x.key); });
  } else {
    if (k0 === 'p' && S.prace.some(p => p.id === id)) { toast('Ta zakładka już istnieje – nie nadpisuję', 'warn'); return; }
    if (k0 === 'k' && S.pkph && S.pkph[id]) { toast('Ta zakładka już istnieje – nie nadpisuję', 'warn'); return; }
    ok = tabUndoable('Przywrócenie z kosza ' + x.name, () => {
      if (k0 === 'p') { S.prace.push(D.p); Object.assign(S.fmt ||= {}, D.fmt || {}); S.noAuto = (S.noAuto || []).filter(n => n !== D.p.from.slice(0, 7) + '|' + D.p.cal); S.cur = id; }
      if (k0 === 'f') { const have = new Set((S.fuel || []).map(f => JSON.stringify(f))); for (const f of D.fuel || []) if (!have.has(JSON.stringify(f))) S.fuel.push(f); }
      if (k0 === 'k') { if (D.pkph) (S.pkph ||= {})[id] = D.pkph; for (const [veh, v] of Object.entries(D.kmpk || {})) Object.assign(((S.kmpk ||= {})[veh] ||= {}), v); }
      S.hidTabs = (S.hidTabs || []).filter(k => k !== x.key); if (!S.hidTabs.length) delete S.hidTabs; S.tab = x.key; }, () => { renderAll(); openTab(x.key); });
  }
  if (ok) done(); else toast('Nie udało się przywrócić', 'warn');
}
function kkH(html) { const d = document.createElement('div'); d.innerHTML = html; return d; }
function koszOpen() {
  const a = koszList(); const dt = t => { const d = plParts(new Date(t)); return `${String(d.d).padStart(2, '0')}.${String(d.mo).padStart(2, '0')} ${String(d.h).padStart(2, '0')}:${String(d.mi).padStart(2, '0')}`; }; /* 10.44: czas polski */
  const left = t => Math.max(0, Math.ceil((t + KOSZ_DNI * 864e5 - Date.now()) / 864e5));
  const body = a.length ? `<div class="koszl">${a.map((x, i) => `<div class="koszr"><b>${esc(x.name)}</b><span class="muted">usunięta ${dt(x.t)} · zostanie jeszcze ${left(x.t)} ${plN(left(x.t), 'dzień', 'dni', 'dni')}</span><button class="btn pri" data-ki="${i}">↺ Przywróć</button></div>`).reverse().join('')}</div>` : '<p class="muted">Kosz jest pusty. Usunięte zakładki czekają tu 30 dni.</p>';
  modal('🗑 Kosz zakładek', kkH(body + '<p class="muted" style="margin-top:8px">Przywrócenie wstawia zakładkę z powrotem – nic innego nie zmienia (Ctrl+Z cofa).</p>'), h('button', { class: 'btn', onclick: () => closeModal() }, 'Zamknij'));
  document.querySelectorAll('.koszl [data-ki]').forEach(b => b.onclick = () => koszRestore(+b.dataset.ki));
}

/* ---------- 42. SZUKAJ WE WSZYSTKICH ZAKŁADKACH (zakres: ta zakładka / ten miesiąc / wszystko) ---------- */
function kkTxtWalk(o, out, ctx) { if (o == null) return; if (typeof o === 'string' || typeof o === 'number') { const s = String(o).trim(); if (s) out.push({ s, ctx }); return; } if (Array.isArray(o)) { o.forEach(x => kkTxtWalk(x, out, ctx)); return; } if (typeof o === 'object') for (const [k, v] of Object.entries(o)) { if (/^(_|id$|uid$|t$|ts$|at$)/.test(k)) continue; kkTxtWalk(v, out, ctx); } }
async function kkTabTexts(key) {
  const k0 = key[0], id = key.slice(2), out = [];
  if (k0 === 'p') { const p = S.prace.find(x => x.id === id); if (p) for (const ob of p.obiegi || []) for (const r of ob.rows || []) kkTxtWalk(r, out, 'obieg ' + (ob.name || ob.nr || ob.id || '')); return out; }
  if (k0 === 'y') { for (const [vid, o] of Object.entries(S.sytu[id] || {})) if (!vid.startsWith('_')) kkTxtWalk(o, out, vid); return out; }
  if (k0 === 'l') { kkTxtWalk((S.lk[id] || {}).rows, out, ''); return out; }
  if (k0 === 'f') { for (const f of (S.fuel || []).filter(x => String(x.date).startsWith(id))) kkTxtWalk(f, out, plDate(f.date)); return out; }
  /* pozostałe zakładki: tekst z arkusza na ekranie */
  try { if (curTabKey() !== key) openTab(key); await new Promise(r => setTimeout(r, 60)); for (const td of document.querySelectorAll('#sheethost table.grid tbody td')) { const s = td.textContent.trim(); if (s) out.push({ s, ctx: '' }); } } catch (e) { }
  return out;
}
async function kkSearch(q0) {
  const sc0 = localStorage.getItem('dtSzukajZ') || 'all';
  modal('🔎 Szukaj we wszystkich zakładkach', kkH(`<div class="kksq"><input class="inp" id="kkq" placeholder="np. 90404, SA136-015, GDYNIA…" value="${esc(q0 || '')}">
    <div class="kksc">${[['tab', 'ta zakładka'], ['month', 'ten miesiąc'], ['all', 'wszystkie miesiące']].map(([v, t]) => `<label><input type="radio" name="kksc" value="${v}"${v === sc0 ? ' checked' : ''}> ${t}</label>`).join(' ')}</div>
    <button class="btn pri" id="kkgo">Szukaj</button></div><div id="kkres" class="kkres"><p class="muted">Wpisz tekst i naciśnij Enter. Wynik pokazuje zakładkę – kliknij, żeby ją otworzyć.</p></div>`), h('button', { class: 'btn', onclick: () => closeModal() }, 'Zamknij'));
  const inp = document.getElementById('kkq'); setTimeout(() => inp && inp.focus(), 30);
  const go = async () => { const q = inp.value.trim(); if (!q) return; const sc = (document.querySelector('input[name=kksc]:checked') || {}).value || 'all'; localStorage.setItem('dtSzukajZ', sc);
    const back = curTabKey(), m = curMonth(); let keys = sheetTabsAll().map(t => t.key || t.k).filter(Boolean); if (sc === 'tab') keys = [back]; else if (sc === 'month') keys = keys.filter(k => monthOfKey(k) === m);
    const res = document.getElementById('kkres'); res.innerHTML = '<p class="muted">Szukam…</p>'; const Q = q.toUpperCase(); const hits = [];
    try { for (const k of keys) { const T = await kkTabTexts(k); const seen = new Set(); for (const x of T) { if (!x.s.toUpperCase().includes(Q) || seen.has(x.s)) continue; seen.add(x.s); hits.push({ k, s: x.s, ctx: x.ctx }); if (hits.length > 300) break; } if (hits.length > 300) break; } }
    finally { if (curTabKey() !== back) openTab(back); }
    const box = document.getElementById('kkres'); if (!box) return;
    if (!hits.length) { box.innerHTML = `<p class="muted">Nie znaleziono „${esc(q)}”.</p>`; return; }
    const by = {}; for (const x of hits) (by[x.k] ||= []).push(x);
    box.innerHTML = `<p class="muted">Znaleziono: ${hits.length}${hits.length > 300 ? '+' : ''} w ${Object.keys(by).length} ${plN(Object.keys(by).length, 'zakładce', 'zakładkach', 'zakładkach')}</p>` + Object.entries(by).map(([k, L]) => `<div class="kkg"><button class="btn kkt" data-k="${esc(k)}">📄 ${esc(String(tabTitle(k)).replace(/<[^>]+>/g, ' '))}</button><div class="kkl">${L.slice(0, 12).map(x => `<div>${esc(x.s).replace(new RegExp(q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/&/g, '&amp;').replace(/</g, '&lt;'), 'gi'), s => `<mark>${s}</mark>`)}${x.ctx ? ` <span class="muted">· ${esc(x.ctx)}</span>` : ''}</div>`).join('')}${L.length > 12 ? `<div class="muted">…i jeszcze ${L.length - 12}</div>` : ''}</div></div>`).join('');
    box.querySelectorAll('.kkt').forEach(b => b.onclick = () => { const k = b.dataset.k; closeModal(); if (S.view !== 'grid') showView('grid'); openTab(k); setTimeout(() => { try { for (const td of document.querySelectorAll('#sheethost td, #grid td, table td')) { if (td.textContent.toUpperCase().includes(Q)) { td.scrollIntoView({ block: 'center' }); td.classList.add('kkflash'); setTimeout(() => td.classList.remove('kkflash'), 2500); break; } } } catch (e) { } }, 250); }); };
  inp.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); go(); } });
  document.getElementById('kkgo').onclick = go;
}
document.addEventListener('keydown', e => { if ((e.ctrlKey || e.metaKey) && e.shiftKey && (e.key === 'F' || e.key === 'f' || e.code === 'KeyF')) { e.preventDefault(); e.stopPropagation(); kkSearch(); } }, true);

/* ---------- Nowości 10.36 + Samouczek ---------- */
if (typeof TUT !== 'undefined') {
  const N36 = { g: 'Nowości', t: 'Łatka 10.36 – wydruk 1:1 w Excelu, duży tryb, kosz zakładek, szukaj wszędzie, przejście z boku', ic: '🆕', kw: 'excel wydruk pdf 1:1 duży tryb wzrok kosz przywróć usunięta zakładka szukaj wszędzie ctrl shift f telefon pasek',
    s: ['<b>Excel = PDF = wydruk z programu.</b> Pobrany Excel każdej zakładki (Sytuacja, Liczniki, PALIWO, PK+PH, Oznaczenia, Parametry, Zmiany, Przekroczenia, Taśmy) wygląda i drukuje się jak kartka z programu: ta sama ramka, pasek tytułu z czerwoną datą, czcionki i kreski. Dane do ponownego wczytania są w ukrytym arkuszu – import działa jak dotąd.',
      'Kreski grup (ELEKTRYCZNE, HYBRYDOWE, SPALINOWE, I/II/III RZUT – HALA) i ramka tabeli są teraz jednolite – grube, jak kreska nad nagłówkiem.',
      '<b>👓 Duży tryb</b> – <b>⚙ Ustawienia</b> → Duży tryb: większe przyciski i okna, dłuższe komunikaty, podpowiedź także po dotknięciu palcem.',
      '<b>🗑 Kosz zakładek</b> – usunięta zakładka czeka 30 dni (także po odświeżeniu strony). Prawy przycisk na pasku zakładek → <b>Kosz zakładek</b> → <b>↺ Przywróć</b>.',
      '<b>🔎 Szukaj we wszystkich zakładkach</b> – <b>Ctrl+Shift+F</b> (albo prawy przycisk na zakładce). Wybierz: ta zakładka / ten miesiąc / wszystkie miesiące. Kliknij wynik, żeby otworzyć zakładkę.',
      '<b>➡ Przejście z boku wszędzie</b> – ten sam płynny „wjazd z boku” co przy zakładkach jest teraz w całym programie: ekran startowy, menu tytułowe, każde menu u góry (Tabor, Rozkład, Ustawienia…) i każda zakładka. Szybkie, także na telefonie i tablecie.',
      'Telefon: górny i dolny pasek nie układają już liter jedna pod drugą.'], show: { view: 'grid', sel: '#sheettabs' } };
  const T1 = [
    { g: 'Zakładki', t: 'Kosz zakładek – przywróć usuniętą zakładkę', ic: '🗑', kw: 'kosz usunięta zakładka przywróć 30 dni odzyskaj',
      s: ['Kliknij <b>prawym przyciskiem</b> na pasku zakładek (na dole).', 'Wybierz <b>🗑 Kosz zakładek</b>.', 'Przy zakładce kliknij <b>↺ Przywróć</b>. Zakładki czekają w koszu 30 dni.'], show: { view: 'grid', sel: '#sheettabs' } },
    { g: 'Zakładki', t: 'Szukaj we wszystkich zakładkach', ic: '🔎', kw: 'szukaj znajdź wszystkie zakładki miesiąc ctrl shift f numer pociągu pojazd',
      s: ['Naciśnij <b>Ctrl+Shift+F</b> (albo prawy przycisk na zakładce → Szukaj we wszystkich zakładkach).', 'Wpisz np. numer pociągu albo pojazd i wybierz zakres: <b>ta zakładka</b>, <b>ten miesiąc</b> albo <b>wszystkie miesiące</b>.', 'Kliknij nazwę zakładki w wynikach – program ją otworzy i pokaże znalezione miejsce.'], show: { view: 'grid', sel: '#sheettabs' } },
    { g: 'Zakładki', t: 'Przejście z boku między ekranami', ic: '➡', kw: 'przejście animacja wjazd z boku płynne menu zakładki ekran startowy',
      s: ['Każde przełączenie – zakładka na dole, menu u góry, ekran startowy – wjeżdża płynnie z boku.', 'Zakładka dalej w prawo wjeżdża z prawej, wcześniejsza z lewej.', 'Jeśli w systemie włączysz „ogranicz ruch”, program przełącza od razu, bez animacji.'] },
    { g: 'Ustawienia', t: 'Duży tryb (słabszy wzrok)', ic: '👓', kw: 'duży tryb wzrok większe przyciski litery komunikaty',
      s: ['<b>⚙ Ustawienia</b> → karta <b>👓 Duży tryb</b> → zaznacz.', 'Przyciski i okna są większe, komunikaty wiszą dłużej. Arkusze i wydruki się nie zmieniają.', 'To ustawienie jest tylko na tym komputerze (nie zmienia nic innym).'], show: { view: 'ust', sel: '.dcard.bigcard' } },
    { g: 'Wydruki', t: 'Excel wygląda jak PDF i wydruk', ic: '🖨', kw: 'excel pdf wydruk 1:1 kartka a4 ukryty arkusz import',
      s: ['Pobierz Excel z dowolnej zakładki – pierwszy arkusz to kartka A4 1:1 jak w PDF.', 'Drukuj z Excela normalnie (Ctrl+P) – wyjdzie cała kartka.', 'Dane do wczytania z powrotem są w ukrytym arkuszu „_d …” – nie usuwaj go, jeśli chcesz plik wczytać do programu.', 'Od 10.45 zapis jest szybszy (o ok. 1,5–2 s) – plik dokładnie taki sam.', 'Od 10.47 jeszcze szybciej: każda Praca rysuje się tylko raz (program pamięta szerokości kolumn) – plik dokładnie taki sam.'] } ];
  const put = () => { for (const x of [N36, ...T1]) { const j = TUT.indexOf(x); if (j >= 0) TUT.splice(j, 1); } const i = TUT.findIndex(t => t.g === 'Nowości' && /^Łatka 10\.3[0-8]/.test(t.t || '')); TUT.splice(i < 0 ? TUT.length : i, 0, N36); for (const x of T1) { const k = TUT.findIndex(t => t.g === x.g); TUT.splice(k < 0 ? TUT.length : k + 1, 0, x); } };
  put(); window.tutN36put = put; { const oT = tutOpen; tutOpen = function (st) { try { if (typeof st !== 'number') put(); } catch (e) { } return oT.apply(this, arguments); }; }
  if (typeof aghTutKey === 'function') { const oK = aghTutKey; aghTutKey = function (c) { const m = /^Łatka 10\.(\d+)/.exec((c && c.t) || ''); if (c && c.g === 'Nowości' && m && +m[1] >= 35) return -1000 - (+m[1]); return oK(c); }; }
  if (window.tutN35put) { const o = window.tutN35put; window.tutN35put = function () { o(); try { put(); } catch (e) { } }; }
}

/* ---------- 10.36: jedno przejście „wjazd z boku” w całym programie (zakładki, widoki/menu, ekran startowy, menu tytułowe) – szybkie, tylko GPU ---------- */
const KK_SLD = 320;
function kkSlide(dir) { dir = dir < 0 ? -1 : 1; return [{ opacity: 0, transform: `translateX(${dir * 6}%) rotateY(${dir * 10}deg) translateZ(-80px)` }, { opacity: 1, transform: 'none' }]; }
if (typeof FX !== 'undefined') {
  /* 10.62 MECHANIZM KLIKNIĘCIA (22.12.2026, dyspozytor): arkusz zakładki (#gridwrap / #sheethost) przy zmianie zakładki NIE jeździ ani się nie obraca –
     tylko krótko się rozjaśnia, stoi w miejscu jak w Excelu. Dzięki temu pierwsze kliknięcie zawsze trafia w komórkę, którą widać pod myszą. Nie usuwać. */
  FX.enter = function (el, type, dir = 1) { if (FX.reduced || !el) return; try { el.getAnimations().forEach(a => a.cancel()); } catch (e) { } if (el.matches && el.matches('#gridwrap,#sheethost')) { el.animate([{ opacity: 0.4 }, { opacity: 1 }], { duration: 160, easing: 'ease-out' }); return; } el.animate(kkSlide(dir), { duration: KK_SLD, easing: FX.ease }); };
  FX.swap = function (fromEl, toEl, type, dir = 1) {
    if (!toEl) return Promise.resolve();
    if (fromEl && fromEl !== toEl) { try { fromEl.getAnimations().forEach(a => a.cancel()); } catch (e) { } fromEl.classList.remove('on', 'fx-leaving', 'fx-entering'); }
    toEl.classList.add('on'); toEl.classList.remove('fx-entering', 'fx-leaving');
    if (FX.reduced || !fromEl || fromEl === toEl) return Promise.resolve();
    /* najpierw jedno narysowanie widoku (prawie przezroczysty), dopiero potem ruch – ciężki pierwszy rysunek nie szarpie animacji */
    const tok = (FX._tok = (FX._tok || 0) + 1); toEl.style.willChange = 'transform,opacity'; toEl.style.opacity = '0.001';
    return new Promise(res => requestAnimationFrame(() => requestAnimationFrame(() => {
      toEl.style.opacity = ''; if (tok !== FX._tok || !toEl.classList.contains('on')) { toEl.style.willChange = ''; return res(); }
      const a = toEl.animate(kkSlide(dir), { duration: KK_SLD, easing: FX.ease }); const fin = () => { toEl.style.willChange = ''; res(); }; a.finished.then(fin, fin); })));
  };
}
/* mapa 3D przygotowuje się w tle tylko w ciszy – każde przejście (zakładka/menu) liczy się jako aktywność, więc nie trafi w animację */
try { if (typeof _lastInput !== 'undefined') { const oS = showView; showView = function () { _lastInput = Date.now(); return oS.apply(this, arguments); }; const oO = openTab; openTab = function () { _lastInput = Date.now(); return oO.apply(this, arguments); }; } } catch (e) { }
/* ===== Łatka 10.37 – Praca (D/C): wydruk z programu, PDF i Excel = te same kartki A4 (1:1) ===== */
function prCss(z) { const f = n => (n * z).toFixed(2) + 'px'; return '@page{size:A4 landscape;margin:0}html,body{margin:0;background:#fff;color:#000;font-family:Arial,Helvetica,sans-serif}'
  + `#print table{border-collapse:collapse;width:100%;font-size:${f(10.5)}}#print th,#print td{border:${Math.max(0.6, z).toFixed(2)}px solid #555;padding:${f(2)} ${f(4)}}#print th{background:#ddd}`
  + `#print h1{font-size:${f(16)};margin:0 0 ${f(4)}}#print table tr.dyspchg td{border-top:${f(2.5)} solid #000!important}#print table tr.first td{border-top-width:${f(1.5)}}`
  + '*{-webkit-print-color-adjust:exact;print-color-adjust:exact}'; }
function prPageHtml(inner, z) { return `<!DOCTYPE html><html lang="pl"><head><meta charset="utf-8"><style>${prCss(z)}</style></head><body><div id="print" style="width:1070px">${inner}</div></body></html>`; }
/* Praca → kartki A4 poziomo: cała szerokość tabeli na kartce (mniejsza czcionka zamiast ucinania), nagłówek z dniami na każdej kartce */
function pracaHtmls(k) {
  k = k || curTabKey(); if (!/^p:/.test(k)) return null; const t = document.querySelector('#gridwrap table.gmain'); if (!t) return null;
  const p = (typeof curPraca === 'function' && curPraca()) || {}; const name = pgName(k);
  const tbl = prnTable(t); const nh = t.tHead ? [...t.tHead.rows].filter(tr => tr.style.display !== 'none' && !tr.classList.contains('newrow')).length : 0;
  const h1 = `<h1>${esc((p.name || name) + ' · wydruk ' + plDate(todayIso()))}</h1>`;
  const W = 1123 - 2 * 26.5, H = 794 - 2 * 26.5; /* A4 poziomo, margines 7 mm (jak w pgImg) */
  const fr = document.createElement('iframe'); fr.setAttribute('aria-hidden', 'true'); fr.style.cssText = `position:fixed;left:-9000px;top:0;width:${W}px;height:${H}px;border:0;opacity:0;pointer-events:none`; document.body.append(fr);
  try {
    const doc = fr.contentDocument; let z = 1; const body = h1 + tbl.outerHTML;
    const render = zz => { doc.open(); doc.write(prPageHtml(body, zz)); doc.close(); const T = doc.querySelector('table'); T.style.width = 'auto'; doc.getElementById('print').style.width = '4000px'; const w = T.getBoundingClientRect().width; T.style.width = ''; doc.getElementById('print').style.width = '1070px'; return w; };
    let w = render(z); for (let it = 0; it < 6 && w > W + 0.5; it++) { z = Math.max(0.3, z * (W - 1) / w); w = render(z); }
    const T = doc.querySelector('table'), hh = doc.querySelector('h1').getBoundingClientRect().height + 4 * z;
    const rows = [...T.rows], hdr = rows.slice(0, nh), bd = rows.slice(nh); const rh = r => r.getBoundingClientRect().height;
    const hdH = hdr.reduce((a, r) => a + rh(r), 0), avail = H - 3;
    const pages = []; let cur = [], used = hh + hdH;
    for (const r of bd) { const h = rh(r), br = r.style.breakBefore === 'page' && cur.length; if (cur.length && (used + h > avail || br)) { pages.push(cur); cur = []; used = hh + hdH; } cur.push(r); used += h; }
    if (cur.length || !pages.length) pages.push(cur);
    const hdrHtml = hdr.map(r => r.outerHTML).join(''); const zs = +z.toFixed(4);
    const htmls = pages.map((pr, i) => { const tb = `<table>${hdrHtml}${pr.map(r => { r.style.breakBefore = ''; if (!r.getAttribute('style')) r.removeAttribute('style'); return r.outerHTML; }).join('')}</table>`;
      const hd = pages.length > 1 ? h1.replace('</h1>', ` <span style="font-size:.7em;color:#555">(kartka ${i + 1}/${pages.length})</span></h1>`) : h1; return prPageHtml(hd + tb, zs); });
    return { land: true, htmls, name, z: zs };
  } finally { fr.remove(); }
}
(function () {
  const oP = pgPages; pgPages = async function (k, png) { k = k || curTabKey(); if (/^p:/.test(k)) { const g = pracaHtmls(k); const name = pgName(k); const pages = []; if (g) for (let i = 0; i < g.htmls.length; i++) { const q = await pgImg(g.htmls[i], true, 2.2, png); q.html = g.htmls[i]; q.bm = g.htmls.length > 1 ? `${name} – kartka ${i + 1}` : name; pages.push(q); } return { land: true, pages, name }; } return oP.apply(this, arguments); };
  const oV = printView; printView = function () { try { if (S.view === 'grid' && /^p:/.test(curTabKey()) && !(typeof XP !== 'undefined' && XP.all)) return pgPrint(); } catch (e) { } return oV.apply(this, arguments); };
  document.addEventListener('keydown', e => { if ((e.ctrlKey || e.metaKey) && !e.altKey && !e.shiftKey && String(e.key || '').toLowerCase() === 'p' && S.view === 'grid' && /^p:/.test(curTabKey()) && !document.querySelector('.uiov')) { e.preventDefault(); e.stopImmediatePropagation(); pgPrint(); } }, true);
})();
/* ---------- Nowości 10.37 + Samouczek ---------- */
if (typeof TUT !== 'undefined') {
  const N37 = { g: 'Nowości', t: 'Łatka 10.37 – Praca (D/C) 1:1 w wydruku, PDF i Excelu, szybszy druk', ic: '🆕', kw: 'praca d c obiegi wydruk pdf excel 1:1 kartka szybki druk pk+ph paliwo sytuacja liczniki',
    s: ['<b>Praca (D/C) = te same kartki A4 wszędzie.</b> Wydruk z programu (Ctrl+P), PDF i Excel Pracy to teraz dokładnie te same kartki poziome: cała szerokość tabeli na kartce, nagłówek z dniami powtórzony na każdej kartce, numer kartki przy tytule.',
      'W Excelu (zapis całego skoroszytu) każda Praca ma kartkę 1:1, a dane do wczytania są w ukrytym arkuszu „_d …” – jak w pozostałych zakładkach.',
      '<b>⚡ Szybszy druk.</b> PK+PH drukuje się w ok. 0,6 s (było ok. 8 s), PALIWO w ok. 0,8 s (było ok. 5 s). Sytuacja i Liczniki – kartki do Excela liczą się kilka razy szybciej. Wygląd kartek bez zmian.'], show: { view: 'grid', sel: '#sheettabs' } };
  const T2 = [{ g: 'Wydruki', t: 'Wydruk Pracy (D/C) – kartki 1:1', ic: '🖨', kw: 'praca wydruk pdf excel obiegi kartka poziomo nagłówek',
    s: ['Otwórz zakładkę Pracy (D albo C).', 'Naciśnij <b>Ctrl+P</b> albo <b>Drukuj</b> – program przygotuje poziome kartki A4 z całą tabelą.', 'PDF i Excel mają te same kartki. Dane do wczytania z Excela są w ukrytym arkuszu „_d …”.'], show: { view: 'grid', sel: '#sheettabs' } }];
  const put = () => { for (const x of [N37, ...T2]) { const j = TUT.indexOf(x); if (j >= 0) TUT.splice(j, 1); } const i = TUT.findIndex(t => t.g === 'Nowości' && /^Łatka 10\.3[0-7]/.test(t.t || '')); TUT.splice(i < 0 ? TUT.length : i, 0, N37); for (const x of T2) { const k = TUT.findIndex(t => t.g === x.g); TUT.splice(k < 0 ? TUT.length : k + 1, 0, x); } };
  put(); { const oT = tutOpen; tutOpen = function (st) { try { if (typeof st !== 'number') put(); } catch (e) { } return oT.apply(this, arguments); }; }
  if (window.tutN36put) { const o = window.tutN36put; window.tutN36put = function () { o(); try { put(); } catch (e) { } }; }
}
/* Łatka 10.38: informacja o Pracy (obiegi, kursy, źródło) – w dymku nad tytułem arkusza zamiast w czerwonym pasku */
(function () {
  const put = () => { const pi = document.getElementById('pracaInfo'); const t = pi ? pi.textContent : ''; document.querySelectorAll('#gridwrap th.title.fz').forEach(th => { if (th.title !== t) th.title = t; }); };
  const go = () => { const pi = document.getElementById('pracaInfo'); if (!pi) return setTimeout(go, 500); new MutationObserver(put).observe(pi, { childList: true, characterData: true, subtree: true }); const gw = document.getElementById('gridwrap'); if (gw) new MutationObserver(() => requestAnimationFrame(put)).observe(gw, { childList: true }); put(); };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', go); else go();
})();

/* ---------- Nowości 10.38 + Samouczek ---------- */
if (typeof TUT !== 'undefined') {
  const N38 = { g: 'Nowości', t: 'Łatka 10.38 – nocki, PALIWO, Położenie, wiersze Pracy, import tylko Gdynia + tur, zaznaczanie, kolory', ic: '🆕', kw: 'służba łączona 62 54 szlak praca wiersz wysokość import obiegi gdynia tur chojnice hel zaznaczenie excel hala pasek kolor grupa sa136 paliwo przyjazd czarny tekst suma służba litry położenie gdynia cis',
    s: ['<b>Wiersze Pracy niskie.</b> Wiersz ma zwykłą wysokość. Gdy tekst w dniu się nie mieści – najpierw lekko mniejsza czcionka w jednej linii, dopiero potem zawija się i wiersz rośnie. Po skróceniu / usunięciu wpisu wiersz wraca do zwykłej wysokości.',
      '<b>Import tylko Gdynia + tur Chojnice – Hel.</b> Z pliku obiegów wczytują się tylko obiegi gdyńskie i tur (803-4). Obiegi Chojnic, Poznania, Krzyża, Piły – nigdy (też przy dodawaniu pliku). Takie obiegi wczytane wcześniej program sam usunął.',
      '<b>Zaznaczanie jak w Excelu wszędzie</b> – też w wierszach I/II/III RZUT – HALA w Sytuacji (niebieskie podświetlenie).',
      '<b>Węższy czerwony pasek.</b> Napis „… obiegów · … kursów · źródło …” zniknął z paska – jest w dymku po najechaniu na tytuł Pracy.',
      '<b>Kolor grupy w Sytuacji</b> liczony tylko z kolumn Lp, Seria, Numer, po jednym głosie na pojazd – np. SA136-013 nie bierze koloru SA133-029/030.',
      '<b>PALIWO z godziny przyjazdu.</b> Przycisk PALIWO (i Alt+P) działa też, gdy kursor stoi na godzinie PRZYJ. – znacznik trafia do UWAG PRZEJŚCIA tego wiersza. W obu Pracach.',
      '<b>Tekst w dniach Pracy zawsze czarny</b> (np. „85+87-ROZŁĄCZ.”). Inny kolor – tylko gdy sam go ustawisz.',
      '<b>PALIWO: Σ SŁUŻBA.</b> Suma litrów zatankowanych na służbie dyspozytora – przy ostatnim tankowaniu przed kreską, wszystkie pojazdy, liczy się sama.',
      '<b>Nocki (góra / dół służby, np. 213, 221).</b> Wpis u góry (koniec nocki) – pytanie „Czy robi DRUGĄ NOCKĘ z rzędu?”: TAK – ten sam maszynista na dole, NIE – dół bez maszynisty („—”); gdy na dole jest ktoś inny – trzeci przycisk „zostaw”. Wpis na dole (początek nocki) – tylko dół, bez pytań, góra nietknięta. Działa w każdej Pracy i każdym miesiącu, też w nowych służbach.',
      '<b>Służby łączone (np. „62 / 54”) – zmiana maszynistów na szlaku.</b> Wiersz łączony należy do tej części służby (góra / dół), do której jest bliżej godzinowo. Wpis wieczorem (np. „… / …” w 62 / 54 albo 54 po północy) wypełnia tylko wieczór – rano tej służby (inny maszynista) zostaje nietknięte. Wpis rano (np. 62 kończy nockę) – pytanie o drugą nockę; NIE – tylko wieczór dostaje „—”, także w wierszu łączonym. Drugi maszynista w wierszu łączonym zawsze zostaje. Dotyczy nocek i dniówek, EZT, spalinowych i hybryd, w każdej Pracy i w sezonie.',
      '<b>Kolory nazwisk.</b> Każde nazwisko w kolorze swojej służby – także w wierszu łączonym (np. 62 / 54: każde w swoim kolorze), nawet gdy komórka ma ustawiony kolor czcionki.',
      '<b>Bez fałszywych pytań.</b> Pytania „czy ma zacząć pracę wcześniej” i „trzecia nocka z rzędu” – wyłączone (wyskakiwały przy dniówkach i kasowały wpis).',
      '<b>PALIWO: służba po nazwisku.</b> Po wpisaniu maszynisty służba wpisuje się sama z Pracy – dniówka albo nocka (także gdy nocka jest wpisana tylko u góry na jutro). Wpisane nazwisko ma pierwszeństwo przed planem pojazdu.',
      '<b>Położenie: GDYNIA CIS.</b> Pojazd (EZT i spalinowy) bez żadnego pociągu w Pracy i bez wpisanego położenia ma zawsze „GDYNIA CIS.”. Położenie już wpisane (np. SŁUPSK, naprawa) – także przepisane z poprzedniego dnia – ZAWSZE zostaje; program go nie nadpisuje i nie zmienia Twoich danych. Poprawione: w 10.37 Aldony z „SŁUPSK” pokazywały „GDYNIA CIS.” (wpis był cały czas zapisany – teraz znów widać SŁUPSK).'], show: { view: 'grid', sel: '#sheettabs' } };
  const T3 = [
    { g: 'Praca', t: 'Wysokość wiersza w Pracy', ic: '↕', kw: 'wiersz wysokość zawijanie czcionka mniejsza dzień maszynista', s: ['Wpisz w dniu dłuższy tekst – program najpierw lekko zmniejszy czcionkę, żeby zmieścić go w jednej linii.', 'Gdy dalej się nie mieści – tekst się zawija i wiersz rośnie.', 'Skróć albo usuń wpis – wiersz sam wraca do zwykłej wysokości.'], show: { view: 'grid', sel: '#sheettabs' } },
    { g: 'Praca', t: 'Import obiegów – tylko Gdynia + tur', ic: '📥', kw: 'import obiegi gdynia tur chojnice hel poznań pominięte', s: ['Wczytaj plik obiegów jak zwykle (także „dodatek”).', 'Program bierze tylko obiegi gdyńskie i tur Chojnice – Gdynia / Hel (803-4).', 'Pominięte obiegi (Chojnice, Poznań i inne) są wypisane w komunikacie po wczytaniu.'], show: { view: 'grid', sel: '#sheettabs' } },
    { g: 'Praca', t: 'PALIWO na godzinie przyjazdu', ic: '⛽', kw: 'paliwo przyjazd przyj uwagi przejścia alt+p tankowanie', s: ['Kliknij godzinę PRZYJ. kursu (albo UWAGI PRZEJŚCIA).', 'Naciśnij PALIWO albo Alt+P – w UWAGACH PRZEJŚCIA pojawi się znacznik paliwa.', 'Drugi raz – znacznik znika. Działa w obu Pracach.'], show: { view: 'grid', sel: '#sheettabs' } },
    { g: 'Praca', t: 'Nocka u góry i na dole (druga nocka)', ic: '🌙', kw: 'nocka druga nocka góra dół 213 221 pytanie maszynista', s: ['Wpisz maszynistę u góry nocki (kursy rano, koniec nocki).', 'Program zapyta: „Czy robi DRUGĄ NOCKĘ z rzędu?”. TAK – wpisze go też na dole. NIE – dół bez maszynisty („—”). Gdy na dole jest już ktoś inny – możesz go zostawić.', 'Wpis na dole (wieczorem, początek nocki) wypełnia tylko dół – bez pytań.'], show: { view: 'grid', sel: '#sheettabs' } },
    { g: 'Praca', t: 'Służby łączone (62 / 54) – zmiana na szlaku', ic: '🔀', kw: 'służba łączona łamana 62 54 zmiana na szlaku kuźnica wiersz łączony nocka dniówka maszynista', s: ['Wiersz łączony (np. „62 / 54”) – wpisz dwa nazwiska oddzielone ukośnikiem: pierwsze dla pierwszej służby, drugie dla drugiej.', 'Każde nazwisko trafi tylko do swojej służby – drugiego maszynisty program nie rusza.', 'Przy nocce: wpis wieczorem wypełnia tylko wieczór (rano zostaje), wpis rano – pytanie o drugą nockę.', 'Przy dniówce: cała służba dostaje to samo nazwisko.'], show: { view: 'grid', sel: '#sheettabs' } },
    { g: 'PALIWO', t: 'Służba po wpisaniu maszynisty', ic: '⛽', kw: 'paliwo służba maszynista nocka dniówka automatycznie', s: ['W PALIWIE wpisz pojazd i maszynistę.', 'Służba (dniówka albo nocka) wpisze się sama z Pracy.'], show: { view: 'grid', sel: '#sheettabs' } },
    { g: 'PALIWO', t: 'Σ SŁUŻBA – litry na służbie', ic: 'Σ', kw: 'paliwo suma litry służba dyspozytor kreska', s: ['Wpisuj tankowania jak zwykle, z nazwiskiem dyspozytora.', 'W kolumnie Σ SŁUŻBA przy ostatnim tankowaniu przed kreską pojawi się suma litrów całej służby (wszystkie pojazdy).', 'Suma liczy się sama po każdej zmianie.'], show: { view: 'grid', sel: '#sheettabs' } },
    { g: 'Sytuacja', t: 'Położenie GDYNIA CIS. dla pojazdu bez pociągu', ic: '📍', kw: 'położenie gdynia cis cisowa pojazd bez pociągu ezt spalinowy', s: ['Pojazd, który nie jest zaplanowany w Pracy na żaden pociąg (ten dzień i nazajutrz), ma w Położeniu „GDYNIA CIS.”.', 'Dotyczy EZT i spalinowych. Pojazdy Chojnic – bez zmian.', 'Położenie już wpisane (np. SŁUPSK, naprawa), też przepisane z poprzedniego dnia, zawsze zostaje – program go nie nadpisuje.', 'Od 10.50: gdy zmienisz plan w Pracy (np. pojazd jedzie na Hel i wraca 90402), PRACA = „90402 - PH” (PH, PK, P1–P5, PUC, MYCIE nigdy nie znika), położenie z Pracy (HEL), Uwagi bez zmian.'], show: { view: 'grid', sel: '#sheettabs' } }];
  const put = () => { for (const x of [N38, ...T3]) { const j = TUT.indexOf(x); if (j >= 0) TUT.splice(j, 1); } const i = TUT.findIndex(t => t.g === 'Nowości' && /^Łatka 10\.3[0-8]/.test(t.t || '')); TUT.splice(i < 0 ? TUT.length : i, 0, N38); for (const x of T3) { const k = TUT.findIndex(t => t.g === x.g); TUT.splice(k < 0 ? TUT.length : k + 1, 0, x); } };
  put(); { const oT = tutOpen; tutOpen = function (st) { try { if (typeof st !== 'number') put(); } catch (e) { } return oT.apply(this, arguments); }; }
  if (window.tutN36put) { const o = window.tutN36put; window.tutN36put = function () { o(); try { put(); } catch (e) { } }; }
}
