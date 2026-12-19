/* ====================== FUNKCJE JAK W EXCELU ======================
   • uchwyt wypełniania (kwadracik w rogu zaznaczenia) – przeciągnij w dół / w prawo
   • szerokość kolumny: przeciągnij krawędź nagłówka; 2× klik na krawędzi = szerokość automatyczna
   • Ctrl+Enter w edycji – wpis do wszystkich zaznaczonych komórek
   • F4 – powtórz ostatni wpis w zaznaczeniu
   • Ctrl+H – znajdź i zamień · Ctrl+G – przejdź do (pociąg / obieg / dzień)
   • Ctrl+kółko myszy – powiększenie · Shift+F10 / klawisz menu – menu kontekstowe */
const XL = { fill: null, drag: null, rs: null };
const xlSelCount = () => { const { r0, r1, c0, c1 } = selRect(); return (r1 - r0 + 1) * (c1 - c0 + 1); };
const xlGridOn = () => S && S.view === 'grid' && curTabKey().startsWith('p:') && !document.hidden && $('#gridwrap') && $('#gridwrap').style.display !== 'none';
function xlNorm(col, v) { v = String(v == null ? '' : v).trim(); if (col.date) v = v.toUpperCase().replace(/\s*\+\s*/g, '+'); if (col.k === 'm1' || col.k === 'm2') v = v.toUpperCase(); return col.k === 'km' ? (parseFloat(v.replace(',', '.')) || 0) : v; }

/* ---------- Ctrl+Enter: wpis do całego zaznaczenia ---------- */
function xlFillSelection(raw) {
  cancelEdit();
  const ch = selectedCells().filter(x => !x.row.sum).map(x => ({ u: x.row.r.uid, f: fieldOf(x.col), v: xlNorm(x.col, raw) }));
  const n = applyChanges(ch, 'Wpis do zaznaczenia (Ctrl+Enter)');
  G.lastEntry = { v: String(raw).trim() }; toast(`Wpisano w ${n} kom.`); $('#gridwrap').focus({ preventScroll: true });
}
/* ---------- F4: powtórz ostatni wpis ---------- */
function xlRepeat() {
  if (!G.lastEntry) { toast('Brak wpisu do powtórzenia', 'warn'); return; }
  const ch = selectedCells().filter(x => !x.row.sum).map(x => ({ u: x.row.r.uid, f: fieldOf(x.col), v: xlNorm(x.col, G.lastEntry.v) }));
  const n = applyChanges(ch, 'Powtórzenie wpisu (F4)'); toast(n ? `F4: „${G.lastEntry.v}” w ${n} kom.` : 'Nic do zmiany');
}
/* ---------- Ctrl+H: znajdź i zamień ---------- */
async function xlReplace() {
  if (!xlGridOn()) return;
  const what = await uiPrompt('Znajdź (w zaznaczeniu, a gdy zaznaczona jest jedna komórka – w całym arkuszu):', G.lastFind || ''); if (!what) return;
  const to = await uiPrompt(`Zamień „${what}” na:`, ''); if (to == null) return;
  G.lastFind = what; const p = curPraca(); const all = xlSelCount() <= 1;
  const cells = []; if (all) { for (const ob of p.obiegi) for (const rr of ob.rows) { const row = { ob, r: rr }; G.cols.forEach(col => { if (isEditable(row, col)) cells.push({ row, col }); }); } } else cells.push(...selectedCells());
  const re = new RegExp(what.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'gi'); const ch = [];
  for (const x of cells) { if (x.row.sum) continue; const cur = String(cellText(x.row, x.col, p) || ''); if (!cur || cur === 'X' || !re.test(cur)) continue; re.lastIndex = 0; const nv = cur.replace(re, () => to); re.lastIndex = 0; ch.push({ u: x.row.r.uid, f: fieldOf(x.col), v: xlNorm(x.col, nv) }); }
  const n = applyChanges(ch, `Zamień „${what}” → „${to}”`); toast(n ? `Zamieniono w ${n} kom. (Ctrl+Z cofa)` : `Nie znaleziono „${what}”`, n ? 'ok' : 'warn');
}
/* ---------- Ctrl+G: przejdź do ---------- */
async function xlGoto() {
  if (!xlGridOn()) { if (S.view === 'grid' && typeof SimpleSheet !== 'undefined' && SimpleSheet.active && $('#sheethost').style.display === 'flex') { ssGoto(SimpleSheet.active); return; } if (false) toast('Ctrl+G (przejdź do pociągu/obiegu) działa w arkuszach Pracy – tu użyj Ctrl+F (znajdź)', 'warn'); return; }
  const q0 = await uiPrompt('Przejdź do: numer pociągu (np. 90309), obieg (np. PKM 10) albo dzień miesiąca (np. 24):', ''); if (!q0) return;
  const q = q0.trim().toUpperCase(), qn = q.replace(/\s/g, '');
  const nq = normNr(q); let r = nq ? G.rows.findIndex(x => !x.sum && normNr(x.r.nr) === nq) : -1;
  if (r < 0) r = G.rows.findIndex(x => !x.sum && String(x.r.nr || '').replace(/\s/g, '').toUpperCase().includes(qn) && qn.length >= 3);
  if (r < 0) r = G.rows.findIndex(x => x.ob.id.replace(/\s/g, '').toUpperCase() === qn);
  if (r >= 0) { setSel(r, G.sel.c); toast(`${G.rows[r].ob.id} · ${G.rows[r].r.nr}`); return; }
  { const am = /^([A-Z]{1,2})(\d{1,4})$/.exec(qn); if (am) { let c = 0; for (const ch of am[1]) c = c * 26 + ch.charCodeAt(0) - 64; c--; const rr = +am[2] - 4; if (G.rows[rr] && G.cols[c]) { setSel(rr, c); toast(am[0]); return; } } }
  if (/^\d{1,2}$/.test(q)) { const c = G.cols.findIndex(x => x.date && +x.date.slice(8) === +q); if (c >= 0) { setSel(G.sel.r, c); toast(plDate(G.cols[c].date)); return; } }
  toast(`Nie znaleziono „${q0}”`, 'warn');
}

/* ---------- uchwyt wypełniania ---------- */
function xlFillPos() {
  let el = XL.fill; if (!el) { el = XL.fill = h('div', { id: 'xlFill', title: 'Przeciągnij, aby wypełnić (jak w Excelu)' }); document.body.append(el); el.addEventListener('mousedown', xlFillStart); }
  if (!xlGridOn() || G.ed) { el.style.display = 'none'; return; }
  const { r1, c1 } = selRect(); const td = G.tds[r1] && G.tds[r1][c1]; const wrap = $('#gridwrap');
  if (!td) { el.style.display = 'none'; return; }
  const b = td.getBoundingClientRect(), w = wrap.getBoundingClientRect();
  const fzW = G.cols.filter(x => x.fz).reduce((a, x) => a + x.w, 0);
  const x = b.right, y = b.bottom;
  const vis = x > w.left + (G.cols[c1].fz ? 0 : fzW) - 2 && x < w.right - 4 && y > w.top + 80 && y < w.bottom - 4;
  el.style.display = vis ? 'block' : 'none'; el.style.left = (x - 4) + 'px'; el.style.top = (y - 4) + 'px';
}
function xlFillStart(ev) {
  if (typeof LIVE !== 'undefined' && LIVE.mode === 'view') return;
  ev.preventDefault(); ev.stopPropagation(); const s = selRect();
  XL.drag = { s, t: { ...s }, dir: null };
  const mv = e => xlFillMove(e), up = e => { document.removeEventListener('mousemove', mv, true); document.removeEventListener('mouseup', up, true); clearInterval(XL.drag && XL.drag.iv); xlFillEnd(); };
  document.addEventListener('mousemove', mv, true); document.addEventListener('mouseup', up, true);
  XL.drag.iv = setInterval(() => { const d = XL.drag; if (!d || !d.last) return; const wrap = $('#gridwrap'), w = wrap.getBoundingClientRect(); if (d.last.y > w.bottom - 30) wrap.scrollTop += 24; else if (d.last.y < w.top + 90) wrap.scrollTop -= 24; if (d.last.x > w.right - 30) wrap.scrollLeft += 30; xlFillMove(null); }, 60);
}
function xlFillMove(e) {
  const d = XL.drag; if (!d) return; if (e) d.last = { x: e.clientX, y: e.clientY };
  if (!d.last) return;
  const el = document.elementFromPoint(d.last.x, d.last.y); const td = el && el.closest && el.closest('#gridwrap td[data-r]'); if (!td) return;
  const r = +td.dataset.r, c = +td.dataset.c, s = d.s;
  const dr = r - s.r1, dc = c - s.c1;
  d.dir = dr > 0 && dr >= dc ? 'down' : dc > 0 ? 'right' : null;
  d.t = d.dir === 'down' ? { r0: s.r0, r1: r, c0: s.c0, c1: s.c1 } : d.dir === 'right' ? { r0: s.r0, r1: s.r1, c0: s.c0, c1: c } : { ...s };
  for (const x of $$('#gridwrap td.xlfp')) x.classList.remove('xlfp');
  for (let i = d.t.r0; i <= d.t.r1; i++) for (let j = d.t.c0; j <= d.t.c1; j++) { const t = G.tds[i] && G.tds[i][j]; if (t && (i > s.r1 || j > s.c1)) t.classList.add('xlfp'); }
}
function xlFillEnd() {
  const d = XL.drag; XL.drag = null; for (const x of $$('#gridwrap td.xlfp')) x.classList.remove('xlfp'); if (!d || !d.dir) { xlFillPos(); return; }
  const p = curPraca(); const s = d.s, t = d.t; const ch = [];
  if (d.dir === 'down') {
    for (let c = s.c0; c <= s.c1; c++) {
      const src = []; for (let r = s.r0; r <= s.r1; r++) { const row = G.rows[r]; if (row.sum) continue; if (G.cols[c].date && !runsOn(row.r, G.cols[c].date)) continue; src.push(dataVal(row, G.cols[c], p)); }
      if (!src.length) continue; let k = 0;
      for (let r = s.r1 + 1; r <= t.r1; r++) { const row = G.rows[r]; if (!isEditable(row, G.cols[c])) continue; ch.push({ u: row.r.uid, f: fieldOf(G.cols[c]), v: xlNorm(G.cols[c], src[k++ % src.length]) }); }
    }
  } else {
    for (let r = s.r0; r <= s.r1; r++) {
      const row = G.rows[r]; if (row.sum) continue;
      const src = []; for (let c = s.c0; c <= s.c1; c++) { if (G.cols[c].date && !runsOn(row.r, G.cols[c].date)) continue; src.push(dataVal(row, G.cols[c], p)); }
      if (!src.length) continue; let k = 0;
      for (let c = s.c1 + 1; c <= t.c1; c++) { if (!isEditable(row, G.cols[c]) || !!G.cols[c].date !== !!G.cols[s.c0].date) continue; ch.push({ u: row.r.uid, f: fieldOf(G.cols[c]), v: xlNorm(G.cols[c], src[k++ % src.length]) }); }
    }
  }
  const n = applyChanges(ch, d.dir === 'down' ? 'Wypełnienie w dół (uchwyt)' : 'Wypełnienie w prawo (uchwyt)');
  G.sel.ar = t.r0; G.sel.ac = t.c0; G.sel.r = t.r1; G.sel.c = t.c1; paintSel(); toast(n ? `Wypełniono ${n} kom.` : 'Nic do wypełnienia');
}

/* ---------- szerokość kolumn (krawędź nagłówka) ---------- */
function xlEdgeTh(ev) {
  const th = ev.target.closest && ev.target.closest('#gridwrap thead th[data-hc]'); if (!th) return null;
  const b = th.getBoundingClientRect(); if (b.right - ev.clientX > 6 || b.right - ev.clientX < -2) return null; return th;
}
document.addEventListener('mousemove', ev => {
  if (XL.rs) { const d = XL.rs; const w = Math.max(28, Math.round(d.w0 + ev.clientX - d.x0)); d.w = w; for (const ce of G.colEls[d.ci] || []) ce.style.width = w + 'px'; G.cols[d.ci].w = w; if (typeof syncFz === 'function') syncFz(); return; }
  if (!xlGridOn()) return; const th = xlEdgeTh(ev); const wrap = $('#gridwrap'); if (wrap) wrap.classList.toggle('xlrs', !!th);
}, true);
document.addEventListener('mousedown', ev => {
  if (!xlGridOn() || ev.button !== 0) return; const th = xlEdgeTh(ev); if (!th) return;
  ev.preventDefault(); ev.stopPropagation(); const ci = +th.dataset.hc; XL.rs = { ci, x0: ev.clientX, w0: G.cols[ci].w, w: G.cols[ci].w };
}, true);
document.addEventListener('mouseup', ev => {
  if (!XL.rs) return; const d = XL.rs; XL.rs = null; const c = G.cols[d.ci]; if (!c || d.w === d.w0) return;
  const g = +(S.settings.gfs || 1); const W = S.settings.colW ||= {}; W[c.date ? 'date' : c.k] = Math.round(d.w / g); save(); renderGrid(true);
  toast(`Szerokość kolumny ${c.date ? 'dni' : '„' + (c.t || c.k) + '”'}: ${d.w} px · 2× klik na krawędzi = automatyczna`);
}, true);
document.addEventListener('dblclick', ev => {
  if (!xlGridOn()) return; const th = xlEdgeTh(ev); if (!th) return; ev.preventDefault(); ev.stopPropagation();
  const c = G.cols[+th.dataset.hc]; const W = S.settings.colW || {}; delete W[c.date ? 'date' : c.k]; S.settings.colW = W; G.fitW = {}; G._fitC = {}; save(); renderGrid(true); toast('Szerokość automatyczna');
}, true);

/* ---------- klawisze ---------- */
document.addEventListener('keydown', ev => {
  if (!xlGridOn() || G.ed) return;
  const a = document.activeElement; if (a && /^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName)) return;
  if ($('.modal-bg') || $('.uiov')) return;
  const k = ev.key, ctrl = ev.ctrlKey || ev.metaKey;
  if (k === 'F4' && !ctrl) { ev.preventDefault(); ev.stopImmediatePropagation(); xlRepeat(); return; }
  if (ctrl && !ev.altKey && k.toLowerCase() === 'h') { ev.preventDefault(); ev.stopImmediatePropagation(); xlReplace(); return; }
  if (ctrl && !ev.altKey && k.toLowerCase() === 'g') { ev.preventDefault(); ev.stopImmediatePropagation(); xlGoto(); return; }
  if ((k === 'F10' && ev.shiftKey) || k === 'ContextMenu') { ev.preventDefault(); ev.stopImmediatePropagation(); const td = G.tds[G.sel.r] && G.tds[G.sel.r][G.sel.c]; const b = td ? td.getBoundingClientRect() : { left: 200, bottom: 200 }; gridContextMenu(b.left + 10, b.bottom); return; }
}, true);
/* Ctrl+kółko myszy – powiększenie arkusza (zamiast powiększania całej strony) */
document.addEventListener('wheel', ev => {
  if (!(ev.ctrlKey || ev.metaKey) || !xlGridOn() || !ev.target.closest || !ev.target.closest('#gridwrap')) return;
  ev.preventDefault(); const now = performance.now(); if (now - (XL.wt || 0) < 120) return; XL.wt = now; setGfs(ev.deltaY < 0 ? 1 : -1);
}, { passive: false, capture: true });

/* uchwyt podąża za zaznaczeniem */
(function xlHook() {
  const _p = paintSel; let _xfRaf = 0; const xfSched = () => { if (_xfRaf) return; _xfRaf = requestAnimationFrame(() => { _xfRaf = 0; try { xlFillPos(); } catch (e) {} }); }; paintSel = function () { _p.apply(this, arguments); xfSched(); };
  document.addEventListener('scroll', e => { if (e.target && e.target.id === 'gridwrap') xfSched(); }, true);
  window.addEventListener('resize', () => xlFillPos());
  setInterval(() => { if (S && S.view === 'grid' && !document.hidden) xfSched(); else if (XL.fill) XL.fill.style.display = 'none'; }, 1500);
})();
