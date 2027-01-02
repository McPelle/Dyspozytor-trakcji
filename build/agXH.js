/* ===== agXH – 10.76: wiersze i kolumny jak w Excelu (prawy przycisk na nagłówku kolumny, Wysokość wiersza…, Szerokość kolumny…, Ukryj / Odkryj, Format ▸) =====
   10.76 MECHANIZM (dyspozytor 27.12.2026: „prawym przyciskiem… odkryj, ukryj, wysokość wiersza… u góry kolumny… formatuj, odkryj, ukryj i szerokość kolumny…
   zaznaczę pełny wiersz… zmniejszyć albo zwiększyć… i tak samo w komórce… wszystkie opcje z Excela 1:1”):
   • prawy klik na nagłówku kolumny (Praca i każdy arkusz) = menu kolumny z Excela: Wytnij, Kopiuj, Wklej, Wklej specjalnie…, Wyczyść zawartość, Formatuj komórki…,
     Szerokość kolumny…, Autodopasowanie, Ukryj, Odkryj (+ dotychczasowe pozycje zakładki: dzień, sortowanie, filtr). Klik poza zaznaczonymi całymi kolumnami
     zaznacza tę kolumnę (jak Excel).
   • menu komórki: Wysokość wiersza…, Autodopasowanie wysokości wiersza, Szerokość kolumny…, Ukryj kolumny, Odkryj kolumny – dla WSZYSTKICH zaznaczonych wierszy / kolumn.
   • Wysokość w punktach, szerokość w znakach – jak w Excelu (15 pkt = 20 px; 8,43 znaku = 64 px); 0 = ukryj.
   • przeciągnięcie krawędzi (i 2× klik) przy kilku zaznaczonych całych wierszach / kolumnach zmienia wszystkie naraz.
   Zapis: wysokość S.settings.rowH[zakładka][xmRowId] (jak agN), szerokość Praca S.settings.colW (px/gfs, dni wspólnie), arkusze S.ssW[rodzaj][kol],
   ukryte kolumny Praca S.settings.ukryte, arkusze S.settings.ssHid[rodzaj]. Wygląd, czcionki i wydruk – bez zmian. Nie usuwać. */
const AXH = {};
const axhPt = px => Math.round(px * 0.75 * 4) / 4;            // px → pkt (co 0,25 jak Excel)
const axhPtPx = pt => Math.round(pt * 4 / 3);
const axhCh = px => Math.max(0, Math.round((px - 5) / 7 * 100) / 100); // px → znaki (Excel: 7 px na znak + 5 px marginesu)
const axhChPx = ch => Math.round(ch * 7 + 5);
const axhNum = s => { const v = parseFloat(String(s == null ? '' : s).replace(',', '.').trim()); return isFinite(v) ? v : NaN; };
const axhFmt = v => String(v).replace('.', ',');
function axhRects() { return typeof agfRects === 'function' ? agfRects() : [XA.rect()]; }
function axhRowsSel() { const s = new Set(); for (const R of axhRects()) for (let r = R.r0; r <= R.r1; r++) s.add(r); return [...s].sort((a, b) => a - b); }
function axhColsSel() { const s = new Set(); for (const R of axhRects()) for (let c = R.c0; c <= R.c1; c++) s.add(c); return [...s].sort((a, b) => a - b); }
function axhFullRows() { const n = XA.nC(); const R = XA.rect(); return R.c0 === 0 && R.c1 >= n - 1; }
function axhFullCols() { const n = XA.nR(); const R = XA.rect(); return R.r0 === 0 && R.r1 >= n - 1; }
function axhTr(r) { const sh = XA.sh(); const td = sh ? sh.tds && sh.tds[r] && sh.tds[r].find(Boolean) : (G.tds && G.tds[r] && G.tds[r].find(Boolean)); return td && td.parentElement; }
function axhUndo(label, undo, redo) { undoStack.push({ label, custom: true, view: S.view, undo, redo }); redoStack.length = 0; }

/* ---------- wysokość wiersza ---------- */
function axhRowIds() { const sh = XA.sh() || null; const out = []; for (const r of axhRowsSel()) { const id = xmRowId(r, sh); if (id != null && !out.includes(id)) out.push(id); } return out; }
function axhRowHMany(ids, px, label) { if (!ids.length) return; const key = curTabKey(); const M0 = ((S.settings.rowH || {})[key]) || {}; const old = {}; ids.forEach(id => { old[id] = M0[id] ?? null; });
  const put = f => { const A = { ...(S.settings.rowH || {}) }; const M = { ...(A[key] || {}) }; ids.forEach(id => { const v = f(id); if (v) M[id] = v; else delete M[id]; }); if (Object.keys(M).length) A[key] = M; else delete A[key]; S.settings.rowH = A; save(); if (curTabKey() === key) { XA.refresh(); agnRowHApply(); } };
  put(() => px); axhUndo(label || 'Wysokość wiersza', () => put(id => old[id]), () => put(() => px)); }
async function axhRowHeightDlg() {
  if (!XA.ok() || xaRo()) return; const ids = axhRowIds(); if (!ids.length) { toast('Zaznacz wiersz (Shift+Spacja) i spróbuj jeszcze raz', 'warn'); return; }
  const tr = axhTr(XA.rect().r0); const cur = tr ? axhPt(tr.getBoundingClientRect().height) : 15;
  const v = await uiPrompt(`Wysokość wiersza (w punktach, jak w Excelu; 0 = ukryj)${ids.length > 1 ? ` – dla ${ids.length} zaznaczonych wierszy` : ''}:`, axhFmt(cur)); if (v == null) return;
  const pt = axhNum(v); if (!(pt >= 0 && pt <= 409)) { toast('Wpisz liczbę od 0 do 409 (punkty)', 'warn'); return; }
  if (pt === 0) { agmHideRows(true); return; }
  const px = Math.max(6, axhPtPx(pt)); axhRowHMany(ids, px); toast(`Wysokość wiersza: ${axhFmt(pt)} pkt${ids.length > 1 ? ` (${ids.length} wierszy)` : ''} – Ctrl+Z cofa`, 'ok');
}
function axhRowAuto() { if (!XA.ok() || xaRo()) return; const ids = axhRowIds(); if (!ids.length) return; axhRowHMany(ids, null, 'Autodopasowanie wysokości wiersza'); toast(`Autodopasowanie wysokości wiersza${ids.length > 1 ? ` (${ids.length} wierszy)` : ''}`, 'ok'); }

/* ---------- szerokość kolumny ---------- */
function axhColW(c) { const sh = XA.sh(); const col = XA.col(c); if (!col) return 64; if (sh) return col.w || 64; return col.w || 64; }
function axhWSnap() { const sh = XA.sh(); return sh ? JSON.stringify(((S.ssW || {})[ssKind(sh)]) || {}) : JSON.stringify(S.settings.colW || {}); }
function axhWPut(json) { const sh = XA.sh(); const v = JSON.parse(json); if (sh) { S.ssW = S.ssW || {}; const K = ssKind(sh); if (Object.keys(v).length) S.ssW[K] = v; else delete S.ssW[K]; save(); sh.render(); } else { S.settings.colW = v; G.fitW = {}; G._fitC = {}; save(); renderGrid(true); } }
function axhColWMany(cs, px, label) { // px = null → automatyczna / domyślna
  const sh = XA.sh(); const before = axhWSnap();
  if (sh) { S.ssW = S.ssW || {}; const K = ssKind(sh); const W = S.ssW[K] = { ...(S.ssW[K] || {}) }; for (const c of cs) { const col = sh.cols[c]; if (!col) continue; if (px) W[col.k] = Math.max(30, px); else delete W[col.k]; } if (!Object.keys(W).length) delete S.ssW[K]; save(); sh.render(); }
  else { const g = +(S.settings.gfs || 1); const W = S.settings.colW = { ...(S.settings.colW || {}) }; for (const c of cs) { const col = G.cols[c]; if (!col) continue; const k = col.date ? 'date' : col.k; if (px) W[k] = Math.round(Math.max(28, px) / g); else delete W[k]; } G.fitW = {}; G._fitC = {}; save(); renderGrid(true); }
  const after = axhWSnap(); if (after !== before) axhUndo(label || 'Szerokość kolumny', () => axhWPut(before), () => axhWPut(after));
}
async function axhColWidthDlg() {
  if (!XA.ok() || xaRo()) return; const cs = axhColsSel(); if (!cs.length) return;
  const cur = axhCh(axhColW(XA.rect().c0)); const day = !XA.sh() && cs.some(c => G.cols[c] && G.cols[c].date);
  const v = await uiPrompt(`Szerokość kolumny (w znakach, jak w Excelu; 0 = ukryj)${cs.length > 1 ? ` – dla ${cs.length} zaznaczonych kolumn` : ''}${day ? ' · w Pracy wszystkie kolumny z dniami mają jedną szerokość' : ''}:`, axhFmt(cur)); if (v == null) return;
  const ch = axhNum(v); if (!(ch >= 0 && ch <= 255)) { toast('Wpisz liczbę od 0 do 255 (znaki)', 'warn'); return; }
  if (ch === 0) { axhHideCols(true); return; }
  axhColWMany(cs, axhChPx(ch)); toast(`Szerokość kolumny: ${axhFmt(ch)} zn.${cs.length > 1 ? ` (${cs.length} kolumn)` : ''} – Ctrl+Z cofa`, 'ok');
}
function axhColAuto() { if (!XA.ok() || xaRo()) return; const sh = XA.sh(); const cs = axhColsSel();
  if (sh && !/^y:/.test(curTabKey()) && typeof agfAutoFit === 'function') { const before = axhWSnap(); for (const c of cs) agfAutoFit(sh, c); const after = axhWSnap(); if (after !== before) axhUndo('Autodopasowanie szerokości kolumny', () => axhWPut(before), () => axhWPut(after)); return; }
  axhColWMany(cs, null, 'Autodopasowanie szerokości kolumny'); toast(sh ? 'Szerokość domyślna (Sytuacja – układ stały)' : 'Szerokość automatyczna', 'ok'); }
function axhColDefault() { if (!XA.ok() || xaRo()) return; axhColWMany(axhColsSel(), null, 'Szerokość domyślna'); toast('Szerokość domyślna', 'ok'); }

/* ---------- ukryj / odkryj kolumny (wszystkie zaznaczone) ---------- */
function axhHidSnap() { const sh = XA.sh(); return sh ? JSON.stringify(((S.settings.ssHid || {})[ssKind(sh)]) || []) : JSON.stringify(S.settings.ukryte || []); }
function axhHidPut(json) { const sh = XA.sh(); const L = JSON.parse(json); if (sh) { const H = S.settings.ssHid = S.settings.ssHid || {}; const K = ssKind(sh); if (L.length) H[K] = L; else delete H[K]; save(); ssRefresh(sh); } else { S.settings.ukryte = L; G.fitW = {}; G._fitC = {}; save(); renderGrid(true); } }
function axhHiddenList() { return JSON.parse(axhHidSnap()); }
function axhAllCols() { const sh = XA.sh(); if (sh) return sh.cfg.cols(); const P = curPraca(); return [...FIXED_COLS, ...(P ? pracaDates(P).map(d => ({ k: 'd:' + P.id + ':' + d, date: d })) : [])]; } /* 10.77: Praca – także dni (klucz d:<praca>:<data>) */
function axhKey(col) { const P = !XA.sh() && col && col.date && curPraca(); return P ? 'd:' + P.id + ':' + col.date : col.k; } // pełna kolejność kolumn (z ukrytymi)
function axhHideCols(on) {
  if (!XA.ok() || xaRo()) return; const sh = XA.sh(); const before = axhHidSnap(); const L = new Set(JSON.parse(before)); let n = 0, skip = 0;
  const cs = axhColsSel().map(c => XA.col(c)).filter(Boolean);
  if (on) { for (const col of cs) { const ok = sh ? sh.cfg.cols().indexOf(col) !== 0 && sh.cols.indexOf(col) !== 0 : !(col.k === 'ob' || col.k === 'nr' || (col.date && G.cols.filter(x => x.date && !cs.includes(x)).length < 1)); if (!ok) { skip++; continue; } const kk = axhKey(col); if (!L.has(kk)) { L.add(kk); n++; } }
    if (!n) { toast(skip ? (sh ? 'Pierwszej kolumny arkusza nie ukrywa się' : 'W Pracy nie ukrywa się kolumn OBIEG / Nr pociągu ani wszystkich dni naraz') : 'Zaznaczone kolumny są już ukryte', 'warn'); return; } }
  else { if (!L.size) { toast('Na tej zakładce nie ma ukrytych kolumn', 'warn'); return; }
    const all = axhAllCols(); const idx = cs.map(c => all.findIndex(x => x.k === axhKey(c))).filter(i => i >= 0); let lo = Math.min(...idx), hi = Math.max(...idx);
    const hidAt = i => all[i] && L.has(all[i].k); while (lo - 1 >= 0 && hidAt(lo - 1)) lo--; while (hi + 1 < all.length && hidAt(hi + 1)) hi++;
    for (let i = lo; i <= hi; i++) if (all[i] && L.delete(all[i].k)) n++;
    if (!n) { const t = L.size; L.clear(); n = t; } } // nic obok zaznaczenia – odkryj wszystkie (jak Ctrl+A → Odkryj w Excelu)
  const after = JSON.stringify([...L]); axhHidPut(after); axhUndo(on ? 'Ukrycie kolumn' : 'Odkrycie kolumn', () => axhHidPut(before), () => axhHidPut(after));
  toast(on ? `Ukryto kolumny: ${n}${skip ? ` (pominięto ${skip} – tych się nie ukrywa)` : ''} – zaznacz kolumny obok i prawy klik → Odkryj` : `Odkryto kolumny: ${n}`, 'ok');
}

/* ---------- prawy klik na nagłówku kolumny: zaznacz kolumnę (jak Excel), potem menu ---------- */
function axhSelCol(c) { const sh = XA.sh(); const n = XA.nR(); const R = XA.rect(); if (R.r0 === 0 && R.r1 >= n - 1 && c >= R.c0 && c <= R.c1) return;
  if (sh) { Object.assign(sh.sel, { ar: 0, ac: c, r: Math.max(0, n - 1), c }); sh.paint ? sh.paint() : sh.render(); } else { Object.assign(G.sel, { ar: 0, ac: c, r: Math.max(0, n - 1), c }); paintSel(); } }
function axhColTop() { return [
  { t: '✂ Wytnij', k: 'Ctrl+X', f: () => xaCopy(true) },
  { t: '⧉ Kopiuj', k: 'Ctrl+C', f: () => xaCopy(false) },
  { hd: 'Opcje wklejania:' },
  { t: '📋 Wklej', k: 'Ctrl+V', f: () => xaPaste() },
  { t: 'Wklej specjalnie…', k: 'Ctrl+Alt+V', f: xaPasteSpecial },
  { sep: 1 }].concat(XA.sh() ? [] : [ /* 10.86 MECHANIZM „WSTAW / USUŃ NA NAGŁÓWKU KOLUMNY” (jak Excel, #118): w Pracy kolumna = dzień. Nie usuwać. */
  { t: 'Wstaw', f: () => xaInsCol() },
  { t: 'Usuń', f: () => xaDelCol() }]); }
function axhColSize() { const n = axhHiddenList().length; return [
  { t: 'Formatuj komórki…', k: 'Ctrl+1', f: () => fmtDialog() },
  { t: '↔ Szerokość kolumny…', k: '', f: () => setTimeout(axhColWidthDlg, 0) },
  { t: 'Autodopasowanie szerokości kolumny', k: '', f: axhColAuto },
  { t: 'Ukryj', k: XA.sh() ? 'Ctrl+0' : '', f: () => axhHideCols(true) },
  { t: `Odkryj${n ? ' (' + n + ')' : ''}`, k: XA.sh() ? 'Ctrl+Shift+0' : '', f: () => axhHideCols(false), dis: !n }]; }

/* ---------- menu komórki: wiersze i kolumny ---------- */
(function () { const o = xaCellItems; xaCellItems = function () { const L = o.apply(this, arguments); try {
  let i = L.findIndex(x => x && /^Odkryj wszystkie wiersze/.test(x.t || '')); if (i < 0) i = L.findIndex(x => x && x.t === 'Odkryj wiersze'); if (i < 0) i = L.findIndex(x => x && x.t === 'Wyczyść zawartość');
  const n = axhHiddenList().length;
  L.splice(i >= 0 ? i + 1 : L.length, 0,
    { t: '↕ Wysokość wiersza…', k: '', f: () => setTimeout(axhRowHeightDlg, 0) },
    { t: 'Autodopasowanie wysokości wiersza', k: '', f: axhRowAuto },
    { t: '↔ Szerokość kolumny…', k: '', f: () => setTimeout(axhColWidthDlg, 0) },
    { t: 'Ukryj kolumny', k: '', f: () => axhHideCols(true) },
    { t: `Odkryj kolumny${n ? ' (' + n + ')' : ''}`, k: '', f: () => axhHideCols(false), dis: !n });
} catch (e) { } return L; }; })();

/* ---------- przeciąganie / 2× klik krawędzi przy kilku zaznaczonych całych wierszach / kolumnach – wszystkie naraz ---------- */
(function () { const o = agnRowHSet; agnRowHSet = function (id, px) {
  try { if (!AXH.inMany && XA.ok() && axhFullRows()) { const ids = axhRowIds(); if (ids.length > 1 && ids.includes(id)) { AXH.inMany = 1; try { axhRowHMany(ids, px); } finally { AXH.inMany = 0; } return; } } } catch (e) { }
  return o.apply(this, arguments); }; })();
addEventListener('mousedown', e => { AXH.w0 = null; if (e.button !== 0 || !S || S.view !== 'grid' || !XA.ok()) return; const th = e.target.closest && e.target.closest('#gridwrap thead th[data-hc], .gridwrap.ss thead th[data-hc]'); if (!th) return;
  if (!axhFullCols() || axhColsSel().length < 2) return; AXH.w0 = { snap: axhWSnap(), cs: axhColsSel(), sh: XA.sh(), t: curTabKey() }; }, true);
addEventListener('mouseup', () => { const d = AXH.w0; if (!d) return; AXH.w0 = null; setTimeout(() => { try {
  if (curTabKey() !== d.t || XA.sh() !== d.sh) return; const A = JSON.parse(d.snap), B = JSON.parse(axhWSnap()); const ks = new Set([...Object.keys(A), ...Object.keys(B)]); let k = null; for (const x of ks) if (A[x] !== B[x]) { k = x; break; } if (k == null) return;
  const keyOf = c => { const col = XA.col(c); return col ? (d.sh ? col.k : (col.date ? 'date' : col.k)) : null; }; if (!d.cs.some(c => keyOf(c) === k)) return;
  const v = B[k]; const W = d.sh ? (S.ssW[ssKind(d.sh)] = { ...(S.ssW[ssKind(d.sh)] || {}) }) : (S.settings.colW = { ...(S.settings.colW || {}) });
  for (const c of d.cs) { const kk = keyOf(c); if (kk == null) continue; if (v == null) delete W[kk]; else W[kk] = v; }
  const after = axhWSnap(); axhWPut(after); axhUndo('Szerokość kolumny', () => axhWPut(d.snap), () => axhWPut(after));
} catch (e) { } }, 30); }, true);
