/* =====================================================================
   PEŁNA EDYCJA ROZKŁADU – wiersze (kursy) i obiegi, jak w Excelu
   Wstaw / duplikuj / usuń / przesuń / wykreśl kurs, nowy / zmiana numeru /
   usunięcie obiegu, przeniesienie kursów do innego obiegu.
   Każda operacja: jedno Ctrl+Z cofa, Ctrl+Y ponawia.
   ===================================================================== */
function structEdit(label, fn, selUid) {
  if (typeof LIVE !== 'undefined' && LIVE.mode === 'view') { if (typeof liveRoWarn === 'function') liveRoWarn(); return; } 
  let p = curPraca(); const before = JSON.stringify({ obiegi: p.obiegi, cells: p.cells });
  const res = fn(p); if (res === false) return false;
  const after = JSON.stringify({ obiegi: p.obiegi, cells: p.cells });
  if (after === before) return false;
  const put = js => { const P = S.prace.find(x => x.id === p.id); if (!P) { toast('Ten arkusz już nie istnieje – nie ma czego cofnąć', 'warn'); return; } p = P; const o = JSON.parse(js); p.obiegi = o.obiegi; p.cells = o.cells; save(); MECH.invalidate();
    // cofnięcie dotyczy innej Pracy niż widoczna – pokaż ją, żeby było widać, co się zmieniło
    if (S.cur !== p.id || S.view !== 'grid' || !curTabKey().startsWith('p:')) { toast(`Ctrl+Z: ${label} – ${p.name}`); openTab('p:' + p.id); } else renderGrid(); };
  undoStack.push({ label, custom: true, snap: true, undo: () => put(before), redo: () => put(after) }); redoStack.length = 0;
  save(); MECH.invalidate(); logChange(`${label} (${p.name})`); renderGrid();
  if (selUid) { const i = G.rows.findIndex(r => r.r.uid === selUid); if (i >= 0) { G.sel.r = G.sel.ar = i; paintSel(); } }
  return true;
}
const edSelRows = () => { const { r0, r1 } = selRect(); const out = []; for (let i = r0; i <= r1; i++) if (G.rows[i] && !G.rows[i].sum) out.push(G.rows[i]); return out; };
function edBlankRow(base) {
  return { uid: uid(), rodz: base ? base.rodz || 'ROJ' : 'ROJ', nr: '', linia: base ? base.linia || '' : '', kurs: base ? base.kurs || 'D' : 'D', od: base ? base.do || '' : '', odj: '', do: '', prz: '', km: 0, vmax: base ? base.vmax || '' : '', seria: base ? base.seria || '' : '', ile: '', uw: '', sl: base ? base.sl || '' : '', m1: base ? base.m1 || '' : '', m2: base ? base.m2 || '' : '' };
}
function insertRow(below = true) {
  const row = G.rows[G.sel.r]; if (!row) return; const nr = edBlankRow(row.sum ? row.ob.rows[row.ob.rows.length - 1] : row.r);
  structEdit('Wstawienie kursu', p => { const L = row.ob.rows; let i = row.sum ? L.length - 1 : L.indexOf(row.r); L.splice(below ? i + 1 : Math.max(0, i), 0, nr); }, nr.uid);
  const c = G.cols.findIndex(c => c.k === 'nr'); if (c >= 0) { G.sel.c = G.sel.ac = c; paintSel(); }
  toast('Wstawiono pusty kurs – wpisz numer, relację i godziny (Ctrl+Z cofa)', 'ok');
}
function duplicateRows() {
  const sel = edSelRows(); if (!sel.length) return; let last = null;
  structEdit(`Powielenie ${sel.length} kursów`, p => { for (const row of sel.slice().reverse()) { const L = row.ob.rows; const i = L.indexOf(row.r); const c = { ...JSON.parse(JSON.stringify(row.r)), uid: uid() }; L.splice(i + 1, 0, c); if (p.cells[row.r.uid]) p.cells[c.uid] = { ...p.cells[row.r.uid] }; last = last || c.uid; } });
  if (last) { const i = G.rows.findIndex(r => r.r.uid === last); if (i >= 0) { G.sel.r = G.sel.ar = i; paintSel(); } }
}
/* po oknie (await) stan mógł się zmienić przez pracę na żywo – odszukaj Pracę, obieg i kursy na nowo */
function edChanged() { toast('Arkusz zmienił się w międzyczasie (praca na żywo) – operację przerwano, spróbuj ponownie', 'warn'); return null; }
function edReSel(sel, pid) { const p = curPraca(); if (!p || p.id !== pid) return edChanged(); const out = []; for (const s of sel) for (const ob of p.obiegi) { const r = ob.rows.find(x => x.uid === s.r.uid); if (r) { out.push({ ...s, ob, r }); break; } } return out.length === sel.length ? out : edChanged(); }
function edReOb(pid, obId) { const p = curPraca(); if (!p || p.id !== pid) return edChanged(); const ob = p.obiegi.find(o => o.id === obId); return ob ? { p, ob } : edChanged(); }
async function deleteRows() {
  let sel = edSelRows(); if (!sel.length) { toast('Zaznacz wiersz (kurs) do usunięcia', 'warn'); return; }
  { const pid = curPraca().id; const r0 = sel[0].r; /* zawsze pytamy (jak okno „Usuń” w Excelu) – Ctrl+„-” łatwo pomylić z pomniejszaniem strony */
    if (!(await uiConfirmDel(sel.length > 1 ? `Usunąć ${sel.length} wierszy (kursów) z obiegów? Ctrl+Z przywraca.` : `Usunąć kurs ${r0.nr || ''} ${r0.od || ''}${r0.do ? ' → ' + r0.do : ''} z obiegu? Ctrl+Z przywraca.`))) return; sel = edReSel(sel, pid); if (!sel) return; }
  structEdit(`Usunięcie ${sel.length} kursów`, p => {
    for (const row of sel) { const L = row.ob.rows; const i = L.indexOf(row.r); if (i >= 0) L.splice(i, 1); delete p.cells[row.r.uid]; }
    p.obiegi = p.obiegi.filter(o => o.rows.length);
  });
  toast(`Usunięto ${sel.length === 1 ? 'wiersz' : sel.length + ' wiersze/-y'} – Ctrl+Z przywraca`, 'ok');
}
function moveRows(dir) {
  const sel = edSelRows(); if (!sel.length) return; const ob = sel[0].ob; if (sel.some(r => r.ob !== ob)) { toast('Przesuwanie w obrębie jednego obiegu', 'warn'); return; }
  const L = ob.rows; const idx = sel.map(r => L.indexOf(r.r)).sort((a, b) => a - b);
  if (idx.some((x, i) => i && x !== idx[i - 1] + 1)) { toast('Przesuwaj kursy leżące obok siebie (filtr ukrywa kursy pomiędzy)', 'warn'); return; }
  if ((dir < 0 && idx[0] === 0) || (dir > 0 && idx[idx.length - 1] === L.length - 1)) return;
  const n = sel.length - 1;
  structEdit('Przesunięcie kursu', () => { const blk = L.splice(idx[0], idx.length); L.splice(idx[0] + dir, 0, ...blk); ob.manual = true; });
  const i = G.rows.findIndex(r => r.r.uid === sel[0].r.uid); if (i >= 0) { G.sel.ar = i; G.sel.r = i + n; paintSel(); }
}
function strikeRows() {
  const sel = edSelRows(); if (!sel.length) return; const on = !sel.every(r => r.r.strike);
  structEdit(on ? 'Wykreślenie kursu' : 'Przywrócenie kursu', () => { for (const r of sel) { if (on) r.r.strike = 1; else delete r.r.strike; } });
  toast(on ? `Wykreślono ${sel.length} – kurs zostaje widoczny, przekreślony` : 'Przywrócono', 'ok');
}
async function renameObieg(row) {
  row = row || G.rows[G.sel.r]; if (!row) return; let p = curPraca(); const old = row.ob.id;
  const nw = (await uiPrompt(`Nowy numer / nazwa obiegu „${old}”:`, old) || '').trim(); if (!nw || nw === old) return;
  { const x = edReOb(p.id, old); if (!x) return; p = x.p; row = { ...row, ob: x.ob }; }
  if (p.obiegi.some(o => o.id === nw && o !== row.ob)) { if (!(await uiConfirm(`Obieg „${nw}” już istnieje. Połączyć oba obiegi?`))) return; { const x = edReOb(p.id, old); if (!x || !x.p.obiegi.some(o => o.id === nw)) return; p = x.p; row = { ...row, ob: x.ob }; } structEdit(`Połączenie obiegu ${old} z ${nw}`, () => { const t = p.obiegi.find(o => o.id === nw); t.rows.push(...row.ob.rows); p.obiegi = p.obiegi.filter(o => o !== row.ob); const z = S.settings.zwin && S.settings.zwin[p.id]; if (z) { const i = z.indexOf(old); if (i >= 0) z.splice(i, 1); } }); return; }
  structEdit(`Zmiana numeru obiegu ${old} → ${nw}`, () => { row.ob.id = nw; const z = S.settings.zwin && S.settings.zwin[p.id]; if (z) { const i = z.indexOf(old); if (i >= 0) z[i] = nw; } if (typeof XF !== 'undefined' && XF.f && XF.f.ob && XF.f.ob.has(old)) XF.f.ob.add(nw); });
}
async function newObieg() {
  let p = curPraca(); let row = G.rows[G.sel.r]; const id = (await uiPrompt('Numer / nazwa nowego obiegu:', '') || '').trim(); if (!id) return;
  { const x = curPraca(); if (!x || x.id !== p.id) return edChanged(); p = x; if (row) { const o = p.obiegi.find(o => o.id === row.ob.id); row = o ? { ...row, ob: o } : null; } }
  if (p.obiegi.some(o => o.id === id)) { toast(`Obieg „${id}” już istnieje`, 'warn'); return; }
  const r = edBlankRow(null); r.kurs = p.cal || 'D';
  structEdit(`Nowy obieg ${id}`, () => { const i = row ? p.obiegi.indexOf(row.ob) + 1 : p.obiegi.length; p.obiegi.splice(i, 0, { id, rows: [r] }); }, r.uid);
  const c = G.cols.findIndex(c => c.k === 'nr'); if (c >= 0) { G.sel.c = G.sel.ac = c; paintSel(); }
}
async function deleteObieg() {
  let row = G.rows[G.sel.r]; if (!row) return; let p = curPraca();
  if (!(await uiConfirmDel(`Usunąć cały obieg „${row.ob.id}” (${row.ob.rows.length} kursów)? Ctrl+Z przywraca.`))) return;
  { const x = edReOb(p.id, row.ob.id); if (!x) return; p = x.p; row = { ...row, ob: x.ob }; }
  structEdit(`Usunięcie obiegu ${row.ob.id}`, () => { for (const r of row.ob.rows) delete p.cells[r.uid]; p.obiegi = p.obiegi.filter(o => o !== row.ob); });
}
async function moveRowsToObieg() {
  let sel = edSelRows(); if (!sel.length) return; let p = curPraca();
  const id = (await uiPrompt(`Przenieś ${sel.length} kurs(ów) do obiegu (numer):\n` + p.obiegi.map(o => o.id).join(', '), '') || '').trim(); if (!id) return;
  sel = edReSel(sel, p.id); if (!sel) return; p = curPraca();
  structEdit(`Przeniesienie ${sel.length} kursów do obiegu ${id}`, () => {
    let t = p.obiegi.find(o => o.id === id); if (!t) { t = { id, rows: [] }; p.obiegi.push(t); }
    for (const row of sel) { const L = row.ob.rows; const i = L.indexOf(row.r); if (i >= 0) L.splice(i, 1); t.rows.push(row.r); }
    const dk = r => { const m = tmin(r.odj) ?? 0; return m < 120 ? m + 1440 : m; }; t.rows.sort((a, b) => dk(a) - dk(b)); p.obiegi = p.obiegi.filter(o => o.rows.length);
  }, sel[0].r.uid);
}
function editMenuItems(row) {
  return [
    { hd: 'Kursy (wiersze)' },
    { t: 'Wstaw kurs poniżej', k: 'Ctrl+Shift++', f: () => insertRow(true), dis: !row },
    { t: 'Wstaw kurs powyżej', k: 'Ctrl+Alt++', f: () => insertRow(false), dis: !row || row.sum },
    { t: 'Powiel zaznaczone kursy', k: '', f: duplicateRows, dis: !row || row.sum },
    { t: 'Wykreśl / przywróć kurs', k: 'Ctrl+Shift+X', f: strikeRows, dis: !row || row.sum },
    { t: 'Przesuń kurs w górę', k: '', f: () => moveRows(-1), dis: !row || row.sum },
    { t: 'Przesuń kurs w dół', k: '', f: () => moveRows(1), dis: !row || row.sum },
    { t: 'Przenieś do innego obiegu…', k: '', f: moveRowsToObieg, dis: !row || row.sum },
    { t: 'Usuń zaznaczone kursy', k: 'Ctrl+-', f: deleteRows, dis: !row || row.sum },
    { hd: 'Obiegi' },
    { t: 'Zmień numer obiegu…', k: 'F2 na obiegu', f: () => renameObieg(row), dis: !row },
    { t: 'Nowy obieg…', k: '', f: newObieg },
    { t: 'Usuń cały obieg', k: '', f: deleteObieg, dis: !row },
  ];
}
/* klawisze (jak w Excelu) */
document.addEventListener('keydown', ev => {
  if (S.view !== 'grid' || G.ed || !curTabKey().startsWith('p:') || uiModalOpen()) return;
  const a = document.activeElement; if (a && (/^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName) || a.isContentEditable)) return;
  if (!$('#gridwrap').contains(a) && a !== $('#gridwrap') && a !== document.body) return;
  const k = ev.key, C = ev.ctrlKey || ev.metaKey;
  const dcol = G.cols[G.sel.c]; if (C && dcol && dcol.date && gridFullColSel()) { // zaznaczona cała kolumna dnia → wstaw / usuń kolumnę (jak w Excelu)
    if (ev.shiftKey && (k === '+' || k === '=')) { ev.preventDefault(); ev.stopImmediatePropagation(); insertDayCol(nextFreeDay(curPraca(), dcol.date)); return; }
    if (!ev.shiftKey && (k === '-' || k === '_') && ev.code !== 'NumpadSubtract') { ev.preventDefault(); ev.stopImmediatePropagation(); deleteDayCols(); return; } }
  if (C && ev.shiftKey && (k === '+' || k === '=')) { ev.preventDefault(); ev.stopImmediatePropagation(); insertRow(true); }
  else if (C && ev.altKey && (k === '+' || k === '=')) { ev.preventDefault(); ev.stopImmediatePropagation(); insertRow(false); }
  else if (C && !ev.shiftKey && (k === '-' || k === '_') && ev.code !== 'NumpadSubtract') { ev.preventDefault(); ev.stopImmediatePropagation(); deleteRows(); }
  else if (C && ev.shiftKey && (k === 'X' || k === 'x')) { ev.preventDefault(); ev.stopImmediatePropagation(); strikeRows(); }
  /* Alt+↓ = lista rozwijana (jak w Excelu); przesuwanie kursu tylko z menu – żeby skrót nie zmieniał rozkładu przez pomyłkę */
  else if (k === 'F2' && G.cols[G.sel.c] && G.cols[G.sel.c].k === 'ob') { ev.preventDefault(); ev.stopImmediatePropagation(); renameObieg(); }
}, true);

/* =====================================================================
   KOLUMNY Z DNIEM W PRACY – wstaw / usuń (jak w Excelu), Ctrl+Z cofa.
   p.dAdd – dni dopisane ręcznie, p.dDel – dni usunięte z arkusza (dane komórek zostają, Ctrl+Z / ponowne
   wstawienie dnia przywraca). Dzień dopisany do D (albo C) spoza jego kalendarza kursuje „jak D” (S.dayAs)
   i znika z drugiej Pracy (C/D), żeby ten sam dzień nie był w dwóch miejscach; usunięcie go oddaje z powrotem.
   ===================================================================== */
function pracaDayEdit(label, fn) {
  if (typeof LIVE !== 'undefined' && LIVE.mode === 'view') { if (typeof liveRoWarn === 'function') liveRoWarn(); return false; }
  const snap = () => JSON.stringify({ pr: S.prace.map(x => [x.id, x.dAdd || null, x.dDel || null]), as: S.dayAs || null });
  const before = snap(); const res = fn(); if (res === false) return false;
  for (const x of S.prace) { if (x.dAdd && !x.dAdd.length) delete x.dAdd; if (x.dDel && !x.dDel.length) delete x.dDel; }
  if (S.dayAs && !Object.keys(S.dayAs).length) delete S.dayAs;
  const after = snap(); if (after === before) return false;
  const put = js => { const o = JSON.parse(js); for (const [id, a, d] of o.pr) { const x = S.prace.find(q => q.id === id); if (!x) continue; if (a) x.dAdd = a; else delete x.dAdd; if (d) x.dDel = d; else delete x.dDel; } if (o.as) S.dayAs = o.as; else delete S.dayAs; save(); MECH.invalidate(); if (S.view === 'grid') renderGrid(); };
  undoStack.push({ label, custom: true, undo: () => put(before), redo: () => put(after) }); redoStack.length = 0;
  save(); MECH.invalidate(); logChange(label); renderGrid(); return true;
}
const calNatural = (cal, d) => cal === 'H' || (cal === 'D' && isWork(d)) || (cal === 'C' && isCday(d));
function validYmd(y, mo, d) { const t = new Date(Date.UTC(y, mo - 1, d)); return y >= 2000 && y <= 2100 && t.getUTCFullYear() === y && t.getUTCMonth() === mo - 1 && t.getUTCDate() === d ? `${y}-${pad(mo)}-${pad(d)}` : null; }
function parseDayInput(s, p) {
  s = String(s || '').trim(); let m; const base = p.from || todayIso();
  if ((m = /^(\d{4})-(\d{1,2})-(\d{1,2})$/.exec(s))) return validYmd(+m[1], +m[2], +m[3]);
  if ((m = /^(\d{1,2})[.\/-](\d{1,2})(?:[.\/-](\d{2,4}))?\.?$/.exec(s))) { let y = m[3] ? +m[3] : +base.slice(0, 4); if (y < 100) y += 2000; return validYmd(y, +m[2], +m[1]); }
  if ((m = /^(\d{1,2})\.?$/.exec(s))) return validYmd(+base.slice(0, 4), +base.slice(5, 7), +m[1]);
  return null;
}
/* pierwszy dzień po „d”, którego jeszcze nie ma w arkuszu (podpowiedź przy wstawianiu kolumny) */
function nextFreeDay(p, d) { if (!p) return addDays(d, 1); const ds = new Set(pracaDates(p)); let x = addDays(d, 1); for (let i = 0; i < 400 && ds.has(x); i++) x = addDays(x, 1); return x; }
async function insertDayCol(def) {
  const p = curPraca(); if (!p) return;
  const ds = pracaDates(p); const sugg = def || (() => { for (let d = p.from; d <= p.to; d = addDays(d, 1)) if (!ds.includes(d)) return d; return addDays(ds[ds.length - 1] || p.to, 1); })();
  const v = await uiDialog(`Wstaw kolumnę z dniem do „${p.name}”.\nWpisz dzień (np. 24.12 albo 24.12.2026). Dzień spoza kalendarza ${p.cal} będzie kursował jak ${p.cal} (pociągi w tym dniu jak w dzień ${p.cal === 'D' ? 'roboczy' : 'świąteczny'}) i zniknie z drugiej Pracy.`, true, plDate(sugg).slice(0, 10));
  if (v == null) return; const d = parseDayInput(v, p);
  if (!d) { toast('Nie rozumiem daty – wpisz np. 24.12.2026', 'warn'); return; }
  addDayCol(p, d);
}
function addDayCol(p, d) {
  if (pracaDates(p).includes(d)) { toast(`Dzień ${plDate(d)} już jest w „${p.name}”`, 'warn'); const ci = G.cols.findIndex(c => c.date === d); if (ci >= 0) { G.sel.c = G.sel.ac = ci; paintSel(); ensureVisible(G.sel.r, ci); } return false; }
  const moved = [];
  const ok = pracaDayEdit(`Wstawienie kolumny ${plDate(d)} (${p.name})`, () => {
    if (p.dDel && p.dDel.includes(d)) p.dDel = p.dDel.filter(x => x !== d);
    if (S.dayAs && S.dayAs[d] && S.dayAs[d] !== p.cal) { // dzień był „pożyczony” do drugiej Pracy – wraca tutaj
      for (const o of S.prace) if (o !== p && o.cal === S.dayAs[d] && (o.dAdd || []).includes(d)) { o.dAdd = o.dAdd.filter(x => x !== d); moved.push(o.name); }
      delete S.dayAs[d];
    }
    if (!pracaDates(p).includes(d)) { p.dAdd = [...new Set([...(p.dAdd || []), d])].sort(); }
    if (p.cal !== 'H' && !calNatural(p.cal, d)) {
      (S.dayAs ||= {})[d] = p.cal;
      for (const o of S.prace) if (o !== p && o.cal !== 'H' && o.cal !== p.cal && pracaDates(o).includes(d)) { if ((o.dAdd || []).includes(d)) o.dAdd = o.dAdd.filter(x => x !== d); else o.dDel = [...new Set([...(o.dDel || []), d])].sort(); moved.push(o.name); }
    }
  });
  if (!ok) return false;
  const ci = G.cols.findIndex(c => c.date === d); if (ci >= 0) { G.sel.c = G.sel.ac = ci; paintSel(); ensureVisible(G.sel.r, ci); }
  toast(`Wstawiono kolumnę ${DOW_S[dow(d)]} ${plDate(d)}${S.dayAs && S.dayAs[d] ? ` – kursuje jak ${S.dayAs[d]}` : ''}${moved.length ? ` (zdjęto ją z „${moved.join('”, „')}”)` : ''} · Ctrl+Z cofa`, 'ok');
  return true;
}
function selDayCols() { const { c0, c1 } = selRect(); const out = []; for (let c = c0; c <= c1; c++) if (G.cols[c] && G.cols[c].date) out.push(G.cols[c].date); return out; }
async function deleteDayCols(dates) {
  const p = curPraca(); if (!p) return; dates = [...new Set(dates || selDayCols())];
  if (!dates.length) { toast('Zaznacz kolumnę z dniem (kliknij nagłówek dnia), żeby ją usunąć', 'warn'); return; }
  if (!(await uiConfirmDel(dates.length === 1 ? `Usunąć kolumnę z dniem ${plDate(dates[0])}? Ctrl+Z przywraca.` : `Usunąć ${dates.length} kolumn z dniami? Ctrl+Z przywraca.`))) return;
  if (curPraca() !== p) return;
  const left = pracaDates(p).filter(d => !dates.includes(d));
  if (!left.length) { toast('To ostatni dzień tego arkusza – żeby usunąć cały arkusz, użyj 🗑 Usuń zakładkę', 'warn'); return; }
  const back = [];
  const ok = pracaDayEdit(`Usunięcie ${dates.length === 1 ? 'kolumny ' + plDate(dates[0]) : dates.length + ' kolumn z dniami'} (${p.name})`, () => {
    for (const d of dates) {
      if ((p.dAdd || []).includes(d)) p.dAdd = p.dAdd.filter(x => x !== d); else p.dDel = [...new Set([...(p.dDel || []), d])].sort();
      if (S.dayAs && S.dayAs[d] && !S.prace.some(o => (o.dAdd || []).includes(d))) {
        delete S.dayAs[d];
        for (const o of S.prace) if (o !== p && (o.dDel || []).includes(d) && calNatural(o.cal, d)) { o.dDel = o.dDel.filter(x => x !== d); back.push(o.name); }
      }
    }
  });
  if (!ok) return;
  G.sel.c = G.sel.ac = Math.min(G.sel.c, G.cols.length - 1); paintSel();
  toast(`Usunięto ${dates.length === 1 ? 'kolumnę ' + plDate(dates[0]) : dates.length + ' kolumn z dniami'}${back.length ? ` (dzień wrócił do „${[...new Set(back)].join('”, „')}”)` : ''} · wpisy zostają zapamiętane – Ctrl+Z albo ponowne wstawienie dnia je przywraca`, 'ok');
}
/* cała kolumna zaznaczona (klik w nagłówek dnia) */
function gridFullColSel() { const { r0, r1 } = selRect(); return G.rows.length > 1 && r0 === 0 && r1 === G.rows.length - 1; }

/* =====================================================================
   „STAN NA KONIEC DNIA” (żółty wiersz obiegu) – ręczny wpis km od P1/PK.
   Wpis = korekta licznika (S.kmpk) na koniec tego dnia: kolejne dni liczą się dalej od wpisanej liczby.
   Delete = wraca liczenie przez program. Ctrl+Z cofa.
   ===================================================================== */
async function sumKmEdit(row, d, initial) {
  if (typeof LIVE !== 'undefined' && LIVE.mode === 'view') { if (typeof liveRoWarn === 'function') liveRoWarn(); return; }
  const p = curPraca(); const inf = obiegDayInfo(p, row.ob, d); const toks = [...inf.veh];
  if (!toks.length) { toast(`Obieg ${row.ob.id} nie ma ${plDate(d)} wpisanego pojazdu – najpierw wpisz pojazd w kursach`, 'warn'); return; }
  const ids = toks.map(t => resolveVeh2(t) || t);
  const txt = sumDay(row.ob, d, p).txt; const curN = t => { const m = new RegExp(t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + ':\\s*(-?\\d+)').exec(txt); return m ? m[1] : ''; };
  const def = initial != null ? initial : toks.length === 1 ? curN(toks[0]) : toks.map(t => `${t}: ${curN(t)}`).join('; ');
  const v = await uiDialog(`Stan na koniec dnia ${plDate(d)} – obieg ${row.ob.id}: km od ostatniego P1/PK.\n${toks.length > 1 ? 'Kilka pojazdów – wpisz po kolei, oddzielone „;” albo „/” (np. 12 345; 8 000).\n' : ''}Wpisana liczba zostaje (kolejne dni liczą się od niej). Puste = liczy program.`, true, def, { caret: initial != null });
  if (v == null) return;
  const parts = String(v).split(/[;\/\n]/).map(s => s.trim());
  const vals = new Map(); let pos = 0;
  if (!String(v).trim()) { sumKmApply(toks.map(t => ({ id: resolveVeh2(t) || t, d, n: null })), `Stan km na koniec dnia ${plDate(d)} (obieg ${row.ob.id})`); return; } // puste = liczy program (wszystkie pojazdy)
  for (const s of parts) {
    if (!s && toks.length > 1 && parts.length > 1) { pos++; continue; }
    const m = /^([^:]+):\s*(.*)$/.exec(s); let t, num;
    if (m && toks.some(x => x.toUpperCase() === m[1].trim().toUpperCase())) { t = toks.find(x => x.toUpperCase() === m[1].trim().toUpperCase()); num = m[2]; } else { t = toks[pos]; num = s; }
    pos++; if (!t) continue;
    let c = String(num).replace(/[\s ]|km/gi, ''); c = /^\d{1,3}([.,]\d{3})+$/.test(c) ? c.replace(/[.,]/g, '') : c.replace(',', '.'); // 12.345 / 12,345 = dwanaście tysięcy
    if (c === '') { vals.set(t, null); continue; }
    const n = Number(c); if (!isFinite(n) || n < 0) { toast(`${t}: wpisz liczbę km, np. 12 345`, 'warn'); return; }
    vals.set(t, Math.round(n));
  }
  if (!vals.size) return;
  sumKmApply([...vals].map(([t, n]) => ({ id: resolveVeh2(t) || t, d, n })), `Stan km na koniec dnia ${plDate(d)} (obieg ${row.ob.id})`);
}
function sumKmApply(list, label) {
  const ids = [...new Set(list.map(x => x.id))];
  const snap = () => JSON.stringify(ids.map(id => (S.kmpk && S.kmpk[id]) || null));
  const before = snap();
  for (const x of list) kmpkSetCorr(x.id, x.d, x.n);
  const after = snap(); if (after === before) return false;
  const put = js => { const a = JSON.parse(js); S.kmpk = S.kmpk || {}; ids.forEach((id, i) => { if (a[i]) S.kmpk[id] = a[i]; else delete S.kmpk[id]; }); save(); MECH.invalidate(); if (S.view === 'grid') renderGrid(true); };
  undoStack.push({ label, custom: true, undo: () => put(before), redo: () => put(after) }); redoStack.length = 0;
  save(); MECH.invalidate(); logChange(label); renderGrid(true);
  toast(`${label}: zapisano${list.some(x => x.n == null) ? ' (puste = liczy program)' : ''} · Ctrl+Z cofa`, 'ok'); return true;
}
/* Delete na żółtym wierszu = usuń ręczne wpisy km z zaznaczonych dni */
function sumKmClear(cells) {
  const p = curPraca(); const list = [];
  for (const x of cells) { if (!x.row || !x.row.sum || !x.col.date) continue; for (const t of obiegDayInfo(p, x.row.ob, x.col.date).veh) { const id = resolveVeh2(t) || t; if (S.kmpk && S.kmpk[id] && S.kmpk[id][x.col.date] != null) list.push({ id, d: x.col.date, n: null }); } }
  if (list.length) sumKmApply(list, 'Usunięcie ręcznego stanu km');
  return list.length;
}
