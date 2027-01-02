/* =====================================================================
   MENU JAK W EXCELU – w wyglądzie programu, działa na każdej zakładce (Praca D/C, Sytuacja, Liczniki,
   PALIWO, PK+PH, Oznaczenia…) i w każdym miesiącu.
   Prawy przycisk na komórce: Wytnij, Kopiuj, Opcje wklejania, Wklej specjalnie…, Wstaw…, Usuń…,
   Wyczyść zawartość, Filtruj ▸, Sortuj ▸, Wstaw komentarz, Formatuj komórki…, Wybierz z listy rozwijanej…,
   Definiuj nazwę…, Hiperłącze… (+ mini pasek formatowania).
   Prawy przycisk na zakładce: Wstaw…, Usuń, Zmień nazwę, Przenieś lub kopiuj…, Wyświetl kod, Chroń arkusz…,
   Kolor karty ▸, Ukryj, Odkryj…, Zaznacz wszystkie arkusze.
   ===================================================================== */
const XA = {
  sh() { return (typeof fmtSheetOn === 'function' && fmtSheetOn()) || null; },
  grid() { return S.view === 'grid' && !XA.sh() && curTabKey().startsWith('p:') && !!curPraca(); },
  ok() { return S.view === 'grid' && (!!XA.sh() || XA.grid()); },
  rect() { const sh = XA.sh(); return sh ? sh.rect() : selRect(); },
  nR() { const sh = XA.sh(); return sh ? sh.rows.length : G.rows.length; },
  nC() { const sh = XA.sh(); return sh ? sh.cols.length : G.cols.length; },
  row(r) { const sh = XA.sh(); return sh ? sh.rows[r] : G.rows[r]; },
  col(c) { const sh = XA.sh(); return sh ? sh.cols[c] : G.cols[c]; },
  txt(r, c) { const sh = XA.sh(); const row = XA.row(r), col = XA.col(c); if (!row || !col) return ''; try { return sh ? ssCellTxt(sh, row, col) : (col.k === 'km' && row.r && !row.sum ? String(row.r.km == null ? '' : row.r.km) : String(cellText(row, col, curPraca()) || '')); } catch (e) { return ''; } },
  fkey(r, c) { const sh = XA.sh(); const row = XA.row(r), col = XA.col(c); if (!row || !col) return null; if (sh) return row._new || row._sum ? null : sh.fmtKey(row, col); return row.sum || !row.r ? null : gridFmtKey(curPraca(), row, col); },
  fmt(r, c) { const k = XA.fkey(r, c); return (k && S.fmt && S.fmt[k]) || {}; },
  cur() { const sh = XA.sh(); return sh ? { r: sh.sel.r, c: sh.sel.c } : { r: G.sel.r, c: G.sel.c }; },
  matrix(R) { R = R || XA.rect(); const out = []; for (let r = R.r0; r <= R.r1; r++) { const a = []; for (let c = R.c0; c <= R.c1; c++) a.push(XA.txt(r, c)); out.push(a); } return out; },
  select(r0, c0, r1, c1) { const sh = XA.sh(); r1 = r1 == null ? r0 : r1; c1 = c1 == null ? c0 : c1;
    if (sh) { Object.assign(sh.sel, { ar: r0, ac: c0, r: r1, c: c1 }); sh.paint ? sh.paint() : sh.render(); /* 10.44 MECHANIZM (19.12.2026): jak w Pracy (ensureVisible) – aktywna komórka zawsze przewinięta na ekran, też szeroka ostatnia kolumna (EWIDENCJA NAPRAW „Uwagi”). Nie usuwać. */ try { if (sh.vis) sh.vis(); } catch (e) { } return; }
    const mr = Math.max(0, G.rows.length - 1), mc = Math.max(0, G.cols.length - 1), cl = (v, m) => Math.max(0, Math.min(m, v)); Object.assign(G.sel, { ar: cl(r0, mr), ac: cl(c0, mc), r: cl(r1, mr), c: cl(c1, mc) }); paintSel(); try { ensureVisible(r1, c1); } catch (e) { } },
  // wpis macierzy od lewego górnego rogu zaznaczenia (jedna operacja = jedno Ctrl+Z)
  write(M) { const clean = v => String(v == null ? '' : v).replace(/[\t\r\n]+/g, ' '); const tsv = M.map(a => a.map(clean).join('\t')).join('\n');
    const sh = XA.sh(); if (sh) { if (!tsv.replace(/[\t\n]/g, '').trim()) { const { r0, c0 } = sh.rect(); const ch = []; M.forEach((a, i) => a.forEach((v, j) => { const row = sh.rows[r0 + i], col = sh.cols[c0 + j]; if (row && col) ch.push({ row, col, v: '' }); })); return sh.set(ch, sh.cfg.name + ': zmiana'); } return sh.paste(tsv); }
    if (!tsv.replace(/[\t\n]/g, '').trim()) { const { r0, c0 } = selRect(); XA.select(r0, c0, r0 + M.length - 1, c0 + (M[0] || ['']).length - 1); clearSel(true); return; } return pasteTSV(tsv); },
  refresh() { const sh = XA.sh(); if (sh) { sh._vcache = null; sh.render(); } else if (XA.grid()) renderGrid(true); },
  name() { const sh = XA.sh(); return sh ? sh.cfg.name : (curPraca() || {}).name; },
};
const xaAddr = (r, c) => { let s = '', n = c + 1; while (n > 0) { const m = (n - 1) % 26; s = String.fromCharCode(65 + m) + s; n = Math.floor((n - 1) / 26); } return s + (r + 1); };
function xaRo() { if (typeof LIVE !== 'undefined' && LIVE.mode === 'view') { liveRoWarn(); return true; } if (protOn()) { toast('Arkusz jest chroniony – odblokuj: prawy przycisk na zakładce → Nie chroń arkusza', 'warn'); return true; } return false; }

/* ---------- schowek ---------- */
async function xaCopy(cut) {
  const sh = XA.sh();
  if (sh) { const t = sh.tsv(); try { await navigator.clipboard.writeText(t); } catch (e) { } G.clip = { tsv: t, t: Date.now() }; const ro = cut && xaRo(); if (cut && !ro) sh.key({ key: 'Delete', preventDefault() { }, stopPropagation() { } }); toast(cut && !ro ? 'Wycięto' : 'Skopiowano'); return; }
  const t = copyTSV(!!cut && !xaRo()); try { await navigator.clipboard.writeText(t); } catch (e) { }
}
async function xaPaste(mode) {
  if (xaRo()) return;
  if (mode === 'formats') { if (XA.sh()) { toast('W tym arkuszu formaty kopiuje 🖌 Malarz formatów', 'warn'); return; } return xlPasteSpecial('formats'); }
  let t = await xlClipText(); if (!t) { toast('Schowek jest pusty', 'warn'); return; }
  let M = ssParseTsv(String(t)); if (!M.length) return;
  if (mode === 'transpose') { const T = []; M.forEach((a, i) => a.forEach((v, j) => { (T[j] = T[j] || [])[i] = v; })); M = T.map(a => Array.from(a, v => v == null ? '' : v)); }
  if (mode === 'skip') { const { r0, c0 } = XA.rect(); M = M.map((a, i) => a.map((v, j) => String(v).trim() === '' ? XA.txt(r0 + i, c0 + j) : v)); }
  if (mode === 'values' && !XA.sh()) return pasteTSV(M.map(a => a.join('\t')).join('\n'), 'values');
  XA.write(M);
}
async function xaPasteSpecial() {
  const v = await uiChoice('Wklej specjalnie – co wkleić?', [{ t: 'Anuluj', v: null }, { t: 'Formaty', v: 'formats' }, { t: 'Wartości', v: 'values' }, { t: 'Pomiń puste', v: 'skip' }, { t: 'Transpozycja', v: 'transpose' }, { t: 'Wszystko', v: 'all', pri: true }]);
  if (v) xaPaste(v === 'all' ? null : v);
}

/* ---------- Wstaw… / Usuń… (jak okna Excela) ---------- */
function xaShift(dir) { // przesuwa zawartość (jak Excel), z pominięciem wierszy/komórek, których nie wolno zmieniać
  if (xaRo()) return; const R = XA.rect(), h = R.r1 - R.r0 + 1, w = R.c1 - R.c0 + 1, NR = XA.nR(), NC = XA.nC(); const sh = XA.sh();
  /* MECHANIZM 10.84 „PALIWO BEZ PRZESUWANIA” (dyspozytor 31.12.2026: „Usuń – przesuń komórki do góry” w kolumnie Dzień/Dyspozytor przesunęło dni i dyspozytorów
     do cudzych tankowań – wiersze PALIWA ułożone są wg dnia i godziny, więc przesuwanie wartości między wierszami nie ma sensu). W PALIWIE:
     Usuń – przesuń do góry / w lewo = usunięcie zaznaczonych tankowań (całe wiersze, z pytaniem TAK/NIE); Wstaw – przesuń w dół / w prawo = nowe puste tankowanie.
     Wartości nigdy nie przechodzą do innego wiersza. Inne arkusze – jak dotąd. Nie usuwać. */
  if (sh && /^Paliwo /.test((sh.cfg && sh.cfg.name) || '')) { if (dir === 'up' || dir === 'left') return xaDelRow(); return xaInsRow(); }
  const ed = (r, c) => { const row = XA.row(r), col = XA.col(c); if (!row || !col) return false; return sh ? (!row._new && !row.lbl && !row._sum && sh.canEdit(row, col)) : (!row.sum && !!row.r && isEditable(row, col)); };
  const lines = []; // listy komórek, w których przesuwamy
  if (dir === 'down' || dir === 'up') for (let c = R.c0; c <= R.c1; c++) { const L = []; for (let r = R.r0; r < NR; r++) if (ed(r, c)) L.push([r, c]); lines.push(L); }
  else for (let r = R.r0; r <= R.r1; r++) { const L = []; for (let c = R.c0; c < NC; c++) if (ed(r, c)) L.push([r, c]); lines.push(L); }
  const fwd = dir === 'down' || dir === 'right'; const ch = []; let lost = 0; const grow = [];
  for (const L of lines) { const n = L.filter(([r, c]) => r <= R.r1 && c <= R.c1).length; if (!n) continue; const v = L.map(([r, c]) => XA.txt(r, c)); const nv = fwd ? [...Array(n).fill(''), ...v].slice(0, v.length) : [...v.slice(n), ...Array(n).fill('')];
    /* Łatka 10.5 – jak Excel: nic nie wypada. Arkusz z dopisywaniem wierszy rośnie w dół (nowe wiersze), gdzie indziej – odmowa bez zmian */
    const tail = fwd ? v.slice(Math.max(0, v.length - n)) : [];
    if (fwd && dir === 'down' && sh && sh.cfg.newRow && tail.some(Boolean)) { tail.forEach((t, k) => { if (t) grow.push({ k, c: L[0][1], v: t }); }); }
    else if (fwd) lost += tail.filter(Boolean).length;
    L.forEach(([r, c], i) => { if (nv[i] !== v[i]) ch.push({ r, c, v: nv[i] }); }); }
  if (lost) { toast(`Nie można wstawić komórek – ${lost} wpis(ów) z końca wypadłoby poza arkusz. Najpierw dodaj wiersz (Ctrl+Shift++) albo przesuń w dół.`, 'warn'); return; }
  if (!ch.length) { toast('Nic do przesunięcia', 'ok'); return; }
  const lbl = { down: 'Wstaw – przesuń komórki w dół', right: 'Wstaw – przesuń komórki w prawo', up: 'Usuń – przesuń komórki do góry', left: 'Usuń – przesuń komórki w lewo' }[dir];
  if (sh) sh.set(ch.map(x => ({ row: sh.rows[x.r], col: sh.cols[x.c], v: x.v })).concat(grow.map(x => ({ row: { _new: true, _k: x.k }, col: sh.cols[x.c], v: x.v }))), sh.cfg.name + ': ' + lbl);
  else { applyChanges(ch.map(x => ({ u: G.rows[x.r].r.uid, f: fieldOf(G.cols[x.c]), v: xlNorm(G.cols[x.c], x.v) })), lbl); renderGrid(true); }
  toast(grow.length ? `${lbl} – arkusz wydłużono o nowe wiersze (Ctrl+Z cofa)` : lbl + ' (Ctrl+Z cofa)', 'ok');
}
/* Łatka 10.5 – jak Excel: zaznaczone N wierszy → wstawia N wierszy (bez limitu); okno (np. nowy pojazd) – raz */
function xaInsRow() { if (xaRo()) return; const R = XA.rect(); const N = Math.max(1, (R.r1 - R.r0 + 1) || 1);
  for (let i = 0; i < N; i++) { if (i && document.querySelector('.uiov')) break; xaInsRow1(); } }
function xaInsRow1() { const sh = XA.sh(); if (!sh) return insertRow(false);
  if (sh.cfg.addRow) return sh.cfg.addRow(sh.sel.r); const it = sh.cfg.ctxExtra && sh.cfg.ctxExtra(sh).find(x => /^(＋ )?Wstaw/.test(x.t || '')); if (it) return it.f();
  if (sh.cfg.newRow) { toast('Nowy wiersz: wpisz w ostatnim wierszu (＋)', 'ok'); sh.setSel(sh.rows.length - 1, 0); return; } toast('W tym arkuszu wiersze są stałe – można wyczyścić zawartość', 'warn'); }
function xaDelRow() { if (xaRo()) return; const sh = XA.sh(); if (!sh) return deleteRows();
  if (sh.cfg.delRow) return sh.cfg.delRow(sh.rows[sh.sel.r]); const it = sh.cfg.ctxExtra && sh.cfg.ctxExtra(sh).find(x => /^(🗑 )?Usuń wiersz/.test(x.t || '')); if (it) return it.f();
  toast('W tym arkuszu wierszy nie usuwa się – wyczyść zawartość (Delete)', 'warn'); }
function xaInsCol() { if (xaRo()) return; if (XA.sh()) { toast('Kolumny tego arkusza są stałe – można je ukryć / odkryć (prawy przycisk na nagłówku)', 'warn'); return; } const col = G.cols[G.sel.c]; insertDayCol(col && col.date ? nextFreeDay(curPraca(), col.date) : null); }
function xaDelCol() { if (xaRo()) return; if (XA.sh()) { const sh = XA.sh(); const col = sh.cols[sh.sel.c]; if (col && sh.cols.indexOf(col) > 0) { ssHideCol(sh, col, true); toast('Kolumna ukryta (dane zostają) – prawy przycisk na nagłówku → Odkryj', 'ok'); } return; }
  const col = G.cols[G.sel.c]; if (!col || !col.date) { toast('Usunąć można kolumnę z dniem – pozostałe kolumny można ukryć', 'warn'); return; } deleteDayCols(); }
async function xaInsertDlg() {
  const v = await uiChoice('Wstawianie', [{ t: 'Anuluj', v: null }, { t: 'Przesuń komórki w prawo', v: 'right' }, { t: 'Przesuń komórki w dół', v: 'down', pri: true }, { t: 'Cały wiersz', v: 'row' }, { t: 'Cała kolumna', v: 'col' }]);
  if (v === 'row') xaInsRow(); else if (v === 'col') xaInsCol(); else if (v) xaShift(v);
}
async function xaDeleteDlg() {
  const v = await uiChoice('Usuwanie', [{ t: 'Anuluj', v: null }, { t: 'Przesuń komórki w lewo', v: 'left' }, { t: 'Przesuń komórki do góry', v: 'up', pri: true }, { t: 'Cały wiersz', v: 'row' }, { t: 'Cała kolumna', v: 'col' }]);
  if (v === 'row') xaDelRow(); else if (v === 'col') xaDelCol(); else if (v) xaShift(v);
}
function xaClear() { if (xaRo()) return; const sh = XA.sh(); if (sh) sh.key({ key: 'Delete', preventDefault() { }, stopPropagation() { } }); else clearSel(); }

/* ---------- Filtruj ▸ / Sortuj ▸ ---------- */
const XAF = { g: null, s: {} }; // filtr / sortowanie wg koloru: g – Praca, s[rodzaj arkusza]
const xaColorOf = (f, how) => how === 'fc' ? (f.fc || '') : how === 'icon' ? (f.nt ? 'nt' : f.ln ? 'ln' : '') : (f.bg || '');
function xaFilterBy(how) { // 'val' | 'bg' | 'fc'
  const { r, c } = XA.cur(); const col = XA.col(c), row = XA.row(r); if (!col || !row) return; const sh = XA.sh();
  if (how === 'val') { const v = !sh && col.k === 'ob' && row.ob ? row.ob.id : XA.txt(r, c);
    if (sh) { const kind = ssKind(sh); const F = SSV.f[kind] = SSV.f[kind] || {}; if (v) F[col.k] = v; else delete F[col.k]; ssRefresh(sh); toast(v ? `Filtr: „${v}” w kolumnie ${String(col.t || col.k).replace(/<[^>]+>/g, ' ').trim()}` : 'Pusta komórka – filtr kolumny zdjęty', 'ok'); return; }
    XF.on = true; XF.f[col.k] = new Set([v]); renderGrid(true); fmtSync(); if (G.xfInfo) toast(G.xfInfo); return; }
  const f = XA.fmt(r, c), val = xaColorOf(f, how);
  const st = { k: col.date ? 'd:' + col.date : col.k, how, val, col };
  if (sh) XAF.s[ssKind(sh)] = st; else { XAF.g = { ...st, pid: curPraca().id }; XF.on = true; }
  XA.refresh(); if (!sh) fmtSync(); toast(`Filtr wg ${how === 'fc' ? 'koloru czcionki' : 'koloru komórki'}${val ? '' : ' (bez koloru)'} – Wyczyść filtr przywraca wszystko`, 'ok');
}
function xaFilterClear(all) {
  const sh = XA.sh(); const { c } = XA.cur(); const col = XA.col(c);
  if (sh) { const kind = ssKind(sh); delete XAF.s[kind]; if (all) ssFilterOff(sh); else { if (SSV.f[kind] && col) delete SSV.f[kind][col.k]; ssRefresh(sh); } toast('Filtr wyczyszczony', 'ok'); return; }
  XAF.g = null; if (all) { XF.f = {}; } else if (col) delete XF.f[col.k]; renderGrid(true); fmtSync(); toast('Filtr wyczyszczony', 'ok');
}
function xaReapply() { const sh = XA.sh(); if (sh) ssRefresh(sh); else renderGrid(true); toast('Zastosowano ponownie filtr i sortowanie', 'ok'); }
// Praca: kolorowe kryterium filtra (dokładane do autofiltra)
(function () {
  const orig = xfFilterRows;
  xfFilterRows = function (out, p) {
    let res = orig(out, p); const F = XAF.g; if (!F || F.pid !== p.id || !XF.on) return res;
    const col = (G.cols && G.cols.length ? G.cols : gridCols(p)).find(c => (c.date ? 'd:' + c.date : c.k) === F.k); if (!col) return res;
    const ok = row => xaColorOf((S.fmt || {})[gridFmtKey(p, row, col)] || {}, F.how) === F.val;
    const keep = res.filter(row => row.sum ? true : row.zw ? row.ob.rows.some(r => ok({ ob: row.ob, r })) : ok(row));
    const vis = new Set(keep.filter(r => !r.sum || r.zw).map(r => r.ob)); res = keep.filter(r => !r.sum || r.zw || vis.has(r.ob));
    let prev = null; for (const r of res) { r.first = r.ob !== prev; prev = r.ob; } res.forEach((r, i) => { r.last = !res[i + 1] || res[i + 1].ob !== r.ob; });
    G.xfInfo = `Filtr: ${res.filter(r => !r.sum).length} z ${out.filter(r => !r.sum).length} kursów`; return res;
  };
  const oa = xfActive; xfActive = () => oa() || !!(XAF.g && XF.on);
  const ot = xfToggle; xfToggle = function (force) { const r = ot.apply(this, arguments); if (!XF.on) XAF.g = null; return r; };
})();
// arkusze: filtr / „kolor na górze” wg koloru
(function () {
  const orig = ssViewRows;
  ssViewRows = function (sh, all) {
    let rows = orig(sh, all); if (SSV.off) return rows; const F = XAF.s[ssKind(sh)]; if (!F) return rows;
    const col = sh.cfg.cols().find(c => c.k === F.k); if (!col) return rows;
    const hit = r => xaColorOf((S.fmt || {})[sh.fmtKey(r, col)] || {}, F.how) === F.val;
    if (F.top) { const out = []; let blk = []; const flush = () => { out.push(...blk.filter(hit), ...blk.filter(r => !hit(r))); blk = []; }; for (const r of rows) { if (r.lbl || r._new || r._sum) { flush(); out.push(r); } else blk.push(r); } flush(); return out; }
    return rows.filter(r => r._new || r.lbl || r._sum || hit(r));
  };
})();
async function xaSort(dir, how) { // dir 1/-1; how: undefined | 'bg' | 'fc' (kolor na górze)
  const sh = XA.sh(); const { r, c } = XA.cur(); const col = XA.col(c); if (!col) return;
  if (sh) {
    if (how) { const val = xaColorOf(XA.fmt(r, c), how); XAF.s[ssKind(sh)] = { k: col.k, how, val, top: 1 }; ssRefresh(sh); toast(`Zaznaczony ${how === 'fc' ? 'kolor czcionki' : 'kolor komórki'} na górze`, 'ok'); return; }
    ssSort(sh, col, dir); return;
  }
  // Praca: sortujemy obiegi (kolejność bloków) – kursy w obiegu zostają w kolejności godzin
  if (xaRo()) return; const p = curPraca(); const key = ob => { const rr = G.rows.find(x => x.ob === ob && !x.sum && x.r); return rr ? String(cellText(rr, col, p) || '') : ''; };
  const hasCol = ob => ob.rows.some(rw => xaColorOf((S.fmt || {})[gridFmtKey(p, { ob, r: rw }, col)] || {}, how) === xaColorOf(XA.fmt(r, c), how));
  const nm = how ? `kolor na górze (${col.t || col.k})` : `obiegi wg „${col.t || plDate(col.date)}” ${dir > 0 ? 'A→Z' : 'Z→A'}`;
  tabUndoable('Sortowanie: ' + nm, () => {
    const L = p.obiegi.map((ob, i) => ({ ob, i, k: col.k === 'ob' ? ob.id : key(ob), h: how ? hasCol(ob) : 0 }));
    L.sort((a, b) => how ? (b.h - a.h) || a.i - b.i : dir * a.k.localeCompare(b.k, 'pl', { numeric: true }) || a.i - b.i); p.obiegi = L.map(x => x.ob);
  }, () => renderGrid(true));
  toast('Posortowano: ' + nm + ' (Ctrl+Z cofa)', 'ok');
}
async function xaSortCustom() {
  const n = XA.nC(); const names = []; for (let c = 0; c < n; c++) { const col = XA.col(c); names.push(`${xaAddr(0, c).replace(/\d+$/, '')} – ${String(col.t || (col.date ? plDate(col.date) : col.k)).replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim()}`); }
  const pick = await uiPrompt('Sortowanie niestandardowe – sortuj według kolumny (litera albo nazwa):\n' + names.slice(0, 40).join('\n'), names[XA.cur().c] ? names[XA.cur().c].split(' – ')[0] : 'A'); if (pick == null) return;
  const q = pick.trim().toUpperCase(); let ci = names.findIndex(s => s.split(' – ')[0] === q); if (ci < 0) ci = names.findIndex(s => s.toUpperCase().includes(q)); if (ci < 0) { toast('Nie ma takiej kolumny', 'warn'); return; }
  const d = await uiChoice('Kolejność', [{ t: 'Anuluj', v: null }, { t: 'Od Z do A', v: -1 }, { t: 'Od A do Z', v: 1, pri: true }]); if (!d) return;
  const sh = XA.sh(); if (sh) sh.sel.c = sh.sel.ac = ci; else G.sel.c = G.sel.ac = ci; xaSort(d);
}
function xaFilterMenu(x, y) {
  showContext(x, y, [{ hd: 'Filtruj' },
    { t: 'Wyczyść filtr z kolumny', f: () => xaFilterClear(false) },
    { t: 'Wyczyść wszystkie filtry', f: () => xaFilterClear(true) },
    { t: 'Zastosuj ponownie', f: xaReapply },
    { sep: 1 },
    { t: 'Filtruj według wartości zaznaczonej komórki', f: () => xaFilterBy('val') },
    { t: 'Filtruj według koloru zaznaczonej komórki', f: () => xaFilterBy('bg') },
    { t: 'Filtruj według koloru czcionki zaznaczonej komórki', f: () => xaFilterBy('fc') },
    { t: 'Autofiltr – pokaż listę wartości…', k: 'Ctrl+Shift+L', f: () => { if (XA.sh()) ssFilterMenu(XA.sh()); else { if (!XF.on) xfToggle(true); setTimeout(() => { const b = document.querySelector(`.xfbtn[data-ci="${G.sel.c}"]`); if (b) xfMenu(G.sel.c, b); }, 60); } } }]);
}
function xaSortMenu(x, y) {
  const g = !XA.sh();
  showContext(x, y, [{ hd: g ? 'Sortuj (kolejność obiegów)' : 'Sortuj' },
    { t: 'Sortuj od A do Z', f: () => xaSort(1) },
    { t: 'Sortuj od Z do A', f: () => xaSort(-1) },
    { t: 'Umieść zaznaczony kolor komórki na górze', f: () => xaSort(1, 'bg') },
    { t: 'Umieść zaznaczony kolor czcionki na górze', f: () => xaSort(1, 'fc') },
    { t: 'Sortowanie niestandardowe…', f: xaSortCustom },
    ...(g ? [] : [{ sep: 1 }, { t: 'Przywróć pierwotną kolejność', f: () => { delete XAF.s[ssKind(XA.sh())]; ssFilterOff(XA.sh()); } }])]);
}

/* ---------- Wybierz z listy rozwijanej, Definiuj nazwę, Hiperłącze ---------- */
function xaPickList(x, y) {
  const { c } = XA.cur(); const vals = new Map(); for (let r = 0; r < XA.nR(); r++) { const t = XA.txt(r, c); if (t && t.length <= 60) vals.set(t, (vals.get(t) || 0) + 1); }
  const L = [...vals.keys()].sort((a, b) => a.localeCompare(b, 'pl', { numeric: true })).slice(0, 60);
  if (!L.length) { toast('W tej kolumnie nie ma jeszcze wpisów do wyboru', 'warn'); return; }
  showContext(x, y, [{ hd: 'Wybierz z listy (wpisy z tej kolumny)' }, ...L.map(v => ({ t: v, f: () => { if (!xaRo()) XA.write([[v]]); } }))]);
}
async function xaDefineName() {
  const R = XA.rect(); const def = (XA.txt(R.r0, R.c0) || 'Nazwa').toUpperCase().replace(/[^A-ZĄĆĘŁŃÓŚŹŻ0-9_]+/g, '_').slice(0, 30);
  const v = await uiPrompt(`Definiuj nazwę dla ${xaAddr(R.r0, R.c0)}${R.r1 > R.r0 || R.c1 > R.c0 ? ':' + xaAddr(R.r1, R.c1) : ''} (${XA.name()}).\nPotem: Ctrl+G albo pole adresu (A1) → wpisz nazwę → Enter.`, def); if (v == null) return;
  const n = v.trim().toUpperCase().replace(/\s+/g, '_'); if (!n) return; if (/^[A-Z]{1,3}\d+$/.test(n)) { toast('Nazwa nie może wyglądać jak adres komórki (np. A1)', 'warn'); return; }
  const old = S.names ? { ...S.names } : null; S.names = { ...(S.names || {}), [n]: { k: curTabKey(), ...R } };
  undoStack.push({ label: 'Definiuj nazwę ' + n, custom: true, undo: () => { if (old) S.names = old; else delete S.names; save(); }, redo: () => { S.names = { ...(old || {}), [n]: { k: curTabKey(), ...R } }; save(); } }); redoStack.length = 0; save(); toast(`Nazwa „${n}” zapisana`, 'ok');
}
function xaGotoName(n) {
  const x = S.names && S.names[String(n || '').trim().toUpperCase().replace(/\s+/g, '_')]; if (!x) return false;
  if (!sheetTabsAll().some(t => t.key === x.k)) { toast('Zakładka tej nazwy już nie istnieje', 'warn'); return true; }
  openTab(x.k); setTimeout(() => { XA.select(Math.min(x.r0, XA.nR() - 1), Math.min(x.c0, XA.nC() - 1), Math.min(x.r1, XA.nR() - 1), Math.min(x.c1, XA.nC() - 1)); }, 60); return true;
}
async function xaNames() {
  const L = Object.entries(S.names || {}); if (!L.length) { toast('Brak nazw – zaznacz komórki → prawy przycisk → Definiuj nazwę…', 'warn'); return; }
  const v = await uiChoice('Menedżer nazw – wybierz, aby przejść (albo usunąć)', [{ t: 'Zamknij', v: null }, ...L.slice(0, 12).map(([n, x]) => ({ t: `${n} → ${tabTitle(x.k)} ${xaAddr(x.r0, x.c0)}`, v: n })), { t: '🗑 Usuń nazwę…', v: '__del' }]);
  if (v === '__del') { const d = await uiPrompt('Którą nazwę usunąć?', L[0][0]); if (d && S.names[d.trim().toUpperCase()]) { const old = { ...S.names }; delete S.names[d.trim().toUpperCase()]; undoStack.push({ label: 'Usuń nazwę', custom: true, undo: () => { S.names = old; save(); }, redo: () => { delete S.names[d.trim().toUpperCase()]; save(); } }); save(); toast('Usunięto nazwę', 'ok'); } return; }
  if (v) xaGotoName(v);
}
async function xaLink(del) {
  if (xaRo()) return; const cur = XA.fmt(XA.cur().r, XA.cur().c).ln || '';
  if (del) { fmtApply('usuń hiperłącze', f => { delete f.ln; if (f.fc === '#0563c1') delete f.fc; delete f.u; return f; }); return; }
  const v = await uiPrompt('Hiperłącze – adres strony (https://…), e-mail (mailto:…) albo nazwa zdefiniowana / zakładka.\nOtwieranie: Ctrl + klik w komórkę. Puste = usuń.', cur || 'https://'); if (v == null) return;
  const u = v.trim(); if (!u || u === 'https://') return xaLink(true);
  if (!/^(https?:\/\/|mailto:)/i.test(u) && !(S.names && S.names[u.toUpperCase()]) && !sheetTabsAll().some(t => tabTitle(t.key).toUpperCase() === u.toUpperCase())) { toast('Adres musi zaczynać się od https:// albo mailto: (albo być nazwą / zakładką)', 'warn'); return; }
  fmtApply('hiperłącze', f => { f.ln = u; f.u = 1; f.fc = '#0563c1'; return f; }); toast('Hiperłącze dodane – Ctrl + klik otwiera', 'ok');
}
document.addEventListener('click', e => {
  if (!(e.ctrlKey || e.metaKey) || S.view !== 'grid') return; const td = e.target.closest && e.target.closest('#gridwrap td[data-r], #sheethost td[data-r]'); if (!td) return;
  const f = XA.fmt(+td.dataset.r, +td.dataset.c); const u = f.ln; if (!u) return; e.preventDefault(); e.stopPropagation();
  if (/^(https?:\/\/|mailto:)/i.test(u)) { window.open(u, '_blank', 'noopener'); return; }
  if (xaGotoName(u)) return; const t = sheetTabsAll().find(t => tabTitle(t.key).toUpperCase() === u.toUpperCase()); if (t) openTab(t.key);
}, true);
// pole adresu / Ctrl+G: nazwa zdefiniowana
document.addEventListener('keydown', e => { if (e.key !== 'Enter' || !e.target || !e.target.closest || !e.target.closest('#fxName')) return; const v = (e.target.value != null ? e.target.value : e.target.textContent) || ''; if (S.names && S.names[v.trim().toUpperCase().replace(/\s+/g, '_')]) { e.preventDefault(); e.stopImmediatePropagation(); xaGotoName(v); } }, true);

/* ---------- ochrona arkusza ---------- */
function protOn(key) { const P = S.prot || {}; return !!(P[key || curTabKey()]); }
function xpHash(t) { let h = 2166136261; for (const c of String(t)) { h ^= c.codePointAt(0); h = Math.imul(h, 16777619) >>> 0; } return 'f' + h.toString(36); }
async function protDlg(key) { key = key || curTabKey(); const cur = (S.prot || {})[key];
  if (!cur) { const pw = await uiPrompt(`Chroń arkusz „${tabTitle(key)}”\nHasło do usunięcia ochrony arkusza (opcjonalne – puste = bez hasła):`, ''); if (pw == null) return; if (pw) { const p2 = await uiPrompt('Potwierdź hasło – wpisz je ponownie:', ''); if (p2 !== pw) { toast('Hasła nie są zgodne – ochrona nie została włączona', 'warn'); return; } } protToggle(key, pw); return; }
  if (cur.h) { const pw = await uiPrompt(`Nie chroń arkusza „${tabTitle(key)}” – podaj hasło:`, ''); if (pw == null) return; if (xpHash(pw) !== cur.h) { toast('Podane hasło jest nieprawidłowe', 'warn'); return; } } protToggle(key); }
(function () { const o = protDlg; protDlg = async function () { const r = await o.apply(this, arguments); if (XP.ov) xpRefresh(); return r; }; })();
function protToggle(key, pw) {
  const on = !protOn(key); const P = { ...(S.prot || {}) }; if (on) P[key] = pw ? { h: xpHash(pw) } : 1; else delete P[key];
  const old = S.prot ? { ...S.prot } : null; S.prot = P; if (!Object.keys(P).length) delete S.prot; save();
  if (!pw && !(old && old[key] && old[key].h)) undoStack.push({ tab: on ? null : key, label: on ? 'Chroń arkusz' : 'Nie chroń arkusza', custom: true, undo: () => { const Q = { ...(S.prot || {}) }; if (old && old[key]) Q[key] = old[key]; else delete Q[key]; S.prot = Q; if (!Object.keys(Q).length) delete S.prot; save(); renderSheetTabs(); }, redo: () => { const Q = { ...(S.prot || {}) }; if (P[key]) Q[key] = P[key]; else delete Q[key]; S.prot = Q; if (!Object.keys(Q).length) delete S.prot; save(); renderSheetTabs(); } }); redoStack.length = 0;
  renderSheetTabs(); toast(on ? `🔒 „${tabTitle(key)}” chroniony – wpisy, wklejanie, formatowanie i usuwanie zablokowane` : `🔓 „${tabTitle(key)}” odblokowany`, 'ok');
}
(function () { // blokada zmian w chronionym arkuszu
  const blk = () => { if (protOn()) { toast('🔒 Arkusz chroniony – zmiany zablokowane (prawy przycisk na zakładce → Nie chroń arkusza)', 'warn'); return true; } return false; };
  const oA = applyChanges; applyChanges = function () { const p = curPraca(); if (p && protOn('p:' + p.id)) { toast('🔒 Arkusz chroniony – zmiany zablokowane (prawy przycisk na zakładce → Nie chroń arkusza)', 'warn'); return 0; } return oA.apply(this, arguments); };
  const oU = undoRedo; undoRedo = function (redo) { const st = redo ? redoStack : undoStack, op = st[st.length - 1]; const ks = [curTabKey()]; if (op && op.tab) ks.push(op.tab); if (op && op.batch && op.batch[0] && op.batch[0].p) ks.push('p:' + op.batch[0].p); if (ks.some(k => protOn(k))) { blk(); return; } return oU.apply(this, arguments); };
  const oF = fmtApply; fmtApply = function () { if (blk()) return; return oF.apply(this, arguments); };
  const P = SimpleSheet.prototype, oS = P.set; P.set = function () { if (blk()) return 0; return oS.apply(this, arguments); };
  const oE = P.edit; P.edit = function () { if (protOn()) { blk(); return; } return oE.apply(this, arguments); };
  for (const n of ['insertRow', 'deleteRows', 'insertDayCol', 'deleteDayCols', 'sumKmEdit', 'startEdit', 'moveRows', 'strikeRows', 'structEdit', 'pracaDayEdit', 'sumKmApply', 'sumKmClear']) {
    try { const o = eval(n); if (typeof o !== 'function') continue; eval(`${n} = function () { if (blk()) return; return o.apply(this, arguments); }`); } catch (e) { }
  }
})();

/* ---------- menu komórki (prawy przycisk) ---------- */
function xaMini() { // mini pasek formatowania nad menu (jak w Excelu)
  const B = (html, title, f) => h('button', { class: 'btn sm fb', title, html, onmousedown: e => e.preventDefault(), onclick: () => { closeContext(); f(); } });
  const pos = el => ({ getBoundingClientRect: () => el.getBoundingClientRect() });
  const bar = h('div', { class: 'ctxmini' },
    B('<b>B</b>', 'Pogrubienie', () => fmtToggle('b', 'pogrubienie')), B('<i>I</i>', 'Kursywa', () => fmtToggle('i', 'kursywa')), B('<u>U</u>', 'Podkreślenie', () => fmtToggle('u', 'podkreślenie')),
    B('A<sup>+</sup>', 'Zwiększ czcionkę', () => fmtSize(1)), B('A<sup>−</sup>', 'Zmniejsz czcionkę', () => fmtSize(-1)),
    B('<span class="al al-c"></span>', 'Wyśrodkuj', () => fmtAlign('center', 'środek')));
  const fc = h('button', { class: 'btn sm fb', title: 'Kolor czcionki', html: '<b style="border-bottom:3px solid ' + FMT.lastFc + '">A</b>', onmousedown: e => e.preventDefault(), onclick: () => { const q = fc.getBoundingClientRect(); closeContext(); fmtPalette({ getBoundingClientRect: () => q }, 'fc'); } });
  const bg = h('button', { class: 'btn sm fb', title: 'Kolor wypełnienia', html: '🪣<small> Tło</small>', onmousedown: e => e.preventDefault(), onclick: () => { const q = bg.getBoundingClientRect(); closeContext(); fmtPalette({ getBoundingClientRect: () => q }, 'bg'); } });
  const bd = h('button', { class: 'btn sm fb', title: 'Obramowanie – wszystkie krawędzie', html: '▦<small> Ramka</small>', onmousedown: e => e.preventDefault(), onclick: () => { closeContext(); fmtBorder('all'); } });
  const pt = h('button', { class: 'btn sm fb', title: 'Malarz formatów', html: '🖌<small> Malarz</small>', onmousedown: e => e.preventDefault(), onclick: () => { closeContext(); fmtPainter(false); } });
  bar.append(fc, bg, bd, pt); return bar;
}
function xaCellItems(x, y) {
  const sub = f => () => setTimeout(() => f(x, y), 0);
  const cnt = (() => { const { r0, r1, c0, c1 } = XA.rect(); let n = 0; for (let r = r0; r <= r1; r++) for (let c = c0; c <= c1; c++) if (XA.fmt(r, c).nt) n++; return n; })();
  return [
    { t: '✂ Wytnij', k: 'Ctrl+X', f: () => xaCopy(true) },
    { t: '⧉ Kopiuj', k: 'Ctrl+C', f: () => xaCopy(false) },
    { hd: 'Opcje wklejania:' },
    { t: '📋 Wklej', k: 'Ctrl+V', f: () => xaPaste() },
    { t: '📋 Wklej wartości', k: 'Ctrl+Shift+V', f: () => xaPaste('values') },
    { t: '📋 Wklej z transpozycją', k: '', f: () => xaPaste('transpose') },
    { t: 'Wklej specjalnie…', k: 'Ctrl+Alt+V', f: xaPasteSpecial },
    { sep: 1 },
    { t: 'Wstaw…', k: 'Ctrl+Shift++', f: xaInsertDlg },
    { t: 'Usuń…', k: 'Ctrl+-', f: xaDeleteDlg },
    { t: 'Wyczyść zawartość', k: 'Del', f: xaClear },
    { sep: 1 },
    { t: 'Filtruj  ▸', k: '', f: sub(xaFilterMenu) },
    { t: 'Sortuj  ▸', k: '', f: sub(xaSortMenu) },
    { sep: 1 },
    { t: cnt ? '📝 Edytuj komentarz' : '📝 Wstaw komentarz', k: 'Shift+F2', f: () => fmtNote() },
    ...(cnt ? [{ t: 'Usuń komentarz', k: '', f: () => fmtNote(true) }] : []),
    { t: 'Formatuj komórki…', k: 'Ctrl+1', f: () => fmtDialog() },
    { t: 'Wybierz z listy rozwijanej…', k: 'Alt+↓', f: sub(xaPickList) },
    { t: 'Definiuj nazwę…', k: '', f: xaDefineName },
    { t: '🔗 Hiperłącze…', k: '', f: () => xaLink() },
    ...(XA.fmt(XA.cur().r, XA.cur().c).ln ? [{ t: 'Otwórz hiperłącze', k: 'Ctrl+klik', f: () => { const u = XA.fmt(XA.cur().r, XA.cur().c).ln; if (/^https?:\/\//i.test(u)) window.open(u, '_blank', 'noopener'); } } /* 10.86 E114 jak Excel. Nie usuwać. */, { t: 'Usuń hiperłącze', k: '', f: () => xaLink(true) }] : []),
  ];
}
(function () { // doklejamy blok Excela na początek menu komórki (Praca i wszystkie arkusze)
  const XLDUP = /^(Kopiuj|Wklej|Wyczyść zawartość|Wyczyść|Edytuj)$/;
  const orig = showContext;
  showContext = function (x, y, items) {
    if (XA._cell) { XA._cell = false;
      const rest = (items || []).filter(it => !(it.t && XLDUP.test(it.t)));
      const hd = rest[0] && rest[0].hd ? [rest.shift()] : [];
      let L = [...hd, ...xaCellItems(x, y), { sep: 1 }, ...rest];
      { const seen = new Set(); L = L.slice().reverse().map(it => { if (!it || !it.k || it.dis) return it; if (seen.has(it.k)) return Object.assign({}, it, { k: '' }); seen.add(it.k); return it; }).reverse(); } /* ten sam skrót tylko raz – przy poleceniu, które go naprawdę wykonuje (to niżej, właściwe dla zakładki) */
      if (!XA.sh() && typeof simpleOn === 'function' && simpleOn()) { /* tryb prosty: w Pracy najczęstsze polecenia, reszta pod „⋯ Więcej poleceń” */
        const RARE = /^(🪣 Kolor wypełnienia|A  Kolor czcionki|Bez wypełnienia|Wyczyść formatowanie|Definiuj nazwę|🔗 Hiperłącze|Usuń hiperłącze|📋 Wklej z transpozycją|Pokaż dzień na wykresie|Karta służby|Zatwierdź propozycje|Zaznacz cały obieg|Wypełnij w prawo)/;
        const full = L, core = [], more = []; let adn = false;
        for (const it of L) { if (!it) continue; if (it.hd === 'Adnotacje') { adn = true; more.push(it); continue; } if (it.sep) { adn = false; core.push(it); continue; } if (adn || (it.t && RARE.test(it.t))) more.push(it); else core.push(it); }
        if (more.filter(x => x.t).length > 3) { const c2 = core.filter((it, k) => !(it.sep && (k === 0 || core[k - 1].sep || k === core.length - 1))); /* bez podwójnych kresek */
          L = [...c2, { sep: 1 }, { t: '⋯ Więcej poleceń (' + more.filter(x => x.t).length + ')', k: '', f: () => setTimeout(() => { orig(x, y, full); if (ctxEl) { ctxEl.prepend(xaMini()); const r = ctxEl.getBoundingClientRect(); if (r.bottom > innerHeight - 4) ctxEl.style.top = Math.max(4, innerHeight - r.height - 4) + 'px'; } }, 0) }]; }
      }
      orig(x, y, L);
      if (ctxEl) { ctxEl.prepend(xaMini()); const r = ctxEl.getBoundingClientRect(); if (r.bottom > innerHeight - 4) ctxEl.style.top = Math.max(4, innerHeight - r.height - 4) + 'px'; }
      return;
    }
    return orig(x, y, items);
  };
  const og = gridContextMenu; gridContextMenu = function (x, y) { XA._cell = true; try { return og.apply(this, arguments); } finally { XA._cell = false; } };
  const P = SimpleSheet.prototype, oc = P.ctx; P.ctx = function (x, y) { XA._cell = true; try { return oc.apply(this, arguments); } finally { XA._cell = false; } };
})();
// skróty: Alt+↓ lista w Pracy, Ctrl+- / Ctrl+Shift++ w arkuszach z oknem Wstaw/Usuń
document.addEventListener('keydown', e => {
  if (S.view !== 'grid' || uiModalOpen() || !XA.ok()) return; const a = document.activeElement; if (a && /^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName)) return;
  if (!(a && a.closest && a.closest('#gridwrap, .gridwrap.ss')) && a !== document.body) return;
  const ctrl = e.ctrlKey || e.metaKey;
  /* Ctrl+K = zawsze „Szukaj poleceń” (jeden skrót – jedna funkcja); hiperłącze z menu prawego przycisku */
  if (e.altKey && !ctrl && e.key === 'ArrowDown' && XA.grid()) { e.preventDefault(); e.stopImmediatePropagation(); const td = document.querySelector('#gridwrap td.cur'); const b = td ? td.getBoundingClientRect() : { left: 300, bottom: 300 }; xaPickList(b.left, b.bottom); return; }
  if (e.altKey && !ctrl && e.key === 'ArrowDown' && XA.sh()) { const sh = XA.sh(), col = sh.cols[sh.sel.c]; if (col && col.list) return; e.preventDefault(); e.stopImmediatePropagation(); const td = sh.wrap.querySelector('td.cur, td.sel, td.act'); const b = td ? td.getBoundingClientRect() : sh.wrap.getBoundingClientRect(); xaPickList(b.left, td ? b.bottom : b.top + 60); } /* 10.32: Alt+↓ lista z kolumny w każdym arkuszu */
}, true);

/* ---------- menu zakładki (prawy przycisk na nazwie arkusza) ---------- */
const XA_TABCOL = ['#c00000', '#ff0000', '#ffc000', '#ffff00', '#92d050', '#00b050', '#00b0f0', '#0070c0', '#002060', '#7030a0', '#ffffff', '#000000'];
function tabNameOf(key) { if (key[0] === 'p') { const p = S.prace.find(x => x.id === key.slice(2)); return p ? p.name : key; } return tabTitle(key); }
function tabKinds(key) { return { p: 'Praca', f: 'PALIWO', k: 'PK+PH', y: 'Sytuacja', l: 'Liczniki', o: 'Oznaczenia' }[key[0]] || 'Arkusz'; }
async function tabRename(key) {
  if (S.prot && S.prot['*']) { toast('🔒 Skoroszyt chroniony – struktura zablokowana', 'warn'); return; }
  const cur = key[0] === 'p' ? tabNameOf(key) : key[0] === 'Y' ? ((S.settings.tabNm || {})[key] || 'SYTUACJA TABOROWA ' + monName(key.slice(2))) : ((S.settings.tabNm || {})[key] || tabTitle(key));
  const v = await uiPrompt('Zmień nazwę zakładki:', cur); if (v == null) return; const n = v.trim().slice(0, 60);
  tabUndoable('Zmiana nazwy zakładki', () => {
    if (key[0] === 'p') { const p = S.prace.find(x => x.id === key.slice(2)); if (p && n) p.name = n; }
    else { const T = S.settings.tabNm = { ...(S.settings.tabNm || {}) }; const def = key[0] === 'Y' ? 'SYTUACJA TABOROWA ' + monName(key.slice(2)) : tabTitle(key); if (n && n !== def) T[key] = n; else delete T[key]; }
  }, () => renderSheetTabs());
}
(function () { // nazwy, kolejność, kolory kart
  const oAll = sheetTabsAll;
  sheetTabsAll = function () {
    const tabs = oAll(); const T = S.settings.tabNm || {}; for (const t of tabs) if (T[t.key]) t.t = T[t.key];
    const O = S.settings.tabOrd || {}; if (!Object.keys(O).length) return tabs;
    const idx = new Map(tabs.map((t, i) => [t.key, i]));
    return tabs.slice().sort((a, b) => { const ma = monthOfKey(a.key), mb = monthOfKey(b.key); if (ma !== mb) return idx.get(a.key) - idx.get(b.key); const L = O[ma] || []; const ia = L.indexOf(a.key), ib = L.indexOf(b.key); return (ia < 0 ? 999 + idx.get(a.key) : ia) - (ib < 0 ? 999 + idx.get(b.key) : ib); });
  };
  const oT = tabTitle; tabTitle = function (key) { const T = S.settings.tabNm || {}; return T[key] || oT(key); };
  const oR = renderSheetTabs;
  renderSheetTabs = function () {
    const r = oR.apply(this, arguments);
    try { const C = S.settings.tabCol || {}, P = S.prot || {}; const tabs = sheetTabs().filter(t => t.kind !== 'sytu' && t.kind !== 'lk');
      const btns = [...document.querySelectorAll('#sheettabs .stab')].filter(b => !b.classList.contains('sytu') && !b.classList.contains('stdel'));
      btns.forEach((b, i) => { const t = tabs[i]; if (!t) return; b.dataset.key = t.key; if (C[t.key]) { b.style.boxShadow = `inset 0 -4px 0 ${C[t.key]}`; } if (P[t.key]) b.insertAdjacentHTML('beforeend', ' 🔒'); if (XA.allTabs) b.classList.add('on'); });
      const sy = document.querySelector('#sheettabs .stab.sytu'); if (sy) { const s0 = sheetTabs().find(t => t.kind === 'sytu' || t.kind === 'lk'); if (s0) sy.dataset.key = s0.key; const k = curTabKey(); if (C[k]) sy.style.boxShadow = `inset 0 -4px 0 ${C[k]}`; if (P[k]) sy.insertAdjacentHTML('beforeend', ' 🔒'); if (XA.allTabs) sy.classList.add('on'); }
    } catch (e) { }
    try { tabDragInit(); } catch (e) { }
    return r;
  };
})();
/* przeciąganie zakładek myszką (jak w Excelu): chwyć zakładkę, przesuń, puść – kolejność zapamiętana, Ctrl+Z cofa */
function tabDragInit() {
  const bar = document.getElementById('sheettabs'); if (!bar || bar._tdrag) return; bar._tdrag = true;
  let D = null; const clr = () => bar.querySelectorAll('.tdrop,.tdropR,.tdrag').forEach(b => b.classList.remove('tdrop', 'tdropR', 'tdrag'));
  const btns = () => [...bar.querySelectorAll('.stab[data-key]')].filter(b => !b.classList.contains('stdel'));
  const target = x => { const L = btns(); for (const b of L) { const r = b.getBoundingClientRect(); if (x < r.left + r.width / 2) return { b, end: false }; } return { b: L[L.length - 1], end: true }; };
  bar.addEventListener('pointerdown', e => { if (e.button !== 0) return; const b = e.target.closest('.stab[data-key]'); if (!b || b.classList.contains('stdel')) return; D = { b, key: b.dataset.key, x: e.clientX, on: false }; });
  addEventListener('pointermove', e => { if (!D) return; if (!D.on) { if (Math.abs(e.clientX - D.x) < 8) return; D.on = true; D.b.classList.add('tdrag'); document.body.style.cursor = 'grabbing'; }
    bar.querySelectorAll('.tdrop,.tdropR').forEach(b => b.classList.remove('tdrop', 'tdropR')); const t = target(e.clientX); if (t.b && t.b !== D.b) t.b.classList.add(t.end ? 'tdropR' : 'tdrop'); });
  addEventListener('pointerup', e => { if (!D) return; const d = D; D = null; document.body.style.cursor = ''; if (!d.on) { clr(); return; }
    const t = target(e.clientX); clr(); const sup = ev => { ev.stopPropagation(); ev.preventDefault(); }; bar.addEventListener('click', sup, { capture: true, once: true }); setTimeout(() => bar.removeEventListener('click', sup, true), 300);
    if (!t.b || t.b === d.b) return; tabDragMove(d.key, t.end ? null : t.b.dataset.key); });
  addEventListener('keydown', e => { if (e.key === 'Escape' && D) { D = null; clr(); document.body.style.cursor = ''; } });
}
function tabDragMove(key, beforeKey) {
  if (S.prot && S.prot['*']) { toast('🔒 Skoroszyt chroniony – struktura zablokowana', 'warn'); return; }
  const m = monthOfKey(key); const all = sheetTabsAll().filter(t => monthOfKey(t.key) === m); const L = all.map(t => t.key);
  const isSy = k => { const t = all.find(x => x.key === k); return t && (t.kind === 'sytu' || t.kind === 'lk'); };
  const mv = isSy(key) ? L.filter(isSy) : [key]; if (!L.includes(key)) return;
  let rest = L.filter(k => !mv.includes(k)); let i = beforeKey ? rest.indexOf(isSy(beforeKey) && !isSy(key) ? L.filter(isSy)[0] : beforeKey) : rest.length; if (i < 0) i = rest.length;
  rest.splice(i, 0, ...mv); if (rest.join('|') === L.join('|')) return;
  if (tabUndoable('Przeniesienie zakładki', () => { S.settings.tabOrd = { ...(S.settings.tabOrd || {}), [m]: rest }; }, () => renderSheetTabs())) toast(`Przeniesiono zakładkę „${tabTitle(key)}” (Ctrl+Z cofa)`, 'ok');
}
function tabSetColor(key, col) { tabUndoable('Kolor karty', () => { const C = S.settings.tabCol = { ...(S.settings.tabCol || {}) }; if (col) C[key] = col; else delete C[key]; }, () => renderSheetTabs()); }
function tabColorMenu(key, x, y) {
  showContext(x, y, [{ hd: 'Kolor karty' }, ...XA_TABCOL.map(c => ({ t: `■ ${c}`, f: () => tabSetColor(key, c) })), { sep: 1 }, { t: 'Brak koloru', f: () => tabSetColor(key, null) }, { t: 'Więcej kolorów…', f: () => fmtColorDlg((S.settings.tabCol || {})[key] || '#ff0000', c => { fmtRecentAdd(c); tabSetColor(key, c); }) } /* 10.74: okno „Kolory” jak w Excelu */]);
  if (ctxEl) [...ctxEl.querySelectorAll('.it span:first-child')].forEach(s => { const m = /^■ (#[0-9a-f]{6})$/i.exec(s.textContent); if (m) s.innerHTML = `<b style="display:inline-block;width:14px;height:14px;background:${m[1]};border:1px solid #888;vertical-align:-2px;margin-right:6px"></b>${m[1]}`; });
}
function tabMove(key, d) {
  if (S.prot && S.prot['*']) { toast('🔒 Skoroszyt chroniony – struktura zablokowana', 'warn'); return; }
  const m = monthOfKey(key); const L = sheetTabsAll().filter(t => monthOfKey(t.key) === m).map(t => t.key); const i = L.indexOf(key), j = i + d; if (i < 0 || j < 0 || j >= L.length) { toast('Zakładka jest już na skraju', 'warn'); return; }
  [L[i], L[j]] = [L[j], L[i]]; tabUndoable('Przeniesienie zakładki', () => { S.settings.tabOrd = { ...(S.settings.tabOrd || {}), [m]: L }; }, () => renderSheetTabs());
}
function tabCopy(key) {
  if (key[0] !== 'p') { toast('Kopię tworzy się dla zakładki Pracy (D/C). Sytuację: ＋ Nowy dzień (kopiuje poprzedni)', 'warn'); return; }
  const p = S.prace.find(x => x.id === key.slice(2)); if (!p) return; const cp = JSON.parse(JSON.stringify(p)); cp.id = uid(); cp.name = p.name + ' (2)'; delete cp.auto;
  // nowe identyfikatory kursów (komórki i formaty przenosimy)
  const map = {}; for (const ob of cp.obiegi) for (const r of ob.rows) { const n = uid(); map[r.uid] = n; r.uid = n; }
  const cells = {}; for (const [u, v] of Object.entries(cp.cells || {})) if (map[u]) cells[map[u]] = v; cp.cells = cells;
  for (const ob of cp.obiegi) if (ob.prop && ob.prop.off) { const o2 = {}; for (const u of Object.keys(ob.prop.off)) if (map[u]) o2[map[u]] = ob.prop.off[u]; ob.prop.off = o2; }
  tabUndoable('Kopia zakładki ' + p.name, () => { S.prace.push(cp); const st = S.fmt || {}; for (const k of Object.keys(st)) { const m = /^g\|([^|]+)\|([^|]+)\|(.+)$/.exec(k); if (m && m[1] === p.id && map[m[2]]) st[`g|${cp.id}|${map[m[2]]}|${m[3]}`] = { ...st[k] }; } S.cur = cp.id; S.tab = 'p:' + cp.id; }, () => { renderAll(); openTab('p:' + cp.id); }) !== false && toast(`Utworzono kopię „${cp.name}” (Ctrl+Z cofa)`, 'ok');
}
async function tabMoveCopyDlg(key) {
  const v = await uiChoice(`Przenieś lub kopiuj – „${tabNameOf(key)}”`, [{ t: 'Anuluj', v: null }, { t: '◀ Przesuń w lewo', v: 'l' }, { t: 'Przesuń w prawo ▶', v: 'r' }, { t: '⧉ Utwórz kopię', v: 'c', pri: key[0] === 'p' }]);
  if (v === 'l') tabMove(key, -1); else if (v === 'r') tabMove(key, 1); else if (v === 'c') tabCopy(key);
}
function tabCode(key) { // „Wyświetl kod” – dane zakładki (tylko podgląd, do skopiowania)
  const k0 = key[0], id = key.slice(2); let d;
  if (k0 === 'p') d = S.prace.find(x => x.id === id); else if (k0 === 'f') d = (S.fuel || []).filter(f => String(f.date).startsWith(id)); else if (k0 === 'k') d = (S.pkph || {})[id]; else if (k0 === 'y') d = (S.sytu || {})[id]; else if (k0 === 'l') d = (S.lk || {})[id]; else if (k0 === 'o') d = S.ozn; else if (k0 === 'q') d = S.par;
  const txt = JSON.stringify(d == null ? {} : d, null, 1);
  const ta = h('textarea', { class: 'inp', spellcheck: 'false', style: 'width:min(860px,90vw);height:60vh;font:12px Consolas,monospace;white-space:pre' }); ta.value = txt; if (protOn(key) || (typeof LIVE !== 'undefined' && LIVE.mode === 'view')) ta.readOnly = true;
  const close = () => ov.remove();
  const box = h('div', { class: 'uidlg', style: 'max-width:none' }, h('div', { class: 'uimsg' }, `Kod (dane) zakładki „${tabTitle(key)}”. Możesz poprawić i kliknąć „Zastosuj” (Ctrl+Z cofa).`), ta,
    h('div', { class: 'uibtn' }, h('button', { class: 'btn', onclick: () => { navigator.clipboard && navigator.clipboard.writeText(txt).then(() => toast('Skopiowano', 'ok')).catch(() => { }); } }, '⧉ Kopiuj'), h('button', { class: 'btn', onclick: close }, 'Zamknij'), h('button', { class: 'btn pri', onclick: () => { if (tabCodeApply(key, ta.value, txt)) close(); } }, '✔ Zastosuj')));
  const ov = h('div', { class: 'uiov' }, box); ov.addEventListener('keydown', e => { e.stopPropagation(); if (e.key === 'Escape') close(); }); ov.addEventListener('mousedown', e => { if (e.target === ov) close(); }); document.body.append(ov); ta.focus();
}
function tabHide(key) {
  if (typeof LIVE !== 'undefined' && LIVE.mode === 'view') return;
  if (key[0] === 'y' || key[0] === 'l') { toast('Dzień sytuacji / liczników można usunąć (Ctrl+Z przywraca) – ukrywa się całe miesiące zakładek innych rodzajów', 'warn'); return; }
  const vis = sheetTabs(); if (vis.length <= 1) { toast('Nie można ukryć jedynej widocznej zakładki', 'warn'); return; }
  const all = vis; const i = all.findIndex(x => x.key === key); const nx = all[i - 1] || all[i + 1];
  tabUndoable('Ukrycie zakładki ' + tabTitle(key), () => { S.hidTabs = [...new Set([...(S.hidTabs || []), key])]; if (curTabKey() === key && nx) { S.tab = nx.key; if (nx.key.startsWith('p:')) S.cur = nx.key.slice(2); } }, () => { renderAll(); if (S.view === 'grid') openTab(S.tab); });
  toast(`Ukryto „${tabTitle(key)}” – prawy przycisk na zakładce → Odkryj… (Ctrl+Z cofa)`, 'ok');
}
function tabHiddenList(m) { return (S.hidTabs || []).filter(k => monthOfKey(k) === m); }
function tabHidName(k) { if (k[0] === 'p') { const p = S.prace.find(x => x.id === k.slice(2)); return p ? p.name : 'Praca'; } return ({ f: 'PALIWO ', o: 'OZNACZENIA SA ', q: 'PARAMETRY TABORU ', k: 'PK+PH ' }[k[0]] || '') + monName(k.slice(2, 9)); }
function tabUnhideMenu(key, x, y) { const L = tabHiddenList(monthOfKey(key)); if (!L.length) { toast('W tym miesiącu nie ma ukrytych zakładek', 'ok'); return; } showContext(x, y, [{ hd: 'Odkryj zakładkę' }, ...L.map(k => ({ t: '↺ ' + tabHidName(k), f: () => tabRestore(k) }))]); }
async function tabInsertDlg(key) {
  const m = monthOfKey(key);
  const v = await uiChoice('Wstaw zakładkę', [{ t: 'Anuluj', v: null }, { t: 'Praca na następny miesiąc', v: 'mon' }, { t: 'Kopia tej Pracy', v: 'cp' }, { t: 'Sytuacja – nowy dzień', v: 'sy' }, { t: 'Liczniki – nowe', v: 'lk' }, ...(tabHiddenList(m).length ? [{ t: 'Przywróć ukrytą…', v: 'un' }] : [])]);
  if (v === 'mon') monthNow(); else if (v === 'cp') tabCopy(key[0] === 'p' ? key : 'p:' + S.cur); else if (v === 'sy') sytuNew(); else if (v === 'lk') lkNew(); else if (v === 'un') tabUnhideMenu(key, innerWidth / 2 - 100, innerHeight / 2 - 100);
}
function tabSelectAll() {
  XA.allTabs = !XA.allTabs; renderSheetTabs();
  if (!XA.allTabs) toast('Rozgrupowano arkusze – zaznaczony tylko bieżący', 'ok');
  if (XA.allTabs) { toast('Zaznaczono wszystkie arkusze miesiąca – 💾 Zapisz do Excela zapisze też sytuację taborową całego miesiąca. Kliknij dowolną zakładkę, aby odznaczyć.', 'ok'); }
}
document.addEventListener('click', e => { if (XA.allTabs && e.target.closest && e.target.closest('#sheettabs .stab')) { XA.allTabs = false; setTimeout(renderSheetTabs, 0); } }, true);
(function () {
  const orig = tabMenu;
  tabMenu = function (e, key) {
    e.preventDefault(); e.stopPropagation(); const x = e.clientX, y = e.clientY; const m = monthOfKey(key); const prot = protOn(key);
    const items = [{ hd: tabTitle(key) },
      { t: 'Wstaw…', f: () => tabInsertDlg(key) },
      { t: '🗑 Usuń', f: () => tabDelete(key) },
      { t: 'Zmień nazwę', f: () => tabRename(key) },
      { t: 'Przenieś lub kopiuj…', f: () => tabMoveCopyDlg(key) },
      ...(simpleOn() ? [] : [{ t: 'Wyświetl kod', f: () => tabCode(key) }]), // tryb prosty – bez surowego kodu zakładki
      { t: prot ? '🔓 Nie chroń arkusza…' : '🔒 Chroń arkusz…', f: () => protDlg(key) },
      { t: 'Kolor karty  ▸', f: () => setTimeout(() => tabColorMenu(key, x, y), 0) },
      { sep: 1 },
      { t: 'Ukryj', f: () => tabHide(key) },
      { t: `Odkryj…${tabHiddenList(m).length ? ' (' + tabHiddenList(m).length + ')' : ''}`, f: () => setTimeout(() => tabUnhideMenu(key, x, y), 0), dis: !tabHiddenList(m).length },
      { sep: 1 },
      { t: XA.allTabs ? 'Rozgrupuj arkusze' : 'Zaznacz wszystkie arkusze', f: tabSelectAll },
      { sep: 1 }, { t: 'Otwórz', f: () => openTab(key) }];
    if (key[0] === 'y' || key[0] === 'l') items.push({ t: '＋ Nowy dzień sytuacji', f: () => sytuNew() }, { t: '＋ Nowe liczniki', f: () => lkNew() });
    items.push({ t: '＋ Utwórz Pracę (D/C) na następny miesiąc', f: () => monthNow() });
    showContext(x, y, items); void orig;
  };
})();
// Zaznaczone wszystkie arkusze: Ctrl+S / 💾 – eksport całego miesiąca (Sytuacja – cały miesiąc)
(function () { if (typeof exportExcel !== 'function') return; const o = exportExcel; exportExcel = async function () { if (XA.allTabs && typeof sytuExport === 'function') { XA.allTabs = false; renderSheetTabs(); await o.apply(this, arguments); try { await sytuExport(curMonth()); } catch (e) { } return; } return o.apply(this, arguments); }; })();

/* =====================================================================
   WSTĄŻKA – karty jak w Excelu (w pasku „Aa Formatowanie”): Narzędzia główne, Wstawianie, Układ strony,
   Formuły, Dane, Recenzja, Widok. Każdy przycisk działa na otwartej zakładce.
   ===================================================================== */
const XR = { tab: 'home' };
const xrNums = () => XA.matrix().flat().map(v => String(v).replace(/\s|km/gi, '').replace(',', '.')).filter(v => v !== '' && !isNaN(+v)).map(Number);
function xrStats() { const n = xrNums(), all = XA.matrix().flat().filter(v => String(v).trim() !== ''); const s = n.reduce((a, b) => a + b, 0);
  return { SUMA: s, 'ŚREDNIA': n.length ? s / n.length : 0, 'ILE.LICZB': n.length, 'ILE.NIEPUSTYCH': all.length, MIN: n.length ? Math.min(...n) : 0, MAX: n.length ? Math.max(...n) : 0 }; }
const xrFmt = v => (Math.round(v * 100) / 100).toLocaleString('pl-PL');
async function xrFunc(name) {
  if (!XA.ok()) { toast('Otwórz zakładkę z tabelą (Praca, Sytuacja, Liczniki…)', 'warn'); return; }
  S.settings.fxRecent = [name, ...(S.settings.fxRecent || []).filter(x => x !== name)].slice(0, 8); try { save(); } catch (e) { } // ostatnio używane funkcje (jak w Excelu)
  const R = XA.rect(); const adr = `${xaAddr(R.r0, R.c0)}:${xaAddr(R.r1, R.c1)}`;
  const TXT = { 'LITERY.WIELKIE': s => s.toUpperCase(), 'LITERY.MAŁE': s => s.toLowerCase(), 'Z.WIELKIEJ.LITERY': s => s.toLowerCase().replace(/(^|[\s\-\/])(\p{L})/gu, (m, a, b) => a + b.toUpperCase()), 'USUŃ.ZBĘDNE.ODSTĘPY': s => s.replace(/\s+/g, ' ').trim() };
  if (TXT[name]) { if (xaRo()) return; const M = XA.matrix().map(a => a.map(v => TXT[name](String(v)))); XA.write(M); toast(`${name}(${adr}) – zmieniono tekst w zaznaczeniu (Ctrl+Z cofa)`, 'ok'); return; }
  if (name === 'DZIŚ' || name === 'TERAZ') { if (xaRo()) return; XA.write([[name === 'DZIŚ' ? plDate(todayIso()) : plDate(todayIso()) + ' ' + plHM()]]); return; }
  if (name === 'LICZ.JEŻELI') { const q = await uiPrompt(`LICZ.JEŻELI(${adr}; „tekst”) – ile komórek zawiera:`, XA.txt(XA.cur().r, XA.cur().c)); if (q == null) return; const n = XA.matrix().flat().filter(v => String(v).toUpperCase().includes(q.trim().toUpperCase())).length; return xrResult(`LICZ.JEŻELI(${adr}; "${q}")`, n); }
  const st = xrStats(); return xrResult(`${name}(${adr})`, st[name]);
}
async function xrResult(label, v) {
  const t = typeof v === 'number' ? xrFmt(v) : String(v);
  const a = await uiChoice(`${label} = ${t}`, [{ t: 'Zamknij', v: null }, { t: '⧉ Kopiuj wynik', v: 'c' }, { t: 'Wpisz do komórki poniżej', v: 'w', pri: true }]);
  if (a === 'c') { try { await navigator.clipboard.writeText(t); toast('Skopiowano', 'ok'); } catch (e) { } }
  if (a === 'w') { if (xaRo()) return; const R = XA.rect(); if (R.r1 + 1 >= XA.nR()) { toast('Brak wiersza poniżej', 'warn'); return; } XA.select(R.r1 + 1, R.c0); XA.write([[t]]); }
}
async function xrFxDialog() {
  const F = ['SUMA', 'ŚREDNIA', 'ILE.LICZB', 'ILE.NIEPUSTYCH', 'MIN', 'MAX', 'LICZ.JEŻELI', 'LITERY.WIELKIE', 'LITERY.MAŁE', 'Z.WIELKIEJ.LITERY', 'USUŃ.ZBĘDNE.ODSTĘPY', 'DZIŚ', 'TERAZ'];
  const rec = (S.settings.fxRecent || []).filter(f => F.includes(f));
  const v = await uiChoice('Wstaw funkcję – działa na zaznaczonych komórkach' + (rec.length ? ' (★ = ostatnio używane)' : ''), [{ t: 'Anuluj', v: null }, ...rec.map(f => ({ t: '★ ' + f, v: f })), ...F.filter(f => !rec.includes(f)).map(f => ({ t: f, v: f }))]); if (v) xrFunc(v);
}
function xrAutoSum() { if (!XA.ok()) return; const s = xrStats(); uiChoice(`Zaznaczenie: SUMA ${xrFmt(s.SUMA)} · ŚREDNIA ${xrFmt(s['ŚREDNIA'])} · ILE.LICZB ${s['ILE.LICZB']} · ILE.NIEPUSTYCH ${s['ILE.NIEPUSTYCH']} · MIN ${xrFmt(s.MIN)} · MAX ${xrFmt(s.MAX)}`, [{ t: 'Zamknij', v: null, pri: true }]).then(() => { }); }
/* tabela przestawna / konsoliduj / suma częściowa – zliczenie wartości w zaznaczeniu (np. ile razy pojazd 1450) */
function xrPivot() {
  if (!XA.ok()) return; let M = XA.matrix(); if (M.length === 1 && M[0].length === 1) { const c = XA.cur().c; M = []; for (let r = 0; r < XA.nR(); r++) M.push([XA.txt(r, c)]); }
  const cnt = new Map(); for (const v of M.flat()) { const t = String(v).trim(); if (!t) continue; for (const p of t.split(/\s*\+\s*/)) if (p) cnt.set(p, (cnt.get(p) || 0) + 1); }
  const L = [...cnt].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], 'pl', { numeric: true }));
  const tsv = 'Wartość\tIle\n' + L.map(([k, n]) => `${k}\t${n}`).join('\n');
  const close = () => ov.remove();
  const tb = h('table', { class: 'grid', style: 'border-collapse:collapse;min-width:260px' }, h('tr', {}, h('th', {}, 'Wartość'), h('th', {}, 'Ile')), ...L.slice(0, 500).map(([k, n]) => h('tr', {}, h('td', { style: 'padding:2px 10px' }, k), h('td', { style: 'padding:2px 10px;text-align:right' }, String(n)))));
  const box = h('div', { class: 'uidlg' }, h('div', { class: 'uimsg' }, `Tabela przestawna – ${L.length} różnych wartości (pojazdy z „1450+1250” liczone osobno)`), h('div', { style: 'max-height:55vh;overflow:auto' }, tb),
    h('div', { class: 'uibtn' }, h('button', { class: 'btn', onclick: () => { navigator.clipboard && navigator.clipboard.writeText(tsv).then(() => toast('Skopiowano – wklej do Excela', 'ok')).catch(() => { }); } }, '⧉ Kopiuj tabelę'), h('button', { class: 'btn', onclick: () => xrChart('col', L) }, '📊 Wykres'), h('button', { class: 'btn pri', onclick: close }, 'Zamknij')));
  const ov = h('div', { class: 'uiov' }, box); ov.addEventListener('keydown', e => { e.stopPropagation(); if (e.key === 'Escape') close(); }); ov.addEventListener('mousedown', e => { if (e.target === ov) close(); }); document.body.append(ov);
}
/* suma częściowa jak w Excelu: grupuj wg pierwszej zaznaczonej kolumny, sumuj liczby z ostatniej (np. obieg → KM); działa w każdej zakładce (XA) */
function xrSubtotal() {
  if (!XA.ok()) return; const R0 = XA.rect(), sh0 = XA.sh(); const sumRow = r => { if (sh0) { const x = sh0.rows[r]; return !x || x._new || x._sum || x.lbl; } const g = G.rows[r]; return !g || !g.r || g.sum || g.r.sum; }; // wiersze podsumowań / nagłówki grup nie liczą się drugi raz
  const M = XA.matrix().filter((a, i) => !sumRow(R0.r0 + i)); if (!M.length || !M[0] || M[0].length < 2) { toast('Suma częściowa: zaznacz co najmniej 2 kolumny – pierwsza = grupa (np. Obieg), ostatnia = liczby (np. KM)', 'warn'); return; }
  const num = v => { const t = String(v ?? '').replace(/\s|km/gi, '').replace(',', '.'); return t !== '' && !isNaN(+t) ? +t : null; };
  const GR = new Map(); let last = ''; for (const a of M) { let g = String(a[0] ?? '').trim(); if (!g) g = last; else last = g; if (!g) continue; const n = num(a[a.length - 1]); const o = GR.get(g) || { s: 0, n: 0 }; if (n != null) { o.s += n; o.n++; } GR.set(g, o); }
  const L = [...GR].filter(([, o]) => o.n); if (!L.length) { toast('W ostatniej zaznaczonej kolumnie nie ma liczb', 'warn'); return; }
  const tot = L.reduce((a, [, o]) => a + o.s, 0), f = x => xrFmt(Math.round(x * 100) / 100);
  const tsv = 'Grupa\tSuma\tIle\n' + L.map(([k, o]) => `${k}\t${f(o.s)}\t${o.n}`).join('\n') + `\nSUMA KOŃCOWA\t${f(tot)}\t${L.reduce((a, [, o]) => a + o.n, 0)}`;
  const close = () => ov.remove(); const td = (t, r) => h('td', { style: 'padding:2px 10px' + (r ? ';text-align:right' : '') }, t);
  const tb = h('table', { class: 'grid', style: 'border-collapse:collapse;min-width:300px' }, h('tr', {}, h('th', {}, 'Grupa'), h('th', {}, 'Suma'), h('th', {}, 'Ile')), ...L.slice(0, 1000).map(([k, o]) => h('tr', {}, td(k), td(f(o.s), 1), td(String(o.n), 1))), h('tr', { style: 'font-weight:700' }, td('SUMA KOŃCOWA'), td(f(tot), 1), td(String(L.reduce((a, [, o]) => a + o.n, 0)), 1)));
  const box = h('div', { class: 'uidlg' }, h('div', { class: 'uimsg' }, `Suma częściowa – ${L.length} grup (przy każdej zmianie w pierwszej kolumnie, suma liczb z ostatniej)`), h('div', { style: 'max-height:55vh;overflow:auto' }, tb),
    h('div', { class: 'uibtn' }, h('button', { class: 'btn', onclick: () => { navigator.clipboard && navigator.clipboard.writeText(tsv).then(() => toast('Skopiowano – wklej do Excela', 'ok')).catch(() => { }); } }, '⧉ Kopiuj tabelę'), h('button', { class: 'btn', onclick: () => xrChart('col', L.map(([k, o]) => [k, o.s])) }, '📊 Wykres'), h('button', { class: 'btn pri', onclick: close }, 'Zamknij')));
  const ov = h('div', { class: 'uiov' }, box); ov.addEventListener('keydown', e => { e.stopPropagation(); if (e.key === 'Escape') close(); }); ov.addEventListener('mousedown', e => { if (e.target === ov) close(); }); document.body.append(ov);
}
/* wspólne: zaznaczenie bez wierszy podsumowań (każda zakładka) + liczby jak w Excelu */
const xrNum = v => { const t = String(v ?? '').replace(/\s|km/gi, '').replace(',', '.'); return t !== '' && !isNaN(+t) ? +t : null; };
function xrSelRows() { const R0 = XA.rect(), sh0 = XA.sh(); const sumRow = r => { if (sh0) { const x = sh0.rows[r]; return !x || x._new || x._sum || x.lbl; } const g = G.rows[r]; return !g || !g.r || g.sum || g.r.sum; };
  const heads = []; for (let c = R0.c0; c <= R0.c1; c++) { const col = XA.col ? XA.col(c) : null; heads.push(String((col && (col.t || col.label || col.k)) || xaAddr(0, c).replace(/\d+$/, ''))); }
  return { M: XA.matrix().filter((a, i) => !sumRow(R0.r0 + i)), heads, adr: `${xaAddr(R0.r0, R0.c0)}:${xaAddr(R0.r1, R0.c1)}` }; }
function xrAgg(fn, L) { if (fn === 'ILE') return L.cnt; if (!L.n) return ''; if (fn === 'SUMA') return L.s; if (fn === 'ŚREDNIA') return L.s / L.n; if (fn === 'MIN') return L.min; if (fn === 'MAX') return L.max; return ''; }
function xrTableDlg(title, head, rows, chart) {
  const f = v => typeof v === 'number' ? xrFmt(Math.round(v * 100) / 100) : String(v ?? '');
  const tsv = head.join('\t') + '\n' + rows.map(r => r.map(f).join('\t')).join('\n'); const close = () => ov.remove();
  const tb = h('table', { class: 'grid', style: 'border-collapse:collapse;min-width:320px' }, h('tr', {}, ...head.map(t => h('th', {}, t))), ...rows.slice(0, 1500).map((r, i) => h('tr', i === rows.length - 1 && /^SUMA KOŃCOWA/.test(r[0]) ? { style: 'font-weight:700' } : {}, ...r.map((v, j) => h('td', { style: 'padding:2px 10px' + (j ? ';text-align:right' : '') }, f(v))))));
  const box = h('div', { class: 'uidlg' }, h('div', { class: 'uimsg' }, title), h('div', { style: 'max-height:55vh;overflow:auto' }, tb),
    h('div', { class: 'uibtn' }, h('button', { class: 'btn', onclick: () => { navigator.clipboard && navigator.clipboard.writeText(tsv).then(() => toast('Skopiowano – wklej do Excela', 'ok')).catch(() => { }); } }, '⧉ Kopiuj tabelę'), chart ? h('button', { class: 'btn', onclick: () => xrChart('col', chart) }, '📊 Wykres') : '', h('button', { class: 'btn pri', onclick: close }, 'Zamknij')));
  const ov = h('div', { class: 'uiov' }, box); ov.addEventListener('keydown', e => { e.stopPropagation(); if (e.key === 'Escape') close(); }); ov.addEventListener('mousedown', e => { if (e.target === ov) close(); }); document.body.append(ov); return ov;
}
/* tabela przestawna – pełna wersja: Wiersze = kolumna, Wartości = kolumna, funkcja SUMA / ILE / ŚREDNIA / MIN / MAX */
async function xrPivotFull() {
  if (!XA.ok()) return; const { M, heads, adr } = xrSelRows(); if (!M.length) { toast('W zaznaczeniu nie ma danych (tylko puste lub podsumowania)', 'warn'); return; }
  if (heads.length < 2) return xrPivot();
  const opt = (L, sel) => L.map((t, i) => `<option value="${i}"${i === sel ? ' selected' : ''}>${esc(t)}</option>`).join('');
  const sr = h('select', { class: 'inp', html: opt(heads, 0) }), sv = h('select', { class: 'inp', html: opt(heads, heads.length - 1) }), sf = h('select', { class: 'inp', html: ['SUMA', 'ILE', 'ŚREDNIA', 'MIN', 'MAX'].map(x => `<option>${x}</option>`).join('') }), sp = h('input', { type: 'checkbox', checked: true });
  const go = () => { const ri = +sr.value, vi = +sv.value, fn = sf.value; const GR = new Map(); let last = '';
    for (const a of M) { let g = String(a[ri] ?? '').trim(); if (!g && ri === 0) g = last; else if (g) last = g; if (!g) continue; const keys = sp.checked ? g.split(/\s*\+\s*/).filter(Boolean) : [g]; const n = xrNum(a[vi]);
      for (const k of keys) { const o = GR.get(k) || { s: 0, n: 0, cnt: 0, min: Infinity, max: -Infinity }; o.cnt++; if (n != null) { o.s += n; o.n++; o.min = Math.min(o.min, n); o.max = Math.max(o.max, n); } GR.set(k, o); } }
    const L = [...GR].sort((a, b) => a[0].localeCompare(b[0], 'pl', { numeric: true })); const all = { s: 0, n: 0, cnt: 0, min: Infinity, max: -Infinity }; for (const [, o] of L) { all.s += o.s; all.n += o.n; all.cnt += o.cnt; all.min = Math.min(all.min, o.min); all.max = Math.max(all.max, o.max); }
    const rows = L.map(([k, o]) => [k, xrAgg(fn, o)]); rows.push(['SUMA KOŃCOWA', xrAgg(fn, all)]);
    xrTableDlg(`Tabela przestawna (${adr}) – wiersze: ${heads[ri]} · wartości: ${fn} z ${heads[vi]} · ${L.length} pozycji`, [heads[ri], `${fn} z ${heads[vi]}`], rows, L.map(([k, o]) => [k, +xrAgg(fn, o) || 0])); };
  const close = () => ov.remove();
  const box = h('div', { class: 'uidlg' }, h('div', { class: 'uimsg' }, `Tabela przestawna – zaznaczenie ${adr} (${M.length} wierszy)`),
    h('label', { class: 'ufield' }, h('span', {}, 'Wiersze'), sr), h('label', { class: 'ufield' }, h('span', {}, 'Wartości'), sv), h('label', { class: 'ufield' }, h('span', {}, 'Funkcja'), sf), h('label', { class: 'gchk' }, sp, ' „1450+1250” licz osobno'),
    h('div', { class: 'uibtn' }, h('button', { class: 'btn', onclick: close }, 'Anuluj'), h('button', { class: 'btn pri', onclick: () => { close(); go(); } }, 'Pokaż')));
  const ov = h('div', { class: 'uiov' }, box); ov.addEventListener('keydown', e => { e.stopPropagation(); if (e.key === 'Escape') close(); }); document.body.append(ov);
}
/* konsoliduj jak w Excelu: dodajesz zaznaczenia z różnych zakładek (pierwsza kolumna = etykieta, ostatnia = liczby), wynik = suma wg etykiety */
const XC = { src: [] };
function xrConsolidate() {
  const close = () => ov.remove(); const list = h('div', { class: 'muted', style: 'margin:6px 0;max-height:30vh;overflow:auto' });
  const paint = () => { list.innerHTML = ''; if (!XC.src.length) list.append(h('div', {}, '(brak – zaznacz w zakładce kolumny od etykiety do liczb i kliknij „＋ Dodaj”)')); XC.src.forEach((x, i) => list.append(h('div', {}, `${i + 1}. ${x.name} ${x.adr} – ${x.M.length} wierszy `, h('button', { class: 'btn sm', onclick: () => { XC.src.splice(i, 1); paint(); } }, '✖')))); };
  const add = () => { if (!XA.ok()) { toast('Otwórz zakładkę z tabelą', 'warn'); return; } const { M, adr } = xrSelRows(); if (!M.length || !M[0] || M[0].length < 2) { toast('Zaznacz co najmniej 2 kolumny: etykieta … liczby', 'warn'); return; } let name = ''; try { name = tabTitle(curTabKey()); } catch (e) { } XC.src.push({ name, adr, M }); paint(); toast('Dodano – przejdź do innej zakładki, zaznacz i dodaj kolejne', 'ok'); };
  const show = () => { if (!XC.src.length) { toast('Najpierw dodaj zaznaczenia', 'warn'); return; } const GR = new Map();
    XC.src.forEach((x, si) => { let last = ''; for (const a of x.M) { let g = String(a[0] ?? '').trim(); if (!g) g = last; else last = g; if (!g) continue; const n = xrNum(a[a.length - 1]); if (n == null) continue; const o = GR.get(g) || XC.src.map(() => 0); o[si] += n; GR.set(g, o); } });
    const L = [...GR].sort((a, b) => a[0].localeCompare(b[0], 'pl', { numeric: true })); const tot = XC.src.map((_, i) => L.reduce((a, [, o]) => a + o[i], 0));
    const rows = L.map(([k, o]) => [k, ...o, o.reduce((a, b) => a + b, 0)]); rows.push(['SUMA KOŃCOWA', ...tot, tot.reduce((a, b) => a + b, 0)]);
    close(); xrTableDlg(`Konsoliduj – SUMA z ${XC.src.length} zaznaczeń, ${L.length} etykiet`, ['Etykieta', ...XC.src.map(x => x.name || x.adr), 'Razem'], rows, L.map(([k, o]) => [k, o.reduce((a, b) => a + b, 0)])); };
  const box = h('div', { class: 'uidlg' }, h('div', { class: 'uimsg' }, 'Konsoliduj (SUMA) – zbierz dane z kilku zakładek, np. km obiegów z D i z C. Okno można zamknąć i otworzyć w innej zakładce – lista zostaje.'), list,
    h('div', { class: 'uibtn' }, h('button', { class: 'btn', onclick: add }, '＋ Dodaj zaznaczenie z tej zakładki'), h('button', { class: 'btn', onclick: () => { XC.src = []; paint(); } }, 'Wyczyść'), h('button', { class: 'btn', onclick: close }, 'Zamknij'), h('button', { class: 'btn pri', onclick: show }, 'Pokaż wynik')));
  const ov = h('div', { class: 'uiov' }, box); ov.addEventListener('keydown', e => { e.stopPropagation(); if (e.key === 'Escape') close(); }); document.body.append(ov); paint();
}
/* wykresy z zaznaczenia: liczby → wartości; tekst → ile razy */
function xrChart(type, data) {
  if (!data) { if (!XA.ok()) return; const M = XA.matrix(); const num = v => { const t = String(v).replace(/\s|km/gi, '').replace(',', '.'); return t !== '' && !isNaN(+t) ? +t : null; };
    if (M[0] && M[0].length >= 2 && M.every(a => num(a[a.length - 1]) != null)) data = M.map(a => [String(a[0]), num(a[a.length - 1])]);
    else if (M.flat().every(v => v === '' || num(v) != null) && M.flat().some(v => v !== '')) data = M.flat().filter(v => v !== '').map((v, i) => [String(i + 1), num(v)]);
    else { const c = new Map(); for (const v of M.flat()) for (const p of String(v).split(/\s*\+\s*/)) if (p.trim()) c.set(p.trim(), (c.get(p.trim()) || 0) + 1); data = [...c].sort((a, b) => b[1] - a[1]); } }
  data = data.slice(0, 40); if (!data.length) { toast('Zaznacz komórki z danymi do wykresu', 'warn'); return; }
  const W = 760, H = 380, cv = h('canvas', { width: W * 2, height: H * 2, style: `width:${W}px;height:${H}px;background:#fff` }); const g = cv.getContext('2d'); g.scale(2, 2); g.font = '11px Arial';
  const max = Math.max(...data.map(d => d[1]), 1), cols = ['#c00018', '#0070c0', '#00b050', '#ffc000', '#7030a0', '#ed7d31', '#5b9bd5', '#70ad47', '#a5a5a5', '#264478'];
  if (type === 'pie') { const tot = data.reduce((a, d) => a + Math.max(0, d[1]), 0) || 1; let a0 = -Math.PI / 2; data.forEach((d, i) => { const a1 = a0 + Math.max(0, d[1]) / tot * Math.PI * 2; g.fillStyle = cols[i % cols.length]; g.beginPath(); g.moveTo(190, 190); g.arc(190, 190, 160, a0, a1); g.fill(); a0 = a1; g.fillRect(400, 20 + i * 16, 10, 10); g.fillStyle = '#000'; g.fillText(`${d[0]} – ${xrFmt(d[1])} (${Math.round(d[1] / tot * 100)}%)`, 416, 29 + i * 16); }); }
  else { const n = data.length, L = 50, B = H - 60, T = 20, Wd = W - L - 20; g.strokeStyle = '#888'; g.beginPath(); g.moveTo(L, T); g.lineTo(L, B); g.lineTo(W - 20, B); g.stroke();
    for (let i = 0; i <= 4; i++) { const y = B - (B - T) * i / 4; g.fillStyle = '#555'; g.fillText(xrFmt(max * i / 4), 4, y + 4); g.strokeStyle = '#eee'; g.beginPath(); g.moveTo(L + 1, y); g.lineTo(W - 20, y); g.stroke(); }
    if (type === 'bar') { const bh = (B - T) / n; data.forEach((d, i) => { const w = Wd * d[1] / max; g.fillStyle = cols[i % cols.length]; g.fillRect(L + 1, T + i * bh + 2, w, bh - 4); g.fillStyle = '#000'; g.fillText(`${d[0]} (${xrFmt(d[1])})`, L + 6 + w, T + i * bh + bh / 2 + 4); }); }
    else { const bw = Wd / n; g.strokeStyle = '#c00018'; g.lineWidth = 2; if (type === 'line') g.beginPath();
      data.forEach((d, i) => { const x = L + i * bw + bw / 2, y = B - (B - T) * d[1] / max; if (type === 'line') { i ? g.lineTo(x, y) : g.moveTo(x, y); } else { g.fillStyle = cols[0]; g.fillRect(L + i * bw + bw * 0.15, y, bw * 0.7, B - y); }
        g.save(); g.translate(x, B + 6); g.rotate(Math.PI / 5); g.fillStyle = '#000'; g.fillText(String(d[0]).slice(0, 14), 0, 4); g.restore(); });
      if (type === 'line') g.stroke(); } }
  const close = () => ov.remove();
  const sw = t => h('button', { class: 'btn sm' + (t === type ? ' pri' : ''), onclick: () => { close(); xrChart(t, data); } }, { col: 'Kolumnowy', bar: 'Słupkowy', line: 'Liniowy', pie: 'Kołowy' }[t]);
  const box = h('div', { class: 'uidlg', style: 'max-width:none' }, h('div', { class: 'uimsg' }, 'Wykres z zaznaczenia'), h('div', { class: 'uibtn', style: 'justify-content:flex-start' }, sw('col'), sw('bar'), sw('line'), sw('pie')), cv,
    h('div', { class: 'uibtn' }, h('button', { class: 'btn', onclick: () => cv.toBlob(b => saveBlob('wykres.png', b)) }, '💾 Zapisz obraz'), h('button', { class: 'btn pri', onclick: close }, 'Zamknij')));
  const ov = h('div', { class: 'uiov' }, box); ov.addEventListener('keydown', e => { e.stopPropagation(); if (e.key === 'Escape') close(); }); ov.addEventListener('mousedown', e => { if (e.target === ov) close(); }); document.body.append(ov);
}
/* 10.83 MECHANIZM „SYMBOL JAK W EXCELU” (dyspozytor 30.12.2026: brakowało symboli, np. „²” do „15 m²” trzeba było kopiować z Excela). Wstawianie → Symbol:
   karta „Symbole” (czcionka, podzbiór, siatka wszystkich znaków, ostatnio używane, kod znaku U+, Wstaw – okno zostaje otwarte jak w Excelu) i karta „Znaki specjalne”.
   Znak wchodzi w MIEJSCU KURSORA w edytowanej kratce (też w środku tekstu); gdy kratka nie jest edytowana – dopisuje się na końcu tekstu (jak dawniej). Każda zakładka. Test sym83. Nie usuwać. */
const XR_SYM_SUB = [['Łacina podstawowa', 0x20, 0x7E], ['Łacina-1 – uzupełnienie', 0xA1, 0xFF], ['Łacina rozszerzona-A', 0x100, 0x17F], ['Greka i koptyjski', 0x391, 0x3C9], ['Cyrylica', 0x401, 0x45F],
  ['Interpunkcja ogólna', 0x2010, 0x205E], ['Indeksy górne i dolne', 0x2070, 0x209C, [0xB9, 0xB2, 0xB3]], ['Symbole walut', 0x20A0, 0x20C0], ['Symbole literopodobne', 0x2100, 0x214F], ['Formy liczbowe', 0x2150, 0x218B],
  ['Strzałki', 0x2190, 0x21FF], ['Operatory matematyczne', 0x2200, 0x22FF], ['Różne techniczne', 0x2300, 0x23FF], ['Alfanumeryczne w otoczkach', 0x2460, 0x24FF], ['Elementy ramek', 0x2500, 0x257F], ['Bloki', 0x2580, 0x259F],
  ['Kształty geometryczne', 0x25A0, 0x25FF], ['Różne symbole', 0x2600, 0x26FF], ['Dingbaty', 0x2700, 0x27BF]];
const XR_SYM_SPEC = [['—', 'Pauza'], ['–', 'Półpauza'], ['\u2011', 'Łącznik nierozdzielający'], ['\u00AD', 'Łącznik opcjonalny'], ['\u2003', 'Spacja Em'], ['\u2002', 'Spacja En'], ['\u2005', '1/4 spacji Em'], ['\u00A0', 'Spacja nierozdzielająca'],
  ['©', 'Prawa autorskie'], ['®', 'Zastrzeżony znak towarowy'], ['™', 'Znak towarowy'], ['§', 'Paragraf'], ['¶', 'Akapit'], ['…', 'Wielokropek'], ['‘', 'Pojedynczy cudzysłów otwierający'], ['’', 'Pojedynczy cudzysłów zamykający'],
  ['„', 'Cudzysłów otwierający (polski)'], ['”', 'Cudzysłów zamykający'], ['“', 'Podwójny cudzysłów otwierający'], ['«', 'Cudzysłów ostrokątny'], ['»', 'Cudzysłów ostrokątny zamykający'], ['°', 'Stopień'], ['²', 'Indeks górny 2 (m²)'], ['³', 'Indeks górny 3 (m³)'], ['±', 'Plus minus'], ['×', 'Znak mnożenia'], ['€', 'Euro']];
function xrSymbol() {
  if (xaRo()) return; const ae0 = document.activeElement; let ed = ae0 && (ae0.isContentEditable || /^(INPUT|TEXTAREA)$/.test(ae0.tagName)) && !ae0.closest('#fmtBar, .modal, .ribbon, header') ? ae0 : null;
  let sel = null; const keep = () => { if (!ed) return; if (ed.isContentEditable) { const s = getSelection(); sel = s.rangeCount && ed.contains(s.getRangeAt(0).startContainer) ? s.getRangeAt(0).cloneRange() : null; } else sel = [ed.selectionStart, ed.selectionEnd]; }; keep();
  const st = S.settings = S.settings || {}; let recent = Array.isArray(st.symRecent) ? st.symRecent.slice(0, 20) : ['²', '³', '°', '±', '→', '←', '✓', '✗', '€', '§', '–', '—', '…', '×', '≥', '≤', '≠', 'Ω', 'µ', '⚠'];
  let pick = '²', font = 'Domyślna', sub = 6, OPEN = null;
  const put = ch => { if (!ch) return; recent = [ch, ...recent.filter(x => x !== ch)].slice(0, 20); st.symRecent = recent; try { save(); } catch (e) { }
    if (ed && document.contains(ed)) { ed.focus(); try { if (ed.isContentEditable) { if (sel) { const s = getSelection(); s.removeAllRanges(); s.addRange(sel); } } else if (sel) ed.setSelectionRange(sel[0], sel[1]); } catch (e) { }
      if (!document.execCommand('insertText', false, ch)) { if (!ed.isContentEditable) { const a = ed.selectionStart, b = ed.selectionEnd; ed.value = ed.value.slice(0, a) + ch + ed.value.slice(b); ed.setSelectionRange(a + ch.length, a + ch.length); ed.dispatchEvent(new Event('input', { bubbles: true })); } } keep(); }
    else { const sh = XA.sh(); if (sh) sh.edit((XA.txt(sh.sel.r, sh.sel.c) || '') + ch); else startEdit((XA.txt(G.sel.r, G.sel.c) || '') + ch);
      const a = document.activeElement; if (a && (a.isContentEditable || /^(INPUT|TEXTAREA)$/.test(a.tagName))) { ed = a; try { if (!a.isContentEditable) { const n = a.value.length; a.setSelectionRange(n, n); } else { const r = document.createRange(); r.selectNodeContents(a); r.collapse(false); const s = getSelection(); s.removeAllRanges(); s.addRange(r); } } catch (e) { } keep(); } }
    draw(); };
  const code = ch => 'U+' + ch.codePointAt(0).toString(16).toUpperCase().padStart(4, '0');
  const fam = () => font === 'Domyślna' ? '' : `font-family:'${font}'`;
  const body = h('div', { class: 'xsym' }); let tab = 's';
  let KEY = null; const close = () => { if (KEY) removeEventListener('keydown', KEY, true); const b = $('.modal-bg'); if (b) b.remove(); if (ed && document.contains(ed)) { ed.focus(); try { if (ed.isContentEditable && sel) { const s = getSelection(); s.removeAllRanges(); s.addRange(sel); } else if (sel) ed.setSelectionRange(sel[0], sel[1]); } catch (e) { } } else refocus(); };
  /* MECHANIZM 10.83: klik w znak przerysowuje okno – przewinięcie siatki/listy zostaje, żeby dwuklik trafił w ten sam znak (nie w sąsiedni). Nie usuwać. */ let scK = null;
  const draw = () => { const scV = [...body.querySelectorAll('.xsymg,.xsymscr')].map(x => x.scrollTop), scN = tab + '|' + sub; body.innerHTML = '';
    const tb = h('div', { style: 'display:flex;gap:4px;margin-bottom:8px' }, ...[['s', 'Symbole'], ['z', 'Znaki specjalne']].map(([k, t]) => h('button', { class: 'btn sm' + (tab === k ? ' pri' : ''), 'data-symtab': k, onmousedown: e => e.preventDefault(), onclick: () => { tab = k; draw(); } }, t))); body.append(tb);
    if (tab === 's') {
      /* listy bez fokusu (mousedown preventDefault) – kursor zostaje w edytowanej kratce, edycja się nie kończy */
      const dd = (key, label, items, cur, set) => { const open = OPEN === key; const w = h('div', { style: 'position:relative;display:inline-block' }, h('button', { class: 'btn sm', 'data-sym': key, onmousedown: e => e.preventDefault(), onclick: () => { OPEN = open ? null : key; draw(); } }, label + ': ' + cur + ' ▾'));
        if (open) w.append(h('div', { style: 'position:absolute;z-index:5;left:0;top:100%;background:#fff;border:1px solid #888;max-height:240px;overflow:auto;min-width:220px;box-shadow:0 2px 8px #0003' }, ...items.map(([v, txt]) => h('div', { 'data-symopt': key, style: 'padding:3px 8px;cursor:pointer;white-space:nowrap' + (txt === cur ? ';background:#d2e3fc' : ''), onmousedown: e => e.preventDefault(), onclick: () => { OPEN = null; set(v); draw(); } }, txt)))); return w; };
      const FL = ['Domyślna', ...(typeof FMT_FONTS !== 'undefined' ? FMT_FONTS.filter(f => f !== 'Domyślna') : [])];
      body.append(h('div', { style: 'display:flex;gap:10px;align-items:center;flex-wrap:wrap;margin-bottom:6px' }, dd('font', 'Czcionka', FL.map(f => [f, f === 'Domyślna' ? '(normalny tekst)' : f]), font === 'Domyślna' ? '(normalny tekst)' : font, v => { font = v; }),
        dd('sub', 'Podzbiór', XR_SYM_SUB.map((s, i) => [i, s[0]]), XR_SYM_SUB[sub][0], v => { sub = v; })));
      const [, a, z, pre] = XR_SYM_SUB[sub]; const L = [...(pre || [])]; for (let c = a; c <= z; c++) L.push(c);
      const grid = h('div', { class: 'xsymg', style: `display:grid;grid-template-columns:repeat(16,30px);gap:1px;max-height:260px;overflow:auto;border:1px solid #bbb;padding:2px;${fam()}` });
      for (const c of L) { const ch = String.fromCodePoint(c); grid.append(h('button', { class: 'xsymc', 'data-ch': ch, onmousedown: e => e.preventDefault(), title: code(ch), style: `width:30px;height:30px;padding:0;font-size:17px;border:1px solid ${ch === pick ? '#1a73e8' : '#e3e3e3'};background:${ch === pick ? '#d2e3fc' : '#fff'};cursor:pointer;${fam()}`, onclick: () => { pick = ch; draw(); }, ondblclick: () => put(ch) }, ch)); }
      body.append(grid);
      body.append(h('div', { style: 'margin-top:6px' }, 'Ostatnio używane symbole:'), h('div', { style: 'display:flex;gap:1px;flex-wrap:wrap' }, ...recent.map(ch => h('button', { class: 'xsymr', 'data-ch': ch, onmousedown: e => e.preventDefault(), title: code(ch), style: `width:30px;height:30px;padding:0;font-size:17px;border:1px solid #e3e3e3;background:#fff;cursor:pointer;${fam()}`, onclick: () => { pick = ch; draw(); }, ondblclick: () => put(ch) }, ch))));
      const ci = h('input', { 'data-sym': 'code', value: pick.codePointAt(0).toString(16).toUpperCase().padStart(4, '0'), style: 'width:70px', onchange: e => { const n = parseInt(String(e.target.value).replace(/^u\+/i, ''), 16); if (n > 31 && n < 0x10FFFF) { pick = String.fromCodePoint(n); const i = XR_SYM_SUB.findIndex(s => n >= s[1] && n <= s[2]); if (i >= 0) sub = i; draw(); } } });
      body.append(h('div', { style: 'display:flex;gap:10px;align-items:center;margin-top:6px' }, h('span', { style: `font-size:26px;min-width:34px;text-align:center;border:1px solid #bbb;${fam()}` }, pick), h('label', {}, 'Kod znaku: ', ci), h('span', { class: 'muted' }, 'z: Unicode (szesnastkowo)')));
    } else {
      const lst = h('div', { class: 'xsymscr', style: 'max-height:330px;overflow:auto;border:1px solid #bbb' }); for (const [ch, nm] of XR_SYM_SPEC) lst.append(h('div', { class: 'xsyms', 'data-ch': ch, onmousedown: e => e.preventDefault(), style: `display:flex;gap:12px;padding:3px 8px;cursor:pointer;${ch === pick ? 'background:#d2e3fc' : ''}`, onclick: () => { pick = ch; draw(); }, ondblclick: () => put(ch) }, h('b', { style: 'min-width:28px;text-align:center' }, /\s|\u00AD|\u2011/.test(ch) ? '·' : ch), nm));
      body.append(h('div', { style: 'margin-bottom:4px' }, 'Znak:'), lst); }
    if (scK === scN) body.querySelectorAll('.xsymg,.xsymscr').forEach((x, i) => { if (scV[i] != null) x.scrollTop = scV[i]; }); scK = scN;
  };
  draw();
  const m = modal('Symbol', body, [h('button', { class: 'btn pri', 'data-sym': 'ins', onmousedown: e => e.preventDefault(), onclick: () => put(pick) }, 'Wstaw'), h('button', { class: 'btn', 'data-sym': 'close', onmousedown: e => e.preventDefault(), onclick: close }, 'Zamknij')], { w: '560px' });
  /* okno otwarte: Esc zamyka okno (edycja kratki trwa dalej), Enter = Wstaw; inne klawisze piszą dalej w kratce */
  KEY = e => { if (!document.contains(m)) { removeEventListener('keydown', KEY, true); return; } if (e.target && e.target.dataset && e.target.dataset.sym === 'code') { if (e.key === 'Escape') { e.preventDefault(); e.stopImmediatePropagation(); close(); } return; } if (e.key === 'Escape') { e.preventDefault(); e.stopImmediatePropagation(); close(); } else if (e.key === 'Enter') { e.preventDefault(); e.stopImmediatePropagation(); put(pick); } };
  addEventListener('keydown', KEY, true);
  const x = m.querySelector('h2 .btn'); if (x) { x.onmousedown = e => e.preventDefault(); x.onclick = close; }
  if (ed) setTimeout(() => { if (document.contains(ed)) { ed.focus(); try { if (ed.isContentEditable && sel) { const s = getSelection(); s.removeAllRanges(); s.addRange(sel); } else if (sel) ed.setSelectionRange(sel[0], sel[1]); } catch (e) { } } }, 0); /* modal ustawia fokus na „Wstaw” – wracamy do kratki, zanim edycja by się zakończyła */
}
/* Dane: tekst jako kolumny, usuń duplikaty, poprawność danych */
async function xrTextToCols() {
  if (xaRo()) return; const R = XA.rect(); const sep = await uiPrompt('Tekst jako kolumny – separator (np. + albo ; albo spacja = „ ”):', '+'); if (sep == null) return; const s = sep === '' ? ' ' : sep;
  const M = []; for (let r = R.r0; r <= R.r1; r++) M.push(XA.txt(r, R.c0).split(s === ' ' ? /\s+/ : s).map(x => x.trim()));
  const w = Math.max(...M.map(a => a.length)); if (R.c0 + w > XA.nC()) { toast('Za mało kolumn po prawej', 'warn'); return; }
  XA.select(R.r0, R.c0); XA.write(M.map(a => [...a, ...Array(w - a.length).fill('')])); toast(`Rozdzielono na ${w} kolumn(y) (Ctrl+Z cofa)`, 'ok');
}
async function xrDedupe() {
  if (xaRo()) return; const R = XA.rect(); const seen = new Set(); let n = 0;
  const M = XA.matrix().map(a => a.map(v => { const k = String(v).trim().toUpperCase(); if (!k) return v; if (seen.has(k)) { n++; return ''; } seen.add(k); return v; }));
  if (!n) { toast('Brak duplikatów w zaznaczeniu', 'ok'); return; }
  if (!(await uiConfirm(`Znaleziono ${n} powtórzeń. Usunąć je (zostaje pierwsze wystąpienie)?\nCtrl+Z cofa.`))) return; XA.select(R.r0, R.c0); XA.write(M); XA.select(R.r0, R.c0, R.r1, R.c1);
}
function xrValidKey() { const sh = XA.sh(); const col = XA.col(XA.cur().c); if (!col) return null; return (sh ? ssKind(sh) : 'PRACA') + '|' + (col.date ? 'dzień' : col.k); }
async function xrValidation() {
  const k = xrValidKey(); if (!k) return; const V = S.settings.valid || {}; const cur = (V[k] || []).join('; ');
  const v = await uiPrompt(`Poprawność danych – dozwolone wpisy w tej kolumnie (oddziel „;”). Puste = bez ograniczeń.\nInne wpisy będą odrzucane z komunikatem.`, cur); if (v == null) return;
  const L = v.split(';').map(x => x.trim()).filter(Boolean); const N = { ...V }; if (L.length) N[k] = L; else delete N[k];
  const old = S.settings.valid || null; S.settings.valid = N; save(); undoStack.push({ label: 'Poprawność danych', custom: true, undo: () => { if (old) S.settings.valid = old; else delete S.settings.valid; save(); }, redo: () => { S.settings.valid = N; save(); } }); redoStack.length = 0;
  toast(L.length ? `Dozwolone: ${L.join(', ')}` : 'Bez ograniczeń w tej kolumnie', 'ok');
}
function xrValidOk(kind, col, v) { const L = ((S.settings.valid || {})[kind + '|' + (col.date ? 'dzień' : col.k)]); if (!L || !L.length || String(v).trim() === '') return true; const t = String(v).trim().toUpperCase(); return L.some(x => x.toUpperCase() === t || (col.date && t.split('+').every(p => L.some(y => y.toUpperCase() === p)))); }
(function () { // egzekwowanie poprawności danych
  const oA = applyChanges; applyChanges = function (changes, label) { const p = curPraca(); if (p && S.settings.valid && Array.isArray(changes)) { const bad = changes.filter(c => { const col = c.f.startsWith('d:') ? { date: c.f.slice(2) } : { k: c.f }; return !xrValidOk('PRACA', col, c.v); }); if (bad.length) { toast(`Poprawność danych: „${bad[0].v}” nie jest dozwolone w tej kolumnie`, 'warn'); changes = changes.filter(c => !bad.includes(c)); if (!changes.length) return 0; } } return oA.call(this, changes, label); };
  const P = SimpleSheet.prototype, oS = P.set; P.set = function (changes, label) { if (S.settings.valid && Array.isArray(changes)) { const kind = ssKind(this); const bad = changes.filter(x => x && x.col && !xrValidOk(kind, x.col, x.v)); if (bad.length) { toast(`Poprawność danych: „${bad[0].v}” nie jest dozwolone w tej kolumnie`, 'warn'); changes = changes.filter(x => !bad.includes(x)); if (!changes.length) return 0; } } return oS.call(this, changes, label); };
})();
/* Recenzja: komentarze – poprzedni / następny / wszystkie */
function xrNotes() { const out = []; for (let r = 0; r < XA.nR(); r++) for (let c = 0; c < XA.nC(); c++) { const f = XA.fmt(r, c); if (f.nt) out.push({ r, c, nt: f.nt }); } return out; }
function xrNoteGo(d) { const L = xrNotes(); if (!L.length) { toast('Na tej zakładce nie ma komentarzy', 'ok'); return; } const { r, c } = XA.cur(); const pos = r * 1e4 + c; const x = d > 0 ? (L.find(n => n.r * 1e4 + n.c > pos) || L[0]) : ([...L].reverse().find(n => n.r * 1e4 + n.c < pos) || L[L.length - 1]); XA.select(x.r, x.c); toast(`📝 ${xaAddr(x.r, x.c)}: ${x.nt}`); }
async function xrNotesAll() { const L = xrNotes(); if (!L.length) { toast('Na tej zakładce nie ma komentarzy', 'ok'); return; } const v = await uiChoice('Wszystkie komentarze na tej zakładce – kliknij, aby przejść', [{ t: 'Zamknij', v: null }, ...L.slice(0, 30).map((n, i) => ({ t: `${xaAddr(n.r, n.c)}: ${n.nt.slice(0, 60)}`, v: String(i) }))]); if (v != null) { const n = L[+v]; XA.select(n.r, n.c); } }
function xrSpell() { S.settings.spell = !S.settings.spell; save(); toast(S.settings.spell ? 'Pisownia: sprawdzanie włączone (podkreślenia w trakcie wpisywania)' : 'Pisownia: wyłączona', 'ok'); }
document.addEventListener('focusin', e => { const t = e.target; if (t && /^(INPUT|TEXTAREA)$/.test(t.tagName) && t.closest && t.closest('#gridwrap, .gridwrap.ss, #fxBar')) { t.spellcheck = !!(S.settings && S.settings.spell); if (S.settings && S.settings.spell) t.lang = 'pl'; } }, true);
/* bez czerwonych podkreśleń pisowni w całym programie (pola, edytory, contenteditable); w siatce tylko gdy użytkownik sam włączy „Pisownia” */
document.documentElement.spellcheck = false; document.addEventListener('focusin', e => { const t = e.target; if (!t || !(t.isContentEditable || /^(INPUT|TEXTAREA)$/.test(t.tagName))) return; if (S.settings && S.settings.spell && t.closest && t.closest('#gridwrap, .gridwrap.ss, #fxBar')) return; t.spellcheck = false; }, true);
function xrLog() { const L = (S.log || []).slice(0, 80); uiChoice('Śledź zmiany – ostatnie zmiany (najnowsze u góry):\n' + (L.length ? L.map(x => `${String(x.t).slice(0, 16).replace('T', ' ')}  ${x.who || ''}  ${x.txt}`).join('\n') : 'brak'), [{ t: 'Zamknij', v: null, pri: true }]); }
/* Układ strony / druk */
const xrPrn = () => (S.settings.prn = S.settings.prn || {});
function xrPrnSet(k, v, msg) { xrPrn()[k] = v; save(); toast(msg || 'Ustawienie wydruku zapisane', 'ok'); }
let XR_PRN_ST = null;
addEventListener('beforeprint', () => {
  const P = S.settings.prn || {}; if (XR_PRN_ST) XR_PRN_ST.remove();
  const sz = P.size || 'A4', or = P.or ? (P.or === 'l' ? 'landscape' : 'portrait') : '', mar = { n: '10mm', w: '20mm', s: '5mm' }[P.mar || ''] || '';
  let css = (or || mar || P.size) ? `@page{${(or || P.size) ? `size:${sz} ${or};` : ''}${mar ? `margin:${mar};` : ''}}` : '';
  if (P.nogrid) css += '#print td,#print th{border-color:transparent!important}'; if (P.fit) css += '#print table{width:100%!important;zoom:.92}';
  XR_PRN_ST = h('style', { id: 'xrPrnSt' }); XR_PRN_ST.textContent = css; document.head.append(XR_PRN_ST);
  const pr = $('#print'); if (!pr) return; const A = P.area;
  if (A && A.k === curTabKey() && XA.ok() && !XP.lastAll) { const M = XA.matrix({ r0: A.r0, r1: Math.min(A.r1, XA.nR() - 1), c0: A.c0, c1: Math.min(A.c1, XA.nC() - 1) }); pr.innerHTML = ''; pr.append(h('table', { class: 'prn', style: 'border-collapse:collapse' }, ...M.map(a => h('tr', {}, ...a.map(v => h('td', { style: 'border:1px solid #999;padding:2px 5px' }, v)))))); }
  if (P.head) pr.prepend(h('div', { style: 'text-align:center;font:bold 12px Arial;margin-bottom:4px' }, P.head.replace('&[Data]', plDate(todayIso())).replace('&[Karta]', tabTitle(curTabKey()))));
  if (P.foot) pr.append(h('div', { style: 'text-align:center;font:11px Arial;margin-top:4px' }, P.foot.replace('&[Data]', plDate(todayIso())).replace('&[Karta]', tabTitle(curTabKey()))));
});
addEventListener('afterprint', () => { if (XR_PRN_ST) { XR_PRN_ST.remove(); XR_PRN_ST = null; } });
async function xrHeadFoot() { const P = xrPrn(); const a = await uiPrompt('Nagłówek wydruku (np. „PRS Gdynia – &[Karta] – &[Data]”). Puste = brak:', P.head || ''); if (a == null) return; const b = await uiPrompt('Stopka wydruku (np. „Dyspozytor trakcji – &[Data]”). Puste = brak:', P.foot || ''); if (b == null) return; P.head = a.trim(); P.foot = b.trim(); save(); toast('Nagłówek i stopka zapisane – widać na wydruku (Ctrl+P)', 'ok'); }
function xrArea(clear) { if (clear) { delete xrPrn().area; save(); toast('Obszar wydruku wyczyszczony', 'ok'); return; } if (!XA.ok()) return; xrPrn().area = { k: curTabKey(), ...XA.rect() }; save(); toast('Obszar wydruku ustawiony – Ctrl+P drukuje tylko zaznaczenie', 'ok'); }
function xrPreview() { printFill(); const pr = $('#print'); const close = () => ov.remove(); const pg = h('div', { style: `background:#fff;box-shadow:0 2px 12px rgba(0,0,0,.3);padding:18px;width:${(S.settings.prn || {}).or === 'p' ? '620px' : '900px'};max-height:72vh;overflow:auto;zoom:.8`, html: pr.innerHTML });
  const box = h('div', { class: 'uidlg', style: 'max-width:none;background:#e8eaee' }, h('div', { class: 'uimsg' }, 'Podgląd wydruku (układ strony)'), pg, h('div', { class: 'uibtn' }, h('button', { class: 'btn', onclick: () => { close(); printView(); } }, '🖨 Drukuj'), h('button', { class: 'btn pri', onclick: close }, 'Zamknij')));
  const ov = h('div', { class: 'uiov' }, box); ov.addEventListener('keydown', e => { e.stopPropagation(); if (e.key === 'Escape') close(); }); ov.addEventListener('mousedown', e => { if (e.target === ov) close(); }); document.body.append(ov); }
/* Widok */
function xrGridlines() { S.settings.nogrid = !S.settings.nogrid; save(); document.body.classList.toggle('xnogrid', !!S.settings.nogrid); }
function xrFxBar() { S.settings.nofx = !S.settings.nofx; save(); const b = $('#fxBar'); if (b) b.style.display = S.settings.nofx ? 'none' : ''; }
async function xrZoom() { const v = await uiChoice('Powiększenie', [{ t: 'Anuluj', v: null }, ...[65, 75, 85, 100, 115, 130, 150].map(p => ({ t: p + '%', v: p, pri: p === 100 }))]); if (v) xrZoomSet(v / 100); }
function xrZoomSet(g) { S.settings.gfs = Math.min(1.5, Math.max(0.65, g)); setGfs(0); }
function xrZoomSel() { if (!XA.ok()) return; const tds = document.querySelectorAll(XA.sh() ? '#sheethost td.sel, #sheethost td.cur' : '#gridwrap td.sel, #gridwrap td.cur'); if (!tds.length) return; let L = 1e9, Rr = 0; tds.forEach(t => { const b = t.getBoundingClientRect(); L = Math.min(L, b.left); Rr = Math.max(Rr, b.right); }); const wrap = XA.sh() ? XA.sh().wrap : $('#gridwrap'); const k = (wrap.clientWidth * 0.9) / Math.max(40, Rr - L); xrZoomSet((+(S.settings.gfs || 1)) * Math.min(1.6, Math.max(0.5, k))); }
function xrFull() { if (document.fullscreenElement) document.exitFullscreen(); else document.documentElement.requestFullscreen && document.documentElement.requestFullscreen().catch(() => toast('Przeglądarka nie pozwoliła na pełny ekran', 'warn')); }
function xrFreeze() { const sh = XA.sh(); if (!sh) { toast('W Pracy kolumny obiegu, służby i pociągu są zawsze zablokowane – przewijasz same dni', 'ok'); return; } const kind = ssKind(sh); const Z = S.settings.ssFz = { ...(S.settings.ssFz || {}) }; const n = sh.sel.c + 1; if (Z[kind] === n) { Z[kind] = 0; toast('Odblokowano okienka', 'ok'); } else { Z[kind] = n; toast(`Zablokowano ${n} pierwsze kolumny (przewijanie w poziomie zostawia je na miejscu)`, 'ok'); } save(); sh._vcache = null; sh.render(); }
(function () { const o = ssViewCols; ssViewCols = function (sh, all) { const cols = o(sh, all); const Z = S.settings.ssFz || {}; const n = Z[ssKind(sh)]; if (n == null) return cols; let left = 0; cols.forEach((c, i) => { if (!('_fz0' in c)) c._fz0 = c.fz; c.fz = n ? (i < n ? 1 : 0) : c._fz0; if (c.fz) { c.left = left; left += +c.w || 0; } }); return cols; }; })();
function xrSwitch() { const L = sheetTabsAll(); showContext(innerWidth / 2 - 150, 120, [{ hd: 'Przełącz okna (zakładki)' }, ...L.slice(0, 60).map(t => ({ t: (t.key === curTabKey() ? '✓ ' : '') + tabTitle(t.key), f: () => openTab(t.key) }))]); }
function xrMacros() { const L = undoStack.slice(-15).reverse().map(u => u.label).filter(Boolean); uiChoice('Makra – ostatnie czynności (F4 powtarza ostatni wpis):\n' + (L.join('\n') || 'brak'), [{ t: 'Zamknij', v: null }, { t: 'Powtórz ostatni wpis (F4)', v: 1, pri: true }]).then(v => { if (v && typeof xlRepeat === 'function') xlRepeat(); }); }
function xrRecalc() { MECH.invalidate(); if (S.view === 'grid') renderSheet(); toast('Przeliczono wszystko (km, przeglądy, liczniki)', 'ok'); }
function xrFind(k) { const sh = XA.sh(); if (k === 'goto') return sh ? ssGoto(sh) : xlGoto(); if (k === 'rep') { if (sh) return xrReplaceSheet(sh); return xlReplace(); } return sh ? ssGoto(sh) : openSearch(); }
async function xrReplaceSheet(sh) { if (xaRo()) return; const a = await uiPrompt('Znajdź:', ''); if (!a) return; const b = await uiPrompt(`Zamień „${a}” na:`, ''); if (b == null) return; const ch = []; for (const row of sh.rows) for (const col of sh.cols) { if (row._new || row.lbl || row._sum || !sh.canEdit(row, col)) continue; const v = String(sh.val(row, col) || ''); if (v.toUpperCase().includes(a.toUpperCase())) ch.push({ row, col, v: v.replace(new RegExp(a.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'gi'), () => b) }); } if (!ch.length) { toast(`Nie znaleziono „${a}”`, 'warn'); return; } sh.set(ch, sh.cfg.name + ': zamień'); toast(`Zamieniono ${ch.length} kom. (Ctrl+Z cofa)`, 'ok'); }
function xrGroup(on) { if (XA.grid()) { const ids = new Set(); const R = selRect(); for (let r = R.r0; r <= R.r1; r++) if (G.rows[r]) ids.add(G.rows[r].ob.id); ids.forEach(id => obZwin(id, on)); return; } toast('Grupy (zwijanie) są w Pracy – w arkuszu użyj Filtra albo ukrywania kolumn', 'warn'); }
/* budowa wstążki */
function xrBuild(bar, B) {
  if (bar.querySelector('.xrtabs')) return;
  const home = h('div', { class: 'xrpane on', 'data-p': 'home' }); while (bar.firstChild) home.append(bar.firstChild);
  const dd = (label, title, items) => h('button', { class: 'btn sm fb', title, onmousedown: e => e.preventDefault(), onclick: e => { const b = e.currentTarget.getBoundingClientRect(); showContext(b.left, b.bottom + 2, items()); } }, label + ' ▾');
  const sep = () => h('span', { class: 'sep' }); const grp = (t, ...k) => h('span', { class: 'xrgrp', title: t }, ...k);
  home.prepend(grp('Schowek', dd('📋 Wklej', 'Wklej / wklej specjalnie', () => [{ t: 'Wklej', k: 'Ctrl+V', f: () => xaPaste() }, { t: 'Wklej wartości', f: () => xaPaste('values') }, { t: 'Wklej formaty', f: () => xaPaste('formats') }, { t: 'Transpozycja', f: () => xaPaste('transpose') }, { t: 'Pomiń puste', f: () => xaPaste('skip') }, { t: 'Wklej specjalnie…', k: 'Ctrl+Alt+V', f: xaPasteSpecial }]), B('✂', 'Wytnij (Ctrl+X)', () => xaCopy(true)), B('⧉', 'Kopiuj (Ctrl+C)', () => xaCopy(false))), sep());
  home.append(sep(),
    grp('Komórki', dd('Wstaw', 'Wstaw komórki / wiersz / kolumnę', () => [{ t: 'Wstaw komórki…', f: xaInsertDlg }, { t: 'Wstaw wiersze arkusza', f: xaInsRow }, { t: 'Wstaw kolumny arkusza (dzień)', f: xaInsCol }, { t: 'Wstaw arkusz…', f: () => tabInsertDlg(curTabKey()) }]),
      dd('Usuń', 'Usuń komórki / wiersz / kolumnę', () => [{ t: 'Usuń komórki…', f: xaDeleteDlg }, { t: 'Usuń wiersze arkusza', f: xaDelRow }, { t: 'Usuń kolumny arkusza (dzień)', f: xaDelCol }, { t: 'Usuń arkusz', f: () => tabDelete(curTabKey()) }]),
      dd('Format', 'Format komórek i arkusza', () => [{ hd: 'Rozmiar komórki' }, { t: '↕ Wysokość wiersza…', f: () => setTimeout(axhRowHeightDlg, 0) }, { t: 'Autodopasowanie wysokości wiersza', f: axhRowAuto }, { t: '↔ Szerokość kolumny…', f: () => setTimeout(axhColWidthDlg, 0) }, { t: 'Autodopasowanie szerokości kolumny', f: axhColAuto }, { t: 'Szerokość domyślna', f: axhColDefault }, { hd: 'Widoczność – Ukryj i odkryj' }, { t: 'Ukryj wiersze', k: 'Ctrl+9', f: () => agmHideRows(true) }, { t: 'Ukryj kolumny', f: () => axhHideCols(true) }, { t: 'Odkryj wiersze', k: 'Ctrl+Shift+9', f: () => agmHideRows(false) }, { t: 'Odkryj kolumny', f: () => axhHideCols(false) }, { hd: 'Organizuj arkusze' }, { t: 'Formatuj komórki…', k: 'Ctrl+1', f: fmtDialog }, { t: 'Zmień nazwę arkusza', f: () => tabRename(curTabKey()) }, { t: 'Przenieś lub kopiuj arkusz…', f: () => tabMoveCopyDlg(curTabKey()) }, { t: 'Kolor karty ▸', f: () => setTimeout(() => tabColorMenu(curTabKey(), 300, 160), 0) }, { t: 'Ukryj arkusz', f: () => tabHide(curTabKey()) }, { t: protOn() ? 'Nie chroń arkusza' : 'Chroń arkusz…', f: () => protDlg(curTabKey()) }])), sep(),
    grp('Edytowanie', dd('Σ Autosumowanie', 'Suma, średnia, licznik, min, maks zaznaczenia', () => ['SUMA', 'ŚREDNIA', 'ILE.LICZB', 'MAX', 'MIN'].map(f => ({ t: f, f: () => xrFunc(f) })).concat([{ t: 'Więcej funkcji…', f: xrFxDialog }])),
      dd('⬇ Wypełnij', 'Wypełnij', () => [{ t: 'W dół', k: 'Ctrl+D', f: () => XA.sh() ? XA.sh().key({ key: 'd', ctrlKey: true, preventDefault() { } }) : fillDir('down') }, { t: 'W prawo', k: 'Ctrl+R', f: () => XA.sh() ? toast('W arkuszach: Ctrl+D / kopiuj-wklej', 'ok') : fillDir('right') }, { t: 'Cały obieg tym pojazdem', k: 'Ctrl+Enter', f: () => XA.grid() && fillObieg() }]),
      dd('⌫ Wyczyść', 'Wyczyść', () => [{ t: 'Wyczyść wszystko', f: () => { xaClear(); fmtClear(); } }, { t: 'Wyczyść formaty', f: fmtClear }, { t: 'Wyczyść zawartość', k: 'Del', f: xaClear }, { t: 'Wyczyść komentarze', f: () => fmtNote(true) }, { t: 'Wyczyść hiperłącza', f: () => xaLink(true) }]),
      dd('⇅ Sortuj i filtruj', 'Sortuj i filtruj', () => [{ t: 'Sortuj od A do Z', f: () => xaSort(1) }, { t: 'Sortuj od Z do A', f: () => xaSort(-1) }, { t: 'Sortowanie niestandardowe…', f: xaSortCustom }, { sep: 1 }, { t: 'Filtruj (autofiltr)', k: 'Ctrl+Shift+L', f: () => xfToggle() }, { t: 'Wyczyść', f: () => xaFilterClear(true) }, { t: 'Zastosuj ponownie', f: xaReapply }]),
      dd('🔍 Znajdź i zaznacz', 'Znajdź, zamień, przejdź do', () => [{ t: 'Znajdź…', k: 'Ctrl+F', f: () => xrFind('find') }, { t: 'Zamień…', k: 'Ctrl+H', f: () => xrFind('rep') }, { t: 'Przejdź do…', k: 'Ctrl+G', f: () => xrFind('goto') }, { t: 'Komentarze (wszystkie)…', f: xrNotesAll }, { t: 'Formatowanie warunkowe…', f: () => cfDialog() }])));
  const pane = (p, ...kids) => h('div', { class: 'xrpane', 'data-p': p }, ...kids);
  const ins = pane('ins', grp('Tabele', B('⊞ Tabela przestawna', 'Zaznacz kolumny: wybierz Wiersze, Wartości i funkcję (SUMA, ILE, ŚREDNIA, MIN, MAX); jedna kolumna – ile razy każda wartość', xrPivotFull), B('▦ Tabela', 'Autofiltr + obramowanie zaznaczenia', () => { fmtBorder('all'); if (XA.grid() && !XF.on) xfToggle(true); })), sep(),
    grp('Wykresy', B('📊 Kolumnowy', 'Wykres kolumnowy z zaznaczenia', () => xrChart('col')), B('📈 Liniowy', 'Wykres liniowy', () => xrChart('line')), B('◔ Kołowy', 'Wykres kołowy', () => xrChart('pie')), B('▤ Słupkowy', 'Wykres słupkowy', () => xrChart('bar'))), sep(),
    grp('Łącza', B('🔗 Hiperłącze', 'Hiperłącze w komórce, otwieranie: Ctrl+klik', () => xaLink())), sep(),
    grp('Tekst', B('📝 Pole tekstowe / komentarz', 'Notatka w komórce (Shift+F2)', () => fmtNote()), B('Nagłówek i stopka', 'Tekst na górze i dole wydruku', xrHeadFoot), B('Ω Symbol', 'Wstaw symbol do komórki', xrSymbol), B('π Równanie', 'Wstaw funkcję (suma, średnia…)', xrFxDialog)));
  const lay = pane('lay', grp('Ustawienia strony', dd('Marginesy', 'Marginesy wydruku', () => [['n', 'Normalne (10 mm)'], ['w', 'Szerokie (20 mm)'], ['s', 'Wąskie (5 mm)']].map(([k, t]) => ({ t: ((S.settings.prn || {}).mar || '') === k ? '✓ ' + t : t, f: () => xrPrnSet('mar', k, 'Marginesy: ' + t) }))),
    dd('Orientacja', 'Pionowa / pozioma', () => [{ t: 'Pionowa', f: () => xrPrnSet('or', 'p', 'Orientacja pionowa') }, { t: 'Pozioma', f: () => xrPrnSet('or', 'l', 'Orientacja pozioma') }, { t: 'Domyślna zakładki', f: () => xrPrnSet('or', '', 'Orientacja domyślna') }]),
    dd('Rozmiar', 'Rozmiar papieru', () => ['A4', 'A3', 'A5'].map(s => ({ t: s, f: () => xrPrnSet('size', s, 'Papier ' + s) }))),
    dd('Obszar wydruku', 'Drukuj tylko zaznaczenie', () => [{ t: 'Ustaw obszar wydruku (zaznaczenie)', f: () => xrArea() }, { t: 'Wyczyść obszar wydruku', f: () => xrArea(true) }]),
    B('Tytuły wydruku', 'Nagłówek i stopka na każdej stronie', xrHeadFoot)), sep(),
    grp('Skalowanie', B((S.settings.prn || {}).fit ? '✓ Dopasuj do strony' : 'Dopasuj do strony', 'Zmieść szerokość na 1 stronie', () => xrPrnSet('fit', !(S.settings.prn || {}).fit, 'Dopasowanie do strony: ' + (!(S.settings.prn || {}).fit ? 'wł.' : 'wył.')))), sep(),
    grp('Opcje arkusza', B('Linie siatki – widok', 'Pokaż / ukryj linie siatki na ekranie', xrGridlines), B('Linie siatki – drukuj', 'Drukuj z liniami albo bez', () => xrPrnSet('nogrid', !(S.settings.prn || {}).nogrid, 'Linie siatki na wydruku: ' + ((S.settings.prn || {}).nogrid ? 'nie' : 'tak')))), sep(),
    grp('Druk', B('👁 Podgląd', 'Podgląd wydruku', xrPreview), B('🖨 Drukuj', 'Drukuj (Ctrl+P)', () => printView())));
  const fx = pane('fx', grp('Biblioteka funkcji', B('ƒx Wstaw funkcję', 'Funkcje na zaznaczeniu', xrFxDialog), dd('★ Ostatnio używane', 'Funkcje, których używałeś ostatnio', () => { const L = S.settings.fxRecent || []; return L.length ? L.map(f => ({ t: f, f: () => xrFunc(f) })) : [{ t: '(jeszcze brak – użyj funkcji, a pojawi się tutaj)', f: () => { } }]; }), dd('Σ Autosumowanie', 'Suma itd.', () => ['SUMA', 'ŚREDNIA', 'ILE.LICZB', 'MAX', 'MIN'].map(f => ({ t: f, f: () => xrFunc(f) }))),
    dd('Logiczne', 'Liczenie warunkowe', () => [{ t: 'LICZ.JEŻELI', f: () => xrFunc('LICZ.JEŻELI') }]), dd('Tekstowe', 'Zmiana tekstu w zaznaczeniu', () => ['LITERY.WIELKIE', 'LITERY.MAŁE', 'Z.WIELKIEJ.LITERY', 'USUŃ.ZBĘDNE.ODSTĘPY'].map(f => ({ t: f, f: () => xrFunc(f) }))),
    dd('Data i godzina', 'Wstaw datę / godzinę', () => [{ t: 'DZIŚ', k: 'Ctrl+;', f: () => xrFunc('DZIŚ') }, { t: 'TERAZ', f: () => xrFunc('TERAZ') }]), dd('Matem. i tryg.', 'Statystyka zaznaczenia', () => ['SUMA', 'ŚREDNIA', 'MIN', 'MAX', 'ILE.NIEPUSTYCH'].map(f => ({ t: f, f: () => xrFunc(f) })))), sep(),
    grp('Nazwy zdefiniowane', B('Menedżer nazw', 'Lista nazw – przejdź / usuń', xaNames), B('Definiuj nazwę', 'Nazwa dla zaznaczenia', xaDefineName)), sep(),
    grp('Inspekcja formuł', B('Śledź poprzedniki', 'Pokaż komórki, z których liczy formuła', () => xfTracePrec()), B('Śledź zależności', 'Pokaż formuły, które korzystają z tej komórki', () => xfTraceDep()), B('Usuń strzałki', 'Schowaj zaznaczenia śledzenia', () => xfClearHl('btn')), B('Pokaż formuły', 'Formuły zamiast wyników w komórkach (Ctrl+`)', () => xfShowToggle()), B('Lista formuł', 'Wszystkie formuły tej zakładki', () => xfListAll()), B('⚠ Sprawdzanie błędów', 'Kontrola – konflikty, braki (F8)', () => toggleSide(true)), B('Pokaż wszystko', 'Statystyka zaznaczenia', xrAutoSum)), sep(),
    grp('Obliczanie', dd('Opcje obliczania', 'Automatycznie albo ręcznie (Shift+F9)', () => [{ t: (S.settings.xfManual ? '' : '✓ ') + 'Automatyczne', f: () => xfManual(false) }, { t: (S.settings.xfManual ? '✓ ' : '') + 'Ręczne (przelicz Shift+F9)', f: () => xfManual(true) }]), B('Oblicz teraz', 'Przelicz formuły (Shift+F9)', () => xfRecalcForceIn())), sep(),
    grp('Obliczanie', B('⟳ Oblicz teraz', 'Przelicz km, przeglądy, liczniki', xrRecalc)));
  const dat = pane('dat', grp('Dane zewnętrzne', B('📥 Z pliku (Excel / PDF / tekst)', 'Wczytaj rozkład / obiegi', () => showView('rozklad')), B('⟳ Odśwież wszystko', 'Przelicz i odśwież', xrRecalc)), sep(),
    grp('Sortowanie i filtrowanie', B('A→Z', 'Sortuj rosnąco', () => xaSort(1)), B('Z→A', 'Sortuj malejąco', () => xaSort(-1)), B('Sortuj…', 'Sortowanie niestandardowe', xaSortCustom), B('⏷ Filtruj', 'Autofiltr', () => xfToggle()), B('Wyczyść', 'Wyczyść filtry', () => xaFilterClear(true)), B('Zastosuj ponownie', 'Odśwież filtr', xaReapply), dd('Zaawansowane', 'Filtr wg wartości / koloru', () => [{ t: 'Wg wartości zaznaczonej komórki', f: () => xaFilterBy('val') }, { t: 'Wg koloru komórki', f: () => xaFilterBy('bg') }, { t: 'Wg koloru czcionki', f: () => xaFilterBy('fc') }])), sep(),
    grp('Narzędzia danych', B('Tekst jako kolumny', 'Rozdziel np. „1450+1250” na kolumny', xrTextToCols), B('Usuń duplikaty', 'Usuń powtórzenia w zaznaczeniu', xrDedupe), B('Poprawność danych', 'Dozwolone wpisy w kolumnie', xrValidation), B('Konsoliduj', 'Zsumuj zaznaczenia z kilku zakładek wg etykiety (np. km obiegów D + C)', xrConsolidate)), sep(),
    grp('Konspekt', B('Suma częściowa', 'Zaznacz kolumny: pierwsza = grupa (np. Obieg), ostatnia = liczby (np. KM) – suma dla każdej grupy', xrSubtotal)));
  const rev = pane('rev', grp('Sprawdzanie', B('ABC Pisownia', 'Sprawdzanie pisowni przy wpisywaniu – włącz / wyłącz', xrSpell), B('🔍 Poszukaj', 'Szukaj w programie (Ctrl+F)', () => xrFind('find'))), sep(),
    grp('Komentarze', B('📝 Nowy komentarz', 'Shift+F2', () => fmtNote()), B('Usuń', 'Usuń komentarz', () => fmtNote(true)), B('◀ Poprzedni', 'Poprzedni komentarz', () => xrNoteGo(-1)), B('Następny ▶', 'Następny komentarz', () => xrNoteGo(1)), B('Pokaż wszystkie komentarze', 'Lista komentarzy zakładki', xrNotesAll)), sep(),
    grp('Zmiany', B('🔒 Chroń arkusz', 'Zablokuj zmiany w tej zakładce, opcjonalnie hasłem (ponowny klik odblokowuje)', () => protDlg(curTabKey())), B('🔒 Chroń skoroszyt', 'Chroń wszystkie arkusze miesiąca', () => xpProtAll(true)), B('🔓 Nie chroń skoroszytu', 'Zdejmij ochronę ze wszystkich arkuszy miesiąca', () => xpProtAll(false)), B('● Udostępnij skoroszyt', 'Praca na żywo – link dla innych dyspozytorów', () => typeof showLive === 'function' && showLive()), B('Śledź zmiany', 'Ostatnie zmiany', xrLog)));
  const view = pane('view', grp('Widoki skoroszytu', B('Normalny', 'Widok normalny', () => { XA.refresh(); }), B('Układ strony', 'Podgląd wydruku', xrPreview), B('⛶ Pełny ekran', 'Pełny ekran (Esc – wyjście)', xrFull)), sep(),
    grp('Pokazywanie', B('Linie siatki', 'Pokaż / ukryj', xrGridlines), B('Pasek formuły', 'Pokaż / ukryj pasek fx', xrFxBar)), sep(),
    grp('Powiększenie', B('🔍 Powiększenie', 'Wybierz %', xrZoom), B('100%', 'Powiększenie 100%', () => xrZoomSet(1)), B('Powiększ do zaznaczenia', 'Dopasuj do zaznaczenia', xrZoomSel)), sep(),
    grp('Okno', B('Nowe okno', 'Otwórz program w drugim oknie (zmiany rób w jednym)', () => window.open(location.href, '_blank')), B('Zablokuj okienka', 'Zablokuj kolumny do bieżącej (arkusze) – ponowny klik odblokowuje', xrFreeze), B('Ukryj', 'Ukryj bieżącą zakładkę', () => tabHide(curTabKey())), B('Odkryj', 'Odkryj ukrytą zakładkę', () => tabUnhideMenu(curTabKey(), 300, 160)), B('💾 Zapisz obszar roboczy', 'Kopia całego programu do pliku', () => backupSave()), B('Przełącz okna', 'Lista zakładek', xrSwitch)), sep(),
    grp('Makra', B('Makra', 'Ostatnie czynności, F4 – powtórz', xrMacros)));
  const T = [['home', 'Narzędzia główne'], ['ins', 'Wstawianie'], ['lay', 'Układ strony'], ['fx', 'Formuły'], ['dat', 'Dane'], ['rev', 'Recenzja'], ['view', 'Widok']];
  const tabs = h('div', { class: 'xrtabs' }, ...T.map(([k, t]) => h('button', { class: 'xrtab' + (k === XR.tab ? ' on' : ''), 'data-t': k, onmousedown: e => e.preventDefault(), onclick: () => xrShow(k) }, t)));
  tabs.prepend(h('button', { class: 'xrtab xrfile', title: 'Plik – zapisz, otwórz, informacje, drukuj, udostępnij, opcje', onmousedown: e => e.preventDefault(), onclick: () => xpOpen() }, 'Plik'));
  bar.append(tabs, home, ins, lay, fx, dat, rev, view); xrShow(S.settings.xrTab || 'home');
  document.body.classList.toggle('xnogrid', !!S.settings.nogrid); if (S.settings.nofx) { const b = $('#fxBar'); if (b) b.style.display = 'none'; }
}
function xrShow(k) { XR.tab = k; S.settings.xrTab = k; const bar = $('#fmtBar'); if (!bar) return; bar.querySelectorAll('.xrtab').forEach(b => b.classList.toggle('on', b.dataset.t === k)); bar.querySelectorAll('.xrpane').forEach(p => p.classList.toggle('on', p.dataset.p === k)); }
(function () { const o = fmtInit; fmtInit = function () { const bar = $('#fmtBar'); const fresh = bar && !bar.dataset.ok; const r = o.apply(this, arguments); if (fresh) { try { const B = (html, title, f, cls = '') => h('button', { class: 'btn sm fb ' + cls, title, html, onmousedown: e => e.preventDefault(), onclick: f }); xrBuild(bar, B); } catch (e) { console.warn('wstążka Excel', e); } } return r; }; })();

// Ctrl+G / pole adresu: zdefiniowana nazwa przenosi do zakresu
(function () { const o = uiPrompt; uiPrompt = async function (msg) { const v = await o.apply(this, arguments); if (typeof msg === 'string' && /^Przejdź do/.test(msg) && v && S.names && S.names[String(v).trim().toUpperCase().replace(/\s+/g, '_')]) { xaGotoName(v); return null; } return v; }; })();
// „Wyłącz filtr” w nagłówku zdejmuje też filtr wg koloru
(function () { const o = ssFilterOff; ssFilterOff = function (sh) { try { if (XAF.s) delete XAF.s[ssKind(sh)]; } catch (e) { } return o.apply(this, arguments); }; })();

/* ---------- „Wyświetl kod”: zastosowanie zmian ---------- */
function tabCodeApply(key, val, old) {
  if (val === old) return true; if (protOn(key)) { toast('🔒 Arkusz chroniony', 'warn'); return false; }
  let d; try { d = JSON.parse(val); } catch (e) { toast('Błąd w kodzie: ' + e.message, 'warn'); return false; }
  const k0 = key[0], id = key.slice(2); const lbl = 'Wyświetl kod – zmiana ' + tabTitle(key);
  if (k0 === 'p') { if (!d || !Array.isArray(d.obiegi) || d.id !== id || !d.from || !d.to || !d.cal || !d.name || !d.cells || typeof d.cells !== 'object' || d.obiegi.some(o => !o || !o.id) || d.obiegi.some(o => !o || !Array.isArray(o.rows) || o.rows.some(r => !r || !r.uid))) { toast('Kod Pracy musi zawierać „id”, „from”, „to” i „obiegi” z kursami (uid)', 'warn'); return false; } return tabUndoable(lbl, () => { const i = S.prace.findIndex(x => x.id === id); if (i >= 0) S.prace[i] = d; }) !== false; }
  if (k0 === 'f') { if (!Array.isArray(d) || d.some(f => !f || typeof f !== 'object' || !String(f.date || '').startsWith(id))) { toast('Kod PALIWA musi być listą wpisów z datą z tego miesiąca', 'warn'); return false; } return tabUndoable(lbl, () => { S.fuel = (S.fuel || []).filter(f => !String(f.date).startsWith(id)).concat(d); }) !== false; }
  if (k0 === 'k') { if (!d || typeof d !== 'object') return false; return tabUndoable(lbl, () => { S.pkph = { ...(S.pkph || {}), [id]: d }; }) !== false; }
  if (typeof LIVE !== 'undefined' && LIVE.mode === 'view') { liveRoWarn(); return false; }
  const box = k0 === 'y' ? 'sytu' : k0 === 'l' ? 'lk' : k0 === 'o' ? 'ozn' : k0 === 'q' ? 'par' : null; if (!box || !d || typeof d !== 'object' || ((k0 === 'o' || k0 === 'q') && !Array.isArray(d))) { toast('Nieprawidłowy kod tej zakładki', 'warn'); return false; }
  const get = () => k0 === 'o' ? S.ozn : k0 === 'q' ? S.par : (S[box] || {})[id], put = v => { if (k0 === 'o' || k0 === 'q') { const kk = k0 === 'o' ? 'ozn' : 'par'; if (v == null) delete S[kk]; else S[kk] = v; } else { const B = { ...(S[box] || {}) }; if (v == null) delete B[id]; else B[id] = v; S[box] = B; } MECH.invalidate(); renderAll(); save(); };
  const prev = JSON.parse(JSON.stringify(get() == null ? null : get())); try { put(d); } catch (e) { try { put(prev); } catch (e2) { } toast('Nie można zastosować: ' + e.message, 'warn'); return false; }
  undoStack.push({ label: lbl, custom: true, undo: () => put(prev), redo: () => put(d) }); redoStack.length = 0; toast('Zastosowano zmiany (Ctrl+Z cofa)', 'ok'); return true;
}
/* ---------- ochrona całego skoroszytu (miesiąca) ---------- */
async function xpProtAll(on) {
  const keys = sheetTabs().map(t => t.key);
  if (on) { const pw = await uiPrompt('Chroń skoroszyt – wszystkie arkusze miesiąca.\nHasło (opcjonalne – puste = bez hasła):', ''); if (pw == null) return; for (const k of keys) if (!protOn(k)) protToggle(k, pw); toast(`🔒 Chronione arkusze: ${keys.length}`, 'ok'); }
  else { const P = S.prot || {}; const hk = keys.filter(k => P[k] && P[k].h); let pw = ''; if (hk.length) { pw = await uiPrompt('Nie chroń skoroszytu – podaj hasło:', ''); if (pw == null) return; } let n = 0, bad = 0; for (const k of keys) { const c = (S.prot || {})[k]; if (!c) continue; if (c.h && c.h !== xpHash(pw)) { bad++; continue; } protToggle(k); n++; } toast(bad ? `Odblokowano ${n}, ${bad} z innym hasłem zostało` : `🔓 Odblokowano arkusze: ${n}`, bad ? 'warn' : 'ok'); }
  xpRefresh();
}
/* ---------- drukowanie wszystkich arkuszy miesiąca ---------- */
const XP = { all: false, sec: 'info', ov: null };
function xpPrintAll() { XP.view0 = S.view; if (S.view !== 'grid') showView('grid'); XP.all = true; printView(); }
(function () { const o = VIEW_PRINT.grid; VIEW_PRINT.grid = function (pr) { if (!(XP.all || XA.allTabs)) return o(pr); XP.all = false; XP.printing = true; XP.lastAll = true; const cur = curTabKey(), view = XP.view0 || S.view; XP.view0 = null; const keys = sheetTabs().map(t => t.key); try {
  for (const k of keys) { try { openTab(k); const d = document.createElement('div'); d.className = 'prnpage'; d.style.breakAfter = 'page'; o(d); pr.append(d); } catch (e) { console.warn('print', k, e); } }
  } finally { try { openTab(cur); if (view !== S.view) showView(view); } catch (e) { } XP.printing = false; } }; })();
addEventListener('afterprint', () => { XP.lastAll = false; S.settings.lastPrint = Date.now(); try { save(); } catch (e) { } if (XA.allTabs) { XA.allTabs = false; renderSheetTabs(); } });
/* ---------- ostatnio używane ---------- */
(function () { const o = openTab; openTab = function (key) { const r = o.apply(this, arguments); try { if (key && !XP.printing) { const L = (S.settings.recent || []).filter(k => k !== key); L.unshift(key); S.settings.recent = L.slice(0, 15); } } catch (e) { } return r; }; })();
(function () { const o = save; save = function () { XP.saved = Date.now(); return o.apply(this, arguments); }; })();
/* ---------- PLIK (jak w Excelu: Zapisz … Zakończ), w naszym wyglądzie ---------- */
function xpSetBtn(txt) { showView('ust'); setTimeout(() => { const b = [...document.querySelectorAll('#v-ust button, #v-ust label')].find(x => x.textContent.includes(txt)); if (b) b.click(); else toast('Nie znaleziono: ' + txt, 'warn'); }, 60); }
function xpClose() { if (XP.ov) { XP.ov.remove(); XP.ov = null; } }
function xpRefresh() { if (XP.ov) xpOpen(XP.sec); }
function xpSize(n) { return n > 1048576 ? (n / 1048576).toFixed(2).replace('.', ',') + ' MB' : Math.round(n / 1024) + ' KB'; }
function xpWhen(t) { if (!t) return 'Nigdy'; const d = new Date(t), n = new Date(); const hm = d.toTimeString().slice(0, 5); return d.toDateString() === n.toDateString() ? 'Dzisiaj, ' + hm : d.toLocaleDateString('pl-PL') + ' ' + hm; }
function xpOpen(sec) {
  sec = sec || 'info'; XP.sec = sec; xpClose(); try { closeContext(); } catch (e) { }
  const go = f => () => { xpClose(); f(); };
  const big = (ic, t, d, f) => h('div', { class: 'xpbig', onclick: f }, h('div', { class: 'xpic' }, ic), h('div', {}, h('b', {}, t), h('div', { class: 'xpd' }, d)));
  const key = curTabKey(), title = tabTitle(key), mon = curMonth();
  const SEC = {
    info: () => { const P = S.prot || {}; const keys = sheetTabs().map(t => t.key); const np = keys.filter(k => P[k]).length; let size = 0; try { size = JSON.stringify(S).length; } catch (e) { }
      const nOb = S.prace.filter(p => monthOfKey('p:' + p.id) === mon).reduce((a, p) => a + (p.obiegi || []).length, 0);
      return [h('h2', {}, `Informacje o skoroszycie ${String(mon || '').replace('-', '.')} – ${title}`),
        h('div', { class: 'xpcols' }, h('div', { class: 'xpl' },
          h('div', { class: 'xpsec' }, big('🔒', 'Chroń skoroszyt ▾', 'Uprawnienia', e => { const b = e.currentTarget.getBoundingClientRect(); showContext(b.left, b.bottom, [{ t: '🔒 Chroń bieżący arkusz…', f: () => protDlg(key) }, { t: '🔒 Chroń wszystkie arkusze miesiąca…', f: () => xpProtAll(true) }, { t: '🔓 Nie chroń skoroszytu…', f: () => xpProtAll(false) }]); }), h('div', {}, h('b', {}, 'Uprawnienia'), h('div', { class: 'xpd' }, np ? `Chronione arkusze: ${np} z ${keys.length} (🔒 na zakładce). Zmiany w nich są zablokowane.` : 'Każdy może otwierać, kopiować i zmieniać dowolną część tego skoroszytu.'))),
          h('div', { class: 'xpsec' }, big('🔍', 'Wyszukaj problemy ▾', 'Przygotuj do udostępniania', e => { const b = e.currentTarget.getBoundingClientRect(); showContext(b.left, b.bottom, [{ t: '⚠ Kontrola błędów (F8)', f: go(() => { showView('grid'); toggleSide(true); }) }, { t: '📝 Wszystkie komentarze', f: go(xrNotesAll) }]); }), h('div', {}, h('b', {}, 'Przygotuj do udostępniania'), h('div', { class: 'xpd' }, 'Przed udostępnieniem (link „na żywo”, plik Excel) sprawdź Kontrolę – braki obsady, przeglądy, kolizje pojazdów.'))),
          h('div', { class: 'xpsec' }, big('🕘', 'Zarządzaj wersjami ▾', 'Wersje', go(showBackups)), h('div', {}, h('b', {}, 'Wersje'), h('div', { class: 'xpd' }, 'Program sam zapisuje kopie (autozapis). Kliknij, aby zobaczyć listę wersji i przywrócić wybraną.')))),
        h('div', { class: 'xpr' }, h('b', {}, 'Właściwości'), h('table', { class: 'xpprop' }, ...[['Rozmiar', xpSize(size)], ['Tytuł', title], ['Miesiąc', mon || '–'], ['Arkusze', String(keys.length)], ['Obiegi', String(nOb)], ['Ostatnio modyfikowany', xpWhen(XP.saved)], ['Ostatnio drukowany', xpWhen(S.settings.lastPrint)], ['Autor', 'Dyspozytor trakcji PRS Gdynia'], ['Zapis', 'w tej przeglądarce (automatycznie)']].map(([a, b]) => h('tr', {}, h('td', {}, a), h('td', {}, b))))))]; },
    recent: () => { const all = new Set(sheetTabsAll().map(t => t.key)); const L = (S.settings.recent || []).filter(k => all.has(k)); return [h('h2', {}, 'Ostatnio używane arkusze'), L.length ? h('div', { class: 'xplist' }, ...L.map(k => h('div', { class: 'xpit', onclick: go(() => { const m = monthOfKey(k); if (m && typeof selectMonth === 'function' && m !== curMonth()) selectMonth(m); showView('grid'); openTab(k); }) }, '📄 ' + tabTitle(k)))) : h('div', { class: 'xpd' }, 'Brak – otwórz jakąś zakładkę.'), h('h2', {}, 'Miesiące'), h('div', { class: 'xplist' }, ...months().slice().reverse().map(m => h('div', { class: 'xpit', onclick: go(() => { showView('grid'); selectMonth(m); }) }, '📅 ' + m)))]; },
    new: () => [h('h2', {}, 'Nowe'), h('div', { class: 'xpgrid' }, big('📄', 'Nowy arkusz…', 'Praca, PALIWO, PK+PH, Sytuacja, Liczniki', go(() => tabInsertDlg(key))), big('📅', 'Praca na następny miesiąc', 'Zakładki D/C na kolejny miesiąc', go(monthNow)), big('🚆', 'Nowy dzień sytuacji', 'Kopiuje poprzedni dzień', go(() => { showView('grid'); sytuNew(); })), big('🔢', 'Nowe liczniki', 'Kolejny dzień liczników', go(() => { showView('grid'); lkNew(); })), big('📥', 'Nowy rozkład / obiegi', 'Import z pliku (Excel, PDF)', go(() => showView('rozklad'))))],
    print: () => { const pr = S.settings.prn || {}; return [h('h2', {}, 'Drukuj'), h('div', { class: 'xpgrid' }, big('🖨', 'Drukuj', `Bieżący arkusz: ${title}`, go(() => { showView('grid'); printView(); })), big('📚', 'Drukuj wszystkie arkusze', `Cały miesiąc ${mon} – każdy arkusz na nowej stronie`, go(xpPrintAll)), big('👁', 'Podgląd wydruku', 'Jak będzie wyglądać strona', go(xrPreview)), big('⚙', 'Ustawienia strony', `Orientacja: ${pr.or === 'portrait' ? 'pionowa' : 'pozioma'} · marginesy: ${pr.mar || 'normalne'} · ${pr.fit ? 'dopasuj do strony' : 'bez skalowania'}`, go(() => { if (!S.settings.fmtHide && $('#fmtBar').style.display !== 'none') xrShow('lay'); else { fmtToggleBar(true); xrShow('lay'); } })), big('📄', 'Zapisz jako PDF', 'W oknie drukowania wybierz „Zapisz jako PDF”', go(() => { showView('grid'); printView(); })))]; },
    send: () => [h('h2', {}, 'Zapisz i wyślij'), h('div', { class: 'xpgrid' }, big('●', 'Udostępnij na żywo', 'Link dla innych dyspozytorów (tylko w firmie)', go(() => showLive())), big('💾', 'Zapisz do Excela (.xlsx)', 'Plik do wysłania e-mailem', go(exportExcel)), big('📄', 'Utwórz dokument PDF', 'Drukuj → Zapisz jako PDF', go(() => { showView('grid'); printView(); })), big('✉', 'Wyślij e-mailem', 'Otwiera pocztę – dołącz zapisany plik Excel/PDF', go(() => { location.href = 'mailto:?subject=' + encodeURIComponent(`Praca PRS Gdynia ${mon}`) + '&body=' + encodeURIComponent('W załączniku plik z programu Dyspozytor Trakcji.'); })))],
    help: () => [h('h2', {}, 'Pomoc'), h('div', { class: 'xpgrid' }, big('📖', 'Samouczek', 'Instrukcja krok po kroku z „Pokaż mi”', go(() => tutOpen())), big('❓', 'Pomoc i skróty', 'Skróty klawiszowe (F1)', go(showHelp)), big('⚙', 'Opcje', 'Ustawienia programu', go(() => showView('ust')))), h('div', { class: 'xpd', style: 'margin-top:14px' }, 'Dyspozytor Trakcji PRS Gdynia – program w przeglądarce; dane zapisują się automatycznie na tym komputerze.')],
    saveas: () => [h('h2', {}, 'Zapisz jako'), h('div', { class: 'xpgrid' }, big('💾', 'Skoroszyt Excel (.xlsx)', 'Bieżący miesiąc, wszystkie arkusze Pracy', go(exportExcel)), big('🚆', 'Sytuacja taborowa – cały miesiąc', 'Excel z sytuacją każdego dnia', go(() => typeof sytuExport === 'function' ? sytuExport(mon) : exportExcel())), big('📄', 'PDF', 'Drukuj → Zapisz jako PDF', go(() => { showView('grid'); printView(); })), big('🗂', 'Kopia całej pracy (.json)', 'Wszystkie miesiące – do przeniesienia na inny komputer', go(() => xpSetBtn('Zapisz kopię do pliku'))))],
    open: () => [h('h2', {}, 'Otwórz'), h('div', { class: 'xpgrid' }, big('📂', 'Kopia z pliku (.json)', 'Przywraca całą pracę zapisaną wcześniej', go(() => xpSetBtn('Wczytaj kopię z pliku'))), big('📥', 'Rozkład / obiegi', 'Excel lub PDF z obiegami – Rozkład / import', go(() => showView('rozklad'))), big('🕘', 'Kopie zapasowe (wersje)', 'Autozapis – przywróć wcześniejszy stan', go(showBackups)))]
  };
  const items = [['save', '💾 Zapisz'], ['saveas', '💾 Zapisz jako'], ['open', '📂 Otwórz'], ['close', '✖ Zamknij'], ['-'], ['info', 'Informacje'], ['recent', 'Ostatnio używane'], ['new', 'Nowe'], ['print', 'Drukuj'], ['send', 'Zapisz i wyślij'], ['help', 'Pomoc'], ['-'], ['opt', '⚙ Opcje'], ['exit', '⏻ Zakończ']];
  const act = { save: () => { try { save(true); } catch (e) { } toast('💾 Zapisano (automatyczna kopia w przeglądarce). Plik: Zapisz jako → Excel / kopia .json', 'ok'); xpClose(); },
    close: () => { xpClose(); showView('grid'); if (!S.settings.fmtHide) fmtToggleBar(false); },
    opt: go(() => showView('ust')),
    exit: async () => { try { save(); } catch (e) { } xpClose(); if (await uiConfirm('Zakończyć pracę? Wszystko jest zapisane w tej przeglądarce.')) { window.close(); setTimeout(() => toast('Przeglądarka nie pozwala zamknąć karty z programu – zamknij ją sam (Ctrl+W). Wszystko jest zapisane.', 'ok'), 300); } } };
  const left = h('div', { class: 'xpleft' }, h('div', { class: 'xpback', onclick: xpClose, title: 'Wróć (Esc)' }, '◀ Plik'), ...items.map(([k, t]) => k === '-' ? h('div', { class: 'xpsep' }) : h('div', { class: 'xpitem' + (k === sec ? ' on' : ''), 'data-k': k, onclick: () => act[k] ? act[k]() : xpOpen(k) }, t)));
  const right = h('div', { class: 'xpmain' }, ...(SEC[sec] ? SEC[sec]() : SEC.info()));
  const ov = h('div', { class: 'xpov', tabindex: '-1' }, left, right); ov.addEventListener('keydown', e => { e.stopPropagation(); if (e.key === 'Escape') xpClose(); });
  document.body.append(ov); XP.ov = ov; ov.focus();
}

// po menu kontekstowym w nakładce Plik – fokus wraca do nakładki, nie do arkusza
(function () { const o = gridFocus; gridFocus = function () { if (XP.ov) { XP.ov.focus(); return; } return o.apply(this, arguments); }; })();

/* ====== Scalanie komórek, formaty liczb, wcięcia, obrót tekstu (Narzędzia główne) ====== */
function xmMerge(mode) { // 'center' | 'across' | 'cells' | 'un'
  if (xaRo()) return; const R = { ...XA.rect() };
  for (let k = 0; k < 4; k++) { let grow = false; for (let r = R.r0; r <= R.r1; r++) for (let c = R.c0; c <= R.c1; c++) { const f = XA.fmt(r, c); if (Array.isArray(f.mg)) { const r1 = r + (+f.mg[0] || 1) - 1, c1 = c + (+f.mg[1] || 1) - 1; if (r1 > R.r1) { R.r1 = Math.min(r1, XA.nR() - 1); grow = true; } if (c1 > R.c1) { R.c1 = Math.min(c1, XA.nC() - 1); grow = true; } } else if (f.mgc && mode === 'un') { for (let rr = r; rr >= 0 && r - rr < 400; rr--) { let hit = false; for (let cc = c; cc >= 0 && c - cc < 100; cc--) { const g = XA.fmt(rr, cc); if (Array.isArray(g.mg) && rr + g.mg[0] - 1 >= r && cc + g.mg[1] - 1 >= c) { if (rr < R.r0) { R.r0 = rr; grow = true; } if (cc < R.c0) { R.c0 = cc; grow = true; } hit = true; break; } } if (hit) break; } } } if (!grow) break; }
  if (mode !== 'un') { const sh = XA.sh(); let why = ''; const ob0 = !sh && XA.row(R.r0) && XA.row(R.r0).ob;
    for (let r = R.r0; r <= R.r1 && !why; r++) { const row = XA.row(r); if (!sh && row && row.ob !== ob0) why = 'zaznaczenie obejmuje różne obiegi'; for (let c = R.c0; c <= R.c1 && !why; c++) if (!XA.fkey(r, c)) why = 'w zaznaczeniu są wiersze sum / pomocnicze'; }
    if (!why && !sh) { const fz = new Set(); for (let c = R.c0; c <= R.c1; c++) fz.add(!!(G.cols[c] && G.cols[c].fz)); if (fz.size > 1) why = 'zaznaczenie łączy kolumny zablokowane z resztą'; }
    if (why) { toast('Nie można scalić: ' + why, 'warn'); return; } }
  XA.select(R.r0, R.c0, R.r1, R.c1); const h = R.r1 - R.r0 + 1, w = R.c1 - R.c0 + 1;
  if (mode !== 'un' && h === 1 && w === 1) { toast('Zaznacz co najmniej 2 komórki do scalenia', 'warn'); return; }
  if (mode !== 'un') { let lost = 0; for (let r = R.r0; r <= R.r1; r++) for (let c = R.c0; c <= R.c1; c++) { if (mode === 'across' ? c === R.c0 : (r === R.r0 && c === R.c0)) continue; if (XA.txt(r, c)) lost++; } if (lost) toast(`Scalenie zachowuje tylko wartość z lewej górnej komórki – pozostałe (${lost}) są ukryte, nie skasowane (Rozdziel komórki je pokaże)`, 'warn'); }
  const lbl = { center: 'Scal i wyśrodkuj', across: 'Scal wszystko w poziomie', cells: 'Scal komórki', un: 'Rozdziel komórki' }[mode];
  fmtApply(lbl, (o, pos) => { delete o.mg; delete o.mgc; if (mode === 'un' || !pos) return o; const [r, c] = pos;
    if (mode === 'across') { if (c === R.c0) { if (w > 1) o.mg = [1, w]; } else o.mgc = 1; return o; }
    if (r === R.r0 && c === R.c0) { o.mg = [h, w]; if (mode === 'center') { o.al = 'center'; o.va = 'middle'; } } else o.mgc = 1; return o; });
}
function xmNum(nf) { fmtApply('Format liczby', o => { if (nf === 'gen') { delete o.nf; delete o.dp; } else { o.nf = nf; if (nf === 'pct' && o.dp == null) o.dp = 0; if ((nf === 'd2' || nf === 'cur') && o.dp == null) o.dp = 2; } return o; }); }
function xmDec(d) { fmtApply(d > 0 ? 'Zwiększ dziesiętne' : 'Zmniejsz dziesiętne', o => { const cur = o.dp == null ? 0 : +o.dp; o.dp = Math.max(0, Math.min(6, cur + d)); if (!o.nf) o.nf = 'num'; return o; }); }
function xmIndent(d) { fmtApply(d > 0 ? 'Zwiększ wcięcie' : 'Zmniejsz wcięcie', o => { const n = Math.max(0, Math.min(15, (+o.in || 0) + d)); if (n) { o.in = n; if (!o.al) o.al = 'left'; } else delete o.in; return o; }); }
function xmRot(v) { fmtApply('Orientacja tekstu', o => { if (v) o.rot = v; else delete o.rot; return o; }); }
const XM_NF = {};
function xmFmtNum(t, nf, dp) { // wyświetlanie liczby wg formatu (wartość w komórce się nie zmienia)
  const s = String(t).trim(); if (!/^[-+]?(0|[1-9]\d*)([.,]\d+)?%?$/.test(s)) return null; let v = parseFloat(s.replace(/\s/g, '').replace(',', '.').replace('%', '')); if (s.endsWith('%')) v /= 100; if (!isFinite(v)) return null;
  const d = Math.max(0, Math.min(10, (dp === 'x' ? (nf === 'pct' ? 0 : (String(v).split('.')[1] || '').length) : +dp) | 0));
  const key = nf + '|' + d; const NF = XM_NF[key] || (XM_NF[key] = new Intl.NumberFormat('pl-PL', { minimumFractionDigits: d, maximumFractionDigits: d, useGrouping: nf === 'th' || nf === 'cur' || nf === 'd2' ? 'always' : false })); const fx = x => NF.format(x);
  if (nf === 'pct') return fx(v * 100) + '%'; if (nf === 'cur') return fx(v) + ' zł'; if (nf === 'txt') return null; return fx(v);
}
function xmPost(root) { // po narysowaniu: scalenia (rowspan/colspan), formaty liczb, podziały stron, tło
  if (!root) return;
  root.querySelectorAll('td.fmtmg').forEach(td => { const m = /mg-(\d+)-(\d+)/.exec(td.className); if (m) { td.rowSpan = Math.min(+m[1], 400); td.colSpan = Math.min(+m[2], 100); } });
  root.querySelectorAll('td.fmtnf').forEach(td => { try { if (td.querySelector('input,textarea,.editor')) return; const m = /nf-(\w+)-(\w+)/.exec(td.className); if (!m) return; const tn = [...td.childNodes].find(n => n.nodeType === 3 && n.textContent.trim()); if (!tn) return; const r = xmFmtNum(tn.textContent, m[1], m[2]); if (r != null) tn.textContent = r; } catch (e) { } });
  const BR = ((S.settings.pgbr || {})[curTabKey()]) || []; root.querySelectorAll('tr.xpgbr').forEach(tr => tr.classList.remove('xpgbr'));
  if (BR.length) { const set = new Set(BR); const sh = XA.sh(); root.querySelectorAll('tr').forEach(tr => { const td = tr.querySelector('td[data-r]'); if (!td) return; const id = xmRowId(+td.dataset.r, sh); if (id != null && set.has(id)) tr.classList.add('xpgbr'); }); }
  xmBgApply();
}
(function () { const o = renderGrid; renderGrid = function () { const r = o.apply(this, arguments); try { xmPost($('#gridwrap')); } catch (e) { } return r; }; })();
(function () { const P = SimpleSheet.prototype, o = P.render; P.render = function () { const r = o.apply(this, arguments); try { xmPost(this.wrap); } catch (e) { } return r; }; })();
/* ====== Układ strony: podziały stron ====== */
function xmRowId(r, sh) { sh = sh === undefined ? XA.sh() : sh; const row = sh ? sh.rows[r] : G.rows[r]; if (!row) return null; const id = row.r ? row.r.uid : (row.id ?? row.uid ?? row.key ?? (sh ? sh.cfg.rows().indexOf(row) : r)); return id == null ? null : String(id); }
function xmBreak(how) { if (xaRo()) return; const k = curTabKey(); const all = { ...(S.settings.pgbr || {}) }; const old = JSON.stringify(all[k] || []); let L = [...(all[k] || [])];
  if (how === 'ins') { const id = xmRowId(XA.cur().r); if (!id) return; if (L.includes(id)) { toast('Tu już jest podział strony', 'ok'); return; } L.push(id); }
  else if (how === 'del') { const id = xmRowId(XA.cur().r); L = L.filter(x => x !== id); }
  else L = [];
  const put = arr => { const A = { ...(S.settings.pgbr || {}) }; if (arr.length) A[k] = arr; else delete A[k]; S.settings.pgbr = A; save(); XA.refresh(); };
  const prev = JSON.parse(old); put(L); undoStack.push({ label: 'Podział strony', custom: true, undo: () => put(prev), redo: () => put(L) }); redoStack.length = 0;
  toast(how === 'ins' ? 'Wstawiono podział strony nad bieżącym wierszem (linia przerywana; na wydruku nowa strona)' : how === 'del' ? 'Usunięto podział strony' : 'Zresetowano wszystkie podziały stron', 'ok'); }
function xmBreakView() { if (typeof LIVE !== 'undefined' && LIVE.mode === 'view') return; S.settings.pgview = !S.settings.pgview; document.body.classList.toggle('xpgview', !!S.settings.pgview); save(); toast(S.settings.pgview ? 'Podgląd podziału stron: włączony' : 'Widok normalny', 'ok'); }
/* ====== Układ strony: tło arkusza ====== */
function xmBgApply() { const B = S.settings.sheetBg || {}, k = curTabKey(), url = B[k]; for (const w of [$('#gridwrap'), SimpleSheet.active && SimpleSheet.active.wrap]) { if (!w) continue; const mine = k.startsWith('p:') ? w.id === 'gridwrap' : w.id !== 'gridwrap'; if (!mine) { w.classList.remove('xbg'); w.style.backgroundImage = ''; continue; } if (!w) continue; w.classList.toggle('xbg', !!url); w.style.backgroundImage = url ? `url("${url}")` : ''; } }
function xmBg(del) { const k = curTabKey(); if (xaRo()) return;
  const put = v => { const B = { ...(S.settings.sheetBg || {}) }; if (v) B[k] = v; else delete B[k]; S.settings.sheetBg = B; try { save(); } catch (e) { } xmBgApply(); };
  const old = (S.settings.sheetBg || {})[k] || null;
  if (del) { put(null); undoStack.push({ label: 'Usuń tło', custom: true, undo: () => put(old), redo: () => put(null) }); redoStack.length = 0; toast('Usunięto tło arkusza', 'ok'); return; }
  const inp = h('input', { type: 'file', accept: 'image/*', style: 'display:none' }); document.body.append(inp);
  inp.onchange = () => { const f = inp.files && inp.files[0]; inp.remove(); if (!f) return; const rd = new FileReader(); rd.onload = () => { const im = new Image(); im.onload = () => { const sc = Math.min(1, 1100 / Math.max(im.width, im.height)); const cv = document.createElement('canvas'); cv.width = Math.round(im.width * sc); cv.height = Math.round(im.height * sc); const cx = cv.getContext('2d'); cx.fillStyle = '#fff'; cx.fillRect(0, 0, cv.width, cv.height); cx.drawImage(im, 0, 0, cv.width, cv.height); const url = cv.toDataURL('image/jpeg', .65); if (url.length > 400000) { toast('Obraz jest za duży – wybierz mniejszy', 'warn'); return; } put(url); undoStack.push({ label: 'Tło arkusza', custom: true, undo: () => put(old), redo: () => put(url) }); redoStack.length = 0; toast('Ustawiono tło arkusza (Ctrl+Z cofa). Na wydruku tła nie ma – jak w Excelu.', 'ok'); }; im.onerror = () => toast('To nie jest obraz', 'warn'); im.src = rd.result; }; rd.readAsDataURL(f); };
  inp.click(); }
/* ====== Układ strony: motywy ====== */
const XM_THEMES = { office: ['Pakiet Office (domyślny)', ''], morze: ['Morski', 'xth-morze'], las: ['Leśny', 'xth-las'], szary: ['Szarość', 'xth-szary'], slonce: ['Słoneczny', 'xth-slonce'], kontrast: ['Wysoki kontrast', 'xth-kontrast'] };
const XM_FONTS = { '': 'Motyw (domyślna)', 'Calibri': 'Calibri', 'Arial': 'Arial', 'Cambria': 'Cambria', 'Verdana': 'Verdana', 'Tahoma': 'Tahoma' };
function xmThemeApply() { const b = document.body; for (const [, c] of Object.values(XM_THEMES)) if (c) b.classList.remove(c); const t = XM_THEMES[S.settings.xtheme] || XM_THEMES.office; if (t[1]) b.classList.add(t[1]); const f = S.settings.xfont; document.documentElement.style.setProperty('--xfont', f ? `'${f}',sans-serif` : ''); b.classList.toggle('xfont', !!f); b.classList.toggle('xpgview', !!S.settings.pgview); }
function xmTheme(k, font) { if (typeof LIVE !== 'undefined' && LIVE.mode === 'view') { liveRoWarn(); return; } const o = { t: S.settings.xtheme, f: S.settings.xfont }; if (k !== undefined) { if (k === 'office') delete S.settings.xtheme; else S.settings.xtheme = k; } if (font !== undefined) { if (font) S.settings.xfont = font; else delete S.settings.xfont; }
  const n = { t: S.settings.xtheme, f: S.settings.xfont }; const put = v => { if (v.t) S.settings.xtheme = v.t; else delete S.settings.xtheme; if (v.f) S.settings.xfont = v.f; else delete S.settings.xfont; save(); xmThemeApply(); };
  put(n); undoStack.push({ label: 'Motyw', custom: true, undo: () => put(o), redo: () => put(n) }); redoStack.length = 0; toast('Motyw: ' + (XM_THEMES[S.settings.xtheme] || XM_THEMES.office)[0] + (S.settings.xfont ? ' · czcionka ' + S.settings.xfont : ''), 'ok'); }
setTimeout(() => { try { xmThemeApply(); } catch (e) { } }, 0);
/* ====== przyciski na wstążce ====== */
(function () { const o = xrBuild; xrBuild = function (bar, B) { const fresh = !bar.querySelector('.xrtabs'); const r = o.apply(this, arguments); if (!fresh) return r; try {
  const dd = (label, title, items) => h('button', { class: 'btn sm fb', title, onmousedown: e => e.preventDefault(), onclick: e => { const b = e.currentTarget.getBoundingClientRect(); showContext(b.left, b.bottom + 2, items()); } }, label + ' ▾');
  const grp = (t, ...k) => h('span', { class: 'xrgrp', title: t }, ...k), sep = () => h('span', { class: 'sep' });
  const home = bar.querySelector('.xrpane[data-p="home"]'), lay = bar.querySelector('.xrpane[data-p="lay"]');
  const anchor = home.querySelector('.xrgrp[title="Komórki"]');
  const g1 = grp('Wyrównanie', dd('⇔ Scal i wyśrodkuj', 'Scalanie komórek', () => [{ t: 'Scal i wyśrodkuj', f: () => xmMerge('center') }, { t: 'Scal wszystko w poziomie', f: () => xmMerge('across') }, { t: 'Scal komórki', f: () => xmMerge('cells') }, { t: 'Rozdziel komórki', f: () => xmMerge('un') }]),
    B('⇤', 'Zmniejsz wcięcie', () => xmIndent(-1)), B('⇥', 'Zwiększ wcięcie', () => xmIndent(1)),
    dd('↻ Orientacja', 'Obróć tekst', () => [{ t: 'Obróć tekst w górę', f: () => xmRot('up') }, { t: 'Obróć tekst w dół', f: () => xmRot('down') }, { t: 'Tekst poziomo (normalnie)', f: () => xmRot('') }]));
  const g2 = grp('Liczba', dd('Ogólne', 'Format liczby', () => [{ t: 'Ogólne', f: () => xmNum('gen') }, { t: 'Liczbowe (1 234,00)', f: () => xmNum('d2') }, { t: 'Walutowe (zł)', f: () => xmNum('cur') }, { t: 'Procentowe (%)', f: () => xmNum('pct') }, { t: 'Z separatorem tysięcy', f: () => xmNum('th') }, { t: 'Tekstowe', f: () => xmNum('txt') }]),
    B('%', 'Zapis procentowy', () => xmNum('pct')), B('000', 'Separator tysięcy', () => xmNum('th')), B('.0←', 'Zwiększ dziesiętne', () => xmDec(1)), B('.00→', 'Zmniejsz dziesiętne', () => xmDec(-1)));
  if (anchor) home.insertBefore(g1, anchor), home.insertBefore(sep(), anchor), home.insertBefore(g2, anchor), home.insertBefore(sep(), anchor); else home.append(sep(), g1, sep(), g2);
  lay.prepend(grp('Motywy', dd('🎨 Motywy', 'Kolory motywu', () => Object.entries(XM_THEMES).map(([k, [t]]) => ({ t: (S.settings.xtheme || 'office') === k ? '✔ ' + t : t, f: () => xmTheme(k) }))), dd('Aa Czcionki', 'Czcionki motywu', () => Object.entries(XM_FONTS).map(([k, t]) => ({ t: (S.settings.xfont || '') === k ? '✔ ' + t : t, f: () => xmTheme(undefined, k) })))), sep());
  lay.append(sep(), grp('Podziały i tło', dd('Podziały', 'Podziały stron', () => [{ t: 'Wstaw podział strony', f: () => xmBreak('ins') }, { t: 'Usuń podział strony', f: () => xmBreak('del') }, { t: 'Resetuj wszystkie podziały stron', f: () => xmBreak('reset') }, { t: (S.settings.pgview ? '✔ ' : '') + 'Podgląd podziału stron', f: xmBreakView }]), B('🖼 Tło', 'Wstaw obraz tła arkusza', () => xmBg(false)), B('Usuń tło', 'Usuń obraz tła', () => xmBg(true))));
  const view = bar.querySelector('.xrpane[data-p="view"] .xrgrp'); if (view) view.append(B('Podgląd podziału stron', 'Pokaż linie podziału stron', xmBreakView));
} catch (e) { console.warn('xm', e); } return r; }; })();

(function () { if (typeof refreshCells !== 'function') return; const o = refreshCells; refreshCells = function () { const r = o.apply(this, arguments); try { xmPost($('#gridwrap')); } catch (e) { } return r; }; })();
(function () { const o = prepState; prepState = function () { const r = o.apply(this, arguments); setTimeout(() => { try { xmThemeApply(); } catch (e) { } }, 0); return r; }; })();
