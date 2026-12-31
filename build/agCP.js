/* 10.60 MECHANIZM (22.12.2026, prośba dyspozytora): Sprawdź plan – lista błędów w Pracy, za przełącznikiem S.settings.chkPlan. Tylko czyta dane, niczego nie zmienia. Nie usuwać. */
/* Co sprawdza (otwarta Praca, wybrane dni):
   1) ten sam pojazd w 2 obiegach w tym samym czasie (jak „Konflikt taboru”),
   2) pojazd niedostępny w PK+PH (Chojnice, wyłączony, UTK, naprawa…), a wpisany do pociągu,
   3) pojazd po terminie P1 / ponad limit km od P1 (MECH.status … 'P1' = 'err'),
   4) kurs bez pojazdu (komórka pusta; „X” = nie kursuje – nie jest błędem),
   5) ten sam maszynista na 2 służbach w tym samym czasie,
   6) trzecia (i dalsza) nocka z rzędu – te same zasady co „Nocki” (agE: ageIsNight / agePart / ageWork), zasad nie zmieniamy.
   Klik w pozycję = przejście do komórki w tabeli (zaznaczona). Wyłączony przełącznik = brak przycisku, wszystko po staremu. */
const CP_CATS = [
  { k: 'veh2', ic: '🚆', t: 'Ten sam pojazd w 2 obiegach naraz' },
  { k: 'avail', ic: '🔧', t: 'Pojazd niedostępny (PK+PH), a jedzie' },
  { k: 'p1', ic: '⏱', t: 'Po terminie P1 / ponad limit km' },
  { k: 'noveh', ic: '❓', t: 'Kurs bez pojazdu' },
  { k: 'drv2', ic: '👤', t: 'Maszynista na 2 służbach naraz' },
  { k: 'n3', ic: '🌙', t: 'Trzecia nocka z rzędu' }
];
const CP = { scope: null, el: null, pid: null, t: null, sel: null };
const cpOn = () => !!(typeof S !== 'undefined' && S && S.settings && S.settings.chkPlan);
const cpD = d => d ? d.slice(8, 10) + '.' + d.slice(5, 7) : '';
const cpRes = t => (typeof resolveVeh2 === 'function' && resolveVeh2(t)) || t;
const cpX = v => /^\s*X\s*$/i.test(String(v || ''));
const cpHM = m => typeof ageHM === 'function' ? ageHM(m) : tfmt(m);

/* rdzeń – tylko odczyt. p = Praca, dates = lista dni (ISO) z tej Pracy */
function cpCheck(p, dates) {
  const out = {}; for (const c of CP_CATS) out[c.k] = [];
  if (!p || !p.obiegi) return out;
  const all = new Set(pracaDates(p)); dates = (dates || [...all]).filter(d => all.has(d));
  const runs = (r, d) => !r.strike && runsOn(r, d);
  const occD = new Map(); // d -> Map(vid -> [{ob,r,sp}])
  for (const d of dates) {
    const occ = new Map();
    for (const ob of p.obiegi) for (const r of ob.rows) {
      if (!runs(r, d)) continue; const v = getCell(p, r.uid, d); if (!v) continue;
      const sp = rowSpan(r, d);
      for (const vid of [...new Set(vehTokens(v).map(cpRes))]) { if (!occ.has(vid)) occ.set(vid, []); occ.get(vid).push({ ob, r, sp }); }
    }
    occD.set(d, occ);
  }
  // 1) ten sam pojazd w 2 obiegach w tym samym czasie
  for (const d of dates) for (const [vid, L] of occD.get(d)) { const done = new Set();
    for (let i = 0; i < L.length; i++) for (let j = i + 1; j < L.length; j++) { const a = L[i], b = L[j];
      if (a.ob === b.ob || !a.sp || !b.sp) continue;
      if (a.sp[0] < b.sp[1] - 1 && b.sp[0] < a.sp[1] - 1) { const k = [a.ob.id, b.ob.id].sort().join('/'); if (done.has(k)) continue; done.add(k);
        out.veh2.push({ k: 'veh2', d, u: b.r.uid, vid, txt: `${cpD(d)}: ${vid} naraz w ${a.ob.id} (${a.r.nr} ${a.r.odj}) i ${b.ob.id} (${b.r.nr} ${b.r.odj})` }); } } }
  // 2) pojazd niedostępny, a jedzie
  const avOf = (vid, d) => { try { return MECH.veh(vid) ? MECH.avail(vid, d) : 'GD'; } catch (e) { return 'GD'; } };
  for (const d of dates) for (const [vid, L] of occD.get(d)) { const av = avOf(vid, d); if (av !== 'X' && av !== 'UTK' && av !== 'NAPR') continue; /* 10.84: Chojnice / inna miejscowość w naszych obiegach (tura na wymianę) – bez ostrzeżenia; tylko wyłączone */ const seen = new Set();
    for (const x of L) { if (seen.has(x.ob.id)) continue; seen.add(x.ob.id);
      const lb = av === 'CH' ? 'w Chojnicach' : ((MECH.availLabel && MECH.availLabel[av]) || av);
      out.avail.push({ k: 'avail', d, u: x.r.uid, vid, av, txt: `${cpD(d)}: ${vid} – ${lb} (PK+PH), a jedzie w ${x.ob.id} (${x.r.nr} ${x.r.odj})` }); } }
  // 3) po terminie P1 / ponad limit km (jedno zgłoszenie na pojazd, od pierwszego takiego dnia)
  { const first = new Map();
    for (const d of dates) for (const [vid, L] of occD.get(d)) { if (!MECH.veh(vid) || avOf(vid, d) !== 'GD') continue; let st = null; try { st = MECH.status(vid, 'P1', d); } catch (e) { }
      if (!st || st.lv !== 'err') continue; const f = first.get(vid); if (f) { f.n++; continue; }
      first.set(vid, { k: 'p1', d, u: L[0].r.uid, vid, n: 1, why: (st.parts || []).filter(s => /przekroczono|po terminie/.test(s)).join(', ') || 'po terminie', ob: L[0].ob.id, nr: L[0].r.nr }); }
    for (const x of first.values()) { x.txt = `${x.vid}: P1 – ${x.why}; jedzie ${cpD(x.d)} (${x.ob} ${x.nr})${x.n > 1 ? ` i jeszcze ${x.n - 1} dni` : ''}`; delete x.why; delete x.ob; delete x.nr; out.p1.push(x); } }
  // 4) kurs bez pojazdu (jedna pozycja na obieg i dzień); „X” = nie kursuje – nie liczy się
  for (const d of dates) for (const ob of p.obiegi) {
    const rr = ob.rows.filter(r => runs(r, d)); if (!rr.length) continue;
    const vis = rr.filter(r => !cpX(getCell(p, r.uid, d))); const miss = vis.filter(r => !getCell(p, r.uid, d)); if (!miss.length) continue;
    out.noveh.push({ k: 'noveh', d, u: miss[0].uid, ob: ob.id, n: miss.length, txt: `${cpD(d)}: ${ob.id} – ${miss.length === vis.length ? 'cały dzień bez pojazdu (' + plN(miss.length, 'kurs', 'kursy', 'kursów') + ')' : plN(miss.length, 'kurs', 'kursy', 'kursów') + ' bez pojazdu, od ' + miss[0].nr + ' ' + miss[0].odj}` });
  }
  // maszyniści w tej Pracy: X -> Map(sl -> [wiersze z X])
  const who = new Map();
  for (const ob of p.obiegi) for (const r of ob.rows) { if (r.strike) continue; let pr = []; try { pr = ageRowPairs(r); } catch (e) { }
    for (const [sl, X] of pr) { if (!who.has(X)) who.set(X, new Map()); const m = who.get(X); if (!m.has(sl)) m.set(sl, []); if (!m.get(sl).includes(r)) m.get(sl).push(r); } }
  // 5) ten sam maszynista na 2 służbach w tym samym czasie
  { const splitC = new Map(); const split = sl => { if (!splitC.has(sl)) { let s = null; try { s = agsSplit(p, sl); } catch (e) { } splitC.set(sl, s); } return splitC.get(sl); };
    const ivs = (sl, rows, d) => { const sp = split(sl); const parts = sp ? [rows.filter(r => sp.top.has(r.uid)), rows.filter(r => !sp.top.has(r.uid))] : [rows]; const o = [];
      for (const P of parts) { let a = null, b = null, r0 = null; for (const r of P) { if (!runs(r, d)) continue; const s = rowSpan(r, d); if (!s) continue; if (a == null || s[0] < a) { a = s[0]; r0 = r; } if (b == null || s[1] > b) b = s[1]; } if (a != null) o.push({ a, b, r: r0 }); } return o; };
    for (const [X, m] of who) { if (m.size < 2) continue; const sls = [...m.keys()]; const grp = new Map();
      for (const d of dates) { const I = sls.map(sl => ({ sl, iv: ivs(sl, m.get(sl), d) }));
        for (let i = 0; i < I.length; i++) for (let j = i + 1; j < I.length; j++) for (const A of I[i].iv) for (const B of I[j].iv) {
          if (!(A.a < B.b && B.a < A.b)) continue; const k = I[i].sl + '|' + I[j].sl; const g = grp.get(k);
          if (g) { if (g.last !== d) { g.n++; g.last = d; } continue; }
          grp.set(k, { k: 'drv2', d, u: B.r.uid, X, n: 1, last: d, txt0: `${X}: służba ${I[i].sl} (${cpHM(A.a)}–${cpHM(A.b)}) i ${I[j].sl} (${cpHM(B.a)}–${cpHM(B.b)}) w tym samym czasie` }); } }
      for (const g of grp.values()) { g.txt = `${cpD(g.d)}: ${g.txt0}${g.n > 1 ? ` – ${g.n} dni` : ''}`; delete g.txt0; delete g.last; out.drv2.push(g); } } }
  // 6) trzecia nocka z rzędu – wykrywanie z „Nocek” (agE), bez zmian zasad
  try { if (typeof ageWork === 'function') { const idx = ageSlIndex(), owner = ageDayOwner(); const dset = new Set(dates);
    for (const [X, m] of who) { let W = null; const nights = []; // noce w TEJ Pracy
      for (const [sl, rows0] of idx(p)) { const rows = rows0; if (!rows.some(r => ageRowPairs(r).some(([s, n]) => s === sl && n === X))) continue; const pt = agePart(p, sl, rows, X);
        for (const d of dates) { if (!owner(p, d)) continue; if (ageStart(pt.rows, d) == null) continue; if (!(pt.night || ageIsNight(pt.rows, d))) continue;
          const r = pt.rows.find(q => !q.strike && runsOn(q, d) && ageRowPairs(q).some(([s, n]) => s === sl && n === X)) || pt.rows.find(q => !q.strike && runsOn(q, d)); nights.push({ d, sl, r }); } }
      if (!nights.length) continue; W = W || ageWork(X, new Set(), idx, owner);
      const isN = d => { const o = W.get(d); return !!(o && o.night); }; const hit = new Map();
      for (const x of nights) { if (!dset.has(x.d) || hit.has(x.d)) continue; let L = 0; for (let o = addDays(x.d, -1); isN(o); o = addDays(o, -1)) L++; if (L >= 2) hit.set(x.d, { ...x, n: L + 1 }); }
      if (!hit.size) continue; const H = [...hit.values()].sort((a, b) => a.d.localeCompare(b.d));
      out.n3.push({ k: 'n3', d: H[0].d, u: H[0].r && H[0].r.uid, X, n: H.length, days: H.map(x => x.d), txt: `${X}: ${H[0].n}. nocka z rzędu (sł. ${H[0].sl}) – ${H.slice(0, 6).map(x => cpD(x.d)).join(', ')}${H.length > 6 ? ` i jeszcze ${H.length - 6}` : ''}` }); } } } catch (e) { console.warn('cp n3', e); }
  for (const c of CP_CATS) out[c.k].sort((a, b) => a.d.localeCompare(b.d));
  return out;
}

/* ---------- okienko (panel z boku – tabela zostaje widoczna) ---------- */
function cpDates(p) { const all = pracaDates(p), t = todayIso(); const sc = CP.scope || (all.includes(t) || (all[0] < t && all[all.length - 1] > t) ? 'od' : 'mies');
  if (sc === 'dz') { let d = null; try { const c = G.cols[G.sel.c]; d = c && c.date; } catch (e) { } if (!d || !all.includes(d)) d = all.includes(t) ? t : all[0]; return { sc, ds: d ? [d] : [], lbl: 'dzień ' + plDate(d || t) }; }
  if (sc === 'od') { const ds = all.filter(d => d >= t); return { sc, ds, lbl: ds.length ? 'od dziś (' + cpD(t) + ') do końca' : 'od dziś – w tej Pracy nie ma już dni (wybierz „Cały miesiąc”)' }; }
  return { sc, ds: all, lbl: 'cały miesiąc' }; }
function cpClose() { try { CP.el && CP.el.remove(); } catch (e) { } CP.el = null; clearTimeout(CP.t); }
function cpOpen() { if (!cpOn()) return; if (CP.el) { cpRender(); return; } const el = h('div', { class: 'cp60', role: 'dialog', 'aria-label': 'Sprawdź plan',
    style: 'position:fixed;right:10px;top:120px;bottom:44px;width:440px;max-width:94vw;z-index:8500;background:#fff;border:2px solid #0b3d91;border-radius:12px;box-shadow:0 10px 34px rgba(0,0,0,.3);display:flex;flex-direction:column;font-family:Calibri,Carlito,Arial,sans-serif;color:#1d2b3e' });
  el.addEventListener('keydown', e => { if (e.key === 'Escape') { e.preventDefault(); cpClose(); } });
  CP.el = el; document.body.append(el); cpRender(); }
function cpRender() { const el = CP.el; if (!el) return; const p = curPraca(); if (!p) return; CP.pid = p.id;
  const { sc, ds, lbl } = cpDates(p); let R; try { R = cpCheck(p, ds); } catch (e) { console.warn('cp', e); R = null; }
  el.innerHTML = '';
  const sb = (k, t) => h('button', { class: 'btn sm' + (sc === k ? ' pri' : ''), onclick: () => { CP.scope = k; cpRender(); } }, t);
  el.append(h('div', { style: 'display:flex;align-items:center;justify-content:space-between;padding:10px 12px;border-bottom:2px solid #0b3d91;font-weight:800;font-size:17px;color:#0b3d91' },
    h('span', {}, '✔ Sprawdź plan'), h('span', { style: 'display:flex;gap:6px' }, h('button', { class: 'btn sm', title: 'Sprawdź jeszcze raz', onclick: () => cpRender() }, '🔄'), h('button', { class: 'btn sm', title: 'Zamknij (Esc)', onclick: cpClose }, '✕'))),
    h('div', { style: 'padding:6px 12px;font-size:13px;border-bottom:1px solid #d5dbe3' }, h('div', { style: 'margin-bottom:4px' }, h('b', {}, p.name), ' · ', lbl), h('div', { style: 'display:flex;gap:6px;flex-wrap:wrap' }, sb('dz', 'Zaznaczony dzień'), sb('od', 'Od dziś'), sb('mies', 'Cały miesiąc'))));
  const body = h('div', { style: 'overflow:auto;padding:6px 12px;flex:1' }); el.append(body);
  if (!R) { body.append(h('div', { style: 'padding:12px' }, 'Nie udało się sprawdzić – spróbuj 🔄.')); return; }
  const tot = CP_CATS.reduce((a, c) => a + R[c.k].length, 0);
  if (!tot) { body.append(h('div', { class: 'cpok', style: 'padding:18px 6px;font-size:20px;font-weight:800;color:#13803d;text-align:center' }, 'Brak błędów ✔')); }
  for (const c of CP_CATS) { const L = R[c.k]; const n = L.length;
    const det = h('details', { class: 'cpcat', 'data-k': c.k, style: 'margin:6px 0;border:1px solid #d5dbe3;border-radius:8px' });
    if (n) det.open = true;
    det.append(h('summary', { style: 'padding:6px 8px;cursor:pointer;font-weight:800;font-size:15px;color:' + (n ? '#b00018' : '#13803d') }, `${c.ic} ${c.t}: `, h('span', { class: 'cpn' }, String(n)), n ? '' : ' ✔'));
    const box = h('div', { style: 'padding:0 6px 6px' });
    for (const it of L.slice(0, 300)) box.append(h('button', { class: 'cpit', style: 'display:block;width:100%;text-align:left;margin:2px 0;padding:5px 8px;border:1px solid #e2e6ec;border-radius:6px;background:#fafbfd;font:inherit;font-size:14px;cursor:pointer', title: 'Kliknij – przejdź do komórki w tabeli', onclick: e => { for (const b of el.querySelectorAll('.cpit.on')) { b.classList.remove('on'); b.style.background = '#fafbfd'; } e.currentTarget.classList.add('on'); e.currentTarget.style.background = '#e6efff'; cpJump(it); } }, it.txt));
    if (n > 300) box.append(h('div', { class: 'small', style: 'padding:4px' }, `… i jeszcze ${n - 300}`));
    det.append(box); body.append(det); }
  body.append(h('div', { class: 'small', style: 'padding:8px 2px;color:#5b6b80' }, 'Tylko sprawdza – niczego nie zmienia. Kliknij pozycję, aby przejść do komórki.')); }
function cpJump(it) { try {
    const p = S.prace.find(x => x.id === CP.pid); if (!p) return;
    if (S.view !== 'grid' || S.tab !== 'p:' + p.id) { if (S.cur !== p.id) { S.cur = p.id; } openTab('p:' + p.id); }
    const i = G.rows.findIndex(x => !x.sum && x.r && x.r.uid === it.u), j = G.cols.findIndex(c => c.date === it.d);
    if (i < 0 || j < 0) { toast(i < 0 ? 'Ten wiersz jest teraz ukryty (filtr albo zwinięty obieg) – pokaż wszystkie wiersze' : 'Tego dnia nie ma w tabeli', 'warn'); return; }
    setSel(i, j); try { updateStatus(); } catch (e) { } const w = $('#gridwrap'); if (w) w.focus({ preventScroll: true });
  } catch (e) { console.warn('cp jump', e); } }
/* przycisk w pasku Pracy – tylko gdy włączone w Ustawieniach */
function cpSync() { const tb = document.getElementById('gridTools'); if (!tb) return; let b = tb.querySelector('.cpbtn');
  if (!cpOn()) { if (b) b.remove(); if (CP.el) cpClose(); return; }
  if (!b) { b = h('button', { class: 'btn sm aghro cpbtn', title: 'Sprawdź plan – lista błędów w Pracy (tylko sprawdza, niczego nie zmienia)', onclick: () => cpOpen() }, '✔ Sprawdź plan');
    const at = tb.querySelector('button[onclick^="openSearch"]'); if (at) tb.insertBefore(b, at); else tb.append(b); }
  if (CP.el) { clearTimeout(CP.t); CP.t = setTimeout(() => { try { if (CP.el && S.view === 'grid') cpRender(); } catch (e) { } }, 500); } }
(() => {
  if (typeof renderGrid === 'function') renderGrid = (o => function () { const r = o.apply(this, arguments); try { cpSync(); } catch (e) { } return r; })(renderGrid);
  if (typeof VR === 'undefined' || !VR.ust) return; const oU = VR.ust;
  VR.ust = function () { const r = oU.apply(this, arguments); try {
    const host = document.getElementById('v-ust'); if (!host || host.querySelector('.cpsw')) return r;
    const box = h('div', { class: 'card cpsw', style: 'margin:10px 0;padding:12px 14px;border:2px solid #0b3d91;border-radius:10px;background:#f3f7ff' },
      h('label', { style: 'display:flex;gap:10px;align-items:center;font-weight:800;font-size:16px;cursor:pointer' },
        h('input', { type: 'checkbox', checked: cpOn(), style: 'width:20px;height:20px', onchange: e => { S.settings = S.settings || {}; S.settings.chkPlan = !!e.target.checked; save(); try { cpSync(); } catch (x) { } toast(S.settings.chkPlan ? '„Sprawdź plan” – WŁĄCZONE (przycisk w Pracy)' : '„Sprawdź plan” – wyłączone'); } }),
        '✔ Sprawdź plan (lista błędów w Pracy)'),
      h('div', { class: 'small', style: 'margin-top:6px' }, 'Włączone: w Pracy przycisk „✔ Sprawdź plan” – pokazuje: ten sam pojazd w 2 obiegach naraz, pojazd niedostępny a jedzie, po terminie P1 / limit km, kurs bez pojazdu, maszynista na 2 służbach naraz, trzecia nocka z rzędu. Tylko sprawdza – niczego nie zmienia. Wyłączone: wszystko jak dotąd.'));
    const l54 = host.querySelector('.l54sw'); if (l54) l54.after(box); else host.prepend(box);
  } catch (e) { console.warn('cp sw', e); } return r; };
})();
