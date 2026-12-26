'use strict';
/* =====================================================================
   agE – Praca: (1) druga nocka z rzędu, (2) stałe kolory służb, (4) ręczne wpisy w szarych polach
   (pkt 3 – km od P1 – poprawka w engine.js: MECH.status)
   ===================================================================== */

/* ---------- (2) KOLORY SŁUŻB – stały, unikalny, ciemny kolor dla każdego numeru służby ----------
   Kolor jest zapisywany na stałe w S.settings.slAuto (jak dyspAuto), więc po przeładowaniu, w każdym
   miesiącu i w D/C ten sam numer służby ma ten sam kolor. Kolor ręczny (Ustawienia → Służby – kolory,
   S.settings.slCol) ma pierwszeństwo; formatowanie komórki (kolor czcionki) – też (td.fmtc *{color:inherit}). */
const AGE_SL_PAL = ['#c00000', '#0039a6', '#00701c', '#6a1b9a', '#b34700', '#00686b', '#5d3a1a', '#b0005e', '#1f2a8a', '#4d6b00',
  '#b500c2', '#7a1f50', '#4100c2', '#0067c2', '#990029', '#991f00', '#7a621f', '#a1128e', '#8100c2', '#0f573f',
  '#27570f', '#005c99', '#790671', '#1f507a', '#7a1f1f', '#c20034', '#c22700', '#257906', '#c2008e', '#990000',
  '#794b06', '#0027c2', '#850099', '#06793c', '#a11241', '#1f6e7a', '#741f7a', '#57520f', '#0041c2', '#0f4857'];
// kandydaci dla kolejnych służb: ciemne, nasycone barwy, kontrast na białym 5,5:1 … 10,5:1 (wyraźne, ale nie „prawie czarne”)
const _ageSlCands = (() => { const o = []; for (let hh = 0; hh < 360; hh += 3) for (const [s, l] of [[100, 30], [90, 25], [80, 35], [70, 20], [100, 38], [60, 30], [85, 28], [75, 32]]) { const c = hslHex(hh, s, l); const q = 1.05 / (lumi(c) + 0.05); if (q >= 5.5 && q <= 10.5 && !o.includes(c)) o.push(c); } return o; })();
function ageGenSlColor(used) { // used: Set kolorów (małe litery) – wynik zawsze spoza zbioru (bez limitu liczby służb)
  const U = [...used].filter(x => /^#[0-9a-f]{6}$/.test(x)); let best = null, bd = -1;
  for (const c of _ageSlCands) { if (used.has(c)) continue; let m = 1e9; for (const u of U) { const d = colDist(c, u); if (d < m) m = d; } if (m > bd) { bd = m; best = c; } }
  if (best) return best;
  for (let i = 1; i < 1e6; i++) { const c = hslHex((i * 137.508) % 360, 60 + (i % 5) * 10, 16 + (i % 9) * 3); if (!used.has(c)) return c; }
  return '#000000';
}
const ageOkHex = v => /^#[0-9a-f]{3,8}$/i.test(String(v || ''));
function ageSlSaveSoon() { clearTimeout(ageSlSaveSoon._t); ageSlSaveSoon._t = setTimeout(() => { try { save(); } catch (e) { } }, 400); }
/* KOLOR SŁUŻBY (wspólny mechanizm, każda Praca, miesiąc i rok): stały dla numeru służby.
   Barwa = numer × złoty kąt (137,5°) → kolejne numery (np. 206 i 207) mają barwy maksymalnie odległe, każdy numer inny.
   DNIÓWKA = ciemne, głębokie kolory; NOCKA = jasne, żywe kolory (wyraźnie inne). Kolor ręczny (Ustawienia) wygrywa. */
function slNightMap() {
  const rev = typeof DATA_REV !== 'undefined' ? DATA_REV : 0; if (slNightMap._m && slNightMap._r === rev && slNightMap._n === S.prace.length) return slNightMap._m;
  const m = new Map();
  try { const idx = ageSlIndex(); for (const p of S.prace) { const M = idx(p); const ds = pracaDates(p);
    for (const [s, rows] of M) { if (m.get(s)) continue; let night = false; for (const d of ds) if (rows.some(r => !r.strike && runsOn(r, d))) { night = ageIsNight(rows, d); break; } m.set(s, night); } } } catch (e) { }
  if (slNightMap._m && [...m].some(([k, v]) => slNightMap._m.get(k) !== v)) _slCol.clear();
  slNightMap._m = m; slNightMap._r = rev; slNightMap._n = S.prace.length; return m;
}
/* Łatka 10.14: ŻYWE, WYRAŹNE KOLORY – bez „prawie czarnych”. Barwa = kolejny numer służby × złoty kąt (kolejne służby, np. 53 i 54, 206 i 207 – barwy
   maksymalnie odległe), do tego 3 poziomy jasności/nasycenia. Zawsze czytelne na białym (kontrast ≥ 4,5:1, nocka jaśniejsza ≥ 3:1). Numer służby
   dostaje stały numer koloru (S.settings.slIdx) – ten sam kolor w każdej Pracy, PALIWIE, miesiącu i roku; nowa służba = następny kolor. */
const _slVivid = (() => { const o = [], cr = x => 1.05 / (lumi(x) + 0.05); for (let h = 0; h < 360; h += 4) { if (h > 46 && h < 74) continue; for (const [sa, l0, need] of [[100, 46, 4.5], [90, 40, 5.2], [100, 55, 3.4]]) { let l = l0, c = hslHex(h, sa, l); while (cr(c) < need && l > 18) { l--; c = hslHex(h, sa, l); } if (cr(c) <= 7.5 && !o.includes(c)) o.push(c); } /* bez prawie czarnych (kontrast ≤ 7,5) */ } return o; })();
const _slByIx = [];
function slIxColor(i) { /* kolor nr i: najbardziej różny od kolorów nr 0…i-1 (stały – nowe służby nie zmieniają starych) */
  while (_slByIx.length <= i) { const n = _slByIx.length; if (!n) { _slByIx.push('#e00000'); continue; } let best = null, bd = -1; for (const c of _slVivid) { if (_slByIx.includes(c)) continue; let m = 1e9; for (const u of _slByIx) { const d = colDist(c, u); if (d < m) m = d; } if (m > bd) { bd = m; best = c; } } _slByIx.push(best || hslHex((n * 137.508) % 360, 90, 40)); }
  return _slByIx[i];
}
function slAutoColor(k, t) {
  const st = S.settings || (S.settings = {}); const ix = st.slIdx || (st.slIdx = {});
  if (ix[k] == null) { ix[k] = Object.values(ix).reduce((m, v) => Math.max(m, +v + 1 || 0), 0); ageSlSaveSoon(); }
  return slIxColor(+ix[k] + (t || 0) * 50);
}
slColor = function (sl) {
  const k = String(sl || '').trim(); if (!k) return '#000';
  const st = S.settings || (S.settings = {});
  if (slColor._st !== st) { _slCol.clear(); slColor._st = st; }
  slNightMap(); if (_slCol.has(k)) return _slCol.get(k);
  const ov = (st.slCol || {})[k]; if (ageOkHex(ov)) { _slCol.set(k, ov); return ov; }
  const fx = slNbFix().get(k); if (fx) { _slCol.set(k, fx); return fx; } /* 10.19: sąsiednie służby w obiegu – kolory wyraźnie różne */
  const used = new Set([..._slCol.values()].map(x => String(x).toLowerCase())); let c = slAutoColor(k), t = 0; while (used.has(c.toLowerCase()) && t < 200) c = slAutoColor(k, ++t); /* zawsze unikalny */
  _slCol.set(k, c); return c;
};
/* Łatka 10.19 – BEZBŁĘDNY MECHANIZM: służby z tego samego obiegu (np. PKM 8: 212 i 213, PKM 9: 220 i 221) nigdy nie mają podobnych kolorów.
   Służba, której kolor jest za bliski koloru innej służby z jej obiegu, dostaje kolor najbardziej odległy od wszystkich służb tego obiegu (i nadal unikalny).
   Kolor ręczny (Ustawienia) wygrywa. Każda Praca, miesiąc i rok, także nowe obiegi i służby. */
let _slNbC = null;
function slNbFix() {
  const st = S.settings || {}; const rev = (typeof DATA_REV !== 'undefined' ? DATA_REV : 0) + '|' + S.prace.length + '|' + JSON.stringify(st.slCol || {}) + '|' + Object.keys(st.slIdx || {}).length;
  if (_slNbC && _slNbC.rev === rev) return _slNbC.map; const out = new Map(); _slNbC = { rev, map: out };
  try {
    const adj = new Map(); const add = (a, b) => { if (!adj.has(a)) adj.set(a, new Set()); adj.get(a).add(b); };
    for (const P of S.prace) for (const o of P.obiegi || []) { const sl = [...new Set((o.rows || []).map(r => String(r.sl || '').trim()).filter(Boolean))]; for (const a of sl) { if (!adj.has(a)) adj.set(a, new Set()); for (const b of sl) if (a !== b) add(a, b); } }
    const man = k => { const v = (st.slCol || {})[k]; return ageOkHex(v) ? v : null; };
    const ix = st.slIdx || {}; const keys = [...adj.keys()].sort((a, b) => ((+ix[a] ?? 1e9) - (+ix[b] ?? 1e9)) || a.localeCompare(b));
    const base = new Map(), used = new Set(); for (const k of keys) { let c = man(k); if (!c) { c = slAutoColor(k); let t = 0; while (used.has(c.toLowerCase()) && t < 200) c = slAutoColor(k, ++t); } base.set(k, c); used.add(c.toLowerCase()); }
    const fin = new Map(); const col = k => fin.get(k) || base.get(k); const T = 250;
    for (const k of keys) { const c = base.get(k); if (man(k)) { fin.set(k, c); continue; } const nb = [...adj.get(k)].filter(x => fin.has(x)); if (!nb.length || Math.min(...nb.map(x => colDist(c, col(x)))) >= T) { fin.set(k, c); continue; }
      const all = [...adj.get(k)].map(col); const oth = keys.filter(x => x !== k && !adj.get(k).has(x)).map(col); let best = c, bd = -1; for (const cand of _slVivid) { if (used.has(cand.toLowerCase())) continue; const d = Math.min(...all.map(x => colDist(cand, x)), ...oth.map(x => colDist(cand, x) * 1.8)); if (d > bd) { bd = d; best = cand; } } /* 10.26: wyraźnie inny także od WSZYSTKICH pozostałych służb (nie tylko z obiegu) */
      used.delete(c.toLowerCase()); used.add(best.toLowerCase()); fin.set(k, best); out.set(k, best); }
  } catch (e) { console.warn('slNbFix', e); }
  return out;
}
const slColorOld = function (sl) {
  const k = String(sl || '').trim(); if (!k) return '#000';
  const st = S.settings || (S.settings = {});
  if (slColor._st !== st) { _slCol.clear(); slColor._st = st; } // wczytano inne ustawienia (chmura / import)
  if (_slCol.has(k)) return _slCol.get(k);
  const ov = (st.slCol || {})[k]; if (ageOkHex(ov)) { _slCol.set(k, ov); return ov; }
  const ix = st.slIdx || (st.slIdx = {});
  if (!Object.keys(ix).length) { // pierwsze uruchomienie albo „Generuj kolory od nowa” – numeracja wg numerów służb
    st.slAuto = {}; _slCol.clear();
    const set = new Set(); for (const p of S.prace) for (const ob of p.obiegi) for (const r of ob.rows) slParts(r.sl).forEach(x => set.add(x));
    [...set].sort((a, b) => (parseInt(a) || 1e9) - (parseInt(b) || 1e9) || a.localeCompare(b)).forEach((x, n) => ix[x] = n);
  }
  const A = st.slAuto || (st.slAuto = {});
  const nextIx = () => Object.values(ix).reduce((m, v) => Math.max(m, +v + 1 || 0), 0);
  const assign = key => {
    if (ageOkHex(A[key])) return A[key];
    if (ix[key] == null) ix[key] = nextIx();
    const used = new Set([...Object.values(A), ...Object.values(st.slCol || {})].map(x => String(x).toLowerCase()));
    const i = +ix[key]; let c = i < AGE_SL_PAL.length && !used.has(AGE_SL_PAL[i]) ? AGE_SL_PAL[i] : null;
    if (!c) c = ageGenSlColor(new Set([...used, ...AGE_SL_PAL]));
    A[key] = c; ageSlSaveSoon(); return c;
  };
  if (!ageOkHex(A[k])) { // kolejne kolory przydzielane w kolejności numeracji – wynik nie zależy od kolejności rysowania
    if (ix[k] == null) ix[k] = nextIx();
    if (+ix[k] >= AGE_SL_PAL.length) for (const [kk, ii] of Object.entries(ix).sort((a, b) => a[1] - b[1])) { if (+ii >= +ix[k]) break; if (+ii >= AGE_SL_PAL.length && !(st.slCol || {})[kk]) assign(kk); }
  }
  const c = assign(k); _slCol.set(k, c); return c;
};

/* ---------- (3) KM OD P1 – ta sama zasada w arkuszu KM PO PK co w wierszu Σ Pracy ----------
   P1 z ewidencji (data + licznik) = przegląd przed wyjazdem w tym dniu → km tego dnia liczą się od zera;
   P1/PK wpisany w PK+PH (także zerówka Ctrl+0) = przegląd po zjeździe → licznik od następnego dnia (bez zmian). */
if (typeof kmpkSeries === 'function') kmpkSeries = function (id, days) {
  const f = MECH.veh(id); const cyc = MECH.cycle(f).P1 || {}; const out = {};
  const st = cyc.km ? MECH.status(id, 'P1', addDays(days[0], -1)) : null;
  let used = st && st.kmLeft != null ? cyc.km - st.kmLeft : null;
  const EV = MECH.events(id, 'P1'); const R = new Set(EV.map(e => e.d)), Rafter = new Set(EV.filter(e => e.man).map(e => e.d)), Rbefore = new Set(EV.filter(e => !e.man).map(e => e.d));
  const C = kmpkC(id) || {}; const U = fleetUsage().get(id) || {};
  for (const d of days) {
    const u = U[d]; const kmD = (u && u.km) || 0;
    if (Rbefore.has(d) && !Rafter.has(addDays(d, -1))) used = cyc.km ? 0 : used;
    if (used != null) used += kmD;
    const corr = C[d] != null; if (corr) used = +C[d];
    out[d] = { used, kmD, pk: R.has(d), corr, obs: u ? [...u.obiegi] : [] };
    if (Rafter.has(d)) used = 0;
  }
  return out;
};

/* ---------- (1) DRUGA NOCKA Z RZĘDU ----------
   DNIÓWKA = służba w całości w 05:01–22:59; NOCKA = praca po 22:59 albo przed 05:01
   (godziny z kursów służby w danym dniu + przygotowanie i zdanie pracy z Ustawień).
   Każda zmiana maszynisty przechodzi przez applyChanges (wpisanie, wklejenie, Ctrl+D/R, Ctrl+Enter, karta służby…),
   więc sprawdzenie jest w jednym miejscu: po wpisaniu – jeśli ten sam maszynista ma nockę dzień wcześniej albo dzień później
   (w dowolnej Pracy: D, C, poprzedni / następny miesiąc) – pytanie TAK / NIE (raz na maszynistę w jednej operacji).
   NIE → kursy tej służby w tej Pracy bez maszynisty („—”, jak każdy brak obsady); nowy maszynista wpisany w jedną komórkę
   trafia do całej służby (crewChanges). */
const AGE_N = { busy: false, q: [], running: false };
const AGE_NIGHT_A = 5 * 60 + 1, AGE_NIGHT_B = 22 * 60 + 59; // 05:01 i 22:59 (minuty doby; kursy po północy = +24 h)
const ageNm = s => String(s || '').trim().toUpperCase();
const ageIsName = n => n && n !== 'X' && !/^[-—–]+$/.test(n);
function ageRowPairs(r) { // [[służba, nazwisko]] dla kursu
  const ids = slParts(r.sl); if (!ids.length) return [];
  const raw = [r.m1, r.m2].join('/').split('/').map(ageNm).filter(ageIsName);
  if (raw.some(n => typeof mxSplit === 'function' && mxSplit(n))) return raw.map((n, i) => { const x = mxSplit(n); return x ? [x.sl, ageNm(x.name)] : [ids[Math.min(i, ids.length - 1)], n]; }); /* „51-NAZWISKO” – tylko ten kurs w służbie 51 */
  const names = raw;
  if (ids.length === 1) return names.map(n => [ids[0], n]);
  /* 10.74 MECHANIZM (25.12.2026, test planów sezonu 2025/2026): w wierszu łączonym „605 / 606” wpis „ / NAZWISKO” należy do DRUGIEJ służby (606) – liczy się miejsce po ukośniku,
     a nie kolejność po wyrzuceniu pustych (dawniej trafiał do 605 i „Sprawdź plan” pokazywał dniówkę jako 3. nockę). Bez ukośnika – jak dawniej. Test testy/sezprz74.js. Nie usuwać. */
  { const pos = [r.m1, r.m2].map(v => String(v || '')).filter(v => v.includes('/')).map(v => v.split('/').map(ageNm));
    if (pos.length && pos.every(q => q.length === ids.length) && [r.m1, r.m2].every(v => !v || String(v).includes('/'))) { const out = []; for (const q of pos) q.forEach((n, i) => { if (ageIsName(n)) out.push([ids[i], n]); }); return out; } }
  const out = []; ids.forEach((id, i) => { if (names[i]) out.push([id, names[i]]); }); return out;
}
function ageSlIndex() { const C = new Map(); return q => { if (!C.has(q.id)) { const m = new Map(); for (const ob of q.obiegi || []) for (const r of ob.rows) for (const s of slParts(r.sl)) { if (!m.has(s)) m.set(s, []); m.get(s).push(r); } C.set(q.id, m); } return C.get(q.id); }; }
function ageIsNight(rows, d) {
  const st = S.settings || {}; let a = null, b = null;
  for (const r of rows) { if (r.strike || !runsOn(r, d)) continue; const sp = rowSpan(r, d); if (!sp) continue; if (a == null || sp[0] < a) a = sp[0]; if (b == null || sp[1] > b) b = sp[1]; }
  if (a == null) return false;
  a -= (+st.przyg || 0); b += (+st.zdanie || 0);
  return a < AGE_NIGHT_A || b > AGE_NIGHT_B;
}
/* 10.38: służba nocna podzielona na górę (koniec nocki z wczoraj) i dół (początek nocki dziś) – to dwie zmiany dwóch maszynistów.
   Liczy się tylko ta część, w której jest maszynista X: dół = jego nocka od wieczora (start = początek dołu), sama góra = koniec nocki z poprzedniego dnia (nie nowy start). */
function agePart(q, sl, rows, X) {
  let sp = null; try { sp = typeof agsSplit === 'function' ? agsSplit(q, sl) : null; } catch (e) { sp = null; } if (!sp) return { rows, night: null };
  const has = set => rows.some(r => set.has(r.uid) && ageRowPairs(r).some(([s, n]) => s === sl && n === X));
  if (has(sp.bot)) return { rows: rows.filter(r => sp.bot.has(r.uid)), night: true };
  if (has(sp.top)) return { rows: [], night: null };
  return { rows, night: null };
}
function ageStart(rows, d) { // początek pracy (z przygotowaniem) w minutach doby; null gdy służba w tym dniu nie jeździ
  const st = S.settings || {}; let a = null;
  for (const r of rows) { if (r.strike || !runsOn(r, d)) continue; const sp = rowSpan(r, d); if (!sp) continue; if (a == null || sp[0] < a) a = sp[0]; }
  return a == null ? null : a - (+st.przyg || 0);
}
const ageHM = m => { m = ((Math.round(m) % 1440) + 1440) % 1440; return String(Math.floor(m / 60)).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0'); };
// czy służba jest nocką w danym dniu Pracy – funkcja pomocnicza (też do testów)
function ageSlNight(p, sl, d) { const rows = []; for (const ob of p.obiegi) for (const r of ob.rows) if (slParts(r.sl).includes(sl)) rows.push(r); return ageIsNight(rows, d); }
// dwie Prace tego samego kalendarza na ten sam dzień – liczy się nowsza (jak przy km)
function ageDayOwner() { const own = new Map(); const L = S.prace.map((p, i) => [p, i]).sort((a, b) => String(b[0].created || '').localeCompare(String(a[0].created || '')) || b[1] - a[1]).map(x => x[0]); for (const p of L) for (const d of pracaDates(p)) { const k = d + '|' + p.cal; if (!own.has(k)) own.set(k, p.id); } return (p, d) => own.get(d + '|' + p.cal) === p.id; }
function ageWork(X, excl, idx, owner) { // dni pracy maszynisty X (bez par Praca|służba z excl): data -> {night, start, src}
  const out = new Map();
  for (const q of S.prace) for (const [sl, rows] of idx(q)) {
    if (excl.has(q.id + '|' + sl)) continue;
    if (!rows.some(r => ageRowPairs(r).some(([s, n]) => s === sl && n === X))) continue;
    const pt = agePart(q, sl, rows, X);
    for (const d of pracaDates(q)) { if (!owner(q, d)) continue; const st = ageStart(pt.rows, d); if (st == null) continue; const nt = pt.night || ageIsNight(pt.rows, d); const o = out.get(d); const src = `sł. ${sl} – ${q.name || ''}`;
      if (!o) out.set(d, { night: nt, start: st, src }); else { if (nt) o.night = true; if (st < o.start) { o.start = st; o.src = src; } } }
  }
  return out;
}
const ageNights = (X, excl, idx, owner) => { const m = new Map(); for (const [d, o] of ageWork(X, excl, idx, owner)) if (o.night) m.set(d, o.src); return m; };
function ageNightPre(changes) {
  if (typeof curPraca !== 'function') return null; const p = curPraca(); if (!p || !p.obiegi) return null;
  const crew = changes.filter(c => c && (c.f === 'm1' || c.f === 'm2'));
  if (!crew.length) return null;
  const byU = new Map(); for (const ob of p.obiegi) for (const r of ob.rows) byU.set(r.uid, r);
  const slNew = new Map(changes.filter(c => c && c.f === 'sl').map(c => [c.u, c.v]));
  const items = new Map(); // X -> {T:Set(sl), uids:Set}
  for (const c of crew) {
    const r = byU.get(c.u); if (!r) continue;
    const oldN = new Set(String(r[c.f] || '').split('/').map(ageNm));
    const parts = String(c.v || '').split('/').map(ageNm);
    const ids = slParts(slNew.has(c.u) ? slNew.get(c.u) : r.sl); if (!ids.length) continue;
    parts.forEach((X, i) => {
      if (!ageIsName(X) || oldN.has(X)) return;
      const sl = ids.length === 1 ? ids[0] : ids[i]; if (!sl) return;
      const it = items.get(X) || { T: new Set(), uids: new Set() }; it.T.add(sl); it.uids.add(c.u); items.set(X, it);
    });
  }
  if (!items.size) return null;
  const idx = ageSlIndex(), owner = ageDayOwner(); const out = [];
  for (const [X, it] of items) { const excl = new Set([...it.T].map(sl => p.id + '|' + sl)); out.push({ X, T: it.T, uids: it.uids, prev: ageWork(X, excl, idx, owner) }); }
  return { pid: p.id, items: out };
}
function ageNightPost(plan) {
  const p = S.prace.find(x => x.id === plan.pid); if (!p) return;
  const idx = ageSlIndex(), owner = ageDayOwner(), m = idx(p);
  for (const it of plan.items) {
    if (!it.prev.size) continue;
    const conf = [];
    for (const sl of it.T) {
      const rows = m.get(sl) || []; if (!rows.some(r => ageRowPairs(r).some(([s, n]) => s === sl && n === it.X))) continue;
      const pt = agePart(p, sl, rows, it.X);
      for (const d of pracaDates(p)) {
        if (!owner(p, d)) continue; const st = ageStart(pt.rows, d); if (st == null) continue; const nt = pt.night || ageIsNight(pt.rows, d);
        // (a) najwyżej DWIE nocki z rzędu – trzecia (i dalsze) to pytanie; dniówek bez limitu
        if (nt) { let L = 0, R = 0; for (let o = addDays(d, -1); it.prev.get(o) && it.prev.get(o).night; o = addDays(o, -1)) L++; for (let o = addDays(d, 1); it.prev.get(o) && it.prev.get(o).night; o = addDays(o, 1)) R++;
          if (L + R + 1 >= 3) { const o = L ? addDays(d, -1) : addDays(d, 1); conf.push({ k: 'n3', sl, d, o, n: L + R + 1, src: it.prev.get(o).src }); } }
        // (b) przejście służb do przodu: następnego dnia nie wcześniej niż zaczął dzień wcześniej (dniówki i nocki)
        const y = it.prev.get(addDays(d, -1)); if (y && st < y.start) conf.push({ k: 'rot', sl, d, o: addDays(d, -1), a: y.start, b: st, src: y.src });
        const t = it.prev.get(addDays(d, 1)); if (t && t.start < st) conf.push({ k: 'rot', sl, d: addDays(d, 1), o: d, a: st, b: t.start, src: t.src, rev: true });
      }
    }
    if (!conf.length) continue;
    if (AGE_N.q.some(x => x.pid === p.id && x.X === it.X)) continue; // to samo pytanie już czeka
    AGE_N.q.push({ pid: p.id, X: it.X, sls: new Set(conf.map(c => c.sl)), uids: it.uids, conf });
  }
  if (AGE_N.q.length) setTimeout(ageNightRun, 0);
}
async function ageNightRun() {
  if (AGE_N.running) return; AGE_N.running = true;
  try {
    while (AGE_N.q.length) {
      const it = AGE_N.q.shift(); const C = it.conf.slice().sort((a, b) => (a.k === 'n3' ? 0 : 1) - (b.k === 'n3' ? 0 : 1) || a.d.localeCompare(b.d)); const c = C[0];
      const sls = [...it.sls].join(', ');
      const why = c.k === 'n3' ? `Czy maszynista ${it.X} ma mieć ${c.n === 3 ? 'TRZECIĄ' : c.n + '.'} nockę z rzędu?\n\nWolno najwyżej dwie nocki z rzędu (dniówek – bez limitu). Służba ${c.sl}, ${plDate(c.d)}; sąsiednia nocka ${plDate(c.o)}: ${c.src}.`
        : `Czy maszynista ${it.X} ma zacząć pracę wcześniej niż dzień wcześniej?\n\n${plDate(c.o)} zaczyna o ${ageHM(c.a)}, a ${plDate(c.d)} o ${ageHM(c.b)}. Następnego dnia nie zaczyna się wcześniej niż poprzedniego (przejście służb do przodu – dniówki i nocki). ${c.rev ? 'Następny dzień' : 'Poprzedni dzień'}: ${c.src}.`;
      const ans = await uiChoice(why + `\nTAK – zostaje wpisany. NIE – służba ${sls} bez tego maszynisty („—”) – tylko tam, gdzie go wpisano (przy nocce: tylko ta część); potem wpisz innego maszynistę.`,
        [{ t: 'NIE', v: 'no' }, { t: 'TAK', v: 'yes', pri: true }]);
      if (ans === 'no') ageNightDash(it);
    }
  } finally { AGE_N.running = false; }
}
function agePartOk(p, r, it) { try { for (const sl of slParts(r.sl)) { if (!it.sls.has(sl)) continue; const sp = typeof agsSplit === 'function' ? agsSplit(p, sl) : null; if (!sp) continue; const U = [...it.uids]; const part = U.some(u => sp.bot.has(u)) ? sp.bot : U.some(u => sp.top.has(u)) ? sp.top : null; if (part && !part.has(r.uid)) return false; } } catch (e) { } return true; }
function ageNightDash(it) {
  const p = S.prace.find(x => x.id === it.pid); if (!p) return 0;
  const ch = [];
  for (const ob of p.obiegi) for (const r of ob.rows) {
    if (r.mx && !it.uids.has(r.uid)) continue;
    if (!ageRowPairs(r).some(([s, n]) => it.sls.has(s) && n === it.X)) continue;
    if (!agePartOk(p, r, it)) continue; /* 10.38: tylko część nocki, w którą wpisano */
    for (const f of ['m1', 'm2']) { const v = String(r[f] || ''); if (!v) continue; const np = v.split('/').map(s => s.trim()).map(s => ageNm(s) === it.X ? '' : s); const nv = np.every(x => !x) ? '' : np.join(' / '); if (nv !== v) ch.push({ u: r.uid, f, v: nv }); }
  }
  if (!ch.length) return 0;
  const cur = S.cur, tab = S.tab, sw = S.cur !== p.id; let n = 0;
  if (sw) S.cur = p.id;
  AGE_N.busy = true;
  try { n = applyChanges(ch, `Druga nocka z rzędu – ${it.X}: służba ${[...it.sls].join(', ')} bez maszynisty`); }
  finally { AGE_N.busy = false; if (sw) { S.cur = cur; S.tab = tab; renderAll(); } }
  if (n) toast(`${it.X} – bez drugiej nocki. Służba ${[...it.sls].join(', ')}: brak maszynisty („—”). Wpisz innego maszynistę w jedną komórkę tej służby – trafi do całej służby. Ctrl+Z cofa.`, 'warn');
  return n;
}
applyChanges = (orig => function (changes, label) {
  if (AGE_N.busy || !Array.isArray(changes)) return orig.apply(this, arguments);
  let plan = null; try { plan = ageNightPre(changes); } catch (e) { console.warn('nocki', e); }
  const n = orig.apply(this, arguments);
  /* 10.38: pytania „zacząć wcześniej” i „trzecia nocka” wyłączone (fałszywe przy dniówkach i Pracy C) – zostaje tylko pytanie o drugą nockę przy wpisie u góry nocki (agS) */
  if (n && plan && S.settings && S.settings.ageAsk) try { ageNightPost(plan); } catch (e) { console.warn('nocki', e); }
  return n;
})(applyChanges);

/* ---------- (4) SZARE POLA EDYTOWALNE ----------
   • komórka dnia „X” (pociąg nie kursuje) – można wpisać tekst/pojazd; Delete = znowu „X”. Zapis: p.xman[uid][data].
     Wpis jest notatką dyspozytora – nie zmienia kursowania i nie dolicza km.
   • wiersz Σ (stan na koniec dnia) – kolumny dni jak dotąd (ręczne km, sumKmEdit), a pozostałe kolumny (np. KM, opis)
     też można nadpisać; Delete = wraca automat. Zapis: p.sumOv[obieg][kolumna]. Ręczny wpis ma pierwszeństwo. */
function ageXman(p, uid, d) { const v = p && p.xman && p.xman[uid] && p.xman[uid][d]; return v == null ? '' : String(v); }
function ageSumOv(p, ob, k) { const v = p && p.sumOv && p.sumOv[ob] && p.sumOv[ob][k]; return v == null ? null : String(v); }
function ageCellKind(row, col) {
  if (!row || !col) return null;
  if (row.sum && !col.date && col.k !== 'ob') return 'sum';
  if (!row.sum && row.r && col.date && !runsOn(row.r, col.date)) return 'x';
  return null;
}
function ageRO() {
  if (typeof LIVE !== 'undefined' && LIVE.mode === 'view') { if (typeof liveRoWarn === 'function') liveRoWarn(); return true; }
  const p = curPraca(); if (p && typeof protOn === 'function' && protOn('p:' + p.id)) { toast('🔒 Arkusz chroniony – zmiany zablokowane (prawy przycisk na zakładce → Nie chroń arkusza)', 'warn'); return true; }
  return false;
}
function ageManSet(list, label) { // list: [{kind:'x'|'sum', a, b, v}] (x: a=uid, b=data; sum: a=obieg, b=kolumna)
  const p0 = curPraca(); if (!p0) return 0; const pid = p0.id;
  const P = () => S.prace.find(x => x.id === pid);
  const key = it => it.kind === 'x' ? 'xman' : 'sumOv';
  const get = it => { const p = P(); const st = p && p[key(it)]; return st && st[it.a] && st[it.a][it.b] != null ? String(st[it.a][it.b]) : null; };
  const put = (it, v) => { const p = P(); if (!p) return; const k = key(it); if (v == null || v === '') { const st = p[k]; if (st && st[it.a]) { delete st[it.a][it.b]; if (!Object.keys(st[it.a]).length) delete st[it.a]; } if (st && !Object.keys(st).length) delete p[k]; } else ((p[k] ||= {})[it.a] ||= {})[it.b] = v; };
  const olds = list.map(get), news = list.map(it => it.v == null || it.v === '' ? null : String(it.v));
  if (olds.every((o, i) => o === news[i])) return 0;
  const go = vals => { list.forEach((it, i) => put(it, vals[i])); save(); if (S.view === 'grid' && S.cur === pid) renderGrid(true); };
  go(news);
  undoStack.push({ label, custom: true, tab: 'p:' + pid, undo: () => go(olds), redo: () => go(news) }); redoStack.length = 0;
  logChange(`${p0.name}: ${label} (${list.length} kom.)`);
  return list.length;
}
function ageEdit(initial, opts) {
  const ri = G.sel.r, ci = G.sel.c, row = G.rows[ri], col = G.cols[ci]; const kind = ageCellKind(row, col); if (!kind) return;
  if (ageRO()) return;
  const p = curPraca(); ensureVisible(ri, ci);
  const td = G.tds[ri] && G.tds[ri][ci]; if (!td) return;
  const wrap = $('#gridwrap'); const wr = wrap.getBoundingClientRect(), tr = td.getBoundingClientRect();
  const inp = h('input', { class: 'editor ageed', spellcheck: 'false', autocomplete: 'off' });
  inp.style.left = (tr.left - wr.left + wrap.scrollLeft) + 'px'; inp.style.top = (tr.top - wr.top + wrap.scrollTop) + 'px';
  inp.style.width = Math.max(tr.width, 90) + 'px'; inp.style.height = tr.height + 'px'; inp.style.font = `900 ${(17 * (+(S.settings.gfs || 1))).toFixed(1)}px "Segoe UI",Arial`; inp.style.textAlign = 'center'; /* 10.68 MECHANIZM (dyspozytor 23.12): wpis w kratce „X” i w wierszu Σ – czcionka 17 (jak kalendarz), nie 13. Nie usuwać. */
  const cur = kind === 'x' ? ageXman(p, row.r.uid, col.date) : (ageSumOv(p, row.ob.id, col.k) ?? '');
  inp.value = initial != null ? initial : cur;
  wrap.append(inp); inp.focus();
  if (initial == null && opts && opts.selAll) inp.select(); else inp.setSelectionRange(inp.value.length, inp.value.length);
  let done = false;
  const fin = (ok, mv) => {
    if (done) return; done = true; let v = inp.value.trim(); inp.remove();
    if (ok) {
      if (kind === 'x') { v = /^x$/i.test(v) ? '' : v.replace(/\s*\+\s*/g, '+'); if (v !== cur) ageManSet([{ kind, a: row.r.uid, b: col.date, v }], `Wpis ręczny w polu „X” ${row.ob.id} ${row.r.nr} ${shortDate(col.date)}`); }
      else if (v !== cur) ageManSet([{ kind, a: row.ob.id, b: col.k, v }], `Wpis ręczny w wierszu Σ ${row.ob.id} (${col.t || col.k})`);
    }
    wrap.focus({ preventScroll: true }); if (mv) moveCursor(mv[0], mv[1]);
  };
  inp.addEventListener('keydown', e => {
    e.stopPropagation();
    if (e.key === 'Enter') { e.preventDefault(); fin(true, [e.shiftKey ? -1 : 1, 0]); }
    else if (e.key === 'Tab') { e.preventDefault(); fin(true, [0, e.shiftKey ? -1 : 1]); }
    else if (e.key === 'Escape') { e.preventDefault(); fin(false); }
  });
  inp.addEventListener('blur', () => setTimeout(() => { if (!done) fin(true); }, 120));
}
startEdit = (orig => function (initial, opts) {
  const row = G.rows[G.sel.r], col = G.cols[G.sel.c];
  if (ageCellKind(row, col) && !(opts && opts.single)) { ageEdit(initial, opts); return; }
  return orig.apply(this, arguments);
})(startEdit);
cellText = (orig => function (row, col, p) {
  const k = ageCellKind(row, col);
  if (k === 'sum') { const o = ageSumOv(p, row.ob.id, col.k); if (o != null) return o; }
  else if (k === 'x') { const v = ageXman(p, row.r.uid, col.date); if (v) return v; }
  return orig.apply(this, arguments);
})(cellText);
cellHTML = (orig => function (row, col, p, ci, ri) {
  let html = orig.apply(this, arguments);
  const k = ageCellKind(row, col); if (!k) return html;
  const addCls = (s, cls, tip) => { s = s.replace(/^<td class="/, `<td class="${cls} `); return / title="/.test(s.slice(0, s.indexOf('>'))) ? s.replace(/ title="/, ` title="${esc(tip)}&#10;`) : s.replace(/^<td /, `<td title="${esc(tip)}" `); };
  if (k === 'sum') { const o = ageSumOv(p, row.ob.id, col.k); if (o == null) return html; html = html.replace(/^(<td[^>]*>)[\s\S]*(<\/td>)$/, (m, a, b) => a + esc(o) + b); return addCls(html, 'agman', '✎ Wpis ręczny (Delete – liczy program)'); }
  if (k === 'x' && ageXman(p, row.r.uid, col.date)) return addCls(html, 'agman', '✎ Wpis ręczny w dniu, w którym pociąg nie kursuje – notatka, nie dolicza km (Delete – z powrotem „X”)');
  return html;
})(cellHTML);
clearSel = (orig => function (noProp) {
  try {
    const p = curPraca(); const all = G.rows.length ? selectedCells(false) : []; const list = [];
    for (const x of all) { const k = ageCellKind(x.row, x.col); if (k === 'x' && ageXman(p, x.row.r.uid, x.col.date)) list.push({ kind: k, a: x.row.r.uid, b: x.col.date, v: null }); else if (k === 'sum' && ageSumOv(p, x.row.ob.id, x.col.k) != null) list.push({ kind: k, a: x.row.ob.id, b: x.col.k, v: null }); }
    if (list.length && !ageRO()) { ageManSet(list, 'Usunięcie ręcznego wpisu (wraca automat)'); toast(`Usunięto ręczny wpis – ${list.length} kom. (wraca automat) · Ctrl+Z cofa`, 'ok'); if (all.every(x => ageCellKind(x.row, x.col))) return; }
  } catch (e) { console.warn('agE clear', e); }
  return orig.apply(this, arguments);
})(clearSel);
pasteTSV = (orig => function (text, mode) {
  try {
    const { r0, r1, c0, c1 } = selRect(); const t = String(text == null ? '' : text).replace(/\r/g, '').replace(/\n$/, '');
    if (r0 === r1 && c0 === c1 && mode !== 'formats' && !/[\t\n]/.test(t)) {
      const row = G.rows[r0], col = G.cols[c0]; const k = ageCellKind(row, col);
      if (k) { if (ageRO()) return; const v = t.trim(); if (isSumTxt(v) || /^stan na koniec/i.test(v)) return; if (k === 'x') ageManSet([{ kind: k, a: row.r.uid, b: col.date, v: /^x$/i.test(v) ? '' : v }], 'Wklejenie w pole „X”'); else ageManSet([{ kind: k, a: row.ob.id, b: col.k, v }], 'Wklejenie w wiersz Σ'); return; }
    }
  } catch (e) { console.warn('agE paste', e); }
  return orig.apply(this, arguments);
})(pasteTSV);
document.head.append(h('style', {}, `
.grid td.d.x.agman{color:#1d2530!important;font:700 12px "Segoe UI",Arial!important;box-shadow:inset 0 0 0 2px #7a8aa0}
.grid td.sum.agman{color:#1d2530!important;font-weight:700!important;box-shadow:inset 0 0 0 2px #b08900}
`));

/* ---------- Samouczek ---------- */
try {
  const i0 = TUT.findIndex(t => t.g === 'Nowości'); const at = i0 < 0 ? TUT.length : i0;
  TUT.splice(at, 0,
    { g: 'Nowości', t: 'Nocki i przejście służb – program pilnuje', ic: '🌙', kw: 'nocka nocki noc trzecia nocka z rzędu dwie nocki dniówka przejście służb do przodu wcześniej zaczyna maszynista pytanie tak nie myślnik brak obsady',
      s: ['<b>Dniówka</b> = służba od 05:01 do 22:59. <b>Nocka</b> = praca w godzinach <b>23:00–05:00</b> (choćby jej część; liczy się też przygotowanie i zdanie pracy).', 'Maszynista może mieć <b>najwyżej dwie nocki z rzędu</b>. Dniówek z rzędu – bez limitu. Przy trzeciej nocce program zapyta: <b>„Czy maszynista … ma mieć trzecią nockę z rzędu?”</b>', '<b>Przejście służb do przodu:</b> następnego dnia maszynista nie zaczyna wcześniej niż dzień wcześniej (dziś na 7:00 → jutro najwcześniej 7:00). Dotyczy dniówek i nocek. Gdy wpis to łamie, program zapyta.', 'Sprawdza wszystkie Prace: D, C, sąsiednie miesiące (piątek D → sobota C, koniec → początek miesiąca), przy wpisywaniu, wklejaniu, kopiowaniu i wypełnianiu.', '<b>TAK</b> – wpis zostaje. <b>NIE</b> – służba bez maszynisty („—”); wpisz innego w jedną komórkę – trafi do całej służby. Ctrl+Z cofa.'] },
    { g: 'Nowości', t: 'Każda służba ma swój stały kolor', ic: '🎨', kw: 'kolor służby kolory służb stały ciemny wyraźny maszynista kolor nazwiska',
      s: ['Każdy numer służby ma <b>swój kolor na zawsze</b> – ten sam w każdym miesiącu, w D i w C. Nowa służba sama dostaje nowy, inny kolor.', 'Nazwisko maszynisty ma kolor swojej służby.', 'Kolory są ciemne i wyraźne na białym tle. Zmienić kolor możesz w <b>Ustawieniach → Służby – kolory</b> (kliknij próbkę). Kolor czcionki ustawiony ręcznie w komórce zawsze wygrywa.'] },
    { g: 'Nowości', t: 'Wpisywanie w szare pola (X i wiersz Σ)', ic: '✏️', kw: 'szare pole x nie kursuje wpis ręczny wiersz sum stan na koniec dnia km od p1 delete automat',
      s: ['Kliknij szare pole <b>„X”</b> (pociąg nie kursuje) i pisz – wpis zostaje jako notatka (nie dolicza km). <b>Delete</b> przywraca „X”.', 'W żółtym wierszu <b>Σ km od P1</b> możesz wpisać stan km w kolumnie dnia (jak dotąd) i nadpisać inne pola wiersza (np. KM). <b>Delete</b> – znowu liczy program.', 'Wpis ręczny ma ramkę i zawsze ma pierwszeństwo przed automatem. <b>Ctrl+Z</b> cofa.'] },
    { g: 'Nowości', t: 'Km od P1 – zawsze z kursów, gdy liczniki się nie zgadzają', ic: '🛡', kw: 'km od p1 stan na koniec dnia zerówka para 0 km licznik kursy zabezpieczenie',
      s: ['W wierszu <b>Σ km od P1</b> program liczy km od przeglądu P1.', 'Gdy wynik z liczników byłby mniejszy niż km z kursów (np. 0 po zerówce), program bierze <b>km z kursów</b> od dnia P1. Dwie jednostki jadące razem cały dzień mają wtedy te same km.', 'P1 wpisany w ewidencji z datą dnia = przegląd przed wyjazdem – km tego dnia się liczą. Ręczny stan km (Enter w żółtym wierszu) zawsze wygrywa.'] });
} catch (e) { console.warn('agE TUT', e); }
