/* agP: po awarii (brak prądu, zabity program, wyłączony komputer) program wraca DOKŁADNIE tam, gdzie był:
   ta sama zakładka, ta sama aktywna komórka i zaznaczenie, to samo przewinięcie (osobno dla każdej zakładki – jak arkusze w Excelu),
   niezatwierdzony wpis wraca otwarty w komórce. Stan widoku: localStorage + kopia w IndexedDB (zapis wymuszony na dysk). */
const VST_KEY = 'pracaSA.viewst', VST_MAX = 80;
const vstOff = () => (typeof X2RO !== 'undefined' && X2RO);
const vstLsKey = () => VST_KEY + ((typeof LIVE !== 'undefined' && LIVE.mode === 'view') || /#podglad=/.test(location.hash) ? '.view' : '');
let VST = (() => { try { const o = JSON.parse(localStorage.getItem(vstLsKey()) || 'null'); if (o && o.m && typeof o.m === 'object') return o; } catch (e) { } return { t: 0, m: {} }; })();
let VST_BUSY = 0, VST_READY = false, VST_SHOWN = null, VST_Q = 0, VST_DT = 0, VST_DLAST = 0, VST_USER = 0, VST_JS = '';
const vstRid = x => x == null ? null : (x.r && x.r.uid != null ? x.r.uid : (x.id ?? x.uid ?? null));
/* odczyt stanu widocznego arkusza (key = zakładka, do której należy widoczna siatka) */
function vstRead(key) {
  if (!key || typeof S === 'undefined' || !S || S.view !== 'grid') return null;
  if (key.startsWith('p:')) {
    const w = $('#gridwrap'); if (!w || w.style.display === 'none' || !w.isConnected || typeof G === 'undefined' || !G.rows || !G.rows.length || G._pid !== key.slice(2)) return null;
    const s = G.sel, cl = G.cols[s.c] || {}, ca = G.cols[s.ac] || {};
    return { r: s.r, c: s.c, ar: s.ar, ac: s.ac, u: vstRid(G.rows[s.r]), ua: vstRid(G.rows[s.ar]), ck: cl.date || cl.k || null, cka: ca.date || ca.k || null, st: w.scrollTop, sl: w.scrollLeft };
  }
  const sh = typeof XA !== 'undefined' && XA.sh(); if (!sh || !sh.wrap || !sh.wrap.isConnected || !sh.sel) return null;
  const s = sh.sel, rows = sh.rows, cols = sh.cols;
  return { r: s.r, c: s.c, ar: s.ar, ac: s.ac, u: vstRid(rows[s.r]), ua: vstRid(rows[s.ar]), ck: (cols[s.c] || {}).k || null, cka: (cols[s.ac] || {}).k || null, st: sh.wrap.scrollTop, sl: sh.wrap.scrollLeft };
}
function vstCap() {
  VST_Q = 0; if (VST_BUSY || vstOff() || !VST_READY) return; // przed odczytem kopii z IndexedDB nie nadpisuj zapamiętanego widoku
  if (typeof LIVE !== 'undefined' && LIVE.mode === 'view' && !LIVE.got) return; // podgląd przed pierwszymi danymi – arkusz jeszcze pusty, zakładka domyślna
  try { const A = { tab: curTabKey(), cur: S.cur, view: S.view }, P = VST.act || {}; if (A.tab !== P.tab || A.cur !== P.cur || A.view !== P.view) { VST.act = A; VST.t = Math.max(Date.now(), (VST.t || 0) + 1); vstPersist(); } } catch (e) { } // otwarta zakładka/ekran (podgląd nie zapisuje danych – tylko to)
  const key = VST_SHOWN; if (!key) return; let o; try { o = vstRead(key); } catch (e) { return; } if (!o) return;
  const p = VST.m[key]; if (p && ['r', 'c', 'ar', 'ac', 'st', 'sl', 'u'].every(k => p[k] === o[k])) return;
  o.t = Date.now(); VST.m[key] = o; VST.t = o.t; vstPersist();
}
function vstSoon() { if (!VST_Q && !VST_BUSY) VST_Q = setTimeout(vstCap, 30); }
function vstPersist(now) {
  const ks = Object.keys(VST.m); if (ks.length > VST_MAX) ks.sort((a, b) => (VST.m[a].t || 0) - (VST.m[b].t || 0)).slice(0, ks.length - VST_MAX).forEach(k => delete VST.m[k]);
  const js = JSON.stringify(VST); if (js === VST_JS && !now) return; VST_JS = js;
  try { localStorage.setItem(vstLsKey(), js); } catch (e) { }
  // kopia odporna na nagłe wyłączenie (IndexedDB, zapis wymuszony) – nie częściej niż co 150 ms
  const go = () => { VST_DT = 0; VST_DLAST = Date.now(); if (typeof durKV === 'function') durKV(vstLsKey() === VST_KEY ? 'VIEWST' : 'VIEWST.view', VST_JS); };
  if (now) { clearTimeout(VST_DT); go(); } else if (!VST_DT) VST_DT = setTimeout(go, Math.max(0, 150 - (Date.now() - VST_DLAST)));
}
function vstFind(list, id, i, f) { if (id != null && list[i] && f(list[i]) === id) return i; if (id != null) { const j = list.findIndex(x => f(x) === id); if (j >= 0) return j; } return i; }
/* przywrócenie zapamiętanego widoku zakładki (po starcie i przy każdym przejściu na zakładkę) */
function vstApply(key, scrollOnly) {
  const o = VST.m[key]; if (!o || typeof S === 'undefined' || S.view !== 'grid') return false;
  if ((typeof G !== 'undefined' && G.ed) || (SimpleSheet.active && SimpleSheet.active.ed)) return true; // trwa wpis – nie ruszaj
  VST_BUSY++;
  try {
    let w;
    if (key.startsWith('p:')) {
      if (!XA.grid() || G._pid !== key.slice(2)) return false; w = $('#gridwrap');
      if (!scrollOnly) { const cf = c => c.date || c.k || null;
        const r = vstFind(G.rows, o.u, o.r, vstRid), ar = vstFind(G.rows, o.ua, o.ar, vstRid), c = vstFind(G.cols, o.ck, o.c, cf), ac = vstFind(G.cols, o.cka, o.ac, cf);
        Object.assign(G.sel, { r, c, ar, ac }); clampSel(); paintSel(); }
      w.scrollLeft = o.sl || 0; w.scrollTop = o.st || 0; G._sx = w.scrollLeft; G._sy = w.scrollTop;
    } else {
      const sh = XA.sh(); if (!sh || !sh.wrap || !sh.wrap.isConnected) return false; w = sh.wrap;
      if (!scrollOnly) { const cf = c => c.k || null, rows = sh.rows, cols = sh.cols;
        Object.assign(sh.sel, { r: vstFind(rows, o.u, o.r, vstRid), ar: vstFind(rows, o.ua, o.ar, vstRid), c: vstFind(cols, o.ck, o.c, cf), ac: vstFind(cols, o.cka, o.ac, cf) }); sh.clamp(); sh.paint(); }
      w.scrollLeft = o.sl || 0; w.scrollTop = o.st || 0;
    }
    return Math.abs(w.scrollTop - (o.st || 0)) < 2 && Math.abs(w.scrollLeft - (o.sl || 0)) < 2;
  } catch (e) { console.warn('vst', e); return false; } finally { VST_BUSY--; }
}
/* przewinięcie po dopasowaniu szerokości kolumn (arkusze dopasowują się chwilę po narysowaniu) – dopóki użytkownik sam nic nie ruszył */
function vstApplyLate(key) {
  const u0 = VST_USER; let n = 0;
  const again = () => { if (VST_USER !== u0 || VST_SHOWN !== key || curTabKey() !== key) return; const ok = vstApply(key, true); if (!ok && ++n < 12) setTimeout(again, 120); };
  requestAnimationFrame(() => setTimeout(again, 0));
}
['pointerdown', 'wheel', 'keydown', 'touchstart'].forEach(ev => addEventListener(ev, () => { VST_USER++; }, { capture: true, passive: true }));
document.addEventListener('scroll', e => { if (!VST_BUSY && e.target && e.target.nodeType === 1 && (e.target.id === 'gridwrap' || e.target.classList.contains('ss'))) vstSoon(); }, { capture: true, passive: true });
(() => {
  const oR = renderSheet; renderSheet = function () {
    if (VST_SHOWN && !VST_BUSY) { clearTimeout(VST_Q); vstCap(); } // stan zakładki, którą właśnie opuszczamy / przerysowujemy
    // przerysowanie w tle (np. dane z drugiego okna / przykłady po starcie) nie może zgubić tekstu, który ktoś właśnie wpisuje w komórce
    let ke = null; try { const s0 = SimpleSheet.active, e0 = s0 && s0.ed; if (e0 && e0.inp && s0.wrap && s0.wrap.isConnected && VST_SHOWN === curTabKey()) ke = { k: VST_SHOWN, v: e0.inp.value, a: e0.inp.selectionStart, b: e0.inp.selectionEnd, u: vstRid(e0.row), c: e0.col && e0.col.k, q: e0.quick }; } catch (e) { }
    let r; VST_BUSY++; try { r = oR.apply(this, arguments); } finally { VST_BUSY--; }
    try { const k = curTabKey(); if (S.view === 'grid') { VST_SHOWN = k; if (VST.m[k] && !vstApply(k)) vstApplyLate(k); vstSoon(); } } catch (e) { console.warn('vst', e); }
    if (ke && ke.k === curTabKey()) try { const sh = XA.sh(); if (sh && !sh.ed) { const ri = sh.rows.findIndex(x => vstRid(x) === ke.u), ci = sh.cols.findIndex(c => c.k === ke.c);
      if (ri >= 0 && ci >= 0) { VST_BUSY++; try { sh.setSel(ri, ci); sh.edit(ke.v); } finally { VST_BUSY--; } if (sh.ed && sh.ed.inp) { sh.ed.quick = ke.q; try { sh.ed.inp.setSelectionRange(ke.a, ke.b); } catch (e) { } } } } } catch (e) { console.warn('vst ed', e); }
    return r; };
  const oP = paintSel; paintSel = function () { const r = oP.apply(this, arguments); vstSoon(); return r; };
  const P = SimpleSheet.prototype, oSP = P.paint; P.paint = function () { const r = oSP.apply(this, arguments); if (this === SimpleSheet.active) vstSoon(); return r; };
  const oV = showView; showView = function (v) { if (VST_SHOWN && S.view === 'grid' && !VST_BUSY) { clearTimeout(VST_Q); vstCap(); } return oV.apply(this, arguments); };
})();
addEventListener('pagehide', () => { try { clearTimeout(VST_Q); vstCap(); vstPersist(true); } catch (e) { } });
document.addEventListener('visibilitychange', () => { if (document.hidden) try { clearTimeout(VST_Q); vstCap(); vstPersist(true); } catch (e) { } });
/* przy starcie: kopia z IndexedDB, gdy nowsza niż localStorage (localStorage trafia na dysk z opóźnieniem) */
Promise.resolve(typeof DUR_READY !== 'undefined' ? DUR_READY : null).catch(() => { }).then(async () => {
  try {
    if (vstOff() || typeof durGet !== 'function') return;
    const u0 = VST_USER; let d = null; try { d = JSON.parse((await durGet(vstLsKey() === VST_KEY ? 'VIEWST' : 'VIEWST.view')) || 'null'); } catch (e) { }
    if (!d || !d.m || typeof d.m !== 'object') return;
    let ch = false; for (const k in d.m) { const a = VST.m[k], b = d.m[k]; if (b && (!a || (b.t || 0) > (a.t || 0))) { VST.m[k] = b; ch = true; } } // każda zakładka osobno – nowszy wpis wygrywa
    if (d.act && (!VST.act || (d.t || 0) > (VST.t || 0))) { VST.act = d.act; ch = true;
      // podgląd: dane z sieci przyszły, zanim odczytano zapis z dysku – przejdź na zakładkę sprzed zamknięcia (o ile użytkownik niczego nie kliknął)
      try { if (VST_USER === u0 && typeof LIVE !== 'undefined' && LIVE.mode === 'view' && LIVE.got && d.act.tab && d.act.tab !== curTabKey() && sheetTabsAll().some(x => (x.key || x.k) === d.act.tab)) openTab(d.act.tab); } catch (e) { } }
    if (!ch) return; VST.t = Math.max(VST.t || 0, d.t || 0); try { localStorage.setItem(vstLsKey(), JSON.stringify(VST)); } catch (e) { }
    if (VST_USER === u0 && VST_SHOWN && VST.m[VST_SHOWN] && VST_SHOWN === curTabKey()) { if (!vstApply(VST_SHOWN)) vstApplyLate(VST_SHOWN); }
  } finally { VST_READY = true; vstSoon(); }
});

/* ---------- niezatwierdzony wpis: po starcie komórka znów jest w trakcie edycji, z tym samym tekstem (Enter – zatwierdź, Esc – anuluj) ---------- */
async function agpDraftPraca() {
  let d = null; try { d = JSON.parse(localStorage.getItem(DRAFT_KEY) || 'null'); } catch (e) { }
  if (!d) return; if (typeof LIVE !== 'undefined' && LIVE.mode === 'view') return; if (vstOff()) return;
  const p = S.prace.find(x => x.id === d.p); if (!p) { draftClear(); return; }
  let v = String(d.v || '').trim(); if (d.date) v = v.toUpperCase().replace(/\s*\+\s*/g, '+'); if (d.k === 'm1' || d.k === 'm2') v = v.toUpperCase();
  const cur = d.date ? getCell(p, d.u, d.date) : ((findRow(p, d.u) || {}).r || {})[d.k];
  if (String(cur ?? '') === v) { draftClear(); return; }
  if (S.view !== 'grid' || curTabKey() !== 'p:' + p.id) { openTab('p:' + p.id); await new Promise(r => setTimeout(r, 300)); }
  if (!G.ed && !$('.uiov,.modal-bg') && G._pid === p.id) {
    const ri = G.rows.findIndex(x => x && x.r && x.r.uid === d.u && !x.sum), ci = G.cols.findIndex(c => d.date ? c.date === d.date : (!c.date && c.k === d.k));
    if (ri >= 0 && ci >= 0) { Object.assign(G.sel, { r: ri, c: ci, ar: ri, ac: ci }); paintSel(); try { ensureVisible(ri, ci); } catch (e) { }
      startEdit(String(d.v)); if (G.ed) { toast('Przywrócono niezatwierdzony wpis „' + d.v + '” – Enter zatwierdza, Esc anuluje', 'ok'); return; } }
  }
  // komórki nie da się otworzyć (np. ukryta filtrem) – jak dawniej: zapytaj i wpisz
  const gdzie = `${p.name}, obieg ${d.ob}${d.nr ? ', poc. ' + d.nr : ''}${d.date ? ', ' + plDate(d.date) : ', kolumna ' + d.k}`;
  const ok = await uiConfirm(`Przy ostatnim zamknięciu programu (${fmtWhen(d.t)}) wpisywałeś i nie zatwierdziłeś:\n„${d.v}”\n(${gdzie})\n\nWpisać to teraz?`);
  draftClear(); if (!ok) return;
  applyChanges([{ u: d.u, f: d.f, v: d.k === 'km' ? (parseFloat(v.replace(',', '.')) || 0) : v }], 'przywrócony niezatwierdzony wpis');
  if (typeof gotoRowUid === 'function') try { gotoRowUid(d.u); } catch (e) { }
  toast('Wpisano: ' + v, 'ok');
}
async function agpDraftX2() {
  let d = null; try { d = JSON.parse(localStorage.getItem(X2_DRAFT) || 'null'); } catch (e) { }
  if (!d || !d.tab) return; if (typeof LIVE !== 'undefined' && LIVE.mode === 'view') return; if (vstOff()) return;
  if (!sheetTabsAll().map(x => x.k || x.key || x).includes(d.tab)) { x2DraftClear(); return; }
  if (S.view !== 'grid' || curTabKey() !== d.tab) { openTab(d.tab); await new Promise(r => setTimeout(r, 400)); }
  const find = sh => { let row = null, col = null; if (d.fk) for (const rw of sh.rows) { for (const cl of sh.cols) { let k = null; try { k = sh.fmtKey(rw, cl); } catch (e) { } if (k === d.fk) { row = rw; col = cl; break; } } if (row) break; } if (!row) { row = sh.rows[d.r]; col = sh.cols[d.c]; } return [row, col]; };
  let sh = SimpleSheet.active; if (!sh || !sh.rows || !sh.wrap || !sh.wrap.isConnected) return;
  let [row, col] = find(sh);
  if (!row || !col || !sh.canEdit(row, col)) { x2DraftClear(); return; }
  const now = String(sh.val(row, col) ?? '').trim(), v = String(d.v || '').trim();
  if (now === v || now !== String(d.orig || '').trim()) { x2DraftClear(); return; } // już wpisane albo komórka zmieniona w międzyczasie
  if (!sh.ed && !$('.uiov,.modal-bg')) { const ri = sh.rows.indexOf(row), ci = sh.cols.indexOf(col);
    try { sh.setSel(ri, ci); sh.edit(String(d.v)); } catch (e) { console.warn(e); }
    if (sh.ed && sh.ed.inp) { toast('Przywrócono niezatwierdzony wpis „' + d.v + '” – Enter zatwierdza, Esc anuluje', 'ok'); return; } }
  const ok = await uiConfirm(`Przy ostatnim zamknięciu programu (${fmtWhen(d.t)}) wpisywałeś i nie zatwierdziłeś:\n„${d.v}”\n(${d.nm || 'arkusz'})\n\nWpisać to teraz?`);
  x2DraftClear(); if (!ok) return;
  if (curTabKey() !== d.tab) { openTab(d.tab); await new Promise(r => setTimeout(r, 300)); }
  sh = SimpleSheet.active; if (!sh || !sh.wrap || !sh.wrap.isConnected) return; [row, col] = find(sh);
  if (!row || !col || !sh.canEdit(row, col)) { toast('Nie udało się wpisać – komórka zmieniła się', 'warn'); return; }
  sh.set([{ row, col, v }], (d.nm || 'Arkusz') + ': przywrócony niezatwierdzony wpis');
  toast('Wpisano: ' + v, 'ok');
}
draftBootCheck = async function () { try { await DUR_READY; } catch (e) { } await agpDraftPraca().catch(e => console.warn(e)); await agpDraftX2().catch(e => console.warn(e)); };

/* ---------- zapis na dysk (IndexedDB): wszystko, co czeka (dane + niezatwierdzony wpis + widok), w JEDNEJ transakcji z wymuszonym zapisem –
   krótsze okno, w którym nagłe wyłączenie mogłoby zgubić ostatnią zmianę ---------- */
let DURP_KV = new Map();
function durPutAll(rec, kv) {
  if (typeof X2RO !== 'undefined' && X2RO) return Promise.resolve();
  return durOpen().then(db => new Promise(res => { let tx; try { tx = db.transaction('kv', 'readwrite', { durability: 'strict' }); } catch (e) { tx = db.transaction('kv', 'readwrite'); }
    const st = tx.objectStore('kv'); for (const [k, v] of kv) v == null ? st.delete(k) : st.put(v, k); if (rec) st.put(rec, 'S');
    try { if (tx.commit) tx.commit(); } catch (e) { } // zatwierdź od razu – nie czekaj, aż program skończy rysowanie
    tx.oncomplete = tx.onerror = tx.onabort = () => res(); })).catch(() => { });
}
durKV = function (k, v) { DURP_KV.set(k, v); durFlush(); };
// bez czekania na poprzedni zapis: IndexedDB i tak wykonuje transakcje zapisu w kolejności utworzenia, a nowy stan trafia na dysk o kilkadziesiąt ms wcześniej
durFlush = function () {
  if (!DUR_BOOTED || !(DUR_PEND || DURP_KV.size)) return; const r = DUR_PEND, kv = DURP_KV; DUR_PEND = null; DURP_KV = new Map(); DUR_RUN = true;
  durPutAll(r, kv).then(() => { DUR_RUN = false; });
};

/* ---------- dwa okna programu naraz (aplikacja z ikonki + karta w przeglądarce): okna widzą nawzajem swoje zmiany,
   żadne nie nadpisuje danych drugiego starszym stanem (scalanie jak w pracy na żywo: moje zmiany + cudze zmiany) ---------- */
let MW_BASE = null, MW_T = 0, MW_DEF = 0;
const mwOff = () => vstOff() || (typeof LIVE !== 'undefined' && LIVE.mode === 'view') || /#podglad=/.test(location.hash);
function mwParts(st) { const keep = S; S = st; try { return liveParts(); } finally { S = keep; } }
function mwMerge(base, mine, theirs) {
  const B = mwParts(base), M = mwParts(mine), T = mwParts(theirs), out = {};
  const ARR = new Set(['c~fuel', 'c~praceIds', 'c~fleet', 'c~drivers']);
  for (const k of new Set([...Object.keys(B), ...Object.keys(M), ...Object.keys(T)])) {
    const b = B[k], m = M[k], t = T[k]; let v;
    if (m === b) v = t; else if (t === b || t === m) v = m; else if (m === undefined || t === undefined) v = m !== undefined ? m : t;
    else v = k.startsWith('o~') ? liveMergeOb(b || '{"ob":null,"cells":{}}', m, t) : ARR.has(k) ? liveMergeArr(b || '[]', m, t) : (k.startsWith('c~') || k.startsWith('p~')) ? liveMergeObj(b || '{}', m, t) : m;
    if (v !== undefined) out[k] = v;
  }
  const ns = liveBuild(out); if (!ns) return null;
  const js = x => JSON.stringify(x === undefined ? null : x);
  ns.rawPlans = js(mine.rawPlans) === js(base.rawPlans) ? theirs.rawPlans : mine.rawPlans;
  const lk = e => (e && e.t) + '|' + (e && e.txt); const seen = new Set();
  ns.log = [...(theirs.log || []), ...(mine.log || [])].filter(e => { const k = lk(e); if (seen.has(k)) return false; seen.add(k); return true; }).sort((a, b) => String(b.t).localeCompare(String(a.t))).slice(0, 300);
  for (const k of LIVE_KEEP) if (mine[k] !== undefined) ns[k] = mine[k]; else delete ns[k];
  ns.settings = { ...(ns.settings || {}) }; for (const k of LIVE_KEEP_SET) { if (mine.settings && mine.settings[k] !== undefined) ns.settings[k] = mine.settings[k]; else delete ns.settings[k]; }
  for (const k in mine) if (k[0] === '_' && !(k in ns)) ns[k] = mine[k];
  for (const k in theirs) if (!(k in ns) && !(k in mine)) ns[k] = theirs[k];
  return ns;
}
const MW_H = new Map(); // ostatnie znane stany (moje zapisy i przejęte z drugiego okna) – wspólny przodek do scalania
function mwHist(t, js) { if (!js) return; MW_H.delete(t); MW_H.set(t, js); while (MW_H.size > 8) MW_H.delete(MW_H.keys().next().value); }
function mwBaseFor(th) { const b = th && th._mwb != null ? MW_H.get(th._mwb) : null; return JSON.parse(b || MW_BASE); }
function mwTheirs() { let raw = null; try { raw = localStorage.getItem(LS_KEY); } catch (e) { } if (!raw || raw === MW_BASE) return null; let th = null; try { th = JSON.parse(raw); } catch (e) { return null; } return th && th.v === 1 && (th._t || 0) > MW_T && Array.isArray(th.prace) ? [raw, th] : null; }
function mwSame(a, b) { try { return JSON.stringify(mwParts(a)) === JSON.stringify(mwParts(b)); } catch (e) { return false; } }
/* przed zapisem: jeśli drugie okno zapisało coś nowszego – najpierw scal (moje zmiany wygrywają tylko tam, gdzie je zrobiłem) */
function mwBeforeSave() {
  if (mwOff() || !MW_BASE) return; const x = mwTheirs();
  if (x) try { const ns = mwMerge(mwBaseFor(x[1]), S, x[1]); if (ns) { ns._t = Math.max(S._t || 0, x[1]._t || 0); mwHist(x[1]._t, x[0]); MW_BASE = x[0]; MW_T = x[1]._t || 0; S = prepState(ns); if (typeof DATA_REV !== 'undefined') DATA_REV++; try { MECH.invalidate(); } catch (e) { } setTimeout(mwRender, 0); } } catch (e) { console.warn('mw', e); }
  S._mwb = MW_T; // z jakiego stanu powstał ten zapis (drugie okno wie, co scalić)
}
function mwAfterSave(js) { MW_BASE = js; MW_T = S._t || 0; mwHist(MW_T, js); }
function mwRender() { try { const ae = document.activeElement; renderAll(); if (S.view !== 'grid') showView(S.view); if (ae && ae.isConnected && ae !== document.activeElement) ae.focus({ preventScroll: true }); } catch (e) { console.warn('mw', e); } }
/* drugie okno zapisało – weź jego zmiany (gdy tu nic nie czeka na zapis i nikt nie pisze w komórce) */
function mwAdopt() {
  clearTimeout(MW_DEF); if (mwOff() || !MW_BASE || typeof S === 'undefined' || !S) return;
  if (saveT || (typeof G !== 'undefined' && G.ed) || (SimpleSheet.active && SimpleSheet.active.ed) || $('.uiov,.modal-bg,.ctx') || (typeof LIVE !== 'undefined' && LIVE.applying)) { MW_DEF = setTimeout(mwAdopt, 300); return; }
  const x = mwTheirs(); if (!x) return;
  try { const ns = mwMerge(mwBaseFor(x[1]), S, x[1]); if (!ns) return; ns._t = x[1]._t; ns._e = x[1]._e; ns._mwb = x[1]._mwb;
    const need = !mwSame(ns, x[1]); // drugie okno nie znało moich ostatnich zmian – zapisz wynik scalenia
    S = prepState(ns); mwHist(x[1]._t, x[0]); MW_BASE = x[0]; MW_T = x[1]._t || 0; if (typeof DATA_REV !== 'undefined') DATA_REV++;
    try { MECH.invalidate(); } catch (e) { } try { const f = o => !o.snap; undoStack.splice(0, undoStack.length, ...undoStack.filter(f)); redoStack.splice(0, redoStack.length, ...redoStack.filter(f)); } catch (e) { }
    mwRender(); if (need) save(); else if (typeof liveSave === 'function') liveSave();
  } catch (e) { console.warn('mw', e); }
}
addEventListener('storage', e => { if (e.key === LS_KEY && e.newValue) mwAdopt(); });
addEventListener('DOMContentLoaded', () => setTimeout(() => { try { if (!MW_BASE) { MW_BASE = localStorage.getItem(LS_KEY); MW_T = (S && S._t) || 0; if (MW_BASE) { const t = JSON.parse(MW_BASE)._t || 0; if (t !== MW_T) MW_T = t; mwHist(MW_T, MW_BASE); } } } catch (e) { } }, 0));

/* ---------- podgląd na żywo bez internetu: po ponownym uruchomieniu ostatnio odebrane dane (zamiast „łączę…” bez końca) ---------- */
let VWC_T = 0, VWC_ACT = false, VWC_CACHED = false;
const vwcKey = () => 'VIEW~' + LIVE.room;
(() => {
  if (typeof liveApply !== 'function') return; const o = liveApply;
  liveApply = function () {
    if (LIVE.mode === 'view' && !LIVE.got && !VWC_ACT) { VWC_ACT = true; try { const a = VST.act; if (a && a.tab) { S.tab = a.tab; if (a.cur) S.cur = a.cur; if (a.view) S.view = a.view; } } catch (e) { } } // ta sama zakładka co przed zamknięciem
    const r = o.apply(this, arguments);
    if (LIVE.mode === 'view' && LIVE.got && !VWC_CACHED && LIVE.remote && LIVE.remote['c~praceIds']) { clearTimeout(VWC_T); VWC_T = setTimeout(() => { try { durKV(vwcKey(), JSON.stringify({ t: Date.now(), R: LIVE.remote, lr: LIVE.lastRemoteT || 0, by: LIVE.lastBy || '' })); } catch (e) { } }, 1500); }
    return r;
  };
  const oi = liveInit; liveInit = function () {
    const r = oi.apply(this, arguments);
    Promise.resolve(r).then(async () => {
      if (LIVE.mode !== 'view' || !LIVE.room) return;
      let c = null; try { c = JSON.parse((await durGet(vwcKey())) || 'null'); } catch (e) { } if (!c || !c.R || !c.R['c~praceIds']) return;
      for (let i = 0; i < 25 && !LIVE.got && navigator.onLine !== false; i++) await new Promise(x => setTimeout(x, 100)); // dane z sieci przychodzą zwykle od razu
      if (LIVE.got || (LIVE.remote && LIVE.remote['c~praceIds'])) return;
      for (let i = 0; i < 30 && !VST_READY; i++) await new Promise(x => setTimeout(x, 100)); // najpierw zapamiętana zakładka (z dysku)
      if (LIVE.got) return;
      VWC_CACHED = true; LIVE.remote = c.R; try { liveApply(); } finally { VWC_CACHED = false; }
      if (LIVE.got && !(LIVE.es && LIVE.es.readyState === 1)) { const w = new Date(c.lr || c.t).toLocaleString('pl-PL', { timeZone: 'Europe/Warsaw', day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' }); liveInd('● PODGLĄD · brak internetu – ostatnie dane z ' + w, 'warn', 'Pokazuję dane odebrane ostatnio. Po powrocie internetu odświeżą się same.'); }
    }).catch(e => console.warn('podgląd', e));
    return r;
  };
})();

/* kopia automatyczna co godzinę także po cofnięciu zegara komputera (ostatnia kopia „z przyszłości” nie blokuje nowych) */
(() => { if (typeof safeAfterSave !== 'function') return; const o = safeAfterSave; safeAfterSave = function () { try { if (!SAFE.lastSnap) SAFE.lastSnap = +(localStorage.getItem(SNAPT_KEY) || 0); if (SAFE.lastSnap > Date.now() + 60e3) SAFE.lastSnap = 0; } catch (e) { } return o.apply(this, arguments); }; })();

/* Samouczek */
try {
  if (typeof TUT !== 'undefined') { const i = TUT.findIndex(t => t.g === 'Nowości');
    TUT.splice(i < 0 ? TUT.length : i, 0, { g: 'Nowości', t: 'Brak prądu? Program wraca dokładnie tam, gdzie skończyłeś – także bez internetu', ic: '🔌',
      kw: 'prąd awaria zasilania wyłączenie komputera zamknięcie przywrócenie stan zaznaczenie przewinięcie zakładka niezatwierdzony wpis bez internetu offline dwa okna podgląd kopia',
      s: ['Pracuj normalnie – program zapisuje każdą zmianę od razu na dysku tego komputera, także bez internetu.',
        'Gdy zabraknie prądu albo komputer się wyłączy: włącz komputer i kliknij ikonkę programu – jak zawsze.',
        'Program otworzy się na <b>tej samej zakładce</b>, z tą samą zaznaczoną komórką i w tym samym miejscu arkusza. Każda zakładka pamięta swoje miejsce osobno – jak arkusze w Excelu.',
        'Jeśli pisałeś coś w komórce i nie nacisnąłeś Enter – ten tekst czeka w tej samej komórce. Naciśnij <b>Enter</b>, żeby go wpisać, albo <b>Esc</b>, żeby zrezygnować.',
        'Program otwarty w dwóch oknach naraz (ikonka i przeglądarka) – oba okna widzą swoje zmiany, nic się nie nadpisuje.'],
      tip: 'Bez internetu program działa normalnie. Podgląd na żywo pokazuje ostatnio odebrane dane, a zmiany zrobione bez internetu wyślą się same, gdy sieć wróci. W razie kłopotu: ⋯ Więcej → Kopie zapasowe.' });
  }
} catch (e) { }
