/* =====================================================================
   agF – mechanizmy „jak w Excelu” wspólne dla WSZYSTKICH zakładek (Praca i arkusze SimpleSheet):
   1. Ctrl+klik / Ctrl+przeciąganie – kilka niesąsiadujących obszarów (także Ctrl+klik w nagłówek kolumny
      i w etykietę obiegu w Pracy). Formatowanie, Delete, Ctrl+Enter, F4, Ctrl+D/R, suma na pasku stanu,
      kopiowanie – działają na sumie obszarów.
   2. Schowek 1:1 – wartości + formaty (kolor, tło, pogrubienie, kursywa, rozmiar, czcionka…) między
      zakładkami i z/do Excela (tekst + HTML); wklejenie na większe zaznaczenie powiela blok jak Excel.
   3. Menu prawego przycisku – wspólne (Notatka, Shift+F10 / klawisz menu w każdej zakładce).
   4. Uchwyt wypełniania – serie liczb / dat / godzin / dni tygodnia / miesięcy, Ctrl = kopiuj zamiast serii,
      formaty idą razem z wartościami, dwuklik = do końca danych; w Pracy i w każdym arkuszu.
   5. Skróty: Ctrl+PgUp/PgDn (zakładki), środkowy przycisk myszy (autoprzewijanie), Alt+Enter w edycji
      (nowy wiersz w komórce), Ctrl+Shift+V / Ctrl+Alt+V w arkuszach, AltGr (ą ę ś…) nie uruchamia skrótów.
   ===================================================================== */
const AGF = { clip: null, keep: 0, fillCtrl: false, as: null, pasting: 0 };
const agfAltGr = e => !!(e && ((e.getModifierState && e.getModifierState('AltGraph')) || (e.ctrlKey && e.altKey)));
const agfCtrl = e => !!(e && (e.ctrlKey || e.metaKey) && !agfAltGr(e));
const agfInGrid = el => !!(el && el.closest && el.closest('#gridwrap, .gridwrap.ss'));
const agfNorm = t => String(t == null ? '' : t).replace(/\r/g, '').replace(/\n+$/, '');
const agfRectOf = s => ({ r0: Math.min(s.r, s.ar), r1: Math.max(s.r, s.ar), c0: Math.min(s.c, s.ac), c1: Math.max(s.c, s.ac) });

/* ---------------- 1. ZAZNACZENIE WIELOKROTNE ---------------- */
function agfXs() { const sh = XA.sh(); if (sh) return sh._xs || (sh._xs = []); if (!G._xs) G._xs = []; return G._xs; }
function agfRects() { const xs = XA.ok() ? agfXs() : []; return [...xs, XA.rect()]; }
function agfMulti() { return XA.ok() && agfXs().length > 0; }
function agfRepaint() { const sh = XA.sh(); if (sh) sh.paint(); else if (XA.grid()) paintSel(); }
function agfClearXs(repaint) { const sh = XA.sh(); const L = sh ? sh._xs : G._xs; if (L && L.length) { L.length = 0; if (repaint) agfRepaint(); } }
function agfAddRect() { const xs = agfXs(); const R = XA.rect(); if (!xs.some(x => x.r0 === R.r0 && x.r1 === R.r1 && x.c0 === R.c0 && x.c1 === R.c1)) xs.push(R); }
(function () {
  const P = SimpleSheet.prototype;
  // malowanie dodatkowych obszarów
  const oPaint = P.paint; P.paint = function () {
    if (this.wrap) $$('.agxs', this.wrap).forEach(td => td.classList.remove('agxs'));
    const r = oPaint.apply(this, arguments);
    if (this._xs && this._xs.length && this.tds) for (const R of this._xs) for (let i = R.r0; i <= R.r1; i++) for (let j = R.c0; j <= R.c1; j++) { const td = this.tds[i] && this.tds[i][j]; if (td) td.classList.add('insel', 'agxs'); }
    return r;
  };
  const oSet = P.setSel; P.setSel = function (r, c, ext) { if (!AGF.keep && !ext && this._xs) this._xs.length = 0; return oSet.apply(this, arguments); };
  // komórki zaznaczenia = suma obszarów (formatowanie, Delete, Ctrl+Enter, F4, zamień, pasek stanu)
  const oCells = P.cells; P.cells = function () {
    const base = oCells.apply(this, arguments); if (!this._xs || !this._xs.length) return base;
    const seen = new Set(base.map(x => x.r + ',' + x.c)); const out = base.slice(); const RR = this.rows, CC = this.cols;
    for (const R of this._xs) for (let r = R.r0; r <= R.r1; r++) for (let c = R.c0; c <= R.c1; c++) { const k = r + ',' + c; if (seen.has(k) || !RR[r] || !CC[c]) continue; seen.add(k); out.push({ row: RR[r], col: CC[c], r, c }); }
    return out;
  };
  // Ctrl+D / Ctrl+R na kilku obszarach – każdy obszar osobno, jedno Ctrl+Z
  const oKey = P.key; P.key = function (e) {
    const k = String(e && e.key || '').toLowerCase();
    if (!this.ed && this._xs && this._xs.length && e && agfCtrl(e) && !e.shiftKey && (k === 'd' || k === 'r')) {
      if (e.preventDefault) e.preventDefault(); if (e.stopPropagation) e.stopPropagation();
      const keep = this._xs.slice(), s0 = { ...this.sel }; const all = [...keep, agfRectOf(s0)];
      agfUndoGroup(k === 'd' ? 'Wypełnij w dół (kilka obszarów)' : 'Wypełnij w prawo (kilka obszarów)', () => { for (const R of all) { this._xs = []; Object.assign(this.sel, { ar: R.r0, ac: R.c0, r: R.r1, c: R.c1 }); oKey.call(this, { key: e.key, ctrlKey: true, preventDefault() { }, stopPropagation() { } }); } });
      this._xs = keep; Object.assign(this.sel, s0); this.paint(); return;
    }
    return oKey.apply(this, arguments);
  };
  // Praca
  const oPS = paintSel; let mine = [];
  paintSel = function () {
    for (const td of mine) td.classList.remove('insel', 'agxs'); mine = [];
    const r = oPS.apply(this, arguments);
    if (G._xs && G._xs.length) for (const R of G._xs) for (let i = R.r0; i <= R.r1; i++) for (let j = R.c0; j <= R.c1; j++) { const td = G.tds[i] && G.tds[i][j]; if (td) { td.classList.add('insel', 'agxs'); mine.push(td); } }
    if (G._xs && G._xs.length) try { agfGridStat(); } catch (e) { }
    return r;
  };
  const oSS = setSel; setSel = function (r, c, extend) { if (!AGF.keep && !extend && G._xs) G._xs.length = 0; return oSS.apply(this, arguments); };
  const oSC = selectedCells; selectedCells = function (onlyEditable = true) {
    const base = oSC.apply(this, arguments); if (!G._xs || !G._xs.length) return base;
    const seen = new Set(base.map(x => x.r + ',' + x.c)); const out = base.slice();
    for (const R of G._xs) for (let r = R.r0; r <= R.r1; r++) for (let c = R.c0; c <= R.c1; c++) { const k = r + ',' + c; const row = G.rows[r], col = G.cols[c]; if (seen.has(k) || !row || !col) continue; seen.add(k); if (!onlyEditable || isEditable(row, col)) out.push({ r, c, row, col }); }
    return out;
  };
  const oSelect = XA.select; XA.select = function (r0, c0, r1, c1) { if (!AGF.keep) agfClearXs(false); const sh = XA.sh(); if (sh) { const R = Math.max(0, sh.rows.length - 1), C = Math.max(0, sh.cols.length - 1), cl = (v, m) => Math.max(0, Math.min(m, v)); r1 = r1 == null ? r0 : r1; c1 = c1 == null ? c0 : c1; return oSelect.call(this, cl(r0, R), cl(c0, C), cl(r1, R), cl(c1, C)); } return oSelect.apply(this, arguments); };
  const oOpen = openTab; openTab = function () { if (G._xs) G._xs.length = 0; return oOpen.apply(this, arguments); };
  // pasek stanu: suma / licznik z całego zaznaczenia wielokrotnego
  const oStat = ssSelStat; ssSelStat = function (sh) { const r = oStat.apply(this, arguments); try { if (sh._xs && sh._xs.length) { const el = $('#stSel'); if (el) el.innerHTML = el.innerHTML.replace(/Zaznaczono: <b>[^<]*<\/b>/, `Zaznaczono: <b>${sh.cells().length} kom.</b> w <b>${sh._xs.length + 1}</b> obszarach`); } } catch (e) { } return r; };
})();
function agfGridStat() {
  const el = $('#stSel'); if (!el || !XA.grid()) return; const p = curPraca(); const cs = selectedCells(false); let filled = 0, km = 0, n = 0, sum = 0, cnt = 0;
  for (const x of cs) { const rw = x.row, c = x.col; if (c.date && !rw.sum && runsOn(rw.r, c.date) && vehTokens(getCell(p, rw.r.uid, c.date)).length) { filled++; km += (+rw.r.km || 0); }
    if (c.k === 'km' && !rw.sum) { n++; sum += +rw.r.km || 0; } if (String(cellText(rw, c, p) || '').trim()) cnt++; }
  el.innerHTML = (n ? `<span class="selsum">Suma KM: <b>${NFA.format(Math.round(sum * 10) / 10)}</b> · Licznik: <b>${n}</b></span>` : '') + `Zaznaczono: <b>${cs.length} kom.</b> w <b>${G._xs.length + 1}</b> obszarach · niepuste: <b>${cnt}</b> · obsadzone: <b>${filled}</b> · Σ km obsadzonych: <b>${kmI(km)}</b>`;
}
// jedno Ctrl+Z dla kilku operacji (obszarów)
function agfUndoGroup(label, fn, defer) {
  const n0 = undoStack.length; let res; try { res = fn(); } finally { if (defer) setTimeout(() => agfUndoMerge(label, n0), 0); else agfUndoMerge(label, n0); }
  return res;
}
// scala wpisy cofania od pozycji n0 w jeden (defer: wklejanie z formatem w arkuszu dopisuje swój wpis w setTimeout)
function agfUndoMerge(label, n0) {
  {
    const ops = undoStack.splice(n0);
    if (ops.length === 1) undoStack.push(ops[0]);
    else if (ops.length > 1) {
      if (ops.every(o => !o.custom && o.batch && !o.fmt) && new Set(ops.map(o => o.batch[0] && o.batch[0].p)).size === 1) undoStack.push({ label, batch: ops.flatMap(o => o.batch) });
      else if (ops.every(o => o.custom)) undoStack.push({ label, custom: true, view: S.view, undo: () => { for (const o of [...ops].reverse()) o.undo(); }, redo: () => { for (const o of ops) o.redo(); } });
      else undoStack.push({ label, custom: true, view: S.view, undo: () => { for (const o of [...ops].reverse()) agfOpRun(o, false); XA.refresh(); }, redo: () => { for (const o of ops) agfOpRun(o, true); XA.refresh(); } });
    }
  }
}
function agfOpRun(op, redo) {
  if (op.custom) return redo ? op.redo() : op.undo(); const p = S.prace.find(x => x.id === op.batch[0].p); if (!p) return;
  for (const b of (redo ? op.batch : [...op.batch].reverse())) { const val = redo ? b.v : b.old; if (b.f.startsWith('d:')) setCellRaw(p, b.u, b.f.slice(2), val); else { const fr = findRow(p, b.u); if (fr) { fr.r[b.f] = val; const fl = redo ? b.fl2 : b.fl; if (fl) { if (fl.c === undefined) delete fr.r.carry; else fr.r.carry = fl.c; if (fl.e === undefined) delete fr.r.edited; else fr.r.edited = { ...fl.e }; } } } }
  if (op.fmt) fmtPut(op.fmt.keys, redo ? op.fmt.news : op.fmt.olds); afterChange(op.batch);
}
// mysz: Ctrl+klik dodaje obszar, zwykły klik czyści dodatkowe obszary
document.addEventListener('mousedown', e => {
  if (e.button !== 0 || !S || S.view !== 'grid' || !agfInGrid(e.target) || !XA.ok()) return;
  if (e.target.closest('.editor,.ac,.ssfh,.sytg,button,input')) return;
  const cell = e.target.closest('td[data-r], th[data-hc]'); if (!cell) return;
  if (agfCtrl(e)) { agfAddRect(); AGF.keep++; setTimeout(() => { AGF.keep = Math.max(0, AGF.keep - 1); }, 400); }
  else if (!e.shiftKey) agfClearXs(false);
}, true);
// Ctrl+klik w nagłówek kolumny arkusza – po kliknięciu (handler „click”) obszary zostają
document.addEventListener('click', e => { if (agfCtrl(e) && agfInGrid(e.target) && e.target.closest('th[data-hc]')) setTimeout(agfRepaint, 0); }, true);
// Enter / Shift+Enter / Tab / Shift+Tab w zaznaczonym obszarze – kursor chodzi po obszarze, obszar zostaje (jak w Excelu)
document.addEventListener('keydown', e => {
  if (!S || S.view !== 'grid' || (e.key !== 'Enter' && e.key !== 'Tab') || e.ctrlKey || e.metaKey || e.altKey || !agfInGrid(e.target) || e.target.closest('.editor') || uiModalOpen() || !XA.ok()) return;
  const sh = XA.sh(); if (sh ? sh.ed : G.ed) return; const host = sh || G; const xs = agfXs();
  const inFrame = host._frame && xs.length === 1 && xs[0] === host._frame; const R = inFrame ? host._frame : XA.rect();
  if (!inFrame && (xs.length || (R.r0 === R.r1 && R.c0 === R.c1))) return; // jedna komórka – dotychczasowe działanie (Enter = edycja)
  e.preventDefault(); e.stopImmediatePropagation(); const s = host.sel; let r = inFrame ? s.r : s.ar, c = inFrame ? s.c : s.ac; const back = e.shiftKey;
  if (e.key === 'Enter') { r += back ? -1 : 1; if (r > R.r1) { r = R.r0; c = c + 1 > R.c1 ? R.c0 : c + 1; } else if (r < R.r0) { r = R.r1; c = c - 1 < R.c0 ? R.c1 : c - 1; } }
  else { c += back ? -1 : 1; if (c > R.c1) { c = R.c0; r = r + 1 > R.r1 ? R.r0 : r + 1; } else if (c < R.c0) { c = R.c1; r = r - 1 < R.r0 ? R.r1 : r - 1; } }
  host._frame = R; if (sh) sh._xs = [R]; else G._xs = [R]; Object.assign(s, { r, c, ar: r, ac: c }); AGF.keep++; try { if (sh) { sh.paint(); sh.vis(); } else { paintSel(); ensureVisible(r, c); } } finally { AGF.keep--; }
}, true);
// klawisze ruchu kasują zaznaczenie wielokrotne (jak w Excelu)
document.addEventListener('keydown', e => {
  if (!S || S.view !== 'grid' || !agfInGrid(e.target) || e.target.closest('.editor') || !agfMulti()) return;
  const k = e.key; const nav = /^(Arrow|Page|Home$|End$|Tab$|Escape$)/.test(k) || (agfCtrl(e) && k.toLowerCase() === 'a') || (k === ' ' && (e.shiftKey || agfCtrl(e)));
  if (nav) agfClearXs(k === 'Escape');
}, true);
// Ctrl+D / Ctrl+R w Pracy na kilku obszarach
document.addEventListener('keydown', e => {
  if (!S || S.view !== 'grid' || !XA.grid() || G.ed || !G._xs || !G._xs.length || !agfCtrl(e) || e.shiftKey) return; const k = e.key.toLowerCase(); if (k !== 'd' && k !== 'r') return;
  if (e.target && /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName)) return;
  e.preventDefault(); e.stopImmediatePropagation(); const keep = G._xs.slice(), s0 = { ...G.sel }; const all = [...keep, agfRectOf(s0)];
  agfUndoGroup(k === 'd' ? 'Wypełnij w dół (kilka obszarów)' : 'Wypełnij w prawo (kilka obszarów)', () => { for (const R of all) { G._xs = []; Object.assign(G.sel, { ar: R.r0, ac: R.c0, r: R.r1, c: R.c1 }); fillDir(k === 'd' ? 'down' : 'right'); } });
  G._xs = keep; Object.assign(G.sel, s0); paintSel();
}, true);

/* ---------------- 2. SCHOWEK 1:1 (wartości + formaty, między zakładkami i z Excelem) ---------------- */
const AGF_FMT_KEYS = ['fc', 'bg', 'b', 'i', 'u', 's', 'fs', 'ff', 'al', 'va', 'wr', 'bd', 'bdc', 'nf', 'dp', 'in', 'rot'];
function agfFmtCopy(f) { if (!f) return null; const o = {}; for (const k of AGF_FMT_KEYS) if (f[k] != null && f[k] !== '') o[k] = typeof f[k] === 'object' ? JSON.parse(JSON.stringify(f[k])) : f[k]; return Object.keys(o).length ? o : null; }
// tekst komórki tak, jak kopiuje go zakładka (arkusz: wartość, Praca: tekst + propozycja)
function agfCellTxt(r, c) {
  const sh = XA.sh(); const row = XA.row(r), col = XA.col(c); if (!row || !col) return '';
  if (sh) { if (row._new) return ''; const v = sh.val(row, col); return String(v == null ? '' : v); }
  const p = curPraca(); let t = cellText(row, col, p); if (!t && col.date && !row.sum && row.r && propOn(row.ob, row.r.uid, col.date)) t = row.ob.prop.v; return String(t == null ? '' : t);
}
// obszary do skopiowania: jeden prostokąt albo (jak Excel) kilka z tymi samymi wierszami / kolumnami
function agfCopyGrid() {
  const rects = agfRects(); if (rects.length === 1) { const R = rects[0]; const rr = [], cc = []; for (let r = R.r0; r <= R.r1; r++) rr.push(r); for (let c = R.c0; c <= R.c1; c++) cc.push(c); return { rows: rr, cols: cc }; }
  const sameR = rects.every(R => R.r0 === rects[0].r0 && R.r1 === rects[0].r1), sameC = rects.every(R => R.c0 === rects[0].c0 && R.c1 === rects[0].c1);
  const span = (a, b) => { const o = []; for (let i = a; i <= b; i++) o.push(i); return o; };
  if (sameR) return { rows: span(rects[0].r0, rects[0].r1), cols: [...new Set(rects.flatMap(R => span(R.c0, R.c1)))].sort((a, b) => a - b) };
  if (sameC) return { rows: [...new Set(rects.flatMap(R => span(R.r0, R.r1)))].sort((a, b) => a - b), cols: span(rects[0].c0, rects[0].c1) };
  return null;
}
const agfCssColor = v => /^#[0-9a-f]{3,8}$/i.test(String(v || '')) || /^[a-z]{3,20}$/i.test(String(v || ''));
function agfHtml(M, F) {
  const css = f => { if (!f) return ''; let s = ''; if (f.fc && agfCssColor(f.fc)) s += `color:${f.fc};`; if (f.bg && agfCssColor(f.bg)) s += `background:${f.bg};`; if (f.b) s += 'font-weight:700;'; else if (f.b != null) s += 'font-weight:400;'; if (f.i) s += 'font-style:italic;';
    const td = [f.u && 'underline', f.s && 'line-through'].filter(Boolean).join(' '); if (td) s += `text-decoration:${td};`; if (+f.fs > 0) s += `font-size:${Math.round(+f.fs * 7.5) / 10}pt;`; if (f.ff) s += `font-family:'${String(f.ff).replace(/["'<>;{}\\&]/g, '')}';`;
    if (/^(left|center|right)$/.test(f.al || '')) s += `text-align:${f.al};`; if (f.wr) s += 'white-space:normal;'; return s; };
  const body = M.map((a, i) => '<tr>' + a.map((v, j) => { const f = F && F[i] && F[i][j]; const st = css(f); return `<td${st ? ` style="${st}"` : ''}>${esc(String(v == null ? '' : v))}</td>`; }).join('') + '</tr>').join('');
  return `<html><head><meta charset="utf-8"></head><body><table border="0" cellspacing="0" cellpadding="0" style="border-collapse:collapse">${body}</table></body></html>`;
}
// formaty z HTML (Excel, Arkusze Google, inny program): kolor, tło, pogrubienie, kursywa, podkreślenie, rozmiar, czcionka
function agfHtmlParse(html) {
  try {
    const doc = new DOMParser().parseFromString(String(html || ''), 'text/html'); const tbl = doc.querySelector('table'); if (!tbl) return null;
    const cls = {}; for (const st of doc.querySelectorAll('style')) { const txt = st.textContent.replace(/<!--|-->/g, ''); for (const m of txt.matchAll(/([^{}]+)\{([^}]*)\}/g)) for (const sel of m[1].split(',')) { const mm = /^\s*(?:td)?\.([\w-]+)\s*$/i.exec(sel); if (mm) cls[mm[1]] = (cls[mm[1]] || '') + ';' + m[2]; } }
    const decl = s => { const o = {}; for (const part of String(s || '').split(';')) { const i = part.indexOf(':'); if (i < 0) continue; o[part.slice(0, i).trim().toLowerCase()] = part.slice(i + 1).trim().replace(/\s*!important$/, ''); } return o; };
    const col = v => { v = String(v || '').trim().toLowerCase(); if (!v || /^(windowtext|auto|transparent|inherit|initial|none|black|#000|#000000|rgb\(0, ?0, ?0\))$/.test(v)) return null; const m = /^rgb\((\d+),\s*(\d+),\s*(\d+)\)$/.exec(v); if (m) return '#' + [m[1], m[2], m[3]].map(x => (+x).toString(16).padStart(2, '0')).join(''); if (/^#[0-9a-f]{3,6}$/.test(v)) return v; if (/^[a-z]{3,20}$/.test(v)) return v; return null; };
    const bgc = v => { const c = col(String(v || '').split(/\s+/)[0]); return c && !/^(white|#fff|#ffffff)$/.test(c) ? c : null; };
    const fmtOf = el => {
      const d = {}; for (const c of (el.getAttribute('class') || '').split(/\s+/)) if (cls[c]) Object.assign(d, decl(cls[c])); Object.assign(d, decl(el.getAttribute('style')));
      // znaczniki wewnątrz komórki (<b>, <i>, <font color>, <span style>)
      for (const x of el.querySelectorAll('*')) { const t = x.tagName; if (t === 'B' || t === 'STRONG') d['font-weight'] = '700'; if (t === 'I' || t === 'EM') d['font-style'] = 'italic'; if (t === 'U') d['text-decoration'] = (d['text-decoration'] || '') + ' underline'; if (t === 'S' || t === 'STRIKE') d['text-decoration'] = (d['text-decoration'] || '') + ' line-through'; if (t === 'FONT' && x.getAttribute('color')) d.color = x.getAttribute('color'); if (x.getAttribute('style')) { const q = decl(x.getAttribute('style')); for (const k of ['color', 'font-weight', 'font-style', 'text-decoration', 'font-size', 'font-family']) if (q[k]) d[k] = q[k]; } }
      if (el.getAttribute('bgcolor')) d.background = el.getAttribute('bgcolor');
      const f = {}; const fc = col(d.color); if (fc) f.fc = fc; const bg = bgc(d['background-color'] || d.background); if (bg) f.bg = bg;
      if (/^(bold|bolder|[6-9]00)$/.test(d['font-weight'] || '')) f.b = 1; if (/italic/.test(d['font-style'] || '')) f.i = 1;
      if (/underline/.test(d['text-decoration'] || '') || /single|double/.test(d['text-underline-style'] || '')) f.u = 1; if (/line-through/.test(d['text-decoration'] || '')) f.s = 1;
      const fs = /^([\d.]+)\s*(pt|px)?$/.exec(d['font-size'] || ''); if (fs) { const px = fs[2] === 'px' ? +fs[1] : +fs[1] * 4 / 3; /* 10.13: rozmiar z Excela nie jest przenoszony */ }
      const ff = String(d['font-family'] || '').split(',')[0].replace(/["']/g, '').trim(); if (ff && !/^(calibri|sans-serif|serif|arial)$/i.test(ff)) f.ff = ff;
      const al = String(d['text-align'] || el.getAttribute('align') || '').toLowerCase(); if (/^(center|right)$/.test(al)) f.al = al;
      return Object.keys(f).length ? f : null;
    };
    const V = [], F = []; const span = []; // rowspan
    [...tbl.rows].forEach((tr, i) => { const a = V[i] = V[i] || [], fa = F[i] = F[i] || []; let j = 0; for (const td of tr.cells) { while (a[j] !== undefined) j++; const cs = Math.max(1, +td.colSpan || 1), rs = Math.max(1, +td.rowSpan || 1); const t = (td.innerText != null ? td.innerText : td.textContent || '').replace(/ /g, ' ').replace(/\s*\n\s*/g, ' ').trim(); const f = fmtOf(td);
      for (let y = 0; y < rs; y++) for (let x = 0; x < cs; x++) { const A = V[i + y] = V[i + y] || [], FA = F[i + y] = F[i + y] || []; A[j + x] = x || y ? '' : t; FA[j + x] = f; } j += cs; } });
    void span; const w = Math.max(...V.map(a => a.length)); return { v: V.map(a => Array.from({ length: w }, (_, j) => a[j] == null ? '' : a[j])), f: F.map(a => Array.from({ length: w }, (_, j) => a[j] || null)) };
  } catch (e) { return null; }
}
// zapamiętuje skopiowany blok we wszystkich schowkach programu (arkusze, Praca, wspólny)
function agfPrime(t, F, sumIdx) {
  const has = F && F.some(a => a && a.some(Boolean));
  SimpleSheet._clip = has ? { t, f: F.map(a => a.map(f => f ? JSON.parse(JSON.stringify(f)) : null)) } : null;
  G.clip = { tsv: t, fmt: F ? F.map(a => a.map(f => f ? { ...f } : null)) : null, sumIdx: sumIdx || [], t: Date.now() };
}
// Ctrl+C / Ctrl+X: zwraca { t, html } albo null (gdy nie wolno – np. różne obszary)
function agfCopy(cut) {
  const sh = XA.sh(); const multi = agfMulti();
  if (multi && cut) { toast('Wycinanie nie działa dla zaznaczeń wielokrotnych – zaznacz jeden obszar (jak w Excelu)', 'warn'); return null; }
  const g = agfCopyGrid(); if (!g) { toast('Tego polecenia nie można użyć dla zaznaczeń wielokrotnych – zaznacz obszary w tych samych wierszach albo kolumnach (jak w Excelu)', 'warn'); return null; }
  let t; let sumIdx = [];
  if (!multi) {
    if (sh) { t = sh.tsv(); if (cut && !xaRo()) { const n = sh.set(sh.cells().map(x => ({ ...x, v: '' })), sh.cfg.name + ': wycięcie'); toast(`Wycięto ${n} kom.`); } else toast(`Skopiowano ${g.rows.length * g.cols.length} kom.`); }
    else { t = copyTSV(!!cut && !xaRo()); sumIdx = (G.clip && G.clip.sumIdx) || []; }
  } else {
    t = g.rows.map(r => g.cols.map(c => agfCellTxt(r, c).replace(/[\t\r\n]+/g, ' ')).join('\t')).join('\n');
    if (!sh) { try { xfClipRec(); } catch (e) { } g.rows.forEach((r, i) => { if (G.rows[r] && G.rows[r].sum) sumIdx.push(i); }); }
    toast(`Skopiowano ${g.rows.length * g.cols.length} kom. z ${agfRects().length} obszarów`);
  }
  const F = g.rows.map(r => g.cols.map(c => agfFmtCopy(XA.fmt(r, c))));
  const M = ssParseTsv(String(t)); agfPrime(t, F, sumIdx);
  AGF.clip = { t, f: F, tab: curTabKey(), at: Date.now() };
  return { t, html: agfHtml(M, F) };
}
async function agfClipWrite(x) {
  if (!x) return; agfRemember(x); try { if (navigator.clipboard && window.ClipboardItem && navigator.clipboard.write && !agfPlainOnly()) { await navigator.clipboard.write([new ClipboardItem({ 'text/plain': new Blob([x.t], { type: 'text/plain' }), 'text/html': new Blob([x.html], { type: 'text/html' }) })]); return; } } catch (e) { }
  try { await navigator.clipboard.writeText(x.t); } catch (e) { }
}
async function agfClipRead() {
  let text = '', html = '';
  try { if (navigator.clipboard && navigator.clipboard.read) { const items = await navigator.clipboard.read(); for (const it of items) { if (!text && it.types.includes('text/plain')) text = await (await it.getType('text/plain')).text(); if (!html && it.types.includes('text/html')) html = await (await it.getType('text/html')).text(); } } } catch (e) { }
  if (!text && !html) { try { if (navigator.clipboard && navigator.clipboard.readText) text = await navigator.clipboard.readText(); } catch (e) { } }
  if (!text && !html && AGF.clip && Date.now() - AGF.clip.at < 30 * 60e3) text = AGF.clip.t;
  if (!html) html = agfRecall(text);
  return { text, html };
}
const agfTile = (M, ny, nx) => { const o = []; for (let y = 0; y < ny; y++) for (const a of M) { const row = []; for (let x = 0; x < nx; x++) row.push(...a); o.push(row); } return o; };
// wklejenie: text (TSV) + opcjonalnie html; mode: undefined | 'values' | 'formats'
function agfPaste(text, html, mode, pre) {
  if (xaRo()) return; const sh = XA.sh(); if (!sh && !XA.grid()) return;
  text = String(text == null ? '' : text); let M = text.replace(/[\r\n\t]/g, '').trim() || /\t/.test(text) ? ssParseTsv(text) : null; let F = null; let sumIdx = [];
  const C = AGF.clip; const own = C && agfNorm(C.t) === agfNorm(text) && text !== '';
  if (own) { F = C.f; if (G.clip && agfNorm(G.clip.tsv) === agfNorm(text)) sumIdx = G.clip.sumIdx || []; }
  else if (html) { const X = agfHtmlParse(html); if (X) { if (!M) M = X.v; if (M && X.v.length === M.length && X.v[0].length === Math.max(...M.map(a => a.length))) F = X.f; } }
  if (!M) { if (own && C.f && C.f.some(a => a.some(Boolean))) M = C.f.map(a => a.map(() => '')); else { toast('Schowek jest pusty – nic nie wklejono', 'warn'); return; } }
  if (pre) { const o = pre(M, F); M = o.M; F = o.F; }
  const w = Math.max(...M.map(a => a.length)); M = M.map(a => Array.from({ length: w }, (_, j) => a[j] == null ? '' : String(a[j]))); if (F) F = F.map(a => Array.from({ length: w }, (_, j) => (a && a[j]) || null));
  const one = M.length === 1 && w === 1; const rects = agfRects();
  if (rects.length > 1 && !one) { toast('Tego polecenia nie można użyć dla zaznaczeń wielokrotnych – zaznacz jeden obszar (jak w Excelu)', 'warn'); return; }
  const clean = v => String(v == null ? '' : v).replace(/[\t\r\n]+/g, ' ');
  const doRect = R => {
    let MM = M, FF = F, SI = sumIdx; const H = R.r1 - R.r0 + 1, W = R.c1 - R.c0 + 1, h = M.length;
    if (!one && (H > h || W > w) && H % h === 0 && W % w === 0) { MM = agfTile(M, H / h, W / w); FF = F && agfTile(F, H / h, W / w); SI = []; for (let y = 0; y < H / h; y++) for (const i of sumIdx) SI.push(y * h + i); } /* jak Excel: zaznaczenie będące wielokrotnością bloku – blok się powiela */
    const t2 = MM.map(a => a.map(clean).join('\t')).join('\n');
    if (mode === 'formats') return agfPasteFormats(R, FF);
    agfPrime(t2, mode === 'values' ? null : FF, SI); if (!sh) { G.clip.t = Date.now(); }
    if (sh) { if (mode === 'values') SimpleSheet._clip = null; AGF.pasting++; try { sh.paste(t2); } finally { AGF.pasting--; } }
    else pasteTSV(t2, mode === 'values' ? 'values' : undefined);
  };
  const keepXs = agfXs().slice(), s0 = sh ? { ...sh.sel } : { ...G.sel };
  if (rects.length === 1 || sh) { if (sh && rects.length > 1 && mode !== 'formats') doRect(rects[rects.length - 1]); else if (rects.length === 1) doRect(rects[0]); else agfUndoGroup('Wklejenie do kilku obszarów', () => rects.forEach(R => { AGF.keep++; try { XA.select(R.r0, R.c0, R.r1, R.c1); } finally { AGF.keep--; } doRect(R); })); }
  else agfUndoGroup('Wklejenie do kilku obszarów', () => rects.forEach(R => { G._xs = []; Object.assign(G.sel, { ar: R.r0, ac: R.c0, r: R.r1, c: R.c1 }); doRect(R); }));
  if (rects.length > 1) { if (sh) { const s2 = SimpleSheet.active || sh; s2._xs = keepXs; Object.assign(s2.sel, s0); setTimeout(() => s2.paint(), 0); } else { G._xs = keepXs; Object.assign(G.sel, s0); paintSel(); } }
  if (own && C) C.at = Date.now();
}
/* Sytuacja: wklejony wpis jest wpisem ręcznym jak w źródle – bez pomarańczowego znacznika „różni się od Pracy”
   (o._p – komórki wklejone; zwykłe wpisanie z klawiatury znacznik przywraca) */
(function () {
  const o = sytuSet; sytuSet = function (day, r, k, v) {
    const res = o.apply(this, arguments);
    try { const D = S.sytu[day]; if (D && r && !r.lbl && !r.hala) { const x = D[r.id]; if (x) { const on = AGF.pasting > 0 && String(v == null ? '' : v).trim() !== ''; if (on) { x._p = x._p || {}; x._p[k] = 1; } else if (x._p) { delete x._p[k]; if (!Object.keys(x._p).length) delete x._p; } if (Object.keys(x).length === 0 || (Object.keys(x).length === 1 && x._p)) delete D[r.id]; } } } catch (e) { }
    return res;
  };
  const P = SimpleSheet.prototype, oR = P.render; P.render = function () {
    const res = oR.apply(this, arguments);
    try { const fn = this.cfg && this.cfg.fmtName; const m = /^SYTU (\d{4}-\d\d-\d\d)$/.exec(fn || ''); if (m && this.wrap) { const D = S.sytu && S.sytu[m[1]]; if (D) for (const td of this.wrap.querySelectorAll('td.sydf')) { const row = this.rows[+td.dataset.r], col = this.cols[+td.dataset.c]; const x = row && D[row.id]; if (x && x._p && col && x._p[col.k]) { td.classList.remove('sydf'); td.title = 'Wpis ręczny (wklejony). ' + String(td.title || '').replace(/^Wpis ręczny\.\s*/, ''); } } } } catch (e) { }
    return res;
  };
})();
// wklej tylko formaty (wszystkie zakładki) – jedno Ctrl+Z
function agfPasteFormats(R, F) {
  if (!F || !F.some(a => a.some(Boolean))) { toast('W schowku nie ma formatów – skopiuj komórki w programie albo w Excelu', 'warn'); return; }
  const keys = [], news = []; const h = F.length, w = F[0].length; const single = h === 1 && w === 1;
  const H = single ? R.r1 - R.r0 + 1 : Math.max(h, (R.r1 - R.r0 + 1) % h === 0 ? R.r1 - R.r0 + 1 : h), W = single ? R.c1 - R.c0 + 1 : Math.max(w, (R.c1 - R.c0 + 1) % w === 0 ? R.c1 - R.c0 + 1 : w);
  for (let i = 0; i < H; i++) for (let j = 0; j < W; j++) { const k = XA.fkey(R.r0 + i, R.c0 + j); if (!k) continue; const row = XA.row(R.r0 + i); if (row && row.lbl) continue; const f = F[i % h][j % w]; const old = (S.fmt || {})[k]; const n = f ? { ...JSON.parse(JSON.stringify(f)) } : {}; if (old && old.nt) n.nt = old.nt; keys.push(k); news.push(Object.keys(n).length ? n : null); }
  if (!keys.length) return; const st = fmtStore(); const olds = keys.map(k => st[k] ? JSON.parse(JSON.stringify(st[k])) : null);
  fmtPut(keys, news); const tab = curTabKey(); undoStack.push({ label: 'Wklejenie formatów', custom: true, view: S.view, tab, undo: () => { fmtPut(keys, olds); XA.refresh(); }, redo: () => { fmtPut(keys, news); XA.refresh(); } }); redoStack.length = 0;
  XA.refresh(); toast(`Wklejono formaty do ${keys.length} kom. (Ctrl+Z cofa)`, 'ok');
}
// zdarzenia schowka – jedna obsługa dla Pracy i wszystkich arkuszy
const agfClipOk = () => { if (!S || S.view !== 'grid' || uiModalOpen() || !XA.ok()) return false; const a = document.activeElement; if (a && (/^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName) || a.isContentEditable)) return false; if (!(agfInGrid(a) || a === document.body)) return false; const sh = XA.sh(); if (sh ? sh.ed : G.ed) return false; const sel = getSelection && getSelection(); if (sel && String(sel).length && sel.anchorNode && !agfInGrid(sel.anchorNode.parentElement)) return false; return true; };
for (const ev of ['copy', 'cut']) window.addEventListener(ev, e => {
  if (!agfClipOk()) return; e.preventDefault(); e.stopImmediatePropagation();
  const x = agfCopy(ev === 'cut'); if (!x) return; agfRemember(x); e.clipboardData.setData('text/plain', x.t); if (!agfPlainOnly()) e.clipboardData.setData('text/html', x.html);
}, true);
window.addEventListener('paste', e => {
  if (!agfClipOk()) return; e.preventDefault(); e.stopImmediatePropagation();
  const t0 = e.clipboardData.getData('text/plain'), h0 = e.clipboardData.getData('text/html'); agfPaste(t0, h0 || agfRecall(t0));
}, true);
// menu / wstążka: Wytnij, Kopiuj, Wklej, Wklej wartości / formaty / transpozycja / pomiń puste
xaCopy = async function (cut) { if (!XA.ok()) return; const x = agfCopy(cut); await agfClipWrite(x); };
xaPaste = async function (mode) {
  if (xaRo()) return; const { text, html } = await agfClipRead(); if (!text && !html) { toast('Schowek jest pusty', 'warn'); return; }
  if (mode === 'transpose') return agfPaste(text, html, null, (M, F) => { const T = (A, d) => { const o = []; A.forEach((a, i) => a.forEach((v, j) => { (o[j] = o[j] || [])[i] = v; })); return o.map(a => Array.from(a, v => v == null ? d : v)); }; return { M: T(M, ''), F: F ? T(F, null) : null }; });
  if (mode === 'skip') { const { r0, c0 } = XA.rect(); return agfPaste(text, html, null, (M, F) => ({ M: M.map((a, i) => a.map((v, j) => String(v).trim() === '' ? XA.txt(r0 + i, c0 + j) : v)), F: F ? F.map((a, i) => a.map((f, j) => String(M[i][j]).trim() === '' ? agfFmtCopy(XA.fmt(r0 + i, c0 + j)) : f)) : null })); }
  return agfPaste(text, html, mode === 'values' || mode === 'formats' ? mode : undefined);
};
if (typeof xlPasteSpecial === 'function') xlPasteSpecial = async function (mode) { if (!mode) return xaPasteSpecial(); return xaPaste(mode === 'all' ? null : mode); };
// Ctrl+Shift+V (wartości) i Ctrl+Alt+V (wklej specjalnie) – także w arkuszach
document.addEventListener('keydown', e => {
  if (!S || S.view !== 'grid' || !agfInGrid(e.target) || e.target.closest('.editor') || uiModalOpen() || !XA.ok()) return;
  if (e.getModifierState && e.getModifierState('AltGraph')) return;
  if (!(e.ctrlKey || e.metaKey) || e.key.toLowerCase() !== 'v') return;
  if (e.shiftKey && !e.altKey) { e.preventDefault(); e.stopImmediatePropagation(); xaPaste('values'); }
  else if (e.altKey && !e.shiftKey) { e.preventDefault(); e.stopImmediatePropagation(); xaPasteSpecial(); }
}, true);

/* ---------------- 3. MENU PRAWEGO PRZYCISKU ---------------- */
(function () {
  const o = xaCellItems; xaCellItems = function () {
    const L = o.apply(this, arguments);
    for (const it of L) { if (it && typeof it.t === 'string') { if (/Wstaw komentarz$/.test(it.t)) it.t = '📝 Wstaw notatkę (komentarz)'; else if (/Edytuj komentarz$/.test(it.t)) it.t = '📝 Edytuj notatkę (komentarz)'; else if (it.t === 'Usuń komentarz') it.t = 'Usuń notatkę (komentarz)'; } }
    const i = L.findIndex(it => it && it.t === 'Wklej specjalnie…'); if (i >= 0) L.splice(i, 0, { t: '📋 Wklej formatowanie', k: '', f: () => xaPaste('formats') });
    const j = L.findIndex(it => it && it.t === 'Usuń…'); const sh = XA.sh();
    const ex = sh && sh.cfg.ctxExtra ? sh.cfg.ctxExtra(sh) : []; const exIns = ex.some(x => /^(＋ )?Wstaw/.test(x.t || '') && x.f), exDel = ex.some(x => /^(🗑 )?Usuń wiersz/.test(x.t || '') && x.f);
    if (j >= 0 && sh) { const add = []; if (sh.cfg.addRow && !exIns) add.push({ t: 'Wstaw wiersz', k: 'Ctrl+Shift++', f: () => xaInsRow() }); if (sh.cfg.delRow && !exDel) add.push({ t: 'Usuń wiersz', k: 'Ctrl+-', f: () => xaDelRow() }); L.splice(j + 1, 0, ...add); }
    if (agfMulti()) L.unshift({ hd: `Zaznaczenie wielokrotne: ${agfRects().length} obszary` });
    return L;
  };
  const oSC = showContext; showContext = function (x, y, items) {
    const r = oSC.call(this, x, y, items); agfCtxFit(); return r;
  };
})();
// menu zawsze w całości na ekranie (pomiar bez animacji „pop”: offsetWidth/offsetHeight)
function agfCtxFit() { const c = typeof ctxEl !== 'undefined' ? ctxEl : null; if (!c || !c.isConnected) return; const H = c.offsetHeight, W = c.offsetWidth; let t = c.offsetTop, l = c.offsetLeft;
  if (t + H > innerHeight - 4) t = Math.max(4, innerHeight - H - 4); if (l + W > innerWidth - 4) l = Math.max(4, innerWidth - W - 4); c.style.top = t + 'px'; c.style.left = l + 'px'; }

/* ---------------- 4. UCHWYT WYPEŁNIANIA – serie jak w Excelu, formaty, dwuklik ---------------- */
const AGF_DNI = ['poniedziałek', 'wtorek', 'środa', 'czwartek', 'piątek', 'sobota', 'niedziela'], AGF_DNI3 = ['pon', 'wt', 'śr', 'czw', 'pt', 'sob', 'nd'];
const AGF_MIES = ['styczeń', 'luty', 'marzec', 'kwiecień', 'maj', 'czerwiec', 'lipiec', 'sierpień', 'wrzesień', 'październik', 'listopad', 'grudzień'], AGF_MIES3 = ['sty', 'lut', 'mar', 'kwi', 'maj', 'cze', 'lip', 'sie', 'wrz', 'paź', 'lis', 'gru'];
function agfCase(src, v) { return src === src.toUpperCase() ? v.toUpperCase() : src[0] === src[0].toUpperCase() ? v[0].toUpperCase() + v.slice(1) : v; }
// następne n wartości po src (kolejność wypełniania); ctrl = odwrócenie (kopiuj ↔ seria) jak w Excelu; null = kopiowanie
function agfSeries(src, n, ctrl) {
  const s = src.map(x => String(x == null ? '' : x).trim()); if (!s.length || s.some(x => x === '')) return null;
  const num = x => /^-?\d+([.,]\d+)?$/.test(x.replace(/[\s ]/g, '')) ? +x.replace(/[\s ]/g, '').replace(',', '.') : null;
  const dt = x => { let m = /^(\d{1,2})\.(\d{1,2})\.(\d{4})$/.exec(x); if (m) return { t: Date.UTC(+m[3], +m[2] - 1, +m[1]), f: 'pl' }; m = /^(\d{4})-(\d\d)-(\d\d)$/.exec(x); if (m) return { t: Date.UTC(+m[1], +m[2] - 1, +m[3]), f: 'iso' }; return null; };
  const tm = x => { const m = /^(\d{1,2}):(\d\d)$/.exec(x); return m && +m[1] < 48 && +m[2] < 60 ? +m[1] * 60 + +m[2] : null; };
  const lst = x => { const l = x.toLowerCase(); for (const L of [AGF_DNI, AGF_DNI3, AGF_MIES, AGF_MIES3]) { const i = L.indexOf(l); if (i >= 0) return { L, i }; } return null; };
  const step = (vals) => vals.length < 2 ? 1 : (vals[vals.length - 1] - vals[0]) / (vals.length - 1);
  const lin = (vals) => { const k = vals.length; if (k < 2) return null; const mx = (k - 1) / 2, my = vals.reduce((a, b) => a + b, 0) / k; let sxy = 0, sxx = 0; vals.forEach((v, i) => { sxy += (i - mx) * (v - my); sxx += (i - mx) * (i - mx); }); const b = sxy / sxx, a = my - b * mx; return i => a + b * i; };
  const N = s.map(num);
  if (N.every(v => v != null)) {
    const single = s.length === 1; if (single !== !!ctrl) return null; // jedna liczba – kopiuj (Ctrl – seria +1); kilka – seria (Ctrl – kopiuj)
    const f = single ? (i => N[0] + i + 1) : (g => i => g(s.length + i))(lin(N)); const dec = Math.max(0, ...s.map(x => (x.split(/[.,]/)[1] || '').length)); const comma = s.some(x => x.includes(','));
    return Array.from({ length: n }, (_, i) => { const t = (Math.round(f(i) * 10 ** dec) / 10 ** dec).toFixed(dec); return comma ? t.replace('.', ',') : t; });
  }
  if (ctrl) return null; // Ctrl przy datach / dniach = kopiowanie
  const D = s.map(dt); if (D.every(Boolean)) { const d = 864e5; const st = Math.round(step(D.map(x => x.t / d))) || 1; return Array.from({ length: n }, (_, i) => { const x = new Date(D[D.length - 1].t + st * d * (i + 1)); const y = x.getUTCFullYear(), m = String(x.getUTCMonth() + 1).padStart(2, '0'), dd = String(x.getUTCDate()).padStart(2, '0'); return D[0].f === 'iso' ? `${y}-${m}-${dd}` : `${dd}.${m}.${y}`; }); }
  const T = s.map(tm); if (T.every(v => v != null)) { const st = s.length === 1 ? 60 : Math.round(step(T)); return Array.from({ length: n }, (_, i) => { let v = ((T[T.length - 1] + st * (i + 1)) % 1440 + 1440) % 1440; return `${String(Math.floor(v / 60)).padStart(2, '0')}:${String(v % 60).padStart(2, '0')}`; }); }
  const Ls = s.map(lst); if (Ls.every(x => x && x.L === Ls[0].L)) { const L = Ls[0].L; const st = s.length === 1 ? 1 : Math.round(step(Ls.map(x => x.i))) || 1; return Array.from({ length: n }, (_, i) => agfCase(s[0], L[(((Ls[Ls.length - 1].i + st * (i + 1)) % L.length) + L.length) % L.length])); }
  return null;
}
// wspólne wypełnienie: src, tgt – prostokąty; dir – down/up/right/left
function agfFillRun(src, tgt, dir, ctrl) {
  const sh = XA.sh(); const p = sh ? null : curPraca(); const vert = dir === 'down' || dir === 'up', back = dir === 'up' || dir === 'left';
  const validSrc = (r, c) => { if (sh) return true; const row = G.rows[r], col = G.cols[c]; return !!row && !row.sum && (!col.date || runsOn(row.r, col.date)); };
  const validTgt = (r, c) => { if (sh) return true; const row = G.rows[r], col = G.cols[c]; return !!row && isEditable(row, col) && (vert || !!col.date === !!G.cols[src.c0].date); };
  const vehCol = c => !sh && !!(G.cols[c] && G.cols[c].date); // Praca: pojazdy w dniach – zawsze kopiowanie wzoru (jak dotąd)
  const out = []; // {r,c,v,f}
  const lines = vert ? Array.from({ length: src.c1 - src.c0 + 1 }, (_, i) => src.c0 + i) : Array.from({ length: src.r1 - src.r0 + 1 }, (_, i) => src.r0 + i);
  for (const L of lines) {
    let sp = vert ? Array.from({ length: src.r1 - src.r0 + 1 }, (_, i) => [src.r0 + i, L]) : Array.from({ length: src.c1 - src.c0 + 1 }, (_, i) => [L, src.c0 + i]);
    let tp = vert ? (dir === 'down' ? Array.from({ length: tgt.r1 - src.r1 }, (_, i) => [src.r1 + 1 + i, L]) : Array.from({ length: src.r0 - tgt.r0 }, (_, i) => [src.r0 - 1 - i, L])) : (dir === 'right' ? Array.from({ length: tgt.c1 - src.c1 }, (_, i) => [L, src.c1 + 1 + i]) : Array.from({ length: src.c0 - tgt.c0 }, (_, i) => [L, src.c0 - 1 - i]));
    sp = sp.filter(([r, c]) => validSrc(r, c)); if (back) sp.reverse(); tp = tp.filter(([r, c]) => validTgt(r, c)); if (!sp.length || !tp.length) continue;
    const sv = sp.map(([r, c]) => agfCellTxt(r, c)); const sf = sp.map(([r, c]) => agfFmtCopy(XA.fmt(r, c)));
    const ser2 = vehCol(tp[0][1]) ? null : agfSeries(sv, tp.length, ctrl); // sv – w kolejności wypełniania (do góry / w lewo: odwrócone)
    tp.forEach(([r, c], i) => out.push({ r, c, v: ser2 ? ser2[i] : sv[i % sv.length], f: sf[i % sf.length] }));
  }
  if (!out.length) { toast('Nic do wypełnienia', 'warn'); return 0; }
  const anyF = out.some(x => x.f); const n0 = undoStack.length; let n = 0;
  if (sh) n = sh.set(out.map(x => ({ row: sh.rows[x.r], col: sh.cols[x.c], v: x.v })).filter(x => x.row && x.col && !x.row.lbl), sh.cfg.name + ': wypełnienie');
  else { const ch = out.map(x => ({ u: G.rows[x.r].r.uid, f: fieldOf(G.cols[x.c]), v: xlNorm(G.cols[x.c], x.v) })); for (const c of ch.filter(c => c.f === 'sl')) { const fr = findRow(p, c.u); if (fr) ch.push(...crewChanges(fr.r, 'sl', c.v).filter(x => x.u === c.u)); } n = applyChanges(ch, vert ? 'Wypełnienie w dół (uchwyt)' : 'Wypełnienie w prawo (uchwyt)'); }
  if (anyF) { // formaty idą razem z wartościami (jak w Excelu)
    const keys = [], news = []; for (const x of out) { const k = XA.fkey(x.r, x.c); if (!k) continue; const old = (S.fmt || {})[k]; const nf = x.f ? { ...x.f } : {}; if (old && old.nt) nf.nt = old.nt; keys.push(k); news.push(Object.keys(nf).length ? nf : null); }
    const st = fmtStore(); const olds = keys.map(k => st[k] ? JSON.parse(JSON.stringify(st[k])) : null);
    if (keys.length && keys.some((k, i) => JSON.stringify(olds[i]) !== JSON.stringify(news[i]))) { fmtPut(keys, news); const fop = { keys, olds, news };
      const last = undoStack.length > n0 ? undoStack[undoStack.length - 1] : null;
      if (last && !last.custom) last.fmt = fop;
      else if (last && last.custom) { const u = last.undo, rd = last.redo; last.undo = () => { u(); fmtPut(keys, olds); XA.refresh(); }; last.redo = () => { rd(); fmtPut(keys, news); XA.refresh(); }; }
      else { undoStack.push({ label: 'Wypełnienie (formaty)', custom: true, view: S.view, undo: () => { fmtPut(keys, olds); XA.refresh(); }, redo: () => { fmtPut(keys, news); XA.refresh(); } }); redoStack.length = 0; }
      XA.refresh(); }
  }
  const S2 = XA.sh(); AGF.keep++; try { if (S2) { Object.assign(S2.sel, { ar: tgt.r0, ac: tgt.c0, r: tgt.r1, c: tgt.c1 }); S2.paint(); } else { Object.assign(G.sel, { ar: tgt.r0, ac: tgt.c0, r: tgt.r1, c: tgt.c1 }); paintSel(); } } finally { AGF.keep--; }
  toast(n || anyF ? `Wypełniono ${n || out.length} kom.${out.some(x => x.v !== undefined) && !ctrl ? '' : ''} (Ctrl+Z cofa)` : 'Nic do zmiany', 'ok');
  return n;
}
// granica „do końca danych” (dwuklik na uchwycie): sąsiednia kolumna z lewej / prawej, jak w Excelu
function agfFillEnd(src) {
  const nR = XA.nR(); const full = (r, c) => agfCellTxt(r, c).trim() !== '';
  for (const c of [src.c0 - 1, src.c1 + 1, ...Array.from({ length: Math.max(0, src.c0 - 1) }, (_, i) => src.c0 - 2 - i)]) {
    if (c < 0 || c >= XA.nC()) continue; if (!full(src.r1 + 1, c) && !full(src.r1, c)) continue; let r = src.r1; while (r + 1 < nR && full(r + 1, c)) r++; if (r > src.r1) return r;
  }
  return -1;
}
function agfFillDbl() {
  if (!XA.ok() || xaRo()) return; const src = XA.rect(); const r = agfFillEnd(src); if (r < 0) { toast('Brak danych w sąsiedniej kolumnie – przeciągnij uchwyt w dół', 'warn'); return; }
  agfFillRun(src, { ...src, r1: r }, 'down', false);
}
// arkusze: nowe przeciąganie uchwytu (cztery kierunki, serie, Ctrl)
ssFillStart = function (sh, ev) {
  if (typeof LIVE !== 'undefined' && LIVE.mode === 'view') return; if (ev.button !== 0) return;
  ev.preventDefault(); ev.stopPropagation(); if (ev.detail >= 2) return; const src = sh.rect(); let tgt = { ...src }, dir = null; AGF.fillCtrl = agfCtrl(ev); let last = null, iv = 0;
  const mark = () => { $$('.ssfp', sh.wrap).forEach(x => x.classList.remove('ssfp')); for (let r = tgt.r0; r <= tgt.r1; r++) for (let c = tgt.c0; c <= tgt.c1; c++) sh.tds[r]?.[c]?.classList.add('ssfp'); };
  const at = (x, y) => { const td = document.elementFromPoint(x, y); const t = td && td.closest && td.closest('td[data-r]'); if (!t || !sh.wrap.contains(t)) return; const r = +t.dataset.r, c = +t.dataset.c;
    const dr = r > src.r1 ? r - src.r1 : r < src.r0 ? r - src.r0 : 0, dc = c > src.c1 ? c - src.c1 : c < src.c0 ? c - src.c0 : 0;
    tgt = { ...src }; dir = null; if (Math.abs(dr) >= Math.abs(dc)) { if (dr > 0) { tgt.r1 = r; dir = 'down'; } else if (dr < 0) { tgt.r0 = r; dir = 'up'; } } else { if (dc > 0) { tgt.c1 = c; dir = 'right'; } else if (dc < 0) { tgt.c0 = c; dir = 'left'; } } mark(); };
  const mv = e => { last = { x: e.clientX, y: e.clientY }; AGF.fillCtrl = agfCtrl(e); at(e.clientX, e.clientY); };
  iv = setInterval(() => { if (!last || !sh.wrap.isConnected) return; const b = sh.wrap.getBoundingClientRect(); if (last.y > b.bottom - 24) sh.wrap.scrollTop += 30; else if (last.y < b.top + 70) sh.wrap.scrollTop -= 30; if (last.x > b.right - 24) sh.wrap.scrollLeft += 40; at(Math.min(Math.max(last.x, b.left + 5), b.right - 30), Math.min(Math.max(last.y, b.top + 75), b.bottom - 30)); }, 70);
  const up = e => { clearInterval(iv); document.removeEventListener('mousemove', mv, true); document.removeEventListener('mouseup', up, true); $$('.ssfp', sh.wrap).forEach(x => x.classList.remove('ssfp')); AGF.fillCtrl = agfCtrl(e);
    if (!dir) { sh.paint(); return; } agfFillRun(src, tgt, dir, AGF.fillCtrl); };
  document.addEventListener('mousemove', mv, true); document.addEventListener('mouseup', up, true);
};
// Praca: koniec przeciągania uchwytu – wspólny mechanizm (serie, formaty, Ctrl)
xlFillEnd = function () {
  const d = XL.drag; XL.drag = null; for (const x of $$('#gridwrap td.xlfp')) x.classList.remove('xlfp'); if (!d || !d.dir) { xlFillPos(); return; }
  agfFillRun(d.s, d.t, d.dir, AGF.fillCtrl);
};
document.addEventListener('mousedown', e => { if (e.target && e.target.closest && e.target.closest('#xlFill, .ssfh')) AGF.fillCtrl = agfCtrl(e); }, true);
document.addEventListener('mousemove', e => { if (XL.drag) AGF.fillCtrl = agfCtrl(e); }, true);
document.addEventListener('mouseup', e => { if (XL.drag) AGF.fillCtrl = agfCtrl(e); }, true);
document.addEventListener('dblclick', e => { const t = e.target && e.target.closest && e.target.closest('#xlFill, .ssfh'); if (!t || !S || S.view !== 'grid') return; e.preventDefault(); e.stopImmediatePropagation(); agfFillDbl(); }, true);
document.addEventListener('mousedown', e => { const t = e.target && e.target.closest && e.target.closest('#xlFill, .ssfh'); if (t && e.detail >= 2) { e.preventDefault(); e.stopImmediatePropagation(); } }, true);

/* ---------------- 5. SKRÓTY I MYSZ ---------------- */
// przeciągnięcie zaznaczenia za krawędź = przeniesienie (z Ctrl – kopia), jak w Excelu
function agfSelBox() { const sh = XA.sh(); const T = sh ? sh.tds : G.tds; const R = XA.rect(); const a = T[R.r0] && T[R.r0][R.c0], b = T[R.r1] && T[R.r1][R.c1]; if (!a || !b) return null; const A = a.getBoundingClientRect(), B = b.getBoundingClientRect(); return { l: A.left, t: A.top, r: B.right, b: B.bottom }; }
function agfOnEdge(e) { if (agfMulti()) return false; const X = agfSelBox(); if (!X) return false; const x = e.clientX, y = e.clientY, m = 4;
  const td = e.target.closest && e.target.closest('td[data-r]'); if (!td) return false; { const R = XA.rect(), tr = +td.dataset.r, tc = +td.dataset.c; if (tr < R.r0 - 1 || tr > R.r1 + 1 || tc < R.c0 - 1 || tc > R.c1 + 1) return false; } // komórka pod kursorem (np. zamrożona kolumna nad zasłoniętą) musi leżeć przy zaznaczeniu
  if (x < X.l - m || x > X.r + m || y < X.t - m || y > X.b + m) return false; if (x > X.r - 10 && y > X.b - 10) return false; /* uchwyt wypełniania */ return x < X.l + m || x > X.r - m || y < X.t + m || y > X.b - m; }
document.addEventListener('mousemove', e => { if (!S || S.view !== 'grid' || e.buttons || AGF.mv) return; const w = e.target.closest && e.target.closest('#gridwrap, .gridwrap.ss'); if (!w || !XA.ok()) return; w.classList.toggle('agmv', agfOnEdge(e)); }, true);
document.addEventListener('mousedown', e => {
  if (e.button !== 0 || e.shiftKey || !S || S.view !== 'grid' || !XA.ok()) return; const w = e.target.closest && e.target.closest('#gridwrap, .gridwrap.ss'); if (!w || !e.target.closest('td[data-r]') || !agfOnEdge(e)) return;
  const sh = XA.sh(); if (sh ? sh.ed : G.ed) return; e.preventDefault(); e.stopImmediatePropagation();
  const R = XA.rect(); const td0 = e.target.closest('td[data-r]'); const r0 = Math.min(Math.max(+td0.dataset.r, R.r0), R.r1), c0 = Math.min(Math.max(+td0.dataset.c, R.c0), R.c1); /* 10.25: chwyt na samej krawędzi (kratka obok) liczy się od zaznaczenia – wpis trafia dokładnie tam, gdzie puszczasz */ const box = h('div', { class: 'agmvbox' }); document.body.append(box); let D = null;
  const T = sh ? sh.tds : G.tds; const nR = XA.nR(), nC = XA.nC();
  const mv = ev => { const el = document.elementFromPoint(ev.clientX, ev.clientY); const td = el && el.closest && el.closest('td[data-r]'); if (!td || !w.contains(td)) return; let dr = +td.dataset.r - r0, dc = +td.dataset.c - c0;
    dr = Math.max(-R.r0, Math.min(nR - 1 - R.r1, dr)); dc = Math.max(-R.c0, Math.min(nC - 1 - R.c1, dc)); D = { r0: R.r0 + dr, r1: R.r1 + dr, c0: R.c0 + dc, c1: R.c1 + dc };
    const a = T[D.r0] && T[D.r0][D.c0], b = T[D.r1] && T[D.r1][D.c1]; if (!a || !b) return; const A = a.getBoundingClientRect(), B = b.getBoundingClientRect(); Object.assign(box.style, { left: A.left + 'px', top: A.top + 'px', width: (B.right - A.left) + 'px', height: (B.bottom - A.top) + 'px', display: 'block' }); box.textContent = (agfCtrl(ev) ? '+ ' : '') + xaAddr(D.r0, D.c0); };
  const up = ev => { document.removeEventListener('mousemove', mv, true); document.removeEventListener('mouseup', up, true); box.remove(); AGF.mv = 0; w.classList.remove('agmv'); if (!D || (D.r0 === R.r0 && D.c0 === R.c0)) return; agfMoveBlock(R, D, agfCtrl(ev)); };
  AGF.mv = 1; document.addEventListener('mousemove', mv, true); document.addEventListener('mouseup', up, true);
}, true);
function agfMoveBlock(R, D, copy) {
  if (xaRo()) return; const sh = XA.sh(); const rows = [], cols = []; for (let r = R.r0; r <= R.r1; r++) rows.push(r); for (let c = R.c0; c <= R.c1; c++) cols.push(c);
  const t = rows.map(r => cols.map(c => agfCellTxt(r, c).replace(/[\t\r\n]+/g, ' ')).join('\t')).join('\n'); const F = rows.map(r => cols.map(c => agfFmtCopy(XA.fmt(r, c))));
  agfUndoGroup(copy ? 'Kopiowanie przeciągnięciem' : 'Przeniesienie przeciągnięciem', () => {
    if (!copy) { // źródło: wartości i formaty znikają (jak Wytnij)
      if (sh) sh.set(sh.cells().filter(x => !x.row.lbl).map(x => ({ ...x, v: '' })), sh.cfg.name + ': przeniesienie'); else clearSel(true);
      const keys = []; for (const r of rows) for (const c of cols) { const k = XA.fkey(r, c); if (k && S.fmt && S.fmt[k]) keys.push(k); }
      if (keys.length) { const st = fmtStore(); const olds = keys.map(k => JSON.parse(JSON.stringify(st[k]))); const news = olds.map(o => o.nt ? { nt: o.nt } : null); fmtPut(keys, news); undoStack.push({ label: 'formaty', custom: true, undo: () => fmtPut(keys, olds), redo: () => fmtPut(keys, news) }); }
    }
    AGF.keep++; try { XA.select(D.r0, D.c0, D.r1, D.c1); } finally { AGF.keep--; }
    AGF.clip = { t, f: F, tab: curTabKey(), at: Date.now() }; agfPaste(t, null);
  }, true);
  XA.refresh(); AGF.keep++; try { XA.select(D.r0, D.c0, D.r1, D.c1); } finally { AGF.keep--; } toast((copy ? 'Skopiowano' : 'Przeniesiono') + ` ${rows.length * cols.length} kom. do ${xaAddr(D.r0, D.c0)} (Ctrl+Z cofa)`, 'ok');
}
// dwuklik na krawędzi nagłówka kolumny arkusza = autodopasowanie do zawartości (jak w Excelu); Sytuacja zachowuje swój układ (dwuklik = szerokość domyślna)
function agfAutoFit(sh, ci) {
  const col = sh.cols[ci]; if (!col) return; const th = sh.wrap.querySelector(`thead th[data-hc="${ci}"]`); if (!th) return; const cv = agfAutoFit.cv || (agfAutoFit.cv = document.createElement('canvas').getContext('2d'));
  let mx = 0; const meas = el => { const cs = getComputedStyle(el); cv.font = `${cs.fontStyle} ${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`; for (const ln of String(el.innerText || el.textContent || '').split('\n')) mx = Math.max(mx, cv.measureText(ln.trim()).width + (parseFloat(cs.paddingLeft) || 0) + (parseFloat(cs.paddingRight) || 0) + 8); };
  meas(th); for (const row of sh.tds || []) { const td = row && row[ci]; if (td && td.isConnected) meas(td); }
  const cur = th.getBoundingClientRect().width || col.w; const want = Math.max(30, Math.min(700, Math.ceil(mx))); const K = ssKind(sh); S.ssW = S.ssW || {}; S.ssW[K] = S.ssW[K] || {};
  S.ssW[K][col.k] = Math.max(30, Math.round((col.w || cur) * want / cur)); save(); sh.render(); toast(`Autodopasowanie szerokości kolumny: ${want} px`, 'ok');
}
// (zdarzenie dblclick nie dochodzi – po pierwszym kliknięciu arkusz przerysowuje nagłówek; dwuklik rozpoznajemy po dwóch naciśnięciach w tym samym miejscu)
document.addEventListener('mousedown', e => {
  if (e.button !== 0) return; const sh = SimpleSheet.active; const th = e.target.closest && e.target.closest('.gridwrap.ss thead th[data-hc]'); if (!th || !sh || !sh.wrap || !sh.wrap.contains(th)) { AGF.hd = null; return; }
  const b = th.getBoundingClientRect(); let t = null; if (e.clientX > b.right - 7) t = th; else if (e.clientX < b.left + 5 && th.previousElementSibling && th.previousElementSibling.dataset.hc != null) t = th.previousElementSibling; if (!t) { AGF.hd = null; return; }
  const ci = +t.dataset.hc, now = Date.now(), P = AGF.hd; AGF.hd = { ci, x: e.clientX, y: e.clientY, t: now };
  if (!P || P.ci !== ci || now - P.t > 500 || Math.abs(P.x - e.clientX) > 5 || Math.abs(P.y - e.clientY) > 5) return;
  AGF.hd = null; e.preventDefault(); e.stopImmediatePropagation();
  if (/^y:/.test(curTabKey())) { const col = sh.cols[ci], K = ssKind(sh); if (S.ssW && S.ssW[K] && col) { delete S.ssW[K][col.k]; save(); sh.render(); } toast('Szerokość domyślna'); return; } // Sytuacja – układ nienaruszalny: szerokość domyślna
  agfAutoFit(sh, ci);
}, true);
// F7 – sprawdzanie pisowni (włącz / wyłącz podkreślenia), Alt+= – Autosumowanie w arkuszach, Ctrl+0 / Ctrl+Shift+0 – ukryj / odkryj kolumny w arkuszach
document.addEventListener('keydown', e => {
  if (!S || S.view !== 'grid' || uiModalOpen() || !XA.ok()) return; const a = document.activeElement; if (a && /^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName)) return; if (e.getModifierState && e.getModifierState('AltGraph')) return;
  const sh = XA.sh(); if (sh ? sh.ed : G.ed) return;
  if (e.key === 'F7' && !e.ctrlKey && !e.altKey && !e.shiftKey) { e.preventDefault(); e.stopImmediatePropagation(); xrSpell(); return; }
  if (sh && e.altKey && !e.ctrlKey && !e.metaKey && (e.key === '=' || (e.code === 'Equal' && !e.shiftKey))) { e.preventDefault(); e.stopImmediatePropagation(); xrFunc('SUMA'); return; }
  if (sh && (e.ctrlKey || e.metaKey) && !e.altKey && (e.key === '0' || e.code === 'Digit0' || e.key === ')')) { e.preventDefault(); e.stopImmediatePropagation();
    if (e.shiftKey) { ssUnhideAll(sh); return; }
    const R = sh.rect(); const L = sh.cols.slice(R.c0, R.c1 + 1).filter(c => sh.cols.indexOf(c) > 0); if (!L.length) { toast('Pierwszej kolumny nie można ukryć', 'warn'); return; }
    const kind = ssKind(sh); const H = S.settings.ssHid = S.settings.ssHid || {}; const old = (H[kind] || []).slice(); L.forEach(c => ssHideCol(sh, c, true)); const now = (H[kind] || []).slice();
    undoStack.push({ label: 'Ukrycie kolumn', custom: true, view: S.view, undo: () => { if (old.length) H[kind] = old.slice(); else delete H[kind]; save(); renderSheet(); }, redo: () => { H[kind] = now.slice(); save(); renderSheet(); } }); redoStack.length = 0;
    toast(`Ukryto kolumny: ${L.length} (Ctrl+Z albo Ctrl+Shift+0 – odkryj)`, 'ok'); return; }
}, true);

// Ctrl+PgDn / Ctrl+PgUp – następna / poprzednia zakładka (jak w Excelu; Alt+PgDn/PgUp działa dalej)
document.addEventListener('keydown', e => {
  if (!S || S.view !== 'grid' || !(e.ctrlKey || e.metaKey) || e.altKey || e.shiftKey || (e.key !== 'PageDown' && e.key !== 'PageUp')) return;
  const a = document.activeElement; if (uiModalOpen() || (a && /^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName) && !(a.classList && a.classList.contains('editor')))) return;
  const sh = XA.sh(); if (sh && sh.ed) sh.commit(); else if (!sh && G.ed) commitEdit();
  e.preventDefault(); e.stopImmediatePropagation(); cycleTab(e.key === 'PageDown' ? 1 : -1);
}, true);
// środkowy przycisk myszy – autoprzewijanie (jak w Excelu): klik i ruch myszą, kolejny klik / Esc kończy
function agfAutoStop() { const A = AGF.as; if (!A) return; AGF.as = null; clearInterval(A.iv); A.mk.remove(); document.removeEventListener('mousemove', A.mv, true); }
document.addEventListener('mousedown', e => {
  if (AGF.as) { e.preventDefault(); e.stopImmediatePropagation(); agfAutoStop(); return; }
  if (e.button !== 1 || !S || S.view !== 'grid') return; const w = e.target.closest && e.target.closest('#gridwrap, .gridwrap.ss'); if (!w) return;
  e.preventDefault(); e.stopImmediatePropagation();
  const mk = h('div', { class: 'agfas', style: `left:${e.clientX - 14}px;top:${e.clientY - 14}px`, title: 'Autoprzewijanie – rusz myszą; klik lub Esc kończy' }, '✥'); document.body.append(mk);
  const A = AGF.as = { x: e.clientX, y: e.clientY, cx: e.clientX, cy: e.clientY, mk, w, t0: Date.now(), moved: false };
  A.mv = ev => { A.cx = ev.clientX; A.cy = ev.clientY; if (Math.abs(A.cx - A.x) + Math.abs(A.cy - A.y) > 12) A.moved = true; };
  document.addEventListener('mousemove', A.mv, true);
  const sp = d => Math.abs(d) < 10 ? 0 : Math.sign(d) * Math.min(80, Math.pow((Math.abs(d) - 10) / 6, 1.35));
  A.iv = setInterval(() => { if (!A.w.isConnected) { agfAutoStop(); return; } A.w.scrollTop += sp(A.cy - A.y); A.w.scrollLeft += sp(A.cx - A.x); }, 16);
}, true);
document.addEventListener('mouseup', e => { const A = AGF.as; if (A && e.button === 1 && A.moved && Date.now() - A.t0 > 350) agfAutoStop(); }, true); // przytrzymany środkowy przycisk – puszczenie kończy
document.addEventListener('auxclick', e => { if (e.button === 1 && e.target.closest && e.target.closest('#gridwrap, .gridwrap.ss')) e.preventDefault(); }, true);
document.addEventListener('keydown', e => { if (AGF.as && e.key === 'Escape') { e.preventDefault(); e.stopImmediatePropagation(); agfAutoStop(); } }, true);
addEventListener('blur', agfAutoStop);
// Alt+Enter w trakcie edycji – nowy wiersz w komórce (jak w Excelu): pole edycji staje się wielowierszowe
document.addEventListener('keydown', e => {
  if (e.key !== 'Enter' || !e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return; const t = e.target; if (!t || !t.classList || !t.classList.contains('editor')) return;
  const sh = XA.sh(); const ed = sh ? sh.ed : G.ed; if (!ed) return; e.preventDefault(); e.stopImmediatePropagation();
  if (t.tagName === 'TEXTAREA') { const a = t.selectionStart, b = t.selectionEnd; t.value = t.value.slice(0, a) + '\n' + t.value.slice(b); t.setSelectionRange(a + 1, a + 1); agfTaFit(t); return; }
  const inp = t; const a = inp.selectionStart, b = inp.selectionEnd; const ta = h('textarea', { class: inp.className + ' agfta', spellcheck: 'false', style: inp.getAttribute('style') || '' });
  ta.value = inp.value.slice(0, a) + '\n' + inp.value.slice(b); inp.after(ta); inp.style.display = 'none';
  Object.defineProperty(inp, 'value', { configurable: true, get: () => ta.value, set: v => { ta.value = v; } }); // dotychczasowa obsługa edycji czyta wartość z nowego pola
  const oRm = inp.remove.bind(inp); inp.remove = () => { ta.remove(); oRm(); }; const oF = inp.focus.bind(inp); inp.focus = o => ta.focus(o); void oF;
  ed.inp = ta; ta.remove = (r => () => { r(); oRm(); })(ta.remove.bind(ta));
  const fwd = ev => { if (ev.key === 'Enter' && ev.altKey) return; if (/^(Enter|Tab|Escape|F4)$/.test(ev.key) || (ev.key === 'Enter' && (ev.ctrlKey || ev.metaKey)) || (ed.ac && /^(ArrowUp|ArrowDown|PageUp|PageDown)$/.test(ev.key))) { ev.preventDefault(); ev.stopPropagation(); inp.dispatchEvent(new KeyboardEvent('keydown', { key: ev.key, code: ev.code, ctrlKey: ev.ctrlKey, shiftKey: ev.shiftKey, altKey: ev.altKey, metaKey: ev.metaKey, bubbles: true, cancelable: true })); } else ev.stopPropagation(); };
  ta.addEventListener('keydown', fwd); ta.addEventListener('input', () => { agfTaFit(ta); inp.dispatchEvent(new Event('input')); });
  ta.addEventListener('blur', () => setTimeout(() => { const s2 = XA.sh(); const E = s2 ? s2.ed : G.ed; if (E && E.inp === ta && document.activeElement !== ta) { if (s2) s2.commit(); else commitEdit(); } }, 150));
  ta.focus(); ta.setSelectionRange(a + 1, a + 1); agfTaFit(ta);
}, true);
function agfTaFit(ta) { ta.style.height = 'auto'; ta.style.height = Math.max(ta.scrollHeight + 2, 24) + 'px'; }
// komórka z podziałem wiersza (Alt+Enter) – pokazana w kilku liniach
function agfNl(root) { if (!root) return; for (const td of root.querySelectorAll('td[data-r]')) { if (td.firstChild && td.textContent.includes('\n')) td.classList.add('agfnl'); } }
(function () { const P = SimpleSheet.prototype, o = P.render; P.render = function () { const r = o.apply(this, arguments); try { agfNl(this.wrap); } catch (e) { } return r; }; const oR = renderGrid; renderGrid = function () { const r = oR.apply(this, arguments); try { agfNl($('#gridwrap')); } catch (e) { } return r; }; })();

document.head.append(h('style', {}, `
.gridwrap td.agxs,#gridwrap td.agxs{background-image:linear-gradient(rgba(33,115,70,.16),rgba(33,115,70,.16))!important;outline:1px dashed rgba(33,115,70,.55);outline-offset:-1px}
.agfas{position:fixed;z-index:3000;width:28px;height:28px;border-radius:50%;background:#fff;border:1px solid #888;box-shadow:0 1px 4px rgba(0,0,0,.3);font:16px/26px Segoe UI,Arial;text-align:center;color:#333;pointer-events:none}
textarea.editor.agfta{resize:none;overflow:hidden;white-space:pre-wrap;line-height:1.2;z-index:30}
td.agfnl{white-space:pre-line}
.gridwrap.agmv,.gridwrap.agmv td,#gridwrap.agmv,#gridwrap.agmv td{cursor:move!important}
.agmvbox{position:fixed;z-index:2000;display:none;border:2px dashed #217346;background:rgba(33,115,70,.08);pointer-events:none;font:600 11px Segoe UI,Arial;color:#217346;padding:1px 3px;box-sizing:border-box}
@media print{.agfas{display:none!important}}
`));

/* ---------------- Samouczek ---------------- */
TUT.splice(Math.max(0, TUT.findIndex(t => t.g === 'Nowości')), 0,
  { g: 'Nowości', t: 'Jak w Excelu: kilka obszarów naraz (Ctrl+klik)', ic: '🖱', kw: 'ctrl klik zaznaczenie wielokrotne obszary niesąsiadujące nagłówek kolumny kolor pogrubienie delete suma kopiuj',
    s: ['Kliknij komórkę. Przytrzymaj <b>Ctrl</b> i kliknij następną komórkę – obie są zaznaczone. Z <b>Ctrl</b> możesz też przeciągnąć myszą, żeby dodać cały obszar, albo kliknąć nagłówek kolumny.', 'Teraz kliknij kolor, <b>B</b> (pogrubienie) albo naciśnij <b>Delete</b> – zmiana obejmie wszystkie zaznaczone obszary. Na dole ekranu widać sumę i liczbę komórek.', 'Zwykłe kliknięcie albo strzałka kończy zaznaczenie wielokrotne. Działa w każdej zakładce: Praca, Sytuacja, Liczniki, Paliwo, PK+PH i pozostałe.'] },
  { g: 'Nowości', t: 'Kopiuj i wklej razem z kolorami – między zakładkami i z Excelem', ic: '📋', kw: 'kopiuj wklej ctrl c ctrl v schowek formaty kolor tło pogrubienie excel między zakładkami wklej wartości formatowanie powielanie',
    s: ['Zaznacz komórki i naciśnij <b>Ctrl+C</b>. Przejdź do innej zakładki (np. z Sytuacji do Liczników albo do Pracy), kliknij komórkę i naciśnij <b>Ctrl+V</b> – wklei się tekst <b>razem z kolorem, tłem i pogrubieniem</b>.', 'Tak samo działa kopiowanie z Excela do programu i z programu do Excela.', 'Jeśli zaznaczysz większy obszar (np. 3 razy więcej wierszy), skopiowany blok powieli się – jak w Excelu.', 'Prawy przycisk → <b>Wklej wartości</b> wkleja sam tekst, <b>Wklej formatowanie</b> – same kolory. Wklejone wpisy są zawsze wpisami ręcznymi.'] },
  { g: 'Nowości', t: 'Uchwyt wypełniania: serie i dwuklik', ic: '⬛', kw: 'uchwyt wypełniania kwadracik seria liczby daty godziny dni tygodnia miesiące dwuklik do końca ctrl kopiuj',
    s: ['Zaznacz komórkę – w jej prawym dolnym rogu jest mały <b>kwadracik</b>. Złap go myszą i przeciągnij w dół lub w bok – wartość się skopiuje.', 'Gdy zaznaczysz np. <b>1</b> i <b>2</b> albo datę – przeciągnięcie robi serię: 3, 4, 5… / kolejne dni. Przytrzymaj <b>Ctrl</b>, żeby zamiast serii skopiować.', '<b>Dwuklik</b> na kwadraciku wypełnia w dół do końca danych w sąsiedniej kolumnie. W Pracy pojazdy zawsze się kopiują (bez serii).'] },
  { g: 'Nowości', t: 'Skróty jak w Excelu w każdej zakładce', ic: '⌨', kw: 'skróty klawiatura ctrl pgdn pgup zakładka środkowy przycisk myszy autoprzewijanie alt enter nowy wiersz w komórce shift f10 menu',
    s: ['<b>Ctrl+PgDn</b> / <b>Ctrl+PgUp</b> – następna / poprzednia zakładka (jeśli przeglądarka ich nie przejmie, działa też <b>Alt+PgDn</b> / <b>Alt+PgUp</b>).', 'Kliknij <b>środkowym przyciskiem myszy</b> (kółkiem) w arkusz i rusz myszą – arkusz sam się przewija. Kolejne kliknięcie kończy.', 'W trakcie pisania w komórce <b>Alt+Enter</b> robi nowy wiersz w tej samej komórce.', '<b>Shift+F10</b> albo klawisz menu otwiera menu jak prawy przycisk myszy.'] },
  { g: 'Nowości', t: 'Przenoszenie myszą, Enter w obszarze, szerokość kolumny', ic: '↔', kw: 'przenieś przeciągnij krawędź zaznaczenia ctrl kopia enter tab w zaznaczeniu autodopasowanie szerokość kolumny dwuklik krawędź f7 pisownia ctrl 0 ukryj kolumnę alt = autosumowanie',
    s: ['Zaznacz komórki i najedź na <b>krawędź zaznaczenia</b> (kursor ze strzałkami) – przeciągnij, żeby <b>przenieść</b> wpisy. Z <b>Ctrl</b> – kopia. Ctrl+Z cofa całość.', 'Zaznacz kilka komórek i naciskaj <b>Enter</b> (albo Tab) – kursor przechodzi po kolei po zaznaczonych komórkach, Shift+Enter cofa.', '<b>Dwuklik</b> na prawej krawędzi nagłówka kolumny dopasowuje szerokość do tekstu. W arkuszach: <b>Ctrl+0</b> ukrywa kolumnę, <b>Ctrl+Shift+0</b> pokazuje ukryte, <b>Alt+=</b> – Autosumowanie, <b>F7</b> – sprawdzanie pisowni.'] });
/* 10.32: Wytnij jak w Excelu – komórki znikają dopiero po wklejeniu w nowe miejsce (jedno Ctrl+Z cofa całe przeniesienie), Esc anuluje wycinanie */
(function () {
  const oC = agfCopy, oP = agfPaste;
  agfCopy = function (cut) {
    if (!cut) { AGF.cut = null; return oC(false); }
    if (xaRo() || agfMulti()) return oC(cut);
    const x = oC(false); if (!x) return x; const R = XA.rect();
    AGF.cut = { tab: curTabKey(), R: { r0: R.r0, r1: R.r1, c0: R.c0, c1: R.c1 }, t: x.t };
    toast(`Wycięto ${(R.r1 - R.r0 + 1) * (R.c1 - R.c0 + 1)} kom. – wklej (Ctrl+V) w nowe miejsce; Esc anuluje`); return x;
  };
  agfPaste = function (text, html, mode, pre) {
    const C = AGF.cut; if (!C || mode === 'formats' || pre || agfNorm(C.t) !== agfNorm(String(text == null ? '' : text))) return oP.apply(this, arguments);
    AGF.cut = null; const dTab = curTabKey(), D0 = XA.rect(), n0 = undoStack.length; const h = C.R.r1 - C.R.r0 + 1, w = C.R.c1 - C.R.c0 + 1;
    oP(text, html, mode);
    setTimeout(() => {
      try {
        const D = { r0: D0.r0, c0: D0.c0, r1: D0.r0 + h - 1, c1: D0.c0 + w - 1 }; const same = dTab === C.tab;
        if (same && D.r0 === C.R.r0 && D.c0 === C.R.c0) return;
        if (!same) openTab(C.tab);
        const inD = (r, c) => same && r >= D.r0 && r <= D.r1 && c >= D.c0 && c <= D.c1;
        const ov = same && !(D.r1 < C.R.r0 || D.r0 > C.R.r1 || D.c1 < C.R.c0 || D.c0 > C.R.c1);
        if (!ov) { XA.select(C.R.r0, C.R.c0, C.R.r1, C.R.c1); XA.write([['']]); }
        else for (let r = C.R.r0; r <= C.R.r1; r++) for (let c = C.R.c0; c <= C.R.c1; c++) if (!inD(r, c)) { XA.select(r, c); XA.write([['']]); }
        if (!same) openTab(dTab); XA.select(D.r0, D.c0, D.r1, D.c1);
      } finally { setTimeout(() => { agfUndoMerge('Przeniesienie (wytnij → wklej)', n0); XA.refresh(); }, 0); }
    }, 0);
  };
  addEventListener('keydown', e => { if (e.key === 'Escape' && AGF.cut) { const sh = XA.sh && XA.sh(); if (!(sh ? sh.ed : (typeof G !== 'undefined' && G.ed))) AGF.cut = null; } }, true);
})();

/* 10.39: Sytuacja taborowa – Ctrl+C kopiuje SAM TEKST (bez formatów), żeby zwykłe Ctrl+V w arkuszu TAB (Arkusze Google / Excel)
   nie nadpisywało kolorów, ramek i list rozwijanych TAB. Formaty w obrębie programu przechodzą dalej (schowek wewnętrzny). */
function agfPlainOnly() { try { const k = curTabKey(); return /^y:/.test(k || ''); } catch (e) { return false; } }
/* formaty ostatniego kopiowania – w programie wklejanie dalej przenosi kolory / pogrubienie, choć do schowka (TAB) idzie sam tekst */
let AGF_LAST = null;
function agfRemember(x) { try { AGF_LAST = { t: String(x.t || '').replace(/\r\n/g, '\n'), html: x.html || '', at: Date.now() }; } catch (e) { } }
function agfRecall(t) { try { if (!AGF_LAST || !AGF_LAST.html || Date.now() - AGF_LAST.at > 12 * 3600e3) return ''; const a = String(t == null ? '' : t).replace(/\r\n/g, '\n').replace(/\n$/, ''), b = AGF_LAST.t.replace(/\n$/, ''); return a === b ? AGF_LAST.html : ''; } catch (e) { return ''; } }
