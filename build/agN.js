/* =====================================================================
   agN – skróty klawiszowe i mysz „jak w Excelu” – JEDEN wspólny mechanizm dla wszystkich zakładek
   (Praca D/C – grid.js, arkusze SimpleSheet – sheet.js, także przyszłe zakładki: wszystko przez XA).
   Rejestr AGN.keys: { n: opis, m: e => pasuje?, f: e => akcja, ro: zmienia dane (blokada podglądu / ochrony),
   ed: działa też w trakcie edycji, any: działa także poza arkuszem (wstążka, pasek zakładek) }.
   Klawisze: Ctrl+Shift+_ (bez obramowania), Ctrl+Shift+1/2/3/4/5/~ (formaty liczb – tylko wyświetlanie),
   Ctrl+' / Ctrl+Shift+' (wartość z góry), F12 (Zapisz jako), Ctrl+O (Otwórz), Ctrl+Backspace, Ctrl+.,
   Ctrl+Shift+8 (bieżący obszar), Ctrl+E (wypełnianie błyskawiczne), Alt / Alt+H (wstążka z literami),
   F6 (wstążka → zakładki → arkusz), Ctrl+Shift+U (rozwiń pasek formuły), Shift+F11 (nowy arkusz),
   Ctrl+Shift+O (komórki z notatkami), Ctrl+T / Ctrl+L (formatuj jako tabelę), Ctrl+Q (szybka analiza),
   Ctrl+Shift+Spacja (zaznacz wszystko), Scroll Lock.
   Mysz: prawy przycisk na uchwycie wypełniania (menu), wysokość wiersza (krawędź pierwszej kolumny),
   przycisk „zaznacz wszystko” w rogu, Shift+przeciąganie krawędzi zaznaczenia (wstaw z przesunięciem),
   Ctrl+przeciąganie zakładki Pracy (kopia), pole nazwy (A1 / B5:C9).
   ===================================================================== */
const AGN = { keys: [], scl: false, kt: null, altTap: false, tabCtrl: false };
const agnCtl = e => !!(e.ctrlKey || e.metaKey);
const agnMod = (e, c, s, a) => agnCtl(e) === !!c && !!e.shiftKey === !!s && !!e.altKey === !!a;
const agnEd = () => { const sh = XA.sh(); return sh ? !!sh.ed : !!(typeof G !== 'undefined' && G.ed); };
const agnWrap = () => { const sh = XA.sh(); return sh ? sh.wrap : $('#gridwrap'); };
const agnTds = () => { const sh = XA.sh(); return sh ? sh.tds : G.tds; };
const agnHost = () => XA.sh() || G;
const agnNF = new Intl.NumberFormat('pl-PL', { maximumFractionDigits: 4 });
function agnKey(d) { AGN.keys.push(d); return d; }
function agnFocusGrid() { const w = agnWrap(); if (w) w.focus({ preventScroll: true }); }
function agnShow() { const sh = XA.sh(); if (sh) { sh.paint(); sh.vis(); } else { paintSel(); try { ensureVisible(G.sel.r, G.sel.c); } catch (e) { } } }
// zaznaczenie z zachowaniem kotwicy (a – kotwica, b – aktywna komórka)
function agnSel(ar, ac, r, c) { const H = agnHost(); const nR = XA.nR() - 1, nC = XA.nC() - 1, cl = (v, m) => Math.max(0, Math.min(m, v)); AGF.keep++; try { agfClearXs(false); Object.assign(H.sel, { ar: cl(ar, nR), ac: cl(ac, nC), r: cl(r, nR), c: cl(c, nC) }); agnShow(); } finally { AGF.keep--; } }
// czy komórkę wolno zmienić (te same reguły co przy wpisywaniu)
function agnCanEdit(r, c) { const sh = XA.sh(); const row = XA.row(r), col = XA.col(c); if (!row || !col) return false; if (sh) return !row.lbl && !row._sum && !row._new && sh.canEdit(row, col) && !(sh.cfg.editHook && /baza|lic/.test(col.k || '')); return !row.sum && !!row.r && isEditable(row, col); }
// zapis wielu komórek jednym krokiem cofania; pomija komórki tylko do odczytu
function agnWrite(cells, label) {
  const sh = XA.sh(); cells = cells.filter(([r, c]) => agnCanEdit(r, c)); if (!cells.length) return 0;
  if (sh) return sh.set(cells.map(([r, c, v]) => ({ row: sh.rows[r], col: sh.cols[c], v: String(v) })), sh.cfg.name + ': ' + label) || 0;
  const p = curPraca(); const ch = cells.map(([r, c, v]) => ({ u: G.rows[r].r.uid, f: fieldOf(G.cols[c]), v: xlNorm(G.cols[c], v) }));
  for (const x of ch.filter(x => x.f === 'sl')) { const fr = findRow(p, x.u); if (fr) ch.push(...crewChanges(fr.r, 'sl', x.v).filter(y => y.u === x.u)); }
  return applyChanges(ch, label) || 0;
}

/* ---------------- wspólny odbiornik klawiszy (window, faza przechwytywania – przed starszymi obsługami) ---------------- */
addEventListener('keydown', e => {
  if (typeof S === 'undefined' || !S) return;
  if (AGN.kt) { agnKtKey(e); return; }
  if (e.key !== 'Alt') AGN.altTap = false;
  if ((e.ctrlKey && e.altKey) || (e.getModifierState && e.getModifierState('AltGraph'))) return; // AltGr – polskie litery
  const t = e.target || document.body; const modal = uiModalOpen();
  const inGrid = agfInGrid(t) || t === document.body || t === document.documentElement;
  const inEditor = !!(t.classList && t.classList.contains('editor'));
  const inInput = !inEditor && /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName || '') || t.isContentEditable;
  const ok = S.view === 'grid' && XA.ok();
  for (const d of AGN.keys) {
    if (!d.m(e)) continue;
    if (modal && !d.modal) continue;
    if (!d.any && (!ok || !inGrid || inInput)) continue;
    if (d.any && inInput && !d.inp) continue;
    if (ok && agnEd() && !d.ed) continue;
    if (inEditor && !d.ed) continue;
    e.preventDefault(); e.stopImmediatePropagation();
    if (d.ro && xaRo()) return;
    try { d.f(e); } catch (er) { console.warn('agN', d.n, er); }
    return;
  }
}, true);

/* ---------------- 1. obramowanie ---------------- */
agnKey({ n: 'Ctrl+Shift+_ bez obramowania', m: e => agnMod(e, 1, 1, 0) && (e.code === 'Minus' || e.key === '_'), f: () => fmtBorder('none') });

/* ---------------- 2. formaty liczb (tylko wyświetlanie – wartości w komórkach się nie zmieniają) ---------------- */
const AGN_NF = { Digit1: ['d2', 'Liczbowy (1 234,00)'], Digit2: ['tm', 'Czas (gg:mm)'], Digit3: ['dt', 'Data (dd.mm.rrrr)'], Digit4: ['cur', 'Walutowy (zł)'], Digit5: ['pct', 'Procentowy (%)'], Backquote: ['gen', 'Ogólny'] };
const AGN_NFK = { '!': 'Digit1', '@': 'Digit2', '#': 'Digit3', '$': 'Digit4', '%': 'Digit5', '~': 'Backquote' };
function agnNum(nf, lbl) {
  fmtApply('Format liczby: ' + lbl, o => { delete o.nf; delete o.dp; if (nf === 'gen') return o; o.nf = nf; if (nf === 'd2' || nf === 'cur') o.dp = 2; if (nf === 'pct') o.dp = 0; return o; });
  toast('Format: ' + lbl + ' (zmienia tylko wygląd – wartość w komórce zostaje)', 'ok');
}
agnKey({ n: 'Ctrl+Shift+1…5, ~ formaty liczb', m: e => agnMod(e, 1, 1, 0) && !!(AGN_NF[e.code] || AGN_NF[AGN_NFK[e.key]]), f: e => { const x = AGN_NF[e.code] || AGN_NF[AGN_NFK[e.key]]; agnNum(x[0], x[1]); } });
// klasa formatu dla czasu i daty + wyświetlanie
fmtCls = (o => function (f) { let s = o.apply(this, arguments); if (f && /^(tm|dt)$/.test(f.nf || '')) s = s.replace(/ fmtnf nf-\S+/, '') + ` fmtnf nf-${f.nf}-x`; return s; })(fmtCls);
function agnTm(t) {
  const s = String(t).trim(); let m = /^(\d{1,2})[:.](\d{1,2})$/.exec(s); if (m && +m[1] < 48 && +m[2] < 60) return m[1].padStart(2, '0') + ':' + m[2].padStart(2, '0');
  if (!/^-?\d+([.,]\d+)?$/.test(s)) return null; const v = parseFloat(s.replace(',', '.')); if (!isFinite(v)) return null;
  const mins = Math.round((((v % 1) + 1) % 1) * 1440) % 1440; return String(Math.floor(mins / 60)).padStart(2, '0') + ':' + String(mins % 60).padStart(2, '0');
}
function agnDt(t) {
  const s = String(t).trim(); const pad = x => String(x).padStart(2, '0'); let m;
  if ((m = /^(\d{4})-(\d{1,2})-(\d{1,2})/.exec(s))) return pad(m[3]) + '.' + pad(m[2]) + '.' + m[1];
  if ((m = /^(\d{1,2})[./](\d{1,2})[./](\d{2,4})$/.exec(s))) return pad(m[1]) + '.' + pad(m[2]) + '.' + (m[3].length === 2 ? '20' + m[3] : m[3]);
  if (/^\d{1,6}$/.test(s) && +s > 0) { const d = new Date(Date.UTC(1899, 11, 30) + (+s) * 864e5); return pad(d.getUTCDate()) + '.' + pad(d.getUTCMonth() + 1) + '.' + d.getUTCFullYear(); } // numer seryjny daty jak w Excelu
  return null;
}
xmFmtNum = (o => function (t, nf) { if (nf === 'tm') return agnTm(t); if (nf === 'dt') return agnDt(t); return o.apply(this, arguments); })(xmFmtNum);

/* ---------------- 3. wartość z komórki powyżej ---------------- */
agnKey({ n: "Ctrl+' / Ctrl+Shift+' z góry", ro: true, m: e => agnCtl(e) && !e.altKey && (e.code === 'Quote' || e.key === "'" || e.key === '"'), f: e => {
  const { r, c } = XA.cur(); if (r < 1) { toast('Nad tą komórką nie ma wiersza', 'warn'); return; }
  const v = agfCellTxt(r - 1, c);
  if (e.shiftKey) { const n = agnWrite([[r, c, v]], 'wartość z komórki powyżej'); if (!n) toast('Tej komórki nie można zmienić (wyliczana / tylko do odczytu)', 'warn'); return; }
  if (!agnCanEdit(r, c)) { toast('Tej komórki nie można zmienić (wyliczana / tylko do odczytu)', 'warn'); return; }
  const sh = XA.sh(); if (sh) { sh.edit(v); if (sh.ed) sh.ed.quick = false; } else { startEdit(v); if (G.ed) G.ed.quick = false; }
} });

/* ---------------- 4. plik: F12 = Zapisz jako, Ctrl+O = Otwórz ---------------- */
agnKey({ n: 'F12 zapisz jako', any: 1, m: e => e.key === 'F12' && agnMod(e, 0, 0, 0), f: () => xpOpen('saveas') });
agnKey({ n: 'Ctrl+O otwórz', any: 1, m: e => agnMod(e, 1, 0, 0) && (e.code === 'KeyO' || (e.key || '').toLowerCase() === 'o'), f: () => xpOpen('open') });

/* ---------------- 5. poruszanie ---------------- */
agnKey({ n: 'Ctrl+Backspace pokaż aktywną', ed: 0, m: e => e.key === 'Backspace' && agnMod(e, 1, 0, 0), f: () => { const sh = XA.sh(); if (sh) sh.vis(); else ensureVisible(G.sel.r, G.sel.c); } });
agnKey({ n: 'Ctrl+. narożnik', m: e => agnMod(e, 1, 0, 0) && (e.code === 'Period' || e.key === '.'), f: () => {
  const H = agnHost(), s = H.sel; const R = XA.rect(); const K = [[R.r0, R.c0], [R.r0, R.c1], [R.r1, R.c1], [R.r1, R.c0]];
  let i = K.findIndex(([r, c]) => r === s.r && c === s.c); i = (i + 1) % 4; let [r, c] = K[i];
  for (let k = 0; k < 4 && r === s.r && c === s.c; k++) { i = (i + 1) % 4;[r, c] = K[i]; }
  agnSel(r === R.r0 ? R.r1 : R.r0, c === R.c0 ? R.c1 : R.c0, r, c);
} });
function agnRegion(r, c) { // bieżący obszar (Ctrl+*): prostokąt niepustych komórek wokół komórki
  const nR = XA.nR(), nC = XA.nC(); const full = (r, c) => r >= 0 && c >= 0 && r < nR && c < nC && agfCellTxt(r, c).trim() !== '';
  let R = { r0: r, r1: r, c0: c, c1: c }; for (let it = 0; it < 400; it++) { let g = false;
    const rowAny = rr => { for (let j = R.c0 - 1; j <= R.c1 + 1; j++) if (full(rr, j)) return true; return false; }, colAny = cc => { for (let i = R.r0 - 1; i <= R.r1 + 1; i++) if (full(i, cc)) return true; return false; };
    if (R.r0 > 0 && rowAny(R.r0 - 1)) { R.r0--; g = true; } if (R.r1 < nR - 1 && rowAny(R.r1 + 1)) { R.r1++; g = true; }
    if (R.c0 > 0 && colAny(R.c0 - 1)) { R.c0--; g = true; } if (R.c1 < nC - 1 && colAny(R.c1 + 1)) { R.c1++; g = true; } if (!g) break; }
  return R;
}
agnKey({ n: 'Ctrl+Shift+8 bieżący obszar', m: e => (agnMod(e, 1, 1, 0) && (e.code === 'Digit8' || e.key === '*')) || (agnMod(e, 1, 0, 0) && e.code === 'NumpadMultiply'), f: () => { const { r, c } = XA.cur(); const R = agnRegion(r, c); agnSel(R.r0, R.c0, R.r1, R.c1); toast(`Bieżący obszar: ${xaAddr(R.r0, R.c0)}:${xaAddr(R.r1, R.c1)}`); } });
agnKey({ n: 'Ctrl+Shift+Spacja zaznacz wszystko', m: e => agnMod(e, 1, 1, 0) && (e.code === 'Space' || e.key === ' ' || e.key === 'Space'), f: () => agnSel(0, 0, XA.nR() - 1, XA.nC() - 1) });

/* ---------------- 6. Ctrl+E – wypełnianie błyskawiczne ---------------- */
const AGN_SEP = /[ \-\/,;.]+/;
function agnCase(s, k) { return k === 'u' ? s.toUpperCase() : k === 'l' ? s.toLowerCase() : k === 't' ? s.charAt(0).toUpperCase() + s.slice(1).toLowerCase() : s; }
function agnFFprogs(src, out) { // wszystkie rozbiory wyniku na: tokeny źródła (od początku / od końca, wielkość liter, pierwsza litera) + stałe teksty
  const T = src.split(AGN_SEP).filter(Boolean); const progs = []; const n = T.length;
  const rec = (p, acc) => { if (progs.length > 400) return; if (p >= out.length) { progs.push(acc.slice()); return; } let any = false;
    for (let i = 0; i < n; i++) for (const k of ['n', 'u', 'l', 't']) { const v = agnCase(T[i], k); if (v && out.startsWith(v, p)) { any = true; acc.push({ i, e: i - n, k }); rec(p + v.length, acc); acc.pop(); } }
    for (let i = 0; i < n; i++) for (const k of ['n', 'u', 'l']) { const v = agnCase(T[i].charAt(0), k); if (v && out.startsWith(v, p) && !/[a-ząćęłńóśźż0-9]/i.test(out.charAt(p + 1) || '')) { any = true; acc.push({ i, e: i - n, k, f1: 1 }); rec(p + 1, acc); acc.pop(); } }
    const last = acc[acc.length - 1]; if (last && last.lit != null) { last.lit += out[p]; rec(p + 1, acc); last.lit = last.lit.slice(0, -1); } else { acc.push({ lit: out[p] }); rec(p + 1, acc); acc.pop(); } void any; };
  rec(0, []); return progs;
}
function agnFFrun(prog, src, fromEnd) { const T = src.split(AGN_SEP).filter(Boolean); let o = ''; for (const x of prog) { if (x.lit != null) { o += x.lit; continue; } const t = T[fromEnd ? T.length + x.e : x.i]; if (t == null) return null; o += agnCase(x.f1 ? t.charAt(0) : t, x.k); } return o; }
function agnFlash() {
  const { r, c } = XA.cur(); if (c < 1) { toast('Wypełnianie błyskawiczne: w kolumnie po lewej muszą być dane źródłowe', 'warn'); return; }
  const src = rr => agfCellTxt(rr, c - 1).trim(), dst = rr => agfCellTxt(rr, c).trim();
  // przykłady: wpisane w tej kolumnie powyżej (ciągły blok) + bieżąca komórka, jeśli wypełniona
  const ex = []; let top = r; if (dst(r) && src(r)) ex.push([src(r), dst(r)]); for (let i = r - 1; i >= 0; i--) { if (!dst(i) || !src(i)) break; ex.unshift([src(i), dst(i)]); top = i; } void top;
  const msg = () => uiChoice('Wypełnianie błyskawiczne nie rozpoznało wzorca.\n\nWpisz w tej kolumnie 1–2 przykłady (np. z „Jan Kowalski” → „Kowalski J.”), ustaw kursor pod nimi i naciśnij Ctrl+E jeszcze raz.\nŹródłem jest kolumna po lewej.', [{ t: 'OK', v: 1, pri: true }]);
  if (!ex.length) return msg();
  let best = null; const progs = agnFFprogs(ex[ex.length - 1][0], ex[ex.length - 1][1]).filter(p => p.some(x => x.lit == null));
  for (let k = Math.min(ex.length, 12); k >= 1 && !best; k--) { const E = ex.slice(-k); // najwięcej najbliższych przykładów, które pasują do jednego wzorca
    for (const prog of progs) for (const fe of [false, true]) if (E.every(([s, o]) => agnFFrun(prog, s, fe) === o)) { const sc = prog.length * 10 + prog.filter(x => x.lit != null).reduce((a, x) => a + x.lit.length, 0); if (!best || sc < best.sc) best = { prog, fe, sc }; } }
  if (!best) return msg();
  const out = []; const nR = XA.nR(); let rr = dst(r) ? r + 1 : r; while (rr < nR && src(rr)) { if (!dst(rr)) { const v = agnFFrun(best.prog, src(rr), best.fe); if (v != null) out.push([rr, c, v]); } rr++; }
  if (!out.length) { toast('Wypełnianie błyskawiczne: brak pustych komórek do wypełnienia poniżej', 'warn'); return; }
  const n = agnWrite(out, 'wypełnianie błyskawiczne'); if (n) { agnSel(out[0][0], c, out[out.length - 1][0], c); toast(`Wypełnianie błyskawiczne: ${n} kom. (Ctrl+Z cofa)`, 'ok'); } else toast('Te komórki są tylko do odczytu', 'warn');
}
agnKey({ n: 'Ctrl+E wypełnianie błyskawiczne', ro: true, m: e => agnMod(e, 1, 0, 0) && (e.code === 'KeyE' || (e.key || '').toLowerCase() === 'e'), f: agnFlash });

/* ---------------- 7. Alt / Alt+H – wstążka z literami (keytips) ---------------- */
const AGN_TABK = { home: 'H', ins: 'N', lay: 'P', fx: 'M', dat: 'A', rev: 'R', view: 'W' };
function agnKtClear() { $$('.agnkt').forEach(x => x.remove()); AGN.kt = null; }
function agnKtBadge(el, k) { const b = el.getBoundingClientRect(); if (!b.width) return; document.body.append(h('div', { class: 'agnkt', style: `left:${Math.round(b.left + b.width / 2 - 8)}px;top:${Math.round(b.bottom - 9)}px` }, k)); }
function agnRibbon() { const bar = $('#fmtBar'); if (!bar) return null; if (bar.style.display === 'none') fmtToggleBar(true); return bar; }
function agnKtTabs() { const bar = agnRibbon(); if (!bar) return; agnKtClear(); const map = {}; bar.querySelectorAll('.xrtab').forEach(b => { const k = b.classList.contains('xrfile') ? 'F' : AGN_TABK[b.dataset.t]; if (!k) return; map[k] = b; agnKtBadge(b, k); }); AGN.kt = { lvl: 1, map }; const f = bar.querySelector('.xrtab.on') || bar.querySelector('.xrtab'); if (f) f.focus(); }
function agnKtPane(t) { const bar = agnRibbon(); if (!bar) return; xrShow(t); agnKtClear(); const pane = bar.querySelector(`.xrpane[data-p="${t}"]`); if (!pane) return; const L = [...pane.querySelectorAll('button')].filter(b => b.offsetParent !== null);
  const keys = '123456789ABCDEFGIJKLMNOPQRSTUVXYZ'.split(''); const map = {}; L.slice(0, keys.length).forEach((b, i) => { map[keys[i]] = b; agnKtBadge(b, keys[i]); }); AGN.kt = { lvl: 2, map }; if (L[0]) L[0].focus(); }
function agnKtKey(e) {
  const K = AGN.kt; if (['Shift', 'Control', 'Meta'].includes(e.key)) return; if (/^(Tab|Enter| |Arrow\w+)$/.test(e.key)) { agnKtClear(); return; } e.preventDefault(); e.stopImmediatePropagation();
  if (e.key === 'Escape' || e.key === 'Alt') { const back = K.lvl === 2 && e.key === 'Escape'; agnKtClear(); if (back) agnKtTabs(); else agnFocusGrid(); return; }
  const k = (e.code && /^(Key|Digit)/.test(e.code) ? e.code.replace(/^(Key|Digit)/, '') : (e.key || '')).toUpperCase(); const b = K.map[k];
  if (!b) { agnKtClear(); return; }
  if (K.lvl === 1) { if (b.classList.contains('xrfile')) { agnKtClear(); b.click(); return; } agnKtPane(b.dataset.t); return; }
  agnKtClear(); b.click();
}
addEventListener('keyup', e => { if (e.key === 'Alt' && AGN.altTap) { AGN.altTap = false; e.preventDefault(); if (S && S.view === 'grid' && !uiModalOpen()) agnKtTabs(); } }, true);
addEventListener('keydown', e => { if (e.key === 'Alt' && e.code !== 'AltRight' && !e.ctrlKey && !e.shiftKey && !(e.getModifierState && e.getModifierState('AltGraph')) && !AGN.kt && S && S.view === 'grid' && !agnEd() && !(e.target && /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName || ''))) AGN.altTap = true; }, true);
addEventListener('mousedown', () => { AGN.altTap = false; if (AGN.kt) agnKtClear(); }, true); addEventListener('blur', () => { AGN.altTap = false; });
agnKey({ n: 'Alt+H wstążka', any: 1, m: e => agnMod(e, 0, 0, 1) && e.code === 'KeyH' && S.view === 'grid' && !(XA.sh() && XA.sh().cfg.altKeys && XA.sh().cfg.altKeys.h), f: () => agnKtPane('home') });

/* ---------------- 8. F6, pasek formuły, nowy arkusz, notatki, tabela, szybka analiza, Scroll Lock ---------------- */
function agnF6(back) {
  const a = document.activeElement; const bar = $('#fmtBar'); const ribOn = bar && bar.style.display !== 'none' && bar.offsetParent !== null;
  const areas = [ribOn ? 'rib' : null, 'tabs', 'grid'].filter(Boolean);
  const cur = a && a.closest && a.closest('#fmtBar') ? 'rib' : a && a.closest && a.closest('#sheettabs,#sytabs') ? 'tabs' : 'grid';
  let i = areas.indexOf(cur); i = (i + (back ? -1 : 1) + areas.length) % areas.length; const nx = areas[i];
  if (nx === 'rib') { const b = bar.querySelector('.xrtab.on') || bar.querySelector('button'); if (b) b.focus(); toast('Wstążka – Tab / strzałki, Enter wybiera (F6 – dalej)'); }
  else if (nx === 'tabs') { const b = document.querySelector('#sheettabs .stab.on') || document.querySelector('#sheettabs .stab'); if (b) b.focus(); toast('Zakładki arkuszy – Tab / Enter (F6 – dalej)'); }
  else agnFocusGrid();
}
agnKey({ n: 'F6 obszary', any: 1, m: e => e.key === 'F6' && !agnCtl(e) && !e.altKey && S.view === 'grid', f: e => agnF6(e.shiftKey) });
// pasek formuły: Ctrl+Shift+U rozwija (kilka wierszy) / zwija
function agnFxToggle() {
  const bar = $('#fxBar'); const inp = $('#fxInp'); if (!bar || !inp) { toast('Brak paska formuły', 'warn'); return; }
  if (S.settings.nofx) { S.settings.nofx = false; save(); bar.style.display = ''; }
  let ta = $('#agnFxTa');
  if (!ta) { ta = h('textarea', { id: 'agnFxTa', class: 'fxinp', spellcheck: 'false', rows: 4, title: 'Zawartość komórki (rozwinięty pasek formuły) – Enter zatwierdza, Alt+Enter nowy wiersz, Esc anuluje, Ctrl+Shift+U zwija' }); inp.after(ta);
    ta.addEventListener('input', () => { inp.value = ta.value; });
    ta.addEventListener('focus', () => { AGN.fxC = fxCur(); });
    ta.addEventListener('keydown', e => { e.stopPropagation();
      if (e.key === 'Enter' && e.altKey) { e.preventDefault(); const a = ta.selectionStart, b = ta.selectionEnd; ta.value = ta.value.slice(0, a) + '\n' + ta.value.slice(b); ta.setSelectionRange(a + 1, a + 1); inp.value = ta.value; return; }
      if (e.key === 'Enter') { e.preventDefault(); inp.value = ta.value.replace(/\n/g, ' '); AGN.fxC = null; fxCommit(); agnFxSync(); return; }
      if (e.key === 'Escape') { e.preventDefault(); AGN.fxC = null; ta.blur(); fxUpdate(); agnFxSync(); agnFocusGrid(); return; }
      if (agnCtl(e) && e.shiftKey && e.code === 'KeyU') { e.preventDefault(); agnFxToggle(); } });
  }
  const on = !bar.classList.contains('agnfxx'); bar.classList.toggle('agnfxx', on); agnFxSync(); toast(on ? 'Pasek formuły rozwinięty (Ctrl+Shift+U zwija)' : 'Pasek formuły zwinięty');
}
function agnFxSync() { const bar = $('#fxBar'), ta = $('#agnFxTa'), inp = $('#fxInp'); if (!bar || !ta || !inp) return; if (document.activeElement !== ta) ta.value = inp.value; ta.readOnly = inp.readOnly; }
fxUpdate = (o => function () { if (document.activeElement && document.activeElement.id === 'fxName' && document.activeElement.isContentEditable) return; const r = o.apply(this, arguments); try { agnFxSync(); } catch (e) { } return r; })(fxUpdate);
document.addEventListener('mousedown', e => { const ta = $('#agnFxTa'); if (!ta || document.activeElement !== ta || e.target === ta) return; const c = AGN.fxC, v = ta.value.replace(/\n/g, ' '); AGN.fxC = null; if (!c || c.ro || v === c.val) return; try { const sh = c.sh; if (sh) { sh.edit(v); sh.ed && sh.commit(); } else { startEdit(v); G.ed && commitEdit(); } } catch (er) { console.warn('agN fx', er); } }, true);
agnKey({ n: 'Ctrl+Shift+U pasek formuły', any: 1, m: e => agnMod(e, 1, 1, 0) && e.code === 'KeyU' && S.view === 'grid', f: agnFxToggle });
agnKey({ n: 'Shift+F11 nowy arkusz', any: 1, m: e => e.key === 'F11' && agnMod(e, 0, 1, 0) && S.view === 'grid', f: () => { if (typeof LIVE !== 'undefined' && LIVE.mode === 'view') { liveRoWarn(); return; } tabInsertDlg(curTabKey()); } });
// Ctrl+Shift+O – zaznacz wszystkie komórki z notatkami
agnKey({ n: 'Ctrl+Shift+O notatki', m: e => agnMod(e, 1, 1, 0) && e.code === 'KeyO', f: () => {
  const L = []; const nR = XA.nR(), nC = XA.nC(); if (S.fmt) for (let r = 0; r < nR; r++) for (let c = 0; c < nC; c++) { const k = XA.fkey(r, c); if (k && S.fmt[k] && S.fmt[k].nt) L.push({ r0: r, r1: r, c0: c, c1: c }); }
  if (!L.length) { toast('W tej zakładce nie ma komórek z notatkami (Shift+F2 – wstaw notatkę)', 'warn'); return; }
  const H = agnHost(); const last = L.pop(); AGF.keep++; try { if (XA.sh()) XA.sh()._xs = L; else G._xs = L; Object.assign(H.sel, { ar: last.r0, ac: last.c0, r: last.r0, c: last.c0 }); agnShow(); } finally { AGF.keep--; }
  toast(`Zaznaczono komórki z notatkami: ${L.length + 1}`, 'ok');
} });
// Ctrl+T / Ctrl+L – formatuj jako tabelę: nagłówek, pasy, autofiltr (ręczne tło komórek ma pierwszeństwo)
function agnTable() {
  let R = XA.rect(); if (R.r0 === R.r1 && R.c0 === R.c1) R = agnRegion(R.r0, R.c0);
  if (R.r0 === R.r1 && R.c0 === R.c1 && !agfCellTxt(R.r0, R.c0).trim()) { toast('Zaznacz dane (albo ustaw kursor w danych), aby sformatować je jako tabelę', 'warn'); return; }
  agnSel(R.r0, R.c0, R.r1, R.c1); const hdrRow = R.r0 > 0 && R.r1 > R.r0 ? R.r0 : -1; // na górze arkusza nagłówkiem jest nagłówek kolumn
  fmtApply('Formatuj jako tabelę', (o, pos) => { if (!pos) return o; const [r] = pos;
    if (r === hdrRow) { o.b = 1; if (!o.bg) { o.bg = '#4472c4'; if (!o.fc) o.fc = '#ffffff'; } return o; }
    const i = r - (hdrRow >= 0 ? hdrRow + 1 : R.r0); if (i % 2 === 0 && !o.bg) o.bg = '#d9e1f2'; return o; });
  if (!XA.sh()) { if (!XF.on) xfToggle(true); toast('Sformatowano jako tabelę – autofiltr włączony (Ctrl+Z cofa formatowanie)', 'ok'); }
  else toast('Sformatowano jako tabelę (Ctrl+Z cofa). Filtr: Ctrl+Shift+L albo prawy przycisk na nagłówku kolumny', 'ok');
}
agnKey({ n: 'Ctrl+T / Ctrl+L tabela', m: e => agnMod(e, 1, 0, 0) && (e.code === 'KeyT' || e.code === 'KeyL'), f: agnTable });
// Ctrl+Q – szybka analiza
function agnNumOf(t) { const s = String(t).replace(/[\s ]/g, '').replace(/zł$/i, ''); if (!/^-?\d+([.,]\d+)?%?$/.test(s)) return null; let v = parseFloat(s.replace(',', '.')); if (s.endsWith('%')) v /= 100; return isFinite(v) ? v : null; }
function agnQuick() {
  const V = [], seen = new Set(); let cnt = 0;
  for (const R of agfRects()) for (let r = R.r0; r <= R.r1; r++) for (let c = R.c0; c <= R.c1; c++) { const k = r + ',' + c; if (seen.has(k)) continue; seen.add(k); const t = agfCellTxt(r, c).trim(); if (!t) continue; cnt++; const v = agnNumOf(t); if (v != null) V.push(v); }
  const f = v => agnNF.format(Math.round(v * 10000) / 10000); const sum = V.reduce((a, b) => a + b, 0);
  const cp = (lbl, v) => () => { try { navigator.clipboard.writeText(String(v).replace('.', ',')); } catch (e) { } toast(`${lbl}: ${f(v)} – skopiowano do schowka`, 'ok'); };
  const td = (agnTds()[XA.rect().r1] || [])[XA.rect().c1]; const b = td ? td.getBoundingClientRect() : { right: innerWidth / 2, bottom: innerHeight / 2 };
  showContext(b.right + 4, b.bottom + 4, [{ hd: `Szybka analiza – ${seen.size} kom., liczb: ${V.length}` },
    { t: 'Suma: ' + f(sum), f: cp('Suma', sum), dis: !V.length }, { t: 'Średnia: ' + (V.length ? f(sum / V.length) : '—'), f: cp('Średnia', V.length ? sum / V.length : 0), dis: !V.length },
    { t: 'Licznik (niepuste): ' + cnt, f: cp('Licznik', cnt) }, { t: 'Min: ' + (V.length ? f(Math.min(...V)) : '—'), f: cp('Min', V.length ? Math.min(...V) : 0), dis: !V.length }, { t: 'Max: ' + (V.length ? f(Math.max(...V)) : '—'), f: cp('Max', V.length ? Math.max(...V) : 0), dis: !V.length },
    { sep: 1 }, { t: 'Formatuj jako tabelę', k: 'Ctrl+T', f: () => { if (!xaRo()) agnTable(); } }]);
}
agnKey({ n: 'Ctrl+Q szybka analiza', m: e => agnMod(e, 1, 0, 0) && (e.code === 'KeyQ' || (e.key || '').toLowerCase() === 'q'), f: agnQuick });
// Scroll Lock – strzałki przewijają widok zamiast przesuwać komórkę
function agnSclInd() { let el = $('#agnScl'); const st = $('footer.status'); if (!el && st) { el = h('span', { id: 'agnScl', class: 'agnscl', title: 'Scroll Lock – strzałki przewijają arkusz (naciśnij Scroll Lock, aby wyłączyć)', onclick: () => { AGN.scl = false; agnSclInd(); } }, 'SCROLL LOCK'); st.insertBefore(el, $('#saveInd') || null); } if (el) el.style.display = AGN.scl ? '' : 'none'; }
agnKey({ n: 'Scroll Lock', any: 1, m: e => e.key === 'ScrollLock' || e.code === 'ScrollLock', f: () => { AGN.scl = !AGN.scl; agnSclInd(); toast(AGN.scl ? 'Scroll Lock włączony – strzałki przewijają arkusz' : 'Scroll Lock wyłączony'); } });
agnKey({ n: 'strzałki przy Scroll Lock', m: e => AGN.scl && !agnCtl(e) && !e.altKey && !e.shiftKey && /^Arrow/.test(e.key), f: e => { const w = agnWrap(); const dy = { ArrowUp: -1, ArrowDown: 1 }[e.key] || 0, dx = { ArrowLeft: -1, ArrowRight: 1 }[e.key] || 0; w.scrollTop += dy * 30; w.scrollLeft += dx * 90; } });

// Ctrl+[ – zaznacz poprzedniki formuły (komórki, z których korzysta), Ctrl+] – pokaż zależne
agnKey({ n: 'Ctrl+[ poprzedniki', m: e => agnMod(e, 1, 0, 0) && (e.code === 'BracketLeft' || e.code === 'BracketRight'), f: e => {
  if (e.code === 'BracketRight') { xfTraceDep(); return; }
  const { r, c } = XA.cur(); const fx = xfFormulaAt(r, c); xfTracePrec(); if (!fx) return;
  const L = xfRefsOf(fx).map(R => ({ r0: Math.max(0, R.r0), r1: Math.min(XA.nR() - 1, R.r1), c0: Math.max(0, R.c0), c1: Math.min(XA.nC() - 1, R.c1) })).filter(R => R.r0 <= R.r1 && R.c0 <= R.c1); if (!L.length) return;
  const last = L.pop(); const H = agnHost(); AGF.keep++; try { if (XA.sh()) XA.sh()._xs = L; else G._xs = L; Object.assign(H.sel, { ar: last.r0, ac: last.c0, r: last.r1, c: last.c1 }); agnShow(); } finally { AGF.keep--; }
} });
// F3 – wklej nazwę (zdefiniowane nazwy zakresów)
agnKey({ n: 'F3 wklej nazwę', ed: 1, m: e => e.key === 'F3' && agnMod(e, 0, 0, 0), f: async () => {
  const L = Object.keys(S.names || {}); if (!L.length) { toast('Brak zdefiniowanych nazw – zaznacz komórki → prawy przycisk → Definiuj nazwę…', 'warn'); return; }
  const sh = XA.sh(); const ed = sh ? sh.ed : G.ed; const inp = ed && ed.inp; const pos = inp ? [inp.selectionStart, inp.selectionEnd] : null;
  const v = await uiChoice('Wklej nazwę', [{ t: 'Anuluj', v: null }, ...L.slice(0, 14).map(n => ({ t: n, v: n }))]); if (!v) return;
  if (inp && inp.isConnected) { inp.focus(); const a = pos[0] ?? inp.value.length, b = pos[1] ?? a; inp.value = inp.value.slice(0, a) + v + inp.value.slice(b); inp.setSelectionRange(a + v.length, a + v.length); inp.dispatchEvent(new Event('input')); return; }
  if (xaRo()) return; const { r, c } = XA.cur(); if (!agnCanEdit(r, c)) { toast('Tej komórki nie można zmienić', 'warn'); return; } if (sh) { sh.edit('=' + v); if (sh.ed) sh.ed.quick = false; } else { startEdit('=' + v); if (G.ed) G.ed.quick = false; }
} });
/* ---------------- lista skrótów (F1 / Pomoc) ---------------- */
const AGN_HELP = [['Ctrl+Shift+_', 'Usuń obramowanie zaznaczenia'], ['Ctrl+Shift+1', 'Format liczbowy 1 234,00'], ['Ctrl+Shift+2', 'Format czasu gg:mm'], ['Ctrl+Shift+3', 'Format daty dd.mm.rrrr'], ['Ctrl+Shift+4', 'Format walutowy (zł)'], ['Ctrl+Shift+5', 'Format procentowy'], ['Ctrl+Shift+~', 'Format ogólny'],
  ["Ctrl+'", 'Edytuj z wartością komórki powyżej'], ["Ctrl+Shift+'", 'Wpisz wartość komórki powyżej'], ['F12', 'Zapisz jako'], ['Ctrl+O', 'Otwórz (kopia z pliku, rozkład)'], ['Ctrl+Backspace', 'Pokaż aktywną komórkę'], ['Ctrl+.', 'Następny róg zaznaczenia'], ['Ctrl+Shift+8', 'Zaznacz bieżący obszar danych'],
  ['Ctrl+E', 'Wypełnianie błyskawiczne (wg przykładów)'], ['Alt / Alt+H', 'Wstążka z literami (klawisze)'], ['F6', 'Wstążka → zakładki → arkusz'], ['Ctrl+Shift+U', 'Rozwiń / zwiń pasek formuły'], ['Shift+F11', 'Nowy arkusz (Wstaw…)'], ['Ctrl+Shift+O', 'Zaznacz komórki z notatkami'], ['Ctrl+T / Ctrl+L', 'Formatuj jako tabelę'], ['Ctrl+Q', 'Szybka analiza (suma, średnia…)'], ['Ctrl+Shift+Spacja', 'Zaznacz wszystko'], ['Scroll Lock', 'Strzałki przewijają arkusz'], ['Ctrl+[ / Ctrl+]', 'Poprzedniki / zależne formuły'], ['F3', 'Wklej nazwę']];
const AGN_HELPM = [['prawy przycisk na uchwycie', 'Menu: Kopiuj komórki / Wypełnij serią / Tylko formaty / Bez formatów'], ['2×klik na uchwycie', 'Wypełnij do końca danych obok'], ['dolna krawędź 1. kolumny', 'Przeciągnij – wysokość wiersza, 2×klik – automatyczna'], ['trójkąt w rogu arkusza', 'Zaznacz wszystko'], ['Shift+przeciągnij krawędź', 'Przenieś z rozsunięciem (wstaw)'], ['Ctrl+przeciągnij zakładkę Pracy', 'Kopia zakładki'], ['2×klik na zakładce', 'Zmień nazwę'], ['pole adresu (np. A4)', 'Wpisz A1 albo B5:C9 i Enter']];
showHelp = (o => function () { const r = o.apply(this, arguments); try { const b = $('.modal-bg .body.keys'); if (b) { const sec = (t, rows) => [h('h4', {}, t), ...rows.map(([k, d]) => h('div', {}, h('span', {}, d), h('span', { html: k.split(' / ').map(x => `<kbd>${esc(x)}</kbd>`).join(' / ') })))]; b.append(...sec('Nowe skróty jak w Excelu', AGN_HELP), ...sec('Mysz – jak w Excelu', AGN_HELPM)); } } catch (e) { } return r; })(showHelp);

/* ================= MYSZ ================= */
// prawy przycisk na uchwycie wypełniania → przeciągnij → menu
function agnFillMode(src, tgt, dir, mode) {
  if (xaRo()) return; const oS = agfSeries, oF = agfFmtCopy;
  if (mode === 'fmt') return agnFillFmt(src, tgt, dir);
  try { if (mode === 'copy') agfSeries = () => null; else if (mode === 'series') agfSeries = (sv, n, c) => oS(sv, n, false) || oS(sv, n, true); else if (mode === 'nofmt') agfFmtCopy = () => null; agfFillRun(src, tgt, dir, false); }
  finally { agfSeries = oS; agfFmtCopy = oF; }
}
function agnFillFmt(src, tgt, dir) {
  const vert = dir === 'down' || dir === 'up', keys = [], news = [];
  const lines = vert ? Array.from({ length: src.c1 - src.c0 + 1 }, (_, i) => src.c0 + i) : Array.from({ length: src.r1 - src.r0 + 1 }, (_, i) => src.r0 + i);
  for (const L of lines) { let sp = vert ? Array.from({ length: src.r1 - src.r0 + 1 }, (_, i) => [src.r0 + i, L]) : Array.from({ length: src.c1 - src.c0 + 1 }, (_, i) => [L, src.c0 + i]); if (dir === 'up' || dir === 'left') sp.reverse();
    const tp = vert ? (dir === 'down' ? Array.from({ length: tgt.r1 - src.r1 }, (_, i) => [src.r1 + 1 + i, L]) : Array.from({ length: src.r0 - tgt.r0 }, (_, i) => [src.r0 - 1 - i, L])) : (dir === 'right' ? Array.from({ length: tgt.c1 - src.c1 }, (_, i) => [L, src.c1 + 1 + i]) : Array.from({ length: src.c0 - tgt.c0 }, (_, i) => [L, src.c0 - 1 - i]));
    const sf = sp.map(([r, c]) => agfFmtCopy(XA.fmt(r, c))); tp.forEach(([r, c], i) => { const k = XA.fkey(r, c); if (!k) return; const old = (S.fmt || {})[k]; const nf = sf[i % sf.length] ? { ...sf[i % sf.length] } : {}; if (old && old.nt) nf.nt = old.nt; keys.push(k); news.push(Object.keys(nf).length ? nf : null); }); }
  if (!keys.length) { toast('Nic do wypełnienia', 'warn'); return; }
  const st = fmtStore(); const olds = keys.map(k => st[k] ? JSON.parse(JSON.stringify(st[k])) : null);
  fmtPut(keys, news); XA.refresh(); undoStack.push({ label: 'Wypełnienie: tylko formaty', custom: true, view: S.view, undo: () => { fmtPut(keys, olds); XA.refresh(); }, redo: () => { fmtPut(keys, news); XA.refresh(); } }); redoStack.length = 0;
  agnSel(tgt.r0, tgt.c0, tgt.r1, tgt.c1); toast(`Wypełniono formatami ${keys.length} kom. (Ctrl+Z cofa)`, 'ok');
}
addEventListener('mousedown', e => {
  const hd = e.target && e.target.closest && e.target.closest('#xlFill, .ssfh'); if (!hd || e.button !== 2 || !S || S.view !== 'grid' || !XA.ok()) return;
  e.preventDefault(); e.stopImmediatePropagation(); if (typeof LIVE !== 'undefined' && LIVE.mode === 'view') return;
  const w = agnWrap(), T = agnTds(); const src = XA.rect(); let tgt = { ...src }, dir = null;
  const mark = () => { $$('.agnfp').forEach(x => x.classList.remove('agnfp')); for (let r = tgt.r0; r <= tgt.r1; r++) for (let c = tgt.c0; c <= tgt.c1; c++) T[r]?.[c]?.classList.add('agnfp'); };
  const mv = ev => { const el = document.elementFromPoint(ev.clientX, ev.clientY); const t = el && el.closest && el.closest('td[data-r]'); if (!t || !w.contains(t)) return; const r = +t.dataset.r, c = +t.dataset.c;
    const dr = r > src.r1 ? r - src.r1 : r < src.r0 ? r - src.r0 : 0, dc = c > src.c1 ? c - src.c1 : c < src.c0 ? c - src.c0 : 0; tgt = { ...src }; dir = null;
    if (Math.abs(dr) >= Math.abs(dc)) { if (dr > 0) { tgt.r1 = r; dir = 'down'; } else if (dr < 0) { tgt.r0 = r; dir = 'up'; } } else { if (dc > 0) { tgt.c1 = c; dir = 'right'; } else if (dc < 0) { tgt.c0 = c; dir = 'left'; } } mark(); };
  const sup = ev => { ev.preventDefault(); ev.stopImmediatePropagation(); }; addEventListener('contextmenu', sup, true);
  const up = ev => { removeEventListener('mousemove', mv, true); removeEventListener('mouseup', up, true); $$('.agnfp').forEach(x => x.classList.remove('agnfp'));
    setTimeout(() => removeEventListener('contextmenu', sup, true), 400); ev.preventDefault(); ev.stopImmediatePropagation();
    if (!dir) return; const d = dir, s = { ...src }, t = { ...tgt };
    setTimeout(() => showContext(ev.clientX, ev.clientY, [{ hd: 'Wypełnianie' }, { t: 'Kopiuj komórki', f: () => agnFillMode(s, t, d, 'copy') }, { t: 'Wypełnij serią', f: () => agnFillMode(s, t, d, 'series') }, { t: 'Tylko formaty', f: () => agnFillMode(s, t, d, 'fmt') }, { t: 'Bez formatów', f: () => agnFillMode(s, t, d, 'nofmt') }]), 0); };
  addEventListener('mousemove', mv, true); addEventListener('mouseup', up, true);
}, true);

// wysokość wiersza: dolna krawędź komórki w pierwszej kolumnie (zamiast nagłówka wiersza) – przeciągnij; 2×klik = automatyczna
function agnRowH() { return ((S.settings.rowH || {})[curTabKey()]) || null; }
function agnRowHApply() {
  if (!S || S.view !== 'grid' || !XA.ok()) return; const H = agnRowH(); const sh = XA.sh(); const w = agnWrap(); if (!w) return; let any = false;
  const trs = sh ? [...w.querySelectorAll('tbody tr')] : [...w.querySelectorAll('table.gmain tbody tr')];
  for (const tr of trs) { const td = tr.querySelector('td[data-r]'); if (!td) continue; const id = xmRowId(+td.dataset.r, sh || null); const v = H && id != null ? H[id] : null;
    if (v) { tr.style.setProperty('height', v + 'px', 'important'); tr.dataset.agnh = 1; any = true; } else if (tr.dataset.agnh) { tr.style.removeProperty('height'); delete tr.dataset.agnh; any = true; } }
  if (any && !sh && typeof layoutObLabels === 'function') try { layoutObLabels(); } catch (e) { }
}
function agnRowHSet(id, px) { const key = curTabKey(); const all = S.settings.rowH = { ...(S.settings.rowH || {}) }; const old = (all[key] || {})[id] ?? null;
  const put = v => { const A = { ...(S.settings.rowH || {}) }; const M = { ...(A[key] || {}) }; if (v) M[id] = v; else delete M[id]; if (Object.keys(M).length) A[key] = M; else delete A[key]; S.settings.rowH = A; save(); XA.refresh(); agnRowHApply(); };
  if (old === px) return; put(px); undoStack.push({ label: 'Wysokość wiersza', custom: true, view: S.view, undo: () => put(old), redo: () => put(px) }); redoStack.length = 0; }
const agnRowEdge = e => { const td = e.target && e.target.closest && e.target.closest('td[data-r]'); if (!td || +td.dataset.c !== 0 || !agfInGrid(td)) return null; const b = td.getBoundingClientRect(); return e.clientY > b.bottom - 4 && e.clientY <= b.bottom + 1 ? td : null; };
(function () { const o = renderGrid; renderGrid = function () { const r = o.apply(this, arguments); try { if (agnRowH()) agnRowHApply(); } catch (e) { } return r; }; })();
(function () { const P = SimpleSheet.prototype, o = P.render; P.render = function () { const r = o.apply(this, arguments); try { if (agnRowH()) agnRowHApply(); } catch (e) { } return r; }; })();
addEventListener('mousemove', e => { if (e.buttons || !S || S.view !== 'grid') return; const w = e.target && e.target.closest && e.target.closest('#gridwrap, .gridwrap.ss'); if (!w) return; w.classList.toggle('agnrs', !!agnRowEdge(e)); }, true);
addEventListener('mousedown', e => {
  if (e.button !== 0 || !S || S.view !== 'grid' || !XA.ok()) return; const td = agnRowEdge(e); if (!td) return; if (agnEd()) return;
  e.preventDefault(); e.stopImmediatePropagation(); if (xaRo()) return; const r = +td.dataset.r; const id = xmRowId(r, XA.sh() || null); if (id == null) return; const tr = td.parentNode;
  const now = Date.now(), P = AGN.rh0; AGN.rh0 = { id, t: now, y: e.clientY };
  if (P && P.id === id && now - P.t < 450 && Math.abs(P.y - e.clientY) < 6) { AGN.rh0 = null; agnRowHSet(id, null); toast('Wysokość wiersza: automatyczna', 'ok'); return; }
  const y0 = e.clientY, h0 = tr.getBoundingClientRect().height; const ln = h('div', { class: 'agnrsl', style: `top:${e.clientY}px` }); document.body.append(ln); let hh = h0;
  const mv = ev => { hh = Math.max(12, Math.round(h0 + ev.clientY - y0)); ln.style.top = (tr.getBoundingClientRect().top + hh) + 'px'; ln.textContent = `Wysokość: ${hh} px`; };
  const up = () => { removeEventListener('mousemove', mv, true); removeEventListener('mouseup', up, true); ln.remove(); if (Math.abs(hh - h0) >= 2) { agnRowHSet(id, hh); toast(`Wysokość wiersza: ${hh} px (2×klik na krawędzi – automatyczna, Ctrl+Z cofa)`, 'ok'); } };
  addEventListener('mousemove', mv, true); addEventListener('mouseup', up, true);
}, true);

// Praca: przeciąganie po nagłówkach kolumn zaznacza kilka kolumn (w arkuszach działa już w sheet.js)
document.addEventListener('mousedown', e => { AGN.hd = null; if (e.button !== 0 || !S || S.view !== 'grid' || !XA.grid()) return; const th = e.target.closest && e.target.closest('#gridwrap thead th[data-hc]'); if (th) AGN.hd = 1; });
document.addEventListener('mouseover', e => { if (!AGN.hd || !(e.buttons & 1) || !XA.grid()) { AGN.hd = null; return; } const th = e.target.closest && e.target.closest('#gridwrap thead th[data-hc]'); if (!th) return; const c = +th.dataset.hc; if (G.sel.c !== c) { G.sel.c = c; G.sel.ar = 0; G.sel.r = G.rows.length - 1; paintSel(); } });
addEventListener('mouseup', () => { AGN.hd = null; }, true);

// przycisk „zaznacz wszystko” w lewym górnym rogu arkusza (nakładka – nie zmienia układu)
function agnAllPos() {
  let el = $('#agnAll'); const on = S && S.view === 'grid' && XA.ok() && !uiModalOpen(); const w = on ? agnWrap() : null;
  if (!w || !w.offsetParent) { if (el) el.style.display = 'none'; return; }
  if (!el) { el = h('div', { id: 'agnAll', title: 'Zaznacz wszystko (Ctrl+A)', onmousedown: e => { e.preventDefault(); e.stopPropagation(); agnSel(0, 0, XA.nR() - 1, XA.nC() - 1); agnFocusGrid(); } }); document.body.append(el); }
  const b = w.getBoundingClientRect(); const hr = w.querySelector('thead tr.h1, thead tr.h2s, thead tr'); const hb = hr ? hr.getBoundingClientRect() : b; // róg nagłówka kolumn
  el.style.display = 'block'; el.style.left = (b.left + w.clientLeft) + 'px'; el.style.top = Math.max(b.top + w.clientTop, hb.top) + 'px';
}
setInterval(() => { try { agnAllPos(); } catch (e) { } }, 700); addEventListener('resize', () => { try { agnAllPos(); } catch (e) { } });

// Shift+przeciąganie krawędzi zaznaczenia = przeniesienie z rozsunięciem (jak „Wstaw wycięte komórki”)
addEventListener('mousedown', e => {
  if (e.button !== 0 || !e.shiftKey || agnCtl(e) || e.altKey || !S || S.view !== 'grid' || !XA.ok()) return; const w = e.target.closest && e.target.closest('#gridwrap, .gridwrap.ss'); if (!w || !e.target.closest('td[data-r]') || !agfOnEdge(e) || agnEd()) return;
  e.preventDefault(); e.stopImmediatePropagation(); const R = XA.rect(); const td0 = e.target.closest('td[data-r]'); const r0 = +td0.dataset.r, c0 = +td0.dataset.c; const T = agnTds(); const nR = XA.nR(), nC = XA.nC();
  const box = h('div', { class: 'agmvbox agnins' }); document.body.append(box); let D = null;
  const mv = ev => { const el = document.elementFromPoint(ev.clientX, ev.clientY); const td = el && el.closest && el.closest('td[data-r]'); if (!td || !w.contains(td)) return; let dr = +td.dataset.r - r0, dc = +td.dataset.c - c0;
    if (Math.abs(dr) >= Math.abs(dc)) dc = 0; else dr = 0; dr = Math.max(-R.r0, Math.min(nR - 1 - R.r1, dr)); dc = Math.max(-R.c0, Math.min(nC - 1 - R.c1, dc)); D = { r0: R.r0 + dr, r1: R.r1 + dr, c0: R.c0 + dc, c1: R.c1 + dc };
    const a = T[D.r0] && T[D.r0][D.c0], b = T[D.r1] && T[D.r1][D.c1]; if (!a || !b) return; const A = a.getBoundingClientRect(), B = b.getBoundingClientRect(); Object.assign(box.style, { left: A.left + 'px', top: A.top + 'px', width: (B.right - A.left) + 'px', height: (B.bottom - A.top) + 'px', display: 'block' }); box.textContent = '⇕ ' + xaAddr(D.r0, D.c0); };
  const up = () => { removeEventListener('mousemove', mv, true); removeEventListener('mouseup', up, true); box.remove(); if (!D || (D.r0 === R.r0 && D.c0 === R.c0)) return; agnInsMove(R, D); };
  addEventListener('mousemove', mv, true); addEventListener('mouseup', up, true);
}, true);
function agnInsMove(R, D) {
  if (xaRo()) return; const vert = D.c0 === R.c0; const U = { r0: Math.min(R.r0, D.r0), r1: Math.max(R.r1, D.r1), c0: Math.min(R.c0, D.c0), c1: Math.max(R.c1, D.c1) };
  const get = (r, c) => ({ v: agfCellTxt(r, c), f: agfFmtCopy(XA.fmt(r, c)) });
  // nowe położenie każdej komórki w obszarze U: blok idzie w D, reszta zsuwa się w zwolnione miejsce
  const src = {}; const order = vert ? Array.from({ length: U.r1 - U.r0 + 1 }, (_, i) => U.r0 + i) : Array.from({ length: U.c1 - U.c0 + 1 }, (_, i) => U.c0 + i);
  const blk = vert ? order.filter(x => x >= R.r0 && x <= R.r1) : order.filter(x => x >= R.c0 && x <= R.c1); const rest = order.filter(x => !blk.includes(x));
  const at = vert ? D.r0 - U.r0 : D.c0 - U.c0; const neu = rest.slice(); neu.splice(at, 0, ...blk); // neu[i] = skąd bierze pozycja order[i]
  const cells = [], keys = [], news = []; let bad = 0;
  order.forEach((dst, i) => { const from = neu[i]; if (from === dst) return; const span = vert ? Array.from({ length: R.c1 - R.c0 + 1 }, (_, j) => R.c0 + j) : Array.from({ length: R.r1 - R.r0 + 1 }, (_, j) => R.r0 + j);
    for (const s of span) { const [dr, dc, sr, sc] = vert ? [dst, s, from, s] : [s, dst, s, from]; const a = get(sr, sc), b = get(dr, dc);
      if (a.v !== b.v) { if (!agnCanEdit(dr, dc)) bad++; else cells.push([dr, dc, a.v]); }
      const k = XA.fkey(dr, dc); if (k && JSON.stringify(a.f) !== JSON.stringify(b.f)) { const old = (S.fmt || {})[k]; const nf = a.f ? { ...a.f } : {}; if (old && old.nt) nf.nt = old.nt; keys.push(k); news.push(Object.keys(nf).length ? nf : null); } } });
  if (bad) { toast('Nie można przenieść z rozsunięciem – w obszarze są komórki tylko do odczytu (wyliczane)', 'warn'); return; }
  agfUndoGroup('Przeniesienie z rozsunięciem', () => {
    if (cells.length) agnWrite(cells, 'przeniesienie z rozsunięciem');
    if (keys.length) { const st = fmtStore(); const olds = keys.map(k => st[k] ? JSON.parse(JSON.stringify(st[k])) : null); fmtPut(keys, news); undoStack.push({ label: 'formaty', custom: true, undo: () => { fmtPut(keys, olds); XA.refresh(); }, redo: () => { fmtPut(keys, news); XA.refresh(); } }); }
  });
  XA.refresh(); agnSel(D.r0, D.c0, D.r1, D.c1); toast(`Przeniesiono z rozsunięciem do ${xaAddr(D.r0, D.c0)} (Ctrl+Z cofa)`, 'ok');
}

// Ctrl+przeciąganie zakładki Pracy = kopia zakładki w nowym miejscu (jedno Ctrl+Z)
addEventListener('pointerdown', e => { if (e.target && e.target.closest && e.target.closest('#sheettabs .stab')) AGN.tabCtrl = agnCtl(e); }, true);
addEventListener('pointerup', e => { if (e.target && e.target.closest && e.target.closest('#sheettabs')) AGN.tabCtrl = agnCtl(e); }, true);
tabDragMove = (o => function (key, beforeKey) {
  if (!AGN.tabCtrl) return o.apply(this, arguments); AGN.tabCtrl = false;
  if (key[0] !== 'p') { toast('Kopię przeciąganiem (Ctrl) można zrobić tylko dla zakładki Pracy (D/C). Sytuację kopiuje „＋ Nowy dzień”.', 'warn'); return; }
  const n0 = undoStack.length; tabCopy(key); if (undoStack.length === n0) return; const nk = 'p:' + S.cur; o.call(this, nk, beforeKey === key ? null : beforeKey); agfUndoMerge('Kopia zakładki (przeciągnięcie z Ctrl)', n0);
})(tabDragMove);

// pole nazwy (adres): kliknij, wpisz A1 / B5:C9 / nazwę / numer pociągu, Enter
function agnAddr(s) { const m = /^\$?([A-Z]{1,3})\$?(\d{1,6})$/i.exec(s.trim()); if (!m) return null; let c = 0; for (const ch of m[1].toUpperCase()) c = c * 26 + ch.charCodeAt(0) - 64; return { r: +m[2] - (XA.sh() ? 1 : 4), c: c - 1 }; }
async function agnNameGo(txt) {
  const v = String(txt || '').trim(); if (!v) return; const parts = v.split(':'); const A = agnAddr(parts[0]), B = parts[1] ? agnAddr(parts[1]) : A;
  if (A && B && parts.length <= 2) { const nR = XA.nR(), nC = XA.nC(); if (A.r < 0 || B.r < 0 || A.c >= nC || B.c >= nC || A.r >= nR || B.r >= nR) { toast(`Adres ${v.toUpperCase()} jest poza arkuszem`, 'warn'); return; } agnSel(Math.min(A.r, B.r), Math.min(A.c, B.c), Math.max(A.r, B.r), Math.max(A.c, B.c)); const sh = XA.sh(); if (sh) { const s = sh.sel; const t = { r: s.r, c: s.c }; s.r = Math.min(A.r, B.r); s.c = Math.min(A.c, B.c); sh.vis(); s.r = t.r; s.c = t.c; } agnFocusGrid(); return; }
  if (S.names && S.names[v.toUpperCase().replace(/\s+/g, '_')]) { xaGotoName(v); return; }
  const o = uiPrompt; uiPrompt = async () => v; try { await xlGoto(); } finally { uiPrompt = o; } // tekst – jak „Przejdź do” (numer pociągu, obieg, dzień)
}
document.addEventListener('click', e => { const el = e.target && e.target.closest && e.target.closest('#fxName'); if (!el || !S || S.view !== 'grid') return; e.stopImmediatePropagation(); if (el.isContentEditable) return;
  AGN.nb = el.textContent; el.contentEditable = 'true'; el.classList.add('agned'); el.focus(); const rg = document.createRange(); rg.selectNodeContents(el); const s = getSelection(); s.removeAllRanges(); s.addRange(rg); }, true);
document.addEventListener('keydown', e => { const el = e.target; if (!el || el.id !== 'fxName' || !el.isContentEditable) return; e.stopPropagation();
  if (e.key === 'Enter') { e.preventDefault(); e.stopImmediatePropagation(); const v = el.textContent; el.contentEditable = 'false'; el.classList.remove('agned'); agnNameGo(v).finally(() => fxUpdate()); }
  else if (e.key === 'Escape') { e.preventDefault(); el.contentEditable = 'false'; el.classList.remove('agned'); el.textContent = AGN.nb || ''; agnFocusGrid(); } }, true);
document.addEventListener('focusout', e => { const el = e.target; if (el && el.id === 'fxName' && el.isContentEditable) { el.contentEditable = 'false'; el.classList.remove('agned'); setTimeout(() => { try { fxUpdate(); } catch (er) { } }, 0); } }, true);

/* ---------------- wygląd ---------------- */
document.head.append(h('style', {}, `
.agnkt{position:fixed;z-index:100000;min-width:16px;height:16px;padding:0 3px;font:700 11px/16px Segoe UI,Arial;color:#fff;background:#444;border:1px solid #fff;border-radius:3px;text-align:center;pointer-events:none;box-shadow:0 1px 3px rgba(0,0,0,.4)}
#fxBar.agnfxx{height:auto!important;align-items:flex-start}#fxBar.agnfxx #fxInp{display:none}#agnFxTa{display:none}#fxBar.agnfxx #agnFxTa{display:block;flex:1;min-height:64px;resize:vertical;font:inherit;white-space:pre-wrap}
#fxName.agned{background:#fff;outline:2px solid #217346;cursor:text}
.agnscl{margin:0 8px;padding:0 6px;font-weight:700;color:#fff;background:#217346;border-radius:3px;cursor:pointer}
td.agnfp{outline:2px dashed #217346!important;outline-offset:-2px}
.agnrs td[data-c="0"]{cursor:row-resize!important}
.agnrsl{position:fixed;left:0;right:0;height:0;border-top:2px dashed #217346;z-index:100000;pointer-events:none;font:600 11px Arial;color:#217346}
#agnAll{position:fixed;z-index:60;width:0;height:0;border-top:11px solid #9aa5b1;border-right:11px solid transparent;cursor:cell;display:none}
#agnAll:hover{border-top-color:#217346}
.agnins{border-style:dashed!important}
`));
setTimeout(() => { try { agnSclInd(); } catch (e) { } }, 0);

/* ---------------- Samouczek ---------------- */
try {
  TUT.splice(TUT.findIndex(t => t.g === 'Nowości') < 0 ? TUT.length : TUT.findIndex(t => t.g === 'Nowości'), 0,
    { g: 'Nowości', t: 'Nowe skróty klawiszowe jak w Excelu', ic: '⌨', kw: 'skróty klawisze excel format liczby waluta procent data czas obramowanie wypełnianie błyskawiczne ctrl+e alt+h wstążka f6 f12 zapisz jako ctrl+o otwórz scroll lock szybka analiza tabela notatki pasek formuły ctrl+shift+u shift+f11',
      s: ['Działają w każdej zakładce: Praca, PALIWO, PK+PH, Sytuacja, Liczniki, Oznaczenia, Parametry.',
        '<b>Ctrl+Shift+1</b> liczba 1 234,00 · <b>Ctrl+Shift+2</b> godzina · <b>Ctrl+Shift+3</b> data · <b>Ctrl+Shift+4</b> złote · <b>Ctrl+Shift+5</b> procent · <b>Ctrl+Shift+~</b> ogólny. Zmienia się tylko wygląd – liczba w komórce zostaje.',
        '<b>Ctrl+Shift+_</b> usuwa obramowanie. <b>Ctrl+\'</b> bierze wartość z komórki powyżej (do poprawienia), <b>Ctrl+Shift+\'</b> wpisuje ją od razu.',
        '<b>Ctrl+E</b> – wypełnianie błyskawiczne: wpisz 1–2 przykłady obok danych (np. z „Jan Kowalski” → „KOWALSKI”), naciśnij Ctrl+E – reszta wypełni się sama.',
        '<b>Alt</b> albo <b>Alt+H</b> pokazuje litery na wstążce – naciśnij literę zamiast klikać. <b>F6</b> przechodzi: wstążka → zakładki → arkusz.',
        '<b>F12</b> Zapisz jako, <b>Ctrl+O</b> Otwórz, <b>Shift+F11</b> nowy arkusz, <b>Ctrl+Shift+U</b> rozwija pasek formuły.',
        '<b>Ctrl+Q</b> szybka analiza (suma, średnia, licznik, min, max), <b>Ctrl+T</b> (albo Ctrl+L) formatuj jako tabelę, <b>Ctrl+Shift+O</b> zaznacza komórki z notatkami.',
        '<b>Ctrl+Shift+8</b> zaznacza cały blok danych, <b>Ctrl+Shift+Spacja</b> wszystko, <b>Ctrl+.</b> skacze po rogach zaznaczenia, <b>Ctrl+Backspace</b> pokazuje aktywną komórkę. <b>Scroll Lock</b> – strzałki przewijają (na dole napis SCROLL LOCK).'] },
    { g: 'Nowości', t: 'Mysz jak w Excelu', ic: '🖱', kw: 'mysz uchwyt wypełniania prawy przycisk kopiuj komórki wypełnij serią tylko formaty bez formatów wysokość wiersza zaznacz wszystko róg shift przeciąganie wstaw zakładka kopia pole adresu',
      s: ['Złap <b>prawym</b> przyciskiem kwadracik w rogu zaznaczenia i przeciągnij – po puszczeniu wybierz: <b>Kopiuj komórki</b>, <b>Wypełnij serią</b>, <b>Tylko formaty</b> albo <b>Bez formatów</b>.',
        'Dolną krawędź komórki w pierwszej kolumnie przeciągnij w dół – wiersz będzie wyższy. Dwuklik na tej krawędzi przywraca wysokość automatyczną.',
        'Szary trójkąt w lewym górnym rogu arkusza – kliknij, aby zaznaczyć wszystko.',
        'Przytrzymaj <b>Shift</b> i przeciągnij krawędź zaznaczenia – komórki przeniosą się, a pozostałe rozsuną (jak „wstaw wycięte”).',
        'Przytrzymaj <b>Ctrl</b> i przeciągnij zakładkę Pracy – powstanie jej kopia w tym miejscu.',
        'Kliknij pole adresu (lewy górny róg, np. „A4”), wpisz <b>B5</b> albo <b>B5:C9</b> i Enter – program zaznaczy te komórki.'] });
} catch (e) { console.warn('agN TUT', e); }
/* 10.32: jak w Excelu – F5 = Przejdź do (Ctrl+F5 dalej odświeża), F10 = skróty wstążki, F12 = Zapisz jako, End + strzałka = skok do końca danych */
addEventListener('keydown', e => {
  if (typeof S === 'undefined' || !S || S.view !== 'grid' || uiModalOpen() || e.ctrlKey || e.metaKey || e.altKey) return;
  const a = document.activeElement; if (a && (/^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName) || a.isContentEditable)) return; if (!XA.ok()) return; { const sh0 = XA.sh(); if (sh0 ? sh0.ed : (typeof G !== 'undefined' && G.ed)) return; }
  const sh = XA.sh(), stop = () => { e.preventDefault(); e.stopImmediatePropagation(); };
  if (e.key === 'F5' && !e.shiftKey) { stop(); AGN.endMode = false; sh ? ssGoto(sh) : xlGoto(); return; }
  if (e.key === 'F12' && !e.shiftKey) { stop(); AGN.endMode = false; xpOpen('saveas'); return; }
  if (e.key === 'F10' && !e.shiftKey) { stop(); AGN.endMode = false; agnKtTabs(); return; }
  if (e.key === 'End' && !e.shiftKey) { stop(); AGN.endMode = !AGN.endMode; toast(AGN.endMode ? 'Tryb End – naciśnij strzałkę, aby skoczyć do końca danych' : 'Tryb End wyłączony'); return; }
  if (AGN.endMode && /^Arrow/.test(e.key)) { stop(); AGN.endMode = false; (a || document.body).dispatchEvent(new KeyboardEvent('keydown', { key: e.key, code: e.code, ctrlKey: true, shiftKey: e.shiftKey, bubbles: true, cancelable: true })); return; }
  if (AGN.endMode && !['Shift', 'Control', 'Alt', 'Meta'].includes(e.key)) AGN.endMode = false;
}, true);
