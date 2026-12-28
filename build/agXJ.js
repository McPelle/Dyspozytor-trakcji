/* ====================================================================================================
   agXJ.js – łatka 10.78 (dyspozytor 27.12.2026, lista „Excel ↔ nasz program”)
   MECHANIZM – nie usuwać:
   1) Podwójne podkreślenie (f.u = 2), Indeks górny (f.sup) i dolny (f.sub) – przyciski obok „U” (pasek i wstążka),
      tylko wygląd komórki; zwykłe podkreślenie (f.u = 1) działa jak dotąd.
   2) Format księgowy (nf 'acc'): „1 234,00 zł”, zero jako „– zł”, ujemne w nawiasach – tylko wygląd, liczba w komórce bez zmian.
   3) Przejdź do – specjalnie… (Narzędzia główne → Znajdź i zaznacz, Ctrl+G → Specjalnie): puste, z danymi, z formułą,
      sformatowane, ostatnia komórka – zaznacza znalezione komórki (jak Excel), danych nie zmienia.
   Zasada dyspozytora: „wszystko inne dookoła, co już jest stworzone, musi działać. Tak jak jest.”
   ==================================================================================================== */
/* ---------- 1) wygląd ---------- */
fmtCss = (o => function (f) { let s = o.apply(this, arguments); try { if (f) { if (+f.u === 2) s += 'text-decoration-style:double!important;'; if (f.sup) s += 'vertical-align:top!important;font-size:0.72em!important;'; else if (f.sub) s += 'vertical-align:bottom!important;font-size:0.72em!important;'; } } catch (e) { } return s; })(fmtCss);
function axjU2() { const on = +fmtCurrent().u !== 2; fmtApply('podwójne podkreślenie' + (on ? ' ✓' : ' ✗'), f => { f.u = on ? 2 : null; return f; }); }
function axjScript(k) { const on = !fmtCurrent()[k]; const other = k === 'sup' ? 'sub' : 'sup'; fmtApply((k === 'sup' ? 'indeks górny' : 'indeks dolny') + (on ? ' ✓' : ' ✗'), f => { if (on) { f[k] = 1; delete f[other]; } else delete f[k]; return f; }); }
function axjBtns() {
  try {
    document.querySelectorAll('#fmtBar button').forEach(u => {
      if (!/^Podkreślenie/.test(u.title || '') || u.dataset.axj) return; u.dataset.axj = 1;
      const mk = (html, title, f) => { const b = h('button', { class: u.className + ' axjb', title, html, onmousedown: e => e.preventDefault(), onclick: () => { try { closeContext(); } catch (e) { } f(); } }); return b; };
      const L = [mk('<u style="text-decoration-style:double">U</u>', 'Podwójne podkreślenie', axjU2), mk('x<sup>2</sup>', 'Indeks górny (np. m²)', () => axjScript('sup')), mk('x<sub>2</sub>', 'Indeks dolny', () => axjScript('sub'))];
      let at = u; for (const b of L) { at.after(b); at = b; }
    });
  } catch (e) { }
}
(function () { const o = fmtInit; fmtInit = function () { const r = o.apply(this, arguments); axjBtns(); return r; }; })();
/* ---------- 2) format księgowy ---------- */
xmFmtNum = (o => function (t, nf, dp) { if (nf !== 'acc') return o.apply(this, arguments); const s = String(t).trim(); if (!/^[-+]?(0|[1-9]\d*)([.,]\d+)?$/.test(s)) return null; const v = parseFloat(s.replace(',', '.')); if (!isFinite(v)) return null;
  const d = Math.max(0, Math.min(10, (dp === 'x' ? 2 : +dp) | 0)); if (v === 0) return '– zł'; const a = new Intl.NumberFormat('pl-PL', { minimumFractionDigits: d, maximumFractionDigits: d, useGrouping: 'always' }).format(Math.abs(v)) + ' zł'; return v < 0 ? '(' + a + ')' : a; })(xmFmtNum);
xmNum = (o => function (nf) { if (nf !== 'acc') return o.apply(this, arguments); fmtApply('Format liczby: księgowy', f => { f.nf = 'acc'; if (f.dp == null) f.dp = 2; return f; }); })(xmNum);
/* ---------- 3) Przejdź do – specjalnie ---------- */
async function axjGotoSpecial() {
  if (!XA.ok()) { toast('Otwórz zakładkę z tabelą', 'warn'); return; }
  const L = [['puste', 'Puste komórki'], ['dane', 'Komórki z danymi (stałe)'], ['form', 'Komórki z formułą'], ['fmt', 'Komórki sformatowane'], ['last', 'Ostatnia komórka z danymi']];
  const v = await uiPrompt('Przejdź do – specjalnie: wpisz numer\n' + L.map((x, i) => `${i + 1} – ${x[1]}`).join('\n') + '\n(szuka w zaznaczeniu, a gdy zaznaczona jest jedna komórka – w całej zakładce)', '1');
  const i = (parseInt(v) || 0) - 1; if (i < 0 || i >= L.length) return; axjGotoRun(L[i][0]);
}
function axjGotoRun(kind) {
  const R0 = XA.rect(); const one = R0.r0 === R0.r1 && R0.c0 === R0.c1; const R = one ? { r0: 0, c0: 0, r1: XA.nR() - 1, c1: XA.nC() - 1 } : R0;
  const hit = []; let last = null;
  for (let r = R.r0; r <= R.r1; r++) for (let c = R.c0; c <= R.c1; c++) { const t = String(XA.txt(r, c) || '').trim(); const k = XA.fkey(r, c);
    const ok = kind === 'puste' ? !t : kind === 'dane' ? !!t && !(k && S.xfx && S.xfx[k]) : kind === 'form' ? !!(k && S.xfx && S.xfx[k]) : kind === 'fmt' ? !!(k && S.fmt && S.fmt[k]) : false;
    if (t) last = [r, c]; if (ok) hit.push([r, c]); }
  if (kind === 'last') { if (!last) { toast('Brak danych w tej zakładce', 'warn'); return; } XA.select(last[0], last[1]); toast('Ostatnia komórka z danymi', 'ok'); return; }
  if (!hit.length) { toast('Nie znaleziono takich komórek', 'warn'); return; }
  const MAX = 3000; const H = hit.slice(0, MAX); try { if (typeof agfClearXs === 'function') agfClearXs(false); } catch (e) { }
  const [r1, c1] = H[H.length - 1]; const xs = typeof agfXs === 'function' ? agfXs() : null;
  if (xs) for (const [r, c] of H.slice(0, -1)) xs.push({ r0: r, r1: r, c0: c, c1: c });
  XA.select(r1, c1); try { if (typeof agfRepaint === 'function') agfRepaint(); } catch (e) { }
  toast(`Zaznaczono komórek: ${H.length}${hit.length > MAX ? ` (z ${hit.length} – pierwsze ${MAX})` : ''}`, 'ok');
}
/* ---------- wstążka: Liczba ▾ → Księgowe, Znajdź i zaznacz ▾ → Przejdź do – specjalnie ---------- */
(function () { const o = showContext; showContext = function (x, y, items) { try { if (Array.isArray(items)) {
  const iw = items.findIndex(t => t && t.t === 'Walutowe (zł)'); if (iw >= 0 && !items.some(t => t && t.t === 'Księgowe (zł)')) items.splice(iw + 1, 0, { t: 'Księgowe (zł)', f: () => xmNum('acc') });
  const ig = items.findIndex(t => t && t.t === 'Przejdź do…'); if (ig >= 0 && !items.some(t => t && /^Przejdź do – specjalnie/.test(t.t || ''))) items.splice(ig + 1, 0, { t: 'Przejdź do – specjalnie…', k: '', f: () => axjGotoSpecial() });
} } catch (e) { } return o.apply(this, arguments); }; })();
/* ---------- 4) Lista rozwijana w komórce (Poprawność danych → Lista): strzałka ▾ przy aktywnej komórce, klik = wybór z listy ----------
   Tylko gdy kolumna ma listę w Dane → Poprawność danych. Strzałka nie jest częścią komórki (nie drukuje się, nie zmienia układu). */
function axjValidList() { try { if (!XA.ok() || !S.settings.valid) return null; const sh = XA.sh(); const { c } = XA.cur(); const col = XA.col(c); if (!col) return null; const kind = sh ? ssKind(sh) : 'PRACA'; const L = S.settings.valid[kind + '|' + (col.date ? 'dzień' : col.k)]; return L && L.length ? L : null; } catch (e) { return null; } }
function axjArrowTd() { try { const sh = XA.sh(); const { r, c } = XA.cur(); const T = sh ? sh.tds : G.tds; return T && T[r] && T[r][c]; } catch (e) { return null; } }
function axjArrowShow() {
  let a = document.getElementById('axjdd'); const L = S && S.view === 'grid' ? axjValidList() : null; const td = L && axjArrowTd();
  if (!L || !td || !td.isConnected || document.querySelector('#gridwrap .editor, #sheethost .editor')) { if (a) a.style.display = 'none'; return; }
  if (!a) { a = h('button', { id: 'axjdd', class: 'axjdd', title: 'Wybierz z listy (Poprawność danych) – Alt+↓', onmousedown: e => { e.preventDefault(); e.stopPropagation(); }, onclick: e => { e.stopPropagation(); const b = a.getBoundingClientRect(); axjPick(b.left, b.bottom + 1); } }, '▾'); document.body.appendChild(a); }
  const b = td.getBoundingClientRect(); const wr = (XA.sh() ? XA.sh().wrap : document.getElementById('gridwrap')); const w = wr && wr.getBoundingClientRect();
  if (!w || b.right < w.left || b.left > w.right || b.bottom < w.top || b.top > w.bottom) { a.style.display = 'none'; return; }
  Object.assign(a.style, { display: 'block', left: Math.round(b.right + 1) + 'px', top: Math.round(b.bottom - 17) + 'px' });
}
let AXJ_T = 0; function axjArrowLater() { axjArrowShow(); if (!AXJ_T && S.settings && S.settings.valid) AXJ_T = requestAnimationFrame(() => { AXJ_T = 0; axjArrowShow(); }); }
function axjPick(x, y) { const L = axjValidList(); if (!L) return xaPickList(x, y); showContext(x, y, [{ hd: 'Wybierz z listy (Poprawność danych)' }, ...L.map(v => ({ t: v, f: () => { if (!xaRo()) XA.write([[v]]); } }))]); }
xaPickList = (o => function (x, y) { if (axjValidList()) return axjPick(x, y); return o.apply(this, arguments); })(xaPickList);
(function () { const o = paintSel; paintSel = function () { const r = o.apply(this, arguments); try { axjArrowLater(); } catch (e) { } return r; }; })();
(function () { const P = SimpleSheet.prototype, o = P.paint; if (o) P.paint = function () { const r = o.apply(this, arguments); try { axjArrowLater(); } catch (e) { } return r; }; })();
addEventListener('scroll', () => { if (document.getElementById('axjdd')) axjArrowShow(); }, true);
addEventListener('resize', () => { if (document.getElementById('axjdd')) axjArrowShow(); });
document.addEventListener('keyup', () => { if (S && S.settings && S.settings.valid) axjArrowShow(); }, true);
(function () { if (document.getElementById('axjcss')) return; const st = document.createElement('style'); st.id = 'axjcss';
  st.textContent = '.axjdd{position:fixed;z-index:50;width:17px;height:17px;padding:0;border:1px solid #8a8a8a;background:#f3f3f3;font:11px/15px Arial,sans-serif;color:#333;cursor:pointer;display:none}.axjdd:hover{background:#dde8f5}@media print{.axjdd{display:none!important}}';
  document.head.appendChild(st); })();
/* ---------- 5) Autouzupełnianie wartości komórek (jak Excel: Plik → Opcje → „Włącz autouzupełnianie”) – arkusze ----------
   Pisząc w komórce arkusza, program dopisuje resztę wpisu, który JUŻ JEST w tej kolumnie (tylko gdy pasuje dokładnie jeden),
   dopisana część jest zaznaczona – pisz dalej, żeby ją zastąpić, Delete/Backspace ją usuwa, Enter przyjmuje.
   Kolumny z własną listą podpowiedzi (np. pojazdy) – bez zmian. Domyślnie WYŁĄCZONE (Dane → Autouzupełnianie), żeby wpisywanie
   działało tak jak dotąd. */
function axjAcToggle() { S.settings.acInline = !S.settings.acInline; save(); toast(S.settings.acInline ? 'Autouzupełnianie włączone – pisząc w arkuszu, program dopisze wpis z tej kolumny (Enter przyjmuje)' : 'Autouzupełnianie wyłączone', 'ok'); const b = document.querySelector('.axjacb'); if (b) b.classList.toggle('on', !!S.settings.acInline); }
document.addEventListener('input', e => {
  try {
    if (!S.settings.acInline || !e.target.matches || !e.target.matches('#sheethost input.editor') || e.inputType !== 'insertText') return;
    const sh = SimpleSheet.active; const ed = sh && sh.ed; if (!ed || ed.inp !== e.target || !ed.col || ed.col.ac || ed.col.list) return;
    const inp = e.target, typed = inp.value; if (!typed || inp.selectionStart !== typed.length) return; const lo = typed.toLocaleLowerCase('pl');
    const c = sh.cols.indexOf(ed.col); if (c < 0) return; const seen = new Set();
    for (let r = 0; r < sh.rows.length; r++) { if (sh.rows[r] === ed.row) continue; let t = ''; try { t = String(ssCellTxt(sh, sh.rows[r], ed.col) || ''); } catch (x) { } if (t.length > typed.length && t.toLocaleLowerCase('pl').startsWith(lo)) { seen.add(t); if (seen.size > 1) break; } }
    if (seen.size !== 1) return; const full = [...seen][0]; inp.value = typed + full.slice(typed.length); inp.setSelectionRange(typed.length, inp.value.length);
  } catch (x) { }
}, true);
(function () { const o = fmtInit; fmtInit = function () { const r = o.apply(this, arguments); try { const g = [...document.querySelectorAll('#fmtBar .xrpane[data-p="dat"] .xrgrp')].find(x => x.title === 'Narzędzia danych'); if (g && !g.querySelector('.axjacb')) g.appendChild(h('button', { class: 'btn sm fb axjacb' + (S.settings.acInline ? ' on' : ''), title: 'Autouzupełnianie wartości komórek w arkuszach (jak Excel) – włącz / wyłącz', html: 'Autouzupełnianie', onmousedown: e => e.preventDefault(), onclick: () => { closeContext(); axjAcToggle(); } })); } catch (e) { } return r; }; })();
/* ---------- 6) Formatuj jako tabelę (Narzędzia główne → Style, Wstawianie → Tabela ▾) ----------
   Zaznaczony obszar: 1. wiersz = nagłówek (ciemne tło, biała pogrubiona czcionka), dalej pasy co drugi wiersz, cienkie obramowanie,
   w Pracy jak dotąd włącza autofiltr. Jedna zmiana = jedno Ctrl+Z. Dane (wpisy) bez zmian – tylko wygląd. */
const AXJ_TS = { 'Niebieski': ['#4472c4', '#d9e1f2'], 'Zielony': ['#70ad47', '#e2efda'], 'Pomarańczowy': ['#ed7d31', '#fce4d6'], 'Szary': ['#7f7f7f', '#ededed'], 'Złoty': ['#ffc000', '#fff2cc'] };
function axjTable(name) {
  const [hd, band] = AXJ_TS[name] || AXJ_TS.Niebieski; const t = fmtTarget(); if (!t || !t.keys.length) { toast('Zaznacz obszar (z nagłówkiem w 1. wierszu)'); return; }
  const r0 = Math.min(...t.pos.map(p => p[0]));
  fmtApply('Formatuj jako tabelę – ' + name, (f, pos) => { const r = pos ? pos[0] : r0; if (r === r0) { f.bg = hd; f.fc = hd === '#ffc000' ? '#000000' : '#ffffff'; f.b = 1; } else if ((r - r0) % 2 === 1) { f.bg = band; } else delete f.bg; f.bd = { t: 1, b: 1, l: 1, r: 1 }; f.bdc = hd; return f; });
  try { if (XA.grid() && !XF.on) xfToggle(true); } catch (e) { }
}
function axjTableItems() { return [{ hd: 'Formatuj jako tabelę – styl' }, ...Object.entries(AXJ_TS).map(([n, [a, b]]) => ({ t: n, html: `<span style="display:inline-block;width:28px;height:12px;background:linear-gradient(${a} 0 34%,${b} 34% 67%,#fff 67%);border:1px solid ${a};vertical-align:middle;margin-right:6px"></span>${n}`, f: () => axjTable(n) }))]; }
(function () { const o = fmtInit; fmtInit = function () { const r = o.apply(this, arguments); try { const st = [...document.querySelectorAll('#fmtBar .xrpane[data-p="home"] button')].find(b => /^Style ▾$/.test(b.textContent.trim()));
  if (st && !document.querySelector('.axjtb')) { const b = h('button', { class: 'btn sm fb axjtb', title: 'Formatuj jako tabelę – nagłówek, pasy, obramowanie (jak Excel)', onmousedown: e => e.preventDefault(), onclick: e => { const q = e.currentTarget.getBoundingClientRect(); showContext(q.left, q.bottom + 2, axjTableItems()); } }, 'Formatuj jako tabelę ▾'); st.before(b); } } catch (e) { } return r; }; })();
/* ---------- 7) Rysuj obramowanie / Rysuj siatkę obramowania / Wymaż obramowanie (Narzędzia główne → Obramowanie ▾, jak Excel) ----------
   Tryb rysowania: każde zaznaczenie myszą (klik albo przeciągnięcie) dostaje obramowanie: zewnętrzne / siatka / wymazanie.
   Esc albo ponowny wybór kończy tryb. Każde pociągnięcie = jedno Ctrl+Z. Tylko wygląd – wpisy bez zmian. */
const AXJ = { draw: null };
function axjDraw(kind) { AXJ.draw = AXJ.draw === kind ? null : kind; document.body.classList.toggle('axjdraw', !!AXJ.draw); document.body.classList.toggle('axjerase', AXJ.draw === 'none');
  toast(AXJ.draw ? ({ out: 'Rysuj obramowanie', all: 'Rysuj siatkę obramowania', none: 'Wymaż obramowanie' })[AXJ.draw] + ' – zaznaczaj komórki myszą, Esc kończy' : 'Rysowanie obramowania wyłączone', 'ok'); }
document.addEventListener('mouseup', e => { if (!AXJ.draw || e.button !== 0) return; const t = e.target; if (!t.closest || !t.closest('#gridwrap td, #sheethost td')) return; if (t.closest('thead')) return;
  setTimeout(() => { try { if (AXJ.draw && !xaRo()) fmtBorder(AXJ.draw, AXJ.draw !== 'none' && FMT.bdc && FMT.bdc !== '#000000' ? FMT.bdc : null); } catch (x) { } }, 0); }, true);
document.addEventListener('keydown', e => { if (AXJ.draw && e.key === 'Escape') axjDraw(AXJ.draw); }, true);
fmtBorderMenu = (o => function (anchor) { const r = o.apply(this, arguments); try { const pal = document.querySelector('.fmtpal.xlbdm'); const fpa = pal && pal.querySelector('.fpa');
  if (pal && !pal.querySelector('.axjdrb')) { const add = (k, ic, t) => h('button', { class: 'xlmi axjdrb' + (AXJ.draw === k ? ' on' : ''), onclick: () => { pal.remove(); axjDraw(k); } }, h('span', { class: 'xlic' }, ic), t);
    const nodes = [h('div', { class: 'fph' }, 'Rysuj obramowania'), add('out', '✎', 'Rysuj obramowanie'), add('all', '▦', 'Rysuj siatkę obramowania'), add('none', '⌫', 'Wymaż obramowanie')]; nodes.forEach(n => fpa ? pal.insertBefore(n, fpa) : pal.append(n)); } } catch (e) { } return r; })(fmtBorderMenu);
/* ---------- 8) Formatowanie warunkowe: Paski danych, Skale kolorów, Zestawy ikon (jak Excel) ----------
   Reguła działa na zaznaczonych komórkach (zapamiętane po kluczu komórki, jak format). Liczby z komórek: najmniejsza → najmniejszy pasek /
   kolor z początku skali / ▼; największa → pełny pasek / kolor z końca / ▲. Komórki bez liczby – bez zmian.
   Tylko wygląd na ekranie (druk / PDF / Excel bez zmian – 1:1 jak dotąd); wpisy bez zmian. Usuwanie: Wyczyść reguły (z zaznaczenia / z zakładki). */
const AXJ_CFX = { bar: { g: '#63be7b', b: '#5a8ac6', r: '#f8696b' }, scale: { gyr: ['#f8696b', '#ffeb84', '#63be7b'], ryg: ['#63be7b', '#ffeb84', '#f8696b'], wg: ['#ffffff', '#ffffff', '#63be7b'] } };
const axjCfxList = () => (S.settings.cfx = S.settings.cfx || []);
function axjCfxAdd(type, v) { const t = fmtTarget(); if (!t || !t.keys.length) { toast('Zaznacz komórki z liczbami'); return; } const keys = t.keys.filter(Boolean).slice(0, 5000);
  const L = axjCfxList(); const tab = curTabKey(); L.push({ tab, type, v, keys }); save(); axjCfxApply(); toast('Formatowanie warunkowe: ' + ({ bar: 'paski danych', scale: 'skala kolorów', icon: 'zestaw ikon' })[type] + ' – ' + keys.length + ' komórek', 'ok'); }
function axjCfxClear(all) { const L = S.settings.cfx; if (!L || !L.length) { toast('Brak reguł do wyczyszczenia'); return; } const tab = curTabKey(); const t = all ? null : fmtTarget(); const ks = t ? new Set(t.keys) : null; let n = 0;
  for (const r of L) if (r.tab === tab) { const b = r.keys.length; r.keys = ks ? r.keys.filter(k => !ks.has(k)) : []; n += b - r.keys.length; }
  S.settings.cfx = L.filter(r => r.keys.length); if (!S.settings.cfx.length) delete S.settings.cfx; save(); axjCfxApply(true); toast(n ? 'Wyczyszczono reguły (' + n + ' komórek)' : 'Brak reguł w zaznaczeniu', 'ok'); }
const axjNum = s => { const m = String(s == null ? '' : s).replace(/\s|zł/g, '').replace(',', '.').match(/^\(?-?\d+(\.\d+)?\)?$/); if (!m) return null; let x = parseFloat(m[0].replace(/[()]/g, '')); if (/^\(/.test(m[0])) x = -Math.abs(x); return isFinite(x) ? x : null; };
const axjMix = (a, b, t) => { const p = x => [1, 3, 5].map(i => parseInt(x.slice(i, i + 2), 16)); const A = p(a), B = p(b); return '#' + A.map((v, i) => Math.round(v + (B[i] - v) * t).toString(16).padStart(2, '0')).join(''); };
function axjCfxApply(clean) {
  try {
    if (!S || S.view !== 'grid') return; const L = (S.settings.cfx || []).filter(r => r.tab === curTabKey());
    const host = XA.sh() ? XA.sh().wrap : document.getElementById('gridwrap'); if (!host) return;
    host.querySelectorAll('.axjcf').forEach(td => { td.classList.remove('axjcf'); td.style.removeProperty('background-image'); td.style.removeProperty('background-color'); delete td.dataset.axjic; td.style.removeProperty('--axjic'); });
    if (!L.length) return; const nR = XA.nR(), nC = XA.nC(); const T = XA.sh() ? XA.sh().tds : G.tds; if (!T) return;
    const idx = new Map(); L.forEach((r, i) => r.keys.forEach(k => idx.set(k, i))); const per = L.map(() => []);
    for (let r = 0; r < nR && r < T.length; r++) for (let c = 0; c < nC; c++) { const td = T[r] && T[r][c]; if (!td) continue; let k; try { k = XA.fkey(r, c); } catch (e) { k = null; } if (k == null || !idx.has(k)) continue; const x = axjNum(XA.txt(r, c)); if (x != null) per[idx.get(k)].push([td, x]); }
    L.forEach((rule, i) => { const P = per[i]; if (!P.length) return; const xs = P.map(p => p[1]); const lo = Math.min(...xs), hi = Math.max(...xs); const span = hi - lo || 1;
      for (const [td, x] of P) { const q = hi === lo ? 1 : (x - lo) / span; td.classList.add('axjcf');
        if (rule.type === 'bar') { const col = AXJ_CFX.bar[rule.v] || AXJ_CFX.bar.g; td.style.setProperty('background-image', `linear-gradient(90deg, ${col}cc 0, ${col}55 ${Math.max(4, Math.round(q * 100))}%, transparent ${Math.max(4, Math.round(q * 100))}%)`, 'important'); }
        else if (rule.type === 'scale') { const s = AXJ_CFX.scale[rule.v] || AXJ_CFX.scale.gyr; td.style.setProperty('background-color', q < .5 ? axjMix(s[0], s[1], q * 2) : axjMix(s[1], s[2], (q - .5) * 2), 'important'); }
        else if (rule.type === 'icon') { const ic = rule.v === 'dot' ? (q >= 2 / 3 ? ['●', '#3a9a3a'] : q >= 1 / 3 ? ['●', '#d4a500'] : ['●', '#d33']) : (q >= 2 / 3 ? ['▲', '#3a9a3a'] : q >= 1 / 3 ? ['►', '#d4a500'] : ['▼', '#d33']); td.dataset.axjic = ic[0]; td.style.setProperty('--axjic', ic[1]); } } });
  } catch (e) { }
}
function axjCfxItems() { return [{ hd: 'Paski danych' }, { t: '▬ Paski zielone', f: () => axjCfxAdd('bar', 'g') }, { t: '▬ Paski niebieskie', f: () => axjCfxAdd('bar', 'b') }, { t: '▬ Paski czerwone', f: () => axjCfxAdd('bar', 'r') },
  { hd: 'Skale kolorów' }, { t: 'Czerwony – żółty – zielony (więcej = zielony)', f: () => axjCfxAdd('scale', 'gyr') }, { t: 'Zielony – żółty – czerwony (więcej = czerwony)', f: () => axjCfxAdd('scale', 'ryg') }, { t: 'Biały – zielony', f: () => axjCfxAdd('scale', 'wg') },
  { hd: 'Zestawy ikon' }, { t: '▲ ► ▼ Strzałki', f: () => axjCfxAdd('icon', 'arr') }, { t: '● ● ● Kropki (zielona, żółta, czerwona)', f: () => axjCfxAdd('icon', 'dot') },
  { sep: 1 }, { t: 'Wyczyść reguły z zaznaczonych komórek', f: () => axjCfxClear(false) }, { t: 'Wyczyść reguły z całej zakładki', f: () => axjCfxClear(true) }, { t: 'Reguły wyróżniania komórek…', f: () => cfDialog() }]; }
(function () { const o = renderGrid; renderGrid = function () { const r = o.apply(this, arguments); if (S.settings.cfx) try { axjCfxApply(); } catch (e) { } return r; }; })();
(function () { const P = SimpleSheet.prototype, o = P.render; P.render = function () { const r = o.apply(this, arguments); if (S.settings.cfx) try { axjCfxApply(); } catch (e) { } return r; }; })();
(function () { const o = save; let q = 0; save = function () { const r = o.apply(this, arguments); if (S.settings && S.settings.cfx && !q) q = requestAnimationFrame(() => { q = 0; axjCfxApply(); }); return r; }; })();
(function () { const o = fmtInit; fmtInit = function () { const r = o.apply(this, arguments); try { const cf = [...document.querySelectorAll('#fmtBar button')].find(b => /^Formatowanie warunkowe/.test(b.title || ''));
  if (cf && !document.querySelector('.axjcfb')) cf.after(h('button', { class: 'btn sm fb axjcfb', title: 'Paski danych, skale kolorów, zestawy ikon (jak Excel) – na zaznaczonych komórkach z liczbami', onmousedown: e => e.preventDefault(), onclick: e => { const q = e.currentTarget.getBoundingClientRect(); showContext(q.left, q.bottom + 2, axjCfxItems()); } }, '▬ Paski / skale / ikony ▾')); } catch (e) { } return r; }; })();
(function () { const st = document.createElement('style'); st.textContent = 'body.axjdraw #gridwrap tbody td,body.axjdraw #sheethost tbody td{cursor:crosshair}body.axjerase #gridwrap tbody td,body.axjerase #sheethost tbody td{cursor:cell}.xlmi.axjdrb.on{background:#cfe3d4}td.axjcf[data-axjic]::after{content:attr(data-axjic);color:var(--axjic);font-size:.85em;margin-left:3px;float:left}'; document.head.appendChild(st); })();
/* ---------- 9) Kopiuj jako obraz (Narzędzia główne → Schowek → ⧉ ▾, jak Excel) ----------
   Zaznaczone komórki (tak jak widać na ekranie: tło, obramowanie, czcionka, kolor) → obrazek PNG do schowka.
   Gdy przeglądarka nie pozwala wkleić obrazka do schowka – obrazek się pobiera („zaznaczenie.png”). Nic w danych się nie zmienia. */
function axjSnap() {
  const R = XA.rect(); const T = XA.sh() ? XA.sh().tds : G.tds; if (!R || !T) return null; const cells = [];
  for (let r = R.r0; r <= R.r1 && r - R.r0 < 300; r++) for (let c = R.c0; c <= R.c1 && c - R.c0 < 80; c++) { const td = T[r] && T[r][c]; if (td && td.isConnected && td.offsetWidth) cells.push(td); }
  if (!cells.length) return null; const B = cells.map(td => td.getBoundingClientRect()); const x0 = Math.min(...B.map(b => b.left)), y0 = Math.min(...B.map(b => b.top)), x1 = Math.max(...B.map(b => b.right)), y1 = Math.max(...B.map(b => b.bottom));
  const W = Math.ceil(x1 - x0), H = Math.ceil(y1 - y0); const k = Math.min(2, 8000 / Math.max(W, H)); const cv = document.createElement('canvas'); cv.width = Math.max(1, Math.round(W * k)); cv.height = Math.max(1, Math.round(H * k)); const g = cv.getContext('2d'); g.scale(k, k); g.fillStyle = '#ffffff'; g.fillRect(0, 0, W, H);
  cells.forEach((td, i) => { const b = B[i], cs = getComputedStyle(td); const x = b.left - x0, y = b.top - y0, w = b.width, h = b.height;
    const bg = cs.backgroundColor; if (bg && !/rgba\(0, 0, 0, 0\)|transparent/.test(bg)) { g.fillStyle = bg; g.fillRect(x, y, w, h); }
    g.strokeStyle = '#d4d4d4'; g.lineWidth = 1; g.strokeRect(x + .5, y + .5, w, h);
    for (const [s, x_, y_, X, Y] of [['Top', x, y, x + w, y], ['Bottom', x, y + h, x + w, y + h], ['Left', x, y, x, y + h], ['Right', x + w, y, x + w, y + h]]) { const bw = parseFloat(cs['border' + s + 'Width']) || 0; if (bw >= 1 && cs['border' + s + 'Style'] !== 'none') { g.strokeStyle = cs['border' + s + 'Color']; g.lineWidth = bw; g.beginPath(); g.moveTo(x_, y_); g.lineTo(X, Y); g.stroke(); } }
    const txt = (td.innerText || '').replace(/\s+/g, ' ').trim(); if (!txt) return; g.save(); g.beginPath(); g.rect(x + 1, y + 1, w - 2, h - 2); g.clip();
    g.font = `${cs.fontStyle} ${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`; g.fillStyle = cs.color; g.textBaseline = 'middle'; const al = cs.textAlign; g.textAlign = /center/.test(al) ? 'center' : /right|end/.test(al) ? 'right' : 'left';
    g.fillText(txt, g.textAlign === 'center' ? x + w / 2 : g.textAlign === 'right' ? x + w - 3 : x + 3, y + h / 2); g.restore(); });
  return cv;
}
async function axjCopyImage() {
  const cv = axjSnap(); if (!cv) { toast('Zaznacz komórki do skopiowania jako obraz'); return; }
  const pb = new Promise(r => cv.toBlob(r, 'image/png'));
  const dl = async () => { const blob = await pb; if (!blob) { toast('Nie udało się zrobić obrazka', 'warn'); return; } const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'zaznaczenie.png'; document.body.appendChild(a); a.click(); a.parentNode.removeChild(a); setTimeout(() => URL.revokeObjectURL(a.href), 4000); toast('Przeglądarka nie pozwala na obrazek w schowku – obrazek pobrany jako „zaznaczenie.png”', 'ok'); AXJ.lastImg = -blob.size; };
  /* iPhone/iPad (Safari): ClipboardItem musi dostać obietnicę od razu w kliknięciu – dlatego bez await przed write */
  try { if (!navigator.clipboard || !navigator.clipboard.write || typeof ClipboardItem === 'undefined') throw 0; await navigator.clipboard.write([new ClipboardItem({ 'image/png': pb })]); const blob = await pb; toast('Skopiowano jako obraz – wklej (Ctrl+V) np. do maila, Worda albo Painta', 'ok'); AXJ.lastImg = blob ? blob.size : 1; }
  catch (e) { await dl(); }
}
(function () { const o = fmtInit; fmtInit = function () { const r = o.apply(this, arguments); try { const cp = [...document.querySelectorAll('#fmtBar button')].find(b => b.title === 'Kopiuj (Ctrl+C)');
  if (cp && !document.querySelector('.axjcpb')) cp.after(h('button', { class: 'btn sm fb axjcpb', title: 'Kopiuj ▾ – Kopiuj / Kopiuj jako obraz', onmousedown: e => e.preventDefault(), onclick: e => { const q = e.currentTarget.getBoundingClientRect(); showContext(q.left, q.bottom + 2, [{ t: '⧉ Kopiuj', k: 'Ctrl+C', f: () => xaCopy(false) }, { t: '🖼 Kopiuj jako obraz', f: () => axjCopyImage() }]); } }, '▾')); } catch (e) { } return r; }; })();
/* ---------- 10) Więcej funkcji w żywych formułach (jak Excel): Matematyczne, Statystyczne, Tekstowe, Data i godzina, Finansowe, Wyszukiwania ----------
   Tylko DOKŁADANE nazwy (istniejące funkcje SUMA, JEŻELI… bez zmian). Nazwy po polsku (z ogonkami lub bez) i po angielsku.
   Finansowe jak w polskim Excelu: PMT, FV, PV, NPV, NPER, RATE (stopa na okres, np. 5%/12). */
(function () {
  const N = (a, c, i, d) => a[i] == null || (a[i].k === 'str' && a[i].v === '') ? d : xfNum(xfEval(a[i], c));
  const T = (a, c, i) => a[i] == null ? '' : xfStr(xfEval(a[i], c));
  const E = code => { throw new XfErr(code); };
  const dIso = v => { const s = String(v ?? '').trim(); let m = /^(\d{1,2})\.(\d{1,2})\.(\d{4})$/.exec(s); if (m) return new Date(Date.UTC(+m[3], +m[2] - 1, +m[1])); m = /^(\d{4})-(\d{2})-(\d{2})/.exec(s); if (m) return new Date(Date.UTC(+m[1], +m[2] - 1, +m[3])); E('#ARG!'); };
  const pd = d => String(d.getUTCDate()).padStart(2, '0') + '.' + String(d.getUTCMonth() + 1).padStart(2, '0') + '.' + d.getUTCFullYear();
  const fv = (r, n, p, pv, t) => r === 0 ? -(pv + p * n) : -(pv * Math.pow(1 + r, n) + p * (1 + r * t) * (Math.pow(1 + r, n) - 1) / r);
  const F = {
    PIERWIASTEK: (a, c) => { const x = N(a, c, 0, 0); if (x < 0) E('#LICZBA!'); return Math.sqrt(x); },
    POTEGA: (a, c) => Math.pow(N(a, c, 0, 0), N(a, c, 1, 1)),
    MOD: (a, c) => { const x = N(a, c, 0, 0), y = N(a, c, 1, 0); if (y === 0) E('#DZIEL/0!'); return x - y * Math.floor(x / y); },
    ILOCZYN: (a, c) => xfNums(a, c).reduce((s, x) => s * x, 1),
    PI: () => Math.PI,
    'ZAOKR.DO.CALK': (a, c) => Math.floor(N(a, c, 0, 0)),
    'LICZBA.CALK': (a, c) => { const k = Math.pow(10, N(a, c, 1, 0)); return Math.trunc(N(a, c, 0, 0) * k) / k; },
    'ZNAK.LICZBY': (a, c) => Math.sign(N(a, c, 0, 0)),
    MEDIANA: (a, c) => { const L = xfNums(a, c).sort((x, y) => x - y); if (!L.length) E('#LICZBA!'); const m = L.length >> 1; return L.length % 2 ? L[m] : (L[m - 1] + L[m]) / 2; },
    'SUMA.ILOCZYNOW': (a, c) => { const A = a.map(x => xfCells(x, c)); const n = A[0].length; if (A.some(x => x.length !== n)) E('#ARG!'); let s = 0; for (let i = 0; i < n; i++) s += A.reduce((p, x) => p * (xfIsNum(x[i]) ? xrNum(x[i]) : 0), 1); return s; },
    'ODCH.STANDARDOWE': (a, c) => { const L = xfNums(a, c); if (L.length < 2) E('#DZIEL/0!'); const m = L.reduce((s, x) => s + x, 0) / L.length; return Math.sqrt(L.reduce((s, x) => s + (x - m) * (x - m), 0) / (L.length - 1)); },
    LOS: () => Math.random(),
    'LOS.ZAKR': (a, c) => { const lo = Math.ceil(N(a, c, 0, 0)), hi = Math.floor(N(a, c, 1, 0)); return lo + Math.floor(Math.random() * (hi - lo + 1)); },
    LEWY: (a, c) => T(a, c, 0).slice(0, N(a, c, 1, 1)),
    PRAWY: (a, c) => { const s = T(a, c, 0), n = N(a, c, 1, 1); return n ? s.slice(-n) : ''; },
    'FRAGMENT.TEKSTU': (a, c) => T(a, c, 0).substr(N(a, c, 1, 1) - 1, N(a, c, 2, 0)),
    DL: (a, c) => T(a, c, 0).length,
    'LITERY.WIELKIE': (a, c) => T(a, c, 0).toLocaleUpperCase('pl'),
    'LITERY.MALE': (a, c) => T(a, c, 0).toLocaleLowerCase('pl'),
    'USUN.ZBEDNE.ODSTEPY': (a, c) => T(a, c, 0).replace(/\s+/g, ' ').trim(),
    PODSTAW: (a, c) => T(a, c, 0).split(T(a, c, 1)).join(T(a, c, 2)),
    ZNAJDZ: (a, c) => { const i = T(a, c, 1).indexOf(T(a, c, 0), N(a, c, 2, 1) - 1); if (i < 0) E('#ARG!'); return i + 1; },
    POWT: (a, c) => T(a, c, 0).repeat(Math.max(0, Math.min(1000, N(a, c, 1, 0)))),
    TERAZ: () => { const d = new Date(); return pd(new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()))) + ' ' + String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0'); },
    ROK: (a, c) => dIso(T(a, c, 0)).getUTCFullYear(),
    MIESIAC: (a, c) => dIso(T(a, c, 0)).getUTCMonth() + 1,
    DZIEN: (a, c) => dIso(T(a, c, 0)).getUTCDate(),
    DNI: (a, c) => Math.round((dIso(T(a, c, 0)) - dIso(T(a, c, 1))) / 864e5),
    'DZIEN.TYG': (a, c) => { const w = dIso(T(a, c, 0)).getUTCDay(); return N(a, c, 1, 1) === 2 ? (w || 7) : w + 1; },
    DATA: (a, c) => pd(new Date(Date.UTC(N(a, c, 0, 2000), N(a, c, 1, 1) - 1, N(a, c, 2, 1)))),
    PMT: (a, c) => { const r = N(a, c, 0, 0), n = N(a, c, 1, 0), pv = N(a, c, 2, 0), f = N(a, c, 3, 0), t = N(a, c, 4, 0) ? 1 : 0; if (!n) E('#LICZBA!'); return r === 0 ? -(pv + f) / n : -(r * (pv * Math.pow(1 + r, n) + f)) / ((1 + r * t) * (Math.pow(1 + r, n) - 1)); },
    FV: (a, c) => fv(N(a, c, 0, 0), N(a, c, 1, 0), N(a, c, 2, 0), N(a, c, 3, 0), N(a, c, 4, 0) ? 1 : 0),
    PV: (a, c) => { const r = N(a, c, 0, 0), n = N(a, c, 1, 0), p = N(a, c, 2, 0), f = N(a, c, 3, 0), t = N(a, c, 4, 0) ? 1 : 0; return r === 0 ? -(f + p * n) : -(f + p * (1 + r * t) * (Math.pow(1 + r, n) - 1) / r) / Math.pow(1 + r, n); },
    NPV: (a, c) => { const r = xfNum(xfEval(a[0], c)); return xfNums(a.slice(1), c).reduce((s, x, i) => s + x / Math.pow(1 + r, i + 1), 0); },
    NPER: (a, c) => { const r = N(a, c, 0, 0), p = N(a, c, 1, 0), pv = N(a, c, 2, 0), f = N(a, c, 3, 0), t = N(a, c, 4, 0) ? 1 : 0; if (r === 0) { if (!p) E('#LICZBA!'); return -(pv + f) / p; } const q = p * (1 + r * t) / r; const x = (q - f) / (q + pv); if (x <= 0) E('#LICZBA!'); return Math.log(x) / Math.log(1 + r); },
    RATE: (a, c) => { const n = N(a, c, 0, 0), p = N(a, c, 1, 0), pv = N(a, c, 2, 0), f = N(a, c, 3, 0), t = N(a, c, 4, 0) ? 1 : 0; let r = N(a, c, 5, 0.1); for (let i = 0; i < 100; i++) { const y = fv(r, n, p, pv, t) - (-f) ; const h = 1e-6, d = (fv(r + h, n, p, pv, t) - fv(r - h, n, p, pv, t)) / (2 * h); if (!d) break; const r2 = r - (y) / d; if (Math.abs(r2 - r) < 1e-10) return r2; r = r2; } return r; },
    'WYSZUKAJ.PIONOWO': (a, c) => { const n = a[1]; if (!n || n.k !== 'rng') E('#ARG!'); const look = xfEval(a[0], c), col = N(a, c, 2, 1), approx = a[3] ? xfTruth(xfEval(a[3], c)) : true; const o = xfRowOff(); const r0 = Math.min(n.a.r, n.b.r) - o, r1 = Math.max(n.a.r, n.b.r) - o, c0 = Math.min(n.a.c, n.b.c), c1 = Math.max(n.a.c, n.b.c); if (col < 1 || c0 + col - 1 > c1) E('#ADR!');
      const cell = (r, cc) => xfCells({ k: 'ref', a: { r: r + o, c: cc }, sh: n.sh }, c)[0]; const ln = xfIsNum(look) ? xrNum(look) : null, ls = xfStr(look).toLowerCase(); let best = -1;
      for (let r = r0; r <= r1; r++) { const v = cell(r, c0); const vn = xfIsNum(v) ? xrNum(v) : null; if (ln != null ? vn === ln : String(v ?? '').toLowerCase() === ls) { best = r; break; } if (approx && ln != null && vn != null && vn <= ln) best = r; }
      if (best < 0) E('#N/D'); const v = cell(best, c0 + col - 1); return xfIsNum(v) ? xrNum(v) : v; },
  };
  for (const [k, f] of Object.entries(F)) if (!XF_FN[k]) XF_FN[k] = f;
  const EN = { SQRT: 'PIERWIASTEK', POWER: 'POTEGA', PRODUCT: 'ILOCZYN', INT: 'ZAOKR.DO.CALK', TRUNC: 'LICZBA.CALK', SIGN: 'ZNAK.LICZBY', MEDIAN: 'MEDIANA', SUMPRODUCT: 'SUMA.ILOCZYNOW', STDEV: 'ODCH.STANDARDOWE', RAND: 'LOS', RANDBETWEEN: 'LOS.ZAKR', LEFT: 'LEWY', RIGHT: 'PRAWY', MID: 'FRAGMENT.TEKSTU', LEN: 'DL', UPPER: 'LITERY.WIELKIE', LOWER: 'LITERY.MALE', TRIM: 'USUN.ZBEDNE.ODSTEPY', SUBSTITUTE: 'PODSTAW', FIND: 'ZNAJDZ', REPT: 'POWT', NOW: 'TERAZ', YEAR: 'ROK', MONTH: 'MIESIAC', DAY: 'DZIEN', DAYS: 'DNI', WEEKDAY: 'DZIEN.TYG', DATE: 'DATA', VLOOKUP: 'WYSZUKAJ.PIONOWO' };
  for (const [e, p] of Object.entries(EN)) if (!XF_FN[e] && XF_FN[p]) XF_FN[e] = XF_FN[p];
})();
const AXJ_FXG = { 'Matematyczne': ['PIERWIASTEK', 'POTĘGA', 'MOD', 'ILOCZYN', 'PI', 'ZAOKR', 'ZAOKR.GÓRA', 'ZAOKR.DÓŁ', 'ZAOKR.DO.CAŁK', 'LICZBA.CAŁK', 'MODUŁ.LICZBY', 'ZNAK.LICZBY', 'SUMA.ILOCZYNÓW', 'LOS', 'LOS.ZAKR'], 'Statystyczne': ['MEDIANA', 'ODCH.STANDARDOWE', 'ŚREDNIA.JEŻELI', 'LICZ.JEŻELI', 'SUMA.JEŻELI'], 'Tekstowe': ['LEWY', 'PRAWY', 'FRAGMENT.TEKSTU', 'DŁ', 'LITERY.WIELKIE', 'LITERY.MAŁE', 'USUŃ.ZBĘDNE.ODSTĘPY', 'PODSTAW', 'ZNAJDŹ', 'POWT', 'ZŁĄCZ.TEKSTY'], 'Data i godzina': ['DZIŚ', 'TERAZ', 'DATA', 'ROK', 'MIESIĄC', 'DZIEŃ', 'DNI', 'DZIEŃ.TYG'], 'Finansowe': ['PMT', 'FV', 'PV', 'NPV', 'NPER', 'RATE'], 'Wyszukiwania': ['WYSZUKAJ.PIONOWO'] };
/* klik w nazwę funkcji = edycja aktywnej komórki z „=NAZWA(” – dalej jak w Excelu (zaznacz komórki myszą albo wpisz, Enter) */
function axjFxStart(name) { if (!XA.ok() || xaRo()) return; const sh = XA.sh(); try { if (sh) sh.edit('=' + name + '('); else startEdit('=' + name + '('); } catch (e) { } }
(function () { const o = fmtInit; fmtInit = function () { const r = o.apply(this, arguments); try { const g = [...document.querySelectorAll('#fmtBar .xrgrp')].find(x => x.title === 'Biblioteka funkcji');
  if (g && !g.querySelector('.axjfxb')) for (const [name, L] of Object.entries(AXJ_FXG)) if (/Finansowe|Wyszukiwania|Statystyczne/.test(name)) g.appendChild(h('button', { class: 'btn sm fb axjfxb', title: name + ' – wstaw funkcję do komórki (jak Excel)', onmousedown: e => e.preventDefault(), onclick: e => { const q = e.currentTarget.getBoundingClientRect(); showContext(q.left, q.bottom + 2, [{ hd: name + ' – wstaw do komórki' }, ...L.map(f => ({ t: f, f: () => axjFxStart(f) }))]); } }, name + ' ▾'));
  const m = g && [...g.querySelectorAll('button')].find(b => /^Więcej funkcji/.test(b.textContent)); if (g && !m) g.appendChild(h('button', { class: 'btn sm fb axjfxb', title: 'Wszystkie funkcje formuł według grup – wstaw do komórki', onmousedown: e => e.preventDefault(), onclick: e => { const q = e.currentTarget.getBoundingClientRect(); const it = []; for (const [n, L] of Object.entries(AXJ_FXG)) { it.push({ hd: n }); L.forEach(f => it.push({ t: f, f: () => axjFxStart(f) })); } showContext(q.left, q.bottom + 2, it); } }, 'Więcej funkcji ▾')); } catch (e) { } return r; }; })();
