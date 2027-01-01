'use strict';
/* ====================== ZASADY UTRZYMANIA (PK / PH) ====================== */
/* PK – przegląd kontrolny, PH – przegląd hamulca.
   Reguła: { id, match: 'SA136' | 'SA136-007..009' | 'SA136-007,SA136-008', typ:'PK'|'PH', dni, tolH (tolerancja w h), km, kmTolPct, twardy, opis } */
function defaultRules() {
  return [
    { id: uid(), match: 'SA138', typ: 'PK', dni: 6, tolH: 0, km: null, kmTolPct: 0, opis: 'PK co 6 dni' },
    { id: uid(), match: 'SA137', typ: 'PK', dni: 6, tolH: 0, km: null, kmTolPct: 0, opis: 'PK co 6 dni' },
    { id: uid(), match: 'SA130', typ: 'PK', dni: 6, tolH: 0, km: null, kmTolPct: 0, opis: 'PK co 6 dni (do weryfikacji – seria podana jako SA130)' },
    { id: uid(), match: 'SA136', typ: 'PK', dni: null, tolH: 0, km: 15000, kmTolPct: 10, opis: 'PK co 15 000 km (+10% → 16 500 km)' },
    { id: uid(), match: 'SA133', typ: 'PK', dni: null, tolH: 0, km: 15000, kmTolPct: 10, opis: 'PK co 15 000 km (+10% → 16 500 km)' },
    { id: uid(), match: 'SA136-007..009', typ: 'PK', dni: 7, tolH: 0, km: null, kmTolPct: 0, opis: 'SA136-007…009: co 7 dni (szczegóły – tabela przeglądów)' },
    { id: uid(), match: '36WEhb', typ: 'PK', dni: null, tolH: 0, km: 5000, kmTolPct: 0, opis: 'Hybrydy: PK wyłącznie co 5 000 km' },
    { id: uid(), match: 'EN57', typ: 'PK', dni: 7, tolH: 0, km: 1700, kmTolPct: 0, opis: 'EN57: 8 dni licząc dzień przeglądu (P1 16-go → najpóźniej 23-go) lub 1 700 km' },
    { id: uid(), match: 'EN57AP', typ: 'PK', dni: 5, tolH: 12, km: 2500, kmTolPct: 0, opis: 'EN57AP: 5 dni ±12 h lub 2 500 km' },
    { id: uid(), match: 'EN57ALd', typ: 'PK', dni: null, tolH: 0, km: 2500, kmTolPct: 0, twardy: true, opis: 'EN57ALd: wyłącznie 2 500 km – ani km więcej' },
    { id: uid(), match: 'SA133-029..031', typ: 'PH', dni: 7, tolH: 0, km: null, kmTolPct: 0, opis: 'Przegląd hamulca co 7 dni' },
    { id: uid(), match: 'SA136-013..019', typ: 'PH', dni: 7, tolH: 0, km: null, kmTolPct: 0, opis: 'Przegląd hamulca co 7 dni' },
  ];
}
const vSeries = id => (String(id).match(/^(EN57ALd|EN57AL|EN57AP|EN57|EN71|EN90|31WEbb|36WEhb|S[AN]\d{2,3})/i) || [''])[0];
const vNum = id => { const m = /-(\d{3})$/.exec(id); return m ? +m[1] : null; };
function ruleMatches(rule, vid) {
  const ser = vSeries(vid).toUpperCase();
  return String(rule.match).split(',').map(s => s.trim()).filter(Boolean).some(m => {
    const r = /^(.+?)-(\d{3})\.\.(\d{3})$/.exec(m);
    if (r) { const n = vNum(vid); return ser === r[1].toUpperCase() && n != null && n >= +r[2] && n <= +r[3]; }
    if (/-\d{3}$/.test(m)) return vid.toUpperCase() === m.toUpperCase();
    return ser === m.toUpperCase();
  });
}
/* najbardziej szczegółowa reguła danego typu: konkretny nr > zakres > seria */
function rulesFor(vid) {
  const out = {};
  for (const typ of ['PK', 'PH']) {
    const c = (S.rules || []).filter(r => r.typ === typ && ruleMatches(r, vid));
    c.sort((a, b) => spec(b.match) - spec(a.match));
    if (c[0]) out[typ] = c[0];
  }
  return out;
  function spec(m) { return /-\d{3}$/.test(m) && !m.includes('..') ? 3 : m.includes('..') ? 2 : 1; }
}

/* ====================== ROZPOZNAWANIE POJAZDÓW ====================== */
let _resCache = null;
function resolveVeh(tok) {
  if (!_resCache) {
    const m = new Map(); const byNum = new Map();
    for (const f of S.fleet) {
      m.set(f.id.toUpperCase(), f.id);
      for (const a of String(f.alias || '').split(/[,\s]+/).filter(Boolean)) m.set(a.toUpperCase(), f.id);
      const n = vNum(f.id); if (n != null) { if (!byNum.has(n)) byNum.set(n, []); byNum.get(n).push(f.id); }
    }
    _resCache = { m, byNum };
  }
  const t = String(tok).toUpperCase();
  if (_resCache.m.has(t)) return _resCache.m.get(t);
  if (/^\d{1,3}$/.test(t)) { const l = _resCache.byNum.get(+t); if (l && l.length === 1) return l[0]; }
  return null;
}
afterChangeHooks.unshift(() => { _resCache = null; _usageCache = null; MECH._st = {}; });
/* przebieg i użycie pojazdów ze wszystkich arkuszy Pracy EZT + SA: vid -> {date -> {km, obiegi:Set, rows:[]}} */
let _usageCache = null;
function fleetUsage() {
  if (_usageCache) return _usageCache;
  if (typeof _swapCache !== 'undefined') _swapCache = new Map();
  const U = new Map();
  // dwie Prace tego samego kalendarza na ten sam dzień (np. nowa z generatora) – liczy się nowsza, bez podwójnego km
  const seen = new Set(); const plan = [];
  const newest = S.prace.map((p, i) => [p, i]).sort((a, b) => String(b[0].created || '').localeCompare(String(a[0].created || '')) || b[1] - a[1]).map(x => x[0]);
  for (const p of newest) for (const d of pracaDates(p)) { const obs = p.obiegi.filter(ob => { if (!ob.rows.some(r => getCell(p, r.uid, d))) return false; const k = d + '|' + p.cal + '|' + ob.id; if (seen.has(k)) return false; seen.add(k); return true; }); if (obs.length) plan.push([p, d, obs]); }
  for (const [p, d, obs] of plan) for (const ob of obs) for (const r of ob.rows) {
    if (!runsOn(r, d) || r.strike) continue;
    const v = getCell(p, r.uid, d); if (!v) continue;
    for (const vid of [...new Set(vehTokens(v).map(t => resolveVeh2(t) || t))]) {
      if (!U.has(vid)) U.set(vid, {});
      const day = U.get(vid)[d] || (U.get(vid)[d] = { km: 0, obiegi: new Set(), rows: [] });
      day.km += (+r.km || 0); /* dokładne km kursu – zaokrąglenie dopiero w wyniku */ day.obiegi.add(ob.id); day.rows.push({ p, ob, r, v });
    }
  }
  // podmiany jednostek w ciągu dnia: dolicz zjazd / wyjazd do GP lub Cisowej
  for (const [p, d, obs] of plan) { let sw = []; try { sw = daySwaps(p, d).filter(x => !x.ob || obs.includes(x.ob)); } catch (e) { } for (const x of sw) { const vid = resolveVeh2(x.t) || x.t; if (!U.has(vid)) U.set(vid, {}); const day = U.get(vid)[d] || (U.get(vid)[d] = { km: 0, obiegi: new Set(), rows: [] }); day.km += x.km; (day.swaps ||= []).push(x); } }
  return (_usageCache = U);
}
/* wykonane przeglądy: z arkusza PK+PH (komórki z „PK”/„PH”), z adnotacji w Pracy EZT + SA i z wpisów ręcznych */
function inspections(vid) {
  const ev = { PK: [], PH: [] };
  const f = S.fleet.find(x => x.id === vid);
  if (f && f.lastPK) ev.PK.push(f.lastPK); if (f && f.lastPH) ev.PH.push(f.lastPH);
  for (const [mon, rows] of Object.entries(S.pkph || {})) { const r = rows[vid]; if (!r) continue; for (const [d, v] of Object.entries(r)) { const ds = `${mon}-${pad(+d)}`; const u = String(v).toUpperCase(); if (/\bPK\b|PK\+/.test(u)) ev.PK.push(ds); if (/\bPH\b|\+PH/.test(u)) ev.PH.push(ds); } }
  const U = fleetUsage().get(vid) || {};
  for (const [d, x] of Object.entries(U)) for (const rr of x.rows) { if (/P1/i.test(rr.r.prz_k) || hasTag(rr.v, 'PK+PM')) ev.PK.push(d); }
  ev.PK = [...new Set(ev.PK)].sort(); ev.PH = [...new Set(ev.PH)].sort();
  return ev;
}
const daysBetween = (a, b) => Math.round((D(b) - D(a)) / 864e5);
/* status przeglądu na dzień `at` */
function maintStatus(vid, at) {
  const rules = rulesFor(vid); const ev = inspections(vid); const U = fleetUsage().get(vid) || {};
  const f = S.fleet.find(x => x.id === vid) || {};
  const out = {};
  for (const typ of ['PK', 'PH']) {
    const rule = rules[typ]; if (!rule) continue;
    const last = ev[typ].filter(d => d <= at).pop() || null;
    let km = 0;
    if (typ === 'PK') { km = (last ? 0 : (+f.kmStart || 0)); for (const [d, x] of Object.entries(U)) if ((!last || d > last) && d <= at) km += x.km; }
    const dni = last ? daysBetween(last, at) : null;
    let lv = 'ok', why = [], pct = 0;
    if (rule.dni) {
      const limH = rule.dni * 24 + (rule.tolH || 0);
      if (dni == null) { lv = 'unk'; why.push('brak daty ostatniego ' + typ); }
      else { pct = Math.max(pct, dni / rule.dni); if (dni * 24 > limH) { lv = 'err'; why.push(`${dni} dni > ${rule.dni}${rule.tolH ? ' (+' + rule.tolH + ' h)' : ''}`); } else if (dni >= rule.dni - 1) { lv = lv === 'err' ? lv : 'warn'; why.push(`${dni}/${rule.dni} dni`); } else why.push(`${dni}/${rule.dni} dni`); }
    }
    if (rule.km) {
      const lim = rule.km * (1 + (rule.twardy ? 0 : (rule.kmTolPct || 0) / 100));
      pct = Math.max(pct, km / rule.km);
      if (km > lim) { lv = 'err'; why.push(`${Math.round(km)} km > ${Math.round(lim)}${rule.twardy ? ' (limit twardy!)' : ''}`); }
      else if (km > rule.km) { if (lv !== 'err') lv = 'warn'; why.push(`${Math.round(km)} km – w tolerancji (do ${Math.round(lim)})`); }
      else { if (km > rule.km * 0.9 && lv === 'ok') lv = 'warn'; why.push(`${Math.round(km)}/${rule.km} km`); }
    }
    if (lv === 'unk' && rule.km && !rule.dni) lv = 'ok';
    // prognoza terminu
    let due = null;
    if (rule.dni && last) due = addDays(last, rule.dni);
    if (rule.km) { let acc = km, d = at; for (let i = 0; i < 60; i++) { d = addDays(d, 1); acc += (U[d] && U[d].km) || 0; if (acc > rule.km) { if (!due || d < due) due = d; break; } } }
    out[typ] = { rule, last, km, dni, lv, why: why.join(' · '), pct, due };
  }
  return out;
}

/* ====================== ARKUSZ PROSTY (Paliwo, PK+PH) ====================== */
// lista podpowiedzi zawsze cała na ekranie: gdy brak miejsca pod komórką – otwiera się nad nią (jak w Excelu), wysokość dopasowana
function acFit(ac, inp, wrap) {
  try {
    const ir = inp.getBoundingClientRect(), wr = wrap.getBoundingClientRect(); const lo = Math.max(0, wr.top), hi = Math.min(window.innerHeight, wr.bottom);
    const below = hi - ir.bottom - 4, above = ir.top - lo - 4; const want = Math.min(ac.scrollHeight, 360);
    if (want <= below || below >= above) { ac.style.maxHeight = Math.max(80, Math.min(360, below)) + 'px'; }
    else { const mh = Math.max(80, Math.min(360, above)); ac.style.maxHeight = mh + 'px'; ac.style.top = (parseFloat(inp.style.top) - Math.min(want, mh)) + 'px'; ac.classList.add('acup'); }
    const on = ac.querySelector('.on'); if (on) on.scrollIntoView({ block: 'nearest' });
  } catch (e) { }
}
/* Wspólny komponent z obsługą klawiatury i myszy jak w arkuszu Praca EZT + SA. */
/* Ctrl+Z dla zmian dostępności i bazy pojazdów */
/* 10.44 MECHANIZM (19.12.2026): w migawce też S.settings.syKm – Delete na pustym polu „km”/„……” w Sytuacji wyłącza je dla pojazdu, a Ctrl+Z musi to przywrócić (test sy.js wykrył: Ctrl+Z zostawiał puste pole). Nie usuwać „km” z migawki. */
const pkSnap = () => JSON.stringify({ a: S.avail || {}, lm: S.locMan || {}, ln: S.locNames || {}, km: (S.settings && S.settings.syKm) || null, kmd: (S.settings && S.settings.syKmD) || null, b: Object.fromEntries((S.fleet || []).map(f => [f.id, [f.baza, f.bazaHist || null]])) });
function pkPut(js) { const o = JSON.parse(js); S.avail = o.a; if ('km' in o) { S.settings = S.settings || {}; if (o.km) S.settings.syKm = o.km; else delete S.settings.syKm; } if ('kmd' in o) { S.settings = S.settings || {}; if (o.kmd) S.settings.syKmD = o.kmd; else delete S.settings.syKmD; } if (o.lm) S.locMan = o.lm; if (o.ln) S.locNames = o.ln; (S.fleet || []).forEach((f, i) => { const x = Array.isArray(o.b) ? o.b[i] : o.b[f.id]; if (x) { f.baza = x[0]; if (x[1]) f.bazaHist = x[1]; else delete f.bazaHist; } }); MECH.invalidate(); }
/* lokalizacja pojazdu: Gdynia / Chojnice / wyłączony – od dnia (domyślnie dziś) do dnia albo na stałe */
function pkBaseAt(id, d) { const f = MECH.veh(id); if (!f) return 'GD'; let b = f.baza || 'GD'; for (const x of f.bazaHist || []) if (x.od <= d) b = x.baza; return f.stan === 'UTK' && b === 'GD' ? 'UTK' : b; }
/* 10.74: pojazd poza Gdynią w danym dniu (Chojnice, Bydgoszcz, inna) = kratka zablokowana; Gdynia, naprawa, X, UTK = wolne. Nie usuwać. */
/* MECHANIZM 10.84 „ZOSTAJE / ZNIKA W SYTUACJI” (dyspozytor 31.12.2026): przy lokalizacji poza Gdynią (Chojnice, Inna…) dyspozytor wybiera, czy pojazd
   zostaje w Sytuacji taborowej (położenie = ta miejscowość, Praca/usterka/PO/Uwagi wpisuje ręcznie), czy znika. Wybór zapisany w S.locMan[id] (pole k: 1 zostaje, 0 znika)
   dla tego samego zakresu dni; ostatni pasujący zakres wygrywa. W oknie domyślnie TAK (zostaje) – dla każdego pojazdu (EZT, spalinowe, nowe). Stare zapisy bez wyboru – jak dotąd (dane wstecz bez zmian). Nie usuwać. */
function syKeepAt(id, d) { try { const M = (S.locMan && S.locMan[id]) || []; for (let i = M.length - 1; i >= 0; i--) { const x = M[i]; if (x && x.a <= d && (x.b ? d <= x.b : true)) return 'k' in x ? x.k : undefined; } } catch (e) { } return undefined; }
function syHideAt(f, d) { const k = syKeepAt(f.id, d); if (k === 1) return false; if (k === 0) return MECH.avail(f.id, d) !== 'GD'; return MECH.isCH(f.id, d) && sytuGrp(f) >= 2; }
function pkLocked(id, date) { try { const av = MECH.avail(id, date); return !['GD', 'X', 'UTK', 'NAPR'].includes(av); } catch (e) { return false; } }
function pkLocDlg(id, pre, s, at) {
  if (typeof LIVE !== 'undefined' && LIVE.mode === 'view') { liveRoWarn(); return; }
  /* pojazd wyłączony decyzją UTK też ma lokalizację (np. Chojnice) – można ją zmieniać */
  if (document.querySelector('.uiov')) return;
  const f = MECH.veh(id); if (!f) return; const t0 = at || todayIso(); const curA = MECH.avail(id, t0);
  const prevFocus = document.activeElement;
  const el = isElecVeh(id); const opts = el ? [['GD', 'Gdynia'], ['X', 'Wyłączony']] : [['GD', 'Gdynia'], ['CH', 'Chojnice'], ['X', 'Wyłączony']];
  let sel = pre && opts.some(o => o[0] === pre) ? pre : el ? (curA === 'GD' ? 'X' : 'GD') : (curA === 'CH' ? 'GD' : 'CH');
  opts.push(['O', 'Inna…']); const curO = !['GD', 'CH', 'X', 'UTK', 'NAPR'].includes(curA) ? curA : '';
  const oinp = h('input', { class: 'inp', type: 'text', placeholder: 'np. Bydgoszcz', value: curO ? (S.locNames || {})[curO] || '' : '', list: 'locnames' });
  const odl = h('datalist', { id: 'locnames' }, ...Object.values(S.locNames || {}).map(n => h('option', { value: n })));
  if (pre && !opts.some(o => o[0] === pre) && locFind(pre)) { sel = 'O'; oinp.value = S.locNames[locFind(pre)]; }
  const btns = opts.map(([v, t]) => h('button', { class: 'btn locb', 'data-v': v, onclick: () => { sel = v; paint(); if (v === 'O') setTimeout(() => oinp.focus(), 0); } }, t));
  const sinp = h('input', { class: 'inp', type: 'text', maxlength: 5, style: 'width:80px;text-transform:uppercase', title: 'Skrót miejscowości – widać go w kalendarzu PK+PH (jak CH = Chojnice). Program podpowiada sam, możesz zmienić.', placeholder: 'skrót' });
  const sAuto = () => { const nm = oinp.value.replace(/\s+/g, ' ').trim(); const k = nm ? locFind(nm) : null; /* 10.84: skrót zawsze do edycji */ if (!sinp.dataset.man) sinp.value = k ? locShow(k) : nm ? locCode(nm, '', true) : ''; };
  oinp.addEventListener('input', sAuto); sinp.addEventListener('input', () => { sinp.dataset.man = sinp.value ? 1 : ''; }); setTimeout(sAuto, 0);
  const orow = h('label', { class: 'ufield' }, h('span', {}, 'inna lokalizacja (miejscowość) i skrót'), h('div', { class: 'row', style: 'gap:6px' }, oinp, sinp), odl);
  const bus = !el && sytuGrp(f) >= 2; let chN = curO && /CHOJNICE/i.test((S.locNames || {})[curO] || ''); if (chN) sel = 'CH'; /* autobus do Chojnic: oddanie (znika z Sytuacji Gdyni) albo tylko naprawa (zostaje w Sytuacji) */
  const chA = h('button', { class: 'btn locc', 'data-c': 'odd', onclick: () => { chN = false; paint(); } }, h('span', { style: 'white-space:normal;text-align:left' }, '🔄 Oddanie do PRS Chojnice', h('br'), h('small', {}, 'jeździ u nich – znika z naszej Sytuacji'))), chB = h('button', { class: 'btn locc', 'data-c': 'napr', onclick: () => { chN = true; paint(); } }, h('span', { style: 'white-space:normal;text-align:left' }, '🔧 Naprawa w PRS Chojnice', h('br'), h('small', {}, 'wróci do nas – zostaje w Sytuacji')));
  const chrow = h('div', { class: 'ufield' }, h('span', {}, 'Chojnice – oddanie czy naprawa?'), h('div', { style: 'display:flex;flex-direction:column;gap:6px;min-width:0' }, chA, chB));
  let kpG = syKeepAt(id, t0) !== 0; const kpY = h('button', { class: 'btn locc', 'data-k': '1', onclick: () => { kpG = true; paint(); } }, h('span', { style: 'white-space:normal;text-align:left' }, '✅ TAK – zostaje w Sytuacji taborowej', h('br'), h('small', {}, 'położenie = ta miejscowość; Pracę, usterkę, PO i Uwagi wpisujesz sam'))), kpN = h('button', { class: 'btn locc', 'data-k': '0', onclick: () => { kpG = false; paint(); } }, h('span', { style: 'white-space:normal;text-align:left' }, '❌ NIE – usuń z Sytuacji taborowej', h('br'), h('small', {}, 'w tych dniach pojazdu nie ma w Sytuacji')));
  const kprow = h('div', { class: 'ufield' }, h('span', {}, 'Czy pojazd ma zostać w Sytuacji taborowej?'), h('div', { style: 'display:flex;flex-direction:column;gap:6px;min-width:0' }, kpY, kpN));
  const paint = () => { btns.forEach(b => b.classList.toggle('pri', b.dataset.v === sel)); orow.style.display = sel === 'O' ? '' : 'none'; chrow.style.display = 'none'; /* 10.84: zamiast „oddanie/naprawa” – jedno pytanie Tak/Nie (kprow) dla każdego pojazdu */ chA.classList.toggle('pri', !chN); chB.classList.toggle('pri', !!chN); kprow.style.display = (sel !== 'GD' && sel !== 'X') ? '' : 'none'; kpY.classList.toggle('pri', !!kpG); kpN.classList.toggle('pri', !kpG); };
  const od = h('input', { class: 'inp', type: 'date', value: t0 });
  const doD = h('input', { class: 'inp', type: 'date', value: '' });
  const stal = h('input', { type: 'checkbox' });
  const syncD = () => { doD.disabled = stal.checked; if (stal.checked) doD.value = ''; };
  stal.addEventListener('change', syncD);
  const info = h('div', { class: 'small muted' }, `Teraz: ${MECH.availLabel[curA] || curA}. Bez daty „do” = tylko dzień „od”. „Na stałe” zmienia lokalizację pojazdu od dnia „od”.`);
  const close = () => { ov.remove(); try { prevFocus && prevFocus.focus({ preventScroll: true }); } catch (e) { } };
  const ok = h('button', { class: 'btn pri', onclick: () => {
    const kSel = (sel !== 'GD' && sel !== 'X') ? (kpG ? 1 : 0) : undefined; /* 10.84: każdy pojazd, każda lokalizacja poza Gdynią – Tak/Nie */
    /* 10.84: bez osobnej „Naprawy w PRS Chojnice” – Chojnice + TAK/NIE (stare zapisy zostają jak są) */
    if (sel === 'O') { const nm = oinp.value.replace(/\s+/g, ' ').trim(); if (!nm) { toast('Wpisz miejscowość, np. Bydgoszcz', 'warn'); oinp.focus(); return; } const kOld = locFind(nm); if (kOld) { const sv = sinp.value.trim().toUpperCase(); if (sv && sv !== locShow(kOld)) { const er = locAbbrOk(kOld, sv); if (er) { toast(er, 'warn'); sinp.focus(); return; } } } else if (sinp.value.trim() && sinp.dataset.man) { const er = locAbbrOk(null, sinp.value); if (er) { toast(er, 'warn'); sinp.focus(); return; } }
      sel = locCode(locNice(nm), sinp.value); if (kOld) { const sv = sinp.value.trim().toUpperCase(); if (sv && sv !== locShow(kOld)) { S.locAbbr = S.locAbbr || {}; if (sv === kOld) delete S.locAbbr[kOld]; else S.locAbbr[kOld] = sv; } } }
    const a = od.value; let b = stal.checked ? '' : (doD.value || a);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(a)) { toast('Wybierz dzień „od”', 'warn'); return; }
    if (b && b < a) { toast('Dzień „do” jest przed dniem „od”', 'warn'); return; }
    if (b && (Date.parse(b) - Date.parse(a)) / 864e5 > 366) { toast('Najwyżej rok naraz', 'warn'); return; }
    const lab = MECH.availLabel[sel] || sel;
    const n = pkUndo(`${id}: ${lab} od ${plDate(a)}${b ? ' do ' + plDate(b) : ' na stałe'}`, () => {
      S.avail = S.avail || {}; const A = S.avail[id] = S.avail[id] || {}; (S.locT = S.locT || {})[id] = Date.now(); /* Łatka 10.11 */
      { const LM = S.locMan = S.locMan || {}; const q = (LM[id] || []).filter(x => !(x.a === a && x.b === (b || ''))); q.push(kSel === undefined ? { a, b: b || '' } : { a, b: b || '', k: kSel }); LM[id] = q.slice(-60); } /* ręczna zmiana w PK+PH ma pierwszeństwo przed położeniem z Sytuacji (w tym zakresie dni) */
      if (!b) { const fv = MECH.veh(id); if (fv.bazaHist) fv.bazaHist = fv.bazaHist.filter(x => x.od < a); MECH.setBase(id, sel, a); for (const d of Object.keys(A)) if (d >= a && (A[d] === sel || !/^(X|UTK|NAPR)$/.test(A[d]))) delete A[d]; } /* Łatka 10.12: „na stałe” usuwa stare wpisy miejscowości (np. CH) od tego dnia */
      else {
        /* zakres „od–do” poza Gdynią: poza zakresem pojazd jest w Gdyni (w tym miesiącu i dalej), np. CH 11–27 → 1–10 Gdynia, 11–27 Chojnice, od 28 Gdynia */
        if (sel !== 'GD') { const m0 = a.slice(0, 8) + '01'; const fv = MECH.veh(id); if (fv.bazaHist) fv.bazaHist = fv.bazaHist.filter(x => x.od < m0); if (pkBaseAt(id, m0) !== 'GD') MECH.setBase(id, 'GD', m0); } /* wcześniejsze zakresy zostają */
        const carryW = d => { const v = A[d]; delete A[d]; const c = MECH.availCarry(id, d); if (v !== undefined) A[d] = v; return c; }; /* 10.28: Chojnice z końca miesiąca przechodzą dalej – „Gdynia” w zakresie musi zostać zapisana */
        const b1 = addDays(b, 1), after = MECH.avail(id, b1); /* 10.28: po zakresie „Gdynia” pojazd wraca tam, gdzie był (np. Chojnice) */
        for (let d = a; d <= b; d = addDays(d, 1)) { if (pkBaseAt(id, d) === sel && !(sel === 'GD' && carryW(d))) delete A[d]; else A[d] = sel; }
        if (sel === 'GD' && after !== 'GD' && !A[b1] && !/^(X|UTK)$/.test(after)) { for (let d = b1; d.slice(0, 7) === b1.slice(0, 7); d = addDays(d, 1)) if (!A[d]) A[d] = after; }
        for (const d of Object.keys(A).sort().reverse()) if (A[d] === 'GD' && pkBaseAt(id, d) === 'GD' && !isCoachVeh(id) && !carryW(d)) delete A[d]; /* wagon 120A: „Gdynia” zostaje zapisana – tylko wtedy wagon jest w Sytuacji */ /* zbędne wpisy „Gdynia” */
      }
      if (!Object.keys(A).length) delete S.avail[id];
      MECH.invalidate(); save();
    }, () => s ? s._paint() : renderSheet());
    if (!n) { close(); toast('Bez zmian – pojazd ma już tę lokalizację', 'warn'); return; }
    close(); if (s) s._paint(); afterChange([]);
    toast(`${id} – ${lab} od ${plDate(a)}${b ? (b !== a ? ' do ' + plDate(b) : '') : ' (na stałe)'}`, 'ok');
  } }, 'Zapisz');
  const no = h('button', { class: 'btn', onclick: close }, 'Anuluj');
  const box = h('div', { class: 'uidlg', tabindex: '-1' },
    h('div', { class: 'uimsg' }, `Lokalizacja pojazdu ${id}`),
    h('div', { class: 'uibtn', style: 'justify-content:flex-start' }, ...btns),
    orow, chrow, kprow,
    h('label', { class: 'ufield' }, h('span', {}, 'od dnia'), od),
    h('label', { class: 'ufield' }, h('span', {}, 'do dnia (włącznie)'), doD),
    h('label', { class: 'ufield' }, stal, h('span', {}, ' na stałe (zmiana lokalizacji)')),
    info, h('div', { class: 'uibtn' }, no, ok));
  const ov = h('div', { class: 'uiov' }, box);
  ov.addEventListener('keydown', e => { e.stopPropagation(); if (e.key === 'Escape') { e.preventDefault(); close(); } else if (e.key === 'Enter' && e.target.classList && e.target.classList.contains('locb')) { e.preventDefault(); sel = e.target.dataset.v; paint(); ok.click(); } else if (e.key === 'Enter' && e.target.tagName !== 'BUTTON') { e.preventDefault(); ok.click(); } });
  const tOpen = performance.now(); ov.addEventListener('mousedown', e => { if (e.target === ov && performance.now() - tOpen > 500) close(); });
  document.body.append(ov); paint(); setTimeout(() => btns.find(b => b.dataset.v === sel).focus(), 0);
}
function pkUndo(label, fn, redraw) {
  if (typeof LIVE !== 'undefined' && LIVE.mode === 'view') { liveRoWarn(); return 0; } 
  const before = pkSnap(); fn(); const after = pkSnap(); if (before === after) return;
  const put = js => { pkPut(js); save(); redraw && redraw(); };
  undoStack.push({ label, custom: true, snap: true, undo: () => put(before), redo: () => put(after), view: S.view }); redoStack.length = 0; logChange(label); return true;
}
/* 10.59 MECHANIZM (22.12.2026, prośba dyspozytora z 14.12): podwójne kliknięcie w komórkę (np. Uwagi w Sytuacji) stawia kursor TAM, GDZIE KLIKNIĘTO –
   jak w Excelu – można dopisać PRZED istniejącym tekstem. Działa tylko, gdy w edytorze jest ten sam tekst co w komórce; inaczej jak dawniej (kursor na końcu).
   F2 / Enter / pisanie – bez zmian. Nie usuwać. */
function ssClickPos(td, e) { try {
  let node = null, off = 0; if (document.caretRangeFromPoint) { const r = document.caretRangeFromPoint(e.clientX, e.clientY); if (r) { node = r.startContainer; off = r.startOffset; } }
  else if (document.caretPositionFromPoint) { const r = document.caretPositionFromPoint(e.clientX, e.clientY); if (r) { node = r.offsetNode; off = r.offset; } }
  if (!node || !td.contains(node) || node.nodeType !== 3) return null;
  let n = 0; const w = document.createTreeWalker(td, NodeFilter.SHOW_TEXT); for (let t = w.nextNode(); t; t = w.nextNode()) { if (t === node) return n + off; n += t.nodeValue.length; } return null;
} catch (x) { return null; } }
class SimpleSheet {
  _paint() { const A = SimpleSheet.active && SimpleSheet.active !== this && SimpleSheet.active.cfg && this.cfg && SimpleSheet.active.cfg.name === this.cfg.name && SimpleSheet.active.wrap && SimpleSheet.active.wrap.isConnected ? SimpleSheet.active : this; if (A.wrap && !A.wrap.isConnected && SimpleSheet.active && SimpleSheet.active.wrap && SimpleSheet.active.wrap.isConnected) { if (typeof renderSheet === 'function') renderSheet(); return; } A.render(); if (A.cfg.after) A.cfg.after(); }
  constructor(host, cfg) { SimpleSheet.active = this; this.host = host; this.cfg = cfg; this.sel = { r: 0, c: 0, ar: 0, ac: 0 }; this.ed = null; this.build(); }
  fmtKey(row, col) { return `s|${this.cfg.fmtName || this.cfg.name}|${row.id ?? row.uid ?? this.cfg.rows().indexOf(row)}|${col.k}`; }
  get rows() { const all = this.cfg.rows(); return typeof ssViewRows === 'function' ? ssViewRows(this, all) : all; }
  get cols() { const all = this.cfg.cols(); return typeof ssViewCols === 'function' ? ssViewCols(this, all) : all; }
  build() {
    this.host.innerHTML = ''; this.wrap = h('div', { class: 'gridwrap ss', tabindex: '0' }); this.host.append(this.wrap);
    this.hbar = this.hbarTop = null; this.host.style.flexDirection = this.cfg.hbar ? 'column' : '';
    if (this.cfg.hbar) {
      this.wrap.classList.add('hbarw'); this.hbar = h('div', { class: 'sshbar', title: 'Przewijanie w poziomie (także Shift + kółko myszy)' }, h('div', { class: 'sshin' })); this.host.append(this.hbar);
      this.hbarTop = null; // górny pasek przewijania usunięty na życzenie – zostaje dolny pasek, kółko myszy i strzałki
      for (const b of [this.hbar, this.hbarTop].filter(Boolean)) {
        const mark = () => { b._user = Date.now(); }; for (const ev of ['pointerdown', 'wheel', 'touchstart', 'keydown']) b.addEventListener(ev, mark, { passive: true });
        b.addEventListener('pointerdown', () => { b._down = true; }); addEventListener('pointerup', () => { if (b._down) { b._down = false; b._user = Date.now(); } });
        b.addEventListener('scroll', () => { if (b._prog != null && Math.abs(b.scrollLeft - b._prog) < 1) { b._prog = null; return; } b._prog = null;
          if (!b._down && !(b._user && Date.now() - b._user < 800)) { if (b.scrollLeft !== this.wrap.scrollLeft) { b._prog = this.wrap.scrollLeft; b.scrollLeft = this.wrap.scrollLeft; } return; }
          if (this.wrap.scrollLeft !== b.scrollLeft) this.wrap.scrollLeft = b.scrollLeft; }); }
      this.wrap.addEventListener('scroll', () => { const x = this.wrap.scrollLeft; for (const b of [this.hbar, this.hbarTop].filter(Boolean)) if (b.scrollLeft !== x && !b._down && !(b._user && Date.now() - b._user < 800)) { b._prog = x; b.scrollLeft = x; } /* 10.54: gdy dyspozytor trzyma/przeciąga dolny pasek, tabela NIE cofa paska (spóźnione zdarzenie scroll tabeli szarpało pasek i „wciągało do końca”). Nie usuwać. */ const t = this.wrap.querySelector('.sstt'); if (t) t.style.transform = `translateX(${this.wrap.scrollLeft}px)`; });
      this.wrap.addEventListener('wheel', e => { const k = e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? this.wrap.clientWidth : 1; const horiz = e.shiftKey || Math.abs(e.deltaX) > Math.abs(e.deltaY); if (!horiz) return; const dx = (e.shiftKey ? (e.deltaY || e.deltaX) : e.deltaX) * k; if (dx) { e.preventDefault(); this.wrap.scrollLeft += dx; } }, { passive: false });
      if (typeof ResizeObserver !== 'undefined') { this._ro = new ResizeObserver(() => { if (this._fit) this._fit(); }); this._ro.observe(this.wrap); }
    }
    this.wrap.addEventListener('keydown', e => this.key(e));
    let drag = false;
    this.wrap.addEventListener('mousedown', e => {
      const td = e.target.closest('td[data-r]'); if (!td) return; if (this.ed) this.commit();
      if (e.button === 2) return;
      this.setSel(+td.dataset.r, +td.dataset.c, e.shiftKey); drag = true; e.preventDefault(); this.wrap.focus({ preventScroll: true });
    });
    this.wrap.addEventListener('mouseover', e => { if (!drag) return; const td = e.target.closest('td[data-r]'); if (td) { this.sel.r = +td.dataset.r; this.sel.c = +td.dataset.c; this.paint(); } });
    /* 10.39: zaznaczanie myszą + kółko (jak w Excelu) – przy przewijaniu z wciśniętym przyciskiem zaznaczenie idzie za kursorem, nic nie ginie */
    if (!SimpleSheet._mxy) { SimpleSheet._mxy = { x: 0, y: 0 }; document.addEventListener('mousemove', e => { SimpleSheet._mxy.x = e.clientX; SimpleSheet._mxy.y = e.clientY; const d = SimpleSheet._drag; if (d && d.isDrag() && (e.buttons & 1)) d.under(); }, true); }
    const under = () => { const { x, y } = SimpleSheet._mxy; if (!x && !y) return; const t = document.elementFromPoint(x, y); const td = t && t.closest && t.closest('td[data-r]'); if (td && this.wrap.contains(td)) { const r = +td.dataset.r, c = +td.dataset.c; if (r !== this.sel.r || c !== this.sel.c) { this.sel.r = r; this.sel.c = c; this.paint(); } } };
    this.wrap.addEventListener('mousedown', e => { if (e.button === 0) SimpleSheet._drag = { isDrag: () => drag, under }; }, true);
    this.wrap.addEventListener('scroll', () => { if (drag) requestAnimationFrame(under); }, { passive: true });
    if (SimpleSheet._mu) window.removeEventListener('mouseup', SimpleSheet._mu); SimpleSheet._mu = () => drag = false; window.addEventListener('mouseup', SimpleSheet._mu);
    this.wrap.addEventListener('dblclick', e => { const td = e.target.closest('td[data-r]'); if (td) { const at = ssClickPos(td, e); this.setSel(+td.dataset.r, +td.dataset.c); this.edit(); const ed = this.ed && this.ed.inp; if (ed && at != null && at <= ed.value.length && (td.textContent || '').trim() === ed.value.trim()) { try { const lead = (td.textContent || '').length - (td.textContent || '').trimStart().length; const k = Math.max(0, Math.min(ed.value.length, at - lead)); ed.scrollLeft = 0; ed.setSelectionRange(k, k); const R = this.ed && this.ed._agm; if (R && R.setSel) R.setSel(k, k); /* komórka z pokolorowaną częścią tekstu – edytor z formatowaniem */ } catch (x) { } } } });
    this.wrap.addEventListener('contextmenu', e => { e.preventDefault(); const td = e.target.closest('td[data-r]'); if (td) { const r = +td.dataset.r, c = +td.dataset.c, q = this.rect(); /* 10.14: prawy przycisk w zaznaczeniu NIE zmienia zaznaczenia (jak w Excelu) – Kopiuj bierze całość */ if (!(r >= q.r0 && r <= q.r1 && c >= q.c0 && c <= q.c1) && !td.classList.contains('insel')) this.setSel(r, c); } this.ctx(e.clientX, e.clientY); });
    this.wrap.addEventListener('copy', e => { if (this.ed) return; e.preventDefault(); e.clipboardData.setData('text/plain', this.tsv()); this.clipKeep(); toast('Skopiowano'); });
    this.wrap.addEventListener('cut', e => { if (this.ed) return; e.preventDefault(); e.clipboardData.setData('text/plain', this.tsv()); this.clipKeep(); const n = this.set(this.cells().map(x => ({ ...x, v: '' })), this.cfg.name + ': wycięcie'); toast(`Wycięto ${n} kom.`); });
    this.wrap.addEventListener('paste', e => { if (this.ed) return; e.preventDefault(); this.paste(e.clipboardData.getData('text/plain')); });
    this.wrap.addEventListener('scroll', () => { if (this.ed && performance.now() - this.ed.t0 > 400) this.commit(); });
    this.wrap.addEventListener('mousemove', e => { const td = e.target.closest('td[data-r]'); if (td) this.cross(+td.dataset.r, +td.dataset.c, 'colhov', 'rowhov'); });
    this.wrap.addEventListener('mouseleave', () => this.cross(null, null, 'colhov', 'rowhov'));
    this.wrap.addEventListener('click', e => { const bs = e.target.closest('.base'); if (bs && this.cfg.editHook && e.detail === 1) { const td = bs.closest('td[data-r]'); if (td) { this.setSel(+td.dataset.r, +td.dataset.c); this.edit(); return; } } const b = e.target.closest('.ddb'); if (b) { const td = b.closest('td[data-r]'); this.setSel(+td.dataset.r, +td.dataset.c); this.edit(); } });
    this.render();
  }
  render() {
    try { syFmtInherit(this); } catch (e) { }
    const rows = this.rows, cols = this.cols, sx = this.wrap.scrollLeft, sy = this.wrap.scrollTop;
    let html = `<table class="grid ss${this.cfg.hbar && this.cfg.title ? ' noh0' : ''}" ${this.cfg.hbar ? ` style="width:${cols.reduce((s, c) => s + (+c.w || 0), 0)}px"` : ''}><colgroup>${cols.map(c => `<col style="width:${c.w}px">`).join('')}</colgroup><thead>`;
    if (this.cfg.title && !this.cfg.hbar) html += `<tr class="h0"><th class="title" colspan="${cols.length}">${this.cfg.hbar ? `<div class="sstt">${this.cfg.title()}</div>` : this.cfg.title()}</th></tr>`;
    if (this.cfg.headTop) html += `<tr class="h1">${cols.map(c => `<th class="${c.hcls || ''}" title="${esc(c.htitle || '')}">${c.top || ''}</th>`).join('')}</tr>`;
    const dc = c => c.date ? ` dw${dow(c.date)}${isHol(c.date) ? ' hd' : ''}` : '';
    html += `<tr class="h2s">${cols.map((c, i) => `<th data-hc="${i}" class="${c.hcls || ''}${dc(c)}${c.fz ? ' fz' : ''}" ${c.fz ? `style="left:${c.left}px"` : ''} title="${esc(c.htitle || '')}">${c.t}</th>`).join('')}</tr></thead><tbody>`;
    rows.forEach((row, ri) => {
      html += `<tr class="${this.cfg.rowCls ? this.cfg.rowCls(row, ri) : ''}">` + cols.map((c, ci) => {
        const spn = this.cfg.span ? this.cfg.span(row, c, ci) : 1; if (spn === 0) return '';
        const x = this.cfg.cell(row, c, ri) || {}; const ro = this.cfg.readonly && this.cfg.readonly(row, c);
        const dd = c.date ? ' sd' : '';
        const ddb = c.list && !ro && !row._sum ? '<i class="ddb" title="Wybierz z listy (Alt+↓)">▾</i>' : '';
        let fa = S.fmt && !row._new && !row._sum ? fmtAttr(this.fmtKey(row, c)) : null; const ff = fa && S.fmt[this.fmtKey(row, c)];
        if (this.cfg.defBg && !row._new && !row._sum && !row.lbl && !(S.fmt && (S.fmt[this.fmtKey(row, c)] || {}).bg)) { const db = this.cfg.defBg(row, c); if (db) fa = { cls: (fa ? fa.cls : '') + ' sygrp', css: (fa ? fa.css : '') + `--sygrp:${db};` }; } /* tylko tło domyślne: fiolet „km” i inne kolory automatyczne oraz Twój kolor wygrywają */ /* 10.17: kolor grupy pojazdów (Sytuacja) */
        if (ff && ff.nt) x.title = (x.title ? x.title + '\n' : '') + '📝 ' + ff.nt;
        if (!row.lbl && typeof cfMatch === 'function' && S.settings.cf && S.settings.cf.length) { try { const cm = cfMatch(x.text != null ? x.text : String(x.html || '').replace(/<[^>]+>/g, ''), c, true); if (cm) fa = { cls: fa ? fa.cls : '', css: (fa ? fa.css : '') + cm }; } catch (e) { } }
        return `<td data-r="${ri}" data-c="${ci}"${spn > 1 ? ` colspan="${spn}"` : ''} class="${c.cls || ''} ${x.cls || ''}${dd}${ro ? ' ro' : ''}${c.fz ? ' fz' : ''}${c.list ? ' haslist' : ''}${fa ? fa.cls : ''}" ${c.fz || fa ? `style="${c.fz ? `left:${c.left}px;` : ''}${fa ? fa.css : ''}"` : ''} ${x.title ? `title="${esc(x.title)}"` : ''}>${x.html != null ? x.html : esc(x.text ?? '')}${ddb}</td>`;
      }).join('') + '</tr>';
    });
    html += '</tbody></table>';
    this.wrap.innerHTML = html;
    this.tds = []; for (const td of this.wrap.querySelectorAll('td[data-r]')) (this.tds[+td.dataset.r] = this.tds[+td.dataset.r] || [])[+td.dataset.c] = td; if (this.cfg.span) this.tds.forEach(R => { let last = null; for (let c = 0; c < cols.length; c++) { if (R[c]) last = R[c]; else if (last) R[c] = last; } }); /* komórka scalona: zakryte kolumny wskazują tę samą komórkę */
    this.wrap.scrollLeft = sx; this.wrap.scrollTop = sy; this.clamp(); this.paint();
    if (this.cfg.narrow) { const tw = cols.reduce((s, c) => s + (+c.w || 0), 0) + 26; this.wrap.style.flex = '1 1 auto'; this.wrap.style.width = tw + 'px'; this.wrap.style.maxWidth = '100%'; this.wrap.style.overflowY = 'scroll'; this.wrap.classList.add('ssnarrow'); }
    if (this.hbar) { const fzW = cols.filter(c => c.fz).reduce((s, c) => s + c.w, 0), tot = cols.reduce((s, c) => s + c.w, 0); this.hbar.style.marginLeft = fzW + 'px'; if (this.hbarTop) this.hbarTop.style.marginLeft = fzW + 'px'; const fit = () => { if (!this.hbar || !this.wrap.isConnected) return; for (const b of [this.hbar, this.hbarTop].filter(Boolean)) { b.firstChild.style.width = Math.max(0, this.wrap.scrollWidth - this.wrap.clientWidth + b.clientWidth) + 'px'; if (b.scrollLeft !== this.wrap.scrollLeft) { b._prog = this.wrap.scrollLeft; b.scrollLeft = this.wrap.scrollLeft; } } }; this._fit = fit; fit(); requestAnimationFrame(fit); const tt = this.wrap.querySelector('.sstt'); if (tt) tt.style.transform = `translateX(${this.wrap.scrollLeft}px)`; }
  }
  clamp() { const s = this.sel, R = this.rows.length - 1, C = this.cols.length - 1; for (const k of ['r', 'ar']) s[k] = Math.max(0, Math.min(R, s[k])); for (const k of ['c', 'ac']) s[k] = Math.max(0, Math.min(C, s[k])); }
  rect() { const s = this.sel; return { r0: Math.min(s.r, s.ar), r1: Math.max(s.r, s.ar), c0: Math.min(s.c, s.ac), c1: Math.max(s.c, s.ac) }; }
  paint() {
    $$('.insel,.cur', this.wrap).forEach(td => td.classList.remove('insel', 'cur'));
    const { r0, r1, c0, c1 } = this.rect();
    for (let r = r0; r <= r1; r++) for (let c = c0; c <= c1; c++) this.tds[r]?.[c]?.classList.add('insel');
    this.tds[this.sel.r]?.[this.sel.c]?.classList.add('cur');
    this.cross(this.sel.r, this.sel.c, 'colhl', 'rowhl');
    if (this.cfg.onSel) this.cfg.onSel(this.rows[this.sel.r], this.cols[this.sel.c]); if (window.fmtSync) fmtSync();
  }
  cross(r, c, cc, rc) {
    this._x = this._x || {}; const o = this._x[cc]; if (o && o.r === r && o.c === c && o.t === this.tds) return;
    if (o) o.els.forEach(td => td.classList.remove(cc, rc));
    const els = [];
    if (r != null && this.tds[r]) { for (const row of this.tds) { const td = row && row[c]; if (td) { td.classList.add(cc); els.push(td); } } for (const td of this.tds[r]) if (td) { td.classList.add(rc); els.push(td); } }
    $$(`th.${cc}`, this.wrap).forEach(th => th.classList.remove(cc)); if (c != null) $$(`th[data-hc="${c}"]`, this.wrap).forEach(th => th.classList.add(cc));
    this._x[cc] = { r, c, els, t: this.tds };
  }
  setSel(r, c, ext) { this.sel.r = r; this.sel.c = c; if (!ext) { this.sel.ar = r; this.sel.ac = c; } this.clamp(); this.paint(); this.vis(); }
  vis() {
    const td = this.tds[this.sel.r]?.[this.sel.c]; if (!td) return; const w = this.wrap; const head = this.wrap.querySelector('thead').offsetHeight;
    const fzW = this.cols.filter(c => c.fz).reduce((a, c) => a + c.w, 0);
    if (td.offsetTop - head < w.scrollTop) w.scrollTop = td.offsetTop - head; else if (td.offsetTop + td.offsetHeight > w.scrollTop + w.clientHeight) w.scrollTop = td.offsetTop + td.offsetHeight - w.clientHeight;
    if (!this.cols[this.sel.c].fz) { if (td.offsetLeft - fzW < w.scrollLeft) w.scrollLeft = td.offsetLeft - fzW; else if (td.offsetLeft + td.offsetWidth > w.scrollLeft + w.clientWidth) w.scrollLeft = td.offsetLeft + td.offsetWidth - w.clientWidth; }
  }
  val(row, col) { if (!row || !col) return ''; const x = this.cfg.cell(row, col) || {}; return x.raw != null ? x.raw : (x.text ?? ''); }
  canEdit(row, col) { return !(this.cfg.readonly && this.cfg.readonly(row, col)); }
  set(changes, label) { // changes: [{row, col, v}]
    changes = (changes || []).filter(x => x && x.row && x.col);
    if (typeof LIVE !== 'undefined' && LIVE.mode === 'view') { liveRoWarn(); return 0; } 
    let ch = changes.filter(x => this.canEdit(x.row, x.col) && !(x.row._new && (x.v === '' || x.v == null))); if (ch.length > 1 && this.cfg.noBulk) ch = ch.filter(x => !this.cfg.noBulk(x.row, x.col)); if (!ch.length) return 0; if (this.cfg.mapChanges) { ch = this.cfg.mapChanges(ch, label, this) || ch; if (!ch.length) { this._paint(); return 0; } }
    // wpis w wierszu „+” tworzy nowy rekord (jeden na każdy wiersz nowego wpisu)
    const created = []; const nmap = new Map();
    if (this.cfg.newRow) ch = ch.map(x => { if (!x.row._new) return x; const k = x.row._k ?? 0; if (!nmap.has(k)) { const r = this.cfg.newRow(); nmap.set(k, r); created.push(r); } return { ...x, row: nmap.get(k) }; });
    else ch = ch.filter(x => !x.row._new);
    const olds = ch.map(x => created.includes(x.row) ? '' : this.cfg.oldVal ? this.cfg.oldVal(x.row, x.col) ?? this.val(x.row, x.col) : this.val(x.row, x.col));
    const xBefore = pkSnap(); let xAfter = null; const init = created.map(r => ({ ...r }));
    const res = r => this.cfg.resolve ? this.cfg.resolve(r) : r;
    const apply0 = (useOld) => {
      if (useOld) { if (created.length) created.forEach(r => this.cfg.dropRow(r)); ch.forEach((x, i) => { if (!created.includes(x.row)) this.cfg.setVal(res(x.row), x.col, olds[i]); }); }
      else { if (created.length && this._redo) created.forEach((r, i) => { for (const k of Object.keys(r)) delete r[k]; Object.assign(r, init[i]); this.cfg.reAddRow(r); }); ch.forEach((x, i) => this.cfg.setVal(res(x.row), x.col, x.v)); }
      this._redo = true; save(); this._paint();
    };
    // dostępność (CH/X) i historia bazy zmieniane przy okazji wpisu – cofane razem z nim
    let apply = (useOld) => { if (useOld) { apply0(true); if (xAfter != null && xAfter !== xBefore) { pkPut(xBefore); save(); this._paint(); } } else { apply0(false); if (xAfter != null) { if (xAfter !== xBefore) { pkPut(xAfter); save(); this._paint(); } } else xAfter = pkSnap(); } };
    const rec0 = SY_PROP_REC; SY_PROP_REC = []; let rec; try { this._redo = false; apply(false); } finally { rec = SY_PROP_REC; SY_PROP_REC = rec0; } this.lastCreated = created[0] || null;
    { const ap = apply; const put = (useOld) => { SY_PROP_BUSY++; try { ap(useOld); } finally { SY_PROP_BUSY--; } if (rec.length) { syPropPut(rec, useOld ? 'before' : 'after'); save(); this._paint(); } }; apply = put; }
    /* 10.44 MECHANIZM (19.12.2026): Ctrl+Z / Ctrl+Y ZAWSZE bez ponownego przenoszenia na D+1… (SY_PROP_BUSY) – przenoszenie dzieje się tylko przy wpisie;
       cofanie/ponawianie przywraca dokładnie zapisane dni (rec). Wcześniej przy pustym rec Ctrl+Z przenosił starą wartość na kolejne dni
       (np. Delete „PK” w Uwagach 18/19, Ctrl+Z → „PK” pojawiało się też 19/20). Test prop.js. */ /* 10.44: Ctrl+Z / Ctrl+Y obejmują też dni, na które przeszła zmiana */
    undoStack.push({ label, custom: true, snap: xAfter != null && xAfter !== xBefore, undo: () => apply(true), redo: () => { this._redo = true; apply(false); }, view: S.view }); redoStack.length = 0;
    logChange(label + ` (${ch.length})`);
    return ch.length;
  }
  edit(initial) {
    const row = this.rows[this.sel.r], col = this.cols[this.sel.c]; if (!row || !col) return;
    if (row && row.id === 'L:120A' && initial == null && /^k:/.test(curTabKey())) { pk120Toggle(); return; } /* PK+PH: Enter na pasku wagonów 120A – zwiń / rozwiń */
    if (row && row.lbl && typeof syToggleGrp === 'function' && /^(y|l):/.test(curTabKey())) { if (initial == null) syToggleGrp(curTabKey()[0], row); else syRename(curTabKey()[0], curTabKey().slice(2), row, initial); return; }
    if (!this.canEdit(row, col)) { toast(row && row.lbl ? 'To pasek grupy – wpisuj w wierszach pojazdów' : ((this.cfg.roMsgFn && this.cfg.roMsgFn(row, col)) || col.roMsg || 'Kolumna wyliczana automatycznie')); return; }
    if (this.cfg.editHook && this.cfg.editHook(row, col, initial, this)) return;
    const td = this.tds[this.sel.r][this.sel.c]; this.vis();
    const wr = this.wrap.getBoundingClientRect(), tr = td.getBoundingClientRect();
    const inp = h('input', { class: 'editor', spellcheck: 'false', autocomplete: 'off', style: `left:${tr.left - wr.left + this.wrap.scrollLeft}px;top:${tr.top - wr.top + this.wrap.scrollTop}px;width:${Math.max(tr.width, 90)}px;height:${tr.height}px;font:600 13px Arial` });
    inp.value = initial != null ? initial : this.val(row, col);
    this.wrap.append(inp); inp.focus(); if (initial == null) { const L = inp.value.length; try { inp.setSelectionRange(L, L); } catch (e) { } }
    this.ed = { inp, row, col, quick: initial != null, items: [], i: -1, ac: null, t0: performance.now() };
    const isList = !!col.list; let first = true;
    const acUpd = () => {
      const src = col.ac ? col.ac(row) : null; if (this.ed.ac) { this.ed.ac.remove(); this.ed.ac = null; }
      if (!src) return;
      // lista rozwijana: przy otwarciu pokazuje wszystko (zaznaczona bieżąca wartość), pisanie zawęża
      const q = isList && first && initial == null ? '' : norm(inp.value); first = false;
      if (!q && !isList) return;
      const pre = q ? src.filter(x => norm(x.v).startsWith(q) || norm(x.v).split(/\s+/).some(w => w.startsWith(q))) : null;
      let items = q ? (pre.length ? pre : src.filter(x => norm(x.v).includes(q) || norm(x.n || '').includes(q))) : src.slice();
      if (/^\d+$/.test(q)) { const ex = src.find(x => /^\d+$/.test(String(x.v)) && +x.v === +q); if (ex) items = [ex, ...items.filter(x => x !== ex)]; }
      items = items.slice(0, isList ? 400 : 10);
      if (!items.length || (!isList && items.length === 1 && norm(items[0].v) === q)) return;
      this.ed.items = items; const cur = items.findIndex(x => norm(x.v) === norm(inp.value) || (/^\d+$/.test(inp.value.trim()) && /^\d+$/.test(String(x.v)) && +x.v === +inp.value.trim())); this.ed.i = cur >= 0 ? cur : (isList && !q ? Math.max(0, items.findIndex(x => x.hl)) : 0);
      const ac = h('div', { class: 'ac' + (isList ? ' ddl' : ''), style: `left:${inp.style.left};top:${parseFloat(inp.style.top) + tr.height}px;min-width:${Math.max(tr.width, 160)}px` });
      ac.addEventListener('mousedown', ev => { ev.preventDefault(); ev.stopPropagation(); inp.focus(); }); // pasek przewijania listy nie zamyka edycji
      const paint = () => {
        ac.innerHTML = '';
        items.forEach((it, j) => ac.append(h('div', { class: (j === this.ed.i ? 'on' : '') + (it.hl ? ' hl' : ''), onmousedown: ev => { ev.preventDefault(); inp.value = it.v; if (isList) { this.ed.ac.remove(); this.ed.ac = null; this.commit([0, 1]); } else acUpd(); } }, h('span', it.col ? { style: `color:${it.col};font-weight:900`, html: `<i class="dyd" style="background:${it.col}"></i>` + esc(it.v) } : {}, it.col ? undefined : it.v), h('small', {}, it.n || ''))));
        const on = ac.children[this.ed.i]; if (on) on.scrollIntoView({ block: 'nearest' });
      };
      this.ed.paintAc = paint; this.wrap.append(ac); this.ed.ac = ac; paint(); acFit(ac, inp, this.wrap);
    };
    inp.addEventListener('input', acUpd);
    inp.addEventListener('keydown', e => {
      e.stopPropagation(); const k = e.key; const E = this.ed;
      if (E.ac && (k === 'ArrowDown' || k === 'ArrowUp')) { e.preventDefault(); E.i = (E.i + (k === 'ArrowDown' ? 1 : -1) + E.items.length) % E.items.length; E.paintAc(); return; }
      if (E.ac && (k === 'PageDown' || k === 'PageUp')) { e.preventDefault(); E.i = Math.max(0, Math.min(E.items.length - 1, E.i + (k === 'PageDown' ? 10 : -10))); E.paintAc(); return; }
      if (!E.ac && col.list && (k === 'ArrowDown' && e.altKey || k === 'F4')) { e.preventDefault(); first = true; acUpd(); return; }
      if (E.ac && (k === 'Enter' || k === 'Tab') && E.i >= 0) { inp.value = E.items[E.i].v; E.ac.remove(); E.ac = null; }
      if (k === 'Enter' && (e.ctrlKey || e.metaKey)) { e.preventDefault(); const v = inp.value.trim(); const cs = this.cells().filter(x => this.canEdit(x.row, x.col)); if (cs.length > 1) { this.cancel(); this._last = v; const n = this.set(cs.map(x => ({ row: x.row, col: x.col, v })), this.cfg.name + ': wpis do zaznaczenia'); toast(`Wpisano do ${n || cs.length} kom. (Ctrl+Z cofa)`, 'ok'); } else this.commit(); return; }
      if (k === 'Enter') { e.preventDefault(); this.commit([e.shiftKey ? -1 : 1, 0]); }
      else if (k === 'Tab') { e.preventDefault(); this.commit([0, e.shiftKey ? -1 : 1]); }
      else if (k === 'Escape') { e.preventDefault(); this.cancel(); }
      else if (E.quick && /^Arrow/.test(k)) { e.preventDefault(); this.commit({ ArrowUp: [-1, 0], ArrowDown: [1, 0], ArrowLeft: [0, -1], ArrowRight: [0, 1] }[k]); }
    });
    inp.addEventListener('blur', () => setTimeout(() => { if (this.ed && this.ed.inp === inp && document.activeElement !== inp) this.commit(); }, 120));
    acUpd();
  }
  commit(move) {
    const e = this.ed; if (!e) return; this.ed = null; const v = e.inp.value.trim(); this._last = v; e.inp.remove(); e.ac && e.ac.remove();
    let r = this.sel.r; const c = this.sel.c; this.lastCreated = null;
    if (v !== String(this.val(e.row, e.col))) this.set([{ row: e.row, col: e.col, v }], `${this.cfg.name}: ${e.col.date ? plDate(e.col.date) : String(e.col.t).replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim()}`);
    // kursor podąża za rekordem (nowy wiersz / zmiana kolejności po dacie i godzinie)
    const tgt = this.lastCreated || e.row; const ni = this.rows.indexOf(tgt); if (ni >= 0) r = ni;
    this.sel.r = r; this.sel.c = c; this.sel.ar = r; this.sel.ac = c; this.wrap.focus({ preventScroll: true });
    if (move) { let nc = this.sel.c + move[1]; const row = this.rows[this.sel.r + move[0]]; if (move[1] && row) while (nc > 0 && nc < this.cols.length - 1 && !this.canEdit(row, this.cols[nc])) nc += move[1]; this.setSel(this.sel.r + move[0], nc); } else this.paint();
  }
  cancel() { const e = this.ed; if (!e) return; this.ed = null; e.inp.remove(); e.ac && e.ac.remove(); this.wrap.focus({ preventScroll: true }); }
  cells() { const { r0, r1, c0, c1 } = this.rect(); const o = []; const RR = this.rows, CC = this.cols; for (let r = r0; r <= r1; r++) for (let c = c0; c <= c1; c++) { if (!RR[r] || !CC[c]) continue; o.push({ row: RR[r], col: CC[c], r, c }); } return o; }
  /* MECHANIZM 10.85 „KOPIUJ SZARĄ PODPOWIEDŹ” (dyspozytor 31.12.2026, IMG_8314 Liczniki: Ctrl+C z „GDYNIA POST.” przy SA133-030, Ctrl+V na 028 – kratka się czyściła):
     kratka z szarą podpowiedzią (pusta wartość, widać np. GDYNIA GŁ.) kopiuje się tak, jak ją widać – jak w Excelu. Wklejenie wpisuje ten tekst, nie czyści. Inne kratki bez zmian. Nie usuwać. */
  cval(row, col) { const v = this.val(row, col); if (v !== '' || !row || !col) return v; try { const x = this.cfg.cell(row, col) || {}; if (x.html && /class="syhint"/.test(x.html)) { const d = document.createElement('div'); d.innerHTML = x.html; const h = (d.textContent || '').trim(); /* same kropki „……” = brak podpowiedzi → pusta kratka (jak wcześniej) */ return /^[.\s…·–-]*$/.test(h) ? v : h; } } catch (e) { } return v; }
  tsv() { const { r0, r1, c0, c1 } = this.rect(); const L = []; for (let r = r0; r <= r1; r++) { const a = []; for (let c = c0; c <= c1; c++) a.push(this.cval(this.rows[r], this.cols[c])); L.push(a.join('\t')); } return L.join('\n'); }
  /* schowek wewnętrzny: wartości + formatowanie (kolor, tło, pole „km”) – jak w Excelu, na każdej zakładce */
  clipKeep() { const { r0, r1, c0, c1 } = this.rect(); const F = []; for (let r = r0; r <= r1; r++) { const a = []; for (let c = c0; c <= c1; c++) { const row = this.rows[r], col = this.cols[c]; const f = row && col && !row._new && !row._sum && !row.lbl && S.fmt ? S.fmt[this.fmtKey(row, col)] : null; a.push(f ? JSON.parse(JSON.stringify(f)) : null); } F.push(a); } SimpleSheet._clip = { t: this.tsv(), f: F }; }
  clipFmt(t, dry) { const C = SimpleSheet._clip; const n = x => String(x ?? '').replace(/\r/g, '').replace(/\n+$/, ''); if (!C || n(C.t) !== n(t) || !C.f.some(a => a.some(Boolean))) return null; const { r0, c0 } = this.rect(); const keys = [], news = [];
    const one = C.f.length === 1 && C.f[0].length === 1; const add = (row, col, f) => { if (!row || !col || row._new || row._sum || row.lbl) return; keys.push(this.fmtKey(row, col)); news.push(f ? JSON.parse(JSON.stringify(f)) : null); };
    const rd = r => (this._redir && r && this._redir.get(r)) || r; /* 10.14: format idzie za danymi – do tego samego pojazdu co wartości */
    if (one) for (const x of this.cells()) add(rd(x.row), x.col, C.f[0][0]); else C.f.forEach((a, i) => a.forEach((f, j) => add(rd((this._pline && this._pline[i]) || this.rows[r0 + i]), this.cols[c0 + j], f)));
    if (!keys.length) return null; if (dry) return true; const st = S.fmt || (S.fmt = {}); const olds = keys.map(k => st[k] ? JSON.parse(JSON.stringify(st[k])) : null);
    const put = arr => { const st = S.fmt || (S.fmt = {}); keys.forEach((k, i) => { if (arr[i]) st[k] = arr[i]; else delete st[k]; }); save(); };
    put(news); return { olds, news, put }; }
  /* całe wiersze z innej zakładki dnia (Sytuacja / Liczniki): wiersz trafia do TEGO SAMEGO pojazdu (seria + numer), a nie „na ślepo” w to samo miejsce
     – różna kolejność, usunięte / dodane wiersze, paski grup w zaznaczeniu nic nie psują. Hala i nowe wiersze – kolejno od zaznaczonego miejsca. */
  syVehPaste(data, r0, c0, ch) {
    const K = this.cols.map(c => c.k); const iS = K.indexOf('ser'), iN = K.indexOf('nr'), iV = K.indexOf('veh'); if (iV < 0 && (iS < 0 || iN < 0)) return false;
    const W = this.cols.length; if (!data.length || data[0].length < Math.min(W, 4)) return false; const cs = data[0].length >= W ? 0 : c0; if (cs !== 0) return false;
    const nk = x => { x = String(x || '').toUpperCase().replace(/\s+/g, ''); const m = x.match(/^(.*?)-?0*(\d+)$/); return m ? m[1].replace(/-$/, '') + '-' + m[2] : x; };
    const keyL = l => iV >= 0 ? nk(String(l[iV] || '').replace(/\s*[-–]\s*/, '-')) : (String(l[iS] || '').trim() && String(l[iN] || '').trim() ? nk(String(l[iS]).trim() + '-' + String(l[iN]).trim()) : '');
    const tgt = new Map(); this.rows.forEach(r => { if (r.lbl || r.hala || r._new || !(r.f || r.x || r.id)) return; const k = iV >= 0 ? nk(ssCellTxt(this, r, this.cols[iV]).replace(/\s*[-–]\s*/, '-')) : nk(ssCellTxt(this, r, this.cols[iS]) + '-' + ssCellTxt(this, r, this.cols[iN])); if (k && !tgt.has(k)) tgt.set(k, r); });
    const isLbl = l => { const v = [...new Set(l.map(x => String(x || '').trim()).filter(Boolean))]; return v.length === 1 && !/^\d+\.?$/.test(v[0]) && !keyL(l); };
    const hits = data.filter(l => tgt.has(keyL(l))).length; if (!hits) return false;
    let pos = r0; let skipped = 0;
    this._pline = []; data.forEach((l, li) => { const k = keyL(l); const row = k && tgt.get(k);
      if (row) { this._pline[li] = row; l.forEach((v, j) => { const col = this.cols[j]; if (col && j !== iS && j !== iN && j !== iV && col.k !== 'lp') ch.push({ row, col, v: v.trim() }); }); pos = this.rows.indexOf(row) + 1; return; }
      if (isLbl(l) || !l.some(x => String(x || '').trim())) return;
      while (pos < this.rows.length && this.rows[pos].lbl) pos++; const r = this.rows[pos];
      if (r && (r.hala || r._new) ) { l.forEach((v, j) => { const col = this.cols[j]; if (col) ch.push({ row: r, col, v: v.trim() }); }); pos++; } else skipped++; });
    if (skipped) setTimeout(() => toast(`Pominięto ${skipped} wiersz(y) – tego pojazdu nie ma w tym dniu (dodaj go: „＋ Dodaj wiersz”)`, 'warn'), 50);
    return true;
  }
  paste(t) {
    const before = undoStack.length; this._pline = null; this._redir = null; const hasFx = this.clipFmt(t, true);
    const emptyT = t == null || !String(t).replace(/[\r\n\t]/g, '').trim(); if (hasFx && emptyT) t = String(t ?? ''); /* pusta komórka z formatem (np. pole „km”) – wkleja format i czyści wartość jak w Excelu */
    const fxLater = () => { const fx = this.clipFmt(t); this._pline = null; this._redir = null; if (fx) { const s0 = this; setTimeout(() => { const E = undoStack.length > before ? undoStack.pop() : null; undoStack.push({ label: this.cfg.name + ': wklejenie (z formatem)', custom: true, snap: true, undo: () => { fx.put(fx.olds); E && E.undo(); s0.render(); }, redo: () => { E && E.redo(); fx.put(fx.news); s0.render(); }, view: S.view }); redoStack.length = 0; s0.render(); }, 0); } };
    if (emptyT && !hasFx) { toast('Schowek jest pusty – nic nie wklejono', 'warn'); return; }
    const data = ssParseTsv(String(t)); const { r0, c0 } = this.rect(); const ch = [];
    if (data.length === 1 && data[0].length === 1) for (const x of this.cells()) ch.push({ row: x.row, col: x.col, v: data[0][0].trim() });
    else if (this.syVehPaste && this.syVehPaste(data, r0, c0, ch)) { /* Łatka 10.10: całe wiersze Sytuacji / Liczników – każdy do tego samego pojazdu */ }
    else { const R0 = this.rows; data.forEach((line, i) => line.forEach((v, j) => { let row = R0[r0 + i]; const col = this.cols[c0 + j]; if (this.cfg.newRow && (!row || row._new)) row = { _new: true, _k: i }; if (row && col) ch.push({ row, col, v: v.trim() }); })); }
    const lost = ch.filter(x => x.row && x.row.lbl).length; const ch2 = ch.filter(x => !(x.row && x.row.lbl));
    this._redir = new Map(); const nSet = this.set(ch2, this.cfg.name + ': wklejenie'); fxLater();
    toast(`Wklejono ${nSet} kom.${lost ? ` (pominięto ${lost} na pasku grupy – wklej poniżej)` : ''}`);
  }
  key(e) {
    if (this.ed || uiModalOpen()) return; const k = e.key, ctrl = e.ctrlKey || e.metaKey, sh = e.shiftKey;
    if (this._spRet && !(k === ' ' && (sh || ctrl)) && !['Shift', 'Control', 'Meta', 'Alt'].includes(k)) { const p = this._spRet; this._spRet = null;
      if (!ctrl && !['Delete', 'Backspace'].includes(k) && p.r < this.rows.length && p.c < this.cols.length) { Object.assign(this.sel, { r: p.r, c: p.c, ar: p.r, ac: p.c }); this.paint(); if (k === 'Escape') { e.preventDefault(); return; } } }
    if (k.length === 1 && ((e.getModifierState && e.getModifierState('AltGraph')) || (e.ctrlKey && e.altKey && /^[ąćęłńóśźżĄĆĘŁŃÓŚŹŻ€]$/.test(k)))) { e.preventDefault(); e.stopPropagation(); this.edit(k); return; } // polskie litery (AltGr)
    if (e.altKey && k === 'ArrowDown' && this.cols[this.sel.c] && this.cols[this.sel.c].list) { e.preventDefault(); this.edit(); return; }
    const mv = { ArrowUp: [-1, 0], ArrowDown: [1, 0], ArrowLeft: [0, -1], ArrowRight: [0, 1] }[k];
    if (mv) { e.preventDefault(); if (ctrl) { const [r, c] = this.jump(mv[0], mv[1]); this.setSel(r, c, sh); } else this.setSel(this.sel.r + mv[0], this.sel.c + mv[1], sh); return; }
    if (k === 'PageDown' || k === 'PageUp') { e.preventDefault(); this.setSel(this.sel.r + (k === 'PageDown' ? 15 : -15), this.sel.c, sh); return; }
    if (k === 'Home') { e.preventDefault(); this.setSel(ctrl ? 0 : this.sel.r, 0, sh); return; }
    if (k === 'End') { e.preventDefault(); this.setSel(ctrl ? this.rows.length - 1 : this.sel.r, this.cols.length - 1, sh); return; }
    if (k === 'Tab') { e.preventDefault(); this.setSel(this.sel.r, this.sel.c + (sh ? -1 : 1)); return; }
    if (k === 'Enter' || k === 'F2') { e.preventDefault(); this.edit(); return; }
    if (!ctrl && (k === 'Delete' || k === 'Backspace')) { e.preventDefault(); const n = this.set(this.cells().map(x => ({ ...x, v: '' })), this.cfg.name + ': wyczyszczenie'); if (n) toast(`Wyczyszczono ${n} kom.`); return; }
    if (ctrl && k.toLowerCase() === 'd') { e.preventDefault(); const { r0, r1, c0, c1 } = this.rect(); const ch = []; for (let c = c0; c <= c1; c++) { const src = this.val(this.rows[r0], this.cols[c]); for (let r = r0 + 1; r <= r1; r++) ch.push({ row: this.rows[r], col: this.cols[c], v: src }); } this.set(ch, this.cfg.name + ': wypełnij w dół'); return; }
    if (ctrl && !sh && k.toLowerCase() === 'r') { e.preventDefault(); const { r0, r1, c0, c1 } = this.rect(); const ch = []; for (let r = r0; r <= r1; r++) { const src = this.val(this.rows[r], this.cols[c0]); for (let c = c0 + 1; c <= c1; c++) ch.push({ row: this.rows[r], col: this.cols[c], v: src }); } this.set(ch, this.cfg.name + ': wypełnij w prawo'); return; } // Ctrl+R jak w Excelu
    if (ctrl && !e.altKey && (k === '-' || e.code === 'NumpadSubtract') && this.cfg.delRow) { e.preventDefault(); this.cfg.delRow(this.rows[this.sel.r]); return; } // Ctrl+− = usuń wiersz (jak Ctrl+Delete)
    if (ctrl && !e.altKey && (k === '+' || e.code === 'NumpadAdd') && !sh) { const it = this.cfg.addRow ? { f: () => this.cfg.addRow(this.sel.r) } : this.cfg.ctxExtra && this.cfg.ctxExtra(this).find(x => /^Wstaw/.test(x.t || '') && x.f); if (it) { e.preventDefault(); it.f(); return; } } // Ctrl++ (klawiatura numeryczna) = wstaw wiersz
    if (ctrl && k.toLowerCase() === 'a') { e.preventDefault(); Object.assign(this.sel, { ar: 0, ac: 0, r: this.rows.length - 1, c: this.cols.length - 1 }); this.paint(); return; }
    if (ctrl && e.shiftKey && (k === '+' || k === '=') && this.cfg.ctxExtra) { const it = this.cfg.ctxExtra(this).find(x => /^Wstaw/.test(x.t || '')); if (it) { e.preventDefault(); it.f(); return; } }
    if (ctrl && !e.altKey && (k === 'Delete' || k === '-' || e.code === 'NumpadSubtract') && !this.cfg.delRow && this.cfg.ctxExtra) { const it = this.cfg.ctxExtra(this).find(x => /^Usuń wiersz/.test(x.t || '') && x.f); if (it) { e.preventDefault(); it.f(); return; } } // Ctrl+Del / Ctrl+− w Sytuacji i Licznikach
    if (ctrl && k === 'Delete' && this.cfg.delRow) { e.preventDefault(); this.cfg.delRow(this.rows[this.sel.r]); return; }
    if (ctrl && k === 'Insert' && this.cfg.addRow) { e.preventDefault(); this.cfg.addRow(this.sel.r); return; }
    if (ctrl && k === 'Insert' && this.cfg.ctxExtra) { const it = this.cfg.ctxExtra(this).find(x => /^Wstaw/.test(x.t || '') && x.f); if (it) { e.preventDefault(); it.f(); return; } } // Ctrl+Insert – wstaw wiersz w każdej zakładce
    if (e.altKey && this.cfg.altKeys && this.cfg.altKeys[k.toLowerCase()]) { e.preventDefault(); e.stopPropagation(); this.cfg.altKeys[k.toLowerCase()](this); return; }
    if (k === ' ' && (sh || ctrl)) { e.preventDefault(); e.stopPropagation(); if (!this._spRet) this._spRet = { r: this.sel.r, c: this.sel.c }; if (sh && !ctrl) Object.assign(this.sel, { ar: this.sel.r, ac: 0, c: this.cols.length - 1 }); else Object.assign(this.sel, { ar: 0, ac: this.sel.c, r: this.rows.length - 1 }); this.paint(); return; }
    if (k === 'Escape') { if (this.sel.ar !== this.sel.r || this.sel.ac !== this.sel.c) { e.preventDefault(); this.setSel(this.sel.r, this.sel.c); } return; }
    if (ctrl && (k === ';' || k === ':' || e.code === 'Semicolon')) { e.preventDefault(); e.stopPropagation(); this.edit(sh ? plHM() : plDate(todayIso())); return; }
    if (k.length === 1 && !ctrl && !e.altKey) { e.preventDefault(); e.stopPropagation(); this.edit(k); }
  }
  jump(dr, dc) { // Ctrl+strzałka jak w Excelu: do końca bloku danych / do następnej wypełnionej komórki / do krawędzi
    const R = this.rows.length - 1, C = this.cols.length - 1; let r = this.sel.r, c = this.sel.c;
    const full = (r, c) => String(this.val(this.rows[r], this.cols[c]) ?? '').trim() !== '', ok = (r, c) => r >= 0 && r <= R && c >= 0 && c <= C;
    if (!ok(r + dr, c + dc)) return [r, c];
    if (full(r, c) && full(r + dr, c + dc)) { while (ok(r + dr, c + dc) && full(r + dr, c + dc)) { r += dr; c += dc; } return [r, c]; }
    r += dr; c += dc; while (ok(r, c) && !full(r, c)) { if (!ok(r + dr, c + dc)) return [r, c]; r += dr; c += dc; } return [r, c];
  }
  ctx(x, y) {
    const items = [{ hd: this.cfg.name }, { t: 'Edytuj', k: 'F2', f: () => this.edit() }, { t: 'Wypełnij w dół', k: 'Ctrl+D', f: () => this.key({ key: 'd', ctrlKey: true, preventDefault() { } }) }, { t: 'Wyczyść', k: 'Del', f: () => this.key({ key: 'Delete', preventDefault() { } }) }];
    if (this.cfg.ctxExtra) items.push({ sep: 1 }, ...this.cfg.ctxExtra(this));
    showContext(x, y, items);
  }
}

/* ====================== ZAKŁADKI ARKUSZY (jak w Excelu) ====================== */
function months() {
  const set = new Set(); for (const p of S.prace) for (const d of pracaDates(p)) set.add(d.slice(0, 7));
  for (const f of S.fuel) if (f && f.date) set.add(String(f.date).slice(0, 7));
  try { for (const d of sytuDays()) if (!(S.sytu[d] && S.sytu[d]._auto)) set.add(syMon(d)); for (const d of lkDays()) if (!(S.lk[d] && S.lk[d]._auto)) set.add(d.slice(0, 7)); } catch (e) { }
  return [...set].sort();
}
const monName = m => MONTHS[+m.slice(5) - 1];
function sheetTabsAll() {
  // kolejność jak w skoroszycie: dla każdego miesiąca Praca (D), (C), PALIWO, PK+PH
  const ms = months(); const tabs = []; const dupM = m => ms.some(x => x !== m && x.slice(5) === m.slice(5)); const yy = m => dupM(m) ? ' ' + m.slice(0, 4) : '';
  const pm = p => p.from.slice(0, 7);
  for (const p of S.prace.filter(p => pm(p) < ms[0])) tabs.push({ key: 'p:' + p.id, t: dupM(pm(p)) ? p.name : p.name.replace(/ \d{4}/, ''), title: `${p.name} · ${plDate(p.from)}–${plDate(p.to)}`, kind: 'praca' });
  for (const m of ms) { for (const p of S.prace.filter(p => pm(p) === m)) tabs.push({ key: 'p:' + p.id, t: dupM(pm(p)) ? p.name : p.name.replace(/ \d{4}/, ''), title: `${p.name} · ${plDate(p.from)}–${plDate(p.to)}`, kind: 'praca' }); tabs.push({ key: 'f:' + m, t: 'PALIWO ' + monName(m) + yy(m), title: `Ewidencja paliwa ${monName(m).toLowerCase()} ${m.slice(0, 4)}`, kind: 'paliwo' }); tabs.push({ key: 'k:' + m, t: 'PK+PH ' + monName(m) + yy(m), title: `Przeglądy PK (kontrolny) i PH (hamulca) ${monName(m).toLowerCase()} ${m.slice(0, 4)}`, kind: 'pkph' }); for (const d of lkDays().filter(d => d.slice(0, 7) === m)) tabs.push({ key: 'l:' + d, t: 'LICZNIKI ' + lkLabel(d), title: `Liczniki km i motogodziny na godz. 6:00 – ${lkLabel(d)}.${d.slice(0, 4)}`, kind: 'lk' }); for (const d of sytuDays().filter(d => syMon(d) === m)) tabs.push({ key: 'y:' + d, t: 'SYTUACJA ' + sytuLabel(d), title: `Sytuacja taborowa PRS Gdynia ${sytuLabel(d)}.${addDays(d, 1).slice(0, 4)}`, kind: 'sytu' }); tabs.push({ key: 'o:' + m, t: 'OZNACZENIA SA', title: 'Oznaczenia pojazdów spalinowych (Gdynia + Chojnice) – ta sama lista w każdym miesiącu', kind: 'ozn' }); tabs.push({ key: 'q:' + m, t: 'PARAMETRY TABORU', title: 'Parametry taboru (miejsca, masy, długość, prędkość) – ta sama tabela w każdym miesiącu', kind: 'ozn' }); }
  const hid = new Set(S.hidTabs || []); return tabs.filter(t => !hid.has(t.key));
}
/* ---- usuwanie zakładek (jak w Excelu: prawy przycisk na zakładce → Usuń) ---- */
function tabTitle(key) { const t = sheetTabsAll().find(x => x.key === key); return t ? (t.kind === 'sytu' ? 'SYTUACJA ' + sytuLabel(key.slice(2)) : t.t) : key; }
function tabMenu(e, key) {
  e.preventDefault(); e.stopPropagation(); const m = monthOfKey(key); const hidM = (S.hidTabs || []).filter(k => monthOfKey(k) === m);
  const items = [{ hd: tabTitle(key) }, { t: 'Otwórz', k: '', f: () => openTab(key) }, { t: '🗑 Usuń zakładkę', k: '', f: () => tabDelete(key) }, { sep: 1 }];
  if (key[0] === 'y' || key[0] === 'l') items.push({ t: '＋ Nowy dzień sytuacji', k: '', f: () => sytuNew() }, { t: '＋ Nowe liczniki', k: '', f: () => lkNew() });
  items.push({ t: '＋ Utwórz Pracę (D/C) na następny miesiąc', k: '', f: () => monthNow() });
  if (hidM.length) items.push({ sep: 1 }, ...hidM.map(k => ({ t: '↺ Przywróć ' + (k[0] === 'f' ? 'PALIWO ' : k[0] === 'q' ? 'PARAMETRY TABORU ' : k[0] === 'o' ? 'OZNACZENIA SA ' : 'PK+PH ') + monName(k.slice(2)), k: '', f: () => tabRestore(k) })));
  showContext(e.clientX, e.clientY, items);
}
function tabUndoable(label, fn, after) {
  if (typeof LIVE !== 'undefined' && LIVE.mode === 'view') { liveRoWarn(); return false; }
  const snap = () => JSON.stringify({ p: S.prace, f: S.fuel, k: S.pkph || {}, fm: S.fmt || {}, h: S.hidTabs || [], n: S.noAuto || [], c: S.cur, t: S.tab, as: S.dayAs || null, km: S.kmpk || null, tn: S.settings.tabNm || null, tc: S.settings.tabCol || null, to: S.settings.tabOrd || null });
  const before = snap(); fn(); const aft = snap(); if (before === aft) return false;
  const put = js => { const o = JSON.parse(js); S.prace = o.p; S.fuel = o.f; S.pkph = o.k; S.fmt = o.fm; S.hidTabs = o.h; S.noAuto = o.n; S.cur = o.c; S.tab = o.t; if (o.as) S.dayAs = o.as; else delete S.dayAs; if (o.km) S.kmpk = o.km; else delete S.kmpk; for (const [a, b] of [['tn', 'tabNm'], ['tc', 'tabCol'], ['to', 'tabOrd']]) { if (o[a]) S.settings[b] = o[a]; else delete S.settings[b]; } if (!S.prace.some(p => p.id === S.cur)) S.cur = S.prace[0].id; save(); MECH.invalidate(); renderAll(); };
  undoStack.push({ label, custom: true, snap: true, undo: () => put(before), redo: () => put(aft), view: S.view }); redoStack.length = 0; save(); MECH.invalidate(); logChange(label); if (after) after(); return true;
}
function tabDelete(key) {
  if (typeof LIVE !== 'undefined' && LIVE.mode === 'view') { liveRoWarn(); return; }
  const name = tabTitle(key), k0 = key[0], id = key.slice(2);
  if (k0 === 'p' && S.prace.length <= 1) { toast('To jedyna zakładka Pracy – najpierw wczytaj albo utwórz inną (Rozkład / import)', 'warn'); return; }
  (k0 === 'o' ? uiConfirm : uiConfirmDel)(k0 === 'o' ? `Ukryć zakładkę „${name}” w tym miesiącu?\nLista zostaje (w innych miesiącach dalej jest). Przywrócisz: prawy przycisk na zakładce → ↺ Przywróć albo Ctrl+Z.` : `Usunąć zakładkę „${name}” razem z jej danymi?\nCtrl+Z przywraca.`).then(ok => { if (!ok) return; if (k0 === 'p' && typeof snapPut === 'function') { try { snapPut('m', 'przed usunięciem zakładki ' + name, JSON.parse(JSON.stringify(S))).catch(() => { }); } catch (e) { } } /* kopia zapasowa – także po odświeżeniu strony */
    if (k0 === 'y' || k0 === 'l') { sytuDelTab(key); return; }
    const all = sheetTabs(); const i = all.findIndex(x => x.key === key); const nx = all[i - 1] || all[i + 1];
    tabUndoable('Usunięcie zakładki ' + name, () => {
      if (k0 === 'p') { const p = S.prace.find(x => x.id === id); if (!p) return; S.prace = S.prace.filter(x => x !== p);
        for (const d of p.dAdd || []) if (S.dayAs && S.dayAs[d] && !S.prace.some(o => (o.dAdd || []).includes(d))) { delete S.dayAs[d]; for (const o of S.prace) if ((o.dDel || []).includes(d) && calNatural(o.cal, d)) { o.dDel = o.dDel.filter(x => x !== d); if (!o.dDel.length) delete o.dDel; } } // „pożyczone” dni wracają
        if (S.dayAs && !Object.keys(S.dayAs).length) delete S.dayAs; const st = S.fmt || {}; for (const k of Object.keys(st)) if (k.startsWith('g|' + id + '|')) delete st[k]; S.noAuto = [...new Set([...(S.noAuto || []), p.from.slice(0, 7) + '|' + p.cal])]; if (S.cur === id) S.cur = (S.prace.find(x => x.from.slice(0, 7) === p.from.slice(0, 7)) || S.prace[S.prace.length - 1]).id; }
      else if (k0 === 'o') { S.hidTabs = [...new Set([...(S.hidTabs || []), key])]; } // lista zostaje – w innych miesiącach dalej widoczna, ↺ Przywróć w menu zakładki
      else if (k0 === 'f') { S.fuel = S.fuel.filter(f => !String(f.date).startsWith(id)); S.hidTabs = [...new Set([...(S.hidTabs || []), key])]; }
      else if (k0 === 'k') { if (S.pkph) delete S.pkph[id]; if (S.kmpk) for (const v of Object.values(S.kmpk)) for (const d of Object.keys(v || {})) if (d.startsWith(id)) delete v[d]; const st = S.fmt || {}; for (const k of Object.keys(st)) if (k.startsWith('s|PK+PH ' + id + '|')) delete st[k]; S.hidTabs = [...new Set([...(S.hidTabs || []), key])]; }
      S.tab = nx && nx.key !== key ? nx.key : 'p:' + S.cur; if (S.tab.startsWith('p:')) S.cur = S.tab.slice(2);
    }, () => { renderAll(); if (S.view === 'grid') openTab(S.tab); });
    toast(`${k0 === 'o' ? 'Ukryto' : 'Usunięto'} zakładkę ${name} (Ctrl+Z przywraca)`, 'warn'); });
}
function tabRestore(key) { tabUndoable('Przywrócenie zakładki', () => { S.hidTabs = (S.hidTabs || []).filter(k => k !== key); if (!S.hidTabs.length) delete S.hidTabs; S.tab = key; }, () => openTab(key)); }
function curTabKey() { if (S.tab && S.tab.startsWith('m:')) S.tab = 'k:' + S.tab.slice(2); return S.tab || ('p:' + S.cur); }
/* ====================== MIESIĄCE (górny pasek) ====================== */
function monthOfKey(key) { if (!key) return null; if (key.startsWith('p:')) { const p = S.prace.find(x => x.id === key.slice(2)); return p ? p.from.slice(0, 7) : null; } if (/^y:\d{4}-\d\d-\d\d$/.test(key)) return syMon(key.slice(2)); return key.slice(2, 9); }
function curMonth() { const ms = months(); const m = monthOfKey(curTabKey()); return m && ms.includes(m) ? m : ms[ms.length - 1]; } // miesiąc = miesiąc otwartego arkusza
// dolne zakładki: tylko arkusze wybranego miesiąca
function sheetTabs() { const m = curMonth(); const all = sheetTabsAll(); const t = all.filter(x => monthOfKey(x.key) === m); return t.length ? t : all; }
function renderMonthSel() {
  const el = $('#monSel'); if (!el) return; const cur = curMonth(); const now = todayIso().slice(0, 7);
  el.innerHTML = '';
  for (const m of months()) el.append(h('button', { class: 'mbtn' + (m === cur ? ' on' : '') + (m === now ? ' now' : ''), title: `${monName(m)} ${m.slice(0, 4)} – Praca (D), (C), PALIWO, PK+PH${m === now ? ' · bieżący miesiąc' : ''}`, onclick: () => selectMonth(m) }, `${monName(m)} ${m.slice(0, 4)}`));
  if (el._m !== cur) { el._m = cur; requestAnimationFrame(() => { const on = el.querySelector('.mbtn.on'); if (!on) return; const l = on.offsetLeft, r = l + on.offsetWidth; if (l < el.scrollLeft) el.scrollLeft = l - 8; else if (r > el.scrollLeft + el.clientWidth) el.scrollLeft = r - el.clientWidth + 8; }); }
  const pi = $('#pracaInfo'); if (pi) pi.style.visibility = curTabKey().startsWith('p:') ? '' : 'hidden';
}
function selectMonth(m) {
  try { if (!S.prace.some(p => p.from.slice(0, 7) <= m && p.to.slice(0, 7) >= m) && typeof monthWatch === 'function') monthWatch(); } catch (e) { }
  if (m === curMonth() && S.view === 'grid') return; try { sytuAutoMonth(m); } catch (e) { }
  const k = curTabKey(); const cp = k.startsWith('p:') ? S.prace.find(x => x.id === k.slice(2)) : null;
  const tabs = sheetTabsAll().filter(x => monthOfKey(x.key) === m);
  // ten sam rodzaj arkusza w nowym miesiącu: (D)→(D), (C)→(C), PALIWO→PALIWO, PK+PH→PK+PH
  let t = cp ? tabs.find(x => x.key.startsWith('p:') && (S.prace.find(p => p.id === x.key.slice(2)) || {}).cal === cp.cal) : tabs.find(x => x.key[0] === k[0]);
  t = t || tabs[0];
  // Wykres dnia, Dyspozycja, Tabor – na dzień wybranego miesiąca (dziś, jeśli to ten miesiąc)
  const ds = S.prace.flatMap(pracaDates).filter(d => d.startsWith(m)).sort(); const t0 = todayIso();
  const dd = t0.startsWith(m) ? t0 : (ds[0] || m + '-01');
  for (const v of [typeof GV !== 'undefined' ? GV : null, typeof DV !== 'undefined' ? DV : null, typeof DRV !== 'undefined' ? DRV : null]) if (v && !(v.date || '').startsWith(m)) v.date = dd;
  if (S.view !== 'grid') { if (t) { S.tab = t.key; if (t.key.startsWith('p:')) S.cur = t.key.slice(2); save(); } renderMonthSel(); if (VR[S.view]) VR[S.view](); toast(`${monName(m)} ${m.slice(0, 4)}`); return; }
  if (t) openTab(t.key); else renderMonthSel();
}
function renderSheetTabs() {
  renderMonthSel();
  const bar = $('#sheettabs'); bar.innerHTML = '';
  const cur = curTabKey();
  const ic = { praca: 'grid', paliwo: 'fuel', pkph: 'wrench', kmpk: 'route', sytu: 'calendar', lk: 'clock' };
  // SYTUACJA TABOROWA: jedna zakładka na miesiąc, dni (1, 2, 3…) na osobnym pasku po wejściu w nią
  const m = curMonth(), syT = sheetTabs().filter(t => t.kind === 'sytu'), lkT = sheetTabs().filter(t => t.kind === 'lk'), onSy = cur.startsWith('y:') || cur.startsWith('l:');
  if (onSy) SY_LAST[monthOfKey(cur)] = cur;
  const syBtn = () => h('button', { class: `stab sytu${onSy ? ' on' : ''}`, title: `Sytuacja taborowa – ${monName(m).toLowerCase()} ${m.slice(0, 4)}: ${syT.length ? plN(syT.length, 'dzień', 'dni', 'dni') + ' – po wejściu wybierz dzień na pasku nad zakładkami' : 'brak – kliknij, aby utworzyć pierwszy dzień'}`, onclick: () => sytuOpenMonth(m), ondblclick: e => { e.preventDefault(); tabRename('Y:' + m); }, oncontextmenu: e => { e.preventDefault(); e.stopPropagation(); showContext(e.clientX, e.clientY, [{ hd: (S.settings.tabNm || {})['Y:' + m] || 'SYTUACJA TABOROWA ' + monName(m) }, { t: 'Otwórz', f: () => sytuOpenMonth(m) }, { t: 'Zmień nazwę', f: () => tabRename('Y:' + m) }, { sep: 1 }, { t: '＋ Nowy dzień sytuacji', f: () => sytuNew() }, { t: '＋ Nowe liczniki', f: () => lkNew() }, { sep: 1 }, { t: '💾 Zapisz cały miesiąc do Excela', f: () => sytuExport(m) }, { t: '＋ Utwórz Pracę (D/C) na następny miesiąc', f: () => monthNow() }]); } /* 10.31: pełniejsze menu grupy */, html: `<span class="stab-ic">${icon(ic.sytu, 13)}</span>${esc((S.settings.tabNm || {})['Y:' + m] || 'SYTUACJA TABOROWA ' + monName(m))}${syT.length && !onSy ? ` <small class="sycnt2">${syT.length}</small>` : ''}` });
  let syDone = false;
  for (const t of sheetTabs()) { if (t.kind === 'sytu' || t.kind === 'lk') { if (!syDone) { syDone = true; bar.append(syBtn()); } continue; }
    bar.append(h('button', { class: `stab ${t.kind}${t.key === cur ? ' on' : ''}`, title: t.title + '  (Alt+PgUp / Alt+PgDn)', onclick: () => { if (t.key !== cur) openTab(t.key); }, ondblclick: e => { e.preventDefault(); tabRename(t.key); }, oncontextmenu: e => tabMenu(e, t.key), html: `<span class="stab-ic">${icon(ic[t.kind], 13)}</span>${esc(t.t)}` })); }
  if (!syDone) bar.append(syBtn());
  sytuDayStrip(onSy, syT, cur, lkT);
  bar.append(h('button', { class: 'stab stdel', title: 'Usuń otwartą zakładkę (Ctrl+Z przywraca). Każdą zakładkę usuniesz też prawym przyciskiem myszy na jej nazwie.', onclick: () => tabDelete(curTabKey()) }, '🗑 Usuń zakładkę'),
    h('span', { class: 'muted adv', style: 'padding:0 10px;font-size:11px' }, 'Alt+PgUp / Alt+PgDn – poprzednia / następna zakładka'));
}
const SY_LAST = {};
function sytuOpenMonth(m) {
  const ds = sytuDays().filter(d => syMon(d) === m); if (!ds.length) { const lk = lkDays().filter(d => d.slice(0, 7) === m); if (lk.length) { openTab('l:' + lk[lk.length - 1]); return; } sytuNew(m === todayIso().slice(0, 7) ? todayIso() : m + '-01'); return; }
  /* MECHANIZM 10.85 „PODGLĄD = NAJNOWSZA SYTUACJA” (dyspozytor 31.12.2026: w podglądzie na telefonie Sytuacja była stara): w PODGLĄDZIE zakładka Sytuacji
     otwiera zawsze najnowszy dzień (dzisiejszy albo ostatni), nie ostatnio oglądany. Edycja bez zmian. Nie usuwać. */
  const vw = typeof LIVE !== 'undefined' && LIVE && LIVE.mode === 'view';
  const L = SY_LAST[m]; if (!vw && L && (L[0] === 'y' ? S.sytu : S.lk)[L.slice(2)]) { openTab(L); return; }
  const t = todayIso(); const d = ds.includes(t) ? t : ds[ds.length - 1]; openTab('y:' + d);
}
/* pasek dni sytuacji taborowej (1, 2, 3… = dzień miesiąca) – widoczny tylko w zakładce SYTUACJA TABOROWA */
function sytuDayStrip(show, syT, cur, lkT) {
  let st = $('#sytabs'); const bar = $('#sheettabs');
  if (!st) { if (!show || !bar) return; st = h('div', { id: 'sytabs', class: 'sytabs' }); bar.parentNode.insertBefore(st, bar); }
  st.style.display = show ? '' : 'none'; if (!show) return;
  st.innerHTML = ''; const m = monthOfKey(cur) || cur.slice(2, 9); /* 10.44: 31/01 → styczeń */
  st.append(h('span', { class: 'sylbl' }, `SYTUACJA TABOROWA – ${monName(m).toLowerCase()} ${m.slice(0, 4)}:`));
  const items = [...(lkT || []).map(t => ({ t, d: t.key.slice(2), o: 0 })), ...syT.map(t => ({ t, d: t.key.slice(2), o: 1 }))].sort((a, b) => a.d.localeCompare(b.d) || a.o - b.o);
  for (const { t, d, o } of items) st.append(o
    ? h('button', { class: 'syd' + (t.key === cur ? ' on' : '') + (isHol(d) ? ' syhol' : dow(d) === 0 ? ' synd' : dow(d) === 6 ? ' sysb' : ''), title: `Sytuacja taborowa ${sytuLabel(d)}.${addDays(d, 1).slice(0, 4)} (noc ${DOW[dow(d)].toLowerCase()} ${plDate(d)}${holName(d) ? ' – ' + holName(d) : ''} → ${DOW[dow(addDays(d, 1))].toLowerCase()} ${plDate(addDays(d, 1))}${holName(addDays(d, 1)) ? ' – ' + holName(addDays(d, 1)) : ''})`, onclick: () => openTab(t.key), oncontextmenu: e => tabMenu(e, t.key) }, d.slice(8) + '/' + addDays(d, 1).slice(8))
    : h('button', { class: 'syd sylk' + (t.key === cur ? ' on' : ''), title: 'LICZNIKI – ' + t.title, onclick: () => openTab(t.key), oncontextmenu: e => tabMenu(e, t.key) }, lkLabel(d)));
  st.append(h('button', { class: 'syd syadd', title: 'Nowy dzień sytuacji – kopia dnia, który jest otwarty, na dzień następny (Ctrl+Z cofa)', onclick: () => sytuNew() }, '＋ Nowy dzień'),
    h('button', { class: 'syd syadd', title: 'Nowa zakładka LICZNIKI (km, motogodziny na 6:00 – raz w miesiącu)', onclick: () => lkNew() }, '＋ Nowe liczniki'));
  requestAnimationFrame(() => { const on = st.querySelector('.syd.on'); if (on) { const l = on.offsetLeft, r = l + on.offsetWidth; if (l < st.scrollLeft) st.scrollLeft = l - 8; else if (r > st.scrollLeft + st.clientWidth) st.scrollLeft = r - st.clientWidth + 8; } });
}
function openTab(key) {
  try { const m1 = monthOfKey(key); if (m1 && !key.startsWith('p:') && !S.prace.some(p => p.from.slice(0, 7) <= m1 && p.to.slice(0, 7) >= m1) && typeof monthWatch === 'function') setTimeout(() => { try { monthWatch(); } catch (e) { } }, 0); } catch (e) { }
  try { const m0 = monthOfKey(key); if (m0 && m0 !== monthOfKey(curTabKey())) sytuAutoMonth(m0); } catch (e) { }
  const tabs = sheetTabs(); const dir = tabs.findIndex(t => t.key === key) >= tabs.findIndex(t => t.key === curTabKey()) ? 1 : -1;
  S.tab = key; _viewSave = true; try { save(); } finally { _viewSave = false; } /* 10.60: samo przejście na zakładkę to nie zmiana danych (jak showView) – zapamiętane wyliczenia zostają */
  const was = S.view === 'grid';
  if (key.startsWith('p:')) { S.cur = key.slice(2); $('#pracaSel').value = S.cur; }
  if (S.view !== 'grid') showView('grid'); else renderSheet();
  // ten sam „wjazd” 3D przy każdej zakładce (Praca D/C, PALIWO, PK+PH) – animacja po wyrenderowaniu, tylko na warstwie GPU
  if (was) { const el = key.startsWith('p:') ? $('#gridwrap') : $('#sheethost'); el.style.willChange = 'transform,opacity'; FX.enter(el, 'slide', dir); setTimeout(() => { el.style.willChange = ''; }, 520); }
}
function cycleTab(dir) { const t = sheetTabs(); const i = t.findIndex(x => x.key === curTabKey()); openTab(t[(i + dir + t.length) % t.length].key); toast(t[(i + dir + t.length) % t.length].title); }
function gridKeepKey() { let st = ''; try { st = JSON.stringify(S.settings || {}); } catch (e) { } const sq = document.getElementById('searchInp');
  return [typeof DATA_REV !== 'undefined' ? DATA_REV : 0, (typeof MECH !== 'undefined' && MECH._rev) || 0, S.cur, (S.prace || []).length, innerWidth, innerHeight, devicePixelRatio, todayIso(), st, sq ? sq.value : '', (typeof XF !== 'undefined' ? (XF.on ? 1 : 0) + JSON.stringify(XF.f || {}) : ''), (typeof LIVE !== 'undefined' ? LIVE.mode : '')].join('\u0001'); }
function renderSheet() {
  // zakładka dnia, który zniknął (np. Ctrl+Z po „następny dzień”) → najbliższy istniejący dzień tego miesiąca
  { const k0 = curTabKey(); if (/^[yl]:\d{4}-\d\d-\d\d$/.test(k0) && !(k0[0] === 'y' ? S.sytu : S.lk)[k0.slice(2)]) { const all = k0[0] === 'y' ? sytuDays() : lkDays(); const same = all.filter(d => (k0[0] === 'y' ? syMon(d) : d.slice(0, 7)) === monthOfKey(k0)); const d = same.filter(x => x < k0.slice(2)).pop() || same[0] || all[all.length - 1]; S.tab = d ? k0[0] + ':' + d : 'p:' + S.cur; } }
  const key = curTabKey(); renderSheetTabs();
  const isP = key.startsWith('p:');
  $('#gridwrap').style.display = isP ? '' : 'none'; $('#gridTools').style.display = isP ? '' : 'none';
  if (!isP) { const si = $('#stInfo'); if (si) si.innerHTML = ''; }
  $('#sheethost').style.display = isP ? 'none' : 'flex';
  if (typeof XL !== 'undefined' && XL.fill && !isP) XL.fill.style.display = 'none';
  /* 10.60 MECHANIZM (22.12.2026, dyspozytor: „szybciej przechodzenie zakładek, czasem się przycina”): powrót do tej samej Pracy, gdy od ostatniego
     rysunku NIC się nie zmieniło (DATA_REV, ustawienia, okno, dzień, filtr, szukanie) – tabela zostaje ta sama (była tylko ukryta), bez rysowania od nowa.
     Każda zmiana danych (wpis, Ctrl+Z, praca na żywo, import) zmienia DATA_REV → zwykły pełny rysunek. Wynik na ekranie 1:1. Nie usuwać. */
  if (isP) { const wrap = $('#gridwrap'); const rk = gridKeepKey();
    if (G._rsk === rk && G._hs && G._hs.pid === S.cur && G._pid === S.cur && wrap.firstElementChild === G._hs.node && Date.now() - (G._rst || 0) < 900000 && !wrap.querySelector('input,textarea,.editor,[contenteditable]')) { try { clampSel(); paintSel(); updateStatus(); } catch (e) { } wrap.focus({ preventScroll: true }); return; }
    renderGrid(); G._rsk = gridKeepKey(); G._rst = Date.now(); wrap.focus({ preventScroll: true }); return; }
  const m = key.slice(2); $('#sheethost').style.flexDirection = '';
  $('#sheethost').classList.toggle('pkhost', key.startsWith('k:')); $('#sheethost').classList.toggle('syhost', key.startsWith('y:')); $('#sheethost').classList.toggle('lkhost', key.startsWith('l:')); for (const [hc, pf] of [['fuhost', 'f:'], ['ozhost', 'o:'], ['pqhost', 'q:'], ['tshost', 't:']]) $('#sheethost').classList.toggle(hc, key.startsWith(pf)); /* 10.44: kolory nagłówków jak w Pracy */ if (key.startsWith('q:')) renderParSheet(m); else if (key.startsWith('o:')) renderOznSheet(m); else if (key.startsWith('f:')) renderFuelSheet(m); else if (key.startsWith('y:')) renderSytuSheet(key.slice(2)); else if (key.startsWith('l:')) renderLkSheet(key.slice(2)); else renderPkphSheet(m);
}

/* ---------- PALIWO ---------- */
function crewAt(vid, date, time) {
  // pojazd -> kurs (w danym dniu) najbliższy godzinie -> służba + maszyniści
  { const t0 = tmin(time); if (t0 != null && t0 < 120) date = addDays(date, -1); }
  const U = fleetUsage().get(vid); if (!U || !U[date]) return null;
  const t = tmin(time); let best = null, bd = 1e9;
  for (const x of U[date].rows) { const sp = rowSpan(x.r, date); if (!sp) continue; const tt = t == null ? sp[0] : (t < 120 ? t + 1440 : t); const dd = tt >= sp[0] && tt <= sp[1] + 30 ? 0 : Math.min(Math.abs(tt - sp[0]), Math.abs(tt - sp[1])); if (dd < bd) { bd = dd; best = x; } }
  return best ? { sl: best.r.sl, m1: best.r.m1, m2: best.r.m2, ob: best.ob.id, nr: best.r.nr } : null;
}
/* służba do tankowania: z bieżącej Pracy wg pojazdu (komórki dni) i/lub maszynisty, w dniu i najbliżej godziny */
/* tankowanie: tylko pojazdy spalinowe (szynobusy SA) i hybrydy 36WEhb – EZT nie tankują */
const isFuelVeh = id => /^(SA\d|36WEhb)/i.test(String(id || '')) || (typeof vehTypX === 'function' && /^(SZT|HYB)$/.test(vehTypX(id))); /* + nowe serie spalinowe / hybrydowe dodane z typem */
const isElecVeh = x => /(EN\d{2}|ED\d{2}|\d{2}WE(?!HB))/i.test(String(x || '').toUpperCase()) || (typeof vehTypX === 'function' && vehTypX(x) === 'EZT'); /* + nowe serie EZT dodane z typem */
function fuelVehIds(v) {
  const U = fleetUsage(); const out = [];
  for (const t of vehTokens(v)) {
    const id = resolveVeh2(t) || t; if (U.has(id)) { out.push(id); continue; }
    const dg = String(t).replace(/\D/g, ''); if (dg.length < 3) continue; // „07” nie pasuje do każdego pojazdu
    for (const k of U.keys()) { const kd = String(k).replace(/\D/g, ''); if (kd === dg || kd.endsWith(dg) && /\d{3}$/.test(kd) && kd.slice(-3) === dg.slice(-3)) out.push(k); }
  }
  return [...new Set(out)].filter(isFuelVeh);
}
function fuelNameMatch(rowNames, who) {
  const n = s => String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/ł/g, 'l').replace(/[^a-z ]+/g, ' ').trim();
  const w = n(who); if (!w) return false; const wt = w.split(/\s+/);
  return rowNames.some(x => { const a = n(x); if (!a) return false; const at = a.split(/\s+/); return a === w || wt.every(t => at.some(q => q.startsWith(t))) || at.every(t => wt.some(q => q.startsWith(t))); });
}
/* Łatka 10.13: służba TEGO maszynisty w wierszu Pracy – „52 / 53” + „A / B” → A=52, B=53; „53-NAZWISKO” → 53 */
function fuelDrvSl(r, who) {
  for (const k of ['m1', 'm2']) { const parts = String(r[k] || '').split('/'); const sp = slParts(r.sl);
    for (let i = 0; i < parts.length; i++) { const t = parts[i].trim(); if (!t || t === 'X') continue; const x = typeof mxSplit === 'function' ? mxSplit(t) : null; const nm = x ? x.name : t;
      if (fuelNameMatch([nm], who)) return x ? x.sl : (sp.length ? sp[Math.min(i, sp.length - 1)] : (r.sl || '')); } }
  return null;
}
const _fcrewC = new WeakMap();
function fuelCrew(f) {
  if (!f || !f.date) return null;
  const U0 = fleetUsage(), sig = [f.date, f.time, f.veh, f.masz, S.cur, f.a82 ? 1 : 0].join('|'); const c0 = _fcrewC.get(f); if (c0 && c0.U === U0 && c0.sig === sig) return c0.v;
  let v = fuelCrew0(f); try { const tr = fuelTrainAfter(f); if (tr) v = { ...(v || { sl: '', m1: '', m2: '' }), ob: tr.ob, nr: tr.nr }; } catch (e) { } _fcrewC.set(f, { U: U0, sig, v }); return v;
}
/* MECHANIZM 10.82 (dyspozytor 29.12): kolumna „Obieg / pociąg” = obieg pojazdu i OSTATNI pociąg HANDLOWY (RO…), po którym pojazd zjechał tankować – wg godziny tankowania (np. 23:20 po 9422, nie pierwszy pociąg obiegu). Przed pierwszym kursem – najbliższy handlowy po godzinie. Niezależny mechanizm: liczy tylko z Pracy (pojazd + dzień + godzina), nie zmienia żadnych danych. Nie usuwać. */
function fuelTrainAfter(f) { if (!f || !f.veh || !f.date) return null; const x = String(f.time || '').match(/^(\d{1,2})[:.]?(\d{2})$/); if (!x) return null; let t = (+x[1]) * 60 + (+x[2]), d = f.date; if (t < 120) { d = addDays(d, -1); t += 1440; }
  const U = fleetUsage(); const L = []; for (const vid of fuelVehIds(f.veh)) { const D = U.get(vid) && U.get(vid)[d]; if (D) for (const y of D.rows) { if (!/^RO/i.test(String(y.r.rodz || ''))) continue; const sp = rowSpan(y.r, d); if (sp) L.push({ y, sp }); } }
  if (!L.length) return null; const done = L.filter(z => z.sp[1] <= t + 10).sort((a, b) => b.sp[1] - a.sp[1]); const z = done[0] || L.filter(z => z.sp[0] >= t).sort((a, b) => a.sp[0] - b.sp[0])[0] || L.sort((a, b) => a.sp[0] - b.sp[0])[0]; return { ob: z.y.ob.id, nr: z.y.r.nr }; }
function fuelCrew0(f) {
  const t0 = tmin(f.time);
  // po północy (00:00–01:59) tankowanie należy do doby obiegowej poprzedniego dnia
  if (t0 != null && t0 < 120) f = { ...f, date: addDays(f.date, -1) }; const near = (r, d) => { const sp = rowSpan(r, d); if (!sp) return 1e9; const tt = t0 == null ? sp[0] : (t0 < 120 ? t0 + 1440 : t0); return tt >= sp[0] - 15 && tt <= sp[1] + 30 ? 0 : Math.min(Math.abs(tt - sp[0]), Math.abs(tt - sp[1])); };
  const cand = [];
  // 1) pojazd – komórki dni w Pracy
  for (const vid of f.veh ? fuelVehIds(f.veh) : []) { const U = fleetUsage().get(vid); const D = U && U[f.date]; if (D) for (const x of D.rows) cand.push({ x, d: near(x.r, f.date), veh: 1 }); }
  // 2) maszynista – kursy tej osoby w danym dniu (najpierw bieżąca Praca)
  if (f.masz) { const ps = [curPraca(), ...S.prace.filter(p => p !== curPraca())]; for (const p of ps) { if (!pracaDates(p).includes(f.date)) continue; for (const ob of p.obiegi) for (const r of ob.rows) { if (!runsOn(r, f.date)) continue; { const ds = fuelDrvSl(r, f.masz); if (ds != null) cand.push({ x: { p, ob, r }, d: near(r, f.date) + (p === curPraca() ? 0 : 5) - 500, drv: 1, dsl: ds }); } } if (cand.some(c => c.drv)) break; }
    /* 10.38: brak nazwiska w Pracy na ten dzień – nocka: maszynista wpisany tylko w górę tej służby nazajutrz (koniec nocki) albo w dół dzień wcześniej */
    if (!cand.some(c => c.drv)) for (const [dd, side] of [[addDays(f.date, 1), 'top'], [addDays(f.date, -1), 'bot']]) { for (const p of S.prace) { if (!pracaDates(p).includes(dd)) continue; for (const ob of p.obiegi) for (const r of ob.rows) { if (!runsOn(r, dd)) continue; const ds = fuelDrvSl(r, f.masz); if (ds == null) continue; let sp = null; try { sp = typeof agsSplit === 'function' ? agsSplit(p, String(ds)) : null; } catch (e) { } if (sp && sp[side].has(r.uid)) cand.push({ x: { p, ob, r }, d: -400, drv: 1, dsl: ds }); } } if (cand.some(c => c.drv)) break; }
    for (const c of cand) if (c.drv) c.d -= 100000; /* wpisane nazwisko zawsze wygrywa z planem pojazdu */ }
  if (!cand.length) return null;
  /* MECHANIZM 10.82 (PALIWO, kopia 29.12): nowe tankowanie (a82) – służba z POJAZDU, który o tej godzinie jedzie kurs (ręczne wpisy dyspozytora zgadzały się z pojazdem 23/40, z nazwiskiem 5/40). Nocka „A / B” – część tego maszynisty, gdy jest wpisany. Bez kursu o tej godzinie – jak dotąd (nazwisko). Stare wpisy bez a82 liczą się po staremu – nic wstecz się nie zmienia. Nie usuwać. */
  if (f.a82 && f.veh && t0 != null) { const vw = cand.filter(c => c.veh && c.x.r.sl).map(c => ({ c, n: near(c.x.r, f.date) })).filter(z => z.n <= (window._fuelWin ?? 240)).sort((p, q) => p.n - q.n).map(z => z.c); if (vw.length) { const b = vw[0].x; const ds = f.masz && /\//.test(b.r.sl) ? fuelDrvSl(b.r, f.masz) : null; return { sl: ds || b.r.sl, m1: b.r.m1, m2: b.r.m2, ob: b.ob.id, nr: b.r.nr }; } }
  // obie zgodne (pojazd + maszynista) mają pierwszeństwo
  /* wpisany maszynista ma pierwszeństwo przed planem pojazdu (tankuje ten, kogo wpisano) */ for (const c of cand) if (c.veh && f.masz) { const ds = fuelDrvSl(c.x.r, f.masz); if (ds != null) { c.d -= 1000; c.dsl = ds; } }
  cand.sort((a, b) => a.d - b.d); if (cand[0].dsl) { const b = cand[0].x; return { sl: cand[0].dsl, m1: b.r.m1, m2: b.r.m2, ob: b.ob.id, nr: b.r.nr }; } const b = cand[0].x; if (!b.r.sl) { const w = cand.find(c => c.x.r.sl); if (!w) return null; return { sl: w.x.r.sl, m1: w.x.r.m1, m2: w.x.r.m2, ob: w.x.ob.id, nr: w.x.r.nr }; }
  return { sl: b.r.sl, m1: b.r.m1, m2: b.r.m2, ob: b.ob.id, nr: b.r.nr };
}
const FUEL_D0 = new WeakMap();
function fuelStruct(label, fn) {
  if (typeof LIVE !== 'undefined' && LIVE.mode === 'view') { liveRoWarn(); return 0; } 
  const before = JSON.stringify(S.fuel); fn(); const after = JSON.stringify(S.fuel); if (before === after) return;
  const put = js => { S.fuel = JSON.parse(js); MECH.invalidate(); save(); renderSheet(); };
  undoStack.push({ label, custom: true, snap: true, undo: () => put(before), redo: () => put(after) }); redoStack.length = 0; MECH.invalidate(); save(); renderSheet(); toast(label + ' (Ctrl+Z cofa)', 'ok');
}
// kolejność wierszy PALIWA: wg dnia, a w dniu – kolejność wpisywania (wiersz nie skacze przy wpisie godziny/dyspozytora); stare wpisy bez numeru – wg godziny
function fuelCmp(a, b) { const d = String(a.date || '').localeCompare(String(b.date || '')); if (d) return d; const ao = a.o != null, bo = b.o != null; if (ao && bo) return a.o - b.o; if (ao !== bo) return ao ? 1 : -1; return String(a.time || '').localeCompare(String(b.time || '')); }
// w obrębie doby: wiersze z godziną ułożone wg godziny (00:00→23:59), wiersze bez godziny stoją na swoim miejscu (kolejność wpisywania)
// Paliwo: dni po kolei; w dniu kolejność wpisywania, ale wiersze z godziną ustawiają się wg godziny (wcześniejsza wyżej) – wiersze bez godziny stoją na swoim miejscu
/* MECHANIZM 10.82 (film IMG_8298): puste wiersze dodane za tankowaniami (ostatni tydzień, także wyczyszczone Delete – ile by ich nie było) stoją na końcu po kolei – wpisanie dnia 30 w pierwszy pusty wiersz NIE przenosi go na sam dół za puste wiersze z 29. Dane bez zmian – tylko kolejność na ekranie. Nie usuwać. */
function fuelTailBlank(L) { const blank = f => !f.time && !f.veh && !f.masz && !(+f.l > 0) && !f.uw; let mx = ''; for (const f of L) if (!blank(f) && String(f.date) > mx) mx = String(f.date); const lo = mx ? addDays(mx, -7) : ''; const lastO = new Map(); for (const f of L) if (!blank(f)) lastO.set(f.date, Math.max(lastO.get(f.date) || 0, f.o || 0)); const tail = L.filter(f => blank(f) && String(f.date) >= lo && (f.o || 0) > (lastO.get(f.date) || 0) && !(typeof FUEL_DMAN !== 'undefined' && FUEL_DMAN.has(f) && String(f.date) < mx)); /* dzień z przeszłości wpisany ręcznie (np. 28) – wiersz idzie do swojego dnia, jak dotąd */ /* pusty wiersz dodany PO tankowaniach swojego dnia (z ostatniego tygodnia) = ogon; puste wstawione w środek dnia i stare puste (np. 01, 02) stoją jak stały */ if (!tail.length) return L; const T = new Set(tail); return [...L.filter(f => !T.has(f)), ...tail.sort((a, b) => (a.o || 0) - (b.o || 0))]; }
function fuelDayOrder(L) { const tm = f => { const x = String(f.time || '').match(/^(\d{1,2})[:.]?(\d{2})$/); return x ? (+x[1]) * 60 + (+x[2]) : null; }; const out = []; let i = 0; while (i < L.length) { let j = i; while (j < L.length && L[j].date === L[i].date) j++; const day = L.slice(i, j); const timed = day.filter(f => tm(f) != null).sort((a, b) => tm(a) - tm(b) || (a.o || 0) - (b.o || 0)); let k = 0; for (const f of day) out.push(tm(f) != null ? timed[k++] : f); i = j; } return out; }
/* PALIWO: zmiana dyspozytora → gruba kreska nad pierwszym tankowaniem nowej osoby.
   Porównuje z OSTATNIM wpisanym dyspozytorem powyżej (puste pola pomija) – 24 h tej samej osoby = jeden ciąg bez kreski. */
function fuelDyspChg(L, i) {
  const n = x => String(x && x.dysp || '').trim().toUpperCase().replace(/Ł/g, 'L').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/\s+/g, ' '); /* „Górski” = „GORSKI ” */
  const cur = n(L[i]); if (!cur) return false;
  for (let j = i - 1; j >= 0; j--) { const p = n(L[j]); if (p) return p !== cur; }
  return false;
}
/* PALIWO – jedno liczenie na całe rysowanie tabeli (szybko także przy setkach tankowań):
   kreska zmiany dyspozytora, kreska nowego dnia i Σ DZIEŃ liczone w kolejności, którą WIDAĆ na ekranie (także po filtrze).
   Gdy włączone sortowanie po innej kolumnie (kolejność nie wg czasu) – kresek i Σ DZIEŃ nie ma, żeby nie myliły. */
let FUEL_C = null;
const fuelDn = x => String(x && x.dysp || '').trim().toUpperCase().replace(/Ł/g, 'L').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/\s+/g, ' ');
function fuelView(L, m) {
  if (FUEL_C && FUEL_C.L === L) return FUEL_C;
  let V = L; try { V = ssVis(L); } catch (e) { }
  const pos = new Map(L.map((x, i) => [x, i])); let last = -1, chrono = true;
  for (const x of V) { const k = pos.get(x); if (k == null) continue; if (k < last) { chrono = false; break; } last = k; }
  const chg = new Set(), first = new Set(), dsum = new Map(), dayIx = new Map();
  const days = [...new Set(L.map(x => x.date))]; days.forEach((d, i) => dayIx.set(d, i));
  const tot = {}; for (const x of L) tot[x.date] = (tot[x.date] || 0) + (+x.l || 0);
  if (chrono) {
    // poprzedni dyspozytor: ostatni wpisany w poprzednim miesiącu (1. rano po nocce innej osoby też dostaje kreskę)
    let prev = '';
    if (m && V.length && V[0] === L[0]) { const pm = S.fuel.filter(f => f && String(f.date || '') < m + '-01' && fuelDn(f)).sort((a, b) => (a.date + (a.time || '')).localeCompare(b.date + (b.time || ''))); if (pm.length && pm[pm.length - 1].date >= addDays(m + '-01', -2)) prev = fuelDn(pm[pm.length - 1]); }
    V.forEach((x, i) => { const p = V[i - 1]; if (!p || p.date !== x.date) first.add(x); const n = fuelDn(x); if (n) { if (prev && prev !== n) chg.add(x); prev = n; } });
    /* 10.38: Σ SŁUŻBA – litry zatankowane na jednej służbie dyspozytora (od kreski do kreski, wszystkie pojazdy), wpisane przy ostatnim tankowaniu tej służby */
    let blk = [], bn = ''; const close = () => { let s = 0, lastL = null; for (const x of blk) { const v = +String(x.l ?? '').replace(',', '.') || 0; if (v) { s += v; lastL = x; } } if (lastL && s) dsum.set(lastL, s); blk = []; };
    const ts = x => { const t = Date.parse(String(x.date || '') + 'T' + (/^\d\d:\d\d$/.test(x.time || '') ? x.time : '00:00') + ':00'); return isNaN(t) ? null : t; }; let pt = null; /* ta sama osoba na kolejnej służbie (np. dzień przerwy bez tankowań) – przerwa > 12 h = nowa służba */
    for (const x of V) { const n = fuelDn(x), t = ts(x); if (chg.has(x) || (n && bn && n !== bn) || (t != null && pt != null && t - pt > 12 * 3600e3)) close(); if (n) bn = n; if (t != null) pt = t; blk.push(x); } close();
  }
  FUEL_C = { L, chg, first, dsum, dayIx, chrono }; queueMicrotask(() => { FUEL_C = null; });
  return FUEL_C;
}
function fuelDyspChgV(L, r) { return fuelView(L).chg.has(r); }
function fuelTime(v) { // „630”, „6.30”, „6”, „7:5” → „06:30”, „06:00”, „07:05”; zła godzina → null
  let t = String(v).trim().replace(/[.,;\s]/, ':'); if (!t) return '';
  if (/^\d{3,4}$/.test(t)) t = t.slice(0, -2) + ':' + t.slice(-2);
  if (/^\d{1,2}$/.test(t)) t += ':00';
  const x = t.match(/^(\d{1,2}):(\d{1,2})$/); if (!x) return null;
  const hh = +x[1], mm = +x[2]; if (hh > 23 || mm > 59) return null;
  return pad(hh) + ':' + pad(mm);
}
const FUEL_DMAN = new WeakSet(); // dzień wpisany ręcznie w tym wierszu → zasada 24 h go nie zmienia
function fuelNextO() { let mx = 0; for (const f of S.fuel) if (f.o > mx) mx = f.o; return Math.max(mx + 1, Date.now() % 1e12 / 1e3 | 0); }
function fuelOrdFix() { const L = S.fuel.filter(f => f && f.o == null); if (!L.length) return; L.sort((a, b) => (String(a.date) + String(a.time || '')).localeCompare(String(b.date) + String(b.time || ''))); L.forEach((f, i) => { f.o = i + 1; }); }
function renderFuelSheet(m) {
  fuelOrdFix();
  const host = $('#sheethost'); host.innerHTML = '';
  const left = h('div', { style: 'flex:1;display:flex;flex-direction:column;min-width:0' }); const side = h('div', { class: 'sumside' });
  host.append(left, side);
  let RC = null, RCk = null; const recs = () => { const k = S.fuel.length + '|' + (S._e || 0); if (RC && RCk === k && RC._src === S.fuel) return RC; RC = fuelTailBlank(fuelDayOrder(S.fuel.filter(f => String(f.date || '').startsWith(m)).sort(fuelCmp))); RC._src = S.fuel; RCk = k; queueMicrotask(() => { RC = null; }); return RC; }; const inv = () => { RC = null; FUEL_C = null; };
  const NEW = { _new: true };
  const [fy, fmo] = m.split('-').map(Number); const fnd = new Date(Date.UTC(fy, fmo, 0)).getUTCDate();
  const dayAc = () => Array.from({ length: fnd }, (_, i) => { const d = `${m}-${pad(i + 1)}`; return { v: pad(i + 1), n: `${DOW[dow(d)].toLowerCase()}${holName(d) ? ' · ' + holName(d) : ''}`, hl: d === todayIso() }; });
  const vehAc = r => { const d = r && r.date || todayIso(); const U = fleetUsage(); return S.fleet.filter(f => isFuelVeh(f.id)).map(f => { const a = MECH.avail(f.id, d); const u = U.get(f.id); const ob = u && u[d] ? [...u[d].obiegi].join(', ') : ''; return { v: f.id, n: [MECH.availLabel[a], ob].filter(Boolean).join(' · '), hl: !!ob, _o: a !== 'GD' ? 2 : ob ? 0 : 1 }; }).sort((a, b) => a._o - b._o || a.v.localeCompare(b.v)); };
  const drvAc = r => { const auto = r && r.veh ? crewAt(r.veh, r.date, r.time) : null; const sug = auto ? [auto.m1, auto.m2].filter(x => x && x !== 'X') : []; return [...sug.map(v => ({ v: v.charAt(0) + v.slice(1).toLowerCase(), n: 'wg Pracy EZT + SA · sł. ' + auto.sl, hl: true })), ...[...new Set(S.drivers)].sort((a, b) => a.localeCompare(b, 'pl')).map(v => ({ v: v.charAt(0) + v.slice(1).toLowerCase(), n: 'maszynista' }))]; };
  const dyspAc = () => { const cur = (S.settings.dyspozytor || '').toUpperCase(); return dyspList().map(v => ({ v, n: 'dyspozytor', col: dyspColor(v) })); };
  const placeAc = () => ['Gdynia', 'Chojnice'].map(v => ({ v })); // tankowanie tylko w Gdyni i w Chojnicach
  const COLS = [
    { k: 'day', t: 'DZIEŃ<br>MIESIĄCA', w: 84, cls: 'c fday', ac: dayAc, list: 1 }, { k: 'time', t: 'GODZ.<br>TANKOWANIA', w: 96, cls: 't ftime', htitle: 'Wpisz ręcznie, np. 6:30, 630 albo 6' }, { k: 'place', t: 'MIEJSCE', w: 150, ac: placeAc, list: 1 },
    { k: 'veh', t: 'NUMER POJAZDU', w: 150, cls: 'c fveh', ac: vehAc, list: 1 }, { k: 'sl', t: 'SŁUŻBA', w: 74, cls: 'c fsl', htitle: 'Służba – automatycznie z bieżącej Pracy wg daty, godziny, pojazdu i/lub maszynisty' }, { k: 'masz', t: 'MASZYNISTA', w: 180, cls: 'fname', ac: drvAc, list: 1 }, { k: 'dysp', t: 'DYSPOZYTOR', w: 160, cls: 'fname', ac: dyspAc, list: 1 },
    { k: 'l', t: 'ILOŚĆ ZATANKOWANYCH<br>LITRÓW', w: 130, cls: 'r fl', htitle: 'Wpisz ręcznie' }, { k: 'jm', t: '', w: 26, cls: 'c' }, { k: 'dsum', t: 'Σ SŁUŻBA', w: 90, cls: 'r fdsum', htitle: 'Suma litrów zatankowanych na służbie dyspozytora (auto) – przy ostatnim tankowaniu przed kreską' }, { k: 'uw', t: 'UWAGI', w: 220 }, { k: 'ob', t: 'Obieg / pociąg (auto)', w: 170, cls: 'muted' },
  ];
  const sheet = new SimpleSheet(left, {
    name: 'Paliwo ' + monName(m),
    title: () => `EWIDENCJA PALIWA ${monName(m)} ${m.slice(0, 4)}r. <button class="btn sm cykbtn" onmousedown="event.preventDefault()" onclick="fuelDelSel()" title="Usuń tankowanie z zaznaczonego wiersza (Ctrl+Del) – można cofnąć Ctrl+Z">🗑 Usuń tankowanie</button> <span class="fuhint" style="font:400 12px Segoe UI;color:#555">· ${esc(S.settings.jednostka)} · wpis w ostatnim wierszu dodaje tankowanie · Ctrl+Del usuwa wiersz</span><span class="fuhint2">👉 Nowe tankowanie: kliknij wiersz z <b>＋</b> i wpisz dzień, godzinę, miejsce, pojazd, litry</span> ${fmtBtnHtml()}`,
    rows: () => [...recs(), NEW], cols: () => COLS,
    rowCls: (r, ri) => { if (r._new) return 'newrow'; const FV = fuelView(recs(), m); const di = FV.dayIx.get(r.date) || 0; return (FV.first.has(r) ? 'first ' : '') + (FV.chg.has(r) ? 'dyspchg ' : '') + (di % 2 ? 'obB' : 'obA') + ` fd dw${dow(r.date)}${isHol(r.date) ? ' hd' : ''}`; },
    readonly: (r, c) => c.k === 'ob' || c.k === 'jm' || c.k === 'sl' || c.k === 'dsum',
    cell: (r, c) => {
      if (r._new) return { text: c.k === 'day' ? '+' : '', cls: 'muted' };
      const auto = fuelCrew(r);
      if (c.k === 'day' && r.dclr) return { text: '', raw: '', title: 'Wyczyszczone (Delete) – Ctrl+Z przywraca, możesz też wpisać dzień' };
      if (c.k === 'day') return { html: `<b>${esc(r.date.slice(8))}</b> <small>${DOW_S[dow(r.date)]}</small>`, raw: r.date.slice(8) };
      if (c.k === 'dsum') { const FV = fuelView(recs(), m); if (!FV.dsum.has(r)) return { text: '' }; const t = FV.dsum.get(r); return { text: t ? Math.round(t).toLocaleString('pl-PL') + ' L' : '', raw: t ? Math.round(t) : '' }; }
      if (c.k === 'masz' && r.masz) return { html: `<span class="nm fmasz">${esc(r.masz.toUpperCase())}</span>`, raw: r.masz };
      if (c.k === 'dysp' && r.dysp) return { html: dyspSpan(r.dysp), raw: r.dysp };
      if (c.k === 'jm') return { text: 'L' };
      if (c.k === 'l') { const tk = r.veh ? fuelCfg(r.veh).tank : 1500; if (r.l > tk) return { text: Number(r.l).toLocaleString('pl-PL'), raw: r.l, cls: 'warnc', title: `Więcej niż zbiornik ${r.veh || ''} (${tk} L) – sprawdź` }; }
      if (c.k === 'l') return { text: r.l ? Number(r.l).toLocaleString('pl-PL') : '', raw: r.l || '' };
      if (c.k === 'sl') return auto && auto.sl ? { html: slSpanAll(auto.sl), raw: auto.sl, title: 'Służba z Pracy (wg maszynisty / pojazdu i godziny)' } : { text: '' };
      if (c.k === 'ob') return { text: auto ? `${auto.ob} · ${auto.nr}` : '' };
      return { text: r[c.k] ?? '' };
    },
    setVal: (r, c, v) => { inv();
      if (c.k === 'day') { if (String(v).trim() === '') { r.dclr = 1; return; } delete r.dclr; const d = parseInt(v); FUEL_D0.delete(r); if (d >= 1 && d <= fnd) { r.date = `${m}-${pad(d)}`; FUEL_DMAN.add(r); } else toast(`${monName(m)} ma ${fnd} dni`, 'warn'); }
      else if (c.k === 'time') {
        const t = fuelTime(v); if (t === null) { toast(`Nieprawidłowa godzina „${String(v).trim()}” – wpisz np. 6:30, 630 albo 18 (godziny 0–23, minuty 0–59)`, 'warn'); return; }
        const wasEmpty = !r.time; r.time = t;
        if (!t && FUEL_D0.has(r)) { r.date = FUEL_D0.get(r); FUEL_D0.delete(r); }
        // zasada 24 godzin: nowy wpis po północy (np. 23:00 → 00:20) przechodzi na kolejny dzień
        if (wasEmpty && /^\d{2}:\d{2}$/.test(t) && !FUEL_DMAN.has(r)) {
          const L = S.fuel.filter(x => x !== r && x.date.startsWith(m) && x.time).sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time)); const last = L[L.length - 1];
          const mn = x => +x.slice(0, 2) * 60 + +x.slice(3, 5);
          if (last && last.date === r.date && mn(t) < 6 * 60 && mn(last.time) >= 18 * 60) { const nd = addDays(r.date, 1); if (nd.startsWith(m)) { FUEL_D0.set(r, r.date); r.date = nd; toast(`Zasada 24 h: tankowanie po północy → ${plDate(nd)}`); } else { FUEL_D0.set(r, r.date); r.date = nd; toast(`Zasada 24 h: tankowanie po północy należy do ${plDate(nd)} – przeniesione do PALIWA ${monName(nd.slice(0, 7))} (Ctrl+Z cofa)`, 'warn'); } }
        }
      }
      else if (c.k === 'l') { if (String(v).trim() === '') { r.l = 0; return; } const z = lkNum(v, true); if (z == null) { toast(`„${String(v).trim()}” to nie jest liczba litrów – wpisz np. 250 albo 250,5`, 'warn'); return; } r.l = +z.replace(',', '.'); }
      else if (c.k === 'veh') { let x = String(v).toUpperCase().replace(/\s+/g, ''); if (/^\d{3}-\d{3}$/.test(x)) x = 'SA' + x; if (isElecVeh(x)) { toast(`${x} to elektryczny zespół trakcyjny – nie tankuje. Paliwo tylko dla szynobusów SA i hybryd 36WEhb.`, 'warn'); return; } r.veh = x.replace('36WEHB', '36WEhb'); }
      else if (c.k === 'masz') r.masz = String(v).toUpperCase();
      if (c.k === 'veh' || c.k === 'masz' || c.k === 'time') { r.a82 = 1; try { const A = S.settings && S.settings.ssOv; if (A) for (const k in A) if (/^Paliwo /.test(k) && A[k][r.id] && (A[k][r.id].sl === '' || A[k][r.id].ob === '')) { for (const q of ['sl', 'ob']) if (A[k][r.id][q] === '') delete A[k][r.id][q]; if (!Object.keys(A[k][r.id]).length) delete A[k][r.id]; } } catch (e) { } } /* 10.82: nowy wpis pojazdu/nazwiska/godziny = służba znów z automatu (puste po Delete w Służbie i Obiegu znika; własny wpis zostaje) */
      else if (c.k === 'dysp') r.dysp = String(v).trim().toUpperCase();
      else r[c.k] = v;
    },
    newRow: () => { inv(); const L = recs(); const today = todayIso(); let d = today.startsWith(m) ? today : m + '-01'; if (L.length && L[L.length - 1].date > d) d = L[L.length - 1].date; const r = { id: uid(), o: fuelNextO(), a82: 1, date: d, time: '', place: 'Gdynia', veh: '', masz: '', dysp: String(S.settings.dyspozytor || '').trim().toUpperCase(), l: 0, uw: '' }; S.fuel.push(r); return r; },
    resolve: r => (r && r.id && S.fuel.find(x => x.id === r.id)) || r,
    dropRow: r => { inv(); S.fuel = S.fuel.filter(x => x !== r && x.id !== r.id); },
    reAddRow: r => { inv(); if (!S.fuel.some(x => x === r || x.id === r.id)) S.fuel.push(r); },
    delRow: async r => { const sh = SimpleSheet.active; const { r0, r1 } = sh && sh.rect ? sh.rect() : { r0: -1, r1: -1 }; let L = sh && r1 > r0 ? sh.rows.slice(r0, r1 + 1).filter(x => x && !x._new && !x._sum) : (r && !r._new ? [r] : []); if (!L.length) return;
      if (!(await uiConfirm(L.length > 1 ? `Usunąć ${L.length} zaznaczonych wierszy tankowania? Ctrl+Z cofa.` : `Usunąć tankowanie ${L[0].veh} ${plDate(L[0].date)} ${L[0].time}? Ctrl+Z cofa.`))) return;
      const ids = new Set(L.map(x => x.id).filter(Boolean)); fuelStruct(L.length > 1 ? `Paliwo: usunięcie ${L.length} wierszy` : 'Paliwo: usunięcie wiersza', () => { S.fuel = S.fuel.filter(x => !L.includes(x) && !ids.has(x.id)); }); },
    addRow: () => { const sh = SimpleSheet.active; const it = sh && sh.cfg.ctxExtra && sh.cfg.ctxExtra(sh).find(x => /^Wstaw/.test(x.t || '')); if (it) it.f(); },
    after: () => { inv(); MECH.invalidate(); sumUpd(); },
    ctxExtra: s => [
      { t: 'Wstaw wiersz (ten sam dzień)', k: 'Ctrl+Shift++', f: () => { const r = s.rows[s.sel.r]; const d = r && r.date ? r.date : (m + '-01'); fuelStruct('Paliwo: wstawienie wiersza', () => { S.fuel.push({ id: uid(), o: fuelNextO(), a82: 1, date: d, time: '', place: 'Gdynia', veh: '', masz: '', dysp: '', l: 0, uw: '' }); }); } },
      { t: 'Powiel wiersz', k: '', f: () => { const r = s.rows[s.sel.r]; if (!r || r._new) return; fuelStruct('Paliwo: powielenie wiersza', () => { S.fuel.push({ ...r, id: uid(), o: fuelNextO(), l: 0 }); }); } },
      { t: 'Usuń wiersz', k: 'Ctrl+Del', f: () => s.cfg.delRow(s.rows[s.sel.r]) }],
  });
  VR._fuelSheet = sheet;
  function sumUpd() {
    const R = recs(); const tot = R.reduce((a, r) => a + (+r.l || 0), 0);
    const byV = {}, byD = {}, byDay = {};
    const byDL = {}; for (const r of R) { byV[r.veh] = (byV[r.veh] || 0) + (+r.l || 0); const dk = String(r.dysp || '').toUpperCase(); byD[dk] = (byD[dk] || 0) + 1; byDL[dk] = (byDL[dk] || 0) + (+r.l || 0); byDay[r.date] = (byDay[r.date] || 0) + (+r.l || 0); }
    const mx = Math.max(1, ...Object.values(byV));
    side.innerHTML = `<div class="card"><div class="k">Razem ${monName(m).toLowerCase()}</div><div class="v">${tot.toLocaleString('pl-PL')} <small>L · ${R.filter(r => r.veh || +r.l).length} tankowań</small></div></div>` + fuelPanelHtml() + `
      <h3 class="sec">Litry wg pojazdu</h3>` + Object.entries(byV).sort((a, b) => b[1] - a[1]).map(([v, l]) => `<div class="hbar"><span>${esc(v)}</span><i style="width:${l / mx * 100}%"></i><b>${l.toLocaleString('pl-PL')}</b></div>`).join('') +
      `<h3 class="sec">Tankowania wg dyspozytora</h3>` + (dyspList().forEach(d => { if (!Object.keys(byD).some(k => (k || '').toUpperCase() === d)) byD[d] = 0; }), Object.entries(byD)).sort((a, b) => b[1] - a[1]).map(([d, n]) => `<div class="dyrow">${dyspSpan(d)}<em><s style="width:${Math.round(100 * n / Math.max(1, ...Object.values(byD)))}%;background:${dyspColor(d)}"></s></em><b>${n}×</b><small>${Math.round(byDL[d] || 0)} L</small></div>`).join('');
  }
  sumUpd(); sheet.wrap.focus({ preventScroll: true });
}

/* ---------- PK + PH (P1 / P2 / PH / dostępność) ---------- */
const AV_CLS = { CH: 'av-ch', X: 'av-x', UTK: 'av-x', NAPR: 'av-x' };
const pkGrpN = f => isElecVeh(f.id) ? 2 : /^36WE/i.test(f.id + (f.ser || '')) ? 1 : 0;
let _pkRC = null, _pkRF = null, _pkRL = -1;
let _pkRW = null; /* stan zwinięcia sekcji wagonów 120A, z którym zbudowano wiersze */
const pkRows = () => { if (_pkRF !== S.fleet || _pkRL !== S.fleet.length || _pkRW !== pk120Coll()) { _pkRF = S.fleet; _pkRL = S.fleet.length; _pkRW = pk120Coll(); const _ord = fleetOrdMap(); _pkRC = S.fleet.filter(f => !isCoachVeh(f)).map(f => [f, _ord.get(f) ?? 1e9]).sort((a, b) => pkGrpN(a[0]) - pkGrpN(b[0]) || a[1] - b[1]).map(x => x[0]);
  const W = S.fleet.filter(isCoachVeh); if (W.length) { const at = _pkRC.filter(f => pkGrpN(f) === 0).length; /* sekcja wagonów zaraz po autobusach szynowych SA */ _pkRC.splice(at, 0, { id: 'L:120A', lbl: 'WAGONY ROWEROWE 120A', grp: '120A', ser: '', cyk: '', coll: _pkRW, cnt: W.length }, ...(_pkRW ? [] : W)); } } return _pkRC; };
/* ---- PK+PH: zwijana sekcja „WAGONY ROWEROWE 120A” (domyślnie zwinięta; stan w S.settings.pk120Open) ---- */
const pk120Coll = () => !(S.settings && S.settings.pk120Open);
function pk120Toggle() { S.settings.pk120Open = !S.settings.pk120Open; save(); const sh = SimpleSheet.active; const c = sh && sh.sel ? sh.sel.c : 0; renderSheet(); const s2 = SimpleSheet.active; if (s2) { const i = s2.rows.findIndex(r => r.id === 'L:120A'); if (i >= 0) s2.setSel(i, Math.min(c, s2.cols.length - 1)); } }
function wag120Html(ids) {
  const L = (ids || Object.keys(WAG120A_DATA)).map(n => [n, WAG120A_DATA[String(n).replace(/^120A-/, '')]]).filter(x => x[1]);
  return `<table class="tbl wag120t"><tr><th>wagon</th><th>nr inwentarzowy</th><th>kable wielokrotnego</th><th>miejsca siedzące</th><th>przedziały rowerowe</th><th>wieszaki</th><th>fotele</th></tr>${L.map(([n, d]) => `<tr><td><b>${esc(String(n).replace(/^120A-/, ''))}</b></td><td class="mono">${esc(d.inw)}</td><td>${esc(d.kable)}</td><td class="c"><b>${esc(String(d.miejsca))}</b></td><td>${esc(d.przedz)}</td><td class="c">${esc(d.wieszaki)}</td><td>${esc(d.fotele)}</td></tr>`).join('')}</table><p class="muted small">Dane z tabeli z dnia 25.04.2025.</p>`;
}
function wag120Dlg() { const b = h('div'); b.innerHTML = wag120Html() + '<p class="small">Przegląd <b>PM co 5 dni</b>, P2 co 6 miesięcy. W Pracy wagon wpisuj między autobusami, np. <b>18+115b+19</b> albo <b>18+115-+19</b>.</p>'; modal('📋 Dane wagonów rowerowych 120A', b, [h('button', { class: 'btn pri', onclick: () => closeModal() }, 'Zamknij')], { w: '1100px' }); }
document.addEventListener('mousedown', e => { const t = e.target.closest && e.target.closest('.pk120tg,.pk120dat'); if (!t) return; e.preventDefault(); e.stopImmediatePropagation(); if (t.classList.contains('pk120dat')) wag120Dlg(); else pk120Toggle(); }, true);
/* tabor: dodanie / usunięcie pojazdu (PK+PH) – z cofaniem Ctrl+Z */
function fleetUndoable(label, fn) {
  if (typeof LIVE !== 'undefined' && LIVE.mode === 'view') { liveRoWarn(); return false; }
  const snap = () => JSON.stringify({ f: S.fleet, del: S.fleetDel || [] }); const before = snap(); fn(); const after = snap(); if (before === after) return false;
  const put = js => { const o = JSON.parse(js); S.fleet = o.f; S.fleetDel = o.del; _pkRF = null; MECH.invalidate(); save(); renderSheet(); };
  _pkRF = null; MECH.invalidate(); undoStack.push({ label, custom: true, snap: true, undo: () => put(before), redo: () => put(after), view: S.view }); redoStack.length = 0; save(); renderSheet(); logChange(label); return true;
}
function fleetAddVeh() {
  uiDialog('Nowy pojazd w taborze (pojawi się w PK+PH, Sytuacji, Licznikach i w Taborze).\nWpisz serię i numer, np. SA134-012, EN57-1234, 36WEhb-010.', true, '').then(v => {
    if (v == null) return; const id = syNormVeh(v); if (!id || !/[A-Za-z]/.test(id) || !/-\d+$/.test(id) || /[|:]/.test(id) || id.length > 30) { if (String(v).trim()) toast('Wpisz serię i numer pojazdu, np. SA134-012', 'warn'); return; }
    if (S.fleet.some(f => f.id.toLowerCase() === id.toLowerCase())) { toast(`${id} już jest w taborze`, 'warn'); return; }
    const ser = vSeries(id) || id.replace(/-\d+$/, '');
    fleetUndoable(`Tabor: dodano ${id}`, () => { S.fleet.push({ id, cyk: ser, ser, owner: 'POLREGIO', p1: [], ph: [], uw: '', alias: '', baza: 'GD', stan: 'OK', added: 1 }); S.fleetDel = (S.fleetDel || []).filter(x => x !== id); });
    const s = SimpleSheet.active; if (s) { const i = s.rows.findIndex(x => x.id === id); if (i >= 0) s.setSel(i, 0); } toast(`Dodano ${id} do taboru (Ctrl+Z cofa)`, 'ok'); });
}
function fleetDelVeh(id) {
  if (!id || !S.fleet.some(f => f.id === id)) return;
  uiConfirm(`Usunąć ${id} z taboru? Zniknie z PK+PH, Sytuacji, Liczników i Taboru (wpisy w Pracy zostają). Ctrl+Z cofa.`).then(ok => { if (!ok) return;
    fleetUndoable(`Tabor: usunięto ${id}`, () => { S.fleet = S.fleet.filter(f => f.id !== id); S.fleetDel = [...new Set([...(S.fleetDel || []), id])]; }); toast(`Usunięto ${id} z taboru (Ctrl+Z cofa)`, 'ok'); });
}
function pkToggleAll() { S.settings.pkAll = !S.settings.pkAll; save(); renderSheet(); toast(S.settings.pkAll ? 'PK+PH: wszystkie pojazdy (także EZT)' : 'PK+PH: tylko spalinowe (SA, 36WEhb)'); }
/* 10.50 MECHANIZM (20.12.2026, polecenie dyspozytora): w PK+PH NIC się samo nie liczy ani nie podpowiada – usunięte liczniki (Licznik dziś, Do P1, Km od PK,
   Prognoza, cykl/ostatni/następny/zostało, statusy P1/P2/PH) i szare/niebieskie podpowiedzi w dniach. Widać tylko to, co wpisze dyspozytor.
   Wróci dopiero z nowym systemem liczenia P1 (wtedy PK_NOCOUNT = false). Dane wpisane (S.pkph, wpisy ręczne) zostają nietknięte. */
const PK_NOCOUNT = true; /* 10.59 (22.12.2026, dyspozytor: „kontrola przeglądów – przywrócić”): w nagłówku wraca przycisk „Prognoza EZT” (data-act=pkauto) – domyślnie WYŁ.; kolumny liczników dalej ukryte */
function renderPkphSheet(m) {
  const host = $('#sheethost'); host.innerHTML = '';
  S.pkph = S.pkph || {}; S.pkph[m] = S.pkph[m] || {};
  const [y, mo] = m.split('-').map(Number); const nd = new Date(Date.UTC(y, mo, 0)).getUTCDate();
  const days = Array.from({ length: nd }, (_, i) => `${m}-${pad(i + 1)}`);
  const at = todayIso() < days[0] ? days[0] : todayIso() > days[nd - 1] ? days[nd - 1] : todayIso();
  const lvChip = (s, lab) => { if (!s) return '<span class="muted">—</span>'; const c = { ok: 'ok', warn: 'warn', err: 'err', unk: 'inf' }[s.lv]; return `<span class="chip ${c}">${lab}</span> <span class="small">${esc(s.parts.join(' · '))}</span>`; };
  const COLS = [
    { k: 'id', t: 'Pojazd', w: /* 10.54: węższe na życzenie (było 180 / *13+44) */ Math.max(150, Math.ceil(Math.max(0, ...(S.fleet || []).map(f => String(f.id || '').length)) * 11 + 34)), cls: 'b vid', fz: 1 } /* szerokość wg najdłuższego numeru pojazdu – pełna nazwa zawsze widoczna */,
    { k: 'baza', t: 'Lokalizacja', w: 118 /* 10.54: było 140 */, cls: 'c', fz: 1, htitle: 'Kliknij: Gdynia / Chojnice / wyłączony od dnia do dnia (albo na stałe)' },
    { k: 'lic', t: 'Licznik<br>dziś', w: 150, cls: 'r mono', fz: 1, htitle: 'Stan licznika: wartość z arkusza przeglądów + km z Pracy EZT + SA. Możesz wpisać aktualny stan licznika (od dziś liczy dalej z obiegów).' },
    { k: 'k1', t: 'Do P1<br>(dziś)', w: 120, cls: 'r mono', fz: 1, htitle: 'Ile km / dni zostało do przeglądu kontrolnego P1 (stan na dziś)' },
    { k: 'kpk', t: 'Km od<br>PK', w: 116, cls: 'r mono kmk', fz: 1, htitle: 'Kilometry od ostatniego PK (P1) – liczone samo z obiegów w Pracy (EZT, hybrydy 36WEhb, SA133-029…031, SA136-013…019). W dniu kalendarza: P1 = PK wykonane (od jutra 0 km), liczba = stan km od PK (korekta)' },
    { k: 'nx', t: 'Prognoza<br>przeglądów', w: 124, cls: 'nx', fz: 1, htitle: 'Najbliższe przeglądy wg km z obiegów w Pracy i wg dni cyklu. W kalendarzu: P1? = prognoza (wpisz P1 albo Alt+P, gdy wykonany)' },
    ...days.map(d => ({ k: 'd:' + d, date: d, t: `<span class="dw">${DOW_S[dow(d)]}</span><br>${+d.slice(8)}`, w: 100, cls: 'c dd', hcls: (isHol(d) || dow(d) === 0 ? 'hol' : (dow(d) === 6 ? 'wehd' : '')) + (d === todayIso() ? ' today' : ''), htitle: holName(d) || DOW[dow(d)] })),
    { k: 'P1', t: 'P1 · przegląd kontrolny', w: 250 }, { k: 'P2', t: 'P2 · okresowy', w: 250 }, { k: 'PH', t: 'PH · hamulec', w: 170 }, { k: 'sw', t: 'Świadectwo', w: 120, cls: 'c' }, { k: 'uw', t: 'Uwagi', w: 430 },
    /* CYKL PRZEGLĄDÓW – dla każdej jednostki (także Chojnice): cykl, ostatni, następny (co pierwsze: dni albo km), zostało */
    ...['P1', 'P2', 'PH'].flatMap(t => [['cyk', 'cykl', 240], ['ost', 'ostatni', 112], ['nast', 'następny', 200], ['zost', 'zostało', 200]].map(([q, lab, w], i) => ({ k: 'cy:' + t + ':' + q, cy: t, cq: q, t: `<b>${t}</b><br>${lab}`, w, cls: 'cyc' + (i === 0 ? ' cyc0' : '') + (q === 'cyk' ? '' : ' c'), htitle: `Cykl przeglądów ${t}: ${lab} – wyliczane samo z cyklu serii i wpisów ${t} w kalendarzu (Ustawienia cykli w tytule zakładki)` }))),
  ];
  if (PK_NOCOUNT) for (let i = COLS.length - 1; i >= 0; i--) { const k = COLS[i].k; if (['lic', 'k1', 'kpk', 'nx', 'P1', 'P2', 'PH'].includes(k) || COLS[i].cy) COLS.splice(i, 1); } /* 10.50: bez liczników i kolumn wyliczanych */
  let left = 0; for (const c of COLS) if (c.fz) { c.left = left; left += c.w; }
  let KSER = null, KREV = -1; const kser = id => { if (KREV !== MECH._rev) { KSER = {}; KREV = MECH._rev; } return KSER[id] || (KSER[id] = kmpkSeries(id, days)); };
  const kUsed = id => { const c = MECH.cycle(MECH.veh(id)).P1 || {}; const s = MECH.status(id, 'P1', at); return c.km && s && s.kmLeft != null ? c.km - s.kmLeft : null; };
  const kCorr = (id, d) => { const C = kmpkC(id); return (C && C[d]) ?? null; };
  const sheet = new SimpleSheet(host, {
    name: 'PK+PH ' + monName(m), fmtName: 'PK+PH ' + m,
    title: () => { const t0 = todayIso(), t2 = addDays(t0, 2); let tolB = '';
      if (pkCyOn()) { const tol = []; for (const f of S.fleet) { if (MECH.avail(f.id, t0) !== 'GD' || (isCoachVeh(f) && pk120Coll())) continue; let L = null; try { L = pkCycLine({ id: f.id }, t0, kmpkVeh(f) && t0.slice(0, 7) === m ? (kser(f.id)[t0] || {}).used : null); } catch (e) { } if (L && L.lv === 'err') tol.push(f.id); }
        tolB = tol.length ? ` <button class="btn sm cykbtn pktolb err" data-act="pktol" data-ids="${esc(tol.join(','))}" title="Dziś na tolerancji albo po tolerancji: ${esc(tol.join(', '))} – kliknij, przejdzie do pojazdu (kolejne kliknięcie = następny)">⚠ ${tol.length} na tolerancji</button>` : ` <span class="pktolb ok" title="Dziś żaden pojazd nie jedzie na tolerancji">✓ 0 na tolerancji</span>`; } const near = []; for (const f of S.fleet) { if (!pkAuto(f.id)) continue; const F = MECH.forecast(f.id); for (const t of ['P1', 'P2', 'PH']) { const d = F.next[t]; if (d && d <= t2) near.push({ id: f.id, t, d, late: d < t0 || (F.by[d] || []).some(x => x.k === 'late' && x.typ === t) }); } } near.sort((a, b) => a.d.localeCompare(b.d)); { const NG = near.filter(x => MECH.avail(x.id, t0) === 'GD'); near.length = 0; near.push(...NG); } /* tylko pojazdy w Gdyni (bez Chojnic, wyłączonych, napraw) */
      if (PK_NOCOUNT) return `Przeglądy i dostępność taboru – ${monName(m).toLowerCase()} ${y} ${fmtBtnHtml()} <button class="btn sm cykbtn" data-act="pkauto" title="Prognoza przeglądów P1/P2/PH w kalendarzu także dla EZT (wg cyklu dni i km z Pracy). Autobusy SA i wagony 120A – zawsze. Wpisy przeglądów zostają zawsze.">${pkAuto() ? '🔢 Prognoza EZT: WŁ.' : '🔢 Prognoza EZT: WYŁ.'}</button> ${lic54On() ? '<button class="btn sm cykbtn" data-act="l54start" title="Wpisz km od PK na dziś rano – licznik liczy dalej od tej liczby">📝 Liczniki startowe</button> <button class="btn sm cykbtn" data-act="l54rez" title="Jednostki z licznikiem bez pociągu w Pracy dziś: gdzie stoją, km od PK, do kiedy przegląd">🅡 Rezerwy</button> ' : ''}<button class="btn sm cykbtn pklegbtn" data-act="pkleg" title="Co oznaczają kolory i skróty">📘 LEGENDA</button> <button class="btn sm cykbtn" data-act="pk-addveh" title="Dodaj pojazd do taboru (np. jednostka z innego zakładu) – pojawi się też w Sytuacji, Licznikach, Paliwie, Taborze i w Pracy (Ctrl+Shift++)">＋ Dodaj pojazd</button> <span class="sub pkhint2">👉 Kliknij dzień i wpisz <b>P1</b>, <b>P2</b> albo <b>PH</b></span><span class="sub pkhint">wpisz P1 / P2 / PH w dniu wykonania · Alt+1 P1 · Alt+2 P2 · Alt+H PH · Alt+C Chojnice · Alt+X wyłączony</span><div class="pklegs"><b>LEGENDA:</b> <span class="lg"><b>P1</b> = PK (mały) · <b>P2</b> (duży) · <b>PH</b> (hamulec)</span> <span class="lg"><b>CH</b> Chojnice · <b>X</b> wyłączony</span></div>`;
      return `Przeglądy i dostępność taboru – ${monName(m).toLowerCase()} ${y} ${fmtBtnHtml()} <button class="btn sm cykbtn" data-act="pkauto" title="Automatyczne wyliczanie: Licznik dziś, Do P1, Km od PK, Prognoza przeglądów. Wpisy przeglądów zostają zawsze.">${pkAuto() ? '🔢 Wyliczanie km EZT: WŁ.' : '🔢 Wyliczanie km EZT: WYŁ.'}</button> ${lic54On() ? '<button class="btn sm cykbtn" data-act="l54start" title="Wpisz km od PK na dziś rano – licznik liczy dalej od tej liczby">📝 Liczniki startowe</button> <button class="btn sm cykbtn" data-act="l54rez" title="Jednostki z licznikiem bez pociągu w Pracy dziś: gdzie stoją, km od PK, do kiedy przegląd">🅡 Rezerwy</button> ' : ''}<button class="btn sm cykbtn pklegbtn" data-act="pkleg" title="Co oznaczają kolory, skróty i cykle przeglądów – prosto, krok po kroku">📘 LEGENDA i CYKLE</button> <button class="btn sm cykbtn" data-act="pkcyc" title="Nowy licznik przeglądów w kalendarzu: dni x/y i km x/y w każdym dniu, kolory zielony / żółty / czerwony, P1? – opis w Samouczku „CYKL PRZEGLĄDÓW krok po kroku”">${pkCyOn() ? '🚦 Licznik przeglądów: WŁ.' : '🚦 Licznik przeglądów: WYŁ.'}</button>${tolB} <button class="btn sm cykbtn adv" data-act="cyk" title="Ustaw co ile km / dni wypada P1, P2, PH dla każdej serii">⚙ Cykle przeglądów</button> <button class="btn sm cykbtn adv" data-act="kmz" title="Zestawienie: km od PK wszystkich EZT, hybryd i SA – kto najbliżej limitu, średnia km/dzień, kiedy PK, historia">🛤 Km od PK</button> <button class="btn sm cykbtn" data-act="pk-addveh" title="Dodaj pojazd do taboru (np. jednostka z innego zakładu) – pojawi się też w Sytuacji, Licznikach, Paliwie, Taborze i w Pracy (Ctrl+Shift++)">＋ Dodaj pojazd</button> <button class="btn sm cykbtn ssimple" data-act="pk-more" title="Pozostałe: cykle przeglądów, km od PK, prognoza, Chojnice, wyłączony">⋯ Więcej</button> ${kmpkSumHtml(at)} <span class="sub pkhint2" title="stan na ${plDate(at)}">👉 Kliknij dzień i wpisz <b>P1</b>, <b>P2</b> albo <b>PH</b></span><span class="sub pkhint">wpisz P1 / P2 / PH w dniu wykonania · Alt+1 P1 · Alt+2 P2 · Alt+H PH · Alt+P z prognozy · Alt+C Chojnice · Alt+X wyłączony · stan na ${plDate(at)}</span>` + `<div class="pklegs"><b>LEGENDA:</b> <span class="lg ok">🟢 dobrze</span> <span class="lg warn">🟡 zbliża się termin</span> <span class="lg err">🔴 jedzie na tolerancji – granica krytyczna</span> <span class="lg err">🔴 ! zaległy (ponad tolerancję)</span> <span class="lg"><b>P1</b> = PK (mały) · <b>P2</b> (duży) · <b>PH</b> (hamulec)</span> <span class="lg"><b>P1?</b> = prognoza (jeszcze nie zrobiony)</span> <span class="lg"><b>CH</b> Chojnice · <b>X</b> wyłączony</span> <span class="lg">„4/6 dni” = dni od przeglądu / granica · „2 100/3 600” = km / granica</span></div>` + (near.length ? `<div class="fcnear">${near.some(x => x.late) ? `<b style="color:#c00">⚠ ZALEGŁE:</b> ${near.filter(x => x.late).map(x => `<span class="fct ${x.late ? 'fcerr' : 'fcwarn'}">${esc(x.id)} ${x.t === 'P1' && isCoachVeh(x.id) ? 'PM' : x.t} ${plDate(x.d).slice(0, 5)}</span>`).join(' ')}` : ''}${near.some(x => !x.late) ? `${near.some(x => x.late) ? ' &nbsp;·&nbsp; ' : ''}🔧 Najbliższe (dziś–${plDate(t2).slice(0, 5)}): ${near.filter(x => !x.late).map(x => `<span class="fct ${x.late ? 'fcerr' : 'fcwarn'}">${esc(x.id)} ${x.t === 'P1' && isCoachVeh(x.id) ? 'PM' : x.t} ${plDate(x.d).slice(0, 5)}</span>`).join(' ')}` : ''}</div>` : ''); },
    rows: () => pkRows(), cols: () => COLS, delRow: r => r && r.id && fleetDelVeh(r.id),
    rowCls: (r, ri) => { if (r.lbl) { const L0 = ssVis(pkRows()); const pv = L0[ri - 1]; return 'pkr pk120l first' + (pv && pkGrp(pv) !== 'W' ? ' pkgrp' : ''); } const L = ssVis(pkRows()); const fam = f => f.ser.replace(/^EN57A.*$/, 'EN57mod'); const prev = L[ri - 1]; const sers = [...new Set(L.map(fam))]; return 'pkr loc-' + (!['GD', 'X', 'UTK', 'NAPR'].includes(MECH.avail(r.id, at)) ? 'CH' : 'GD') + (!prev || fam(prev) !== fam(r) ? ' first' : '') + (prev && pkGrp(prev) !== pkGrp(r) ? ' pkgrp' : '') + ' obA'; },
    /* 10.74 MECHANIZM (dyspozytor 25.12.2026): kratki dni pojazdu, który w danym dniu jest POZA Gdynią (Chojnice, Bydgoszcz, każda inna lokalizacja)
       są zablokowane – bez wpisu, Delete, wklejania, wypełniania, wycinania, kolorów i formatu. Odblokowanie TYLKO: Lokalizacja → „Lokalizacja od dnia do dnia…” → Gdynia.
       Pojazdy w Gdyni (także naprawa / wyłączony X / UTK) – zawsze edytowalne jak dotąd. Test testy/pklock74.js. Nie usuwać. */
    lock: (r, c) => !!c.date && !!r && !r.lbl && !r._new && pkLocked(r.id, c.date),
    readonly: (r, c) => c.k === 'id' || !!c.cy || !!r.lbl || (!!c.date && !r._new && pkLocked(r.id, c.date)),
    roMsgFn: (r, c) => c.date && r && !r.lbl && pkLocked(r.id, c.date) ? `${r.id} – ${MECH.availLabel[MECH.avail(r.id, c.date)] || 'inna lokalizacja'}: kratka zablokowana. Odblokujesz: Lokalizacja → „Lokalizacja od dnia do dnia…” → Gdynia` : '',
    span: (r, c) => !r.lbl ? 1 : c.k === 'id' ? COLS.filter(x => x.fz).length : c.fz ? 0 : 1, /* pasek wagonów 120A: jedna komórka na wszystkie stałe kolumny */
    resolve: r => (r && r.id && MECH.veh(r.id)) || r,
    oldVal: (r, c) => r.lbl ? null : PK_OVK.includes(c.k) ? JSON.stringify({ ov: pkOvG(m, r.id, c.k) ?? null }) : c.k === 'lic' ? JSON.stringify({ lic: r.lic ?? null, licData: r.licData ?? null, c: pkIsClr(m, r.id, '_lic') }) : c.k === 'baza' ? JSON.stringify({ bz: MECH.avail(r.id, at), c: pkIsClr(m, r.id, '_baza') }) : c.date && kmpkVeh(r) ? JSON.stringify({ kv: (S.pkph[m][r.id] || {})[+c.date.slice(8)] || '', corr: kCorr(r.id, c.date), c: pkIsClr(m, r.id, c.date) }) : c.date ? JSON.stringify({ pv: (S.pkph[m][r.id] || {})[+c.date.slice(8)] || '', c: pkIsClr(m, r.id, c.date) }) : null,
    cell: (r, c) => {
      if (r.lbl) return c.k === 'id' ? { html: `<button class="pk120tg" tabindex="-1" title="${r.coll ? 'Rozwiń' : 'Zwiń'} wagony rowerowe">${r.coll ? '▸' : '▾'}</button><span class="pk120t">${esc(r.lbl)}</span>${r.coll ? `<span class="pk120n">zwinięte: ${r.cnt} wag.</span>` : ''}<button class="btn sm pk120dat" tabindex="-1" title="Kable, miejsca, wieszaki, fotele – tabela wagonów">📋 Dane wagonów</button>`, cls: 'pk120c', title: 'Kliknij ▸/▾ (albo Enter) – zwiń / rozwiń wagony rowerowe 120A. PM co 5 dni, P2 co 6 miesięcy.' } : { text: '' };
      if (c.k === 'id') return { html: `${esc(r.id)}`, /* 10.57 (21.12.2026, dyspozytor): bez kropki przed numerem pojazdu w PK+PH – „usuń to” */ title: `${r.id} · cykl ${r.cyk}\nOstatni P2: ${r.p2Data ? plDate(r.p2Data) + ' (' + r.p2Typ + ')' : '—'}` };
      /* 10.44 MECHANIZM (19.12.2026, zasada użytkownika): pojazd poza Gdynią (Chojnice, Bydgoszcz, każda wpisana miejscowość; spalinowy, hybrydowy, elektryczny – każdy)
         = wiersz czerwony i ZAWSZE 4 kreski „—”: Licznik, Do P1, Km od PK, Prognoza – jednolicie, także gdy wcześniej był wpis ręczny lub Delete
         (wpis ręczny nie ginie – wraca, gdy pojazd jest znów w Gdyni). Nie zmieniać na pusto ani na mniej kresek.
         Zmiana lokalizacji z powrotem na Gdynię = od razu wiersz zielony (nie czerwony) i 4 kreski znikają – wracają zwykłe wartości (licznik, Do P1, Km od PK, prognoza). */
      if (['lic', 'k1', 'kpk', 'nx'].includes(c.k) && MECH.avail(r.id, at) !== 'GD') return { html: '<span class="muted pkaway">—</span>', raw: '', title: 'Pojazd poza Gdynią (Chojnice / inna lokalizacja / wyłączony) – licznik, Do P1, Km od PK i prognoza wykreślone' };
      if (PK_OVK.includes(c.k)) { const o = pkOvG(m, r.id, c.k); if (o != null) return { text: o, raw: o, title: o ? 'Wpis ręczny – Delete czyści, drugi Delete przywraca wartość wyliczoną' : 'Wyczyszczone (Delete) – wpisz wartość albo naciśnij Delete jeszcze raz, aby wróciła wartość wyliczona' }; }
      if ((c.k === 'baza' || c.k === 'lic') && pkClrV(m, r.id, '_' + c.k) === pkCurV(r.id, c.k, at)) return { text: '', raw: '', title: 'Wyczyszczone (Delete) – wpisz wartość, aby uzupełnić' };
      if (c.k === 'baza') { const a = MECH.avail(r.id, at); return { html: `<span class="base b-${['GD', 'CH', 'X', 'UTK', 'NAPR'].includes(a) ? a : 'CH'}">${esc(MECH.availLabel[a] || a)}</span>`, raw: a }; }
      if (['lic', 'k1', 'kpk', 'nx'].includes(c.k) && MECH.avail(r.id, at) !== 'GD') return { html: '<span class="muted">—</span>', raw: '', title: 'Pojazd poza Gdynią (Chojnice / inna lokalizacja / wyłączony) – licznik, Do P1, Km od PK i prognoza wykreślone' };
      if (['lic', 'k1', 'kpk', 'nx'].includes(c.k) && !pkAuto(r.id)) return { text: '', raw: '', title: 'Automatyczne wyliczanie wyłączone (przycisk „Wyliczanie km” w tytule)' };
      if (c.k === 'lic') { const v = MECH.counter(r.id, at); return { text: v == null ? '—' : NF0.format(Math.round(v)) }; }
      if (c.k === 'k1') { const L = MECH.forecast(r.id).left.P1; if (!L) return { text: '—' }; const cy = MECH.cycle(r).P1 || {}; const lo = (L.km != null && cy.km && L.km < cy.km * .15) || (L.dni != null && L.dni <= 1); const pp = [L.km != null ? NF0.format(L.km) + ' km' : '', L.dni != null ? 'do ' + plDate(addDays(todayIso(), L.dni)).slice(0, 5) : ''].filter(Boolean); return { html: `<span class="${L.km != null && L.km < 0 || L.dni != null && L.dni < 0 ? 'fcerr' : lo ? 'fcwarn' : ''}${pp.length > 1 ? ' k1two' : ''}">${pp.join('<br>')}</span>`, title: `P1: ${cy.opis || ''}${L.km != null ? `\nZostało ${NF0.format(L.km)} km` : ''}${L.dni != null ? `\nWg dni cyklu może jeździć do ${plDate(addDays(todayIso(), L.dni))} włącznie (PK po zjeździe tego dnia)` + (L.dni >= 0 ? ` – zostało ${L.dni} dni` : ` – PO TERMINIE o ${-L.dni} dni`) + (cy.tolDni || cy.tolH ? `\nTolerancja: ${cy.tolDni ? cy.tolDni + ' dni' : ''}${cy.tolH ? cy.tolH + ' h' : ''}` : '') : ''}` }; }
      if (c.k === 'kpk') { if (!kmpkVeh(r)) return { html: '<span class="muted">—</span>', title: 'Pojazd rozliczany wg dni (nie km od PK)' }; const cyc = MECH.cycle(r).P1 || {}; const u = kUsed(r.id); if (u == null) return { text: '—', title: 'Brak danych o ostatnim PK – wpisz P1 w dniu wykonania' }; const pct = cyc.km ? Math.min(100, u / cyc.km * 100) : 0; return { html: `<span class="kmbar" style="--p:${pct.toFixed(0)}%"></span><b>${NF0.format(Math.round(u))}</b>`, cls: kmpkLevel(u, cyc), title: `${NF0.format(Math.round(u))} km od PK${cyc.km ? ' z ' + NF0.format(cyc.km) + ' km (' + pct.toFixed(0) + '%)' : ''}` }; }
      if (c.k === 'nx') return { text: '', raw: '', title: 'Prognoza przeglądów – na razie wyłączona; terminy P1, P2 i PH są w kalendarzu' };
      if (c.k === 'nx') { const F = MECH.forecast(r.id); const L = ['P1', 'P2', 'PH'].filter(t => F.next[t]).map(t => { const d = F.next[t]; const late = (F.by[d] || []).some(x => x.typ === t && x.k === 'late'); const soon = daysBetween(todayIso(), d) <= 1; return `<span class="fct ${late ? 'fcerr' : soon ? 'fcwarn' : ''}">${t} ${plDate(d).slice(0, 5)}</span>`; });
        const tt = ['P1', 'P2', 'PH'].filter(t => F.next[t]).map(t => (F.by[F.next[t]] || []).filter(x => x.typ === t).map(x => x.txt).join('\n')).join('\n');
        return { html: L.join(' ') || '<span class="muted">—</span>', title: tt || 'Brak przeglądu w prognozie (120 dni) albo brak danych o ostatnim przeglądzie' }; }
      if (c.cy) return pkCycCell(r, c.cy, c.cq, at);
      if (c.date) {
        const v = (S.pkph[m][r.id] || {})[+c.date.slice(8)] || ''; const clr = !v && pkIsClr(m, r.id, c.date);
        const av = MECH.avail(r.id, c.date); const U = fleetUsage().get(r.id); const use = U && U[c.date];
        let cls = '';
        /* bez tła – kolor czcionki wg rodzaju przeglądu (P1/PK czarny, PH bordowy, P2 Gdynia niebieski, P2 Chojnice pomarańczowy) */
        if (av !== 'GD') cls += ' ' + (AV_CLS[av] || 'av-ch'); /* inna lokalizacja (np. BYD) – jak Chojnice */
        /* MECHANIZM 10.84 „BEZ CZERWONEJ RAMKI CH” (dyspozytor 31.12.2026): pojazd z Chojnic / innej miejscowości jeżdżący w naszych obiegach (tura na wymianę) – zdarza się często,
           więc kratka PK+PH NIE dostaje czerwonej ramki „kłóci się z Pracą”. Dane i reszta oznaczeń bez zmian. Ramka zostaje tylko dla wyłączonych (X, UTK, naprawa). Nie usuwać. */
        if (use && (av === 'X' || av === 'UTK' || av === 'NAPR')) cls += ' conflict'; if (pkLocked(r.id, c.date)) cls += ' pklock'; /* 10.74: kursor „zakaz” */
        const hint = av !== 'GD' ? (av === 'CH' ? 'CH' : AV_CLS[av] === 'av-x' ? 'X' : locShow(av)) : use ? [...use.obiegi].join(',').replace(/PKM /g, 'P') : '';
        const fc = clr || !pkAuto(r.id) ? [] : (MECH.forecast(r.id).by[c.date] || []).filter(x => !new RegExp('\\b' + x.typ + '\\b').test(v.replace(/PK/, 'P1')));
        const fcH = fc.length ? pkColor(fc.map(x => x.typ === 'P1' && isCoachVeh(r) ? 'PM' : x.typ).join('+'), av) : '';
        /* EZT / 36WEhb przy wyłączonym wyliczaniu km: następny przegląd wg dni cyklu jako prognoza „P1?” (nie wpis – wpis P1 oznacza przegląd wykonany); SA bez zmian (mają prognozę z km) */
        const nxH = !pkCyOn() || clr || pkAuto(r.id) || av !== 'GD' ? '' : pkNxMark(r.id, c.date, v);
        let kmH = '', kmT = '', raw = v; if (kmpkVeh(r) && !clr) { /* Delete czyści też km od PK w dniu */ const x = kser(r.id)[c.date]; if (x && x.used != null && (x.kmD || x.pk || x.corr || (pkCyOn() ? c.date <= at : c.date === at) || c.date === days[0])) { const cy = MECH.cycle(r).P1 || {}; const lv = kmpkLevel(x.used, cy); kmH = `<span class="kmh ${lv}${x.corr ? ' kcorr' : ''}">${pkCyOn() ? kmFrac(x.used, cy) : NF0.format(Math.round(x.used))}${x.corr ? '✎' : ''}</span>`; kmT = pkCyOn() ? `od PK: ${NF0.format(Math.round(x.used))} km${kmTolTxt(cy)}` : `od PK: ${NF0.format(Math.round(x.used))} km${cy.km ? ' z ' + NF0.format(cy.km) : ''}`; kmT += `${x.corr ? ' (korekta ręczna)' : ''}${x.pk ? ' – PK po zjeździe, od jutra 0' : ''}`; if (x.corr && !v) raw = String(Math.round(x.used)); } } else if (pkCyOn() && !clr && av === 'GD' && (use || c.date <= at)) { /* pozostałe pojazdy (np. SA spoza listy km od PK): km od ostatniego P1 / granica z cyklu */ const st = MECH.status(r.id, 'P1', c.date); if (st && st.cyc && st.cyc.km && st.kmLeft != null) { const used = st.cyc.km - st.kmLeft; kmH = `<span class="kmh ${kmpkLevel(used, st.cyc)}">${kmFrac(used, st.cyc)}</span>`; kmT = `od P1: ${NF0.format(Math.round(used))} km${kmTolTxt(st.cyc)}${st.due ? ' · wg dni następny ' + plDate(st.due) : ''}`; } } if (pkCyOn() && !clr && av === 'GD' && (use || c.date <= at)) { /* jedna linijka cyklu: najbliższy przegląd – dni x/y · km x/y; kolor: zielony / żółty (blisko, tolerancja) / czerwony (ponad granicę górną) */ const L = pkCycLine(r, c.date, kmpkVeh(r) ? (kser(r.id)[c.date] || {}).used : null); if (L) { kmH = L.html; kmT = L.title + (kmT ? '\n' + kmT : ''); cls += ' cyl-' + L.lv; } }
        if (av === 'CH') return { html: v ? pkColor(v, av) : `<b class="pkw" style="color:#d4001a">CH</b>`, raw, cls, title: `${DOW[dow(c.date)].toLowerCase()} ${plDate(c.date)} · ${MECH.availLabel[av]}` }; // pojazd w Chojnicach: tylko CH, bez prognoz i km
        if (v || av !== 'GD') kmH = ''; // poza Gdynią bez km; przy wpisie (P1, P2, PH…) – bez liczby km pod spodem
        /* 10.50 MECHANIZM (20.12.2026, dyspozytor): PK+PH pokazuje TYLKO wpisy dyspozytora (P1, P2, PH, CH…) i lokalizację poza Gdynią (CH / X).
           Usunięte: szare/niebieskie podpowiedzi obiegów, km od PK, prognoza P1?/P2/PH – do czasu nowego systemu liczenia P1. Wpisy nie giną. */
        if (PK_NOCOUNT) return { html: (v ? pkColor(v, av) : '') + fcH + nxH + lic54Cell(r, c.date, av, v, clr) /* 10.51: wyliczane przeglądy (prognoza P1/P2/PH wg cyklu) WRACAJĄ – dyspozytor ich potrzebuje; usunięte zostają tylko obiegi i km */ + (av !== 'GD' && hint ? `${v ? ' ' : ''}<span class="hint">${esc(hint)}</span>` : '') + (!v && !clr && ewHint(r.id, c.date) ? `<span class="hint ewh" title="Z ewidencji napraw (plik od mistrzów) – podpowiedź, nie wpis">${esc(ewHint(r.id, c.date))}</span>` : '') /* 10.65 */, raw, cls, title: [`${DOW[dow(c.date)].toLowerCase()} ${plDate(c.date)} · ${MECH.availLabel[av]}`, ...fc.map(x => '🔧 PROGNOZA: ' + x.txt)].join('\n') };
        return { html: (v ? pkColor(v, av) : '') + fcH + nxH + (hint && (av !== 'GD' || (!v && !clr && !fc.length && !nxH)) ? `${v ? ' ' : ''}<span class="hint">${esc(hint)}</span>` : '') /* poza Gdynią CH / X widać w każdym dniu – także przy wpisie i po Delete */ + kmH, raw, cls, title: [kmT,`${DOW[dow(c.date)].toLowerCase()} ${plDate(c.date)} · ${MECH.availLabel[av]}`, use ? `${[...use.obiegi].join(', ')} · ${fmtKm(use.km)} km` : 'bez obiegu', use && av !== 'GD' ? '⚠ pojazd poza Gdynią przydzielony do obiegu!' : '', ...fc.map(x => '🔧 PROGNOZA: ' + x.txt), fc.length ? 'Alt+P – wpisz prognozowany przegląd jako wykonany' : ''].filter(Boolean).join('\n') };
      }
      if (c.k === 'P1' || c.k === 'P2' || c.k === 'PH') { const s = MECH.status(r.id, c.k, at); return { html: lvChip(s, c.k), title: s ? `${c.k}: ${s.cyc.opis}\nOstatni: ${s.last ? plDate(s.last) : 'brak'}${s.due ? '\nPrognoza terminu: ' + plDate(s.due) : ''}` : 'nie dotyczy' }; }
      if (c.k === 'sw') { const ce = MECH.cert(r.id, at); return ce ? { html: `<span class="chip ${ce.lv === 'err' ? 'err' : ce.lv === 'warn' ? 'warn' : 'ok'}">${plDate(ce.d)}</span>`, title: ce.left < 0 ? `Wygasło ${-ce.left} dni temu` : `Zostało ${ce.left} dni` } : { text: '—' }; }
      if (c.k === 'uw') { /* 10.54 (21.12.2026, dyspozytor): Uwagi = domyślnie CYKLE PRZEGLĄDÓW P1 / P2 / PH jednostki (po 10.50 zniknęły razem z kolumnami P1/P2/PH)
           + „POJAZD WYŁĄCZONY DECYZJĄ UTK”. Stare dopiski („Data nast. … P3”) nie są pokazywane (zostają w danych). Wpis dyspozytora (uwU) ma pierwszeństwo; Delete = znowu cykle. Nie usuwać. */
        if (r.uwU) return { text: r.uw };
        const L = pkUwDef(r); return { html: `<div class="pkuwc">${L.map(x => esc(x.replace(/\s*\([^)]*\)/g, ''))).join('<br>')}</div>`, raw: '', title: L.join('\n') + '\n(wpisz własną uwagę – Delete przywraca cykle)' }; }
      return { text: '' };
    },
    setVal: (r, c, v) => {
      if (r.lbl) return;
      if (PK_OVK.includes(c.k)) { const sv = String(v ?? '').trim(); if (/^\{"ov"/.test(sv)) { try { pkOvS(m, r.id, c.k, JSON.parse(sv).ov); } catch (e) { } return; } if (sv === '') pkOvS(m, r.id, c.k, pkOvG(m, r.id, c.k) === '' ? null : ''); else pkOvS(m, r.id, c.k, sv.toUpperCase()); return; }
      if (c.date) { const row = S.pkph[m][r.id] = S.pkph[m][r.id] || {}; const dn = +c.date.slice(8); const sv0 = String(v ?? '').trim();
        if (/^\{"pv"/.test(sv0)) { try { const o = JSON.parse(sv0); if (o.pv) row[dn] = o.pv; else delete row[dn]; pkClr(m, r.id, c.date, !!o.c); } catch (e) { } if (!Object.keys(row).length) delete S.pkph[m][r.id]; MECH.invalidate(); return; }
        if (/^\{"kv"/.test(sv0)) { try { pkClr(m, r.id, c.date, !!JSON.parse(sv0).c); } catch (e) { } } else pkClr(m, r.id, c.date, sv0 === '');
        if (/^\{"kv"/.test(sv0)) { try { const o = JSON.parse(sv0); if (o.kv) row[dn] = o.kv; else delete row[dn]; kmpkSetCorr(r.id, c.date, o.corr); } catch (e) { } if (!Object.keys(row).length) delete S.pkph[m][r.id]; MECH.invalidate(); return; }
        if (kmpkVeh(r)) { if (sv0 === '') kmpkSetCorr(r.id, c.date, null); else if (/^\d[\d\s]*([.,]\d+)?$/.test(sv0)) { const n = +(lkNum(sv0) ?? parseFloat(sv0.replace(/\s/g, '').replace(',', '.'))); kmpkSetCorr(r.id, c.date, Math.round(n)); MECH.invalidate(); return; } }
        v = String(v).toUpperCase().trim(); if (v === 'PK') v = 'P1'; if (/^CHOJNICE$/.test(v)) v = 'CH'; if (v === 'CH' && isElecVeh(r.id)) { toast(`${r.id} – zespoły elektryczne mają tylko lokalizację Gdynia`, 'warn'); return; } if (/^(GD|GDY|GDYNIA)$/.test(v)) { MECH.setAvailDay(r.id, c.date, 'GD'); delete row[+c.date.slice(8)]; } /* powrót do Gdyni od ręki */ else if (v === 'CH' || v === 'X') { MECH.setAvailDay(r.id, c.date, v === 'CH' ? 'CH' : 'X'); delete row[+c.date.slice(8)]; } else if (locFind(v)) { MECH.setAvailDay(r.id, c.date, locFind(v)); delete row[+c.date.slice(8)]; } else if (pkTownLoc(v, r.id)) { MECH.setAvailDay(r.id, c.date, pkTownLoc(v, r.id, 1)); delete row[+c.date.slice(8)]; } else { if (v) row[+c.date.slice(8)] = v; else if (row[+c.date.slice(8)]) delete row[+c.date.slice(8)]; else { if (S.avail && S.avail[r.id]) delete S.avail[r.id][c.date]; } } MECH.invalidate(); }
      else if (c.k === 'lic') { const sv = String(v); pkClr(m, r.id, '_lic', sv.trim() === '', pkCurV(r.id, 'lic', at)); if (/^\{"lic"/.test(sv)) { try { const o = JSON.parse(sv); pkClr(m, r.id, '_lic', !!o.c, pkCurV(r.id, 'lic', at)); if (o.lic == null) delete r.lic; else r.lic = o.lic; if (o.licData == null) delete r.licData; else r.licData = o.licData; } catch (e) { } MECH.invalidate(); return; }
        if (sv.trim() === '') return; const z = lkNum(sv); const n = z == null ? NaN : +z; if (!isFinite(n)) { toast(`Licznik ${r.id}: wpisz liczbę km, np. 245532`, 'warn'); return; } let old = null; try { old = MECH.counter(r.id, at); } catch (e) { } if (old != null && n < old - 5) toast(`Uwaga: nowy licznik ${r.id} (${NF0.format(Math.round(n))}) jest MNIEJSZY niż dotychczasowy (${NF0.format(Math.round(old))}) – sprawdź, czy nie ma literówki. Ctrl+Z cofa.`, 'warn'); r.lic = Math.round(n); r.licData = addDays(todayIso(), -1); MECH.invalidate(); } // stan na rano: dzisiejsze km z obiegów doliczają się
      else if (c.k === 'baza') { const sb = String(v ?? '').trim(); if (/^\{"bz"/.test(sb)) { try { const o = JSON.parse(sb); MECH.setBase(r.id, o.bz, at); pkClr(m, r.id, '_baza', !!o.c, o.c ? pkCurV(r.id, 'baza', at) : 1); } catch (e) { } return; } pkClr(m, r.id, '_baza', !sb, pkCurV(r.id, 'baza', at)); if (!sb) return; const map = { G: 'GD', GD: 'GD', GDYNIA: 'GD', C: 'CH', CH: 'CH', CHOJNICE: 'CH', X: 'X', W: 'X', UTK: 'UTK' }; const vu = String(v).toUpperCase().trim(); const b = map[vu] || (/^GD|^GDY/.test(vu) ? 'GD' : /^CH/.test(vu) ? 'CH' : /^WY|^X/.test(vu) ? 'X' : /^UTK/.test(vu) ? 'UTK' : null); if (!b) { toast(`Nie rozpoznano lokalizacji „${String(v).trim()}” – wpisz G (Gdynia), C (Chojnice) albo X (wyłączony)`, 'warn'); return; } if (b === 'CH' && isElecVeh(r.id)) { toast(`${r.id} – zespoły elektryczne mają tylko lokalizację Gdynia`, 'warn'); return; } MECH.setBase(r.id, b, at); }
      else if (c.k === 'uw') { const su = String(v ?? ''); if (su.trim() === '') { delete r.uwU; r.uw = ''; } else { r.uw = su; r.uwU = 1; } } /* 10.54: własna uwaga; Delete = cykle */
      else r[c.k] = v;
    },
    hbar: true,
    editHook: (r, c, initial, s) => { if (c.k !== 'baza') return false; const pre = { G: 'GD', C: 'CH', X: 'X', W: 'X' }[String(initial || '').trim().toUpperCase().slice(0, 1)]; pkLocDlg(r.id, pre, s, at); return true; },
    altKeys: { '1': s => mark(s, 'P1'), '2': s => mark(s, 'P2'), h: s => mark(s, 'PH'), p: s => fcAccept(s), c: s => avail(s, 'CH'), x: s => avail(s, 'X'), k: () => kmpkDlg(null, at) },
    ctxExtra: s => {
      const r = s.rows[s.sel.r];
      return [{ t: 'Wstaw pojazd do taboru…', k: 'Ctrl+Shift++', f: () => fleetAddVeh() }, { t: `Usuń pojazd ${r.id} z taboru…`, k: 'Ctrl+Del', f: () => fleetDelVeh(r.id) }, { sep: 1 }, { t: 'Cykle przeglądów (km, dni, tolerancje)…', k: '', f: () => cykleDlg() }, { t: 'Wpisz przeglądy z prognozy (zaznaczone dni)', k: 'Alt+P', f: () => fcAccept(s) }, { t: 'Wpisz P1 (przegląd kontrolny)', k: 'Alt+1', f: () => mark(s, 'P1') }, { t: 'Wpisz P2 (przegląd okresowy)', k: 'Alt+2', f: () => mark(s, 'P2') }, { t: 'Wpisz PH (przegląd hamulca)', k: 'Alt+H', f: () => mark(s, 'PH') },
        { sep: 1 }, { hd: 'Dostępność ' + r.id },
        { t: 'W Chojnicach w zaznaczonych dniach', k: 'Alt+C', f: () => avail(s, 'CH') }, { t: 'Wyłączony w zaznaczonych dniach', k: 'Alt+X', f: () => avail(s, 'X') },
        { t: `Przenieś do Chojnic od ${plDate(at)}`, k: '', dis: isElecVeh(r.id), f: () => { pkUndo('Lokalizacja Chojnice ' + r.id, () => MECH.setBase(r.id, 'CH', at), () => s._paint()); s.render(); toast(`${r.id} – lokalizacja Chojnice od ${plDate(at)}`); } },
        { t: `Przywróć do Gdyni od ${plDate(at)}`, k: '', f: () => { pkUndo('Lokalizacja Gdynia ' + r.id, () => MECH.setBase(r.id, 'GD', at), () => s._paint()); s.render(); toast(`${r.id} – lokalizacja Gdynia od ${plDate(at)}`); } },
        { t: 'Lokalizacja od dnia do dnia…', k: 'Enter w kolumnie Lokalizacja', f: () => pkLocDlg(r.id, null, s, at) },
        { sep: 1 }, { hd: 'Km od PK' }, { t: 'Zestawienie km od PK (wszystkie)…', k: 'Alt+K', f: () => kmpkDlg(null, at) }, { t: `Historia km od PK – ${r.id}…`, k: '', dis: !kmpkVeh(r), f: () => kmpkDlg(r.id, at) }, { t: 'Korekta: stan km od PK w tym dniu…', k: 'wpisz liczbę', dis: !kmpkVeh(r) || !(s.cols[s.sel.c] || {}).date, f: () => s.edit() },
        { t: 'Karta pojazdu…', k: '', f: () => vehicleCard(r.id) }];
    },
  });
  function mark(s, tag) {
    const cs = s.cells().filter(x => x.col.date); const all = cs.length && cs.every(x => String(s.val(x.row, x.col) || '').split('+').includes(tag));
    const ch = cs.map(x => { const cur = s.val(x.row, x.col) || ''; const has = all; const parts = cur ? cur.split('+').filter(p => p && p !== tag) : []; if (!has) parts.push(tag); parts.sort((a, b) => ['P1', 'P2', 'PH'].indexOf(a) - ['P1', 'P2', 'PH'].indexOf(b)); return { ...x, v: parts.join('+') }; });
    s.set(ch, `Przeglądy: ${tag}`);
  }
  function fcAccept(s) {
    const ch = []; for (const x of s.cells().filter(x => x.col.date)) { if (pkIsClr(m, x.row.id, x.col.date)) continue; const fc = MECH.forecast(x.row.id).by[x.col.date] || []; if (!fc.length) continue; const cur = s.val(x.row, x.col) || ''; const parts = cur ? cur.split('+') : []; for (const f of fc) { const tg = f.typ === 'P1' && isCoachVeh(x.row) ? 'PM' : f.typ; if (!parts.includes(tg) && !(f.typ === 'P1' && parts.includes('PK'))) parts.push(tg); } parts.sort((a, b) => ['P1', 'P2', 'PH'].indexOf(a) - ['P1', 'P2', 'PH'].indexOf(b)); if (parts.join('+') !== cur) ch.push({ ...x, v: parts.join('+') }); }
    if (!ch.length) { toast('W zaznaczeniu nie ma prognozowanych przeglądów (P1? / P2? / PH?)', 'warn'); return; }
    s.set(ch, 'Przeglądy z prognozy'); toast(`Wpisano ${ch.length} przegląd(y) z prognozy – prognoza przeliczona dalej (Ctrl+Z cofa)`, 'ok');
  }
  function avail(s, v) {
    let cells = s.cells().filter(x => x.col.date && !x.row.lbl && !pkLocked(x.row.id, x.col.date)); if (!cells.length) { toast('Pojazd poza Gdynią – kratki zablokowane. Odblokujesz: Lokalizacja → „Lokalizacja od dnia do dnia…” → Gdynia'); return; } if (v === 'CH') { const n0 = cells.length; cells = cells.filter(x => !isElecVeh(x.row.id)); if (!cells.length) { toast('Zespoły elektryczne mają tylko lokalizację Gdynia', 'warn'); return; } if (cells.length < n0) toast('Pominięto zespoły elektryczne – tylko Gdynia', 'warn'); } const allSet = cells.every(x => MECH.avail(x.row.id, x.col.date) === v);
    pkUndo(allSet ? 'Przywrócenie dostępności' : 'Dostępność ' + v, () => { for (const x of cells) MECH.setAvailDay(x.row.id, x.col.date, allSet ? '' : v); }, () => s._paint());
    s.render(); afterChange([]); toast(allSet ? 'Przywrócono dostępność' : (v === 'CH' ? 'Oznaczono: w Chojnicach (niedostępny dla Gdyni)' : 'Oznaczono: wyłączony'));
  }
  VR._pkSheet = sheet;
  const ti = COLS.findIndex(c => c.date === at); if (ti > 0) { sheet.sel.c = sheet.sel.ac = ti; sheet.paint(); sheet.vis(); }
  sheet.wrap.focus({ preventScroll: true });
}

/* ---------- edycja cykli przeglądów (P1 / P2 / PH) – zapis w S.settings.cykle, nadpisuje wartości domyślne ---------- */
/* NADRZĘDNA ZASADA DYSPOZYTORA (21.12.2026) – NIE USUWAĆ:
   Każda łatka, a zwłaszcza licznik km od PK (EN57/AP/ALd, 36WEhb-005…008, SA133-029…031, SA136-013…019), przed wydaniem:
   500–1000 testów na danych dyspozytora (obiegi, Sytuacja taborowa, ewidencja napraw – kopie lokalne) i na fikcyjnych obiegach/ewidencjach/licznikach.
   Wynik ma być 100%. 99% = szukać błędu, poprawić, testować od nowa. Nie wolno naruszyć niczego, co już działa (porównanie z poprzednią wersją).
   Wpisy w kratkach kalendarza PK+PH: duże, pogrubione, wyraźne, łatwe do odczytania. */
/* 10.54: przeglądy z EWIDENCJI NAPRAW (plik wczytany raz na rok – każdy arkusz miesiąca → S.ewid['RRRR-MM']).
   Rodzaj P1 / PK / P1+S → P1 (zeruje licznik km od PK); P2 / P2+S / P2+NB → P2 (zeruje też licznik od PK). NB, PH, PZ, PM – pomijane.
   Dzień „4/5” (noc) → drugi dzień. Godzina rozpoczęcia przed 12:00 albo noc → przegląd przed wyjazdem, km tego dnia się liczą; później → liczy się od następnego dnia.
   Nazwiska mistrzów NIE są czytane ani pokazywane. Wpis ręczny w PK+PH (P1/P2) jest późniejszy/ważniejszy – ostatni przegląd wygrywa. */
let L54EW = null;
function lic54EwIdx() {
  const E = S.ewid || {}; const sig = Object.entries(E).map(([m, L]) => m + ':' + (L || []).length).join('|');
  if (L54EW && L54EW.sig === sig) return L54EW.ix;
  const fl = new Map(); for (const f of S.fleet || []) { const m = String(f.id || '').match(/^([A-Za-z0-9]+?)-0*(\d+)$/); if (m) fl.set(m[1].toUpperCase() + '#' + (+m[2]), f.id); }
  const ix = {};
  for (const [mon, L] of Object.entries(E)) { if (!/^\d{4}-\d{2}$/.test(mon)) continue;
    for (const r of L || []) { const rz = String(r.rodz || '').toUpperCase().replace(/\s+/g, ''); let t = null;
      if (/^(P1|PK)(\+|$)/.test(rz)) t = 'P1'; else if (/^P2(\+|$)/.test(rz)) t = 'P2'; if (!t) continue;
      const ser = String(r.ser || '').trim().toUpperCase().replace(/\s+/g, ''); const nr = parseInt(String(r.nr || '').replace(',', '.'), 10); if (!ser || !(nr >= 0)) continue;
      const id = fl.get(ser + '#' + nr); if (!id) continue;
      const dzs = String(r.dz || '').split(/[\/\-–]/).map(x => parseInt(x, 10)).filter(x => x >= 1 && x <= 31); if (!dzs.length) continue;
      const night = dzs.length > 1; let d = mon + '-' + String(dzs[dzs.length - 1]).padStart(2, '0');
      if (night && dzs[dzs.length - 1] < dzs[0]) { const [y, mm] = mon.split('-').map(Number); const n = new Date(Date.UTC(y, mm, 1)); d = n.toISOString().slice(0, 8) + String(dzs[dzs.length - 1]).padStart(2, '0'); }
      const hh = parseInt(String(r.g1 || '').replace(/[^0-9:.,]/g, '').split(/[:.,]/)[0], 10);
      const man = !(night || !(hh >= 0) || hh < 12);
      (ix[id] = ix[id] || []).push({ d, man, t2: t, ew: 1 }); } }
  L54EW = { sig, ix }; return ix;
}
/* 10.65 MECHANIZM (23.12.2026, dyspozytor: „podpowiedzi z pliku mistrzów”): w kalendarzu PK+PH, w dniu bez wpisu dyspozytora, SZARA podpowiedź
   rodzaju przeglądu z EWIDENCJI NAPRAW (P1 / P2 / PH; PK → P1; „P2+S” → P2). Tylko podpowiedź – NIC nie jest wpisywane do danych (S.pkph bez zmian).
   Dzień jak w liczniku: „4/5” (noc) → drugi dzień. Wagony 120A: numer ewidencji „2118385-7” → 120A-385. Wpis dyspozytora albo Delete w kratce → podpowiedź znika. Nie usuwać. */
let EWH = null;
function ewHintIdx() {
  const E = S.ewid || {}; const sig = Object.entries(E).map(([m, L]) => m + ':' + (L || []).length).join('|') + '#' + (S.fleet || []).length;
  if (EWH && EWH.sig === sig) return EWH.ix;
  const fl = new Map(); for (const f of S.fleet || []) { const m = String(f.id || '').match(/^([A-Za-z0-9]+?)-0*(\d+)$/); if (m) fl.set(m[1].toUpperCase() + '#' + (+m[2]), f.id); }
  const ix = {};
  for (const [mon, L] of Object.entries(E)) { if (!/^\d{4}-\d{2}$/.test(mon)) continue;
    for (const r of L || []) { const rz = String(r.rodz || '').toUpperCase().replace(/\s+/g, ''); const T = [];
      for (const t of rz.split('+')) { const u = t === 'PK' ? 'P1' : t; if (/^(P1|P2|PH)$/.test(u) && !T.includes(u)) T.push(u); } if (!T.length) continue;
      const ser = String(r.ser || '').trim().toUpperCase().replace(/\s+/g, ''); const ns = String(r.nr || '').trim(); const m7 = ns.match(/^\d{3,4}(\d{3})-\d$/);
      const nr = m7 ? +m7[1] : parseInt(ns.replace(',', '.'), 10); if (!ser || !(nr >= 0)) continue;
      const id = fl.get(ser + '#' + nr); if (!id) continue;
      const dzs = String(r.dz || '').split(/[\/\-–]/).map(x => parseInt(x, 10)).filter(x => x >= 1 && x <= 31); if (!dzs.length) continue;
      let d = mon + '-' + String(dzs[dzs.length - 1]).padStart(2, '0');
      if (dzs.length > 1 && dzs[dzs.length - 1] < dzs[0]) { const [y, mm] = mon.split('-').map(Number); const n = new Date(Date.UTC(y, mm, 1)); d = n.toISOString().slice(0, 8) + String(dzs[dzs.length - 1]).padStart(2, '0'); }
      const o = (ix[id] = ix[id] || {}); const c = (o[d] = o[d] || []); for (const t of T) if (!c.includes(t)) c.push(t); } }
  for (const o of Object.values(ix)) for (const k in o) o[k].sort((a, b) => ['P1', 'P2', 'PH'].indexOf(a) - ['P1', 'P2', 'PH'].indexOf(b));
  EWH = { sig, ix }; return ix;
}
const ewHint = (id, d) => { try { const L = (ewHintIdx()[id] || {})[d]; return L && L.length ? L.join('+') : ''; } catch (e) { return ''; } };
function lic54Ew(id, typ) { const L = lic54EwIdx()[id] || []; return L.filter(e => typ === 'P1' ? true : e.t2 === typ).map(e => ({ d: e.d, man: e.man, ew: 1 })); }
/* 10.54: kratka licznika km od PK – górna linia km/limit, dolna „do DD/MM/RRRR” (serie z dniami). Duże, pogrubione, wyraźne.
   Kolory: data czerwona od dnia ostatniego (np. 8. dnia EN57) i później; km czerwone, gdy do limitu zostało ≤ 200 km; obie – gdy oba. Wyłącznik off → pusto. */
function lic54Cell(r, date, av, v, clr) { try {
  /* JEDEN licznik na jednostkę – tylko w kratce DZISIEJSZEGO dnia; o północy (00:01) przechodzi do następnej kratki. Prognoza P1 w przyszłych dniach – jak dotąd. */
  if (!lic54Id(r.id) || v || av !== 'GD' || date !== todayIso()) return ''; /* wyczyszczona kratka (Delete) nie blokuje licznika */
  const st = MECH.status(r.id, 'P1', date); if (!st || !st.last || date < st.last) return '';
  const cy = st.cyc || {}; const pd = d => d ? d.slice(8, 10) + '/' + d.slice(5, 7) + '/' + d.slice(0, 4) : '';
  let a = '', b = '';
  if (cy.km && st.kmLeft != null) { const used = Math.max(0, Math.round(cy.km - st.kmLeft)); const tx = used + '/' + cy.km; /* długie liczby (np. 3390/15000) mniejsze, żeby zawsze mieściły się w kratce */ a = `<span class="l54k${cy.km - used <= 200 ? ' l54r' : ''}"${tx.length > 9 ? ` style="font-size:${tx.length > 10 ? .76 : .84}em"` : ''}>${tx}</span>`; }
  if (cy.dni && st.due) b = `<span class="l54d${date >= st.due ? ' l54r' : ''}">do ${pd(st.due)}</span>`;
  return a || b ? `<div class="l54">${a}${a && b ? '<br>' : ''}${b}</div>` : '';
} catch (e) { return ''; } }
if (!document.getElementById('l54css')) { const st = document.createElement('style'); st.id = 'l54css'; st.textContent = '.l54{line-height:1.15;font-weight:800;text-align:center;white-space:nowrap;max-width:100%;overflow:hidden;margin:0 auto}.l54 .l54k{font-size:1em;color:#0b3d91}.l54 .l54d{font-size:.74em;letter-spacing:-.2px;color:#1f2937}.l54 .l54r{color:#d4001a!important}.sv:has(.s54){white-space:normal;justify-content:center;text-align:center}.s54{font-weight:800;font-size:11px;line-height:1.15;color:#333}.s54 i{font-size:inherit;color:#15803d;font-weight:800}.s54 b{font:900 11px Consolas,"JetBrains Mono",monospace;color:#0b3d91}.s54 em{font-style:normal;white-space:nowrap;color:#1f2937}.s54 .l54r{color:#d4001a!important}'; (document.head || document.documentElement).append(st); }
/* 10.54: domyślna treść Uwag w PK+PH – cykle przeglądów jednostki (P1, P2, PH) + wyłączenie UTK */
if (!document.getElementById('pkuwcss')) { const st = document.createElement('style'); st.id = 'pkuwcss'; st.textContent = '.pkuwc{text-align:left;white-space:normal;overflow-wrap:anywhere;font-size:.92em;line-height:1.25} .gridwrap.ss.ssrs th[data-hc]{box-shadow:inset -4px 0 0 #2b6cb0} /* 10.54: kreska między wierszami w kolumnach Pojazd i Lokalizacja (przyklejone kolumny zakrywały linię, np. SA133-029/030, SA137-002/006) – ten sam kolor co reszta */ :where(.grid.ss tbody tr.pkr) td.fz{box-shadow:inset 0 -1px 0 #a9b2be} /* 10.54: wszystkie wiersze PK+PH tej samej wysokości (EZT, SA, hybrydy, wagony) – cykle w Uwagach mają max 3 linie */ .grid.ss tbody tr.pkr:not(.pk120l) > td{height:3.5em!important} /* 10.54: napis WAGONY ROWEROWE 120A cały (bez …) i wyśrodkowany */ .grid.ss tbody tr.pk120l td.pk120c{white-space:normal!important;text-align:center!important;text-overflow:clip!important;overflow:hidden!important} .grid.ss tbody tr.pk120l td.pk120c .pk120t{display:inline-block;white-space:normal;text-overflow:clip;line-height:1.2;text-align:center}'; (document.head || document.documentElement).append(st); }
function pkUwDef(f) { const L = []; /* 10.76 MECHANIZM (dyspozytor 27.12.2026, IMG_8259: „POJAZD WYŁĄCZONY DECYZJĄ UTK… usuń… tu tylko ma być to” – co się dzieje z pojazdem wpisuje się w Sytuacji taborowej): Uwagi PK+PH = tylko cykle P1 / P2 / PH. Nie usuwać. */
  let c = {}; try { c = MECH.cycle(f) || {}; } catch (e) { } for (const t of ['P1', 'P2', 'PH']) if (c[t] && c[t].opis) L.push(t + ': ' + c[t].opis); return L; }
function pkLegendDlg() {
  const seen = new Map(); for (const f of S.fleet) { const c = MECH.cycle(f); const key = JSON.stringify(c); if (!Object.keys(c).length) continue; if (!seen.has(key)) seen.set(key, { c, ids: [] }); seen.get(key).ids.push(f.id); }
  const one = (t, x) => { if (!x) return '<td class="muted">—</td>'; const km = x.km ? `${NF0.format(x.km)} km${x.twardy ? ' <b>twardo</b> (ani km więcej)' : x.kmTol ? ` <span class="tl">±${x.kmTol}% → do ${NF0.format(Math.round(x.km * (1 + x.kmTol / 100)))} km</span>` : ' (bez tolerancji)'}` : ''; const dn = x.mies ? `${x.mies} miesiące kalendarzowe <span class="tl">(równo, np. 19.01 → do 19.04)</span>` : x.dni ? `${x.dni} dni${x.tolH ? ` <span class="tl">+${x.tolH} h</span>` : ''}${x.tolDni ? ` <span class="tl">+${x.tolDni} dni</span>` : ''}` : ''; const dn2 = x.mies && x.tolDni ? dn + ` <span class="tl">+${x.tolDni} dni</span>` : dn; return `<td>${[km, dn2].filter(Boolean).join('<br><i>albo</i> ')}${km && dn2 ? '<br><i>– co pierwsze</i>' : ''}</td>`; }; /* 10.44: SA133-004/005 – P1 co 10 dni, P2 30 000 km ±10% albo równe 3 miesiące (wiersz tworzy się sam z cyklu) */
  const rows = [...seen.values()].map(({ c, ids }) => `<tr><td class="ids">${ids.map(esc).join(', ')}</td>${one('P1', c.P1)}${one('P2', c.P2)}${one('PH', c.PH)}</tr>`).join('');
  const body = h('div', { class: 'pkleg', html: `
<h3>1. Kolory w kalendarzu (przycisk 🚦 Licznik przeglądów: WŁ.)</h3>
<table class="lgt"><tr><td class="c ok">🟢</td><td><b>Dobrze</b> – przegląd ważny, daleko do granicy.</td></tr>
<tr><td class="c warn">🟡</td><td><b>Zbliża się termin</b> – ponad 85% km albo dni, albo dziś ostatni dzień. Zaplanuj zjazd.</td></tr>
<tr><td class="c err">🔴</td><td><b>Jedzie na tolerancji – GRANICA KRYTYCZNA.</b> Minęła zwykła granica (km albo dni / godzina), pojazd jedzie już na zapasie. Zjazd jak najszybciej.</td></tr>
<tr><td class="c err">🔴 !</td><td><b>ZALEGŁY</b> – przekroczona także tolerancja. Pojazd nie powinien jechać.</td></tr></table>
<h3>2. Co wpisujesz w dniu (tylko to!)</h3>
<table class="lgt"><tr><td class="c"><b>P1</b> lub <b>PK</b></td><td>mały przegląd zrobiony tego dnia (Alt+1)</td></tr>
<tr><td class="c"><b>P2</b></td><td>duży przegląd (Alt+2) – liczy się też jako P1</td></tr>
<tr><td class="c"><b>PH</b></td><td>próba hamulca (Alt+H) – P1 i P2 też ją obejmują</td></tr>
<tr><td class="c"><b>PK 9:30</b></td><td>przegląd z godziną – program poda „ważny do … godz.” (ważne przy tolerancji 12 h)</td></tr>
<tr><td class="c"><b>CH</b> / <b>X</b> / <b>GD</b></td><td>Chojnice / wyłączony / powrót do Gdyni (Alt+C, Alt+X)</td></tr>
<tr><td class="c"><b>412 km</b></td><td>poprawka km w tym dniu (samo 412 = km od PK)</td></tr></table>
<h3>3. Jak liczy program</h3>
<ul><li>Przegląd wypada po <b>km ALBO dniach – co pierwsze</b>.</li><li>Liczy zawsze od <b>ostatniego wpisanego</b> przeglądu – wpiszesz później, prognoza sama się przesunie.</li><li>„<b>4/6 dni</b>” = 4 dni od przeglądu z 6. „<b>2 100/3 600</b>” = km od przeglądu / granica (km z Pracy taborowej).</li><li><b>P1?</b> w ramce = prognoza, kiedy wypada następny. <b>P1!</b> = termin minął.</li><li>Najedź myszą na dzień – zobaczysz wszystko: P1, P2, PH, granice, tolerancje.</li></ul>
<h3>4. Cykle przeglądów i tolerancje (zmiana: ⚙ Cykle przeglądów)</h3>
<table class="lgc"><tr><th>Pojazdy</th><th>P1 (PK)</th><th>P2</th><th>PH (hamulec)</th></tr>${rows}</table>
<p class="muted">Tolerancja = zapas ponad granicę. Jazda na tolerancji = 🔴. Szczegóły: 📖 Samouczek → „CYKL PRZEGLĄDÓW krok po kroku”.</p>` });
  modal('📘 LEGENDA PK+PH – kolory, wpisy, cykle przeglądów', body, null, { w: 'min(1100px,96vw)' });
}
document.addEventListener('mousedown', e => { const b = e.target.closest && e.target.closest('[data-act="pk-addveh"]'); if (!b) return; e.preventDefault(); e.stopImmediatePropagation(); fleetAddVeh(); }, true);
document.addEventListener('mousedown', e => { const b = e.target.closest && e.target.closest('[data-act="pkleg"]'); if (!b) return; e.preventDefault(); e.stopImmediatePropagation(); pkLegendDlg(); }, true);
function cykleDlg() {
  if (typeof LIVE !== 'undefined' && LIVE.mode === 'view') { liveRoWarn(); return; }
  for (const x of $$('.cykov')) x.remove();
  const keys = [...new Set(S.fleet.map(f => f.cyk))].filter(k => CYKLE[k] || (S.settings.cykle || {})[k]);
  const work = JSON.parse(JSON.stringify(S.settings.cykle || {}));
  const val = (k, t, f) => { const o = work[k] && work[k][t]; if (o && f in o) return o[f]; const d = CYKLE[k] && CYKLE[k][t]; return d ? d[f] : undefined; };
  const set = (k, t, f, v) => { work[k] = work[k] || {}; work[k][t] = work[k][t] || {}; work[k][t][f] = v; };
  const F = [['P1', 'km', 'P1 km'], ['P1', 'kmTol', 'tol. %'], ['P1', 'dni', 'P1 dni'], ['P1', 'tolH', 'tol. h'], ['P1', 'twardy', 'twardy'], ['P2', 'km', 'P2 km'], ['P2', 'kmTol', 'tol. %'], ['P2', 'dni', 'P2 dni'], ['P2', 'tolDni', 'tol. dni'], ['PH', 'dni', 'PH dni']];
  const box = h('div', { class: 'uidlg cykdlg', tabindex: '-1' }); const ov = h('div', { class: 'uiov cykov' }, box); const close = () => ov.remove();
  ov.addEventListener('keydown', e => { e.stopPropagation(); if (e.key === 'Escape') close(); });
  ov.addEventListener('mousedown', e => { if (e.target === ov) close(); });
  const tb = h('table', { class: 'tbl cyktbl' }, h('tr', {}, h('th', {}, 'Seria / cykl'), ...F.map(([, , t]) => h('th', {}, t))));
  for (const k of keys) {
    const ids = S.fleet.filter(f => f.cyk === k).map(f => f.id.replace(/^.*-/, '')).join(', ');
    tb.append(h('tr', {}, h('td', { title: 'Pojazdy: ' + ids }, h('b', {}, k), h('div', { class: 'small muted' }, ids)), ...F.map(([t, f]) => {
      const v = val(k, t, f);
      if (f === 'twardy') { const cb = h('input', { type: 'checkbox' }); cb.checked = !!v; cb.onchange = () => set(k, t, f, cb.checked); return h('td', { class: 'c', title: 'Limit twardy: ani km więcej (bez tolerancji)' }, cb); }
      const inp = h('input', { class: 'inp', type: 'number', min: '0', step: f === 'kmTol' ? '1' : f === 'km' ? '100' : '1', value: v == null ? '' : String(v), placeholder: '—' });
      inp.onchange = () => set(k, t, f, inp.value === '' ? null : Math.max(0, +inp.value));
      return h('td', {}, inp);
    })));
  }
  box.append(h('h3', {}, 'Cykle przeglądów – wszystkie pojazdy'),
    h('div', { class: 'uimsg' }, 'Puste pole = ten warunek nie obowiązuje. Przegląd wypada, gdy pierwszy z warunków (km albo dni) się skończy. Zmiany od razu przeliczają prognozę w PK+PH. Wpisy wykonanych przeglądów robisz w kalendarzu PK+PH (P1 / P2 / PH w dniu wykonania).'),
    h('div', { class: 'cykwrap' }, tb),
    h('div', { class: 'uibtn' },
      h('button', { class: 'btn', onclick: async () => { if (!(await uiConfirm('Przywrócić domyślne cykle (z arkusza przeglądów)?'))) return; delete S.settings.cykle; MECH.invalidate(); save(); close(); settRefresh(); toast('Przywrócono domyślne cykle przeglądów', 'ok'); } }, 'Domyślne'),
      h('button', { class: 'btn', onclick: close }, 'Anuluj'),
      h('button', { class: 'btn pri', onclick: () => { const before = JSON.stringify(S.settings.cykle || null); S.settings.cykle = work; const after = JSON.stringify(work); MECH.invalidate(); save(); close(); settRefresh();
        undoStack.push({ label: 'Cykle przeglądów', custom: true, undo: () => { const v = JSON.parse(before); if (v) S.settings.cykle = v; else delete S.settings.cykle; MECH.invalidate(); save(); settRefresh(); }, redo: () => { S.settings.cykle = JSON.parse(after); MECH.invalidate(); save(); settRefresh(); } }); redoStack.length = 0;
        logChange('Cykle przeglądów'); toast('Zapisano cykle przeglądów – prognoza przeliczona (Ctrl+Z cofa)', 'ok'); } }, 'Zapisz')));
  document.body.append(ov); setTimeout(() => { const i = box.querySelector('input.inp'); if (i) i.focus(); }, 0);
}
document.addEventListener('mousedown', e => { const b = e.target.closest && e.target.closest('[data-act="pk-more"]'); if (!b) return; e.preventDefault(); e.stopImmediatePropagation(); const r = b.getBoundingClientRect(); const s = SimpleSheet.active; const ak = k => () => { const x = SimpleSheet.active; if (x && x.cfg.altKeys && x.cfg.altKeys[k]) { x.cfg.altKeys[k](x); } };
  showContext(r.left, r.bottom + 4, [{ t: '⚙ Cykle przeglądów (co ile km / dni)', k: '', f: () => cykleDlg() }, { t: '🛤 Km od PK – zestawienie', k: '', f: () => kmpkDlg(null) }, { sep: 1 }, { t: 'Wpisz przeglądy z prognozy (zaznaczone dni)', k: 'Alt+P', f: ak('p') }, { t: 'Oznacz: pojazd w Chojnicach (CH)', k: 'Alt+C', f: ak('c') }, { t: 'Oznacz: pojazd wyłączony (X)', k: 'Alt+X', f: ak('x') }]); }, true);
/* PK+PH: automatyczne wyliczanie km i prognoz – domyślnie WYŁĄCZONE (stała zasada); wpisy przeglądów P1/P2/PH zawsze zostają */
const pkCyOn = () => !!(S.settings && S.settings.pkCyc); /* nowy licznik przeglądów w kalendarzu (dni x/y · km x/y, kolory) – domyślnie WYŁ. */
document.addEventListener('mousedown', e => { const b = e.target.closest && e.target.closest('[data-act="pkcyc"]'); if (!b) return; e.preventDefault(); e.stopImmediatePropagation(); S.settings = S.settings || {}; if (pkCyOn()) delete S.settings.pkCyc; else S.settings.pkCyc = true; MECH.invalidate(); save(); renderAll(); toast(pkCyOn() ? 'Licznik przeglądów w kalendarzu – WŁĄCZONY' : 'Licznik przeglądów w kalendarzu – WYŁĄCZONY (widok jak wcześniej)', 'ok'); }, true);
/* 10.54 LICZNIK KM OD PK (dyspozytor, 21.12.2026) – ZA WYŁĄCZNIKIEM S.settings.lic54 (Ustawienia), domyślnie WYŁĄCZONY.
   Wyłączony = PK+PH i Praca liczą i wyglądają 1:1 jak 10.53/10.54. Jednostki: EN57 (wszystkie), EN57AP, EN57ALd, 36WEhb-005…008, SA133-029…031, SA136-013…019.
   km z Pracy pociąg po pociągu (+ zjazdy do GP / Cisowej), każda jednostka składu dostaje km każdego pociągu, którym jedzie.
   ZASADA KOLEJOWA: w jednym pociągu max 3 jednostki (3 EZT albo 3 autobusy szynowe) – każda ma własny licznik. Wpis P1 (PK) / P2 w PK+PH zeruje licznik. */
const LIC54_RE = /^(EN57(AP|ALd)?-\d+|36WEhb-00[5-8]|SA133-0(29|3[01])|SA136-01[3-9])$/;
const lic54On = () => !!(S.settings && S.settings.lic54);
const lic54Id = id => lic54On() && id != null && LIC54_RE.test(String(id));
const pkAuto = id => (id != null && /^(SA\d|120A-)/i.test(String(id))) || !!(S.settings && S.settings.pkAuto) || lic54Id(id); /* autobusy szynowe SA – liczone zawsze */
document.addEventListener('mousedown', e => { const b = e.target.closest && e.target.closest('[data-act="pkauto"]'); if (!b) return; e.preventDefault(); e.stopImmediatePropagation(); S.settings = S.settings || {}; S.settings.pkAuto = !pkAuto(); if (!S.settings.pkAuto) delete S.settings.pkAuto; MECH._st = {}; if (MECH._fc) MECH._fc = {}; save(); renderAll(); toast(pkAuto() ? 'Wyliczanie km i prognoz – WŁĄCZONE' : 'Wyliczanie km i prognoz – WYŁĄCZONE dla EZT i hybryd (autobusy szynowe SA liczone zawsze)', 'ok'); }, true);
document.addEventListener('mousedown', e => { const b = e.target.closest && e.target.closest('[data-act="cyk"],[data-act="kmz"]'); if (!b) return; e.preventDefault(); e.stopImmediatePropagation(); if (b.dataset.act === 'kmz') kmpkDlg(null); else cykleDlg(); }, true);

/* ====================== PALIWO – SZACOWANY STAN ZBIORNIKA (SA, 36WEhb) ======================
   Od ostatniego tankowania (zakładamy: do pełna) odejmujemy spalanie z km w obiegach Pracy.
   Pojemność i spalanie – wartości przybliżone, do ustawienia w oknie „Zbiorniki i spalanie”. */
const FUEL_DEF = { SA133: { tank: 800, use: 50 }, SA136: { tank: 800, use: 50 }, SA137: { tank: 1000, use: 75 }, SA138: { tank: 1000, use: 75 }, '36WEhb': { tank: 1200, use: 45 } };
function fuelCfg(id) {
  const ser = vSeries(id); const b = FUEL_DEF[ser] || { tank: 800, use: 55 }; const o = (S.settings.fuelCfg || {})[ser] || {};
  return { ser, tank: +o.tank || b.tank, use: +o.use || b.use, res: S.settings.fuelRes != null ? +S.settings.fuelRes : 20 };
}
function fuelState(id) {
  MECH.dayCheck(); const ck = '_fu' + id; if (MECH._st[ck]) return MECH._st[ck];
  const c = fuelCfg(id); const t0 = todayIso(); const U = fleetUsage().get(id) || {};
  const refs = (S.fuel || []).filter(r => r.veh && +r.l > 0 && r.date <= t0 && (r.veh === id || fuelVehIds(r.veh).includes(id))).sort((a, b) => (a.date + (a.time || '')).localeCompare(b.date + (b.time || '')));
  const ref = refs[refs.length - 1];
  if (!ref) return (MECH._st[ck] = { ...c, unk: true });
  const t = tmin(ref.time); const rd = t != null && t < 120 ? addDays(ref.date, -1) : ref.date; // doba obiegowa tankowania
  let km = 0; for (const [d, x] of Object.entries(U)) if (d > rd && d < t0) km += x.km || 0;
  const resL = c.tank * c.res / 100; let lvl = Math.max(0, c.tank - km * c.use / 100); const now = lvl;
  let need = null, late = false;
  for (let i = 0; i < 45; i++) {
    const d = addDays(t0, i); const kd = d > rd ? (U[d] && U[d].km) || 0 : 0; if (!kd) continue;
    const after = lvl - kd * c.use / 100;
    if (after < resL) { need = d; late = lvl < resL; break; }
    lvl = after;
  }
  return (MECH._st[ck] = { ...c, ref, km: Math.round(km), lvl: Math.round(now), pct: Math.round(now / c.tank * 100), kmLeft: Math.max(0, Math.round((now - resL) / c.use * 100)), need, late });
}
function settRefresh() { if (S.view === 'grid') renderSheet(); else renderAll(); }
function fuelCfgDlg() {
  if (typeof LIVE !== 'undefined' && LIVE.mode === 'view') { liveRoWarn(); return 0; } 
  for (const x of $$('.fcfgov')) x.remove();
  const sers = [...new Set(S.fleet.filter(f => isFuelVeh(f.id)).map(f => vSeries(f.id)))];
  const work = JSON.parse(JSON.stringify(S.settings.fuelCfg || {}));
  const box = h('div', { class: 'uidlg cykdlg', tabindex: '-1' }); const ov = h('div', { class: 'uiov fcfgov' }, box); const close = () => ov.remove();
  ov.addEventListener('keydown', e => { e.stopPropagation(); if (e.key === 'Escape') close(); });
  ov.addEventListener('mousedown', e => { if (e.target === ov) close(); });
  const res = h('input', { class: 'inp', type: 'number', min: '0', max: '90', value: String(S.settings.fuelRes != null ? S.settings.fuelRes : 20) });
  const tb = h('table', { class: 'tbl cyktbl' }, h('tr', {}, h('th', {}, 'Seria'), h('th', {}, 'Zbiornik [L]'), h('th', {}, 'Spalanie [L/100 km]')));
  for (const s of sers) {
    const c = fuelCfg(S.fleet.find(f => vSeries(f.id) === s).id);
    const mk = (k, v) => { const i = h('input', { class: 'inp', type: 'number', min: '1', value: String(v) }); i.onchange = () => { (work[s] ||= {})[k] = +i.value || null; }; return h('td', {}, i); };
    tb.append(h('tr', {}, h('td', {}, h('b', {}, s)), mk('tank', c.tank), mk('use', c.use)));
  }
  box.append(h('h3', {}, 'Paliwo – zbiorniki i spalanie'),
    h('div', { class: 'uimsg' }, 'Wartości domyślne są przybliżone – wpisz rzeczywiste. Program zakłada tankowanie do pełna i odejmuje spalanie z km w obiegach Pracy. Ostrzega, gdy w dniu kursowania stan spadnie poniżej rezerwy.'),
    h('div', { class: 'cykwrap' }, tb), h('label', { class: 'uimsg' }, 'Rezerwa [% zbiornika]: ', res),
    h('div', { class: 'uibtn' }, h('button', { class: 'btn', onclick: close }, 'Anuluj'),
      h('button', { class: 'btn pri', onclick: () => { S.settings.fuelCfg = work; S.settings.fuelRes = Math.max(0, Math.min(90, +res.value || 0)); MECH.invalidate(); save(); close(); settRefresh(); logChange('Paliwo: zbiorniki i spalanie'); toast('Zapisano ustawienia paliwa', 'ok'); } }, 'Zapisz')));
  document.body.append(ov); setTimeout(() => { const i = box.querySelector('input.inp'); if (i) i.focus(); }, 0);
}
function fuelPanelHtml() {
  const L = S.fleet.filter(f => isFuelVeh(f.id) && MECH.avail(f.id, todayIso()) !== 'UTK').map(f => ({ id: f.id, s: fuelState(f.id) }));
  L.sort((a, b) => (!!a.s.unk - !!b.s.unk) || ((a.s.need || '9').localeCompare(b.s.need || '9')) || ((a.s.pct ?? 999) - (b.s.pct ?? 999)));
  return `<h3 class="sec">Stan paliwa – szacunek <button class="btn sm" data-act="fcfg" title="Pojemność zbiorników, spalanie, rezerwa">⚙</button></h3>` + L.map(({ id, s }) => {
    if (s.unk) return `<div class="fuelst unk" title="Brak tankowania w arkuszu PALIWO – wpisz tankowanie, żeby liczyć stan"><span>${esc(id)}</span><em></em><b>?</b></div>`;
    const cls = s.late ? 'err' : s.need && daysBetween(todayIso(), s.need) <= 1 ? 'warn' : s.pct < 40 ? 'mid' : 'ok';
    return `<div class="fuelst ${cls}" title="${esc(id)}: ok. ${NF0.format(s.lvl)} L z ${NF0.format(s.tank)} L (${s.pct}%)\nOstatnie tankowanie: ${esc(plDate(s.ref.date))} ${esc(s.ref.time || '')} · ${NF0.format(+s.ref.l)} L · potem ${NF0.format(s.km)} km\nZasięg do rezerwy: ok. ${NF0.format(s.kmLeft)} km${s.need ? '\nTankować najpóźniej przed wyjazdem ' + plDate(s.need) : ''}"><span>${esc(id)}</span><em><i style="width:${Math.max(2, Math.min(100, s.pct))}%"></i></em><b>${s.pct}%</b>${s.need ? `<small>${s.late ? 'TANKOWAĆ!' : 'do ' + plDate(s.need).slice(0, 5)}</small>` : ''}</div>`;
  }).join('');
}
document.addEventListener('mousedown', e => { const b = e.target.closest && e.target.closest('[data-act="fcfg"]'); if (!b) return; e.preventDefault(); e.stopImmediatePropagation(); fuelCfgDlg(); }, true);

/* ====================== KM PO PK – kilometry od przeglądu kontrolnego (liczone z obiegów) ======================
   Pojazdy rozliczane wyłącznie wg km: wszystkie EZT, hybrydy 36WEhb, SA133-029…031, SA136-013…019.
   Dzień PK (P1) = przegląd po zjeździe w tym dniu → od następnego dnia licznik od 0.
   Kilometry dnia = suma km kursów, w których pojazd jest wpisany w Pracy (dni przyszłe = plan).
   Korekta: wpisana liczba w dniu = stan „km od PK” na koniec tego dnia (np. odczyt z pojazdu). */
const KMPK_SA = ['SA133-029', 'SA133-030', 'SA133-031', 'SA136-013', 'SA136-014', 'SA136-015', 'SA136-016', 'SA136-017', 'SA136-018', 'SA136-019'];
const kmpkVeh = f => !!f && (isElecVeh(f.id) || /^36WE/i.test(f.id) || /^36WE/i.test(f.ser || '') || KMPK_SA.includes(f.id));
const kmpkRows = () => fleetSorted().filter(kmpkVeh);
const kmpkGrp = f => isElecVeh(f.id) ? 'EZT' : /^36WE/i.test(f.id + (f.ser || '')) ? 'hybrydy 36WEhb' : 'szynobusy SA';
function kmpkHasPK(v) { return String(v || '').toUpperCase().split('+').some(t => /^(P1|PK)$/.test(t.trim())); }
function kmpkSetPK(id, d, on) {
  const m = d.slice(0, 7), day = +d.slice(8); S.pkph = S.pkph || {}; const M = S.pkph[m] = S.pkph[m] || {}; const row = M[id] = M[id] || {};
  const parts = String(row[day] || '').split('+').map(t => t.trim()).filter(t => t && !/^(P1|PK)$/i.test(t));
  if (on) parts.unshift('P1'); if (parts.length) row[day] = parts.join('+'); else delete row[day];
  if (!Object.keys(row).length) delete M[id];
}
/* DOPISEK KM W PRACY (każda Praca D/C, każdy miesiąc i rok): „2233-0 km”, „SA133-029 - 120 km”, „2233 0 kilometrów”
   = km od PK na początku tego kursu. Stan na koniec dnia = wpisana liczba + km tego i dalszych kursów pojazdu w tym dniu.
   Liczone na żywo z tekstu komórek (usunięcie dopisku = program liczy sam). Ręczny wpis w „stan na koniec dnia” / PK+PH ma pierwszeństwo. */
const KMN_RE = /(?:^|[-–:\s(])\s*(\d{1,3}(?:[ \u00a0]\d{3})+|\d+)\s*(?:km|kilometr[a-ząęóśźżćń]*)(?![a-ząęóśźżćń])/i;
function kmNoteFor(v, vid) {
  const s = String(v || ''); const m = KMN_RE.exec(s); if (!m) return null;
  const toks = vehTokens(s); const ids = [...new Set(toks.map(t => resolveVeh2(t) || t))]; if (!ids.includes(vid)) return null;
  if (ids.length > 1) { const up = s.toUpperCase(); let best = null, bi = -1; for (const t of toks) { const k = up.lastIndexOf(t, m.index); if (k > bi) { bi = k; best = resolveVeh2(t) || t; } } if (best !== vid) return null; } /* skład: dopisek dotyczy pojazdu tuż przed nim */
  const n = +m[1].replace(/[ \u00a0]/g, ''); return isFinite(n) ? n : null;
}
function kmpkPracaMarks() {
  const U = fleetUsage(); if (U.__kmM) return U.__kmM; const M = new Map();
  for (const [vid, days] of U) for (const [d, x] of Object.entries(days)) { const rows = x.rows || [];
    for (let i = rows.length - 1; i >= 0; i--) { const n = kmNoteFor(rows[i].v, vid); if (n == null) continue; let end = n; for (let j = i; j < rows.length; j++) end += (+rows[j].r.km || 0); if (!M.has(vid)) M.set(vid, {}); M.get(vid)[d] = Math.round(end); break; } }
  try { Object.defineProperty(U, '__kmM', { value: M, configurable: true }); } catch (e) { }
  return M;
}
/* korekty km od PK pojazdu: z dopisków w Pracy + ręczne (ręczne wygrywają) */
function kmpkC(id) { let M = null; try { M = kmpkPracaMarks().get(id); } catch (e) { } const C = S.kmpk && S.kmpk[id]; if (!M) return C || null; return C ? { ...M, ...C } : M; }
function kmpkSetCorr(id, d, n) { S.kmpk = S.kmpk || {}; const C = S.kmpk[id] = S.kmpk[id] || {}; if (n == null) delete C[d]; else C[d] = n; if (!Object.keys(C).length) delete S.kmpk[id]; }
/* przebieg dzień po dniu: { d: {used, kmD, pk, corr, obs} } */
function kmpkSeries(id, days) {
  const f = MECH.veh(id); const cyc = MECH.cycle(f).P1 || {}; const out = {};
  const st = cyc.km ? MECH.status(id, 'P1', addDays(days[0], -1)) : null;
  let used = st && st.kmLeft != null ? cyc.km - st.kmLeft : null;
  const R = new Set(MECH.events(id, 'P1').map(e => e.d)); const C = kmpkC(id) || {}; const U = fleetUsage().get(id) || {};
  for (const d of days) {
    const u = U[d]; const kmD = (u && u.km) || 0;
    if (used != null) used += kmD;
    const corr = C[d] != null; if (corr) used = +C[d];
    out[d] = { used, kmD, pk: R.has(d), corr, obs: u ? [...u.obiegi] : [] };
    if (R.has(d)) used = 0;
  }
  return out;
}
/* PK+PH: „⚠ N na tolerancji” – klik przechodzi do kolejnego pojazdu w dniu dzisiejszym */
document.addEventListener('mousedown', e => { const b = e.target.closest && e.target.closest('[data-act="pktol"]'); if (!b) return; e.preventDefault(); e.stopImmediatePropagation();
  const ids = String(b.dataset.ids || '').split(',').filter(Boolean); if (!ids.length) return; const sh = XA.sh(); if (!sh) return;
  window.PKTOL_I = ((window.PKTOL_I ?? -1) + 1) % ids.length; const id = ids[window.PKTOL_I];
  const ri = sh.rows.findIndex(r => r.id === id); let ci = sh.cols.findIndex(c => c.date === todayIso()); if (ci < 0) ci = sh.cols.findIndex(c => c.date); if (ri < 0) return;
  sh.setSel(ri, ci); try { const td = sh.tds && sh.tds[ri] && sh.tds[ri][ci]; if (td) td.scrollIntoView({ block: 'center', inline: 'center' }); } catch (x) { }
  toast(`${id} – na tolerancji (${window.PKTOL_I + 1} z ${ids.length})`, 'warn'); }, true);
function pkCycLine(r, d, kmP1) {
  let best = null; const all = [];
  for (const t of ['P1', 'P2', 'PH']) {
    const st = MECH.status(r.id, t, d); if (!st || !st.last || !st.cyc) continue; const cy = st.cyc;
    const dd = daysBetween(st.last, d); let used = cy.km && st.kmLeft != null ? cy.km - st.kmLeft : null; if (t === 'P1' && kmP1 != null) used = kmP1;
    const limK = cy.km ? cy.km * (1 + (cy.twardy ? 0 : (cy.kmTol || 0) / 100)) : 0, limD = cy.dni ? cy.dni + (cy.tolDni || 0) + (cy.tolH || 0) / 24 : 0;
    const pK = used != null && cy.km ? used / cy.km : 0, pD = cy.dni ? dd / cy.dni : 0, pct = Math.max(pK, pD);
    const over = !!((used != null && limK && used > limK) || (st.lv === 'err' && limD && dd > cy.dni)); /* ponad tolerancję – zaległy */
    const nowT = plParts(new Date()), nowS = `${todayIso()}T${pad(nowT.h)}:${pad(nowT.mi)}`; /* 10.44: czas polski */
    const inTol = (used != null && cy.km && used > cy.km) || (cy.dni && dd > cy.dni) || (st.base && d === todayIso() && nowS > st.base); /* jedzie na tolerancji – granica krytyczna */
    const lv = over || inTol ? 'err' : pct >= .85 ? 'warn' : 'ok';
    const l1 = `${t}${cy.dni ? ` · ${dd}/${cy.dni} dni` : ''}`, l2 = used != null && cy.km ? kmFrac(used, cy) : '', txt = l1 + (l2 ? ' · ' + l2 : '');
    const o = { t, dd, l1: over ? '! ' + l1 : l1, l2, u: st.until, ov: over, tl: inTol && !over, pct, rk: lv === 'err' ? 2 : lv === 'warn' ? 1 : 0, lv, txt, cy }; all.push(o); if (!best || o.rk > best.rk || (o.rk === best.rk && o.rk > 0 && o.pct > best.pct)) best = o; /* domyślnie P1; P2 / PH gdy są pilniejsze (żółte / czerwone) */
  }
  if (!best || (best.dd === 0 && !(best.pct > 0))) return null;
  return { lv: best.lv, html: `<span class="kmh cyl ${best.lv}">${esc(best.l1)}${best.l2 ? '<br>' + esc(best.l2) : ''}</span>`, title: all.map(o => `${o.lv === 'err' ? '🔴' : o.lv === 'warn' ? '🟡' : '🟢'} ${o.txt}${o.ov ? ' – PO TOLERANCJI, zaległy' : o.tl ? ' – JEDZIE NA TOLERANCJI' : ''}${o.u ? ' · ważny najpóźniej ' + o.u : ''}${kmTolTxt(o.cy)}${o.cy.dni ? (o.cy.tolDni ? ` · dni +${o.cy.tolDni}` : '') + (o.cy.tolH ? ` · +${o.cy.tolH} h` : '') : ''}`).join('\n') };
}
function kmFrac(used, cyc) { /* „1 535/1 700”; po przekroczeniu 1 700 – granica z tolerancją: „1 750/1 870 tol.” */
  if (!cyc || !cyc.km) return NF0.format(Math.round(used));
  const lim = Math.round(cyc.km * (1 + (cyc.twardy ? 0 : (cyc.kmTol || 0) / 100)));
  return used > cyc.km && lim > cyc.km ? `${NF0.format(Math.round(used))}/${NF0.format(lim)} tol.` : `${NF0.format(Math.round(used))}/${NF0.format(cyc.km)}`;
}
const kmTolTxt = cyc => { if (!cyc || !cyc.km) return ''; const lim = Math.round(cyc.km * (1 + (cyc.twardy ? 0 : (cyc.kmTol || 0) / 100))); return ` · granica ${NF0.format(cyc.km)} km${lim > cyc.km ? ', z tolerancją ' + NF0.format(lim) + ' km' : ' (twarda)'}`; };
function kmpkLevel(used, cyc) {
  if (used == null || !cyc || !cyc.km) return '';
  const lim = cyc.km * (1 + (cyc.twardy ? 0 : (cyc.kmTol || 0) / 100));
  return used > lim ? 'kerr' : used > cyc.km ? 'kwarn' : used > cyc.km * .85 ? 'knear' : 'kok';
}

/* ---------- KM OD PK: podsumowanie i zestawienie (w arkuszu PK+PH) ---------- */
function kmpkNow(id, at) {
  const f = MECH.veh(id); const cyc = (MECH.cycle(f) || {}).P1 || {}; const st = MECH.status(id, 'P1', at);
  const used = cyc.km && st && st.kmLeft != null ? cyc.km - st.kmLeft : null;
  const U = fleetUsage().get(id) || {}; let k7 = 0, n7 = 0; for (let i = 0; i < 7; i++) { const d = addDays(at, -i); const x = U[d]; if (x && x.km) { k7 += x.km; n7++; } }
  let kp = 0, np = 0; for (let i = 1; i <= 14; i++) { const x = U[addDays(at, i)]; if (x && x.km) { kp += x.km; np++; } }
  const avg = n7 ? k7 / 7 : kp / 14; const lim = cyc.km ? cyc.km * (1 + (cyc.twardy ? 0 : (cyc.kmTol || 0) / 100)) : null;
  return { f, cyc, st, used, lim, pct: used != null && cyc.km ? used / cyc.km : null, lvl: kmpkLevel(used, cyc), avg, k7, kp, last: st && st.last, due: st && st.due, dniTo: st && st.dniLeft != null ? addDays(at, st.dniLeft) : null };
}
function kmpkSumHtml(at) {
  const n = { kerr: 0, kwarn: 0, knear: 0, brak: 0 }; for (const f of S.fleet.filter(kmpkVeh)) { const x = kmpkNow(f.id, at); if (x.used == null) n.brak++; else if (n[x.lvl] != null) n[x.lvl]++; }
  return `<span class="kmsum" title="Kilometry od PK (EZT, hybrydy 36WEhb, SA133-029…031, SA136-013…019) – stan na ${plDate(at)}">km od PK: <b class="kerr">${n.kerr}</b> po limicie · <b class="kwarn">${n.kwarn}</b> w tolerancji · <b class="knear">${n.knear}</b> blisko${n.brak ? ` · <b class="kidle">${n.brak}</b> bez daty PK` : ''}</span>`;
}
function kmpkDlg(focusId, at) {
  at = at || todayIso(); for (const x of $$('.kmzov')) x.remove();
  const grpOf = f => kmpkGrp(f); const L = S.fleet.filter(kmpkVeh).map(f => ({ id: f.id, g: grpOf(f), ...kmpkNow(f.id, at) }));
  let sortK = 'pct', grp = '', open = focusId || null;
  const box = h('div', { class: 'uidlg cykdlg kmzdlg', tabindex: '-1' }); const ov = h('div', { class: 'uiov cykov kmzov' }, box); const close = () => ov.remove();
  ov.addEventListener('keydown', e => { e.stopPropagation(); if (e.key === 'Escape') close(); });
  ov.addEventListener('mousedown', e => { if (e.target === ov) close(); });
  const fmt = n => n == null ? '—' : NF0.format(Math.round(n));
  const hist = id => {
    const ev = MECH.events(id, 'P1').map(e => e.d).filter((d, i, A) => A.indexOf(d) === i).sort(); const rows = [];
    for (let i = ev.length - 1; i >= 0 && rows.length < 8; i--) { const d = ev[i], nx = ev[i + 1];
      if (d > at) { rows.push(`<tr class="kzfut"><td>${plDate(d)} <span class="small muted">(zaplanowane)</span></td><td>—</td><td class="r">za ${daysBetween(at, d)}</td><td class="r muted">plan: ${fmt(MECH.kmBetween(id, ev[i - 1] && ev[i - 1] <= at ? ev[i - 1] : at, d))}</td></tr>`); continue; }
      const cur = !nx || nx > at; rows.push(`<tr${cur ? ' class="kzcur"' : ''}><td>${plDate(d)}</td><td>${cur ? '<i>teraz (' + plDate(at).slice(0, 5) + ')</i>' : plDate(nx)}</td><td class="r">${daysBetween(d, cur ? at : nx)}</td><td class="r"><b>${fmt(cur ? kmpkNow(id, at).used : MECH.kmBetween(id, d, nx))}</b></td></tr>`); }
    const D = []; for (let i = -13; i <= 14; i++) D.push(addDays(at, i)); const se = kmpkSeries(id, D); const cyc = (MECH.cycle(MECH.veh(id)) || {}).P1 || {};
    const mx = Math.max(cyc.km || 1, ...D.map(d => se[d].used || 0));
    const bars = D.map(d => { const x = se[d]; const u = x.used; const hgt = u == null ? 0 : Math.max(2, u / mx * 100); return `<div class="kzb ${kmpkLevel(u, cyc)}${d > at ? ' fut' : ''}${d === at ? ' now' : ''}" title="${plDate(d)}${d > at ? ' (plan)' : ''}\njazda ${fmt(x.kmD)} km${x.obs.length ? ' · ' + esc(x.obs.join(', ')) : ''}\nod PK: ${fmt(u)} km${x.pk ? '\\nPK po zjeździe' : ''}${x.corr ? '\\nkorekta ręczna' : ''}"><i style="height:${hgt.toFixed(0)}%"></i>${x.pk ? '<b>PK</b>' : ''}<span>${+d.slice(8)}</span></div>`; }).join('');
    const limLine = cyc.km ? `<div class="kzlim" style="bottom:calc(${(cyc.km / mx * 100).toFixed(1)}% + 18px)" title="limit ${fmt(cyc.km)} km"></div>` : '';
    return `<div class="kzhist"><div class="kzchart">${limLine}${bars}</div><div class="small muted">Wykres: km od PK dzień po dniu (2 tyg. wstecz i 2 tyg. planu wg obiegów w Pracy). Czerwona linia = limit PK. Km liczone z obsadzonych kursów w Pracy – dni bez Pracy w aplikacji liczą się jako 0 (wtedy wpisz korektę).</div>
      <table class="kztab"><thead><tr><th>PK</th><th>następne PK</th><th>dni</th><th>km między PK</th></tr></thead><tbody>${rows.join('') || '<tr><td colspan="4" class="muted">Brak zapisanych PK – wpisz P1 w dniu wykonania w arkuszu PK+PH</td></tr>'}</tbody></table></div>`;
  };
  const draw = () => {
    let A = L.filter(x => !grp || x.g === grp);
    const key = { pct: x => x.pct == null ? -1 : x.pct, id: x => x.id, avg: x => x.avg, due: x => x.due || '9999' }[sortK];
    A = A.slice().sort((a, b) => { const ka = key(a), kb = key(b); return sortK === 'pct' || sortK === 'avg' ? kb - ka : String(ka).localeCompare(String(kb)); });
    const grps = [...new Set(L.map(x => x.g))];
    box.innerHTML = `<h3>🛤 Kilometry od PK – stan na ${plDate(at)} <span class="small muted">(liczone samo z obsadzonych obiegów w Pracy)</span></h3>
      <div class="kzbar"><button class="btn sm ${!grp ? 'pri' : ''}" data-g="">Wszystkie (${L.length})</button>${grps.map(g => `<button class="btn sm ${grp === g ? 'pri' : ''}" data-g="${esc(g)}">${esc(g)} (${L.filter(x => x.g === g).length})</button>`).join('')}
      <span style="flex:1"></span>sortuj: ${[['pct', '% limitu'], ['due', 'termin PK'], ['avg', 'km/dzień'], ['id', 'nazwa']].map(([k, t]) => `<button class="btn sm ${sortK === k ? 'pri' : ''}" data-s="${k}">${t}</button>`).join('')}</div>
      <div class="kzwrap"><table class="kztab kzmain"><thead><tr><th>Pojazd</th><th>grupa</th><th>ostatnie PK</th><th class="r">km od PK</th><th class="r">limit</th><th>wykorzystanie</th><th class="r">zostało</th><th class="r">śr. km/dzień</th><th title="Do którego dnia może jeździć wg cyklu dni (np. 7 dni)">wg dni do</th><th>PK najpóźniej</th></tr></thead><tbody>
      ${A.map(x => { const p = x.pct == null ? 0 : Math.min(130, x.pct * 100); const left = x.used != null && x.cyc.km ? x.cyc.km - x.used : null;
        return `<tr class="kzr ${x.lvl}${open === x.id ? ' open' : ''}" data-id="${esc(x.id)}"><td><b>${esc(x.id)}</b></td><td class="small">${esc(x.g)}</td><td>${x.last ? plDate(x.last) : '<span class="muted">brak</span>'}</td><td class="r"><b>${fmt(x.used)}</b></td><td class="r">${fmt(x.cyc.km)}</td>
          <td><div class="kzp"><i style="width:${(p / 1.3).toFixed(0)}%"></i><span>${x.pct == null ? '—' : Math.round(x.pct * 100) + '%'}</span></div></td><td class="r ${left != null && left < 0 ? 'kerr' : ''}">${fmt(left)}</td><td class="r">${x.avg ? fmt(x.avg) : '—'}</td><td class="${x.dniTo && x.dniTo < at ? 'kerr' : ''}">${x.dniTo ? plDate(x.dniTo) : '—'}</td><td class="${x.due && x.due <= addDays(at, 1) ? 'kerr' : ''}">${x.due ? plDate(x.due) : '—'}</td></tr>` + (open === x.id ? `<tr class="kzx"><td colspan="10">${hist(x.id)}</td></tr>` : ''); }).join('')}
      </tbody></table></div>
      <div class="uidlgbtn"><span class="small muted">Kliknij pojazd – historia i wykres. W arkuszu PK+PH: P1 w dniu = PK wykonane (od jutra 0 km), liczba = stan km od PK (korekta), Delete czyści.</span><span style="flex:1"></span><button class="btn" data-x="1">Zamknij</button></div>`;
  };
  box.addEventListener('click', e => {
    const t = e.target.closest('[data-g],[data-s],[data-x],tr.kzr'); if (!t) return;
    if (t.dataset.x) return close(); if (t.dataset.g != null) grp = t.dataset.g; else if (t.dataset.s) sortK = t.dataset.s; else if (t.dataset.id) open = open === t.dataset.id ? null : t.dataset.id;
    draw();
  });
  draw(); document.body.append(ov); box.focus();
  if (focusId) setTimeout(() => { const r = box.querySelector('tr.kzr.open'); if (r) r.scrollIntoView({ block: 'center' }); }, 0);
}

/* start: sytuacja 13/14.12.2026 (z ostatniego dnia pliku dyspozytora 09/10.12) i liczniki 30.11-01.12.2026 – tylko nasze jednostki */
const SYTU_FMT = {"s|SYTU 2026-12-13|EN57-1185|lp":{"bg":"#fff59d"},"s|SYTU 2026-12-13|EN57-1185|ser":{"bg":"#fff59d"},"s|SYTU 2026-12-13|EN57-1185|nr":{"bg":"#fff59d"},"s|SYTU 2026-12-13|EN57-1185|pd":{"bg":"#fff59d","b":true},"s|SYTU 2026-12-13|EN57-1185|pg":{"bg":"#fff59d","b":true},"s|SYTU 2026-12-13|EN57-1185|p2":{"fc":"#c00000","b":true},"s|SYTU 2026-12-13|EN57-1185|puc":{"fc":"#0070c0","b":true},"s|SYTU 2026-12-13|EN57-1185|pr":{"b":true},"s|SYTU 2026-12-13|EN57-1185|uw":{"b":true},"s|SYTU 2026-12-13|EN57-1247|lp":{"bg":"#fff59d"},"s|SYTU 2026-12-13|EN57-1247|ser":{"bg":"#fff59d"},"s|SYTU 2026-12-13|EN57-1247|nr":{"bg":"#fff59d"},"s|SYTU 2026-12-13|EN57-1247|pd":{"bg":"#fff59d","b":true},"s|SYTU 2026-12-13|EN57-1247|pg":{"bg":"#fff59d","b":true},"s|SYTU 2026-12-13|EN57-1247|p2":{"fc":"#c00000","b":true},"s|SYTU 2026-12-13|EN57-1247|puc":{"fc":"#0070c0","b":true},"s|SYTU 2026-12-13|EN57-1247|pr":{"b":true},"s|SYTU 2026-12-13|EN57-1247|uw":{"b":true},"s|SYTU 2026-12-13|EN57-1250|pd":{"b":true},"s|SYTU 2026-12-13|EN57-1250|pg":{"bg":"#ffe289","b":true},"s|SYTU 2026-12-13|EN57-1250|p2":{"fc":"#c00000","b":true},"s|SYTU 2026-12-13|EN57-1250|puc":{"fc":"#0070c0","b":true},"s|SYTU 2026-12-13|EN57-1250|pr":{"b":true},"s|SYTU 2026-12-13|EN57-1250|uw":{"b":true},"s|SYTU 2026-12-13|EN57-1266|lp":{"bg":"#e0e0e0"},"s|SYTU 2026-12-13|EN57-1266|ser":{"bg":"#e0e0e0"},"s|SYTU 2026-12-13|EN57-1266|nr":{"bg":"#e0e0e0"},"s|SYTU 2026-12-13|EN57-1266|pd":{"bg":"#e0e0e0","b":true},"s|SYTU 2026-12-13|EN57-1266|pg":{"bg":"#e0e0e0","b":true},"s|SYTU 2026-12-13|EN57-1266|p2":{"bg":"#e0e0e0","fc":"#c00000","b":true},"s|SYTU 2026-12-13|EN57-1266|puc":{"bg":"#e0e0e0","fc":"#0070c0","b":true},"s|SYTU 2026-12-13|EN57-1266|pr":{"bg":"#e0e0e0","b":true},"s|SYTU 2026-12-13|EN57-1266|pol":{"bg":"#e0e0e0"},"s|SYTU 2026-12-13|EN57-1266|uw":{"bg":"#e0e0e0","b":true},"s|SYTU 2026-12-13|EN57-1280|pd":{"b":true},"s|SYTU 2026-12-13|EN57-1280|pg":{"b":true},"s|SYTU 2026-12-13|EN57-1280|p2":{"fc":"#c00000","b":true},"s|SYTU 2026-12-13|EN57-1280|puc":{"fc":"#0070c0","b":true},"s|SYTU 2026-12-13|EN57-1280|pr":{"b":true},"s|SYTU 2026-12-13|EN57-1280|uw":{"b":true},"s|SYTU 2026-12-13|EN57-1367|lp":{"bg":"#fff59d"},"s|SYTU 2026-12-13|EN57-1367|ser":{"bg":"#fff59d"},"s|SYTU 2026-12-13|EN57-1367|nr":{"bg":"#fff59d"},"s|SYTU 2026-12-13|EN57-1367|pd":{"bg":"#fff59d","b":true},"s|SYTU 2026-12-13|EN57-1367|pg":{"bg":"#fff59d","b":true},"s|SYTU 2026-12-13|EN57-1367|p2":{"fc":"#c00000","b":true},"s|SYTU 2026-12-13|EN57-1367|puc":{"fc":"#0070c0","b":true},"s|SYTU 2026-12-13|EN57-1367|pr":{"b":true},"s|SYTU 2026-12-13|EN57-1367|uw":{"fc":"#ff0000","b":true},"s|SYTU 2026-12-13|EN57-1380|pd":{"b":true},"s|SYTU 2026-12-13|EN57-1380|pg":{"b":true},"s|SYTU 2026-12-13|EN57-1380|p2":{"fc":"#c00000","b":true},"s|SYTU 2026-12-13|EN57-1380|puc":{"fc":"#0070c0","b":true},"s|SYTU 2026-12-13|EN57-1380|pr":{"b":true},"s|SYTU 2026-12-13|EN57-1380|uw":{"b":true},"s|SYTU 2026-12-13|EN57-1392|lp":{"bg":"#fff59d"},"s|SYTU 2026-12-13|EN57-1392|ser":{"bg":"#fff59d"},"s|SYTU 2026-12-13|EN57-1392|nr":{"bg":"#fff59d"},"s|SYTU 2026-12-13|EN57-1392|pd":{"bg":"#fff59d","b":true},"s|SYTU 2026-12-13|EN57-1392|pg":{"bg":"#fff59d","b":true},"s|SYTU 2026-12-13|EN57-1392|p2":{"bg":"#fff59d","fc":"#c00000","b":true},"s|SYTU 2026-12-13|EN57-1392|puc":{"bg":"#fff59d","fc":"#0070c0","b":true},"s|SYTU 2026-12-13|EN57-1392|pr":{"b":true},"s|SYTU 2026-12-13|EN57-1392|uw":{"b":true},"s|SYTU 2026-12-13|EN57-1450|pd":{"b":true},"s|SYTU 2026-12-13|EN57-1450|pg":{"b":true},"s|SYTU 2026-12-13|EN57-1450|p2":{"fc":"#c00000","b":true},"s|SYTU 2026-12-13|EN57-1450|puc":{"fc":"#0070c0","b":true},"s|SYTU 2026-12-13|EN57-1450|pr":{"b":true},"s|SYTU 2026-12-13|EN57-1450|uw":{"b":true},"s|SYTU 2026-12-13|EN57-1482|lp":{"bg":"#fff59d"},"s|SYTU 2026-12-13|EN57-1482|ser":{"bg":"#fff59d"},"s|SYTU 2026-12-13|EN57-1482|nr":{"bg":"#fff59d"},"s|SYTU 2026-12-13|EN57-1482|pd":{"bg":"#fff59d","b":true},"s|SYTU 2026-12-13|EN57-1482|pg":{"bg":"#fff59d","b":true},"s|SYTU 2026-12-13|EN57-1482|p2":{"fc":"#c00000","b":true},"s|SYTU 2026-12-13|EN57-1482|puc":{"fc":"#0070c0","b":true},"s|SYTU 2026-12-13|EN57-1482|pr":{"b":true},"s|SYTU 2026-12-13|EN57-1482|uw":{"b":true},"s|SYTU 2026-12-13|EN57AP-1603|pd":{"b":true},"s|SYTU 2026-12-13|EN57AP-1603|pg":{"b":true},"s|SYTU 2026-12-13|EN57AP-1603|p2":{"fc":"#c00000","b":true},"s|SYTU 2026-12-13|EN57AP-1603|puc":{"fc":"#0070c0","b":true},"s|SYTU 2026-12-13|EN57AP-1603|pr":{"b":true},"s|SYTU 2026-12-13|EN57AP-1603|uw":{"fc":"#ff0000","b":true},"s|SYTU 2026-12-13|EN57AP-1618|pd":{"b":true},"s|SYTU 2026-12-13|EN57AP-1618|pg":{"b":true},"s|SYTU 2026-12-13|EN57AP-1618|p2":{"fc":"#c00000","b":true},"s|SYTU 2026-12-13|EN57AP-1618|puc":{"fc":"#0070c0","b":true},"s|SYTU 2026-12-13|EN57AP-1618|pr":{"b":true},"s|SYTU 2026-12-13|EN57AP-1618|uw":{"b":true},"s|SYTU 2026-12-13|EN57ALd-2208|lp":{"bg":"#cce8ef"},"s|SYTU 2026-12-13|EN57ALd-2208|ser":{"bg":"#cce8ef"},"s|SYTU 2026-12-13|EN57ALd-2208|nr":{"bg":"#cce8ef"},"s|SYTU 2026-12-13|EN57ALd-2208|pd":{"bg":"#cce8ef","b":true},"s|SYTU 2026-12-13|EN57ALd-2208|pg":{"bg":"#cce8ef","b":true},"s|SYTU 2026-12-13|EN57ALd-2208|p2":{"bg":"#cce8ef","fc":"#c00000","b":true},"s|SYTU 2026-12-13|EN57ALd-2208|puc":{"bg":"#cce8ef","b":true},"s|SYTU 2026-12-13|EN57ALd-2208|pr":{"bg":"#cce8ef","b":true},"s|SYTU 2026-12-13|EN57ALd-2208|pol":{"bg":"#cce8ef"},"s|SYTU 2026-12-13|EN57ALd-2208|uw":{"bg":"#cce8ef","fc":"#c00000","b":true},"s|SYTU 2026-12-13|EN57ALd-2209|lp":{"bg":"#cce8ef"},"s|SYTU 2026-12-13|EN57ALd-2209|ser":{"bg":"#cce8ef"},"s|SYTU 2026-12-13|EN57ALd-2209|nr":{"bg":"#cce8ef"},"s|SYTU 2026-12-13|EN57ALd-2209|pd":{"bg":"#cce8ef","b":true},"s|SYTU 2026-12-13|EN57ALd-2209|pg":{"bg":"#cce8ef","b":true},"s|SYTU 2026-12-13|EN57ALd-2209|p2":{"bg":"#cce8ef","fc":"#c00000","b":true},"s|SYTU 2026-12-13|EN57ALd-2209|puc":{"bg":"#cce8ef","fc":"#0070c0","b":true},"s|SYTU 2026-12-13|EN57ALd-2209|pr":{"bg":"#cce8ef","b":true},"s|SYTU 2026-12-13|EN57ALd-2209|pol":{"bg":"#cce8ef"},"s|SYTU 2026-12-13|EN57ALd-2209|uw":{"bg":"#cce8ef","fc":"#ff0000","b":true},"s|SYTU 2026-12-13|EN57ALd-2224|lp":{"bg":"#cce8ef"},"s|SYTU 2026-12-13|EN57ALd-2224|ser":{"bg":"#cce8ef"},"s|SYTU 2026-12-13|EN57ALd-2224|nr":{"bg":"#cce8ef"},"s|SYTU 2026-12-13|EN57ALd-2224|pd":{"bg":"#cce8ef","b":true},"s|SYTU 2026-12-13|EN57ALd-2224|pg":{"bg":"#cce8ef","b":true},"s|SYTU 2026-12-13|EN57ALd-2224|p2":{"bg":"#cce8ef","fc":"#c00000","b":true},"s|SYTU 2026-12-13|EN57ALd-2224|puc":{"bg":"#cce8ef","fc":"#0070c0","b":true},"s|SYTU 2026-12-13|EN57ALd-2224|pr":{"bg":"#cce8ef","b":true},"s|SYTU 2026-12-13|EN57ALd-2224|pol":{"bg":"#cce8ef"},"s|SYTU 2026-12-13|EN57ALd-2224|uw":{"bg":"#cce8ef","fc":"#c00000","b":true},"s|SYTU 2026-12-13|EN57ALd-2233|pd":{"bg":"#e3ddeb","b":true},"s|SYTU 2026-12-13|EN57ALd-2233|pg":{"b":true},"s|SYTU 2026-12-13|EN57ALd-2233|p2":{"fc":"#c00000","b":true},"s|SYTU 2026-12-13|EN57ALd-2233|puc":{"fc":"#0070c0","b":true},"s|SYTU 2026-12-13|EN57ALd-2233|pr":{"b":true},"s|SYTU 2026-12-13|EN57ALd-2233|uw":{"b":true},"s|SYTU 2026-12-13|36WEhb-005|pd":{"bg":"#e3ddeb","b":true},"s|SYTU 2026-12-13|36WEhb-005|pg":{"b":true},"s|SYTU 2026-12-13|36WEhb-005|p2":{"fc":"#c00000","b":true},"s|SYTU 2026-12-13|36WEhb-005|puc":{"fc":"#0070c0","b":true},"s|SYTU 2026-12-13|36WEhb-005|pr":{"b":true},"s|SYTU 2026-12-13|36WEhb-005|uw":{"b":true},"s|SYTU 2026-12-13|36WEhb-006|lp":{"bg":"#e0e0e0"},"s|SYTU 2026-12-13|36WEhb-006|ser":{"bg":"#e0e0e0"},"s|SYTU 2026-12-13|36WEhb-006|nr":{"bg":"#e0e0e0"},"s|SYTU 2026-12-13|36WEhb-006|pd":{"bg":"#e3ddeb","b":true},"s|SYTU 2026-12-13|36WEhb-006|pg":{"bg":"#e0e0e0","b":true},"s|SYTU 2026-12-13|36WEhb-006|p2":{"bg":"#e0e0e0","fc":"#c00000","b":true},"s|SYTU 2026-12-13|36WEhb-006|puc":{"bg":"#e0e0e0","fc":"#0070c0","b":true},"s|SYTU 2026-12-13|36WEhb-006|pr":{"bg":"#e0e0e0","b":true},"s|SYTU 2026-12-13|36WEhb-006|pol":{"bg":"#e0e0e0"},"s|SYTU 2026-12-13|36WEhb-006|uw":{"bg":"#e0e0e0","b":true},"s|SYTU 2026-12-13|36WEhb-007|pd":{"bg":"#e3ddeb","b":true},"s|SYTU 2026-12-13|36WEhb-007|pg":{"b":true},"s|SYTU 2026-12-13|36WEhb-007|p2":{"fc":"#c00000","b":true},"s|SYTU 2026-12-13|36WEhb-007|puc":{"fc":"#0070c0","b":true},"s|SYTU 2026-12-13|36WEhb-007|pr":{"b":true},"s|SYTU 2026-12-13|36WEhb-007|uw":{"b":true},"s|SYTU 2026-12-13|36WEhb-008|pd":{"bg":"#e3ddeb","b":true},"s|SYTU 2026-12-13|36WEhb-008|pg":{"b":true},"s|SYTU 2026-12-13|36WEhb-008|p2":{"fc":"#c00000","b":true},"s|SYTU 2026-12-13|36WEhb-008|puc":{"fc":"#0070c0","b":true},"s|SYTU 2026-12-13|36WEhb-008|pr":{"b":true},"s|SYTU 2026-12-13|36WEhb-008|uw":{"fc":"#ff0000","b":true},"s|SYTU 2026-12-13|SA133-029|lp":{"bg":"#dbeef4"},"s|SYTU 2026-12-13|SA133-029|ser":{"bg":"#dbeef4"},"s|SYTU 2026-12-13|SA133-029|nr":{"bg":"#dbeef4"},"s|SYTU 2026-12-13|SA133-029|pd":{"bg":"#e3ddeb","b":true},"s|SYTU 2026-12-13|SA133-029|pg":{"bg":"#dbeef4","b":true},"s|SYTU 2026-12-13|SA133-029|p2":{"bg":"#dbeef4","b":true},"s|SYTU 2026-12-13|SA133-029|puc":{"bg":"#dbeef4","b":true},"s|SYTU 2026-12-13|SA133-029|pr":{"bg":"#dbeef4","b":true},"s|SYTU 2026-12-13|SA133-029|pol":{"bg":"#dbeef4"},"s|SYTU 2026-12-13|SA133-029|uw":{"bg":"#dbeef4","b":true},"s|SYTU 2026-12-13|SA133-030|lp":{"bg":"#dbeef4"},"s|SYTU 2026-12-13|SA133-030|ser":{"bg":"#dbeef4"},"s|SYTU 2026-12-13|SA133-030|nr":{"bg":"#dbeef4"},"s|SYTU 2026-12-13|SA133-030|pd":{"bg":"#e3ddeb","b":true},"s|SYTU 2026-12-13|SA133-030|pg":{"bg":"#dbeef4","fc":"#002060","b":true},"s|SYTU 2026-12-13|SA133-030|p2":{"bg":"#dbeef4","fc":"#c00000","b":true},"s|SYTU 2026-12-13|SA133-030|puc":{"bg":"#dbeef4","b":true},"s|SYTU 2026-12-13|SA133-030|pr":{"bg":"#dbeef4","b":true},"s|SYTU 2026-12-13|SA133-030|pol":{"bg":"#dbeef4"},"s|SYTU 2026-12-13|SA133-030|uw":{"bg":"#dbeef4","b":true},"s|SYTU 2026-12-13|SA136-013|pd":{"bg":"#e3ddeb","b":true},"s|SYTU 2026-12-13|SA136-013|pg":{"bg":"#fff59d","fc":"#002060","b":true},"s|SYTU 2026-12-13|SA136-013|p2":{"bg":"#fff59d","fc":"#c00000","b":true},"s|SYTU 2026-12-13|SA136-013|puc":{"fc":"#0070c0","b":true},"s|SYTU 2026-12-13|SA136-013|pr":{"b":true},"s|SYTU 2026-12-13|SA136-013|uw":{"b":true},"s|SYTU 2026-12-13|SA136-014|pd":{"bg":"#e3ddeb","b":true},"s|SYTU 2026-12-13|SA136-014|pg":{"b":true},"s|SYTU 2026-12-13|SA136-014|p2":{"fc":"#c00000","b":true},"s|SYTU 2026-12-13|SA136-014|puc":{"fc":"#0070c0","b":true},"s|SYTU 2026-12-13|SA136-014|pr":{"b":true},"s|SYTU 2026-12-13|SA136-014|uw":{"b":true},"s|SYTU 2026-12-13|SA136-015|lp":{"bg":"#e0e0e0"},"s|SYTU 2026-12-13|SA136-015|ser":{"bg":"#e0e0e0"},"s|SYTU 2026-12-13|SA136-015|nr":{"bg":"#e0e0e0"},"s|SYTU 2026-12-13|SA136-015|pd":{"bg":"#e3ddeb","b":true},"s|SYTU 2026-12-13|SA136-015|pg":{"bg":"#e0e0e0","b":true},"s|SYTU 2026-12-13|SA136-015|p2":{"bg":"#e0e0e0","fc":"#c00000","b":true},"s|SYTU 2026-12-13|SA136-015|puc":{"bg":"#e0e0e0","fc":"#0070c0","b":true},"s|SYTU 2026-12-13|SA136-015|pr":{"bg":"#e0e0e0","b":true},"s|SYTU 2026-12-13|SA136-015|pol":{"bg":"#e0e0e0"},"s|SYTU 2026-12-13|SA136-015|uw":{"bg":"#e0e0e0","b":true},"s|SYTU 2026-12-13|SA136-016|pd":{"bg":"#e3ddeb","b":true},"s|SYTU 2026-12-13|SA136-016|pg":{"b":true},"s|SYTU 2026-12-13|SA136-016|p2":{"fc":"#c00000","b":true},"s|SYTU 2026-12-13|SA136-016|puc":{"fc":"#0070c0","b":true},"s|SYTU 2026-12-13|SA136-016|pr":{"b":true},"s|SYTU 2026-12-13|SA136-016|uw":{"b":true},"s|SYTU 2026-12-13|SA136-017|pd":{"bg":"#e3ddeb","b":true},"s|SYTU 2026-12-13|SA136-017|pg":{"b":true},"s|SYTU 2026-12-13|SA136-017|p2":{"fc":"#c00000","b":true},"s|SYTU 2026-12-13|SA136-017|puc":{"fc":"#0070c0","b":true},"s|SYTU 2026-12-13|SA136-017|pr":{"b":true},"s|SYTU 2026-12-13|SA136-017|uw":{"b":true},"s|SYTU 2026-12-13|SA136-018|lp":{"bg":"#fff59d"},"s|SYTU 2026-12-13|SA136-018|ser":{"bg":"#fff59d"},"s|SYTU 2026-12-13|SA136-018|nr":{"bg":"#fff59d"},"s|SYTU 2026-12-13|SA136-018|pd":{"bg":"#e3ddeb","b":true},"s|SYTU 2026-12-13|SA136-018|pg":{"bg":"#fff59d","b":true},"s|SYTU 2026-12-13|SA136-018|p2":{"fc":"#c00000","b":true},"s|SYTU 2026-12-13|SA136-018|puc":{"fc":"#0070c0","b":true},"s|SYTU 2026-12-13|SA136-018|pr":{"b":true},"s|SYTU 2026-12-13|SA136-018|uw":{"b":true},"s|SYTU 2026-12-13|SA136-019|pd":{"bg":"#e3ddeb","b":true},"s|SYTU 2026-12-13|SA136-019|pg":{"fc":"#002060","b":true},"s|SYTU 2026-12-13|SA136-019|p2":{"fc":"#c00000","b":true},"s|SYTU 2026-12-13|SA136-019|puc":{"fc":"#0070c0","b":true},"s|SYTU 2026-12-13|SA136-019|pr":{"b":true},"s|SYTU 2026-12-13|SA136-019|uw":{"b":true},"s|SYTU 2026-12-13|SA137-006|lp":{"bg":"#f2dcdb"},"s|SYTU 2026-12-13|SA137-006|ser":{"bg":"#f2dcdb"},"s|SYTU 2026-12-13|SA137-006|nr":{"bg":"#f2dcdb"},"s|SYTU 2026-12-13|SA137-006|pd":{"bg":"#f2dcdb","b":true},"s|SYTU 2026-12-13|SA137-006|pg":{"bg":"#f2dcdb","b":true},"s|SYTU 2026-12-13|SA137-006|p2":{"bg":"#f2dcdb","fc":"#c00000","b":true},"s|SYTU 2026-12-13|SA137-006|puc":{"bg":"#f2dcdb","fc":"#0070c0","b":true},"s|SYTU 2026-12-13|SA137-006|pr":{"bg":"#f2dcdb","b":true},"s|SYTU 2026-12-13|SA137-006|pol":{"bg":"#f2dcdb"},"s|SYTU 2026-12-13|SA137-006|uw":{"bg":"#f2dcdb","b":true},"s|SYTU 2026-12-13|SA137-009|lp":{"bg":"#f2dcdb"},"s|SYTU 2026-12-13|SA137-009|ser":{"bg":"#f2dcdb"},"s|SYTU 2026-12-13|SA137-009|nr":{"bg":"#f2dcdb"},"s|SYTU 2026-12-13|SA137-009|pd":{"bg":"#f2dcdb","b":true},"s|SYTU 2026-12-13|SA137-009|pg":{"bg":"#f2dcdb","b":true},"s|SYTU 2026-12-13|SA137-009|p2":{"bg":"#f2dcdb","fc":"#c00000","b":true},"s|SYTU 2026-12-13|SA137-009|puc":{"bg":"#f2dcdb","fc":"#0070c0","b":true},"s|SYTU 2026-12-13|SA137-009|pr":{"bg":"#f2dcdb","b":true},"s|SYTU 2026-12-13|SA137-009|pol":{"bg":"#f2dcdb"},"s|SYTU 2026-12-13|SA137-009|uw":{"bg":"#f2dcdb","b":true},"s|SYTU 2026-12-13|SA138-001|lp":{"bg":"#f2dcdb"},"s|SYTU 2026-12-13|SA138-001|ser":{"bg":"#f2dcdb"},"s|SYTU 2026-12-13|SA138-001|nr":{"bg":"#f2dcdb"},"s|SYTU 2026-12-13|SA138-001|pd":{"bg":"#f2dcdb","b":true},"s|SYTU 2026-12-13|SA138-001|pg":{"bg":"#f2dcdb","b":true},"s|SYTU 2026-12-13|SA138-001|p2":{"bg":"#f2dcdb","fc":"#c00000","b":true},"s|SYTU 2026-12-13|SA138-001|puc":{"bg":"#f2dcdb","fc":"#0070c0","b":true},"s|SYTU 2026-12-13|SA138-001|pr":{"bg":"#f2dcdb","b":true},"s|SYTU 2026-12-13|SA138-001|pol":{"bg":"#f2dcdb"},"s|SYTU 2026-12-13|SA138-001|uw":{"bg":"#f2dcdb","b":true},"s|SYTU 2026-12-13|SA138-002|lp":{"bg":"#fff59d"},"s|SYTU 2026-12-13|SA138-002|ser":{"bg":"#fff59d"},"s|SYTU 2026-12-13|SA138-002|nr":{"bg":"#fff59d"},"s|SYTU 2026-12-13|SA138-002|pd":{"bg":"#fff59d","b":true},"s|SYTU 2026-12-13|SA138-002|pg":{"bg":"#fff59d","b":true},"s|SYTU 2026-12-13|SA138-002|p2":{"bg":"#f2dcdb","fc":"#c00000","b":true},"s|SYTU 2026-12-13|SA138-002|puc":{"bg":"#f2dcdb","fc":"#0070c0","b":true},"s|SYTU 2026-12-13|SA138-002|pr":{"bg":"#f2dcdb","b":true},"s|SYTU 2026-12-13|SA138-002|pol":{"bg":"#f2dcdb"},"s|SYTU 2026-12-13|SA138-002|uw":{"bg":"#f2dcdb","b":true},"s|SYTU 2026-12-13|SA138-003|lp":{"bg":"#fff59d"},"s|SYTU 2026-12-13|SA138-003|ser":{"bg":"#fff59d"},"s|SYTU 2026-12-13|SA138-003|nr":{"bg":"#fff59d"},"s|SYTU 2026-12-13|SA138-003|pd":{"bg":"#fff59d","b":true},"s|SYTU 2026-12-13|SA138-003|pg":{"bg":"#fff59d","b":true},"s|SYTU 2026-12-13|SA138-003|p2":{"bg":"#f2dcdb","fc":"#c00000","b":true},"s|SYTU 2026-12-13|SA138-003|puc":{"bg":"#f2dcdb","fc":"#0070c0","b":true},"s|SYTU 2026-12-13|SA138-003|pr":{"bg":"#f2dcdb","b":true},"s|SYTU 2026-12-13|SA138-003|pol":{"bg":"#f2dcdb"},"s|SYTU 2026-12-13|SA138-003|uw":{"bg":"#f2dcdb","b":true},"s|SYTU 2026-12-13|SA138-004|lp":{"bg":"#e0e0e0"},"s|SYTU 2026-12-13|SA138-004|ser":{"bg":"#e0e0e0"},"s|SYTU 2026-12-13|SA138-004|nr":{"bg":"#e0e0e0"},"s|SYTU 2026-12-13|SA138-004|pd":{"bg":"#e0e0e0","b":true},"s|SYTU 2026-12-13|SA138-004|pg":{"bg":"#e0e0e0","b":true},"s|SYTU 2026-12-13|SA138-004|p2":{"bg":"#e0e0e0","fc":"#c00000","b":true},"s|SYTU 2026-12-13|SA138-004|puc":{"bg":"#e0e0e0","fc":"#0070c0","b":true},"s|SYTU 2026-12-13|SA138-004|pr":{"bg":"#e0e0e0","b":true},"s|SYTU 2026-12-13|SA138-004|pol":{"bg":"#e0e0e0"},"s|SYTU 2026-12-13|SA138-004|uw":{"bg":"#e0e0e0","b":true},"s|SYTU 2026-12-13|SA138-005|lp":{"bg":"#f2dcdb"},"s|SYTU 2026-12-13|SA138-005|ser":{"bg":"#f2dcdb"},"s|SYTU 2026-12-13|SA138-005|nr":{"bg":"#f2dcdb"},"s|SYTU 2026-12-13|SA138-005|pd":{"bg":"#f2dcdb","b":true},"s|SYTU 2026-12-13|SA138-005|pg":{"bg":"#f2dcdb","b":true},"s|SYTU 2026-12-13|SA138-005|p2":{"bg":"#f2dcdb","fc":"#c00000","b":true},"s|SYTU 2026-12-13|SA138-005|puc":{"bg":"#f2dcdb","fc":"#0070c0","b":true},"s|SYTU 2026-12-13|SA138-005|pr":{"bg":"#f2dcdb","b":true},"s|SYTU 2026-12-13|SA138-005|pol":{"bg":"#f2dcdb"},"s|SYTU 2026-12-13|SA138-005|uw":{"bg":"#f2dcdb","b":true},"s|SYTU 2026-12-13|H:I-1|ser":{"bg":"#c0ecfb","b":true},"s|SYTU 2026-12-13|H:II-1|ser":{"bg":"#c0ecfb","b":true},"s|SYTU 2026-12-13|H:III-1|ser":{"bg":"#c0ecfb","b":true},"s|LK 2026-12-01|EN57-1185|lp":{"b":true},"s|LK 2026-12-01|EN57-1185|pol":{"b":true},"s|LK 2026-12-01|EN57-1185|km":{"b":true},"s|LK 2026-12-01|EN57-1185|ma":{"b":true},"s|LK 2026-12-01|EN57-1185|mb":{"b":true},"s|LK 2026-12-01|EN57-1185|uw":{"b":true},"s|LK 2026-12-01|EN57-1247|lp":{"b":true},"s|LK 2026-12-01|EN57-1247|pol":{"b":true},"s|LK 2026-12-01|EN57-1247|km":{"b":true},"s|LK 2026-12-01|EN57-1247|ma":{"fc":"#002060"},"s|LK 2026-12-01|EN57-1247|mb":{"fc":"#002060"},"s|LK 2026-12-01|EN57-1247|uw":{"b":true},"s|LK 2026-12-01|EN57-1250|lp":{"b":true},"s|LK 2026-12-01|EN57-1250|pol":{"b":true},"s|LK 2026-12-01|EN57-1250|km":{"b":true},"s|LK 2026-12-01|EN57-1250|ma":{"fc":"#002060"},"s|LK 2026-12-01|EN57-1250|mb":{"fc":"#002060"},"s|LK 2026-12-01|EN57-1250|uw":{"b":true},"s|LK 2026-12-01|EN57-1266|lp":{"bg":"#cce8ef","b":true},"s|LK 2026-12-01|EN57-1266|veh":{"bg":"#cce8ef"},"s|LK 2026-12-01|EN57-1266|pol":{"bg":"#cce8ef","b":true},"s|LK 2026-12-01|EN57-1266|km":{"bg":"#cce8ef","b":true},"s|LK 2026-12-01|EN57-1266|ma":{"bg":"#cce8ef","b":true},"s|LK 2026-12-01|EN57-1266|mb":{"bg":"#cce8ef","b":true},"s|LK 2026-12-01|EN57-1266|uw":{"bg":"#cce8ef","b":true},"s|LK 2026-12-01|EN57-1280|lp":{"b":true},"s|LK 2026-12-01|EN57-1280|pol":{"b":true},"s|LK 2026-12-01|EN57-1280|km":{"b":true},"s|LK 2026-12-01|EN57-1280|ma":{"fc":"#002060"},"s|LK 2026-12-01|EN57-1280|mb":{"fc":"#002060"},"s|LK 2026-12-01|EN57-1280|uw":{"b":true},"s|LK 2026-12-01|EN57-1367|lp":{"b":true},"s|LK 2026-12-01|EN57-1367|pol":{"b":true},"s|LK 2026-12-01|EN57-1367|km":{"b":true},"s|LK 2026-12-01|EN57-1367|ma":{"fc":"#002060"},"s|LK 2026-12-01|EN57-1367|mb":{"fc":"#002060"},"s|LK 2026-12-01|EN57-1367|uw":{"b":true},"s|LK 2026-12-01|EN57-1380|lp":{"b":true},"s|LK 2026-12-01|EN57-1380|pol":{"b":true},"s|LK 2026-12-01|EN57-1380|km":{"b":true},"s|LK 2026-12-01|EN57-1380|ma":{"b":true},"s|LK 2026-12-01|EN57-1380|mb":{"b":true},"s|LK 2026-12-01|EN57-1380|uw":{"b":true},"s|LK 2026-12-01|EN57-1392|lp":{"b":true},"s|LK 2026-12-01|EN57-1392|pol":{"b":true},"s|LK 2026-12-01|EN57-1392|km":{"b":true},"s|LK 2026-12-01|EN57-1392|ma":{"fc":"#002060"},"s|LK 2026-12-01|EN57-1392|mb":{"fc":"#002060"},"s|LK 2026-12-01|EN57-1392|uw":{"b":true},"s|LK 2026-12-01|EN57-1450|lp":{"b":true},"s|LK 2026-12-01|EN57-1450|pol":{"b":true},"s|LK 2026-12-01|EN57-1450|km":{"b":true},"s|LK 2026-12-01|EN57-1450|ma":{"fc":"#002060"},"s|LK 2026-12-01|EN57-1450|mb":{"fc":"#002060"},"s|LK 2026-12-01|EN57-1450|uw":{"b":true},"s|LK 2026-12-01|EN57-1482|lp":{"b":true},"s|LK 2026-12-01|EN57-1482|pol":{"b":true},"s|LK 2026-12-01|EN57-1482|km":{"b":true},"s|LK 2026-12-01|EN57-1482|ma":{"fc":"#002060"},"s|LK 2026-12-01|EN57-1482|mb":{"fc":"#002060"},"s|LK 2026-12-01|EN57-1482|uw":{"b":true},"s|LK 2026-12-01|EN57AP-1603|lp":{"bg":"#dce6f2","b":true},"s|LK 2026-12-01|EN57AP-1603|veh":{"bg":"#dce6f2"},"s|LK 2026-12-01|EN57AP-1603|pol":{"bg":"#dce6f2","b":true},"s|LK 2026-12-01|EN57AP-1603|km":{"bg":"#dce6f2","b":true},"s|LK 2026-12-01|EN57AP-1603|ma":{"bg":"#dce6f2","fc":"#002060"},"s|LK 2026-12-01|EN57AP-1603|mb":{"bg":"#dce6f2","fc":"#002060"},"s|LK 2026-12-01|EN57AP-1603|uw":{"bg":"#dce6f2","b":true},"s|LK 2026-12-01|EN57AP-1618|lp":{"b":true},"s|LK 2026-12-01|EN57AP-1618|pol":{"b":true},"s|LK 2026-12-01|EN57AP-1618|km":{"b":true},"s|LK 2026-12-01|EN57AP-1618|ma":{"fc":"#002060"},"s|LK 2026-12-01|EN57AP-1618|mb":{"fc":"#002060"},"s|LK 2026-12-01|EN57AP-1618|uw":{"b":true},"s|LK 2026-12-01|EN57ALd-2208|lp":{"bg":"#cce8ef","b":true},"s|LK 2026-12-01|EN57ALd-2208|veh":{"bg":"#cce8ef"},"s|LK 2026-12-01|EN57ALd-2208|pol":{"bg":"#cce8ef","b":true},"s|LK 2026-12-01|EN57ALd-2208|km":{"bg":"#cce8ef","b":true},"s|LK 2026-12-01|EN57ALd-2208|ma":{"bg":"#cce8ef","fc":"#002060"},"s|LK 2026-12-01|EN57ALd-2208|mb":{"bg":"#cce8ef","fc":"#002060"},"s|LK 2026-12-01|EN57ALd-2208|uw":{"bg":"#cce8ef","b":true},"s|LK 2026-12-01|EN57ALd-2209|lp":{"bg":"#cce8ef","b":true},"s|LK 2026-12-01|EN57ALd-2209|veh":{"bg":"#cce8ef"},"s|LK 2026-12-01|EN57ALd-2209|pol":{"bg":"#cce8ef","b":true},"s|LK 2026-12-01|EN57ALd-2209|km":{"bg":"#cce8ef","b":true},"s|LK 2026-12-01|EN57ALd-2209|ma":{"bg":"#cce8ef","fc":"#002060"},"s|LK 2026-12-01|EN57ALd-2209|mb":{"bg":"#cce8ef","fc":"#002060"},"s|LK 2026-12-01|EN57ALd-2209|uw":{"bg":"#cce8ef","b":true},"s|LK 2026-12-01|EN57ALd-2224|lp":{"bg":"#cce8ef","b":true},"s|LK 2026-12-01|EN57ALd-2224|veh":{"bg":"#cce8ef"},"s|LK 2026-12-01|EN57ALd-2224|pol":{"bg":"#cce8ef","b":true},"s|LK 2026-12-01|EN57ALd-2224|km":{"bg":"#cce8ef","b":true},"s|LK 2026-12-01|EN57ALd-2224|ma":{"bg":"#cce8ef","fc":"#002060"},"s|LK 2026-12-01|EN57ALd-2224|mb":{"bg":"#cce8ef","fc":"#002060"},"s|LK 2026-12-01|EN57ALd-2224|uw":{"bg":"#cce8ef","b":true},"s|LK 2026-12-01|EN57ALd-2233|lp":{"b":true},"s|LK 2026-12-01|EN57ALd-2233|pol":{"b":true},"s|LK 2026-12-01|EN57ALd-2233|km":{"b":true},"s|LK 2026-12-01|EN57ALd-2233|ma":{"fc":"#002060"},"s|LK 2026-12-01|EN57ALd-2233|mb":{"fc":"#002060"},"s|LK 2026-12-01|EN57ALd-2233|uw":{"b":true},"s|LK 2026-12-01|36WEhb-005|lp":{"b":true},"s|LK 2026-12-01|36WEhb-005|pol":{"b":true},"s|LK 2026-12-01|36WEhb-005|km":{"b":true},"s|LK 2026-12-01|36WEhb-005|ma":{"fc":"#c00000","b":true},"s|LK 2026-12-01|36WEhb-005|mb":{"fc":"#c00000","b":true},"s|LK 2026-12-01|36WEhb-005|uw":{"b":true},"s|LK 2026-12-01|36WEhb-006|lp":{"b":true},"s|LK 2026-12-01|36WEhb-006|pol":{"b":true},"s|LK 2026-12-01|36WEhb-006|km":{"b":true},"s|LK 2026-12-01|36WEhb-006|ma":{"fc":"#c00000","b":true},"s|LK 2026-12-01|36WEhb-006|mb":{"fc":"#c00000","b":true},"s|LK 2026-12-01|36WEhb-006|uw":{"b":true},"s|LK 2026-12-01|36WEhb-007|lp":{"b":true},"s|LK 2026-12-01|36WEhb-007|pol":{"b":true},"s|LK 2026-12-01|36WEhb-007|km":{"b":true},"s|LK 2026-12-01|36WEhb-007|ma":{"fc":"#c00000","b":true},"s|LK 2026-12-01|36WEhb-007|mb":{"fc":"#c00000","b":true},"s|LK 2026-12-01|36WEhb-007|uw":{"b":true},"s|LK 2026-12-01|36WEhb-008|lp":{"b":true},"s|LK 2026-12-01|36WEhb-008|pol":{"b":true},"s|LK 2026-12-01|36WEhb-008|km":{"b":true},"s|LK 2026-12-01|36WEhb-008|ma":{"fc":"#c00000","b":true},"s|LK 2026-12-01|36WEhb-008|mb":{"fc":"#c00000","b":true},"s|LK 2026-12-01|36WEhb-008|uw":{"fc":"#ff0000","b":true},"s|LK 2026-12-01|SA133-029|lp":{"b":true},"s|LK 2026-12-01|SA133-029|pol":{"b":true},"s|LK 2026-12-01|SA133-029|km":{"b":true},"s|LK 2026-12-01|SA133-029|ma":{"fc":"#c00000","b":true},"s|LK 2026-12-01|SA133-029|mb":{"fc":"#c00000","b":true},"s|LK 2026-12-01|SA133-029|uw":{"fc":"#ff0000","b":true},"s|LK 2026-12-01|SA133-030|lp":{"b":true},"s|LK 2026-12-01|SA133-030|pol":{"b":true},"s|LK 2026-12-01|SA133-030|km":{"b":true},"s|LK 2026-12-01|SA133-030|ma":{"fc":"#c00000","b":true},"s|LK 2026-12-01|SA133-030|mb":{"fc":"#c00000","b":true},"s|LK 2026-12-01|SA133-030|uw":{"b":true},"s|LK 2026-12-01|SA136-013|lp":{"b":true},"s|LK 2026-12-01|SA136-013|pol":{"b":true},"s|LK 2026-12-01|SA136-013|km":{"b":true},"s|LK 2026-12-01|SA136-013|ma":{"fc":"#c00000","b":true},"s|LK 2026-12-01|SA136-013|mb":{"fc":"#c00000","b":true},"s|LK 2026-12-01|SA136-013|uw":{"b":true},"s|LK 2026-12-01|SA136-014|lp":{"b":true},"s|LK 2026-12-01|SA136-014|pol":{"b":true},"s|LK 2026-12-01|SA136-014|km":{"b":true},"s|LK 2026-12-01|SA136-014|ma":{"fc":"#c00000","b":true},"s|LK 2026-12-01|SA136-014|mb":{"fc":"#c00000","b":true},"s|LK 2026-12-01|SA136-014|uw":{"b":true},"s|LK 2026-12-01|SA136-015|lp":{"bg":"#cce8ef","b":true},"s|LK 2026-12-01|SA136-015|veh":{"bg":"#cce8ef"},"s|LK 2026-12-01|SA136-015|pol":{"bg":"#cce8ef","b":true},"s|LK 2026-12-01|SA136-015|km":{"bg":"#cce8ef","b":true},"s|LK 2026-12-01|SA136-015|ma":{"bg":"#cce8ef","fc":"#c00000","b":true},"s|LK 2026-12-01|SA136-015|mb":{"bg":"#cce8ef","fc":"#c00000","b":true},"s|LK 2026-12-01|SA136-015|uw":{"bg":"#cce8ef","b":true},"s|LK 2026-12-01|SA136-016|lp":{"b":true},"s|LK 2026-12-01|SA136-016|pol":{"b":true},"s|LK 2026-12-01|SA136-016|km":{"b":true},"s|LK 2026-12-01|SA136-016|ma":{"fc":"#c00000","b":true},"s|LK 2026-12-01|SA136-016|mb":{"fc":"#c00000","b":true},"s|LK 2026-12-01|SA136-016|uw":{"fc":"#ff0000","b":true},"s|LK 2026-12-01|SA136-017|lp":{"b":true},"s|LK 2026-12-01|SA136-017|pol":{"b":true},"s|LK 2026-12-01|SA136-017|km":{"b":true},"s|LK 2026-12-01|SA136-017|ma":{"fc":"#c00000","b":true},"s|LK 2026-12-01|SA136-017|mb":{"fc":"#c00000","b":true},"s|LK 2026-12-01|SA136-017|uw":{"b":true},"s|LK 2026-12-01|SA136-018|lp":{"b":true},"s|LK 2026-12-01|SA136-018|pol":{"b":true},"s|LK 2026-12-01|SA136-018|km":{"b":true},"s|LK 2026-12-01|SA136-018|ma":{"fc":"#c00000","b":true},"s|LK 2026-12-01|SA136-018|mb":{"fc":"#c00000","b":true},"s|LK 2026-12-01|SA136-018|uw":{"b":true},"s|LK 2026-12-01|SA136-019|lp":{"b":true},"s|LK 2026-12-01|SA136-019|pol":{"b":true},"s|LK 2026-12-01|SA136-019|km":{"b":true},"s|LK 2026-12-01|SA136-019|ma":{"fc":"#c00000","b":true},"s|LK 2026-12-01|SA136-019|mb":{"fc":"#c00000","b":true},"s|LK 2026-12-01|SA136-019|uw":{"b":true},"s|LK 2026-12-01|SA137-006|lp":{"b":true},"s|LK 2026-12-01|SA137-006|pol":{"b":true},"s|LK 2026-12-01|SA137-006|km":{"b":true},"s|LK 2026-12-01|SA137-006|ma":{"fc":"#c00000","b":true},"s|LK 2026-12-01|SA137-006|mb":{"fc":"#c00000","b":true},"s|LK 2026-12-01|SA137-006|uw":{"b":true},"s|LK 2026-12-01|SA137-009|lp":{"b":true},"s|LK 2026-12-01|SA137-009|pol":{"b":true},"s|LK 2026-12-01|SA137-009|km":{"b":true},"s|LK 2026-12-01|SA137-009|ma":{"fc":"#c00000","b":true},"s|LK 2026-12-01|SA137-009|mb":{"fc":"#c00000","b":true},"s|LK 2026-12-01|SA137-009|uw":{"b":true},"s|LK 2026-12-01|SA138-001|lp":{"b":true},"s|LK 2026-12-01|SA138-001|pol":{"b":true},"s|LK 2026-12-01|SA138-001|km":{"b":true},"s|LK 2026-12-01|SA138-001|ma":{"fc":"#c00000","b":true},"s|LK 2026-12-01|SA138-001|mb":{"fc":"#c00000","b":true},"s|LK 2026-12-01|SA138-001|uw":{"b":true},"s|LK 2026-12-01|SA138-002|lp":{"b":true},"s|LK 2026-12-01|SA138-002|pol":{"b":true},"s|LK 2026-12-01|SA138-002|km":{"b":true},"s|LK 2026-12-01|SA138-002|ma":{"fc":"#c00000","b":true},"s|LK 2026-12-01|SA138-002|mb":{"fc":"#c00000","b":true},"s|LK 2026-12-01|SA138-002|uw":{"b":true},"s|LK 2026-12-01|SA138-003|lp":{"b":true},"s|LK 2026-12-01|SA138-003|pol":{"b":true},"s|LK 2026-12-01|SA138-003|km":{"b":true},"s|LK 2026-12-01|SA138-003|ma":{"fc":"#c00000","b":true},"s|LK 2026-12-01|SA138-003|mb":{"fc":"#c00000","b":true},"s|LK 2026-12-01|SA138-003|uw":{"b":true},"s|LK 2026-12-01|SA138-004|lp":{"bg":"#cce8ef","b":true},"s|LK 2026-12-01|SA138-004|veh":{"bg":"#cce8ef"},"s|LK 2026-12-01|SA138-004|pol":{"bg":"#cce8ef","b":true},"s|LK 2026-12-01|SA138-004|km":{"bg":"#cce8ef","b":true},"s|LK 2026-12-01|SA138-004|ma":{"bg":"#cce8ef","fc":"#c00000","b":true},"s|LK 2026-12-01|SA138-004|mb":{"bg":"#cce8ef","fc":"#c00000","b":true},"s|LK 2026-12-01|SA138-004|uw":{"bg":"#cce8ef","b":true},"s|LK 2026-12-01|SA138-005|lp":{"b":true},"s|LK 2026-12-01|SA138-005|pol":{"b":true},"s|LK 2026-12-01|SA138-005|km":{"b":true},"s|LK 2026-12-01|SA138-005|ma":{"fc":"#c00000","b":true},"s|LK 2026-12-01|SA138-005|mb":{"fc":"#c00000","b":true},"s|LK 2026-12-01|SA138-005|uw":{"b":true}};
const SYTU_SEED = {"sy":{"2026-12-13":{"EN57-1185":{"pd":"12.12.2026","pg":"14:30","pr":"55403","pol":"SMĘTOWO","uw":"PK"},"EN57-1247":{"pd":"10.12.2026","pg":"15:15","pr":"55286","pol":"SMĘTOWO","uw":"PK"},"EN57-1250":{"pd":"16.12.2026","puc":"07.12.2026","pr":"MYCIE OKRESOWE po P2","pol":"GDYNIA CIS."},"EN57-1266":{"pr":"WYŁĄCZONA Z RUCHU DN. 16.10.2026r.","pol":"GDYNIA CIS.","uw":"ZDEMONTOWANY ZESTAW KOŁOWY NR 5"},"EN57-1280":{"pd":"14.12.2026","pg":"12:30","pr":"50673","pol":"MALBORK"},"EN57-1367":{"pd":"15.12.2026","pg":"10:30","p2":"12.12.2026","puc":"13.12.2026","pr":"50691","pol":"MALBORK","uw":"210 KM ODSTAWIĆ NA P2"},"EN57-1380":{"pd":"14.12.2026","pg":"13:30","pr":"50673","pol":"MALBORK"},"EN57-1392":{"pd":"15.12.2026","pg":"17:10","p2":"09.12.2026","puc":"10.12.2026","pr":"P2","pol":"GDYNIA CIS.","uw":"P2"},"EN57-1450":{"pd":"13.12.2026","pg":"18:00","pr":"55405","pol":"SMĘTOWO"},"EN57-1482":{"pd":"10.12.2026","pg":"15:15","pr":"55286","pol":"SMĘTOWO","uw":"PK LEKKIE STUKI POD KABINĄ RA"},"EN57AP-1603":{"pd":"12.12.2026","pg":"18:15","puc":"08.12.2026","pr":"MYCIE OKRESOWE po P2","pol":"GDYNIA CIS.","uw":"ZDEMONTOWANY DŁAWIK - JAZDA TYLKO W PARZE"},"EN57AP-1618":{"pd":"14.12.2026","pg":"14:30","pr":"55407","pol":"SMĘTOWO","uw":"ZDEMONTOWANO TABLICE SIP ZEWNĘTRZNĄ WAGON S LEWA STRONA DO NAPRAWY"},"EN57ALd-2208":{"pr":"P4","pol":"SŁUPSK"},"EN57ALd-2209":{"pr":"P4","pol":"SŁUPSK"},"EN57ALd-2224":{"pr":"P4","pol":"SŁUPSK"},"EN57ALd-2233":{"pr":"55291","pol":"MALBORK"},"36WEhb-006":{"pr":"WYŁĄCZONA Z RUCHU DN. 05.12.2026r.","pol":"GDYNIA CIS.","uw":"REKLAMACJA - USZKODZONY SILNIK SPALINOWY CZŁON B"},"36WEhb-008":{"uw":"DNIA 14.12.2026 DO BYDGOSZCZ EMILIANOWO"},"SA133-029":{"uw":"ZDEMONTOWANO MONITOR PODGLĄDU KABINA B DO NAPRAWY"},"SA133-030":{"p2":"12.12.2026"},"SA136-013":{"p2":"09.12.2026","pol":"GDYNIA CIS."},"SA136-014":{"uw":"ZDEMONTOWANO MONITOR PODGLĄDU MONITORINGU W KABINIE A"},"SA136-015":{"pr":"WYMIANA ZESTAWÓW KOŁOWYCH","pol":"BYDGOSZCZ EMILIANOWO","uw":"ZDEMONTOWANO REJESTRATOR MONITORINGU W KABINIE B, ZDEMONTOWANO TABLICĘ LCD W CZŁONIE C"},"SA136-017":{"uw":"ZDEMONTOWANO REJESTRATOR MONITORINGU DO NAPRAWY"},"SA136-018":{"uw":"PH"},"SA137-006":{"pd":"14.12.2026","pg":"18:00","pol":"GDYNIA POST.","uw":"ZDEMONTOWANO TABLICĘ BOCZNĄ WAGON A DO NAPRAWY"},"SA137-009":{"pd":"13.12.2026","pg":"10:00"},"SA138-001":{"pd":"11.12.2026","pg":"12:30","uw":"AWARIA DRZWI NR.2 USZKODZONY WIESZAK SPRZĘGU PRZEWODU ZASILAJĄCEGO, USZKODZONA MALATURA OSŁONY BATERII - CZŁON B PRAWA STRONA"},"SA138-002":{"pd":"09.12.2026","pg":"09:00","pr":"PK","pol":"GDYNIA CIS.","uw":"NIESPRAWNE OGRZEWANIE CZŁON A"},"SA138-003":{"pd":"10.12.2026","pg":"12:45","pr":"PK","pol":"GDYNIA CIS.","uw":"PK"},"SA138-004":{"pr":"POJAZD WYŁĄCZONY DECYZJĄ UTK","pol":"CHOJNICE","uw":"WYŁĄCZONY DECYZJĄ UTK ZGODNIE Z PISMEM DPN - WPOA 511.29.2026 1 DK"},"SA138-005":{"pd":"15.12.2026","pg":"14:30"}}},"lk":{"2026-12-01":{"od":"2026-11-30","rows":{"EN57-1185":{"pol":"MALBORK","km":"109981"},"EN57-1247":{"pol":"SMĘTOWO","km":"33027"},"EN57-1250":{"pol":"SMĘTOWO","km":"65747"},"EN57-1266":{"pol":"GDYNIA CIS.","uw":"WYŁĄCZONA Z RUCHU"},"EN57-1280":{"pol":"SMĘTOWO","km":"260970"},"EN57-1367":{"pol":"GDYNIA CIS.","km":"379031"},"EN57-1380":{"pol":"MALBORK","km":"129263"},"EN57-1392":{"pol":"SMĘTOWO","km":"285462"},"EN57-1450":{"pol":"MALBORK","km":"34743"},"EN57-1482":{"pol":"SMĘTOWO","km":"13472"},"EN57AP-1603":{"pol":"GDYNIA CIS.","uw":"WYŁĄCZONY"},"EN57AP-1618":{"pol":"SMĘTOWO","km":"232423"},"EN57ALd-2208":{"pol":"SŁUPSK","km":"XXX","uw":"P4"},"EN57ALd-2209":{"pol":"SŁUPSK","km":"XXX","uw":"P4"},"EN57ALd-2224":{"pol":"SŁUPSK","km":"XXX","uw":"P4"},"EN57ALd-2233":{"pol":"GDYNIA CIS.","km":"807311"},"36WEhb-005":{"pol":"KARTUZY","km":"263080","ma":"6144","mb":"2253"},"36WEhb-006":{"pol":"GDYNIA POST.","km":"313028","ma":"7259","mb":"7292"},"36WEhb-007":{"pol":"KARTUZY","km":"293752","ma":"6824","mb":"6843"},"36WEhb-008":{"pol":"GDYNIA POST.","km":"231651","ma":"7285","mb":"5314"},"SA133-029":{"pol":"GDYNIA POST.","km":"232973","ma":"55473","mb":"52362"},"SA133-030":{"pol":"GDYNIA POST.","km":"234362","ma":"51595","mb":"52441"},"SA136-013":{"pol":"SOMONINO","km":"305103","ma":"58528","mb":"54528"},"SA136-014":{"pol":"GDYNIA POST.","km":"376511","ma":"55234","mb":"56892"},"SA136-015":{"uw":"WYMIANA ZESTAWÓW KOŁOWYCH"},"SA136-016":{"pol":"GDYNIA POST.","km":"360525","ma":"61234","mb":"60071"},"SA136-017":{"pol":"GDYNIA CIS.","km":"376130","ma":"30664","mb":"60742"},"SA136-018":{"pol":"GDYNIA POST.","km":"333272","ma":"58235","mb":"55351"},"SA136-019":{"pol":"GDYNIA POST.","km":"321772","ma":"60736","mb":"60400"},"SA137-006":{"pol":"GDYNIA CIS.","km":"PK"},"SA137-009":{"pol":"GDYNIA POST.","km":"427324","ma":"17354","mb":"17319"},"SA138-001":{"pol":"WŁADYSŁAWOWO","km":"975593","ma":"41337","mb":"40510"},"SA138-002":{"pol":"HEL","km":"66428","ma":"41439","mb":"40546"},"SA138-003":{"pol":"GDYNIA POST.","km":"34419","ma":"42416","mb":"42387"},"SA138-004":{"pol":"CHOJNICE","uw":"WYŁĄCZONA Z RUCHU"},"SA138-005":{"pol":"HEL","km":"571432","ma":"24134","mb":"24046"}}}}};

/* ====================== SYTUACJA TABOROWA + LICZNIKI ======================
   Jak w pliku dyspozytora: każdy dzień = osobna zakładka „SYTUACJA 13/14.12” (tworzone ręcznie przyciskiem „+ Sytuacja”,
   nowa = kopia poprzedniej, jak kopiowanie arkusza w Excelu), raz w miesiącu zakładka „LICZNIKI 30.11-01.12”
   (km i motogodziny na godz. 6:00). Tylko nasze jednostki: EZT od najniższego numeru, hybrydy 36WEhb, szynobusy SA.
   Ten sam arkusz co Praca / PALIWO / PK+PH: formatowanie, Excel, Ctrl+Z, kopiuj-wklej. Puste pole = podpowiedź (szara). */
const SYTU_F = ['pd', 'pg', 'p2', 'puc', 'pr', 'pol', 'uw'], LK_F = ['pol', 'km', 'ma', 'mb', 'uw'], SY_ID_F = ['lp', 'ser', 'nr'], LK_ID_F = ['lp', 'veh'];
/* domyślna treść kolumn Lp / Seria / Numer (Sytuacja) i Lp / Pojazd (Liczniki) – wpis ręczny ją zastępuje */
function syIdDef(r, k) { if (!r || r.lbl) return ''; if (k === 'lp') return String(r.lp ?? ''); if (r.hala || syFree(r.id)) return ''; if (k === 'ser') return wagSerFull(r.id) || sytuSer(r.id); if (k === 'nr') return wagNrFull(r.id) || r.id.replace(/^.*-/, ''); return ''; }
/* Łatka 10.4: wagon 120A – numer z cyfrą kontrolną (np. 005-3) z numeru inwentarzowego; inne pojazdy bez zmian */
/* wagon 120A jest w Sytuacji / Licznikach Gdyni tylko, gdy w PK+PH ma na ten dzień wpisaną lokalizację Gdynia; bez wpisu – jak w Chojnicach (nie wyświetla się) */
/* 10.44 MECHANIZM (19.12.2026, dyspozytor): wagon rowerowy 120A – tak samo jak autobusy szynowe i EZT: lokalizacja Gdynia w PK+PH (dzień D albo D+1)
   = wagon jest w Sytuacji taborowej (w Licznikach wagonów NIGDY nie ma – nie mają liczników); Chojnice / każda inna miejscowość (oba dni) = wagonu nie ma (znika sam, wraca sam po zmianie na Gdynię).
   Dni sprzed 19.12.2026 – dawna zasada (tylko jawnie wpisana Gdynia), żeby istniejące, zapisane sytuacje wyglądały jak dotąd. */
const WAG_RULE44 = '2026-12-19';
function wagIn(id, day) { if (!day || day < WAG_RULE44) return wagGD(id, day); try { const inG = d => ['GD', 'X', 'UTK', 'NAPR'].includes(MECH.avail(id, d)); return inG(day) || inG(addDays(day, 1)); } /* Gdynia (też wyłączony / naprawa w Gdyni) = jest; Chojnice / inna miejscowość = nie ma */ catch (e) { return wagGD(id, day); } }
function wagGD(id, day) { const o = day && S.avail && S.avail[id] && S.avail[id][day]; return o === 'GD'; }
/* Łatka 10.6 – wagon rowerowy: w kolumnie Seria pełny numer z tabeli wagonów (np. 50 51 21-18), w Numerze końcówka z cyfrą kontrolną */
function wagSerFull(id) { if (!isCoachVeh(id)) return ''; const n = String(id).replace(/^.*-/, ''); const d = typeof WAG120A_DATA !== 'undefined' && WAG120A_DATA[n]; const m = d && /^(.*\S)\s+\d{3}-\d\s*$/.exec(d.inw || ''); return m ? m[1] : ''; }
function wagNrFull(id) { if (!isCoachVeh(id)) return ''; const n = String(id).replace(/^.*-/, ''); const d = typeof WAG120A_DATA !== 'undefined' && WAG120A_DATA[n]; const m = d && /(\d{3}-\d)\s*$/.exec(d.inw || ''); return m && m[1].startsWith(n) ? m[1] : ''; }
function lkIdDef(r, k) { if (!r || r.lbl) return ''; if (k === 'lp') return r.lp + '.'; if (syFree(r.id)) return ''; if (k === 'veh') return sytuSer(r.id) + ' - ' + r.id.replace(/^.*-/, ''); return ''; }
const SYTU_HALA = ['I', 'II', 'III'];
function sytuInit() {
  if (!S.sytu) S.sytu = {}; if (!S.lk) S.lk = {}; try { syFixIds(); } catch (e) { console.warn('syFixIds', e); }
  if (S.settings && !S.settings.sySoft2) { S.settings.sySoft2 = 1; try { syCopySoften(); } catch (e) { console.warn('sySoft2', e); } }
  if (!S.sytuInit) { S.sytuInit = 1; if (typeof SYTU_SEED !== 'undefined') { for (const [d, v] of Object.entries(SYTU_SEED.sy)) if (!S.sytu[d]) { S.sytu[d] = JSON.parse(JSON.stringify(v)); for (const [id, o] of Object.entries(S.sytu[d])) { if (id.startsWith('_') || !o || typeof o !== 'object') continue; const x = {}; if (o.pr) x.pr = 1; if (o.pol) x.pol = 1; if (Object.keys(x).length) o._s = x; } } for (const [d, v] of Object.entries(SYTU_SEED.lk)) if (!S.lk[d]) S.lk[d] = JSON.parse(JSON.stringify(v)); }
    if (typeof SYTU_FMT !== 'undefined') { const st = fmtStore(); for (const [k, v] of Object.entries(SYTU_FMT)) if (!st[k]) st[k] = { ...v }; } }
  // jednorazowo: kolory z wzoru Excela (P2 czerwony, PUC4 niebieski) → domyślne P2 bordo, PUC4 granat; kolory ustawione później ręcznie zostają
  if (S.settings && !S.settings.syP2col) { S.settings.syP2col = 1; const st = S.fmt || {}; for (const [k, f] of Object.entries(st)) if (f && k.startsWith('s|SYTU ')) { const fc = String(f.fc || '').toLowerCase(); if (k.endsWith('|p2') && fc === '#c00000') f.fc = '#7b0a1e'; else if (k.endsWith('|puc') && fc === '#0070c0') f.fc = '#1f3864'; } }
}
function syDefCol(k, fo) { if (fo && fo.fc) { const fc = String(fo.fc).toLowerCase(); if (k === 'p2' && fc === '#c00000') fo.fc = '#7b0a1e'; else if (k === 'puc' && fc === '#0070c0') fo.fc = '#1f3864'; } return fo; }
const sytuDays = () => { sytuInit(); return Object.keys(S.sytu).filter(d => /^\d{4}-\d\d-\d\d$/.test(d)).sort(); };
const lkDays = () => { sytuInit(); return Object.keys(S.lk).filter(d => /^\d{4}-\d\d-\d\d$/.test(d)).sort(); };
const sytuLabel = d => { const n = addDays(d, 1); return `${d.slice(8)}/${n.slice(8)}.${n.slice(5, 7)}`; };
const lkLabel = d => { const o = (S.lk[d] && S.lk[d].od) || addDays(d, -1); return `${o.slice(8)}.${o.slice(5, 7)}-${d.slice(8)}.${d.slice(5, 7)}`; };
const sytuNum = id => { const m = String(id).match(/-(\d+)$/); return m ? +m[1] : 0; };
const sytuSer = id => String(id).replace(/-\d+$/, '');
/* grupy kolorów w Sytuacji / Licznikach: pojazd, który pojawi się w dniu (np. wrócił z Chojnic), dostaje formatowanie (kolor) swojej grupy – raz, potem można zmienić ręcznie */
function syColGrp(id) {
  const x = String(id || '').toUpperCase(), n = +((x.match(/-0*(\d+)$/) || [])[1] || 0);
  if (/^SA133-/.test(x)) return n >= 29 ? 'SA133-029…031' : n >= 25 ? 'SA133-025…028' : 'SA133';
  if (/^SA13[78]-/.test(x)) return 'SA137-138';
  if (/^SA136-/.test(x)) return n >= 13 && n <= 19 ? 'SA136-013…019' : n >= 7 && n <= 9 ? 'SA136-007…009' : 'SA136';
  return typeof vSeries === 'function' ? vSeries(x) || x : x;
}
function syFmtInherit(sh) {
  const fn = sh && sh.cfg && sh.cfg.fmtName; if (!fn || !/^(SYTU|LK) \d{4}-\d\d-\d\d$/.test(fn) || !S.fmt) return;
  const pre = 's|' + fn + '|', rows = (sh.cfg.rows() || []).filter(r => r && r.f && r.id && !r.lbl); if (rows.length < 2) return;
  const has = new Map(); for (const k of Object.keys(S.fmt)) if (k.startsWith(pre)) { const id = k.slice(pre.length, k.lastIndexOf('|')); if (!has.has(id)) has.set(id, []); has.get(id).push(k); }
  S.fmtInh = S.fmtInh || {}; let ch = 0;
  for (const r of rows) {
    const ik = fn + '|' + r.id; if (has.has(r.id) || S.fmtInh[ik]) continue;
    const g = syColGrp(r.id), peer = rows.find(p => p !== r && has.has(p.id) && syColGrp(p.id) === g); if (!peer) { S.fmtInh[ik] = 1; ch++; continue; } S.fmtInh[ik] = 1; /* 10.32: wiersz bez wzoru zapamiętany – format dziedziczą tylko pojazdy dodane później (nie rozlewa się na grupę, Ctrl+Z działa) */
    for (const k of has.get(peer.id)) { const f = JSON.parse(JSON.stringify(S.fmt[k])); delete f.nt; if (Object.keys(f).length) { S.fmt[pre + r.id + k.slice(k.lastIndexOf('|'))] = f; ch++; } }
  }
  if (ch && typeof save === 'function') save();
}
const syFree = id => /^R~/.test(String(id || '')); /* Łatka 10.10: pusty wiersz wstawiony ręcznie (R~grupa~czas) – Seria, Numer i reszta do wpisania */
function sytuGrp(f) { if (syFree(f.id)) return +String(f.id).split('~')[1] || 0; return isElecVeh(f.id) ? 0 : /^36WE/i.test(f.id) ? 1 : isCoachVeh(f) ? 3 : 2; } /* Łatka 10.4: wagony 120A – osobna grupa po SA */
/* Łatka 10.13: każdy pojazd po kolei – seria, potem numer (SA136 → SA137 → SA138; 137-001 przed 137-006), także dodane później –
   w PK+PH, Sytuacji, Licznikach, Taborze; kolejność wg tej samej zasady co Sytuacja */
let _fsK = null, _fsV = null;
function fleetSorted() { const k = S.fleet.length + '|' + S.fleet.map(f => f.id).join(','); if (_fsK === k && _fsV) return _fsV; _fsK = k; return (_fsV = sytuFleet(S.fleet)); }
function fleetOrdMap() { const m = new Map(); fleetSorted().forEach((f, i) => m.set(f, i)); return m; }
function sytuFleet(list) { const R = new Map(); (S.fleet || []).forEach((f, i) => { const k = sytuSer(f.id).toUpperCase(); if (!R.has(k)) R.set(k, i); }); const rk = f => { const k = sytuSer(f.id).toUpperCase(); return R.has(k) ? R.get(k) : 1e6; }; /* EZT / hybrydy: seria (kolejność jak w taborze), potem numer – nowy EN57-1990 na końcu EN57, przed EN57AP */
  return (list || S.fleet).slice().sort((a, b) => sytuGrp(a) - sytuGrp(b) || (+syFree(a.id) - +syFree(b.id)) || (syFree(a.id) && a.id.localeCompare(b.id)) || (sytuGrp(a) === 2 ? sytuSer(a.id).localeCompare(sytuSer(b.id)) : rk(a) - rk(b) || sytuSer(a.id).localeCompare(sytuSer(b.id))) || sytuNum(a.id) - sytuNum(b.id) || a.id.localeCompare(b.id)); }
const SY_GRP_LBL = ['ELEKTRYCZNE ZESPOŁY TRAKCYJNE – EZT', 'HYBRYDOWE ZESPOŁY TRAKCYJNE – 36WEhb', 'SPALINOWE ZESPOŁY TRAKCYJNE – SA', 'WAGONY ROWEROWE – 120A'];
let _syRC = null, _syRK = '';
/* Łatka 10.11 – BEZBŁĘDNY MECHANIZM: usunięty wiersz pojazdu z Gdyni wraca sam, gdy pojazd jeździ w Pracy (D lub D+1)
   albo gdy PO usunięciu zmieniono mu lokalizację w PK+PH (np. ponownie „Gdynia”). Stare usunięcia (bez czasu) nie ukrywają pojazdu z Gdyni. */
function syHidOn(D, id, day) { const t = D && D._hidT && +D._hidT[id]; if (!t) return false; if (t <= (+((S.locT || {})[id]) || 0)) return false; /* później zmieniona lokalizacja w PK+PH – pojazd wraca */
  if (syWorks(id, day)) { const w = D._hidW && D._hidW[id]; return w != null && w === syWorkSig(id, day); } /* 10.14: usunięty zostaje usunięty; wraca, gdy POTEM zmienisz mu plan w Pracy na D / D+1 */ return true; }
function syWorkSig(id, day) { try { const u = fleetUsage().get(id) || {}; return [day, addDays(day, 1)].map(d => ((u[d] || {}).rows || []).map(x => (x.ob && x.ob.id) + ':' + (x.r && (x.r.uid || x.r.nr))).join(',')).join('|'); } catch (e) { return ''; } }
function syWorks(id, day) { if (!day) return false; try { const u = fleetUsage().get(id) || {}; return !!(u[day] || u[addDays(day, 1)]); } catch (e) { return false; } }
function sytuRows(day) {
  const D = (day && S.sytu[day]) || {};
  const key = (day || '') + '|' + (MECH._rev || 0) + '|' + (typeof DATA_REV !== 'undefined' ? DATA_REV : 0) + '|' + S.fleet.length + '|' + S.fleet.map(f => f.id).join(',') + '|' + syCollKey('y') + '|' + JSON.stringify([D._x, D._hn, D._lbl, D._hid, D._hidT, D._xAt, (S.locT || {})]); if (_syRC && _syRK === key) return _syRC;
  const out = []; let lp = 0, g = -1;
  const hid = syDayHid(D); const own = S.fleet.filter(f => !(day && syHideAt(f, day) && syHideAt(f, addDays(day, 1))) && /* Łatka 10.10: sytuacja D/D+1 – pojazd w Gdyni w dniu D albo D+1 (jak w PK+PH) jest w sytuacji */ !(sytuGrp(f) === 3 && !wagIn(f.id, day)) && !(day && f.od && day < f.od) && !(hid.has(f.id) && syHidOn(D, f.id, day))); /* Łatka 10.10: usunięty wiersz wraca sam, gdy pojazd jeździ w Pracy w dniu D lub D+1 */ /* EZT i hybrydy zawsze w sytuacji; pojazd dodany później (f.od) – od dnia dodania */ /* pojazdy w Chojnicach nie wchodzą do sytuacji Gdyni */
  syDedupe(own, D); const ids = new Set(own.map(f => f.id)); const vk = new Set(own.map(f => syVehKey(f.id))); const xv = new Set(syDayX(day).filter(id => !syFree(id))); const xs = syDayX(day).filter(id => !ids.has(id) && !vk.has(syVehKey(id)) && !(syFree(id) && (f => f && (ids.has(f.id) || vk.has(syVehKey(f.id)) || xv.has(f.id)))(syFreeVeh(D[id])))).map(id => ({ id, _x: 1 }));
  for (const f of syAtOrder(sytuFleet(own.concat(xs)), D)) { const gg = sytuGrp(f); if (gg !== g) { g = gg; lp = 0; out.push({ id: 'L:G' + gg, lbl: syLblOf(D, String(gg), SY_GRP_LBL[gg]), grp: gg }); } out.push({ id: f.id, f, lp: ++lp, grp: gg, ...(f._x ? { x: 1 } : {}) }); }
  for (const hz of SYTU_HALA) { out.push({ id: 'L:H' + hz, lbl: syLblOf(D, 'H' + hz, `${hz} RZUT – HALA`), grp: 'H' + hz }); for (let n = 1; n <= syHalaN(day, hz); n++) out.push({ id: `H:${hz}-${n}`, hala: hz, n, lp: n, grp: 'H' + hz }); }
  _syRK = key; return (_syRC = syCollFilter('y', out));
}
let _lkRC = null, _lkRK = '';
function lkRows(d) {
  const LD = (d && S.lk[d]) || {};
  const key = (d || '') + '|' + (MECH._rev || 0) + '|' + S.fleet.map(f => f.id).join(',') + '|' + syCollKey('l') + '|' + JSON.stringify([LD._lbl || null, LD._x || null, LD._hid || null]); if (_lkRC && _lkRK === key) return _lkRC;
  const out = []; let lp = 0, g0 = -1;
  const lkCH = id => !!d && (MECH.isCH(id, d) || MECH.avail(id, d) === 'CH'); /* lokalizacja jak w kolumnie „Lokalizacja” w PK+PH */
  const hid = syDayHid(LD); const own = S.fleet.filter(f => !(lkCH(f.id) && sytuGrp(f) >= 2) && !(sytuGrp(f) === 3) /* 10.44: wagony rowerowe 120A nie mają liczników – w Licznikach nigdy (tylko w Sytuacji) */ && !(d && f.od && addDays(d, -1) < f.od) && !hid.has(f.id)); syDedupe(own, LD.rows); const ids = new Set(own.map(f => f.id)); const xs = (Array.isArray(LD._x) ? LD._x : []).filter(id => !ids.has(id) && !own.some(f => syVehKey(f.id) === syVehKey(id)) && !(S.fleet.some(f => f.id === id && sytuGrp(f) === 2) && lkCH(id))).map(id => ({ id, _x: 1 })); /* pojazd z taboru w Chojnicach (PK+PH) nigdy nie wchodzi do Liczników – także dopisany ręcznie */
  for (const f of sytuFleet(own.concat(xs))) { const g = sytuGrp(f); if (g !== g0) { g0 = g; lp = 0; out.push({ id: g === 2 ? 'L:SZYNOBUSY' : 'L:G' + g, lbl: syLblOf(LD, String(g), SY_GRP_LBL[g]), grp: g }); } out.push({ id: f.id, f, lp: ++lp, grp: g, ...(f._x ? { x: 1 } : {}) }); }
  _lkRK = key; return (_lkRC = syCollFilter('l', out));
}
/* ---- wiersze dodane ręcznie (pojazdy spoza taboru, dodatkowe wiersze w hali) i własne nazwy grup.
   Zapisane w danym dniu (S.sytu[dzień]._x / _hn / _lbl) – nowa zakładka jest kopią, więc przechodzą na kolejne dni; Ctrl+Z cofa. ---- */
/* Łatka 10.12: ten sam pojazd nigdy dwa razy w Sytuacji / Licznikach (np. „SA138-005” i „SA 138-5”) – zostaje wiersz z wpisami */
function syVehKey(id) { const t = String(id || '').match(/[A-Za-z]+|\d+/g) || []; if (t.length < 2 || !/^\d+$/.test(t[t.length - 1])) return String(id || '').toLowerCase(); return t.slice(0, -1).join('').toLowerCase() + '-' + (+t[t.length - 1]); }
function syDedupe(list, D) { const seen = new Map(); for (let i = 0; i < list.length; i++) { const f = list[i]; if (!f || !f.id || /^(R~|H:|L:)/.test(f.id)) continue; const k = syVehKey(f.id); if (!seen.has(k)) { seen.set(k, i); continue; }
    const j = seen.get(k), a = list[j]; const has = x => !!(D && D[x.id] && Object.keys(D[x.id]).some(q => !q.startsWith('_'))); const keepNew = !has(a) && has(f); list[keepNew ? j : i] = null; if (keepNew) seen.set(k, i); }
  for (let i = list.length - 1; i >= 0; i--) if (!list[i]) list.splice(i, 1); return list; }
function syDayX(day) { const D = day && S.sytu[day]; return D && Array.isArray(D._x) ? D._x : []; }
function syHalaN(day, hz) { const D = day && S.sytu[day]; const n = D && D._hn && D._hn[hz] != null ? +D._hn[hz] : NaN; return n >= 0 && n <= 100000 ? n : 3; } /* Łatka 10.4: bez praktycznego limitu wierszy w hali */
const syDayHid = D => new Set(D && Array.isArray(D._hid) ? D._hid : []);
function syLblOf(store, k, def) { const v = store && store._lbl && store._lbl[k]; return typeof v === 'string' && v.trim() ? v : def; }
function syNormVeh(v) { v = String(v || '').trim().replace(/\s+/g, ' '); const m = v.match(/^(.*?[A-Za-z][A-Za-z0-9]*?)\s*[-–\s]\s*(\d{1,5})$/);
  let ser = m ? m[1].replace(/\s+/g, '') : v.replace(/\s+/g, ''); ser = ser.toUpperCase().replace(/ALD$/, 'ALd').replace(/WEHB$/, 'WEhb').replace(/WEBB$/, 'WEbb').replace(/WEB$/, 'WEb');
  const own = S.fleet.find(f => sytuSer(f.id).toLowerCase() === ser.toLowerCase()); if (own) ser = sytuSer(own.id); // pisownia jak w taborze
  return m ? ser + '-' + (+m[2] < 1000 ? String(+m[2]).padStart(3, '0') : String(+m[2])) : ser; }
function syAddRow(day, ri) {
  if (typeof LIVE !== 'undefined' && LIVE.mode === 'view') { liveRoWarn(); return; }
  const sh = VR._sytuSheet; const r = sh && sh.rows[ri != null ? ri : sh.sel.r];
  const hz = r && (r.hala || (r.lbl && String(r.grp).startsWith('H') ? String(r.grp).slice(1) : null));
  if (hz) { const n = syHalaN(day, hz); if (n >= 100000) { toast('Za dużo wierszy w hali', 'warn'); return; }
    sytuUndoable(`Sytuacja: nowy wiersz w hali (${hz} rzut)`, () => { const D = S.sytu[day] = S.sytu[day] || {}; D._hn = { ...(D._hn || {}), [hz]: n + 1 }; });
    toast(`Dodano wiersz ${n + 1} w hali (${hz} rzut) – Ctrl+Z cofa`, 'ok'); return; }
  uiDialog('Dodaj pojazd do sytuacji taborowej (np. jednostka z innego zakładu albo z innej części Polski).\nWpisz serię i numer, np. SA134-012, EN57-1234, 36WEhb-010.\nWiersz zostaje też w kolejnych dniach. Usuwanie: zaznacz wiersz i Ctrl+Delete.', true, '').then(v => {
    if (v == null) return; const id = syNormVeh(v); if (!id || !/[A-Za-z]/.test(id) || !/-\d+$/.test(id) || /[|:]/.test(id) || id.length > 30) { if (String(v).trim()) toast('Wpisz serię i numer pojazdu, np. SA134-012', 'warn'); return; }
    const lc = id.toLowerCase(); const hidId = [...syDayHid(S.sytu[day])].find(x => x.toLowerCase() === lc);
    if (hidId) { sytuUndoable(`Sytuacja: przywrócono ${hidId}`, () => { const D = S.sytu[day]; D._hid = D._hid.filter(x => x !== hidId); if (!D._hid.length) delete D._hid; }); toast(`Przywrócono wiersz ${hidId}`, 'ok'); return; }
    const dupId = S.fleet.map(f => f.id).concat(syDayX(day)).find(x => x.toLowerCase() === lc);
    if (dupId && !sytuRows(day).some(x => x.id === dupId)) { const f = S.fleet.find(x => x.id === dupId); if (f && MECH.isCH(dupId, day)) { /* pojazd z Chojnic – można dopisać do sytuacji Gdyni */ } else { toast(`${dupId} już jest w tej sytuacji (grupa może być zwinięta)`, 'warn'); return; } }
    const vis = sytuRows(day).find(x => !x.lbl && !x.hala && x.id.toLowerCase() === lc); if (vis) { toast(`${vis.id} już jest w tej sytuacji (Lp ${vis.lp})`, 'warn'); const s = VR._sytuSheet; if (s) { const i = s.rows.indexOf(vis); if (i >= 0) s.setSel(i, 1); } return; }
    sytuUndoable(`Sytuacja: dodano ${id}`, () => { const D = S.sytu[day] = S.sytu[day] || {}; D._x = [...(Array.isArray(D._x) ? D._x : []), id]; if (!S.fleet.some(f => f.id === id)) for (const ld of lkDays().filter(x => x.slice(0, 7) >= day.slice(0, 7))) { const L = S.lk[ld]; if (L && !(L._x || []).includes(id)) L._x = [...(L._x || []), id]; } });
    const s = VR._sytuSheet; if (s) { const i = s.rows.findIndex(x => x.id === id); if (i >= 0) s.setSel(i, 3); }
    toast(`Dodano ${id} – wiersz jest też w kolejnych nowych dniach i w Licznikach (Ctrl+Z cofa)`, 'ok'); });
}
/* Łatka 10.11: pusty wiersz stoi tam, gdzie go wstawiono – NAD zaznaczonym wierszem (D._xAt: wiersz → wiersz pod nim), we wszystkich kolejnych dniach */
function syAtOrder(L, D) { const at = D && D._xAt; if (!at || !L.some(f => at[f.id])) return L;
  const out = L.filter(f => !at[f.id]); const pend = L.filter(f => at[f.id]);
  for (let pass = 0; pass < 3 && pend.length; pass++) for (let i = pend.length - 1; i >= 0; i--) { const f = pend[i]; const j = out.findIndex(x => x.id === at[f.id] && sytuGrp(x) === sytuGrp(f)); if (j >= 0) { out.splice(j, 0, f); pend.splice(i, 1); } }
  for (const f of pend) { const g = sytuGrp(f); let j = -1; out.forEach((x, k) => { if (sytuGrp(x) === g) j = k; }); out.splice(j + 1, 0, f); } /* wiersz pod nim zniknął – na koniec grupy */
  return out; }
function syAddFree(day, ri) {
  if (typeof LIVE !== 'undefined' && LIVE.mode === 'view') { liveRoWarn(); return; }
  const sh = VR._sytuSheet; const r = sh && sh.rows[ri != null ? ri : sh.sel.r]; let g = r && typeof r.grp === 'number' ? r.grp : 2;
  const id = 'R~' + g + '~' + Date.now().toString(36);
  let anc = r && !r.lbl && !r.hala && r.id ? r.id : ''; if (r && r.lbl && sh) { const nx = sh.rows.slice((ri != null ? ri : sh.sel.r) + 1).find(x => !x.lbl && !x.hala); if (nx && nx.grp === g) anc = nx.id; } /* nad zaznaczonym wierszem */
  sytuUndoable('Sytuacja: nowy pusty wiersz', () => { const D = S.sytu[day] = S.sytu[day] || {}; D._x = [...(Array.isArray(D._x) ? D._x : []), id]; if (anc) D._xAt = { ...(D._xAt || {}), [id]: anc }; });
  const s = VR._sytuSheet; if (s) { const i = s.rows.findIndex(x => x.id === id); if (i >= 0) s.setSel(i, 1); }
  toast('Wstawiono pusty wiersz – wpisz Serię, Numer i resztę. Zostaje w kolejnych dniach; usuwanie: Ctrl+Delete (Ctrl+Z cofa)', 'ok');
}
function lkAddRow(d) {
  if (typeof LIVE !== 'undefined' && LIVE.mode === 'view') { liveRoWarn(); return; }
  uiDialog('Dodaj pojazd do LICZNIKÓW (np. jednostka z innego zakładu).\nWpisz serię i numer, np. SA134-012. Usuwanie: zaznacz wiersz i Ctrl+Delete.', true, '').then(v => {
    if (v == null) return; const id = syNormVeh(v); if (!id || !/[A-Za-z]/.test(id) || !/-\d+$/.test(id) || /[|:]/.test(id) || id.length > 30) { if (String(v).trim()) toast('Wpisz serię i numer pojazdu, np. SA134-012', 'warn'); return; }
    const lc = id.toLowerCase(); const L0 = S.lk[d] || {}; const hidId = [...syDayHid(L0)].find(x => x.toLowerCase() === lc);
    if (hidId) { sytuUndoable(`Liczniki: przywrócono ${hidId}`, () => { const L = S.lk[d]; L._hid = L._hid.filter(x => x !== hidId); if (!L._hid.length) delete L._hid; }); return; }
    if (lkRows(d).some(x => !x.lbl && x.id.toLowerCase() === lc) || (L0._x || []).some(x => x.toLowerCase() === lc)) { toast(`${id} już jest w tych licznikach`, 'warn'); return; }
    sytuUndoable(`Liczniki: dodano ${id}`, () => { const L = S.lk[d] = S.lk[d] || { od: addDays(d, -1), rows: {} }; delete L._auto; L._x = [...(Array.isArray(L._x) ? L._x : []), id]; });
    const s = VR._lkSheet; if (s) { const i = s.rows.findIndex(x => x.id === id); if (i >= 0) s.setSel(i, 2); } toast(`Dodano ${id} (Ctrl+Z cofa)`, 'ok'); });
}
function lkDelRow(d, r) {
  if (!r) return; if (typeof LIVE !== 'undefined' && LIVE.mode === 'view') { liveRoWarn(); return; }
  if (r.lbl) { toast('Nazwę grupy zmienisz dwuklikiem albo pisząc na pasku', 'warn'); return; }
  uiConfirm(`Usunąć wiersz ${r.id} z tych liczników (i kolejnych)? Ctrl+Z cofa.`).then(ok => { if (!ok) return;
    sytuUndoable(`Liczniki: usunięto ${r.id}`, () => { const L = S.lk[d] = S.lk[d] || { od: addDays(d, -1), rows: {} }; delete L._auto; if (r.x) { L._x = (L._x || []).filter(x => x !== r.id); if (!L._x.length) delete L._x; } else L._hid = [...new Set([...(Array.isArray(L._hid) ? L._hid : []), r.id])]; if (L.rows) delete L.rows[r.id]; const st = fmtStore(); const pa = 's|LK ' + d + '|' + r.id + '|'; for (const k of Object.keys(st)) if (k.startsWith(pa)) delete st[k]; });
    toast(`Usunięto wiersz ${r.id} (Ctrl+Z cofa)`, 'ok'); });
}
function syDelRow(day, r) {
  if (!r) return; if (typeof LIVE !== 'undefined' && LIVE.mode === 'view') { liveRoWarn(); return; }
  if (r.lbl) { toast('Nazwy grupy nie usuwa się – możesz ją zmienić (dwuklik na nazwie)', 'warn'); return; }
  if (r.x) { sytuUndoable(`Sytuacja: usunięto ${r.id}`, () => { const D = S.sytu[day]; D._x = (D._x || []).filter(x => x !== r.id); if (!D._x.length) delete D._x; delete D[r.id]; const st = fmtStore(); const pa = 's|SYTU ' + day + '|' + r.id + '|'; for (const k of Object.keys(st)) if (k.startsWith(pa)) delete st[k]; }); toast(`Usunięto wiersz ${r.id} z tej zakładki (Ctrl+Z cofa)`, 'ok'); return; }
  if (r.hala) { const n = syHalaN(day, r.hala); if (n < 1) return;
    sytuUndoable(`Sytuacja: usunięto wiersz ${r.n} w hali (${r.hala} rzut)`, () => { const D = S.sytu[day] = S.sytu[day] || {}; const H = D._hala = D._hala || {};
      for (let i = r.n; i < n; i++) { const a = H[`${r.hala}-${i + 1}`]; if (a) H[`${r.hala}-${i}`] = a; else delete H[`${r.hala}-${i}`]; } delete H[`${r.hala}-${n}`]; D._hn = { ...(D._hn || {}), [r.hala]: n - 1 };
      const st = fmtStore(); const pre = i => `s|SYTU ${day}|H:${r.hala}-${i}|`; for (let i = r.n; i <= n; i++) { for (const k of Object.keys(st)) if (k.startsWith(pre(i))) delete st[k]; if (i < n) for (const k of Object.keys(st)) if (k.startsWith(pre(i + 1))) st[pre(i) + k.slice(pre(i + 1).length)] = { ...st[k] }; }
      for (const k of Object.keys(st)) if (k.startsWith(pre(n))) delete st[k]; });
    toast('Usunięto wiersz w hali (Ctrl+Z cofa)', 'ok'); return; }
  uiConfirm(`Usunąć wiersz ${r.id} z tej sytuacji (i kolejnych nowych dni)?\nPojazd zostaje w taborze – wróci po „＋ Dodaj wiersz” i wpisaniu ${r.id}. Ctrl+Z cofa.`).then(ok => { if (!ok) return;
    sytuUndoable(`Sytuacja: usunięto wiersz ${r.id}`, () => { const D = S.sytu[day] = S.sytu[day] || {}; D._hid = [...new Set([...(Array.isArray(D._hid) ? D._hid : []), r.id])]; D._hidT = { ...(D._hidT || {}), [r.id]: Date.now() }; D._hidW = { ...(D._hidW || {}), [r.id]: syWorkSig(r.id, day) }; delete D[r.id]; });
    toast(`Usunięto wiersz ${r.id} (Ctrl+Z cofa)`, 'ok'); });
}
function syRename(kind, day, r, initial) {
  if (typeof LIVE !== 'undefined' && LIVE.mode === 'view') { liveRoWarn(); return; }
  if (!r || !r.lbl) { toast('Zaznacz wiersz z nazwą grupy (np. ELEKTRYCZNE ZESPOŁY TRAKCYJNE)', 'warn'); return; }
  const k = String(r.grp); const def = k.startsWith('H') ? `${k.slice(1)} RZUT – HALA` : SY_GRP_LBL[+k];
  uiDialog('Nazwa grupy (puste = nazwa domyślna):', true, initial != null ? initial : r.lbl, { caret: initial != null }).then(v => { if (v == null) return; v = String(v).trim().slice(0, 120);
    sytuUndoable('Zmiana nazwy grupy: ' + (v || def), () => { const st = kind === 'l' ? (S.lk[day] = S.lk[day] || { od: addDays(day, -1), rows: {} }) : (S.sytu[day] = S.sytu[day] || {});
      const L = { ...(st._lbl || {}) }; if (v && v !== def) L[k] = v; else delete L[k]; if (Object.keys(L).length) st._lbl = L; else delete st._lbl; }); });
}
/* Sytuacja: dwuklik na nagłówku kolumny albo tytule – zmiana tekstu (dla wszystkich dni); puste = domyślny */
document.addEventListener('dblclick', e => {
  if (!e.target.closest || !e.target.closest('#sheethost.syhost')) return; const sh = SimpleSheet.active; if (!sh) return;
  const tt = e.target.closest('.sytt'); const th = !tt && e.target.closest('thead th[data-hc]'); if (!tt && !th) return;
  if (th) { const b = th.getBoundingClientRect(); if (e.clientX > b.right - 7 || e.clientX < b.left + 5) return; }
  const col = th ? sh.cols[+th.dataset.hc] : null; if (th && !col) return; e.preventDefault(); e.stopPropagation();
  S.settings = S.settings || {}; const H = S.settings.syHdr = S.settings.syHdr || {};
  const cur = tt ? (S.settings.syTitle || 'SYTUACJA TABOROWA PRS GDYNIA') : (H[col.k] || th.innerText.replace(/\s*\n\s*/g, ' ').trim());
  uiDialog(tt ? 'Tytuł sytuacji taborowej (wszystkie dni). Puste = domyślny.' : 'Nagłówek kolumny (wszystkie dni). Puste = domyślny.', true, cur).then(v => { if (v == null) return; v = String(v).replace(/\s+/g, ' ').trim();
    if (tt) { if (v) S.settings.syTitle = v; else delete S.settings.syTitle; } else { if (v) H[col.k] = v; else delete H[col.k]; } save(); renderSheet(); toast(v ? 'Zmieniono' : 'Przywrócono domyślny'); });
});
document.addEventListener('dblclick', e => {
  const tr = e.target.closest && e.target.closest('tr.sylbl'); if (!tr || e.target.closest('.sytg')) return; const sh = SimpleSheet.active; const td = e.target.closest('td[data-r]'); if (!sh || !td) return;
  const k = curTabKey(); if (!/^[yl]:/.test(k)) return; const row = sh.rows[+td.dataset.r]; if (!row || !row.lbl) return; e.preventDefault(); e.stopImmediatePropagation(); syRename(k[0], k.slice(2), row);
}, true);
/* fioletowe pole „Termin PK – Dzień” = pojazd jeździ na kilometry → w polu „km” */
function syIsPurple(bg) { const m = String(bg || '').match(/^#?([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i); if (!m) return false; const [r, g, b] = [1, 2, 3].map(i => parseInt(m[i], 16)); return b >= g + 6 && r >= g + 2 && b - g <= 90 && Math.min(r, b) > 150; }
const syIsALD = r => !!r && !r.hala && syKmOnly(r); /* 10.27: pole „km” tylko przy pojazdach z cyklem wyłącznie na km (wpis przeglądowy: ALD, hybrydy 36WEhb, SA133-029…031, SA136-013…019) – reszta ma daty */
function syKmCell(day, r) { if (!syIsALD(r)) return false; const st = S.settings || {}; const H = (st.syKmD || {})[r.id]; if (H && day) { let best = null; for (const d of Object.keys(H)) if (d <= day && (best == null || d > best)) best = d; if (best != null) return !!H[best]; } const o = (st.syKm || {})[r.id]; if (o != null) return !!o; return true; } /* 10.53 MECHANIZM (20.12.2026, zgłoszenie dyspozytora – 1367 „PK km” w 21/22 pojawiało się / znikało też w 20/21 i wcześniej): „km” włączone/wyłączone w dniu D działa od D DO PRZODU (S.settings.syKmD[pojazd][dzień]); dni wcześniejsze NIGDY się nie zmieniają. Stare ustawienie syKm (na pojazd) zostaje dla dni bez wpisu. Nie usuwać. */ /* „km” + kropki: wpis km/…… włącza, Delete na pustym polu km wyłącza – na stałe dla pojazdu, kolor tła nic nie zmienia */
function sySetKm(id, on, day) { S.settings = S.settings || {}; if (day) { const D = S.settings.syKmD = S.settings.syKmD || {}; const H = D[id] = D[id] || {}; H[day] = on ? 1 : 0; return; } S.settings.syKm = S.settings.syKm || {}; S.settings.syKm[id] = on ? 1 : 0; } /* pole „km” samo dla pojazdów rozliczanych tylko na km (np. SA133-029…031, SA136-013…019) – kolor ręczny ma pierwszeństwo */
function syHalaTxt(day, r) { const pr = sytuGet(day, r, 'pr'); const rest = ['ser', 'nr', ...SYTU_F].filter(k => k !== 'pr').map(k => sytuGet(day, r, k)).filter(Boolean); return [pr, ...rest].filter(Boolean).join(' · '); }
function syHalaWhite() { for (const [k, v] of Object.entries(S.fmt || {})) if (/^s\|SYTU [^|]+\|H:/.test(k) && v && v.bg) { delete v.bg; if (!Object.keys(v).length) delete S.fmt[k]; } } /* hale domyślnie białe (kolor z importu Excela usuwany) */
function syKmOnly(r) { try { const v = r && !r.hala && MECH.veh(r.id); if (!v) return false; const c = MECH.cycle(v).P1; return !!(c && c.km && !c.dni); } catch (e) { return false; } }
function syPkm(r) { return !!(r && !r.hala && /^SA133-0*(29|30|31)$/i.test(r.id || '')); } /* SA133 PKM – jasnoniebieski wiersz jak w sytuacji */
/* ---- dane ---- */
/* 10.44 MECHANIZM (19.12.2026): zmiana komórki sytuacji w dniu D przechodzi sama na kolejne, skopiowane dni (D+1, D+2…) – tylko tam,
   gdzie komórka nadal jest identyczną kopią poprzedniej wartości z D (inny wpis w D+1 zostaje nietknięty; plan z Pracy w D+1 wygrywa).
   Każda zakładka sytuacji, każdy wiersz (też hala) i każda komórka oprócz Lp. Cofnięcie (Ctrl+Z) cofa też kolejne dni. */
let SY_PROP_BUSY = 0, SY_PROP_REC = null;
/* cofanie / ponawianie: kolejne dni wracają dokładnie do stanu sprzed zmiany (bez ponownego przenoszenia) */
function syPropPut(L, which) { for (const e of (which === 'before' ? L.slice().reverse() : L)) { const D = S.sytu[e.d] = S.sytu[e.d] || {}; const v = e[which] ? JSON.parse(e[which]) : null;
    if (e.hala) { const box = D._hala = D._hala || {}; if (v) box[e.hala] = v; else delete box[e.hala]; if (!Object.keys(box).length) delete D._hala; } else { if (v) D[e.id] = v; else delete D[e.id]; } delete D._auto; }
  /* 10.44 MECHANIZM (19.12.2026): po przywróceniu dni D+1… odświeżyć też lokalizację liczoną z Położenia (MECH) – bez tego dalsze dni pokazywały
     po Ctrl+Z starą wartość z pamięci (np. „PROPX”/PRO zamiast BYDGOSZCZ). Test prop.js. Nie usuwać MECH.invalidate(). */
  try { _agzSyC = new Map(); } catch (e) { } try { MECH.invalidate(); } catch (e) { } }
function syPropG(d, r, k) { return r.hala ? syHalaTxt(d, r) : String(sytuGet(d, r, k) ?? ''); }
function syPropCopy(src, d, r, k) {
  if (r.hala) { const A = S.sytu[src] || {}, key = `${r.hala}-${r.n}`; const o = JSON.parse(JSON.stringify((A._hala || {})[key] || {})); delete o.lp; const D = S.sytu[d] = S.sytu[d] || {}; const box = D._hala = D._hala || {}; const lp = (box[key] || {}).lp; if (lp != null) o.lp = lp; if (Object.keys(o).length) box[key] = o; else delete box[key]; if (!Object.keys(box).length) delete D._hala; delete D._auto; return; }
  if (k === 'pr' || k === 'pol') { const v = syPropG(src, r, k); const clr = !v && syIsClr(src, r, k); sytuSet(d, r, k, v); syClr(d, r, k, clr); const o = syObj(d, r); if (o && v) { o._s = { ...(o._s || {}), [k]: 1 }; for (const f of ['_m', '_ma', '_mw']) if (o[f]) { delete o[f][k]; if (!Object.keys(o[f]).length) delete o[f]; } } return; }
  const so = syObj(src, r) || {}; sytuSet(d, r, k, so[k] || ''); syClr(d, r, k, !!(so._c && so._c[k])); if (so._s && so._s[k] && so[k]) { const o = syObj(d, r); if (o) o._s = { ...(o._s || {}), [k]: 1 }; }
}
function syProp(day, r, c, fn) {
  const k = c && c.k; if (SY_PROP_BUSY || !r || r.lbl || !k || k === 'lp' || !(SYTU_F.includes(k) || SY_ID_F.includes(k))) return fn();
  const kk = r.hala ? 'pr' : k; let old; try { old = syPropG(day, r, kk); } catch (e) { return fn(); }
  /* 10.44 MECHANIZM (19.12.2026): dni D+1, D+2… będące kopią sprawdzane PRZED wpisem – wpis (np. położenie „TOR 265” u pojazdu z Bydgoszczy) zmienia lokalizację pojazdu,
     więc po wpisie kolejne dni pokazywałyby już co innego i zmiana by nie przeszła. Nie przenosić tego sprawdzenia za fn(). */
  const pre = []; try { let pd0 = day; for (let i = 0; i < 400; i++) { const d = addDays(pd0, 1); if (!S.sytu[d]) break; if (syPropG(d, r, kk) !== old && !(k === 'pol' && !r.hala && !String((syObj(day, r) || {}).pol || '') && !String((syObj(d, r) || {}).pol || ''))) break; /* 10.57 MECHANIZM (21.12.2026): Położenie nie wpisane ręcznie ani w D, ani w D+1 (puste, domyślne „GDYNIA CIS.” albo lokalizacja z kalendarza – np. hybryda po Delete) = kopia – wpis w D przechodzi na D+1. Test syp 600×. */
      if (!r.hala && (k === 'pr' || k === 'pol')) { let a = null; try { a = sytuAuto(d, r.id); } catch (e) { } if (a && a[k] && !a._loc) break; } /* plan z Pracy wygrywa; lokalizacja z kalendarza nie blokuje */
      pre.push(d); pd0 = d; } } catch (e) { }
  const res = fn(); SY_PROP_BUSY++;
  try { const nw = syPropG(day, r, kk); if (nw === old) return res; let pd = day;
    /* 10.83 MECHANIZM (dyspozytor 30.12.2026, EN57-1280 „OKOŁO 15 m² GRAFFITI” nie przeszło na 30/31, bo tam było już „P2”): w UWAGACH nowy fragment dopisany w dniu D
       przechodzi też na kolejne dni, które mają już INNY tekst – dopisuje się obok (np. „P2” → „P2 OKOŁO 15 m² GRAFFITI”), nic nie jest kasowane. Tylko dopisanie
       (stary tekst D zostaje na początku albo na końcu), nie zamiana ani kasowanie. Kratka wyczyszczona Delete i dzień, który już ma ten fragment – bez zmian. Ctrl+Z cofa razem. Test uwp83. Nie usuwać. */
    if (k === 'uw' && !r.hala) { try { const o0 = String(old || '').trim(), n0 = String(nw || '').trim(); let fr = '', front = false;
      if (!o0) fr = n0; else if (n0.length > o0.length && n0.startsWith(o0)) fr = n0.slice(o0.length).trim(); else if (n0.length > o0.length && n0.endsWith(o0)) { fr = n0.slice(0, n0.length - o0.length).trim(); front = true; }
      if (fr) { const P = new Set(pre); let d = day; for (let i = 0; i < 400; i++) { d = addDays(d, 1); if (!S.sytu[d]) break; if (P.has(d)) continue; if (syIsClr(d, r, 'uw')) continue; const v = String(sytuGet(d, r, 'uw') ?? ''); if (!v.trim() || v.includes(fr)) continue;
          const D = S.sytu[d]; const b0 = D[r.id] ? JSON.stringify(D[r.id]) : null; let fq = null; try { fq = (S.fmt || {})[`s|SYTU ${d}|${r.id}|uw`]; } catch (e) { } const fx = front; const nv2 = fx ? fr + ' ' + v : v.replace(/\s+$/, '') + ' ' + fr; sytuSet(d, r, 'uw', nv2); /* wyróżniona część tekstu (rt, klucz = tekst) idzie za tekstem; dopisek z przodu przesuwa wyróżnienie o swoją długość */ try { const ru = typeof agmRunsOf === 'function' ? agmRunsOf(fq, v) : null; if (ru && typeof agmRtPut === 'function') { const sh = fx ? fr.length + 1 : 0; agmRtPut(`s|SYTU ${d}|${r.id}|uw`, nv2, ru.map(x => [x[0] + sh, x[1] + sh, x[2]]), null); } } catch (e) { } delete D._auto; if (SY_PROP_REC) SY_PROP_REC.push({ d, hala: null, id: r.id, before: b0, after: D[r.id] ? JSON.stringify(D[r.id]) : null }); } } } catch (e) { console.warn('syPropUw', e); } }
    for (const d of pre) {
      const bx = () => { const D = S.sytu[d] || {}; const v = r.hala ? (D._hala || {})[`${r.hala}-${r.n}`] : D[r.id]; return v ? JSON.stringify(v) : null; }; const b0 = bx();
      syPropCopy(pd, d, r, k); if (!r.hala && (k === 'pr' || k === 'pol') && syPropG(d, r, k) !== nw) { const o = syObj(d, r); if (o && o[k]) { if (o._s) { delete o._s[k]; if (!Object.keys(o._s).length) delete o._s; } o._m = { ...(o._m || {}), [k]: 1 }; } } if (SY_PROP_REC) SY_PROP_REC.push({ d, hala: r.hala ? `${r.hala}-${r.n}` : null, id: r.id, before: b0, after: bx() }); try { if (typeof _agzSyC !== 'undefined' && _agzSyC && _agzSyC.clear) _agzSyC.clear(); } catch (e) { } pd = d; }
  } catch (e) { console.warn('syProp', e); } finally { SY_PROP_BUSY--; }
  return res;
}
/* 10.44: Ctrl+Z przywraca komórkę sytuacji 1:1 (też ukryte znaczniki: wyczyszczenie, plan z chwili czyszczenia, wpis ręczny) */
const SY_FL = ['_s', '_c', '_ca', '_cw', '_ct', '_m', '_ma', '_mw'];
function syFlPut(day, r, k, x) { const D = S.sytu[day] = S.sytu[day] || {}; let box, key; if (r.hala) { box = D._hala = D._hala || {}; key = `${r.hala}-${r.n}`; } else { box = D; key = r.id; }
  const o = box[key] = box[key] || {}; for (const f of SY_FL) { if (f in x.fl) { o[f] = o[f] || {}; o[f][k] = x.fl[f]; } else if (o[f]) { delete o[f][k]; } if (o[f] && !Object.keys(o[f]).length) delete o[f]; }
  if (k === 'pr' && x.nt !== undefined) { if (x.nt == null) delete o._noTr; else o._noTr = x.nt; }
  if (!Object.keys(o).length) delete box[key]; if (r.hala && !Object.keys(box).length) delete D._hala; delete D._auto; try { _agzSyC = new Map(); } catch (e) { } }
/* 10.44 MECHANIZM: nazwa miejscowości wpisana w dzień kalendarza PK+PH (np. TORUŃ, NOWY SĄCZ, KOSZALIN) = lokalizacja pojazdu (nowa miejscowość dopisuje się sama, ze skrótem);
   przeglądy (P1, P2, PH, PK…), liczby i dopiski z cyframi zostają wpisem przeglądu; każda miejscowość poza Gdynią (też Słupsk, Kościerzyna…) = poza Gdynią. Poza Gdynią: wiersz czerwony i 4 kreski „—” (Licznik, Do P1, Km od PK, Prognoza). */
function pkTownLoc(v, id, make) { try { const u = String(v || '').toUpperCase().replace(/\s+/g, ' ').trim(); if (!u || /\d/.test(u)) return null;
    if (/^(P\d?|PH|PK|PUC\d*|SW|UTK|NAPR|X|W|R|KM|GD|GDY|GDYNIA|CH)$/.test(u)) return null; if (/^CHOJNICE$/.test(u)) return isElecVeh(id) ? null : 'CH';
    if (!/^[A-ZĄĆĘŁŃÓŚŹŻ][A-ZĄĆĘŁŃÓŚŹŻ .-]{2,30}$/.test(u) || u.split(' ').length > 3) return null;
    if (/NAPRAW|TOCZ|ZESTAW|PRZEGL|REWIZJ|MYJ|POST[OÓ]J|REZERW|ODSTAW|WY[ŁL][AĄ]CZ|AWARI|USTERK|SERWIS|LAKIER|MALOW|BRAK|WOLNE/.test(u)) return null;
    if (/^GDYNIA/.test(u)) return null; return make ? locCode(locNice(u)) : (locFind(u) || 'NEW'); } catch (e) { return null; } }
/* komórka wyczyszczona przez użytkownika (Delete) – bez podpowiedzi i wartości automatycznych */
function syObj(day, r) { const D = S.sytu[day]; return D ? (r.hala ? (D._hala || {})[`${r.hala}-${r.n}`] : D[r.id]) : null; }
function syIsClr(day, r, k) { if (!r || r.lbl) return false; const o = syObj(day, r); return !!(o && o._c && o._c[k]); }
function syClr(day, r, k, on) { if (!r || r.lbl) return; const D = S.sytu[day] = S.sytu[day] || {}; let box, key; if (r.hala) { box = D._hala = D._hala || {}; key = `${r.hala}-${r.n}`; } else { box = D; key = r.id; }
  const o = box[key] = box[key] || {}; if (on) { o._c = o._c || {}; o._c[k] = 1; if (!r.hala && (k === 'pr' || k === 'pol')) { let a = null; try { a = sytuAuto(day, r.id); } catch (e) { } o._ca = { ...(o._ca || {}), [k]: (a && a[k]) || '' }; o._cw = { ...(o._cw || {}), [k]: syWorkSig(r.id, day) }; o._ct = { ...(o._ct || {}), [k]: Date.now() }; } } else if (o._c) { delete o._c[k]; if (!Object.keys(o._c).length) delete o._c; if (o._ca) { delete o._ca[k]; if (!Object.keys(o._ca).length) delete o._ca; } if (o._cw) { delete o._cw[k]; if (!Object.keys(o._cw).length) delete o._cw; } if (o._ct) { delete o._ct[k]; if (!Object.keys(o._ct).length) delete o._ct; } } /* 10.14: plan z chwili wyczyszczenia – nowszy plan z Pracy wygrywa */
  if (!Object.keys(o).length) delete box[key]; if (r.hala && !Object.keys(box).length) delete D._hala; }
/* Łatka 10.38 – BEZBŁĘDNY MECHANIZM: pojazd z taboru (EZT i spalinowy) bez żadnego pociągu w Pracy (dzień i nazajutrz) i z pustym położeniem
   stoi na Cisowej – Położenie = „GDYNIA CIS.” (nie dotyczy pojazdów Chojnic; wpis ręczny innego położenia zawsze wygrywa) */
function syNoPlan(day, id) { try { const o = fleetUsage().get(id) || {}; const has = d => ((o[d] || {}).rows || []).some(x => x.r && !x.r.strike); return !has(day) && !has(addDays(day, 1)); } catch (e) { return false; } }
function syPolDef(day, r) { try { if (!r || r.lbl || r.hala || !r.id || !(r.f || (S.fleet || []).some(f => f.id === r.id))) return ''; if (MECH.isCH(r.id, day) || MECH.avail(r.id, day) === 'CH') return ''; return syNoPlan(day, r.id) ? 'GDYNIA CIS.' : ''; } catch (e) { return ''; } }
function sytuGet(day, r, k) { const v = sytuGet0(day, r, k); return k === 'pol' && !v ? syPolDef(day, r) : v; } /* zasada dyspozytora: pojazd bez pociągu z pustym Położeniem (też po Delete) = GDYNIA CIS. */
function sytuGet0(day, r, k) {
  if (r.lbl) return ''; const D = S.sytu[day]; const o = D ? (r.hala ? (D._hala || {})[`${r.hala}-${r.n}`] : D[r.id]) : null;
  if (o && o._c && o._c[k]) { if (!r.hala && (k === 'pr' || k === 'pol')) { const a = sytuAuto(day, r.id); const av = (a && a[k]) || ''; /* 10.16: wyczyszczone, a potem zmiana planu w Pracy (inny plan LUB inne kursy) → plan; stare wyczyszczenie bez zapisu planu → plan */ const ct = o._ct && +o._ct[k]; if (av && (!ct || av !== (o._ca || {})[k] || (+((S.vehT || {})[r.id]) || 0) > ct || (o._cw && k in o._cw && o._cw[k] !== syWorkSig(r.id, day)))) return k === 'pr' ? syPrSp(av) : av; } return ''; } /* 10.14: wyczyszczone, potem nowy plan w Pracy → plan */
  const v = (o && o[k]) || ''; if (r.hala || (k !== 'pr' && k !== 'pol')) return v;
  if (v && o._pin && k in o._pin) { if (o._pin[k] === syWorkSig(r.id, day)) return v; } /* 10.71: kopia 1:1 z „Nowy dzień” – dopóki Praca tej jednostki się nie zmieni */
  if (k === 'pr' && v) { const a0 = sytuAuto(day, r.id); if (a0 && a0.pr) { const sp = syPrSplit(v); /* Łatka 10.12: „PH” + plan 90404 → „90404-PH” */
      if (!sp.tr) { if (o && o._noTr && syTrEq(o._noTr, a0.pr)) return sp.note; if (o && o._s && o._s.pr) return SY_KEEP.test(sp.note) ? syPrJoin(a0.pr, sp.note) : syPrSp(a0.pr); /* 10.14: kopia z poprzedniego dnia (np. REZERWA) – plan wygrywa w całości; 10.50: PH/PK/P1–P5/PUC/MYCIE zostaje: „90402 - PH” */ return syPrJoin(a0.pr, sp.note); } /* 10.13: numer usunięty ręcznie (Backspace) nie wraca – wraca dopiero przy zmianie planu */ if (syTrEq(sp.tr, a0.pr)) return syPrJoin(sp.tr, sp.note);
      if (syManWins(day, r.id, k, o, a0) && !syPrTail(sp.tr, a0.pr)) return syPrJoin(sp.tr, sp.note); return syPrJoin(a0.pr, sp.note); /* 10.72: wpis = sam pociąg handlowy z planu („50510”), a w Pracy jest wyjazd PWJ („556122 - 50510”) → pełny plan */ } }
  if (v && syManWins(day, r.id, k, o)) return v; /* wpis ręczny ma pierwszeństwo (ale nie przepisana kopia z poprzedniego dnia) */
  const a = sytuAuto(day, r.id); if (a && a[k]) return k === 'pr' ? syPrSp(a[k]) : a[k];
  if (a && !a._loc && k === 'pr' && /^\d{3,6}(\s*\/\s*\d+)?(\s*[-–,]\s*\d{3,6}(\s*\/\s*\d+)?)*$/.test(String(v).trim())) return ''; /* pojazd w Pracy, ale bez pociągu nazajutrz */
  return v;
}
/* skąd jest wartość: 'auto' (z Pracy), 'man' (wpis ręczny), '' */
/* Łatka 10.11 – BEZBŁĘDNY MECHANIZM: wartość identyczna z poprzednim dniem (tego samego pojazdu) to kopia, nie wpis ręczny –
   gdy Praca ma plan na ten dzień (pociąg nazajutrz / położenie), plan wygrywa. Sprawdzane zawsze, w każdym dniu, miesiącu i roku. */
/* Łatka 10.12 – BEZBŁĘDNY MECHANIZM: numer pociągu z Pracy (D+1) zawsze z przodu, a dotychczasowy wpis (PH, P2, usterka, rezerwa…) zostaje za nim:
   „PH” → „90404-PH”. Wpis z innym numerem pociągu wpisany ręcznie wygrywa; przepisany z poprzedniego dnia – numer z Pracy + dopisek. */
const SY_TR_RE = /^\s*(\d{3,6}(?:\s*\/\s*\d+)?(?:\s*[-–,]\s*\d{3,6}(?:\s*\/\s*\d+)?)*)(?:\s*[-–,:]\s*|\s+|$)/;
/* 10.50 MECHANIZM (20.12.2026, dyspozytor): dopisek PH, PK, P1–P5, PUC, MYCIE w PRACY Sytuacji NIGDY nie znika przez plan z Pracy –
   także gdy był przepisany z poprzedniego dnia. Zmiana planu w Pracy (np. 133-030 „51” zamiast zjazdu na Cisową jedzie na Hel i wraca 90402)
   daje „90402 - PH”, położenie z Pracy (HEL), Uwagi bez zmian. Inne kopie (REZERWA, usterka…) – plan wygrywa w całości jak dotąd. */
const SY_KEEP = /(^|[^A-ZĄĆĘŁŃÓŚŹŻ0-9])(PH|PK|P[1-5]|PUC\d?|MYCIE|MYJNIA)(?![A-ZĄĆĘŁŃÓŚŹŻ])/i;
/* 10.72 MECHANIZM (dyspozytor 25.12.2026, 1247 z GP: w Sytuacji było samo „50510” bez PWJ 556122): wpis, który jest TYLKO końcówką planu z Pracy
   (sam pociąg handlowy, bez numeru PWJ wyjazdu z GP/Cisowej), nie zasłania planu – pokazuje się pełny „556122 - 50510”. Inny wpis ręczny wygrywa jak dotąd. Nie usuwać. */
function syPrTail(tr, plan) { const t = String(tr || '').replace(/\s+/g, ' ').trim(), L = String(plan || '').split(/\s+-\s+/).map(x => x.trim()); return !!t && L.length > 1 && L.slice(1).join(' - ') === t; }
function syPrSplit(v) { const t = String(v || '').trim(); const m = t.match(SY_TR_RE); return m ? { tr: m[1].trim(), note: t.slice(m[0].length).trim() } : { tr: '', note: t }; }
const syTrNums = t => (String(t || '').match(/\d{3,6}/g) || []).join('|');
function syTrEq(a, b) { return syTrNums(a) === syTrNums(b); }
/* Łatka 10.13: zawsze odstęp przy kresce: „90404 - PH”, „wyjazdowy - handlowy”, „90404 - PH + PK” – nic się nie zlewa */
function syPrSp(t) { return String(t || '').replace(/\s*[-–—]\s*/g, ' - ').replace(/\s*\+\s*/g, ' + ').replace(/\s+/g, ' ').trim(); }
function syPrJoin(tr, note) { tr = syPrSp(tr); note = String(note || '').replace(/^[-–—:,\s]+/, ''); return note ? `${tr} - ${syPrSp(note)}` : tr; }
/* Łatka 10.13 – WYGRYWA TO, CO ZROBIONE PÓŹNIEJ: wpis ręczny (wpisany / wklejony) zostaje, dopóki plan z Pracy dla tego pojazdu
   jest taki sam jak w chwili wpisu. Gdy później zmienisz plan w Pracy (np. 90404 → 9400, inne położenie) – pokazuje się plan z Pracy.
   Wartości bez znacznika (stare kopie, wczytane z Excela) – plan z Pracy, jeśli jest. */
function syManWins(day, id, k, o, a0) {
  if (!o || !o._m || !o._m[k]) return !syHasPlan(day, id, k, a0);
  if (!o._ma || !(k in o._ma)) return !syHasPlan(day, id, k, a0);
  /* 10.50 MECHANIZM (20.12.2026): wpis ręczny zostaje tylko, dopóki kursy pojazdu w Pracy (D i D+1) są TE SAME co w chwili wpisu.
     Przeniesienie pojazdu do innego obiegu (np. z 803-1 do 803-3 – oba kończą na Helu) = nowszy plan → plan z Pracy wygrywa. */
  if (o._mw && k in o._mw && o._mw[k] !== syWorkSig(id, day) && syHasPlan(day, id, k, a0)) return false;
  const nz = x => String(x || '').toUpperCase().replace(/\s+/g, ' ').trim(); let a = a0; if (!a) try { a = sytuAuto(day, id); } catch (e) { a = null; }
  return nz(a && a[k]) === nz(o._ma[k]);
}
function syHasPlan(day, id, k, a0) { let a = a0; if (!a) try { a = sytuAuto(day, id); } catch (e) { a = null; } return !!(a && a[k]); }
function syCopied(day, id, k, v) {
  const nz = x => String(x || '').toUpperCase().replace(/\s+/g, ' ').trim(); const w = nz(v); if (!w) return false; const prev = addDays(day, 1 - 2);
  { const o = S.sytu && S.sytu[day] && S.sytu[day][id]; if (o && o._m && o._m[k]) return false; } /* wpisane / wklejone przez dyspozytora – zawsze ręczne */
  const po = S.sytu && S.sytu[prev] && S.sytu[prev][id]; if (po && po[k] && nz(po[k]) === w) return true;
  try { const a = sytuAuto(prev, id); if (a && a[k] && nz(a[k]) === w) return true; } catch (e) { }
  return false;
}
function sytuSrc(day, r, k) { if (r.lbl || r.hala) return ''; const D = S.sytu[day]; const o = D && D[r.id]; if (o && o._c && o._c[k]) return ''; const v = o && o[k]; if (v && !(o._s && o._s[k]) && (!(k === 'pr' || k === 'pol') || syManWins(day, r.id, k, o))) return 'man'; const a = (k === 'pr' || k === 'pol') && sytuAuto(day, r.id); return a && a[k] ? 'auto' : ''; }
const SY_ST = [[/^GDYNIA CISOWA\b/, 'GDYNIA CIS.'], [/^GDYNIA CHYLONIA\b/, 'GDYNIA CHYL.'], [/^GDYNIA GŁÓWNA\b/, 'GDYNIA GŁ.'], [/^GDYNIA POSTOJOWA\b/, 'GDYNIA POST.'], [/^GDAŃSK GŁÓWNY\b/, 'GDAŃSK GŁ.']];
function sytuSt(s) { let t = String(s || '').toUpperCase().replace(/\s+/g, ' ').trim(); for (const [re, v] of SY_ST) if (re.test(t)) return v; return t; }
const syMin = t => { const m = String(t || '').match(/(\d{1,2})[:.](\d{2})/); if (!m) return 0; const x = +m[1] * 60 + +m[2]; return x < 120 ? x + 1440 : x; };
let _syAU = null, _syAC = new Map();
/* sytuacja „d/d+1”: położenie = (od 10.75) stacja startu pierwszego kursu w d+1; bez planu na d+1 – stacja końcowa ostatniego kursu pojazdu w dniu d (gdzie nocuje),
   praca = pierwszy pociąg pojazdu w dniu d+1; bez kursów w d – położenie = stacja startu w d+1 */
function syOff(day, id) { /* 10.13: wyłączony (decyzja UTK / wyłączony / naprawa w PK+PH albo „WYŁĄCZONY” w Sytuacji tego dnia) */
  try { for (const d of [day, addDays(day, 1)]) if (/^(X|UTK|NAPR)$/.test(MECH.avail(id, d) || '')) return true; } catch (e) { }
  const o = S.sytu && S.sytu[day] && S.sytu[day][id]; if (!o) return false; /* MECHANIZM 10.82 (dyspozytor 29.12, SA138-001 „WYŁĄCZA SIĘ OGRZEWANIE…” w Uwagach): wyłączony = CAŁY pojazd – „wyłączony/a” w Pracy albo w Uwagach „(pojazd) wyłączony…”, „wyłączony z ruchu / z eksploatacji / decyzją”. Usterka podzespołu („wyłącza się ogrzewanie”, „wyłączony kompresor”) NIE blokuje planu z Pracy. Nie usuwać. */
  return /WY[ŁL][AĄ]CZON/i.test(String(o.pr || '')) || /(^\s*|POJAZD\s+)WY[ŁL][AĄ]CZON|WY[ŁL][AĄ]CZON[YAE]?\s+(Z\s+(RUCHU|EKSPLOATACJI)|DECYZJ)/i.test(String(o.uw || ''));
}
function sytuAuto(day, id) {
  if (syOff(day, id)) return null; /* 10.13: pojazd wyłączony nie dostaje pociągu ani położenia z Pracy – stoi tam, gdzie stał */
  const U = fleetUsage(); if (U !== _syAU) { _syAU = U; _syAC = new Map(); }
  const Dm0 = S.sytu && S.sytu[day] && S.sytu[day][id]; const ck = day + '|' + id + '|' + (Dm0 && Dm0.pol && !(Dm0._s && Dm0._s.pol) ? Dm0.pol : ''); if (_syAC.has(ck)) return _syAC.get(ck); /* położenie wpisane ręcznie zmienia numer wyjazdowy */
  const o = U.get(id) || {}; const srt = L => (L || []).filter(x => x.r && !x.r.strike).slice().sort((a, b) => syMin(a.r.odj) - syMin(b.r.odj));
  const A = srt((o[day] || {}).rows); let B = srt((o[addDays(day, 1)] || {}).rows); let res = null;
  /* MECHANIZM 10.85 „TYLKO PIERWSZA CZYNNOŚĆ” (dyspozytor 31.12.2026, IMG_8313: rezerwa na Cisowej po przeglądzie hamulca, później użyta do zjazdu/pociągu):
     Praca i Położenie w Sytuacji d/d+1 biorą tylko PIERWSZĄ czynność pojazdu w d+1 – pojazd zaczyna dzień od początku obiegu (przed jego pierwszym kursem
     nie ma w tym obiegu wcześniejszego pociągu handlowego, który kursuje i nie jest „X”). Pojazd wpisany dopiero do późniejszego kursu (wymiana, zjazd do GP,
     pociąg po południu) ani same przejazdy / zjazdy bez pociągu handlowego nie zmieniają Sytuacji – zostaje to, co było (np. REZERWA, GDYNIA CIS.). Dzień d (nocleg) bez zmian. Nie usuwać. */
  try { const d1 = addDays(day, 1), x0 = B[0]; if (x0 && x0.ob && x0.ob.rows) { const t0 = syMin(x0.r.odj); const prev = x0.ob.rows.some(r => r !== x0.r && !r.strike && /^R/i.test(r.rodz || '') && syMin(r.odj) < t0 && runsOn(r, d1) && !/^X$/i.test(String(getCell(x0.p, r.uid, d1) || '').trim())); if (prev) B = []; } if (B.length && !B.some(x => x.r.nr && /^R/i.test(x.r.rodz || ''))) B = []; /* same przejazdy / manewry / zjazdy (bez pociągu handlowego) – Sytuacja sztywna jak od pierwszego wpisu */ } catch (e) { }
  if (!A.length && !B.length && isElecVeh(id) && !MECH.isCH(id, day) && !/^(X|UTK)$/.test(MECH.avail(id, day) || '')) res = { pr: '', pol: '', _np: 1, src: ['brak pociągów w Pracy na ' + plDate(day) + ' i ' + plDate(addDays(day, 1)) + ' – EZT stoi na Cisowej'] }; /* 10.14: EZT bez planu – bez szarych podpowiedzi; 10.38: położenie NIE z automatu – wpisane / przepisane położenie (np. SŁUPSK, naprawa) zawsze zostaje, „GDYNIA CIS.” tylko gdy pole puste (syPolDef) */
  if (A.length || B.length) {
    res = { pr: '', pol: '', src: [] };
    if (A.length) { const l = A[A.length - 1].r; res.pol = sytuSt(l.do); res.src.push(`${plDate(day)}: ostatni kurs ${l.nr || ''} → ${l.do || ''} (obieg ${A[A.length - 1].ob.id})`); }
    if (B.length) { const tr = B.find(x => x.r.nr && /^R/i.test(x.r.rodz || '')) || B.find(x => x.r.nr && !/MAN|^P/i.test(x.r.rodz || '')) || B.find(x => x.r.nr) || B[0]; res.pr = String(tr.r.nr || ''); { const i = B.indexOf(tr), dep = x => stDep(x) || String(x || '').toLowerCase().replace(/[.\s]+/g, ' ').trim(); /* 10.14: wyjazd z każdej stacji (GP, Cisowa, Kartuzy…), nie tylko z bazy */
        const cand = B.slice(0, i).filter(x => x.r.nr && /^P/i.test(x.r.rodz || '') && dep(x.r.od) && normNr(x.r.nr) && normNr(x.r.nr) !== normNr(tr.r.nr));
        const Dm = S.sytu && S.sytu[day] && S.sytu[day][id], man0 = Dm && Dm.pol && !(Dm._s && Dm._s.pol) ? Dm.pol : '';
        /* MECHANIZM 10.82 (dyspozytor 29.12, EN57-1392: w Sytuacji samo „55724” bez wyjazdu 556222 z Cisowej): położenie wpisane ręcznie, które przegrało
           z nowszym planem w Pracy (plan zmieniony po wpisie – na ekranie jest już położenie z Pracy), NIE wybiera numeru wyjazdowego. Numer wyjazdowy
           zawsze pasuje do położenia, które widać. Dane nie są zmieniane. Nie usuwać. */
        const man = man0 && !(Dm._m && Dm._m.pol && Dm._mw && 'pol' in Dm._mw && Dm._mw.pol !== syWorkSig(id, day)) ? man0 : '';
        /* 10.14: plan na D+1 zaczyna się wyjazdem z GP / Cisowej (np. 556162 Gdynia Post. → Gdynia Gł.) – pojazd stoi TAM: położenie = GP/Cisowa, numer wyjazdowy przed pociągiem (wpis ręczny położenia ma pierwszeństwo) */
        const f0 = B[0] && B[0].r, d0 = !man && f0 && f0.nr && /^P/i.test(f0.rodz || '') && dep(f0.od) && B.indexOf(tr) > 0 ? f0.od : '';
        const pos = man || d0 || (A.length && !(typeof syZjAmb === 'function' && syZjAmb(A)) ? A[A.length - 1].r.do : '');
        if (d0) { res.pol = sytuSt(d0); res.dep0 = 1; } /* wpis ręczny położenia; zjazd do GP albo Cisowej (oba kursy z pojazdem) – nieznane */
        let wy = null; if (cand.length) { if (pos) wy = cand.filter(x => dep(x.r.od) === dep(pos)).pop() || null; else if (new Set(cand.map(x => dep(x.r.od))).size === 1) wy = cand[cand.length - 1]; else res.src.push('wyjazd z GP albo z Cisowej – wpisz położenie, a program dobierze numer wyjazdowy'); }
        if (wy && res.pr) res.pr = `${wy.r.nr} - ${res.pr}`; } /* wyjazd z GP / Cisowej: numer wyjazdowy - numer handlowy */ if (!res.dep0 && (!A.length || sytuSt(B[0].r.od) !== res.pol)) { if (A.length) res.src.push(`położenie wg pierwszego kursu ${B[0].r.nr || ''} z ${B[0].r.od || ''} (${plDate(addDays(day, 1))}) – nie wg ostatniego kursu dnia`); res.pol = sytuSt(B[0].r.od); } /* 10.75 MECHANIZM (dyspozytor 26.12.2026: „autobus nocował we Władysławowie na 9400, a w Położeniu Gdańsk Wrzeszcz”): POŁOŻENIE = stacja startu PIERWSZEGO kursu jednostki w Pracy na D+1 (tam nocuje), nie koniec ostatniego kursu w D – późny wpis jednostki w innym obiegu nie zmienia położenia. Bez planu na D+1 – jak dawniej (koniec ostatniego kursu). Wpis ręczny ma pierwszeństwo. Nie usuwać. */ delete res.dep0; res.src.push(`${plDate(addDays(day, 1))}: pierwszy pociąg ${tr.r.nr || ''} ${tr.r.od || ''} ${tr.r.odj || ''} (obieg ${tr.ob.id})`); }
  }
  _syAC.set(ck, res); return res;
}
function sytuSet(day, r, k, v) {
  if (r.lbl) return;
  /* 10.71 MECHANIZM (dyspozytor 23.12.2026: „spacja działa tylko raz”): w UWAGACH kilka spacji pod rząd ZOSTAJE (np. „PK     ZDEMONTOWANY…”) – jak w Excelu.
     Inne pola Sytuacji jak dawniej (spacje scalane). Zapisane dane się nie zmieniają. Nie usuwać. */
  const D = S.sytu[day] = S.sytu[day] || {}; v = k === 'uw' ? String(v ?? '').replace(/[^\S ]+/g, ' ').replace(/^\s+|\s+$/g, '') : String(v ?? '').replace(/\s+/g, ' ').trim();
  let box, key; if (r.hala) { box = D._hala = D._hala || {}; key = `${r.hala}-${r.n}`; } else { box = D; key = r.id; }
  let disp0 = '', a00 = null; if (!r.hala && k === 'pr') { try { const oo = box[key]; if (!(oo && oo._c && oo._c.pr)) disp0 = sytuGet(day, r, 'pr'); a00 = sytuAuto(day, r.id); } catch (e) { } }
  delete D._auto; const o = box[key] = box[key] || {}; if (v) o[k] = v; else delete o[k];
  if (!r.hala && k === 'pr') { const nz = x => String(x || '').toUpperCase().replace(/\s+/g, ' ').trim(); const s0 = syPrSplit(disp0), s1 = syPrSplit(v); if (v && !s1.tr && a00 && a00.pr && s0.tr && syTrEq(s0.tr, a00.pr) && nz(s0.note) === nz(v)) o._noTr = a00.pr; else delete o._noTr; } /* 10.13: dyspozytor usunął numer pociągu z Pracy, dopisek został */
  if (!r.hala && (k === 'pr' || k === 'pol')) { if (v) { o._m = { ...(o._m || {}), [k]: 1 }; let pa = ''; try { const a = sytuAuto(day, r.id); pa = (a && a[k]) || ''; } catch (e) { } o._ma = { ...(o._ma || {}), [k]: pa }; o._mw = { ...(o._mw || {}), [k]: syWorkSig(r.id, day) }; } else if (o._m) { delete o._m[k]; if (!Object.keys(o._m).length) delete o._m; } if (!v && o._ma) { delete o._ma[k]; if (!Object.keys(o._ma).length) delete o._ma; } if (!v && o._mw) { delete o._mw[k]; if (!Object.keys(o._mw).length) delete o._mw; } } /* Łatka 10.11: znacznik wpisu ręcznego */ if (k === 'pol' && !r.hala) MECH.invalidate(); /* położenie z Sytuacji od razu w PK+PH, Licznikach, PALIWIE */
  if (o._s) { delete o._s[k]; if (!Object.keys(o._s).length) delete o._s; } if (o._pin) { delete o._pin[k]; if (!Object.keys(o._pin).length) delete o._pin; } /* 10.71: wpis ręczny – już nie kopia */
  if (!Object.keys(o).length) delete box[key]; if (r.hala && !Object.keys(box).length) delete D._hala;
  if (!r.hala && syFree(r.id) && (k === 'ser' || k === 'nr')) syFreeMerge(day, r.id);
}
/* Łatka 10.14 – NIEZAWODNY MECHANIZM: seria i numer = tożsamość wiersza.
   Wklejenie / wpis serii i numeru innego pojazdu NIE przemianowuje wiersza – cały wklejany wiersz trafia do pojazdu o tej serii i numerze
   (pojazd ukryty albo niewidoczny – zostaje pokazany; pusty wiersz-zastępca znika). Wklejona pusta komórka PRACA/Położenie nie blokuje planu z Pracy. */
function syRowVeh(day, sh, f) { let r = sh && sh.rows.find(x => x.id === f.id && !x.lbl && !x.hala); if (r) return r;
  const D = S.sytu[day] = S.sytu[day] || {}; if (Array.isArray(D._hid)) { D._hid = D._hid.filter(x => x !== f.id); if (!D._hid.length) delete D._hid; } if (D._hidT) delete D._hidT[f.id];
  if (!sytuRows(day).some(x => x.id === f.id)) D._x = [...new Set([...(Array.isArray(D._x) ? D._x : []), f.id])]; _syRC = null;
  return { id: f.id, f, grp: sytuGrp(f) }; }
function syMapChanges(day, ch, label, sh) {
  const paste = /wklej|wypełn/i.test(String(label || '')); const by = new Map(); for (const x of ch) { if (!by.has(x.row)) by.set(x.row, []); by.get(x.row).push(x); }
  const out = [], drop = []; let warn = false;
  for (const [row, xs] of by) {
    const ids = xs.filter(x => x.col && (x.col.k === 'ser' || x.col.k === 'nr'));
    if (!row || row.lbl || row.hala || !ids.length) { out.push(...xs); continue; }
    if (ids.every(x => String(x.v ?? '').trim() === '')) { out.push(...xs); continue; } /* 10.26: Delete w Serii / Numerze czyści komórkę (Ctrl+Z przywraca) */
    const isF = S.fleet.some(f => f.id === row.id), free = syFree(row.id); if (!isF && !free) { out.push(...xs); continue; }
    const cur = k => { const x = ids.find(y => y.col.k === k); const v = x ? String(x.v ?? '').replace(/\s+/g, ' ').trim() : ''; if (x) return v; return String(sytuGet(day, row, k) || '').trim() || syIdDef(row, k); };
    const ser = cur('ser'), nr = cur('nr'); let t = null; if (ser && nr) { try { t = vehFindOwn(ser + '-' + nr) || vehFindOwn(ser + nr); } catch (e) { } }
    const rest = xs.filter(x => !ids.includes(x));
    if (free) { if (!t) { out.push(...xs); continue; } const tr = syRowVeh(day, sh, t); if (sh && sh._redir) sh._redir.set(row, tr); out.push(...rest.map(x => ({ ...x, row: tr }))); drop.push([row.id, t]); continue; }
    if (!t || t.id === row.id) { if (!t && (ser || nr)) warn = true; out.push(...rest); continue; } /* własny pojazd albo nieznany numer – seria/numer z taboru zostają */
    { const tr = syRowVeh(day, sh, t); if (sh && sh._redir) sh._redir.set(row, tr); out.push(...rest.map(x => ({ ...x, row: tr }))); }
  }
  if (drop.length) { const D = S.sytu[day]; for (const [id, t] of drop) { if (!D) break; try { syFreeMerge(day, id, t); } catch (e) { } if (D) { delete D[id]; if (Array.isArray(D._x)) D._x = D._x.filter(x => x !== id); if (D._xAt) delete D._xAt[id]; } } _syRC = null; } /* 10.25: pusty wiersz z serią i numerem pojazdu z taboru – jego wpisy (np. uwaga) przechodzą do pojazdu, pusty wiersz znika (bez dubla) */
  if (paste) for (const x of out) if (x.col && (x.col.k === 'pr' || x.col.k === 'pol') && (x.v === '' || x.v == null)) x.v = '\u0002';
  if (warn) toast('Seria i numer pojazdu z taboru są stałe – inny pojazd dodasz przez „＋ Dodaj wiersz” albo wklejając go w pusty wiersz', 'warn');
  return out;
}
/* naprawa danych: wiersz pojazdu z wpisaną serią/numerem INNEGO pojazdu (np. przesunięte wklejenie) – wpisy przechodzą do tego pojazdu,
   tak jak widział je dyspozytor; jednorazowo zdjęte masowe „wyczyszczenia” PRACA/Położenie z takiego wklejenia */
let _syFixT = 0;
function syFixIds(force) {
  if (!force && Date.now() - _syFixT < 1500) return; _syFixT = Date.now(); if (!S.sytu || !S.fleet) return; let any = false;
  const fl = new Map(S.fleet.map(f => [f.id, f]));
  for (const [day, D] of Object.entries(S.sytu)) { if (!/^\d{4}-\d\d-\d\d$/.test(day) || !D || typeof D !== 'object') continue;
    const mv = [];
    for (const [id, o] of Object.entries(D)) { if (id[0] === '_' || !fl.has(id) || !o || typeof o !== 'object' || !(o.ser || o.nr)) continue;
      const r = { id }; const ser = String(o.ser || '').trim() || syIdDef(r, 'ser'), nr = String(o.nr || '').trim() || syIdDef(r, 'nr');
      let t = null; try { t = vehFindOwn(ser + '-' + nr) || vehFindOwn(ser + nr); } catch (e) { }
      if (t && t.id === id) { delete o.ser; delete o.nr; any = true; if (!Object.keys(o).length) delete D[id]; continue; }
      if (t && fl.has(t.id)) mv.push([id, t.id]); }
    if (S.settings && !(S.settings.syC14 || {})[day]) { for (const [id, o] of Object.entries(D)) { if (id[0] === '_' || !o || !o._c || o._ca) continue; for (const k of ['pr', 'pol']) if (o._c[k]) { let a = null; try { a = sytuAuto(day, id); } catch (e) { } if (a && a[k]) { delete o._c[k]; any = true; } } if (o._c && !Object.keys(o._c).length) delete o._c; } }
    if (!mv.length) continue; any = true;
    const src = new Map(mv.map(([a]) => [a, D[a]])); for (const [a] of mv) delete D[a];
    try { const st = fmtStore(), pre = id => 's|SYTU ' + day + '|' + id + '|', fo = new Map(); /* 10.14: kolory/format wiersza idą za danymi do właściwego pojazdu */
      for (const [a] of mv) { const o = {}; for (const k of Object.keys(st)) if (k.startsWith(pre(a))) { o[k.slice(pre(a).length)] = st[k]; delete st[k]; } fo.set(a, o); }
      for (const [a, b] of mv) { const o = fo.get(a) || {}; if (!Object.keys(o).length) continue; if (!mv.some(([x]) => x === b)) for (const k of Object.keys(st)) if (k.startsWith(pre(b))) delete st[k]; for (const [c, f] of Object.entries(o)) st[pre(b) + c] = f; } } catch (e) { }
    for (const [a, b] of mv) { const o = { ...src.get(a) }; delete o.ser; delete o.nr; const T = D[b]; if (!T) D[b] = o; else { for (const [k, v] of Object.entries(o)) { if (k[0] === '_' && v && typeof v === 'object') T[k] = { ...v, ...(T[k] || {}) }; else if (T[k] == null || T[k] === '') T[k] = v; } }
      if (Array.isArray(D._hid)) { D._hid = D._hid.filter(x => x !== b); if (!D._hid.length) delete D._hid; } if (D._hidT) delete D._hidT[b]; }
    _syRC = null; for (const [, b] of mv) { try { if (!sytuRows(day).some(x => x.id === b)) D._x = [...new Set([...(Array.isArray(D._x) ? D._x : []), b])]; } catch (e) { } } /* wiersz, który dyspozytor widział, zostaje widoczny */
    if (S.settings && !(S.settings.syFix14 || {})[day]) { const ws = Object.entries(D).filter(([k, o]) => k[0] !== '_' && o && o._c && (o._c.pr || o._c.pol) && !o.pr && !o.pol); if (ws.length >= 5) for (const [, o] of ws) { delete o._c.pr; delete o._c.pol; if (!Object.keys(o._c).length) delete o._c; } }
  }
  if (S.settings) { const F = S.settings.syFix14 = S.settings.syFix14 || {}, F2 = S.settings.syC14 = S.settings.syC14 || {}; for (const d of Object.keys(S.sytu)) if (/^\d{4}-/.test(d)) { F[d] = 1; F2[d] = 1; } }
  if (any) { _syRC = null; try { MECH.invalidate(); } catch (e) { } try { save(); } catch (e) { } }
}
/* Łatka 10.13: w pusty wiersz wpisano serię i numer pojazdu z taboru (np. SA138 / 005) – to ten pojazd, nie drugi wiersz:
   wiersze łączą się w jeden (wpisy z pustego wiersza przechodzą do pojazdu, gdy tam puste); pojazd niewidoczny – zostaje dodany */
function syFreeVeh(o) { if (!o || !o.ser || !o.nr || typeof vehFindOwn !== 'function') return null; try { return vehFindOwn(o.ser + '-' + o.nr); } catch (e) { return null; } }
function syFreeMerge(day, fid, f0) {
  const D = S.sytu[day]; if (!D) return false; const o = D[fid] || {}; const f = f0 || syFreeVeh(o); if (!f) return false; /* 10.25: f0 – pojazd wskazany przy wpisie/wklejeniu */
  const V = D[f.id] = D[f.id] || {}; for (const k of ['pd', 'pg', 'p2', 'puc', 'pr', 'pol', 'uw']) if (o[k] && !V[k]) { V[k] = o[k]; if (k === 'pr' || k === 'pol') V._m = { ...(V._m || {}), [k]: 1 }; }
  if (!Object.keys(V).length) delete D[f.id];
  try { const st = fmtStore(), pa = 's|SYTU ' + day + '|' + fid + '|', pb = 's|SYTU ' + day + '|' + f.id + '|'; for (const k of Object.keys(st)) if (k.startsWith(pa)) { const c = k.slice(pa.length); if (!st[pb + c]) st[pb + c] = st[k]; delete st[k]; } } catch (e) { } /* 10.14: kolory idą za danymi */
  delete D[fid]; if (Array.isArray(D._x)) D._x = D._x.filter(x => x !== fid); if (D._xAt) delete D._xAt[fid];
  const vis = sytuRows(day).some(x => x.id === f.id); if (!vis) { D._x = [...(D._x || []), f.id]; if (D._hidT) delete D._hidT[f.id]; if (Array.isArray(D._hid)) D._hid = D._hid.filter(x => x !== f.id); }
  setTimeout(() => { try { toast(`${f.id} – połączono z wierszem pojazdu (bez dubla)`, 'ok'); renderSheet(); } catch (e) { } }, 0); return true;
}
/* PK+PH: dzień wyczyszczony przez użytkownika (Delete) – bez podpowiedzi obiegu / prognozy */
/* PK+PH: wpis ręczny w kolumnach wyliczanych (Do P1, Km od PK, Prognoza, P1/P2/PH, świadectwo); '' = wyczyszczone, brak = wyliczone */
/* prognoza wg dni cyklu w kalendarzu PK+PH (EZT / 36WEhb bez wyliczania km): „P1?” w dniu terminu, „P1!” dziś, gdy po terminie */
function pkNxMark(id, d, v) {
  const t = todayIso(); if (d < t) return ''; const out = [];
  for (const typ of ['P1', 'P2', 'PH']) {
    if (new RegExp('\\b' + typ + '\\b').test(String(v).toUpperCase().replace(/\bPK\b/, 'P1'))) continue;
    let st = MECH.status(id, typ, t); if (!st || !st.due || !st.last) continue;
    { const fut = MECH.events(id, typ).filter(e => e.d > t).map(e => e.d); /* przegląd wpisany naprzód (np. jutro – 8. doba): prognoza liczy się od niego */
      if (fut.length) { const tolD = 1 + ((st.cyc && st.cyc.tolDni) || 0);
        if (fut[0] <= addDays(st.due, tolD) && d < fut[0]) continue;
        const b = fut.filter(x => x < d).pop(); if (b) { const s2 = MECH.status(id, typ, b); if (s2 && s2.due) st = s2; } } }
    if (st.due === d && st.due >= t) out.push(`<span class="pknx" title="${typ} wg cyklu (${esc(st.cyc.opis || '')}) – ostatni ${plDate(st.last)}. To prognoza: gdy przegląd zrobiony, wpisz ${typ} (Alt+P).">${typ}?</span>`);
    else if (st.due < t && d === t) out.push(`<span class="pknx late" title="${typ} po terminie: wg cyklu był ${plDate(st.due)} (ostatni ${plDate(st.last)}). Wpisz ${typ}, gdy wykonany.">${typ}!</span>`);
  }
  return out.join(' ');
}
/* tabela CYKL PRZEGLĄDÓW na końcu PK+PH: jedna komórka (cykl / ostatni / następny / zostało) dla P1, P2, PH */
function pkCycCell(r, typ, q, at) {
  const f = MECH.veh(r.id); if (!f) return { text: '' };
  const cyc = MECH.cycle(f)[typ]; const nd = { html: '<span class="muted">nie dotyczy</span>', raw: '', title: `Seria ${f.ser}: brak przeglądu ${typ} w cyklu` };
  if (!cyc) return q === 'cyk' ? nd : { html: '<span class="muted">—</span>', raw: '' };
  if (q === 'cyk') { const o = String(cyc.opis || '').replace(/\s*\(.*?\)\s*$/, ''); return { text: o, raw: o, title: `${typ} – ${cyc.opis || o}` }; }
  const st = MECH.status(r.id, typ, at);
  if (q === 'ost') { if (!st || !st.last) return { html: '<span class="muted">brak wpisu</span>', raw: '', title: `Wpisz ${typ} w kalendarzu w dniu wykonania – od tego dnia liczy się cykl` }; return { text: plDate(st.last), raw: plDate(st.last), title: `Ostatni ${typ}: ${plDate(st.last)} (${DOW[dow(st.last)].toLowerCase()})` }; }
  let F = null; try { F = MECH.forecast(r.id); } catch (e) { }
  const byD = st && st.due ? st.due : null, byK = F && F.next && F.next[typ] ? F.next[typ] : null;
  if (q === 'nast') {
    const c = [byD && { d: byD, w: 'wg dni' }, byK && byK !== byD && { d: byK, w: 'wg km z Pracy' }].filter(Boolean).sort((a, b) => a.d.localeCompare(b.d));
    if (!c.length && st && st.kmLeft != null && cyc.km) { let cnt = null; try { cnt = MECH.counter(r.id, at); } catch (e) { } if (cnt != null && isFinite(cnt)) { const at2 = Math.round(cnt + st.kmLeft); return { html: `<span class="fct">przy ${NF0.format(at2)} km</span> <span class="small">licznika</span>`, raw: NF0.format(at2) + ' km', title: `${typ} wg km: przy stanie licznika ok. ${NF0.format(at2)} km (dziś ${NF0.format(Math.round(cnt))} km + zostało ${NF0.format(st.kmLeft)} km). Dokładna data pojawi się, gdy w Pracy będą km pojazdu.` }; } }
    if (!c.length) return { html: `<span class="muted">${st && st.last ? (cyc.km && !cyc.dni ? 'wg km – brak km w Pracy' : '—') : 'wpisz ostatni ' + typ}</span>`, raw: '', title: cyc.km && !cyc.dni ? `${typ} tylko wg km (${cyc.opis}) – termin pojawi się, gdy w Pracy są km pojazdu` : `Brak ostatniego ${typ} – wpisz go w kalendarzu` };
    const n = c[0]; const late = n.d < todayIso(); const soon = !late && daysBetween(todayIso(), n.d) <= 1;
    const tol = st && st.until ? ` (najpóźniej ${st.until})` : cyc.tolDni ? ` (najpóźniej ${plDate(addDays(n.d, cyc.tolDni)).slice(0, 5)})` : cyc.tolH ? ` (±${cyc.tolH} h)` : '';
    return { html: `<span class="fct ${late ? 'fcerr' : soon ? 'fcwarn' : ''}">${plDate(n.d).slice(0, 5)} ${DOW_S[dow(n.d)]}</span> <span class="small">${n.w}${tol}</span>`, raw: plDate(n.d), title: c.map(x => `${typ} ${x.w}: ${plDate(x.d)}`).join('\n') + (c.length > 1 ? '\nLiczy się wcześniejszy termin (co pierwsze).' : '') };
  }
  if (q === 'zost') {
    if (!st) return { text: '' };
    const p = []; if (st.kmLeft != null) p.push(st.kmLeft >= 0 ? NF0.format(st.kmLeft) + ' km' : 'przekroczono o ' + NF0.format(-st.kmLeft) + ' km'); if (st.dniLeft != null) p.push(st.dniLeft >= 0 ? st.dniLeft + ' dni' : 'po terminie ' + (-st.dniLeft) + ' dni');
    if (!p.length) return { html: `<span class="muted">wpisz ostatni ${typ}</span>`, raw: '', title: st.parts.join(' · ') + ` – wpisz ${typ} w kalendarzu w dniu wykonania` };
    const c = { ok: 'ok', warn: 'warn', err: 'err', unk: 'inf' }[st.lv] || 'inf'; const t = p.join(' / ');
    return { html: `<span class="chip ${c}">${esc(t)}</span>`, raw: t, title: st.parts.join(' · ') };
  }
  return { text: '' };
}
const PK_OVK = ['k1', 'kpk', 'nx', 'P1', 'P2', 'PH', 'sw'];
/* 10.44 MECHANIZM (19.12.2026, dyspozytor): grupy taboru w PK+PH oddzielone czarną kreską przez CAŁY wiersz (Pojazd … Prognoza + kalendarz):
   SA (spalinowe) | wagony rowerowe 120A (nagłówek grupy i wagony; zwinięte też) | hybrydy 36WEhb | EZT (elektryczne). Działa dla każdego miesiąca i roku, także dla nowych pojazdów. */
function pkGrp(r) { if (!r) return ''; if (r.lbl) return 'W'; const id = String(r.id || ''), ser = String(r.ser || ''); if (/^120A/i.test(ser) || /^120A/i.test(id) || (typeof isCoachVeh === 'function' && isCoachVeh(id))) return 'W'; if (/^36WE/i.test(ser) || /^36WE/i.test(id)) return 'H'; if (/^SA/i.test(ser) || /^SA/i.test(id)) return 'S'; return 'E'; }
function pkOvG(m, id, k) { const O = ((S.settings.pkOv || {})[m] || {})[id]; return O && k in O ? O[k] : undefined; }
function pkOvS(m, id, k, v) { const A = S.settings.pkOv = S.settings.pkOv || {}; const M = A[m] = A[m] || {}; if (v == null) { if (M[id]) { delete M[id][k]; if (!Object.keys(M[id]).length) delete M[id]; } } else { M[id] = M[id] || {}; M[id][k] = String(v); } if (!Object.keys(M).length) delete A[m]; }
/* lokalizacje wpisane ręcznie: nazwa → skrót (Bydgoszcz → BYD), zapamiętane w S.locNames – na zawsze, w całym programie */
/* „TORUŃ” → „Toruń”, „NOWY SĄCZ” → „Nowy Sącz” */
/* MECHANIZM 10.84 „SKRÓT MIEJSCOWOŚCI DO EDYCJI” (dyspozytor 31.12.2026): w PK+PH → Lokalizacja → Inna skrót (np. BYD) można zmienić zawsze – także dla miejscowości już zapisanej.
   Zmieniony skrót obowiązuje w kalendarzu PK+PH (S.locAbbr[kod] = skrót; wewnętrzny kod i dane wstecz bez zmian). Pusty / zarezerwowany (GD, CH, X, UTK, NAPR, PK, PH, P1, P2, PU2) / zajęty – odmowa. Nie usuwać. */
function locShow(code) { try { return (S.locAbbr && S.locAbbr[code]) || code; } catch (e) { return code; } }
function locAbbrOk(code, v) { v = String(v || '').trim().toUpperCase(); if (!/^[A-ZĄĆĘŁŃÓŚŹŻ0-9]{1,5}$/.test(v)) return 'Skrót: 1–5 liter lub cyfr'; if (['GD', 'GDY', 'CH', 'X', 'UTK', 'NAPR', 'PK', 'PH', 'P1', 'P2', 'PU2'].includes(v)) return `Skrót „${v}” jest zarezerwowany`; for (const k of Object.keys(S.locNames || {})) if (k !== code && (k === v || locShow(k) === v)) return `Skrót „${v}” ma już ${S.locNames[k]}`; return ''; }
function locNice(t) { return String(t || '').toLowerCase().replace(/(^|[\s-])(\S)/g, (m, a, c) => a + c.toUpperCase()); }
function locFind(v) { const u = String(v || '').trim().toUpperCase(); if (!u) return null; const L = S.locNames || {}; if (L[u]) return u; for (const [k, n] of Object.entries(L)) if (String(n).toUpperCase() === u) return k; return null; }
function locCode(name, want, dry) { const f = locFind(name); if (f) return f; const L = S.locNames = S.locNames || {}; const bad = ['GD', 'GDY', 'CH', 'X', 'UTK', 'NAPR', 'PK', 'PH', 'P1', 'P2', 'PU2'];
  const w = name.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/ł/g, 'l').replace(/Ł/g, 'L').toUpperCase().replace(/[^A-Z ]/g, ''); const p = w.split(' ').filter(Boolean); const one = p.join('');
  const c = [one.slice(0, 3), p.length > 1 ? p.map(x => x[0]).join('').slice(0, 4) : '', one.slice(0, 4), one[0] + one.slice(2, 4), one.slice(0, 5)].filter(x => x && x.length >= 2);
  want = String(want || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 5); if (want.length >= 2 && !bad.includes(want) && !L[want]) c.unshift(want); /* skrót wpisany przez dyspozytora */
  let k = c.find(x => !bad.includes(x) && !L[x]); if (!k) { const b0 = (one.slice(0, 3) || 'LOK'); for (let i = 2; i < 99 && !k; i++) if (!L[b0 + i]) k = b0 + i; }
  if (!dry) L[k] = name; return k; }
function pkIsClr(m, id, date) { const C = (S.settings.pkClr || {})[m]; return !!(C && C[id] && C[id][date]); }
function pkCurV(id, k, at) { try { if (k === 'baza') return MECH.avail(id, at); const v = MECH.counter(id, at); return v == null ? '' : String(Math.round(v)); } catch (e) { return ''; } }
function pkClrV(m, id, key) { const C = (S.settings.pkClr || {})[m]; return C && C[id] ? C[id][key] : undefined; }
function pkClr(m, id, date, on, val) { const A = S.settings.pkClr = S.settings.pkClr || {}; const C = A[m] = A[m] || {}; if (on) { C[id] = C[id] || {}; C[id][date] = val ?? 1; } else if (C[id]) { delete C[id][date]; if (!Object.keys(C[id]).length) delete C[id]; } if (!Object.keys(C).length) delete A[m]; }
/* Położenie w LICZNIKACH = położenie z Sytuacji taborowej z tej samej nocy (np. Sytuacja 31/01 → Liczniki 31.12-01.01), tylko pojazdy w Gdyni (bez Chojnic).
   Wpis ręczny w Licznikach ma pierwszeństwo; zmiana w Sytuacji od razu widać w Licznikach. Działa w każdym miesiącu, bez końca. */
function lkSyPol(d, r) { if (!r || r.lbl) return ''; const sd = (S.lk[d] && S.lk[d].od) || addDays(d, -1); if (!S.sytu || !S.sytu[sd] || syIsSample(sd)) return ''; const sa = sytuGrp(r) >= 2; if (sa && (syAv(r, d) === 'CH' || syAv(r, sd) === 'CH')) return ''; const v = sytuGet(sd, r, 'pol'); return sa && /^CHOJNICE$/i.test(String(v).trim()) ? '' : v; } /* EZT i hybrydy – zawsze w Licznikach, także z położeniem Chojnice */
function lkVal(d, r, k) { const v = lkGet(d, r, k); if (v || k !== 'pol' || lkIsClr(d, r, k)) return v; return lkSyPol(d, r); }
function lkGet(d, r, k) { const L = S.lk[d]; const o = L && L.rows && L.rows[r.id]; return (o && o[k]) || ''; }
function lkIsClr(d, r, k) { const L = S.lk[d]; const o = r && !r.lbl && L && L.rows && L.rows[r.id]; return !!(o && o._c && o._c[k]); }
function lkClr(d, r, k, on) { if (!r || r.lbl) return; const L = S.lk[d] = S.lk[d] || { od: addDays(d, -1), rows: {} }; L.rows = L.rows || {}; const o = L.rows[r.id] = L.rows[r.id] || {}; if (on) { o._c = o._c || {}; o._c[k] = 1; } else if (o._c) { delete o._c[k]; if (!Object.keys(o._c).length) delete o._c; } if (!Object.keys(o).length) delete L.rows[r.id]; }
const lkNoMg = (r, k) => (k === 'ma' || k === 'mb') && !!r && isElecVeh(r.id);
function lkSet(d, r, k, v) { const L = S.lk[d] = S.lk[d] || { od: addDays(d, -1), rows: {} }; delete L._auto; L.rows = L.rows || {}; v = String(v ?? '').replace(/\s+/g, ' ').trim(); const o = L.rows[r.id] = L.rows[r.id] || {}; if (v) o[k] = v; else delete o[k]; if (!Object.keys(o).length) delete L.rows[r.id]; }
const syIsSample = d => !!(S.sytu && S.sytu[d] && S.sytu[d]._sample);
/* 10.44 MECHANIZM (19.12.2026, dyspozytor): sytuacja „z dnia D na D+1” należy do miesiąca dnia D+1 – np. 31/01 (31.12→1.01) jest w STYCZNIU, 30/01 (30.11→1.12) w GRUDNIU,
   28/01 i 29/01 (luty, także rok przestępny) w MARCU. Tak samo jak LICZNIKI 31.12-01.01 (są w styczniu). Liczone prawdziwym kalendarzem (dzień + 1), więc działa dla każdego miesiąca i roku bez końca.
   Dane (klucz dnia) się nie zmieniają – tylko przydział do miesiąca. Nie zmieniać. */
function syMon(d) { return /^\d{4}-\d\d-\d\d$/.test(d || '') ? addDays(d, 1).slice(0, 7) : String(d || '').slice(0, 7); }
const sytuPrev = day => sytuDays().filter(d => d < day && !syIsSample(d)).pop() || null; /* przykładowe sytuacje nie są źródłem kopii ani podpowiedzi */
/* podpowiedź dla pustego pola sytuacji: { v, src } */
function sytuHint(day, r, k, prev) {
  if (r.hala || r.lbl || syIsClr(day, r, k)) return null;
  const id = r.id; const av = MECH.avail(id, day);
  const calc = () => { if (r.x || !MECH.veh(id)) return null; // pojazd dopisany ręcznie (spoza taboru) – bez podpowiedzi z cykli
    if (k === 'pd') { if (isElecVeh(id)) return null; /* EZT: termin PK nigdy nie jest podpowiadany przez program – tylko to, co wpisze dyspozytor (przechodzi na kolejny dzień) */ const st = MECH.status(id, 'P1', day); if (st && st.dniLeft != null) return { v: plDate(addDays(day, st.dniLeft)), src: 'program: termin P1 wg dni cyklu' };
      if (typeof kmpkVeh === 'function' && kmpkVeh(r.f)) { const x = kmpkNow(id, day); if (x.used != null) return { v: NF0.format(Math.round(x.used)) + ' km od PK', src: 'program: km od PK z obiegów w Pracy' }; } return null; }
    if (k === 'pr') { if (av === 'X' || av === 'UTK') return { v: av === 'UTK' ? 'POJAZD WYŁĄCZONY DECYZJĄ UTK' : 'WYŁĄCZONY', src: 'program: dostępność w PK+PH' }; return null; }
    if (k === 'pol' && av === 'CH') return { v: 'CHOJNICE', src: 'program: lokalizacja w PK+PH' };
    return null;
  };
  const pv = prev ? sytuGet(prev, r, k) : '';
  if (k === 'pr') return calc() || (pv && (r.x || !MECH.veh(r.id)) ? { v: pv, src: 'z sytuacji ' + sytuLabel(prev) } : null); /* 10.14: pojazd z taboru – PRACA nie przechodzi z wczorajszej sytuacji (stary pociąg / PK); jest tylko to, co z Pracy albo wpisane */
  if (k === 'pol' && av === 'CH') return calc();
  return pv ? { v: pv, src: 'z sytuacji ' + sytuLabel(prev) } : calc();
}
/* ---- cofanie operacji na całych zakładkach ---- */
function sytuUndoable(label, fn, after) {
  if (typeof LIVE !== 'undefined' && LIVE.mode === 'view') { liveRoWarn(); return false; }
  const fsub = () => { const o = {}; for (const [k, v] of Object.entries(S.fmt || {})) if (/^s\|(SYTU|LK) /.test(k)) o[k] = v; return o; };
  const snap = () => JSON.stringify({ s: S.sytu, l: S.lk, tab: S.tab, f: fsub() });
  const before = snap(); fn(); const afterS = snap(); if (before === afterS) return false; MECH.invalidate();
  const put = js => { const o = JSON.parse(js); S.sytu = o.s; S.lk = o.l; const st = fmtStore(); for (const k of Object.keys(st)) if (/^s\|(SYTU|LK) /.test(k)) delete st[k]; Object.assign(st, o.f || {}); MECH.invalidate(); if (o.tab && (sheetTabsAll().some(t => t.key === o.tab))) S.tab = o.tab; else if (!sheetTabsAll().some(t => t.key === S.tab)) S.tab = null; save(); renderSheet(); };
  undoStack.push({ label, custom: true, snap: true, undo: () => put(before), redo: () => put(afterS), view: S.view }); redoStack.length = 0; save(); if (after) after(); else renderSheet(); return true;
}
function sytuNew(day) {
  sytuInit(); const all = sytuDays();
  // „＋ Nowy dzień” liczy zawsze od dnia, który jest otwarty (13/14 → 14/15); gdy ten dzień już jest – po prostu go otwiera
  if (!day) { const ck = curTabKey(); const base = /^y:\d{4}-\d\d-\d\d$/.test(ck) && S.sytu[ck.slice(2)] ? ck.slice(2) : (all.length ? all[all.length - 1] : null);
    if (base) { const nx = addDays(base, 1); if (S.sytu[nx] && !S.sytu[nx]._auto) { openTab('y:' + nx); toast(`SYTUACJA ${sytuLabel(nx)} już jest – otwieram ją`, 'ok'); return; } day = nx; } }
  /* 10.44: zakładka założona automatycznie na nowy miesiąc (nietknięta, _auto) jest tylko podpowiedzią – „＋ Nowy dzień” zastępuje ją dokładną kopią dnia poprzedniego (Ctrl+Z przywraca) */
  let d = day || todayIso(); while (S.sytu[d] && !S.sytu[d]._auto) d = addDays(d, 1);
  const prev = sytuPrev(d);
  sytuUndoable(`Nowa sytuacja ${sytuLabel(d)}`, () => { S.sytu[d] = prev ? sytuCopyExact(prev, d) : {}; delete S.sytu[d]._auto; if (prev) sytuFmtCopy('SYTU ' + prev, 'SYTU ' + d, false); S.tab = 'y:' + d; }, () => openTab('y:' + d));
  toast(`Nowa zakładka SYTUACJA ${sytuLabel(d)}${prev ? ' – skopiowana z ' + sytuLabel(prev) : ''} (Ctrl+Z cofa)`, 'ok');
}
function lkNew(d) {
  sytuInit();
  // „＋ Nowe liczniki”: spis na OSTATNI dzień następnego miesiąca (30.11-01.12 → 31.12-01.01 → 31.01-01.02 …), ta sama tabela pojazdów;
  // km, motogodziny i położenie puste (do wpisania), uwagi przechodzą; gdy liczniki na ten miesiąc już są – otwiera je
  if (!d) { const ck = curTabKey(); const ld0 = lkDays(); const base = /^l:\d{4}-\d\d-\d\d$/.test(ck) && S.lk[ck.slice(2)] ? ck.slice(2) : (ld0.length ? ld0[ld0.length - 1] : null);
    if (base) { const y = +base.slice(0, 4), mo = +base.slice(5, 7); const nm = mo === 12 ? `${y + 1}-01` : `${y}-${String(mo + 1).padStart(2, '0')}`; d = nm + '-01';
      if (S.lk[d]) { openTab('l:' + d); toast(`LICZNIKI ${lkLabel(d)} już są – otwieram je`, 'ok'); return; } }
    else d = todayIso().slice(0, 7) + '-01'; }
  while (S.lk[d]) d = addDays(d, 1);
  sytuUndoable(`Nowe liczniki ${lkLabel(d)}`, () => { const p0 = lkDays().filter(x => x < d).pop(); S.lk[d] = { od: addDays(d, -1), rows: lkCarry(p0) }; if (p0 && S.lk[p0]) for (const k of ['_lbl', '_x', '_hid']) if (S.lk[p0][k]) S.lk[d][k] = JSON.parse(JSON.stringify(S.lk[p0][k])); const pl = lkDays().filter(x => x < d).pop(); if (pl) sytuFmtCopy('LK ' + pl, 'LK ' + d, false, k => !/\|(km|ma|mb)$/.test(k)); S.tab = 'l:' + d; }, () => openTab('l:' + d));
  toast(`Nowa zakładka LICZNIKI ${lkLabel(d)} – wpisz stany na godz. 6:00 (szare = podpowiedź programu)`, 'ok');
}
function sytuDelTab(key) {
  const k = key.slice(2); const t = key[0] === 'y' ? 'SYTUACJA ' + sytuLabel(k) : 'LICZNIKI ' + lkLabel(k);
  const tabs = sheetTabs(); const i = tabs.findIndex(x => x.key === key); const nx = tabs[i - 1] || tabs[i + 1];
  sytuUndoable('Usunięcie zakładki ' + t, () => { if (key[0] === 'y') delete S.sytu[k]; else delete S.lk[k]; { const box = key[0] === 'y' ? S.sytu : S.lk; { const km = key[0] === 'y' ? syMon(k) : k.slice(0, 7); if (!Object.keys(box).some(x => /^\d{4}-\d\d-\d\d$/.test(x) && (key[0] === 'y' ? syMon(x) : x.slice(0, 7)) === km)) { const na = S.sytu._noAuto = Array.isArray(S.sytu._noAuto) ? S.sytu._noAuto : []; if (!na.includes(key[0] + ':' + km)) na.push(key[0] + ':' + km); } } } sytuFmtCopy((key[0] === 'y' ? 'SYTU ' : 'LK ') + k, null, true); S.tab = nx && nx.key !== key ? nx.key : null; }, () => { if (S.tab) openTab(S.tab); else renderSheet(); });
  toast(`Usunięto zakładkę ${t} (Ctrl+Z przywraca)`, 'warn');
}
function sytuMove(key, nd) {
  if (!/^\d{4}-\d\d-\d\d$/.test(nd)) return; const k = key.slice(2); if (nd === k) return; const box = key[0] === 'y' ? S.sytu : S.lk;
  if (box[nd]) { toast('Zakładka na ten dzień już istnieje', 'warn'); renderSheet(); return; }
  if (typeof LIVE !== 'undefined' && LIVE.mode === 'view') { liveRoWarn(); renderSheet(); return; }
  sytuUndoable('Zmiana dnia zakładki', () => { box[nd] = box[k]; delete box[k]; if (key[0] === 'l') { const gap = box[nd].od ? Math.round((Date.parse(k) - Date.parse(box[nd].od)) / 864e5) : 1; box[nd].od = addDays(nd, -(gap > 0 && gap < 40 ? gap : 1)); } const pf = key[0] === 'y' ? 'SYTU ' : 'LK '; sytuFmtCopy(pf + k, pf + nd, true); S.tab = key[0] + ':' + nd; }, () => openTab(key[0] + ':' + nd));
}
function sytuFmtCopy(from, to, move, filt) { const st = fmtStore(); const pa = 's|' + from + '|'; for (const k of Object.keys(st)) { if (!k.startsWith(pa) || (filt && !filt(k))) continue; if (to) st['s|' + to + '|' + k.slice(pa.length)] = { ...st[k] }; if (move) delete st[k]; } }
/* kolory z pliku Excel → nasze, łagodniejsze odcienie (te same znaczenia, bez „krzyczących” barw) */
const XL_TH = ['FFFFFF', '000000', 'EEECE1', '1F497D', '4F81BD', 'C0504D', '9BBB59', '8064A2', '4BACC6', 'F79646'];
function xlTheme(wb) { try { const x = wb._themes && (wb._themes.theme1 || Object.values(wb._themes)[0]); if (!x) return XL_TH; const g = n => { const m = String(x).match(new RegExp('<a:' + n + '>[\\s\\S]*?(?:val|lastClr)="([0-9A-Fa-f]{6})"')); return m ? m[1].toUpperCase() : null; }; const L = ['lt1', 'dk1', 'lt2', 'dk2', 'accent1', 'accent2', 'accent3', 'accent4', 'accent5', 'accent6'].map(g); return L.every(Boolean) ? L : XL_TH; } catch (e) { return XL_TH; } }
function xlTint(hex, t) { let r = parseInt(hex.slice(0, 2), 16) / 255, g = parseInt(hex.slice(2, 4), 16) / 255, b = parseInt(hex.slice(4, 6), 16) / 255; const mx = Math.max(r, g, b), mn = Math.min(r, g, b); let h = 0, s = 0, l = (mx + mn) / 2; if (mx !== mn) { const d = mx - mn; s = l > .5 ? d / (2 - mx - mn) : d / (mx + mn); h = mx === r ? (g - b) / d + (g < b ? 6 : 0) : mx === g ? (b - r) / d + 2 : (r - g) / d + 4; h /= 6; }
  l = t < 0 ? l * (1 + t) : l * (1 - t) + t; const f = (p, q, x) => { if (x < 0) x += 1; if (x > 1) x -= 1; return x < 1 / 6 ? p + (q - p) * 6 * x : x < .5 ? q : x < 2 / 3 ? p + (q - p) * (2 / 3 - x) * 6 : p; }; let R2, G2, B2; if (!s) R2 = G2 = B2 = l; else { const q = l < .5 ? l * (1 + s) : l + s - l * s, p = 2 * l - q; R2 = f(p, q, h + 1 / 3); G2 = f(p, q, h); B2 = f(p, q, h - 1 / 3); } return [R2, G2, B2].map(v => Math.round(v * 255).toString(16).padStart(2, '0')).join('').toUpperCase(); }
function xlColor(c, TH) { if (!c) return null; if (c.argb) return String(c.argb).slice(-6).toUpperCase(); if (c.theme != null && TH[c.theme]) return xlTint(TH[c.theme], c.tint || 0); return null; }
function xlModernBg(hex) { if (!hex) return null; if (hex === 'FFFF00') return '#fff59d'; let [r, g, b] = [0, 2, 4].map(i => parseInt(hex.slice(i, i + 2), 16) / 255); const L = .299 * r + .587 * g + .114 * b; if (L > .97) return null; if (L < .86) { const a = (.88 - L) / (1 - L); [r, g, b] = [r, g, b].map(x => x + (1 - x) * a); } return '#' + [r, g, b].map(v => Math.round(v * 255).toString(16).padStart(2, '0')).join(''); }
function xlModernFc(hex) { if (!hex) return null; const [r, g, b] = [0, 2, 4].map(i => parseInt(hex.slice(i, i + 2), 16)); if (Math.max(r, g, b) - Math.min(r, g, b) < 40 && Math.max(r, g, b) < 90) return null; return '#' + hex.toLowerCase(); }
function xlCellFmt(cell, TH, noBold) { const o = {}; const fl = cell && cell.fill; if (fl && fl.type === 'pattern' && fl.pattern === 'solid') { const m = xlModernBg(xlColor(fl.fgColor, TH)); if (m) o.bg = m; } const ft = cell && cell.font; if (ft) { const m = xlModernFc(xlColor(ft.color, TH)); if (m) o.fc = m; if (ft.bold && !noBold) o.b = true; } return Object.keys(o).length ? o : null; }
/* ---- wspólny wygląd wierszy (jak PK+PH) ---- */
const syAv = (r, day) => r.f ? MECH.avail(r.id, day) : 'GD';
const syLoc = av => av === 'CH' ? ' loc-CH' : av === 'X' || av === 'UTK' ? ' loc-X' : ' loc-GD';
/* przycisk „Aa Formatowanie” – w każdej zakładce (Praca, PALIWO, PK+PH, Sytuacja, Liczniki) */
function fmtBtnHtml() { return `<button class="btn sm cykbtn btnfmt2${S.settings.fmtHide ? '' : ' on'}" onmousedown="event.preventDefault()" onclick="fmtToggleBar()" title="Pokaż / schowaj pasek formatowania: kolory, czcionka, pogrubienie, obramowania (Ctrl+F1)">Aa Formatowanie</button>`; }
/* przy przycisku „Wczytaj z Excela”: kiedy i z jakiego pliku ostatnio wczytano */
function syImpLastHtml() { const L = S.settings && S.settings.syImpLast; if (!L || !L.t) return ''; const d = new Date(L.t); if (isNaN(d)) return ''; const p = plParts(d); const when = `${pad(p.d)}.${pad(p.mo)} ${pad(p.h)}:${pad(p.mi)}`; const fn = String(L.f || '').replace(/\.(xlsx|xlsm)$/i, '').replace(/_/g, ' ');
  return `<span class="syimplast" title="Ostatnie wczytanie z Excela: ${esc(when)}${fn ? ' · plik: ' + esc(fn) : ''}${L.n != null ? ` · ${plN(L.n, 'doba sytuacji', 'doby sytuacji', 'dób sytuacji')}, ${plN(L.l || 0, 'zakładka liczników', 'zakładki liczników', 'zakładek liczników')}` : ''}">ostatnio: ${esc(when)}</span>`; }
function sytuTitleBtns(key, extra) {
  return `<button class="btn sm cykbtn adv" data-act="sy-new" title="Nowa zakładka sytuacji na następny dzień – kopia ostatniej (jak kopiowanie arkusza w Excelu)">＋ Sytuacja</button>
    <button class="btn sm cykbtn adv" data-act="lk-new" title="Nowa zakładka liczników (km, motogodziny na godz. 6:00) – raz w miesiącu">＋ Liczniki</button>${extra || ''}
    <button class="btn sm cykbtn syimp" data-act="sy-imp" title="Wczytaj plik Excel z sytuacją taborową / licznikami – każda doba z pliku trafia do swojej zakładki, tylko pojazdy, które są w naszym taborze. Ctrl+Z cofa.">📥 Wczytaj z Excela${syImpLastHtml()}</button>
    <button class="btn sm cykbtn pri" data-act="sy-dl" title="Pobierz na komputer (np. na pulpit) jako PDF albo Excel – ta zakładka albo cały miesiąc (wszystkie sytuacje + liczniki), np. do wysłania mailem">⬇ Pobierz PDF / Excel</button>
    <button class="btn sm cykbtn" data-act="sy-print" title="Drukuj tę zakładkę na jednej stronie A4 pionowo (Ctrl+P)">🖨 Drukuj A4</button>
    <button class="btn sm cykbtn" data-act="sy-del" data-key="${key}" title="Usuń tę zakładkę (Ctrl+Z przywraca). Każdą zakładkę usuniesz też prawym przyciskiem myszy na jej nazwie.">🗑 Usuń zakładkę</button>
    ${fmtBtnHtml()}
    <button class="btn sm cykbtn ssimple" data-act="sy-more" data-key="${key}" title="Pozostałe polecenia: wczytaj z Excela, nowa zakładka, usuń">⋯ Więcej</button>`;
}
function renderSytuSheet(day) {
  /* 10.14: kolumna PRACA/USTERKA/REZERWA/PO w Sytuacji = czcionka 20 (raz, też wcześniejsze ręczne rozmiary) */
  if (!(S.settings || {}).syPr20) { S.settings = S.settings || {}; for (const [k, v] of Object.entries(S.fmt || {})) if (/^s\|SYTU /.test(k) && /\|pr$/.test(k) && v && v.fs) { delete v.fs; if (!Object.keys(v).length) delete S.fmt[k]; } S.settings.syPr20 = 1; }
  if (!(S.settings || {}).syBold1) { S.settings = S.settings || {}; for (const [k, v] of Object.entries(S.fmt || {})) if (/^s\|SYTU /.test(k) && !/\|pr$/.test(k) && v && 'b' in v) { delete v.b; if (!Object.keys(v).length) delete S.fmt[k]; } S.settings.syBold1 = 1; } if (!S.settings.syHw1) { syHalaWhite(); S.settings.syHw1 = 1; } if (!S.settings.syFs1) { for (const [k, v] of Object.entries(S.fmt || {})) if (/^s\|SYTU /.test(k) && v) { delete v.fs; delete v.ff; delete v.b; if (!Object.keys(v).length) delete S.fmt[k]; } S.settings.syFs1 = 1; } /* raz: rozmiar/czcionka/pogrubienie z importu → domyślne Calibri 22/20 */ /* raz: pogrubienie tylko w PRACA / USTERKA (zasada domyślna) */
  const host = $('#sheethost'); host.innerHTML = ''; const prev = sytuPrev(day); const nd = addDays(day, 1);
  const COLS = [
    { k: 'lp', t: 'Lp', w: 64, cls: 'c', fz: 1 },
    { k: 'ser', t: 'Seria', w: 126, cls: 'b c', fz: 1 },
    { k: 'nr', t: 'Numer', w: 110, cls: 'b c vid', fz: 1 },
    { k: 'pd', t: 'Termin „PK”<br>Dzień', w: 150, cls: 'c', htitle: 'Termin PK – dzień. Dla pojazdów na km program podpowiada km od PK, dla 7-dniowych termin z cyklu' },
    { k: 'pg', t: '„PK”<br>Godz.', w: 88, cls: 'c' },
    { k: 'p2', t: '„P2”', w: 144, cls: 'c' },
    { k: 'puc', t: 'Mycie<br>„PUC4”', w: 144, cls: 'c' },
    { k: 'pr', t: 'PRACA / USTERKA /<br>REZERWA / PO', w: 402, cls: 'c sywr sypr', htitle: 'Pociąg / usterka / rezerwa / przegląd. Pierwszy pociąg nazajutrz wpisuje się sam z Pracy; wpis ręczny ma pierwszeństwo' },
    { k: 'pol', t: 'Położenie', w: 214, cls: 'c', htitle: 'Gdzie pojazd nocuje – wpisuje się samo z Pracy (stacja, z której rusza pierwszy kurs następnego dnia; bez planu na jutro – koniec ostatniego kursu); wpis ręczny ma pierwszeństwo' },
    { k: 'uw', t: 'UWAGI', w: 856, cls: 'sywr' },
  ];
  { const H = (S.settings || {}).syHdr || {}; for (const c of COLS) if (H[c.k]) c.t = esc(H[c.k]).replace(/\n/g, '<br>'); } /* nagłówki kolumn zmienione przez użytkownika (dwuklik) */
  if (PK_NOCOUNT) for (let i = COLS.length - 1; i >= 0; i--) { const k = COLS[i].k; if (['lic', 'k1', 'kpk', 'nx', 'P1', 'P2', 'PH'].includes(k) || COLS[i].cy) COLS.splice(i, 1); } /* 10.50: bez liczników i kolumn wyliczanych */
  let left = 0; for (const c of COLS) if (c.fz) { c.left = left; left += c.w; }
  const key = 'y:' + day;
  const sheet = new SimpleSheet(host, {
    name: 'SYTUACJA ' + sytuLabel(day), fmtName: 'SYTU ' + day, hbar: true, defBg: (row, c) => row.hala || !row.id ? null : syGrpBg(day, syVisId(day, row)), /* 10.38: kolor grupy wg pojazdu widocznego w wierszu (Seria + Numer) */ fitW: { flex: { pr: 53.6, uw: 94.7 }, share: 0.45 },
    title: () => `<span class="sytt" title="Dwuklik – zmień tytuł">${esc((S.settings || {}).syTitle || 'SYTUACJA TABOROWA PRS GDYNIA')}</span> <span class="sym">${esc(String(monName(syMon(day)) || '').toUpperCase())}</span><span class="sytd ${SY_PILLCLS(day)}">${day.slice(8)}/${nd.slice(8)}.${nd.slice(5, 7)}.${nd.slice(0, 4)}r.</span>${syIsSample(day) ? '<span class="sysample" title="Przykładowa zakładka do wyboru wyglądu wydruku – zmyślone dane. Usuń ją przyciskiem „Usuń zakładkę”.">PRZYKŁAD – NIE JEST TO STAN TABORU</span>' : ''}
      <input type="date" class="inp sm sydate" value="${day}" data-act="sy-date" data-key="${key}" title="Zmień dzień tej zakładki">
      <button class="btn sm cykbtn" data-act="sy-fill" title="Wpisz szare podpowiedzi do pustych pól – w zaznaczeniu albo w całej zakładce (Alt+P)">⤵ Wpisz szare podpowiedzi</button>
      <button class="btn sm cykbtn" data-act="sy-tab" title="Kopiuj kolumnę (np. Położenie) dokładnie w kolejności pojazdów arkusza TAB do Warszawy – 1:1">📋 Kopiuj do TAB</button>
      <button class="btn sm cykbtn" data-act="sy-addrow" title="Dodaj wiersz: nowy pojazd (np. z innego zakładu) albo – gdy zaznaczona jest hala – kolejny wiersz w hali (Ctrl+Shift++ jak w Excelu). Usuwanie: Ctrl+Delete. Nazwę grupy zmienisz dwuklikiem.">＋ Dodaj wiersz</button>
      ${sytuTitleBtns(key)}
      <span class="sub syhint">szare = podpowiedź programu</span>`,
    rows: () => sytuRows(day), cols: () => COLS,
    rowCls: (r, ri) => { const L = ssVis(sytuRows(day)); const p = L[ri - 1]; return 'pkr syr' + (r.lbl ? ' sylbl' : (r.hala ? ' syh' : '') + (syPkm(r) ? ' sypkm' : '') + syLoc(syAv(r, day))) + (p && p.lbl ? ' afl' : ''); },
    readonly: (r, c) => !!r.lbl,
    span: (r, c) => { if (!r.hala || c.k === 'lp') return 1; if (c.k === 'ser') return COLS.length - COLS.findIndex(x => x.k === 'ser'); return 0; }, /* hala: Seria…Uwagi = jedna scalona komórka */
    cell: (r, c) => {
      if (r.hala && c.k !== 'lp') { const hv = syHalaTxt(day, r); return { text: hv, raw: hv, cls: 'syhm', title: 'Hala – jedna scalona komórka (Seria…Uwagi): wpisz tekst w jednej linii' }; }
      if (r.lbl) return c.k === 'lp' ? { html: sylLblHtml('y', r), cls: 'sylc', title: 'Kliknij ▾/▸ (albo Enter) – zwiń / rozwiń grupę' } : { text: '' };
      if (SY_ID_F.includes(c.k)) { const ov = sytuGet(day, r, c.k); const df = syIdDef(r, c.k); if (!ov && syIsClr(day, r, c.k)) return { text: '', raw: '', title: 'Wyczyszczone (Delete) – wpisz wartość, aby uzupełnić' }; return ov ? { text: ov, raw: ov, title: `Wpis ręczny (domyślnie: ${df || 'puste'}) – Delete czyści` } : { text: df, raw: df, ...(c.k === 'nr' && !r.hala ? { title: r.id } : {}) }; }
      const v = sytuGet(day, r, c.k);
      if (v && (c.k === 'pr' || c.k === 'pol') && !r.hala) { const a = sytuAuto(day, r.id); const sr = sytuSrc(day, r, c.k);
        if (sr === 'auto') return { text: v, raw: v, cls: 'syau', title: 'Automatycznie z Pracy:\n' + a.src.join('\n') + '\nZmienia się sama, gdy zmienisz Pracę. Wpisz wartość, żeby ją nadpisać.' };
        if (a && a[c.k] && a[c.k] !== v) return { text: v, raw: v, cls: 'sydf', title: `Wpis ręczny. W Pracy: ${a[c.k]}\n${a.src.join('\n')}\nUsuń wpis (Delete), żeby wróciła wartość z Pracy.` };
        return { text: v, raw: v }; }
      const kmC = c.k === 'pd' && !r.hala && syKmCell(day, r);
      if (!v && !kmC && !(c.k === 'pg' && !r.hala && syKmCell(day, r)) && syIsClr(day, r, c.k)) return { text: '', raw: '' };
      if (v && kmC) { const t = String(v).trim(), m = /^(\d[\d\s\u00a0]*([.,]\d+)?)\s*(km\.?)?$/i.exec(t); /* 10.72 MECHANIZM (dyspozytor 25.12.2026): pojazd rozliczany na km – kratka ZAWSZE fioletowa (puste „km”, liczba, „245 km”, inny tekst). Nie usuwać. */
        return m ? { text: m[1].trim() + ' km', raw: v, cls: 'sykmv sykmbg', title: 'Pojazd rozliczany na kilometry – wpisz km' } : { text: v, raw: v, cls: 'sykmbg', title: 'Pojazd rozliczany na kilometry – wpisz km' }; }
      if (v) return kmC && /^\d[\d\s\u00a0]*([.,]\d+)?$/.test(String(v).trim()) ? { text: String(v).trim() + ' km', raw: v, cls: 'sykmv sykmbg', title: 'Pojazd rozliczany na kilometry – wpisz km' } : { text: c.k === 'uw' && /  /.test(v) ? v.replace(/ {2,}/g, m => ' ' + '\u00a0'.repeat(m.length - 1)) : v, raw: v, cls: c.k === 'p2' ? 'syp2' : c.k === 'puc' ? 'sypuc' : '' }; /* 10.71: kilka spacji w Uwagach widać (twarde spacje tylko na ekranie/wydruku, ta sama długość – formatowanie części zostaje; zapis bez zmian) */
      if (c.k === 'pg' && !r.hala && syKmCell(day, r)) return { text: '……', raw: '……', cls: 'sydots', title: 'Pojazd rozliczany na km – bez godziny PK (……). Wpisz godzinę, jeśli trzeba.' }; /* kropki jak w Excelu sytuacji */
      if (kmC) return { text: 'km', raw: 'km', cls: 'sykm0 sykmbg', title: 'Pojazd rozliczany na kilometry – wpisz km (np. 0,29 albo 12 500)' };
      const hn = sytuHint(day, r, c.k, prev);
      return hn ? { html: `<span class="syhint">${esc(hn.v)}</span>`, raw: '', title: 'Podpowiedź – ' + hn.src + '\nWpisz wartość albo Alt+P, żeby ją przepisać' } : { text: '', raw: '' };
    },
    oldVal: (r, c) => { if (r.lbl || (!SY_ID_F.includes(c.k) && !SYTU_F.includes(c.k))) return null; const o = syObj(day, r) || {}; if (r.hala && c.k !== 'lp') return '\u0001SH' + JSON.stringify(o); /* 10.44: hala – Ctrl+Z przywraca cały scalony wiersz */ const fl = {}; for (const f of SY_FL) if (o[f] && c.k in o[f]) fl[f] = o[f][c.k]; return '\u0001SY' + JSON.stringify({ v: o[c.k] || '', s: !!(o._s && o._s[c.k]), c: !!(o._c && o._c[c.k]), fl, nt: c.k === 'pr' ? (o._noTr ?? null) : undefined }); },
    setVal: (r, c, v) => syProp(day, r, c, () => { if (r.lbl) return; if (r.hala && typeof v === 'string' && v.startsWith('\u0001SH')) { const D = S.sytu[day] = S.sytu[day] || {}; const box = D._hala = D._hala || {}, key = `${r.hala}-${r.n}`; const o = JSON.parse(v.slice(3)); if (Object.keys(o).length) box[key] = o; else delete box[key]; if (!Object.keys(box).length) delete D._hala; delete D._auto; return; } if (r.hala && c.k !== 'lp' && !(typeof v === 'string' && v.startsWith('\u0001SY'))) { for (const k of ['ser', 'nr', ...SYTU_F]) if (k !== 'pr') sytuSet(day, r, k, ''); sytuSet(day, r, 'pr', String(v ?? '')); syClr(day, r, 'pr', false); return; } if (syIsALD(r) && (c.k === 'pd' || c.k === 'pg') && typeof v === 'string') { const t = v.trim(); if ((c.k === 'pd' && /^km$/i.test(t)) || (c.k === 'pg' && /^(…+|\.{2,})$/.test(t))) { sySetKm(r.id, 1, day); v = ''; } else if (!t && syKmCell(day, r) && !String(sytuGet(day, r, c.k) || '').trim()) { sySetKm(r.id, 0, day); } } if (typeof v === 'string' && v.startsWith('\u0001SY')) { if (!SY_ID_F.includes(c.k) && !SYTU_F.includes(c.k)) return; const x = JSON.parse(v.slice(3)); sytuSet(day, r, c.k, x.v); if (x.v && x.s && !r.hala) { const o = S.sytu[day][r.id]; o._s = o._s || {}; o._s[c.k] = 1; } syClr(day, r, c.k, !!x.c); if (x.fl) syFlPut(day, r, c.k, x); return; }
      if (SY_ID_F.includes(c.k)) { const s = String(v ?? '').replace(/\s+/g, ' ').trim(); sytuSet(day, r, c.k, s === syIdDef(r, c.k) ? '' : s); syClr(day, r, c.k, s === ''); return; } if (!SYTU_F.includes(c.k)) return; if (v === '\u0002') { sytuSet(day, r, c.k, ''); return; } sytuSet(day, r, c.k, v); syClr(day, r, c.k, String(v ?? '').trim() === ''); }),
    mapChanges: (ch, label, sh) => syMapChanges(day, ch, label, sh),
    altKeys: { p: s => sytuFill(s, day) },
    delRow: r => syDelRow(day, r),
    ctxExtra: s => [{ t: 'Wpisz podpowiedzi w zaznaczeniu', k: 'Alt+P', f: () => sytuFill(s, day) }, { sep: 1 },
      { t: 'Wstaw wiersz (pojazd albo wiersz w hali)', k: 'Ctrl+Shift++', f: () => syAddRow(day) }, { t: 'Wstaw pusty wiersz (wpiszę wszystko sam)', k: '', f: () => syAddFree(day) }, { t: 'Usuń wiersz (dodany pojazd / wiersz w hali)', k: 'Ctrl+Del', f: () => syDelRow(day, s.rows[s.sel.r]) }, { t: 'Zmień nazwę grupy…', k: 'dwuklik', f: () => syRename('y', day, s.rows[s.sel.r]) }, { sep: 1 }, { t: 'Zwiń wszystkie grupy pojazdów', k: '', f: () => syCollAll('y', true) }, { t: 'Rozwiń wszystkie grupy', k: '', f: () => syCollAll('y', false) }, { sep: 1 }, { t: 'Nowa sytuacja (następny dzień)', k: '', f: () => sytuNew() }, { t: 'Nowe liczniki', k: '', f: () => lkNew() }, { t: 'Usuń tę zakładkę', k: '', f: () => sytuDelTab(key) }, { sep: 1 }, { t: 'Wczytaj z Excela…', k: '', f: () => sytuImportPick() }, { t: 'Eksport miesiąca do Excela', k: '', f: () => sytuExport(day.slice(0, 7)) }, { t: 'Eksport tej zakładki do Excela (A4)', k: '', f: () => sytuExport(day.slice(0, 7), ['y', day]) }, { t: 'Drukuj A4 pionowo', k: 'Ctrl+P', f: () => sytuPrint('y', day) }],
  });
  VR._sytuSheet = sheet; if (sheet.rows[0] && sheet.rows[0].lbl && sheet.sel.r === 0) { sheet.sel.r = sheet.sel.ar = 1; sheet.paint(); } sheet.wrap.focus({ preventScroll: true });
}
function sytuFill(s, day) {
  const prev = sytuPrev(day); let cs = s.cells().filter(x => SYTU_F.includes(x.col.k));
  if (cs.length <= 1) { cs = []; for (const r of s.rows) for (const c of s.cols) if (SYTU_F.includes(c.k)) cs.push({ row: r, col: c }); }
  const ch = []; for (const x of cs) { if (sytuGet(day, x.row, x.col.k)) continue; const hn = sytuHint(day, x.row, x.col.k, prev); if (hn) ch.push({ row: x.row, col: x.col, v: hn.v }); }
  if (!ch.length) { toast('Brak podpowiedzi do wpisania', 'warn'); return; }
  s.set(ch, 'Sytuacja: wpisanie podpowiedzi'); toast(`Wpisano ${plN(ch.length, 'pole', 'pola', 'pól')} z podpowiedzi (Ctrl+Z cofa)`, 'ok');
}
function renderLkSheet(d) {
  const host = $('#sheethost'); host.innerHTML = ''; const L = S.lk[d] || { od: addDays(d, -1) }; const od = L.od || addDays(d, -1);
  const COLS = [
    { k: 'lp', t: 'Lp', w: 64, cls: 'c', fz: 1 },
    { k: 'veh', t: 'Pojazd', w: 230, cls: 'b c vid', fz: 1 },
    { k: 'pol', t: 'Położenie', w: 250, cls: 'c' },
    { k: 'km', t: 'KILOMETRY', w: 200, cls: 'r mono', htitle: 'Stan licznika km na godz. 6:00 – wpisujesz sam' },
    { k: 'ma', t: 'MOTOGODZ.<br>CZŁON A', w: 190, cls: 'r mono', htitle: 'Motogodziny silnika spalinowego – tylko pojazdy spalinowe (SA) i hybrydowe 36WEhb' },
    { k: 'mb', t: 'MOTOGODZ.<br>CZŁON B', w: 190, cls: 'r mono' },
    { k: 'uw', t: 'UWAGI', w: 640, cls: 'sywr' },
  ];
  if (PK_NOCOUNT) for (let i = COLS.length - 1; i >= 0; i--) { const k = COLS[i].k; if (['lic', 'k1', 'kpk', 'nx', 'P1', 'P2', 'PH'].includes(k) || COLS[i].cy) COLS.splice(i, 1); } /* 10.50: bez liczników i kolumn wyliczanych */
  let left = 0; for (const c of COLS) if (c.fz) { c.left = left; left += c.w; }
  const key = 'l:' + d; const lastSy = sytuDays().filter(x => x <= d && !syIsSample(x)).pop() || null;
  const sheet = new SimpleSheet(host, {
    name: 'LICZNIKI ' + lkLabel(d), fmtName: 'LK ' + d, hbar: true, fitW: { flex: { uw: 1 }, share: 0.3 },
    title: () => `<span class="lkfull">SYTUACJA TABORU PRZYPISANEGO NA STAN PRS GDYNIA – na godz. 6:00 dnia</span><span class="lkshort">LICZNIKI – stan na 6:00</span> <span class="sytd">${plDate(od).slice(0, 5)}-${plDate(d)}r.</span>
      <input type="date" class="inp sm sydate" value="${d}" data-act="sy-date" data-key="${key}" title="Dzień spisu (godz. 6:00)">
      <button class="btn sm cykbtn" data-act="lk-addrow" title="Dodaj pojazd do liczników (Ctrl+Shift++). Usuwanie: Ctrl+Delete">＋ Dodaj wiersz</button>
      <button class="btn sm cykbtn" data-act="lk-prog" title="Przepisz wpisane KILOMETRY do licznika programu (kolumna „Licznik dziś” w PK+PH i km od przeglądów) – Ctrl+Z cofa">⇢ Przepisz km do programu</button>
      ${sytuTitleBtns(key)}
      <span class="sub syhint">szare = podpowiedź programu</span>`,
    rows: () => lkRows(d), cols: () => COLS,
    rowCls: (r, ri) => { const R = ssVis(lkRows(d)); const p = R[ri - 1]; return 'pkr syr' + (r.lbl ? ' sylbl' : syLoc(syAv(r, d))) + (p && p.lbl ? ' afl' : ''); },
    readonly: (r, c) => !!r.lbl,
    cell: (r, c) => {
      if (r.lbl) return c.k === 'lp' ? { html: sylLblHtml('l', r), cls: 'sylc', title: 'Kliknij ▾/▸ (albo Enter) – zwiń / rozwiń grupę' } : { text: '' };
      if (LK_ID_F.includes(c.k)) { const ov = lkGet(d, r, c.k); const df = lkIdDef(r, c.k); if (!ov && lkIsClr(d, r, c.k)) return { text: '', raw: '', title: 'Wyczyszczone (Delete) – wpisz wartość, aby uzupełnić' }; return ov ? { text: ov, raw: ov, title: `Wpis ręczny (domyślnie: ${df}) – Delete czyści` } : { text: df, raw: df, ...(c.k === 'veh' ? { title: r.id } : {}) }; }
      if (lkNoMg(r, c.k)) return { html: '<span class="syna">—</span>', raw: '', cls: 'syna', title: 'Jednostka elektryczna – bez motogodzin. Pole zablokowane do wpisywania; kolor i formatowanie możesz zmieniać.' };
      const v = lkGet(d, r, c.k);
      if (v) return { text: /^\d+$/.test(v) && (c.k === 'km' || c.k === 'ma' || c.k === 'mb') ? NF0.format(+v) : v, raw: v };
      let hn = null; if (lkIsClr(d, r, c.k)) return { text: '', raw: '' };
      if (c.k === 'pol') { const sp = lkSyPol(d, r); if (sp) return { text: sp, raw: '', title: 'Z Sytuacji taborowej ' + sytuLabel((S.lk[d] && S.lk[d].od) || addDays(d, -1)) + ' – zmienia się razem z nią. Wpis ręczny tutaj ma pierwszeństwo.' }; }
      /* KILOMETRY: bez szarej podpowiedzi programu – tylko to, co wpiszesz */
      if (c.k === 'pol') { const au = sytuAuto((S.lk[d] && S.lk[d].od) || addDays(d, -1), r.id); if (au && au.pol) hn = { v: au.pol, src: 'z Pracy: ' + au.src.join('; ') }; }
      if (c.k === 'pol' && !hn && lastSy) { const pv = sytuGet(lastSy, r, 'pol'); if (pv) hn = { v: pv, src: 'z sytuacji ' + sytuLabel(lastSy) }; else if (syAv(r, d) === 'CH') hn = { v: 'CHOJNICE', src: 'program: lokalizacja' }; }
      return hn ? { html: `<span class="syhint">${esc(hn.v)}</span>`, raw: '', title: 'Podpowiedź – ' + hn.src + '\nWpisz odczyt albo Alt+P' } : { text: '', raw: '' };
    },
    oldVal: (r, c) => r.lbl || (!LK_ID_F.includes(c.k) && !LK_F.includes(c.k)) ? null : '\u0001LK' + JSON.stringify({ v: lkGet(d, r, c.k), c: lkIsClr(d, r, c.k) }),
    setVal: (r, c, v) => { if (r.lbl) return; if (typeof v === 'string' && v.startsWith('\u0001LK')) { const x = JSON.parse(v.slice(3)); lkSet(d, r, c.k, x.v); lkClr(d, r, c.k, !!x.c); return; } if (lkNoMg(r, c.k)) return; /* EZT: motogodziny zablokowane */ lkClr(d, r, c.k, String(v ?? '').trim() === ''); /* 10.26: Delete czyści każdą kolumnę */ if (LK_ID_F.includes(c.k)) { const s = String(v ?? '').replace(/\s+/g, ' ').trim(); lkSet(d, r, c.k, s.replace(/\.$/, '') === lkIdDef(r, c.k).replace(/\.$/, '') ? '' : s); return; } if (!LK_F.includes(c.k)) return; let s = String(v ?? '').trim(); if (c.k === 'km' || c.k === 'ma' || c.k === 'mb') { const n = lkNum(s, c.k !== 'km'); if (n != null) s = n; } lkSet(d, r, c.k, s); if (c.k === 'km' || c.k === 'ma' || c.k === 'mb') lkSanity(d, r, c.k, s); },
    editHook: (r, c) => { if (!lkNoMg(r, c.k)) return false; toast('Jednostka elektryczna – motogodzin nie wpisuje się. Kolor i formatowanie możesz zmienić (Narzędzia główne / prawy przycisk).', 'warn'); return true; },
    altKeys: { p: s => lkFill(s, d) },
    delRow: r => lkDelRow(d, r),
    ctxExtra: s => [{ t: 'Wpisz podpowiedzi w zaznaczeniu', k: 'Alt+P', f: () => lkFill(s, d) }, { sep: 1 }, { t: 'Wstaw wiersz (pojazd)', k: 'Ctrl+Shift++', f: () => lkAddRow(d) }, { t: 'Usuń wiersz', k: 'Ctrl+Del', f: () => lkDelRow(d, s.rows[s.sel.r]) }, { t: 'Zmień nazwę grupy…', k: 'dwuklik', f: () => syRename('l', d, s.rows[s.sel.r]) }, { t: 'Zwiń wszystkie grupy pojazdów', k: '', f: () => syCollAll('l', true) }, { t: 'Rozwiń wszystkie grupy', k: '', f: () => syCollAll('l', false) }, { t: 'Przepisz KILOMETRY do licznika programu', k: '', f: () => lkToProg(d) }, { sep: 1 }, { t: 'Nowa sytuacja', k: '', f: () => sytuNew() }, { t: 'Nowe liczniki', k: '', f: () => lkNew() }, { t: 'Usuń tę zakładkę', k: '', f: () => sytuDelTab(key) }, { sep: 1 }, { t: 'Eksport miesiąca do Excela', k: '', f: () => sytuExport(d.slice(0, 7)) }, { t: 'Eksport tej zakładki do Excela (A4)', k: '', f: () => sytuExport(d.slice(0, 7), ['l', d]) }, { t: 'Drukuj A4 pionowo', k: 'Ctrl+P', f: () => sytuPrint('l', d) }],
  });
  VR._lkSheet = sheet; if (sheet.rows[0] && sheet.rows[0].lbl && sheet.sel.r === 0) { sheet.sel.r = sheet.sel.ar = 1; sheet.paint(); } sheet.wrap.focus({ preventScroll: true });
}
function lkFill(s, d) {
  let cs = s.cells().filter(x => LK_F.includes(x.col.k) && !x.row.lbl);
  if (cs.length <= 1) { cs = []; for (const r of s.rows) if (!r.lbl) for (const c of s.cols) if (LK_F.includes(c.k)) cs.push({ row: r, col: c }); }
  const ch = []; for (const x of cs) { if (lkGet(d, x.row, x.col.k)) continue; const el = s.cfg.cell(x.row, x.col); if (el && el.html && /syhint/.test(el.html)) { const v = el.html.replace(/<[^>]+>/g, '').replace(/&amp;/g, '&').replace(/\s/g, x.col.k === 'pol' ? ' ' : ''); if (v) ch.push({ row: x.row, col: x.col, v }); } }
  if (!ch.length) { toast('Brak podpowiedzi do wpisania', 'warn'); return; }
  s.set(ch, 'Liczniki: wpisanie podpowiedzi'); toast(`Wpisano ${plN(ch.length, 'pole', 'pola', 'pól')} (Ctrl+Z cofa)`, 'ok');
}
function lkToProg(d) {
  if (typeof LIVE !== 'undefined' && LIVE.mode === 'view') { liveRoWarn(); return; }
  const L = S.lk[d]; if (!L || !L.rows) { toast('Brak wpisanych kilometrów', 'warn'); return; }
  const at = addDays(d, -1); const ch = [], bad = [];
  for (const f of S.fleet) { const v = L.rows[f.id] && L.rows[f.id].km; if (!v || !/^\d+$/.test(v)) continue; const km = +v; const prog = MECH.counter(f.id, at);
    if (prog != null && Math.abs(km - prog) > 30000) { bad.push(`${f.id}: ${NF0.format(km)} (program ${NF0.format(Math.round(prog))})`); continue; }
    if (prog != null && Math.round(prog) === km) continue;
    ch.push([f, km, prog]); }
  if (bad.length) toast(`Pominięto ${bad.length} poj. – odczyt różni się od programu o ponad 30 000 km (sprawdź, np. przekręcony licznik): ${bad.slice(0, 4).join(' · ')}${bad.length > 4 ? ' …' : ''}`, 'warn');
  if (!ch.length) { if (!bad.length) toast('Nic do przepisania – liczniki programu są zgodne z odczytem', 'ok'); return; }
  stUndo('Liczniki ' + lkLabel(d) + ' → licznik programu', () => { for (const [f, km, prog] of ch) { if (!f.licData || at >= f.licData || prog == null) { f.lic = km; f.licData = at; } else { f.lic = Math.round((+f.lic || 0) + (km - prog)); } } }, () => renderSheet());
  toast(`Przepisano stan licznika dla ${ch.length} poj. (stan na godz. 6:00 ${plDate(d)}) – Ctrl+Z cofa`, 'ok');
}
/* cofanie zmian taboru (baza, dostępność, P1, dane pojazdu) – z migawką; w trybie podglądu zablokowane */
function stUndo(label, fn, redraw) {
  if (typeof LIVE !== 'undefined' && LIVE.mode === 'view') { liveRoWarn(); return false; }
  const snap = () => JSON.stringify({ f: S.fleet, a: S.avail || {}, p: S.pkph || {} });
  const before = snap(); fn(); const after = snap(); if (before === after) return false;
  const put = js => { const o = JSON.parse(js); const byId = new Map(S.fleet.map(f => [f.id, f])); S.fleet = o.f.map(x => { const f = byId.get(x.id); if (f) { for (const k of Object.keys(f)) if (!(k in x)) delete f[k]; return Object.assign(f, x); } return x; }); S.avail = o.a; S.pkph = o.p; MECH.invalidate(); save(); if (redraw) redraw(); else if (S.view === 'grid') renderSheet(); else if (VR[S.view]) VR[S.view](); };
  MECH.invalidate(); save();
  undoStack.push({ label, custom: true, snap: true, undo: () => put(before), redo: () => put(after), view: S.view }); redoStack.length = 0; logChange(label); return true;
}
document.addEventListener('mousedown', e => {
  const b = e.target.closest && e.target.closest('[data-act^="sy-"],[data-act^="lk-"]'); if (!b || b.dataset.act === 'sy-date') return;
  e.preventDefault(); e.stopImmediatePropagation(); const a = b.dataset.act; const key = curTabKey(); const day = key.slice(2);
  if (a === 'sy-new') sytuNew(); else if (a === 'lk-new') lkNew(); else if (a === 'sy-del') tabDelete(b.dataset.key || key);
  else if (a === 'sy-fill' && VR._sytuSheet) sytuFill(VR._sytuSheet, day); else if (a === 'sy-tab') syTabDialog(day); else if (a === 'sy-addrow' && key[0] === 'y') syAddRow(day); else if (a === 'lk-addrow' && key[0] === 'l') lkAddRow(day); else if (a === 'lk-prog') lkToProg(day);
  else if (a === 'sy-more') { const r = b.getBoundingClientRect(); const k = b.dataset.key || key; showContext(r.left, r.bottom + 4, [{ t: '📥 Wczytaj z Excela (sytuacja / liczniki)', k: '', f: () => sytuImportPick() }, { t: '＋ Nowy dzień sytuacji', k: '', f: () => sytuNew() }, { t: '＋ Nowe liczniki', k: '', f: () => lkNew() }, { sep: 1 }, { t: '🗑 Usuń tę zakładkę (można cofnąć)', k: '', f: () => sytuDelTab(k) }]); }
  else if (a === 'sy-imp') sytuImportPick(); else if (a === 'sy-dl') sytuDlDialog(key); else if (a === 'sy-exp1') sytuExport(key[0] === 'y' ? syMon(day) : day.slice(0, 7), [key[0], day]); else if (a === 'sy-print') sytuPrint(key[0], day); else if (a === 'sy-exp') sytuExport((/^\d{4}-\d\d/.test(day) ? day : curMonth()).slice(0, 7));
}, true);
document.addEventListener('change', e => { const i = e.target.closest && e.target.closest('[data-act="sy-date"]'); if (i && i.value) sytuMove(i.dataset.key, i.value); }, true);

/* ---------- import pliku „Sytuacja taborowa” (ExcelJS) ---------- */
function sytuImportPick() {
  if (typeof LIVE !== 'undefined' && LIVE.mode === 'view') { liveRoWarn(); return; }
  const inp = h('input', { type: 'file', accept: '.xlsx,.xlsm', style: 'display:none' }); document.body.append(inp);
  inp.onchange = async () => { const f = inp.files && inp.files[0]; inp.remove(); if (f) await sytuImport(f); }; inp.click();
}
function sytuCellVal(c) {
  let v = c && c.value; if (v == null) return '';
  if (typeof v === 'object' && !(v instanceof Date)) v = v.result ?? v.text ?? (v.richText ? v.richText.map(x => x.text).join('') : '');
  if (v instanceof Date) { const y = v.getUTCFullYear(); if (y < 1901) return `${pad(v.getUTCHours())}:${pad(v.getUTCMinutes())}`; return `${pad(v.getUTCDate())}.${pad(v.getUTCMonth() + 1)}.${y}`; }
  const s = String(v).replace(/\s+/g, ' ').trim(); if (/^[.…\s]*$/.test(s) || /^km$/i.test(s)) return ''; return s;
}
function sytuDateFrom(s) {
  const n = (String(s).match(/\d+/g) || []).map(Number); const ok = (y, m, d) => { const t = new Date(Date.UTC(y, m - 1, d)); return t.getUTCFullYear() === y && t.getUTCMonth() === m - 1 && t.getUTCDate() === d; };
  const iso = (y, m, d) => `${y}-${pad(m)}-${pad(d)}`; let a, b = null;
  if (n.length >= 5) { const [d, m, d2, m2, y] = n; if (!ok(y, m2, d2)) return null; b = iso(y, m2, d2); const y1 = m > m2 ? y - 1 : y; if (!ok(y1, m, d)) return null; a = iso(y1, m, d); }
  else if (n.length === 4) { const [d, d2, m, y] = n; if (!ok(y, m, d2)) return null; b = iso(y, m, d2); if (d < d2) { if (!ok(y, m, d)) return null; a = iso(y, m, d); } else { const pm = m === 1 ? 12 : m - 1, py = m === 1 ? y - 1 : y; if (!ok(py, pm, d)) return null; a = iso(py, pm, d); } }
  else if (n.length === 3) { const [d, m, y] = n; if (!ok(y, m, d)) return null; a = iso(y, m, d); }
  else return null;
  return { a, b };
}
function sytuIdOf(ids, ser, num) { const n = +num; const id = `${String(ser).replace(/\s+/g, '')}-${n < 1000 ? String(n).padStart(3, '0') : n}`; return ids.has(id) ? id : [...ids].find(x => x.toLowerCase() === id.toLowerCase()) || null; }
async function sytuParse(buf) {
  if (!window.ExcelJS) throw new Error('Brak biblioteki ExcelJS');
  const wb = new ExcelJS.Workbook(); await wb.xlsx.load(buf);
  const ids = new Set(S.fleet.map(f => f.id)); const sy = {}, lk = {}, fmt = {}; const skipped = new Set(); const TH = xlTheme(wb);
  const own = wb.getWorksheet('_dyspozytor'); let ownFmt = null; if (own) { try { let js = ''; for (let r = 1; r <= own.rowCount; r++) js += String(own.getCell(r, 1).value || ''); ownFmt = JSON.parse(js || '{}'); } catch (e) { ownFmt = null; } }
  wb.eachSheet(ws => {
    if (ws.name === '_dyspozytor') return; if (typeof kkIsCopy === 'function' && kkIsCopy(wb, ws)) return; /* 10.36: kopia kartki – dane w „_d …” */
    let t = ''; { const seen = new Set(); for (let c = 1; c <= Math.max(1, Math.min(ws.columnCount, 40)); c++) { const x = ws.getCell(1, c); const m = x.isMerged ? x.master : x; if (seen.has(m.address)) continue; seen.add(m.address); t += String(sytuCellVal(m) ?? ''); } } /* 10.36: tytuł i data mogą być w osobnych komórkach */
    if (/PRZYPISANEGO/i.test(t)) { // liczniki
      const dt = sytuDateFrom(t.replace(/^[^0-9]*6:00/, '')); if (!dt) return; const d = dt.b || addDays(dt.a, 1); const rows = {}; const LM = (ownFmt && ownFmt.__meta && ownFmt.__meta['l:' + d]) || {}; const LOV = {}; for (const [id, o] of Object.entries(LM._ov || {})) if (o && o.veh) LOV[String(o.veh).trim().toUpperCase()] = id; const lkUsed = new Set(); let lkLp = 0;
      const hdr = {}; for (let c = 1; c <= 30; c++) { const x = String(sytuCellVal(ws.getCell(2, c))).toUpperCase(); if (/KILOMETRY/.test(x)) hdr.km = c; else if (/CZŁON A/.test(x)) hdr.ma = c; else if (/CZŁON B/.test(x)) hdr.mb = c; else if (/UWAGI/.test(x)) hdr.uw = c; else if (/POŁOŻENIE/.test(x)) hdr.pol = c; }
      for (let r = 3; r <= Math.min(ws.rowCount, 400); r++) { const p = String(sytuCellVal(ws.getCell(r, 2))); const a0 = String(sytuCellVal(ws.getCell(r, 1))).trim(); if (!p.trim()) { lkLp = 0; continue; } let id = LOV[p.trim().toUpperCase()]; if (id && lkUsed.has(id)) id = null; if (!id) { const m = p.match(/^(\S+?)\s*-\s*(\d+)$/); if (!m) { lkLp = 0; continue; } id = sytuIdOf(new Set([...ids, ...(Array.isArray(LM._x) ? LM._x : [])]), m[1], m[2]); if (!id) { skipped.add(p); continue; } } lkLp++; if (lkUsed.has(id)) { skipped.add(p); continue; } lkUsed.add(id); const HN = new Set(LM._hint || []); const rec = {}; if (p.trim() !== lkIdDef({ id }, 'veh')) rec.veh = p.trim(); if (a0 && a0.replace(/\.$/, '') !== String(lkLp)) rec.lp = a0; for (const [k, c] of Object.entries(hdr)) { const v = sytuCellVal(ws.getCell(r, c)); if (v && v !== '—' && !HN.has(id + '|' + k) && !((k === 'ma' || k === 'mb') && isElecVeh(id) && !/^\d/.test(String(v).trim()))) rec[k] = v; const fo = xlCellFmt(ws.getCell(r, c), TH); if (fo) (fmt['LK ' + d] = fmt['LK ' + d] || {})[id + '|' + k] = fo; } for (const [k, c] of [['lp', 1], ['veh', 2]]) { const fo = xlCellFmt(ws.getCell(r, c), TH, k === 'veh'); if (fo) (fmt['LK ' + d] = fmt['LK ' + d] || {})[id + '|' + k] = fo; } if (Object.keys(rec).length) rows[id] = rec; }
      lk[d] = { od: dt.a, rows }; { const mt = ownFmt && ownFmt.__meta && ownFmt.__meta['l:' + d]; if (mt) for (const k of ['_lbl', '_x', '_hid']) if (mt[k]) lk[d][k] = mt[k]; } return;
    }
    if (!/SYTUACJA TABOROWA/i.test(t)) return;
    let ds = ''; for (let c = 2; c <= 14 && !ds; c++) { const x = String(sytuCellVal(ws.getCell(1, c))); if (/\d{1,2}.*\d{4}/.test(x)) ds = x; }
    const dt = sytuDateFrom(ds); if (!dt) return; const day = dt.a; const D = {}; let hz = null;
    const MT = (ownFmt && ownFmt.__meta && ownFmt.__meta['y:' + day]) || {}; const xids = new Set(ids); for (const x of (Array.isArray(MT._x) ? MT._x : [])) xids.add(x);
    const lblHz = {}; for (const [k, v] of Object.entries(MT._lbl || {})) if (k[0] === 'H' && typeof v === 'string') lblHz[v.trim().toUpperCase()] = k.slice(1);
    for (const k of ['_x', '_hn', '_lbl', '_hid', '_hidT', '_xAt']) if (MT[k]) D[k] = JSON.parse(JSON.stringify(MT[k])); let hmax = {}, hcnt = 0, glp = 0; const used = new Set(); const SHN = new Set(MT._hint || []); const OV = MT._ov || {}; const hLp = {}; for (const [k, o] of Object.entries(OV)) { const m = k.match(/^H:(I{1,3})-\d+$/); if (m && o && o.lp) (hLp[m[1]] = hLp[m[1]] || new Set()).add(String(o.lp).trim()); } const SOV = {}, SOVn = {}, SOVs = {}; for (const [id, o] of Object.entries(OV)) if (id.slice(0, 2) !== 'H:' && o) { SOV[(String(o.ser || syIdDef({ id }, 'ser')) + '|' + String(o.nr || syIdDef({ id }, 'nr'))).toUpperCase()] = id; if (o.nr) SOVn[String(o.nr).trim().toUpperCase()] = id; if (o.ser) SOVs[String(o.ser).trim().toUpperCase() + '|' + syIdDef({ id }, 'nr')] = id; }
    for (let r = 4; r <= Math.min(ws.rowCount, 400); r++) {
      const a = String(sytuCellVal(ws.getCell(r, 1))), b = String(sytuCellVal(ws.getCell(r, 2))), c = String(sytuCellVal(ws.getCell(r, 3)));
      const hm = (lblHz[a.trim().toUpperCase()] ? [a, lblHz[a.trim().toUpperCase()]] : null) || a.match(/^(I{1,3})\s*RZUT/i); if (hm) { hz = hm[1].toUpperCase(); hcnt = 0; const fo = xlCellFmt(ws.getCell(r, 1), TH, true); if (fo) (fmt['SYTU ' + day] = fmt['SYTU ' + day] || {})[`H:${hz}-1|ser`] = fo; continue; }
      if (hz && hcnt < 100000 && (/^\d{1,3}$/.test(a.trim()) || (hLp[hz] && hLp[hz].has(a.trim())))) { const n = ++hcnt; hmax[hz] = Math.max(hmax[hz] || 0, n); const ho = OV['H:' + hz + '-' + n]; const own = !!(ho || ownFmt); const rec = {}; const hv = i => { const cl = ws.getCell(r, i); return cl.isMerged && cl.master && cl.master.address !== cl.address ? '' : sytuCellVal(cl); }; /* scalona komórka hali = jeden tekst (nie w każdej kolumnie) */ const c2 = hv(3); if (a.trim() !== String(n)) rec.lp = a.trim(); if (own) { if (b) rec.ser = b; if (c2) rec.nr = c2; } else if (b) rec.pr = b; [['pd', 4], ['pg', 5], ['p2', 6], ['puc', 7], ['pr', 8], ['pol', 9], ['uw', 10]].forEach(([k, i]) => { const v = hv(i); if (v && (own || v !== b)) rec[k] = v; }); if (Object.keys(rec).length) (D._hala = D._hala || {})[`${hz}-${n}`] = rec; continue; }
      if (!hz && (!(b && c) || (b.trim() === c.trim() && !/^\d+$/.test(c.trim()) && a.trim() === b.trim())) && !SOV[(b + '|' + c).toUpperCase()]) glp = 0; // pasek grupy (scalona komórka w pliku) zeruje numerację Lp
      let sid = SOV[(b + '|' + c).toUpperCase()]; if (sid && used.has(sid)) sid = null; if (!sid && b && c && !(/^\d+$/.test(c) && sytuIdOf(xids, b, c))) { const s2 = SOVn[c.trim().toUpperCase()] || SOVs[b.trim().toUpperCase() + '|' + c.trim()]; if (s2 && !used.has(s2)) sid = s2; }
      if (!sid && (!b || !/^\d+$/.test(c))) continue; hz = null; glp++;
      const id = sid || sytuIdOf(xids, b, c); if (!id || used.has(id)) { skipped.add(b + '-' + c); continue; } used.add(id);
      const F = fmt['SYTU ' + day] = fmt['SYTU ' + day] || {}; ['lp', 'ser', 'nr', 'pd', 'pg', 'p2', 'puc', 'pr', 'pol', 'uw'].forEach((k, i) => { const fo = syDefCol(k, xlCellFmt(ws.getCell(r, i + 1), TH, k === 'ser' || k === 'nr')); if (fo) F[id + '|' + k] = fo; });
      const rec = {}; [['pd', 4], ['pg', 5], ['p2', 6], ['puc', 7], ['pr', 8], ['pol', 9], ['uw', 10]].forEach(([k, i]) => { let v = sytuCellVal(ws.getCell(r, i)); if (k === 'pd' && typeof v === 'string') { if (/^\s*km\s*$/i.test(v)) v = ''; else v = v.replace(/^(\d[\d\s\u00a0]*(?:[.,]\d+)?)\s*km$/i, '$1'); } if (v && !SHN.has(id + '|' + k)) rec[k] = v; }); { const eq = (x, y) => { x = String(x).trim(); y = String(y).trim(); return x === y || (/^\d+$/.test(x) && /^\d+$/.test(y) && +x === +y); }; if (a.trim() && !eq(a, glp)) rec.lp = a.trim(); if (!eq(b, syIdDef({ id }, 'ser'))) rec.ser = b.trim(); if (!eq(c, syIdDef({ id }, 'nr'))) rec.nr = c.trim(); } if (rec.pr || rec.pol) { const MAN = ownFmt && ownFmt.__man; const s = {};
        if (MAN) { const mk = (MAN[day] || {})[id] || ''; for (const k of ['pr', 'pol']) if (rec[k] && !mk.split(',').includes(k)) s[k] = 1; }
        else { // plik spoza programu: numery pociągów i nazwy stacji = do nadpisania przez Pracę, opis tekstowy (USTERKA, REZERWA…) = ręczny
          if (rec.pol) s.pol = 1; if (rec.pr && /^\d{3,6}(\s*\/\s*\d+)?(\s*[-–,]\s*\d{3,6}(\s*\/\s*\d+)?)*$/.test(String(rec.pr).trim())) s.pr = 1; }
        if (Object.keys(s).length) rec._s = s; }
      if (Object.keys(rec).length) D[id] = rec;
    }
    for (const [h, n] of Object.entries(hmax)) if (n > 3 && !(D._hn && D._hn[h] >= n)) D._hn = { ...(D._hn || {}), [h]: n };
    sy[day] = D;
  });
  if (ownFmt) { for (const k of Object.keys(fmt)) delete fmt[k]; for (const [k, v] of Object.entries(ownFmt)) { const m = k.match(/^s\|((?:SYTU|LK) \d{4}-\d\d-\d\d)\|(.+)$/); if (m) (fmt[m[1]] = fmt[m[1]] || {})[m[2]] = v; } for (const d of Object.keys(sy)) fmt['SYTU ' + d] = fmt['SYTU ' + d] || {}; for (const d of Object.keys(lk)) fmt['LK ' + d] = fmt['LK ' + d] || {}; }
  return { sy, lk, fmt, skipped: [...skipped] };
}
async function sytuImport(file) {
  let res; try { res = await sytuParse(await file.arrayBuffer()); } catch (e) { toast('Nie udało się odczytać pliku: ' + (e.message || e), 'err'); return; }
  const a = Object.keys(res.sy).sort(), b = Object.keys(res.lk).sort(); if (!a.length && !b.length) { toast('W pliku nie ma arkuszy sytuacji taborowej ani liczników', 'warn'); return; }
  const last = a.length ? 'y:' + a[a.length - 1] : 'l:' + b[b.length - 1];
  sytuUndoable(`Import sytuacji z Excela (${a.length} dni, ${b.length} liczn.)`, () => { sytuInit(); for (const d of a) { const old = S.sytu[d] || {}; const nw = res.sy[d]; for (const k of ['_x', '_hn', '_lbl', '_hid', '_hidT', '_xAt']) if (!(k in nw) && old[k]) nw[k] = old[k]; S.sytu[d] = nw; } for (const d of b) { const ol = S.lk[d]; if (ol) for (const k of ['_lbl', '_x', '_hid']) if (ol[k] && !res.lk[d][k]) res.lk[d][k] = ol[k]; { const nw = res.lk[d]; if (ol && ol.rows && nw.rows) for (const [id, o] of Object.entries(ol.rows)) if (!(id in nw.rows)) nw.rows[id] = o; /* pojazdy, których nie ma w pliku (np. w Chojnicach) – zostają */ } S.lk[d] = res.lk[d]; } const st = fmtStore(); for (const [sh, cells] of Object.entries(res.fmt || {})) { sytuFmtCopy(sh, null, true); for (const [k, v] of Object.entries(cells)) st['s|' + sh + '|' + k] = v; } S.tab = last; }, () => openTab(last));
  syHalaWhite(); save(); renderSheet();
  logChange(`Import sytuacji taborowej: ${a.length} dni, liczniki: ${b.length}`);
  S.settings = S.settings || {}; S.settings.syImpLast = { t: new Date().toISOString(), f: String(file && file.name || '').slice(0, 120), n: a.length, l: b.length }; save(); try { renderSheet(); } catch (e) { }
  try { sytuSkipDlg(res, a, b); } catch (e) { }
  toast(`Wczytano: ${plN(a.length, 'zakładkę sytuacji', 'zakładki sytuacji', 'zakładek sytuacji')}${b.length ? ', ' + plN(b.length, 'zakładkę liczników', 'zakładki liczników', 'zakładek liczników') : ''}${res.skipped.length ? ` · pominięto ${res.skipped.length} jednostek spoza naszego taboru` : ''} – Ctrl+Z cofa`, 'ok');
}

/* po wczytaniu z Excela: lista pojazdów pominiętych (nie ma ich w naszym taborze) – żeby było widać, że żaden nasz nie wypadł */
function sytuSkipDlg(res, a, b) {
  const sk = [...new Set(res.skipped || [])].map(x => String(x).trim()).filter(Boolean); if (!sk.length) return;
  const ok = new Set(); for (const d of a) for (const id of Object.keys(res.sy[d] || {})) if (!id.startsWith('_')) ok.add(id); for (const d of b) for (const id of Object.keys((res.lk[d] || {}).rows || {})) ok.add(id);
  const num = v => /^\d+$/.test(v) ? String(+v) : v; const grp = new Map(), nm = new Map(); for (const x of sk) { const m = x.match(/^(.*?)\s*-\s*(\S+)$/); const k0 = m ? m[1].trim() : x; if (!/[A-Za-zĄĆĘŁŃÓŚŹŻąćęłńóśźż]/.test(k0)) continue; const k = k0.toUpperCase(); if (!nm.has(k)) nm.set(k, k0); if (!grp.has(k)) grp.set(k, new Set()); if (m) grp.get(k).add(num(m[2])); }
  let cnt = 0; for (const v of grp.values()) cnt += Math.max(1, v.size); if (!cnt) return;
  const rows = [...grp.entries()].sort((x, y) => x[0].localeCompare(y[0], 'pl')).map(([k, v]) => `<tr><td class="b">${esc(nm.get(k))}</td><td>${[...v].sort((p, q) => (+p || 0) - (+q || 0)).map(esc).join(', ') || '—'}</td><td class="r">${v.size}</td></tr>`).join('');
  const body = h('div', { class: 'syskip', html: `<p>✅ Wczytano <b>${ok.size}</b> naszych pojazdów (${plN(a.length, 'doba', 'doby', 'dób')}${b.length ? ', ' + plN(b.length, 'zakładka liczników', 'zakładki liczników', 'zakładek liczników') : ''}).</p>
<p>⏭ Pominięto <b>${cnt}</b> – tych pojazdów <b>nie ma w naszym taborze</b> (np. odeszły do innego przewoźnika). Sprawdź, czy nie ma tu żadnego naszego:</p>
<table class="lgt"><tr><th>Seria</th><th>Numery</th><th>Ile</th></tr>${rows}</table>
<p class="muted">Brakuje tu naszego pojazdu? Dodaj go w zakładce Tabor albo przyciskiem <b>＋ Dodaj wiersz</b> i wczytaj plik jeszcze raz. Ctrl+Z cofa całe wczytanie.</p>` });
  modal('📥 Wczytano z Excela – pominięte pojazdy', body, h('button', { class: 'btn pri', onclick: closeModal }, 'OK'), { w: 'min(760px,94vw)' });
}

/* ---------- eksport do Excela: zakładki miesiąca, układ jak w oryginale ---------- */
async function sytuExportOrig(m, only) {
  if (!window.ExcelJS) { toast('Brak biblioteki ExcelJS', 'err'); return; }
  let sd = sytuDays().filter(d => syMon(d) === m), ld = lkDays().filter(d => d.slice(0, 7) === m);
  if (only) { sd = only[0] === 'y' ? [only[1]] : []; ld = only[0] === 'l' ? [only[1]] : []; }
  if (!sd.length && !ld.length) { toast('Brak zakładek sytuacji / liczników w tym miesiącu', 'warn'); return; }
  const wb = new ExcelJS.Workbook(); const B = { top: { style: 'thin' }, left: { style: 'thin' }, bottom: { style: 'thin' }, right: { style: 'thin' } };
  const HF = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFE8EEF6' } };
  const fmtCellX = (cell, key) => { const f = fmtEff(key, S.fmt && S.fmt[key]); if (!f) return; if (f.bg && /^#[0-9a-f]{6}$/i.test(f.bg)) cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF' + f.bg.slice(1).toUpperCase() } }; const ft = { ...(cell.font || {}) }; if (f.fc && /^#[0-9a-f]{6}$/i.test(f.fc)) ft.color = { argb: 'FF' + f.fc.slice(1).toUpperCase() }; if (f.b) ft.bold = true; if (f.i) ft.italic = true; if (f.u) ft.underline = true; if (f.s) ft.strike = true; if (f.fs) ft.size = Math.round(+f.fs * 0.75); cell.font = ft; };
  for (const [kind, d] of [...ld.map(d => ['l', d]), ...sd.map(d => ['y', d])].sort((a, b) => a[1].localeCompare(b[1]) || (a[0] === 'l' ? -1 : 1))) {
    if (kind === 'l') {
      const L = S.lk[d] || {}; const ws = wb.addWorksheet(lkLabel(d)); [7, 22, 24, 15, 18, 18, 54].forEach((w, i) => ws.getColumn(i + 1).width = w);
      ws.addRow([`SYTUACJA TABORU PRZYPISANEGO NA STAN PRS GDYNIA - na godz. 6:00 dnia ${lkLabel(d)}.${d.slice(0, 4)}r.`]); ws.mergeCells('A1:G1'); ws.getCell('A1').font = { bold: true, size: 14 }; ws.getCell('A1').alignment = { horizontal: 'center' };
      ws.addRow(['Lp', 'Pojazd', 'Położenie', 'KILOMETRY', 'MOTOGODZ. CZŁON A', 'MOTOGODZ. CZŁON B', 'UWAGI']); ws.addRow([]); ['A', 'B', 'C', 'D', 'E', 'F', 'G'].forEach(c => ws.mergeCells(`${c}2:${c}3`));
      for (const r of [2, 3]) ws.getRow(r).eachCell({ includeEmpty: true }, c => { c.font = { bold: true }; c.alignment = { horizontal: 'center', vertical: 'middle', wrapText: true }; c.border = B; c.fill = HF; });
      for (const r of lkRows(d)) {
        if (r.lbl) { const x = ws.addRow([r.lbl]); ws.mergeCells(`A${x.number}:G${x.number}`); x.getCell(1).font = { bold: true }; x.getCell(1).alignment = { horizontal: 'center' }; continue; }
        const g = k => (lkNoMg(r, k) ? '' : (L.rows && L.rows[r.id] && L.rows[r.id][k]) || (k === 'pol' ? lkVal(d, r, k) : '')); const num = k => /^\d+$/.test(g(k)) ? +g(k) : g(k);
        const x = ws.addRow([r.lp + '.', sytuSer(r.id) + ' - ' + r.id.replace(/^.*-/, ''), g('pol'), num('km'), num('ma'), num('mb'), g('uw')]);
        x.eachCell({ includeEmpty: true }, (c, i) => { c.border = B; c.alignment = { horizontal: i >= 4 && i <= 6 ? 'right' : i === 7 ? 'left' : 'center', vertical: 'middle' }; if (i >= 4 && i <= 6) c.numFmt = '#,##0'; if ((i === 5 || i === 6) && isElecVeh(r.id)) c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFEEF1F5' } }; fmtCellX(c, `s|LK ${d}|${r.id}|${['lp', 'veh', 'pol', 'km', 'ma', 'mb', 'uw'][i - 1]}`); });
        x.getCell(2).font = { ...(x.getCell(2).font || {}), bold: true }; x.height = 20; x.getCell(7).alignment = { ...x.getCell(7).alignment, wrapText: true };
      }
      ws.views = [{ state: 'frozen', ySplit: 3 }]; ws.pageSetup = { orientation: 'portrait', fitToPage: true, fitToWidth: 1, fitToHeight: 1, paperSize: 9, horizontalCentered: true, margins: { left: 0.25, right: 0.25, top: 0.3, bottom: 0.3, header: 0.1, footer: 0.1 } }; ws.pageSetup.printTitlesRow = '2:3';
    } else {
      const ws = wb.addWorksheet(d.slice(8) + (sd.filter(x => x.slice(8) === d.slice(8)).length > 1 ? '.' + d.slice(5, 7) : '')); [7, 16, 12, 22, 12, 22, 22, 50, 28, 90].forEach((w, i) => ws.getColumn(i + 1).width = w);
      const nd = addDays(d, 1); ws.getCell('A1').value = ((S.settings || {}).syTitle || 'SYTUACJA TABOROWA PRS GDYNIA') + ' ' + String(monName(syMon(d)) || '').toUpperCase(); ws.getCell('A1').font = { name: 'Calibri', bold: true, size: 19, color: { argb: 'FF006600' } };
      ws.getCell('J1').value = `${d.slice(8)}/${nd.slice(8)}.${nd.slice(5, 7)}.${nd.slice(0, 4)}r`; ws.getCell('J1').font = { name: 'Calibri', bold: true, size: 19 }; ws.getCell('J1').alignment = { horizontal: 'right' };
      ws.addRow(['Lp', 'Pojazd', '', 'Termin "PK"', '', '"P2"', 'Mycie  "PUC4"', 'PRACA / USTERKA / REZERWA / PO', 'Położenie', 'UWAGI']); ws.addRow(['', 'Seria', 'Numer', 'Dzień', 'Godz', '', '', '', '', '']); ws.addRow(['', 1, 2, 3, 4, 5, 6, 7, 8, 9]);
      ws.mergeCells('B2:C2'); ws.mergeCells('D2:E2'); ['A', 'F', 'G', 'H', 'I', 'J'].forEach(c => ws.mergeCells(`${c}2:${c}3`));
      for (const r of [2, 3, 4]) ws.getRow(r).eachCell({ includeEmpty: true }, c => { c.font = { name: 'Calibri', bold: true, size: 19 }; c.alignment = { horizontal: 'center', vertical: 'middle', wrapText: true }; c.border = B; c.fill = HF; });
      let g = -1;
      for (const r of sytuRows(d)) {
        if (r.lbl) continue;
        if (r.hala) { if (r.n === 1) { const x = ws.addRow([`${r.hala} RZUT - HALA`]); ws.mergeCells(`A${x.number}:J${x.number}`); x.getCell(1).font = { name: 'Calibri', bold: true, size: 22 }; x.getCell(1).alignment = { horizontal: 'center' }; x.height = 34; }
          const txt = SYTU_F.map(k => sytuGet(d, r, k)).filter(Boolean).join(' · '); const x = ws.addRow([r.n, txt]); ws.mergeCells(`B${x.number}:J${x.number}`); x.eachCell({ includeEmpty: true }, c => { c.border = B; c.font = { name: 'Calibri', bold: true, size: 22 }; }); x.height = 34; continue; }
        if (r.grp !== g && g !== -1) ws.addRow([]); g = r.grp;
        const v = k => sytuGet(d, r, k); const num = r.id.replace(/^.*-/, '');
        const x = ws.addRow([r.lp, syFree(r.id) ? '' : sytuSer(r.id), /^\d+$/.test(num) ? +num : num, v('pd'), v('pg'), v('p2'), v('puc'), v('pr'), v('pol'), v('uw')]);
        x.eachCell({ includeEmpty: true }, (c, i) => { c.border = B; c.font = { name: 'Calibri', size: 22 /* 10.84: Uwagi też 22 (dyspozytor 31.12.2026) */, bold: true, ...(i === 6 ? { color: { argb: 'FF7B0A1E' } } : i === 7 ? { color: { argb: 'FF0070C0' } } : {}) }; c.alignment = { horizontal: i === 10 ? 'left' : 'center', vertical: 'middle', wrapText: i >= 8 }; fmtCellX(c, `s|SYTU ${d}|${r.id}|${['lp', 'ser', 'nr', 'pd', 'pg', 'p2', 'puc', 'pr', 'pol', 'uw'][i - 1]}`); }); x.height = 34;
        if (!x.getCell(2).font || !x.getCell(2).font.color) x.getCell(2).font = x.getCell(3).font = { ...x.getCell(2).font, bold: true,  };
      }
      ws.views = [{ state: 'frozen', ySplit: 4 }]; ws.pageSetup = { orientation: 'portrait', fitToPage: true, fitToWidth: 1, fitToHeight: 1, paperSize: 9, horizontalCentered: true, margins: { left: 0.2, right: 0.2, top: 0.3, bottom: 0.3, header: 0.1, footer: 0.1 } }; ws.pageSetup.printTitlesRow = '2:4';
    }
  }
  await xlWmAll(wb); const buf = await wb.xlsx.writeBuffer();
  const ok = await saveBlob(only ? dlName(syDocBase(only[0], only[1]), 'xlsx') : dlName(`Sytuacja taborowa ${monTxt(m)}`, 'xlsx'), new Blob([buf], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }));
  if (ok) { toast(`Zapisano do Excela: ${plN(sd.length, 'sytuacja', 'sytuacje', 'sytuacji')}${ld.length ? ', ' + plN(ld.length, 'zakładka liczników', 'zakładki liczników', 'zakładek liczników') : ''}`, 'ok'); logChange('Eksport sytuacji taborowej'); }
}

/* ---------- druk sytuacji / liczników: 1 strona A4 pionowo ---------- */
/* znak wodny wydruku (ten sam co w programie) – mechanizm dla każdego wydruku Sytuacji */
function syWmCss() { try { if (typeof wmEnsure === 'function') wmEnsure(); const wm = (getComputedStyle(document.body).getPropertyValue('--wm') || '').trim(); if (!/^url\(/.test(wm) || /<\/style/i.test(wm)) return ''; return `.tw{position:relative}.tw::after{content:"";position:absolute;inset:0;pointer-events:none;z-index:5;background:${wm} center center/62% no-repeat;opacity:.08;mix-blend-mode:multiply}@media print{.tw::after{display:none!important}body::before{content:"";position:fixed;inset:0;pointer-events:none;z-index:5;background:${wm} center center/62% no-repeat;opacity:.08;mix-blend-mode:multiply}}`; } catch (e) { return ''; } }
function sytuPrintHtml(kind, d) {
  const E = x => esc(String(x ?? ''));
  const st = (fk, extra) => { const f = fmtEff(fk, S.fmt && S.fmt[fk]); let z = extra || ''; if (f) { if (f.bg) z += `background:${f.bg};`; if (f.fc) z += `color:${f.fc};`; if (f.b) z += 'font-weight:700;'; if (f.i) z += 'font-style:italic;'; if (f.u || f.s) z += `text-decoration:${f.u ? 'underline ' : ''}${f.s ? 'line-through' : ''};`; } return z ? ` style="${z}"` : ''; };
  let head, body = '', cols, title;
  if (kind === 'l') {
    const L = S.lk[d] || {}; const od = L.od || addDays(d, -1); const fn = 'LK ' + d;
    title = `SYTUACJA TABORU PRZYPISANEGO NA STAN PRS GDYNIA – na godz. 6:00 dnia ${plDate(od).slice(0, 5)}-${plDate(d)}r.`;
    cols = [5, 17, 17, 13, 12, 12, 24];
    head = '<tr><th>Lp</th><th>Pojazd</th><th>Położenie</th><th>KILOMETRY</th><th>MOTOGODZ.<br>CZŁON A</th><th>MOTOGODZ.<br>CZŁON B</th><th>UWAGI</th></tr>';
    for (const r of lkRows(d)) {
      if (r.lbl) { body += `<tr class="lbl"><td colspan="7">${E(r.lbl)}</td></tr>`; continue; }
      const g = k => lkVal(d, r, k); const n = k => /^\d+$/.test(g(k)) ? NF0.format(+g(k)) : E(g(k));
      const fk = k => `s|${fn}|${r.id}|${k}`; const ch = ''; /* Sytuacja: numer i seria zawsze czarne (także pojazd z Chojnic dopisany do Gdyni) */
      body += `<tr><td class="c"${st(fk('lp'))}>${E(lkGet(d, r, 'lp') || (lkIsClr(d, r, 'lp') ? '' : lkIdDef(r, 'lp')))}</td><td class="c b"${st(fk('veh'), ch)}>${E(lkGet(d, r, 'veh') || (lkIsClr(d, r, 'veh') ? '' : lkIdDef(r, 'veh')))}</td><td class="c"${st(fk('pol'))}>${E(g('pol'))}</td><td class="r"${st(fk('km'))}>${n('km')}</td>` +
        ['ma', 'mb'].map(k => lkNoMg(r, k) ? '<td class="na"></td>' : `<td class="r"${st(fk(k))}>${n(k)}</td>`).join('') + `<td${st(fk('uw'))}>${E(g('uw'))}</td></tr>`;
    }
  } else {
    const nd = addDays(d, 1); const fn = 'SYTU ' + d;
    title = `${esc((S.settings || {}).syTitle || 'SYTUACJA TABOROWA PRS GDYNIA')} ${esc(String(monName(syMon(d)) || '').toUpperCase())} <span class="dt ${SY_PILLCLS(d)}">${d.slice(8)}/${nd.slice(8)}.${nd.slice(5, 7)}.${nd.slice(0, 4)}r.</span>`;
    cols = [3.5, 7, 6, 8, 5, 8, 8, 21, 11, 22.5];
    head = '<tr><th rowspan="2">Lp</th><th colspan="2">Pojazd</th><th colspan="2">Termin „PK”</th><th rowspan="2">„P2”</th><th rowspan="2">Mycie „PUC4”</th><th rowspan="2">PRACA / USTERKA / REZERWA / PO</th><th rowspan="2">Położenie</th><th rowspan="2">UWAGI</th></tr><tr><th>Seria</th><th>Numer</th><th>Dzień</th><th>Godz.</th></tr>';
    let g = -1;
    for (const r of sytuRows(d)) {
      if (r.lbl) { body += `<tr class="lbl"><td colspan="10">${E(r.lbl)}</td></tr>`; g = r.grp; continue; }
      if (r.hala) { body += `<tr><td class="c">${r.n}</td><td colspan="9">${E(SYTU_F.map(k => sytuGet(d, r, k)).filter(Boolean).join(' · '))}</td></tr>`; continue; }
      const fk = k => `s|${fn}|${r.id}|${k}`; const ch = ''; /* Sytuacja: numer i seria zawsze czarne (także pojazd z Chojnic dopisany do Gdyni) */
      body += `<tr><td class="c"${st(fk('lp'))}>${E(sytuGet(d, r, 'lp') || (syIsClr(d, r, 'lp') ? '' : syIdDef(r, 'lp')))}</td><td class="c b"${st(fk('ser'), ch)}>${E(sytuGet(d, r, 'ser') || (syIsClr(d, r, 'ser') ? '' : syIdDef(r, 'ser')))}</td><td class="c b"${st(fk('nr'), ch)}>${E(sytuGet(d, r, 'nr') || (syIsClr(d, r, 'nr') ? '' : syIdDef(r, 'nr')))}</td>` +
        ['pd', 'pg', 'p2', 'puc', 'pr', 'pol', 'uw'].map(k => `<td class="${k === 'uw' || k === 'pr' ? 'w' : 'c'}"${st(fk(k), k === 'p2' ? 'color:#7b0a1e;' : k === 'puc' ? 'color:#0070c0;' : '')}>${E(sytuGet(d, r, k))}</td>`).join('') + '</tr>';
    }
  }
  return `<!DOCTYPE html><html lang="pl"><head><meta charset="utf-8"><title>${esc(syPrnTitle(kind, d))}</title><style>
@page{size:A4 portrait;margin:7mm}
*{box-sizing:border-box;-webkit-print-color-adjust:exact;print-color-adjust:exact}
html,body{margin:0;padding:0;background:#fff;color:#111;font-family:Calibri,'Segoe UI',Arial,sans-serif}
#pg{width:196mm;transform-origin:0 0}
h1{font-size:13pt;margin:0 0 2mm;text-align:center;font-weight:800;letter-spacing:.2px;color:#006600;background:#e2efda;border:2px solid #a9d08e;border-radius:2mm;padding:.8mm 0}
h1 .dt{display:inline-block;margin-left:8px;padding:0 8px;border-radius:5px;background:#d4001a;color:#fff}
h1 .dt.sytd-sb{background:#c6e0b4;color:#1d2b3e}h1 .dt.sytd-rob{background:#fff;color:#1d2b3e;box-shadow:inset 0 0 0 2px #1d2b3e} /* 10.64: kolor daty = kolor dnia (sobota zielona, niedziela/święto czerwone, roboczy biały) */
table{width:100%;border-collapse:collapse;table-layout:fixed;font-size:7.6pt;line-height:1.15}
th{background:#e2efda;font-weight:800;border:.6pt solid #555;padding:1px 2px;text-align:center;vertical-align:middle}
td{border:.5pt solid #777;padding:0 2px;vertical-align:middle;overflow-wrap:anywhere;height:var(--rh,5mm)}
tbody tr{height:var(--rh,5mm);page-break-inside:avoid;break-inside:avoid}
td>.x{height:calc(var(--rh,5mm) - 1px);display:flex;align-items:center;justify-content:flex-start;overflow:hidden;line-height:1.08}
td>.x{justify-content:center;text-align:center}
td>.x>span{display:block;max-width:100%}
td,td.c,td.r,td.w{text-align:center}td.b{font-weight:700}
td.na{background:#eef1f5}
tr.lbl td{background:#ddebf7;font-weight:800;text-align:center}
tr.gap{height:1.6mm}tr.gap td{border-left:0;border-right:0;height:1.6mm;padding:0}
.foot{margin-top:1.5mm;font-size:6.5pt;color:#666;text-align:right}
${syWmCss()}</style></head><body><div id="pg"><h1>${title}</h1><div class="tw"><table><colgroup>${cols.map(w => `<col style="width:${w}%">`).join('')}</colgroup><thead>${head}</thead><tbody>${body}</tbody></table></div><div class="foot">Wydruk: ${plDate(todayIso())} · Dyspozytor Trakcji PRS Gdynia</div></div><script>(function(){
var MM=96/25.4;
function fit(){
  var pg=document.getElementById('pg'),tb=pg.querySelector('tbody'),rows=[].slice.call(tb.rows);
  var gaps=rows.filter(function(r){return r.className==='gap'}).length,n=rows.length-gaps;
  var used=pg.querySelector('h1').offsetHeight+pg.querySelector('thead').offsetHeight+pg.querySelector('.foot').offsetHeight+3*MM;
  var avail=276*MM-used,rh=Math.max(2.6*MM,Math.min(6.2*MM,(avail-gaps*1.6*MM)/n));
  document.documentElement.style.setProperty('--rh',rh.toFixed(2)+'px');
  rows.forEach(function(r){if(r.className==='gap')return;[].forEach.call(r.cells,function(td){
    var x=td.firstChild;if(!x||x.className!=='x'){x=document.createElement('div');x.className='x';var sp=document.createElement('span');while(td.firstChild)sp.appendChild(td.firstChild);x.appendChild(sp);td.appendChild(x);}
    var sp=x.firstChild,b=parseFloat(getComputedStyle(td).fontSize),fs=b;sp.style.fontSize='';
    /* 10.80: bez zmniejszania czcionki – tekst się zawija, wiersz rośnie (Nie usuwać) */
    if(sp.offsetHeight>x.clientHeight+0.5){var nh=Math.min(rh*8,sp.offsetHeight+2);r.style.height=nh.toFixed(2)+'px';[].forEach.call(r.cells,function(c){if(c.firstChild&&c.firstChild.style)c.firstChild.style.height=(nh-1).toFixed(2)+'px';});}
    for(var i=0;i<14&&(sp.offsetHeight>x.clientHeight+0.5||sp.scrollWidth>x.clientWidth+0.5);i++){fs*=0.92;sp.style.fontSize=fs.toFixed(2)+'px';}
  });});
}
var SPLIT=0;function one(){var p=document.getElementById('pg');p.style.zoom='';p.style.transform='';if(SPLIT)return;var H=283*MM,h=p.scrollHeight;if(h>H){var z=H/h;if(z>=0.55)p.style.zoom=z.toFixed(4);}}
fit();one();window.addEventListener('beforeprint',function(){fit();one();});})();<\/script></body></html>`;
}
function sytuPrint(kind, d) {
  if (!d) return; if (curTabKey() !== kind + ':' + d) { openTab(kind + ':' + d); }
  const sh = kind === 'l' ? VR._lkSheet : VR._sytuSheet; let html = null;
  try { if (sh && sh.wrap && sh.wrap.isConnected) { const nd = addDays(d, 1); const od = (S.lk[d] || {}).od || addDays(d, -1);
    const t = kind === 'l' ? `SYTUACJA TABORU PRZYPISANEGO NA STAN PRS GDYNIA – na godz. 6:00 dnia <span class="dt">${plDate(od).slice(0, 5)}-${plDate(d)}r.</span>` : `${esc((S.settings || {}).syTitle || 'SYTUACJA TABOROWA PRS GDYNIA')} ${esc(String(monName(syMon(d)) || '').toUpperCase())} <span class="dt ${SY_PILLCLS(d)}">${d.slice(8)}/${nd.slice(8)}.${nd.slice(5, 7)}.${nd.slice(0, 4)}r.</span>`;
    html = ssPrintSnapshot(sh, t, syPrnTitle(kind, d), kind === 'y' ? (S.sytu[d] || {})._prn : ''); } } catch (e) { html = null; }
  if (!html) html = sytuPrintHtml(kind, d);
  const fr = document.createElement('iframe'); fr.setAttribute('aria-hidden', 'true'); fr.style.cssText = 'position:fixed;right:0;bottom:0;width:794px;height:1123px;border:0;opacity:0;pointer-events:none;z-index:-1';
  document.body.append(fr); const doc = fr.contentDocument; doc.open(); doc.write(html); doc.close();
  const go = () => {
    try {
      const back = () => { const sh = SimpleSheet.active; if (document.activeElement === fr || document.activeElement === document.body || !document.activeElement) { if (sh && sh.wrap && sh.wrap.isConnected) sh.wrap.focus({ preventScroll: true }); else if (typeof refocus === 'function') refocus(); } };
      try { fr.contentWindow.addEventListener('afterprint', () => setTimeout(() => { back(); fr.remove(); }, 50)); } catch (e) { }
      fr.contentWindow.focus(); fr.contentWindow.print(); setTimeout(back, 0);
    } catch (e) { toast('Drukowanie zablokowane w tym oknie – użyj „📤 Excel (ta zakładka)” i drukuj z Excela', 'warn'); }
    setTimeout(() => { if (fr.isConnected) fr.remove(); }, 60000);
  };
  setTimeout(go, 120); logChange('Druk ' + (kind === 'l' ? 'liczników ' + lkLabel(d) : 'sytuacji ' + sytuLabel(d)));
}
document.addEventListener('keydown', e => { if ((e.ctrlKey || e.metaKey) && !e.altKey && !e.shiftKey && e.key.toLowerCase() === 'p' && S.view === 'grid') { const k = curTabKey(); if (/^[yl]:/.test(k)) { e.preventDefault(); e.stopPropagation(); sytuPrint(k[0], k.slice(2)); } } }, true);

/* nowy miesiąc → automatycznie zakładki SYTUACJA (kopia ostatniej) i LICZNIKI (na 1. dzień, z podpowiedziami) */
function sytuAutoMonth(m) {
  if (!/^\d{4}-\d\d$/.test(m) || (typeof LIVE !== 'undefined' && LIVE.mode === 'view')) return false;
  sytuInit(); let ch = false; const d = m + '-01';
  if (!S.prace.some(p => pracaDates(p).some(x => x.startsWith(m)))) return false;
  const NA = Array.isArray(S.sytu._noAuto) ? S.sytu._noAuto : []; const sd = sytuDays(); if (!NA.includes('y:' + m) && !sd.some(x => syMon(x) === m)) { const prev = sd.filter(x => x < d).pop(); if (prev && syMon(prev) < m) { S.sytu[d] = sytuSoften(sytuCopyEff(prev)); S.sytu[d]._auto = 1; sytuFmtCopy('SYTU ' + prev, 'SYTU ' + d, false); ch = true; } }
  const ld = lkDays(); if (!NA.includes('l:' + m) && !ld.some(x => x.startsWith(m))) { const pl = ld.filter(x => x < d).pop(); if (pl && pl.slice(0, 7) < m) { S.lk[d] = { od: addDays(d, -1), rows: lkCarry(pl), _auto: 1 }; if (S.lk[pl]) for (const q of ['_lbl', '_x', '_hid']) if (S.lk[pl][q]) S.lk[d][q] = JSON.parse(JSON.stringify(S.lk[pl][q])); sytuFmtCopy('LK ' + pl, 'LK ' + d, false, k => !/\|(km|ma|mb)$/.test(k)); ch = true; } }
  if (ch) { save(); toast(`${monName(m)}: dodano zakładki SYTUACJA i LICZNIKI (przeniesione z poprzedniego miesiąca – 🗑 usuwa)`, 'ok'); logChange('Sytuacja/liczniki – nowy miesiąc ' + m); }
  return ch;
}

/* ---------- wydruk = wierne odwzorowanie arkusza z programu (te same czcionki, kolory, pogrubienia, wyśrodkowanie, równe wiersze) ---------- */
function ssPrintSnapshot(sheet, titleHtml, docTitle, prnMode) {
  const tbl = sheet.wrap.querySelector('table.grid'); if (!tbl) return null;
  const HL = ['insel', 'cur', 'colhl', 'rowhl', 'colhov', 'rowhov', 'xlfp', 'srch', 'hit', 'syau', 'sydf'];
  const saved = []; for (const el of tbl.querySelectorAll('td,th')) { const cl = HL.filter(c => el.classList.contains(c)); if (cl.length) { saved.push([el, cl]); el.classList.remove(...cl); } }
  const trs = [...tbl.querySelectorAll('tr')]; const rowsOn = trs.map(tr => tr.classList.contains('rowhl') || tr.classList.contains('cur'));
  trs.forEach(tr => tr.classList.remove('rowhl', 'cur'));
  const colW = [...tbl.querySelectorAll('colgroup col')].map(c => parseFloat(c.style.width) || 0);
  /* Sytuacja / Liczniki: UWAGI zawsze szerokie na kartce (min. 29% szerokości), niezależnie od szerokości kolumny na ekranie */
  if (/^(Sytuacja|Liczniki)/.test(docTitle || '') && colW.length > 3) { const li = colW.length - 1; const rest = colW.slice(0, li).reduce((a, b) => a + b, 0); const minU = 0.29; if (rest > 0 && colW[li] / (rest + colW[li]) < minU) colW[li] = rest * minU / (1 - minU); }
  const totW = colW.reduce((a, b) => a + b, 0) || 1;
  const k = (191 * 96 / 25.4) / totW; // skala: szerokość arkusza → szerokość kartki A4 (196 mm)
  const st = (el, isTh) => { const c = getComputedStyle(el); const fs = parseFloat(c.fontSize) || 14;
    const bd = side => { const w = parseFloat(c['border' + side + 'Width']) || 0; return w ? `border-${side.toLowerCase()}:${Math.max(0.6, w * k * 1.6).toFixed(2)}px solid ${c['border' + side + 'Color']};` : ''; };
    let bg = c.backgroundColor; if (bg === 'rgba(0, 0, 0, 0)' || bg === 'transparent') bg = isTh ? '#e4e8ee' : '#fff';
    return { css: `font-family:${c.fontFamily.replace(/"/g, "'")};font-weight:${c.fontWeight};font-style:${c.fontStyle};color:${c.color};background:${bg};text-decoration:${c.textDecorationLine === 'none' ? 'none' : c.textDecorationLine};${bd('Top')}${bd('Bottom')}${bd('Left')}${bd('Right')}`, fs }; };
  let head = '';
  for (const tr of tbl.querySelectorAll('thead tr')) { if (tr.classList.contains('h0') || tr.classList.contains('ssbr')) continue;
    head += '<tr>' + [...tr.cells].map(th => { const x = st(th, true); return `<th${th.colSpan > 1 ? ` colspan="${th.colSpan}"` : ''}${th.rowSpan > 1 ? ` rowspan="${th.rowSpan}"` : ''} data-fs="${x.fs}" style="${x.css}">${th.innerHTML.replace(/<(?!br\b)[^>]+>/gi, '')}</th>`; }).join('') + '</tr>'; }
  let body = '', n = 0;
  /* 10.70 MECHANIZM (dyspozytor 23.12.2026): Sytuacja – grupa ZWINIĘTA na ekranie (np. WAGONY ROWEROWE poza sezonem) NIE drukuje się (druk, PDF, kartka Excela); rozwinięta – drukuje się.
     Arkusz z danymi w Excelu zostaje pełny (nic nie ginie przy ponownym wczytaniu). Nie usuwać. */
  const SYC = (typeof VR !== 'undefined' && sheet === VR._sytuSheet && typeof syColl === 'function') ? syColl() : null;
  for (const tr of tbl.querySelectorAll('tbody tr')) { if (tr.style.display === 'none') continue; /* wiersz ukryty (Ctrl+9) – jak w Excelu nie drukuje się */ if (SYC) { const tdr = tr.querySelector('td[data-r]'); const mr = tdr && sheet.rows && sheet.rows[+tdr.dataset.r]; if (mr && mr.grp != null && SYC['y|' + mr.grp]) continue; } const isHz = tr.classList.contains('syh') || (tr.classList.contains('sylbl') && tr.nextElementSibling && tr.nextElementSibling.classList.contains('syh')); if ((prnMode === 'veh' && isHz) || (prnMode === 'hala' && !isHz)) continue; n++;
    if (tr.classList.contains('sylbl')) { const t = (tr.querySelector('.sylt') || tr).textContent.trim(); const td0 = tr.querySelector('td'); let st = '', sp = ''; if (td0 && /\bfmt\b/.test(td0.className)) { const a = getComputedStyle(td0), q = getComputedStyle(tr.querySelector('.sylt') || td0); st = ` style="background:${a.backgroundColor}!important"`; sp = ` style="color:${q.color};font-weight:${q.fontWeight};font-style:${q.fontStyle};text-decoration:${q.textDecorationLine};font-family:${q.fontFamily.replace(/"/g, "'")}"`; } body += `<tr class="glbl${tr.nextElementSibling && tr.nextElementSibling.classList.contains('syh') ? ' hz' : ''}"><td colspan="${colW.length}" data-fs="22"${st}><div class="x"><span${sp}>${esc(t)}</span></div></td></tr>`; continue; }
    body += '<tr' + (tr.classList.contains('syh') ? ' class="hz"' : '') + '>' + [...tr.cells].map(td => { const x = st(td, false); const hint = td.querySelector('.syhint'); const txt = hint ? hint.textContent.trim() : (td.querySelector('.syna') ? '—' : td.textContent.replace(/▾/g, '').trim());
      const ta = getComputedStyle(td).textAlign; const jx = /left|start/.test(ta) ? 'flex-start' : /right|end/.test(ta) ? 'flex-end' : '';
      return `<td${td.colSpan > 1 ? ` colspan="${td.colSpan}"` : ''} data-fs="${x.fs}" style="${x.css}"><div class="x"${jx ? ` style="justify-content:${jx};text-align:${jx === 'flex-start' ? 'left' : 'right'}"` : ''}><span${hint ? ` style="color:${getComputedStyle(hint).color};font-style:${getComputedStyle(hint).fontStyle}"` : ''}>${!hint && typeof agmRtHtml === 'function' ? agmRtHtml(td, txt) : esc(txt)}</span></div></td>`; }).join('') + '</tr>'; }
  const rowH = parseFloat(getComputedStyle(tbl.querySelector('tbody tr td') || tbl).height) || 40;
  const wm = (getComputedStyle(document.body).getPropertyValue('--wm') || '').trim(); const wmCss = /^url\(/.test(wm) && !/<\/style/i.test(wm) ? `.tw::after{content:"";position:absolute;inset:0;pointer-events:none;background:${wm} center center/62% no-repeat;opacity:.08;mix-blend-mode:multiply}@media print{.tw::after{display:none!important}body::before{content:"";position:fixed;inset:0;pointer-events:none;z-index:5;background:${wm} center center/62% no-repeat;opacity:.08;mix-blend-mode:multiply}}` : '';
  for (const [el, cl] of saved) el.classList.add(...cl); trs.forEach((tr, i) => { if (rowsOn[i]) tr.classList.add('rowhl'); });
  return `<!DOCTYPE html><html lang="pl"><head><meta charset="utf-8"><title>${esc(docTitle)}</title><style>
@page{size:A4 portrait;margin:7mm}
*{box-sizing:border-box;-webkit-print-color-adjust:exact;print-color-adjust:exact}
html,body{margin:0;padding:0;background:#fff}
#pg{width:196mm;border:2.4px solid #1d2b3e;border-radius:2mm;padding:1.6mm 1.6mm 0}
table{border:2.2px solid #33435a} /* 10.36: wewnętrzna ramka jednolita – ta sama gruba kreska co nad nagłówkiem */
.tw{position:relative}
${wmCss}
h1{margin:0 0 2.2mm;text-align:center;font:800 13pt "Segoe UI",Arial,sans-serif;color:#006600;letter-spacing:.2px}
h1 .dt{display:inline-block;margin-left:8px;padding:0 9px;border-radius:6px;background:#d4001a;color:#fff}
h1 .dt.sytd-sb{background:#c6e0b4;color:#1d2b3e}h1 .dt.sytd-rob{background:#fff;color:#1d2b3e;box-shadow:inset 0 0 0 2px #1d2b3e} /* 10.64: kolor daty = kolor dnia (sobota zielona, niedziela/święto czerwone, roboczy biały) */
table{width:100%;border-collapse:collapse;table-layout:fixed}
th,td{text-align:center!important;vertical-align:middle!important;padding:0 1.5px;overflow:hidden}
th{line-height:1.1;padding:1px 1.5px}
tbody tr{page-break-inside:avoid;break-inside:avoid}
td>.x{display:flex;align-items:center;justify-content:center;text-align:center;overflow:hidden;line-height:1.08}
td>.x>span{display:block;max-width:100%;overflow-wrap:anywhere}
.foot{margin-top:1.5mm;font:6.5pt "Segoe UI",Arial,sans-serif;color:#777;text-align:right}
thead tr:first-child th{border-top:2.2px solid #33435a!important}
tr.glbl td{background:#ddebf7;color:#1d2b3e;font:900 8pt "Segoe UI",Arial,sans-serif;letter-spacing:.6px;border:1.2px solid #55657c;border-top:2.2px solid #33435a!important;border-bottom:2.2px solid #33435a!important;box-shadow:none!important;background-clip:padding-box} /* 10.36: kreski grup jednolite (góra = dół = kreska nad nagłówkiem) */ /* Łatka 10.4: kreska zamykająca ostatni pojazd każdej grupy (EZT, hybrydy, SA, hala – także nowe grupy) */
${/^(Sytuacja|Liczniki)/.test(docTitle || '') ? "h1,th,td,td *,.foot{font-family:Calibri,Carlito,'Segoe UI',Arial,sans-serif!important}h1{background:#e2efda;border:2px solid #a9d08e;border-radius:2mm;padding:.8mm 0;color:#006600}" : ''}</style></head><body><div id="pg"><h1>${titleHtml}</h1><div class="tw"><table><colgroup>${colW.map(w => `<col style="width:${(w / totW * 100).toFixed(3)}%">`).join('')}</colgroup><thead>${head}</thead><tbody>${body}</tbody></table></div><div class="foot">Wydruk: ${plDate(todayIso())} · Dyspozytor Trakcji PRS Gdynia</div></div>
<script>(function(){var MODE=${JSON.stringify(String(prnMode || ''))},SY=${/^(Sytuacja|Liczniki)/.test(docTitle || '') ? 1 : 0},SYT=${/^Sytuacja/.test(docTitle || '') ? 1 : 0},K=${k.toFixed(5)},RH=${rowH.toFixed(2)},MM=96/25.4,ALL=null,PAGES=1;
/* 10.70 MECHANIZM (dyspozytor 23.12.2026): dużo pojazdów (cała Gdynia + wagony) → 2 kartki A4 (albo więcej), każda z tytułem, nagłówkiem i ramką na całą stronę.
   Wiersze i czcionki jak na zwykłym wydruku (17,5 px), 1. kartka zapełniona do końca, reszta na 2. kartce. Ten sam podział w druku, PDF i Excelu (MODE p1, p2…). Nie usuwać. */
function unpage(){if(!ALL)return;var pg=document.getElementById('pg'),tb=pg.querySelector('tbody');ALL.forEach(function(r){tb.appendChild(r);});[].slice.call(document.querySelectorAll('.pgx')).forEach(function(x){x.parentNode.removeChild(x);});pg.style.minHeight='';ALL=null;PAGES=1;document.documentElement.setAttribute('data-pages','1');}
function fit(){unpage();var pg=document.getElementById('pg'),tb=pg.querySelector('tbody'),rows=[].slice.call(tb.rows),n=rows.length||1;
 [].forEach.call(pg.querySelectorAll('th'),function(th){th.style.fontSize=(parseFloat(th.dataset.fs)*K*1.35).toFixed(2)+'px';});
 var used=pg.querySelector('h1').offsetHeight+pg.querySelector('thead').offsetHeight+pg.querySelector('.foot').offsetHeight+6*MM;
 var rh=Math.max(2.3*MM,(279*MM-used)/n),f=Math.min(K*1.5,rh/RH*1.55);
 if(SY){var hf=(22*f).toFixed(2)+'px';[].forEach.call(pg.querySelectorAll('th'),function(th){th.style.fontSize=hf;th.style.fontWeight='700';th.style.wordBreak='keep-all';var z=22*f;for(var i=0;i<20&&th.scrollWidth>th.clientWidth+0.5;i++){z*=0.94;th.style.fontSize=z.toFixed(2)+'px';}});var h1=pg.querySelector('h1');h1.style.fontSize=hf;[].forEach.call(h1.querySelectorAll('*'),function(e){e.style.fontSize=hf;});used=h1.offsetHeight+pg.querySelector('thead').offsetHeight+pg.querySelector('.foot').offsetHeight+6*MM;rh=Math.max(2.3*MM,(279*MM-used)/n);f=Math.min(K*1.5,rh/RH*1.55);}
 /* wiersz z długim tekstem (np. Uwagi) ROŚNIE zamiast zmniejszać tekst do nieczytelnego; reszta wierszy się ściska, żeby całość została na kartce */
 function setH(r,h){r.style.height=h.toFixed(2)+'px';[].forEach.call(r.cells,function(td){td.style.height=h.toFixed(2)+'px';td.firstChild.style.height=(h-1).toFixed(2)+'px';});}
 function lay(L,rh,f){var C=[];L.forEach(function(r){setH(r,rh);[].forEach.call(r.cells,function(td){var x=td.firstChild,sp=x.firstChild,b=parseFloat(td.dataset.fs)*f;sp.style.fontSize=b.toFixed(2)+'px';C.push({r:r,x:x,sp:sp,b:b,fs:b});});});
  /* 10.37: najpierw wszystkie zapisy, potem wszystkie odczyty (jedno przeliczenie strony na rundę zamiast na każdą komórkę) – ten sam wynik, wielokrotnie szybciej */
  /* MECHANIZM 10.80 (dyspozytor 28.12, Nie usuwać): czcionka w każdej komórce = DOKŁADNIE ta ustawiona (rozmiar i rodzaj) – jak w sąsiednich komórkach.
     Długi tekst NIE jest zmniejszany: zawija się w kolejne linie, a wiersz rośnie. Cała kartka skaluje się równo (wszystkie komórki tak samo), więc proporcje 1:1. Druk = PDF = Excel. */
  var P;
  var need=new Map();C.forEach(function(c){if(c.sp.offsetHeight>c.x.clientHeight+0.5)need.set(c.r,Math.max(need.get(c.r)||rh,Math.min(rh*8,c.sp.offsetHeight+2)));});
  need.forEach(function(n,r){if(n>rh+0.5)setH(r,Math.ceil(n*2)/2);});
  C.forEach(function(c){c.fs=parseFloat(c.sp.style.fontSize);});P=C.slice();for(var i=0;i<16&&P.length;i++){P=P.filter(function(c){return c.sp.offsetHeight>c.x.clientHeight+0.5||c.sp.scrollWidth>c.x.clientWidth+0.5;});P.forEach(function(c){c.fs*=0.92;c.sp.style.fontSize=c.fs.toFixed(2)+'px';});}
  var tot=0;L.forEach(function(r){tot+=r.getBoundingClientRect().height;});return tot;}
 var avail=279*MM-used,rh0=rh,f0=f;
 function fitL(L,av){if(lay(L,rh0,f0)<=av+1)return 1;var lo=1.8*MM,hi=rh0,best=lo;for(var it=0;it<9;it++){var m=(lo+hi)/2;if(lay(L,m,f0*m/rh0)<=av+1){best=m;lo=m;}else hi=m;}best=Math.max(1.8*MM,Math.floor(best*2)/2);lay(L,best,f0*best/rh0);return best/rh0;} /* równe wiersze: wysokość zaokrąglona do 0,5 px – linie siatki proste i jednakowe */ /* największe wiersze i czcionka, przy których wszystko mieści się na kartce */
 rows.forEach(function(r){r.style.breakBefore='';r.style.pageBreakBefore='';});SPLIT=0;
 var q=fitL(rows,avail),hz=rows.filter(function(r){return /\\bhz\\b/.test(r.className);});
 /* za ciasno na jednej kartce → I, II i III RZUT – HALA przechodzą na drugą kartkę, pojazdy zostają większe na pierwszej */
 if(SY&&hz.length&&MODE==='split'){var vs=rows.filter(function(r){return !/\\bhz\\b/.test(r.className);});var q2=fitL(vs,avail);if(MODE==='split'||q2>q+0.05){lay(hz,rh0,f0);hz[0].style.breakBefore='page';hz[0].style.pageBreakBefore='always';SPLIT=1;}else fitL(rows,avail);}
 if(SYT&&!SPLIT&&MODE!=='split'&&MODE!=='veh'&&MODE!=='hala'&&q*rh0<14.5){var RR=17.5,fR,h1=pg.querySelector('h1'),P;
  /* najwyżej 2 kartki: najpierw wiersze 17,5 px jak na zwykłym wydruku; dopiero gdy i 2 kartki nie starczą – wiersze mniejsze o tyle, ile trzeba */
  for(var it2=0;it2<40;it2++){fR=Math.min(K*1.5,RR/RH*1.55);var hf=(22*fR).toFixed(2)+'px';[].forEach.call(pg.querySelectorAll('th'),function(th){th.style.fontSize=hf;var z=22*fR;for(var i=0;i<20&&th.scrollWidth>th.clientWidth+0.5;i++){z*=0.94;th.style.fontSize=z.toFixed(2)+'px';}});h1.style.fontSize=hf;[].forEach.call(h1.querySelectorAll('*'),function(e){e.style.fontSize=hf;});
  var av=279*MM-(h1.offsetHeight+pg.querySelector('thead').offsetHeight+pg.querySelector('.foot').offsetHeight+6*MM);lay(rows,RR,fR);
  var hs=rows.map(function(r){return r.getBoundingClientRect().height;});
  /* 10.70 (dyspozytor 23.12): 1. kartka zapełniona DO KOŃCA (wiersz po wierszu), reszta na 2. kartce */
  P=[[]];var h=0;rows.forEach(function(r,i){if(h+hs[i]>av+1&&P[P.length-1].length){P.push([]);h=0;}P[P.length-1].push(i);h+=hs[i];});
  for(var j=0;j<P.length-1;j++){var A=P[j];if(A.length>1&&rows[A[A.length-1]].classList.contains('glbl'))P[j+1].unshift(A.pop());} /* pasek grupy nigdy sam na dole kartki */
  /* prawdziwa wysokość każdej kartki (nie tylko wyliczona): wiersz, który wystaje, przechodzi na następną kartkę */
  var LIM=282*MM,tbm=pg.querySelector('tbody'),pgH=function(L){rows.forEach(function(r){if(r.parentNode)r.parentNode.removeChild(r);});L.forEach(function(i){tbm.appendChild(rows[i]);});return pg.getBoundingClientRect().height;};
  for(var j2=0;j2<P.length;j2++){var g2=0;while(P[j2].length>1&&pgH(P[j2])>LIM&&g2++<400){if(!P[j2+1])P.push([]);P[j2+1].unshift(P[j2].pop());}
   var g3=0;while(P[j2+1]&&P[j2+1].length>1&&g3++<400&&pgH(P[j2].concat([P[j2+1][0]]))<=LIM){P[j2].push(P[j2+1].shift());} /* dociągnij: kartka zapełniona do końca */
   while(P[j2].length>1&&P[j2+1]&&rows[P[j2][P[j2].length-1]].classList.contains('glbl')){P[j2+1].unshift(P[j2].pop());}}
  rows.forEach(function(r){if(r.parentNode)r.parentNode.removeChild(r);});rows.forEach(function(r){tbm.appendChild(r);});
  if(P.length<=2||RR<=2.3*MM)break;RR=Math.max(2.3*MM,RR-0.5);}
  if(P.length>1){ALL=rows.slice();PAGES=P.length;SPLIT=1;var tb=pg.querySelector('tbody'),one1=/^p\\d+$/.test(MODE)?(+MODE.slice(1)-1):-1;
   var tpl=pg.cloneNode(true);tpl.removeAttribute('id');tpl.className='pgx';[].slice.call(tpl.querySelectorAll('tbody tr')).forEach(function(r){r.parentNode.removeChild(r);});
   rows.forEach(function(r){tb.removeChild(r);});
   if(one1>=0){(P[one1]||[]).forEach(function(i){tb.appendChild(rows[i]);});}
   else{P[0].forEach(function(i){tb.appendChild(rows[i]);});var last=pg;for(var k2=1;k2<P.length;k2++){var c=tpl.cloneNode(true),cb=c.querySelector('tbody');P[k2].forEach(function(i){cb.appendChild(rows[i]);});c.style.breakBefore='page';c.style.pageBreakBefore='always';last.parentNode.insertBefore(c,last.nextSibling);last=c;}}
   pg.style.minHeight='282mm';[].forEach.call(document.querySelectorAll('.pgx'),function(x){x.style.minHeight='282mm';});}
  else{lay(rows,rh0,f0);fitL(rows,avail);} }
 document.documentElement.setAttribute('data-pages',String(PAGES));
}
var SPLIT=0;function one(){var p=document.getElementById('pg');p.style.zoom='';p.style.transform='';if(SPLIT)return;var H=283*MM,h=p.scrollHeight;if(h>H){var z=H/h;if(z>=0.55)p.style.zoom=z.toFixed(4);}}
fit();one();window.addEventListener('beforeprint',function(){fit();one();});})();<\/script></body></html>`;
}

/* ====================== ARKUSZE: dodatkowe funkcje jak w Excelu ======================
   Ctrl+H znajdź i zamień · Ctrl+F znajdź · Ctrl+R wypełnij w prawo · F4 powtórz ostatni wpis
   Ctrl+Enter wpis do zaznaczenia · uchwyt wypełniania (kwadracik w rogu) · szerokość kolumn (przeciągnij krawędź nagłówka, dwuklik = domyślna) */
const ssKind = sh => String((sh.cfg && (sh.cfg.fmtName || sh.cfg.name)) || '').replace(/\s+\d{4}-\d\d(-\d\d)?$/, '').trim();
function ssApplyW(sh) {
  const W = (S.ssW || {})[ssKind(sh)] || {}; const cols = sh.cols; if (!cols) return;
  for (const c of cols) { if (c._w0 == null) c._w0 = c.w; c.w = W[c.k] ? W[c.k] : c._w0; }
  let left = 0; for (const c of cols) if (c.fz) { c.left = left; left += c.w; }
  if (sh.cfg && sh.cfg.fitW) try { ssFitPrep(sh); } catch (e) { }
}
async function ssReplace(sh, findOnly) {
  const what = await uiPrompt(findOnly ? 'Znajdź:' : 'Znajdź (w zaznaczeniu, a gdy zaznaczona jest jedna komórka – w całym arkuszu):', SimpleSheet._find || ''); if (!what) return;
  SimpleSheet._find = what; const re = new RegExp(what.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'gi');
  if (findOnly) {
    const R0 = sh.rows, C0 = sh.cols, N = R0.length * C0.length; let i0 = sh.sel.r * C0.length + sh.sel.c;
    for (let s = 1; s <= N; s++) { const i = (i0 + s) % N, r = Math.floor(i / C0.length), c = i % C0.length; const x = sh.cfg.cell(R0[r], C0[c], r) || {}; const t = x.text != null ? String(x.text) : String(x.html || '').replace(/<[^>]+>/g, ''); if (x.html && /syhint/.test(x.html)) continue; re.lastIndex = 0; if (re.test(t)) { sh.setSel(r, c); if (sh.vis) sh.vis(); toast(`Znaleziono „${what}” (Ctrl+F – dalej)`); return; } }
    toast(`Nie znaleziono „${what}”`, 'warn'); return;
  }
  const to = await uiPrompt(`Zamień „${what}” na:`, ''); if (to == null) return;
  let cs = sh.cells(); if (cs.length <= 1) { cs = []; sh.rows.forEach((row, r) => sh.cols.forEach((col, c) => cs.push({ row, col, r, c }))); }
  const ch = []; for (const x of cs) { if (!sh.canEdit(x.row, x.col)) continue; const cur = String(sh.val(x.row, x.col) ?? ''); re.lastIndex = 0; if (!cur || !re.test(cur)) continue; re.lastIndex = 0; ch.push({ row: x.row, col: x.col, v: cur.replace(re, () => to) }); }
  const n = ch.length ? sh.set(ch, `${sh.cfg.name}: zamień „${what}” → „${to}”`) : 0; toast(ch.length ? `Zamieniono w ${n || ch.length} kom. (Ctrl+Z cofa)` : `Nie znaleziono „${what}”`, ch.length ? 'ok' : 'warn');
}
function ssFillHandle(sh) {
  if (!sh.wrap || !sh.wrap.isConnected) return; let el = sh._fh;
  if (!el) { el = sh._fh = h('div', { class: 'ssfh', title: 'Przeciągnij, aby wypełnić (jak w Excelu)' }); el.addEventListener('mousedown', e => ssFillStart(sh, e)); }
  const tbl = sh.wrap.querySelector('table.grid'); if (!tbl) { el.remove(); return; }
  if (el.parentNode !== sh.wrap) sh.wrap.append(el);
  const { r1, c1 } = sh.rect(); const td = sh.tds && sh.tds[r1] && sh.tds[r1][c1]; if (!td || sh.ed) { el.style.display = 'none'; return; }
  const wr = sh.wrap.getBoundingClientRect(), tr = td.getBoundingClientRect();
  el.style.display = 'block'; el.style.left = (tr.right - wr.left - sh.wrap.clientLeft + sh.wrap.scrollLeft - 6) + 'px'; el.style.top = (tr.bottom - wr.top - sh.wrap.clientTop + sh.wrap.scrollTop - 6) + 'px';
}
function ssFillStart(sh, ev) {
  if (typeof LIVE !== 'undefined' && LIVE.mode === 'view') return;
  ev.preventDefault(); ev.stopPropagation(); const src = sh.rect(); let tgt = { ...src };
  const mark = () => { $$('.ssfp', sh.wrap).forEach(x => x.classList.remove('ssfp')); for (let r = tgt.r0; r <= tgt.r1; r++) for (let c = tgt.c0; c <= tgt.c1; c++) sh.tds[r]?.[c]?.classList.add('ssfp'); };
  const mv = e => { const td = document.elementFromPoint(e.clientX, e.clientY); const t = td && td.closest && td.closest('td[data-r]'); if (!t || !sh.wrap.contains(t)) return; const r = +t.dataset.r, c = +t.dataset.c;
    const dr = r > src.r1 ? r - src.r1 : r < src.r0 ? r - src.r0 : 0, dc = c > src.c1 ? c - src.c1 : c < src.c0 ? c - src.c0 : 0;
    tgt = { ...src }; if (Math.abs(dr) >= Math.abs(dc)) { if (dr > 0) tgt.r1 = r; else if (dr < 0) tgt.r0 = r; } else { if (dc > 0) tgt.c1 = c; else if (dc < 0) tgt.c0 = c; } mark(); };
  const up = () => { document.removeEventListener('mousemove', mv, true); document.removeEventListener('mouseup', up, true); $$('.ssfp', sh.wrap).forEach(x => x.classList.remove('ssfp'));
    if (tgt.r0 === src.r0 && tgt.r1 === src.r1 && tgt.c0 === src.c0 && tgt.c1 === src.c1) return;
    const H = src.r1 - src.r0 + 1, Wd = src.c1 - src.c0 + 1, ch = [];
    for (let r = tgt.r0; r <= tgt.r1; r++) for (let c = tgt.c0; c <= tgt.c1; c++) { if (r >= src.r0 && r <= src.r1 && c >= src.c0 && c <= src.c1) continue;
      const sr = src.r0 + (((r - src.r0) % H) + H) % H, sc = src.c0 + (((c - src.c0) % Wd) + Wd) % Wd; const row = sh.rows[r], col = sh.cols[c]; if (!row || !col || !sh.canEdit(row, col)) continue; ch.push({ row, col, v: sh.val(sh.rows[sr], sh.cols[sc]) }); }
    Object.assign(sh.sel, { ar: tgt.r0, ac: tgt.c0, r: tgt.r1, c: tgt.c1 });
    if (ch.length) { const n = sh.set(ch, sh.cfg.name + ': wypełnienie'); toast(`Wypełniono ${n || ch.length} kom. (Ctrl+Z cofa)`, 'ok'); } else sh.paint(); };
  document.addEventListener('mousemove', mv, true); document.addEventListener('mouseup', up, true);
}
(function () {
  const P = SimpleSheet.prototype; const _key = P.key, _render = P.render, _paint = P.paint, _build = P.build;
  P.render = function () { ssApplyW(this); _render.apply(this, arguments); ssFillHandle(this); };
  P.paint = function () { _paint.apply(this, arguments); ssFillHandle(this); };
  P.key = function (e) {
    if (!this.ed && !uiModalOpen()) {
      const ctrl = e.ctrlKey || e.metaKey, k = (e.key || '').toLowerCase();
      if (ctrl && !e.altKey && !e.shiftKey && k === 'h') { e.preventDefault(); e.stopPropagation(); ssReplace(this); return; }
      if (ctrl && !e.altKey && !e.shiftKey && k === 'f') { e.preventDefault(); e.stopPropagation(); ssReplace(this, true); return; }
      if (ctrl && !e.altKey && !e.shiftKey && k === 'r') { e.preventDefault(); e.stopPropagation(); const { r0, r1, c0, c1 } = this.rect(); const ch = []; for (let r = r0; r <= r1; r++) { const src = this.val(this.rows[r], this.cols[c0]); for (let c = c0 + 1; c <= c1; c++) if (this.canEdit(this.rows[r], this.cols[c])) ch.push({ row: this.rows[r], col: this.cols[c], v: src }); } if (ch.length) this.set(ch, this.cfg.name + ': wypełnij w prawo'); return; }
      if (e.key === 'F4' && this._last != null) { e.preventDefault(); e.stopPropagation(); const cs = this.cells().filter(x => this.canEdit(x.row, x.col)); if (cs.length) { const n = this.set(cs.map(x => ({ row: x.row, col: x.col, v: this._last })), this.cfg.name + ': powtórz wpis'); toast(`Powtórzono „${this._last}” w ${n || cs.length} kom.`, 'ok'); } return; }
    }
    return _key.apply(this, arguments);
  };
  P.build = function () {
    _build.apply(this, arguments); const sh = this;
    // szerokość kolumn: przeciągnij prawą krawędź nagłówka; dwuklik = szerokość domyślna
    const edge = e => { const th = e.target.closest && e.target.closest('th[data-hc]'); if (!th) return null; const b = th.getBoundingClientRect(); return e.clientX > b.right - 12 ? th : (e.clientX < b.left + 8 && /* 10.54: szerszy uchwyt do rozciągania kolumny myszką (było 7/5 px) */ th.previousElementSibling && th.previousElementSibling.dataset.hc != null ? th.previousElementSibling : null); };
    this.wrap.addEventListener('mousemove', e => { if (sh._rs) return; sh.wrap.classList.toggle('ssrs', !!edge(e)); });
    this.wrap.addEventListener('mousedown', e => { const th = e.button === 0 && edge(e); if (!th) return; e.preventDefault(); e.stopPropagation(); const ci = +th.dataset.hc, col = sh.cols[ci]; if (!col) return; const x0 = e.clientX, w0 = col.w; const tbl = sh.wrap.querySelector('table.grid'); const cg = tbl && tbl.querySelectorAll('colgroup col')[ci]; const tw0 = tbl ? parseFloat(tbl.style.width) || 0 : 0; sh._rs = 1;
      const mv = ev => { const w = Math.max(30, Math.round(w0 + (ev.clientX - x0))); col.w = w; if (cg) cg.style.width = w + 'px'; if (tbl && tw0) tbl.style.width = (tw0 + w - w0) + 'px'; try { if (typeof ssPlaceTopBar === 'function' && SimpleSheet.active) ssPlaceTopBar(SimpleSheet.active); } catch (e) { } };
      const up = () => { document.removeEventListener('mousemove', mv, true); document.removeEventListener('mouseup', up, true); sh._rs = 0; S.ssW = S.ssW || {}; const K = ssKind(sh); S.ssW[K] = S.ssW[K] || {}; S.ssW[K][col.k] = col.w; save(); sh.render(); toast(`Szerokość kolumny: ${col.w} px (dwuklik na krawędzi – domyślna)`); };
      document.addEventListener('mousemove', mv, true); document.addEventListener('mouseup', up, true); }, true);
    this.wrap.addEventListener('dblclick', e => { const th = edge(e); if (!th) return; e.preventDefault(); e.stopPropagation(); const col = sh.cols[+th.dataset.hc]; const K = ssKind(sh); if (S.ssW && S.ssW[K] && col) { delete S.ssW[K][col.k]; save(); sh.render(); toast('Szerokość domyślna'); } }, true);
  };
})();

/* ====================== POBIERANIE: PDF / Excel (ta zakładka albo cały miesiąc) ====================== */
function sytuDlDialog(key) {
  const kind = key[0], d = key.slice(2), m = d.slice(0, 7);
  const sd = sytuDays().filter(x => syMon(x) === m), ld = lkDays().filter(x => x.startsWith(m));
  const lbl = kind === 'l' ? 'LICZNIKI ' + lkLabel(d) : 'SYTUACJA ' + sytuLabel(d);
  const prevFocus = document.activeElement; let ov;
  const close = () => { ov.remove(); try { prevFocus && prevFocus.focus({ preventScroll: true }); } catch (e) { } };
  const fnm = (base, ext) => dlName(base, ext);
  const B = (t, sub, f, file) => h('button', { class: 'btn sydlb', onclick: async () => { close(); if (file) { const tg = await pickSaveTarget(file); if (tg === 'cancel') return; if (tg) tg.__for = file; SAVE_TARGET = tg; } try { await f(); } finally { const left = SAVE_TARGET; SAVE_TARGET = null; if (left && left.__for) await saveTargetLeft(left, left.__for); } } }, h('b', {}, t), h('small', {}, sub));
  const tabBase = syDocBase(kind, d), monBase = `Sytuacja taborowa ${monTxt(m)}`;
  const box = h('div', { class: 'uidlg sydlg', tabindex: '-1' },
    h('div', { class: 'uimsg' }, h('b', {}, 'Pobierz sytuację taborową'), h('div', { class: 'sub' }, typeof window.showSaveFilePicker === 'function' && !hasPlatform() ? 'Po kliknięciu otworzy się okno „Zapisz jako” – wybierz miejsce: pulpit albo dowolny folder na komputerze.' : 'Plik zapisze się w folderze Pobrane (w ustawieniach przeglądarki włącz „Pytaj, gdzie zapisać plik”, aby wybierać miejsce).')),
    h('div', { class: 'sydlgrid' },
      B('📄 PDF – ta zakładka', lbl + ' · 1 strona A4 pionowo', () => sytuPdf([key], tabBase), fnm(tabBase, 'pdf')),
      B('📄 PDF – cały miesiąc', `${monName(m)} ${m.slice(0, 4)}: ${sd.length} sytuacji + ${ld.length} liczniki · każda zakładka na osobnej stronie A4`, () => sytuPdf(sytuMonthKeys(m), monBase), fnm(monBase, 'pdf')),
      B('📊 Excel – ta zakładka', lbl + ' · ustawiony do druku A4 pionowo', () => sytuExport(m, [kind, d]), fnm(tabBase, 'xlsx')),
      B('📊 Excel – cały miesiąc', `${monName(m)} ${m.slice(0, 4)}: wszystkie zakładki (każdy dzień + liczniki) w jednym pliku`, () => sytuExport(m), fnm(monBase, 'xlsx'))),
    h('div', { class: 'uibtn' }, h('button', { class: 'btn', onclick: close }, 'Anuluj')));
  ov = h('div', { class: 'uiov' }, box);
  ov.addEventListener('keydown', e => { e.stopPropagation(); if (e.key === 'Escape') { e.preventDefault(); close(); } });
  ov.addEventListener('mousedown', e => { if (e.target === ov) close(); });
  document.body.append(ov); setTimeout(() => { const f = box.querySelector('.sydlb'); f && f.focus(); }, 0);
}
/* zakładka do pobrania musi być naprawdę otwarta – czekamy na nią (bez cichego pomijania dni) */
async function syTabReady(key) { for (let i = 0; i < 40; i++) { if (curTabKey() !== key) openTab(key); const sh = key[0] === 'l' ? VR._lkSheet : VR._sytuSheet; if (sh && sh.wrap && sh.wrap.isConnected && curTabKey() === key) return true; await new Promise(r => setTimeout(r, 50)); } return false; }
function syDlSummary(kindTxt, doneK, missK) { const lab = k => (k[0] === 'l' ? 'Liczniki ' + lkLabel(k.slice(2)) : sytuLabel(k.slice(2))); toast(`${kindTxt}: ${doneK.length} ${doneK.length === 1 ? 'zakładka' : 'zakładek'} – ${doneK.map(lab).join(', ')}${missK.length ? ' · POMINIĘTO: ' + missK.map(lab).join(', ') : ''}`, missK.length ? 'warn' : 'ok'); }
function sytuMonthKeys(m) { // przykładowe (zmyślone) sytuacje nie trafiają do pliku / PDF całego miesiąca
  return [...lkDays().filter(d => d.startsWith(m)).map(d => 'l:' + d), ...sytuDays().filter(d => syMon(d) === m && !syIsSample(d)).map(d => 'y:' + d)]
    .sort((a, b) => a.slice(2).localeCompare(b.slice(2)) || (a[0] === 'l' ? -1 : 1));
}
function sytuSnapHtml(key, part) {
  const kind = key[0], d = key.slice(2);
  if (curTabKey() !== key) openTab(key);
  const sh = kind === 'l' ? VR._lkSheet : VR._sytuSheet; if (!sh || !sh.wrap || !sh.wrap.isConnected) return null;
  const nd = addDays(d, 1), od = (S.lk[d] || {}).od || addDays(d, -1);
  const t = kind === 'l' ? `SYTUACJA TABORU PRZYPISANEGO NA STAN PRS GDYNIA – na godz. 6:00 dnia <span class="dt">${plDate(od).slice(0, 5)}-${plDate(d)}r.</span>` : `${esc((S.settings || {}).syTitle || 'SYTUACJA TABOROWA PRS GDYNIA')} ${esc(String(monName(syMon(d)) || '').toUpperCase())} <span class="dt ${SY_PILLCLS(d)}">${d.slice(8)}/${nd.slice(8)}.${nd.slice(5, 7)}.${nd.slice(0, 4)}r.</span>`;
  return ssPrintSnapshot(sh, t, syPrnTitle(kind, d), part || 'one');
}
// strona A4 (794×1123 px) → obraz JPEG przez SVG foreignObject (bez internetu, bez bibliotek)
async function a4PageJpeg(html, scale, png) {
  const fr = document.createElement('iframe'); fr.setAttribute('aria-hidden', 'true');
  fr.style.cssText = 'position:fixed;left:-3000px;top:0;width:794px;height:1123px;border:0;opacity:0;pointer-events:none';
  document.body.append(fr);
  try {
    const doc = fr.contentDocument; doc.open(); doc.write(html.replace('<body>', '<body style="padding:7mm;width:210mm;height:297mm;overflow:hidden">')); doc.close();
    await new Promise(r => setTimeout(r, 60)); try { await doc.fonts.ready; } catch (e) { }
    try { fr.contentWindow.dispatchEvent(new Event('beforeprint')); } catch (e) { }
    for (const sc of doc.querySelectorAll('script')) sc.remove();
    const xml = new XMLSerializer().serializeToString(doc.documentElement);
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="794" height="1123"><foreignObject x="0" y="0" width="794" height="1123">${xml}</foreignObject></svg>`;
    const img = new Image(); img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg); await img.decode();
    const c = document.createElement('canvas'); c.width = Math.round(794 * scale); c.height = Math.round(1123 * scale);
    const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(img, 0, 0, c.width, c.height);
    if (png) return { png: c.toDataURL('image/png'), w: c.width, h: c.height }; /* Excel: ten sam obraz strony co PDF i wydruk */
    // bezstratnie: paleta do 256 kolorów + kompresja deflate (jak PNG) – ostry tekst, mały plik; bez wsparcia → JPEG
    try { const ix = await pdfIndexed(x.getImageData(0, 0, c.width, c.height)); if (ix) return ix; } catch (e) { }
    const blob = await new Promise(r => c.toBlob(r, 'image/jpeg', 0.85));
    return { bytes: new Uint8Array(await blob.arrayBuffer()), w: c.width, h: c.height };
  } finally { fr.remove(); }
}
// obraz strony → kolory indeksowane (paleta ≤256) + FlateDecode; null gdy przeglądarka nie ma CompressionStream
async function pdfIndexed(img) {
  if (typeof CompressionStream === 'undefined') return null;
  const { data: d, width: w, height: hh } = img; const n = w * hh;
  const cnt = new Uint32Array(32768), sr = new Float64Array(32768), sg = new Float64Array(32768), sb = new Float64Array(32768);
  for (let i = 0, p = 0; i < n; i++, p += 4) { const k = ((d[p] >> 3) << 10) | ((d[p + 1] >> 3) << 5) | (d[p + 2] >> 3); cnt[k]++; sr[k] += d[p]; sg[k] += d[p + 1]; sb[k] += d[p + 2]; }
  const keys = []; for (let k = 0; k < 32768; k++) if (cnt[k]) keys.push(k);
  keys.sort((a, b) => cnt[b] - cnt[a]); const top = keys.slice(0, 256);
  const pal = new Uint8Array(top.length * 3), map = new Int16Array(32768).fill(-1);
  top.forEach((k, i) => { pal[i * 3] = Math.round(sr[k] / cnt[k]); pal[i * 3 + 1] = Math.round(sg[k] / cnt[k]); pal[i * 3 + 2] = Math.round(sb[k] / cnt[k]); map[k] = i; });
  for (const k of keys) { if (map[k] >= 0) continue; const r = sr[k] / cnt[k], g = sg[k] / cnt[k], b = sb[k] / cnt[k]; let bi = 0, bd = Infinity;
    for (let i = 0; i < top.length; i++) { const dr = pal[i * 3] - r, dg = pal[i * 3 + 1] - g, db = pal[i * 3 + 2] - b; const dd = 0.3 * dr * dr + 0.59 * dg * dg + 0.11 * db * db; if (dd < bd) { bd = dd; bi = i; } } map[k] = bi; }
  // wiersze z predyktorem PNG „Up” (bajt filtra 2) – lepsza kompresja
  const raw = new Uint8Array(n + hh); let prev = null;
  for (let y = 0, o = 0; y < hh; y++) { raw[o++] = 2; const row = new Uint8Array(w);
    for (let x = 0, p = y * w * 4; x < w; x++, p += 4) row[x] = map[((d[p] >> 3) << 10) | ((d[p + 1] >> 3) << 5) | (d[p + 2] >> 3)];
    for (let x = 0; x < w; x++) raw[o++] = (row[x] - (prev ? prev[x] : 0)) & 255; prev = row; }
  const cs = new Blob([raw]).stream().pipeThrough(new CompressionStream('deflate'));
  const bytes = new Uint8Array(await new Response(cs).arrayBuffer());
  return { bytes, w, h: hh, pal, idx: true };
}
// minimalny PDF: każda strona = obraz na całym A4 (595×842 pt) – indeksowany (Flate) albo JPEG
function pdfFromJpegs(pages, title) { /* 10.58 MECHANIZM (21.12.2026): strona PDF przycięta o pusty brzeg (4,7 mm z boków, 6 mm góra/dół) – Acrobat nie pomniejsza jej do 96%, kartka drukuje się w tym samym rozmiarze co z programu (ramka 7 mm od brzegu papieru). Treść kartki bez zmian. */
  const enc = new TextEncoder(); const parts = []; let len = 0; const off = [];
  const put = x => { const b = typeof x === 'string' ? enc.encode(x) : x; parts.push(b); len += b.length; };
  const obj = (n, body) => { off[n] = len; put(`${n} 0 obj\n`); for (const b of [].concat(body)) put(b); put('\nendobj\n'); };
  put('%PDF-1.4\n'); put(new Uint8Array([37, 226, 227, 207, 211, 10]));
  const N = pages.length, kids = pages.map((_, i) => `${3 + i * 3} 0 R`).join(' ');
  /* 10.17: zakładki PDF (jak arkusze w Excelu) – jedna na każdy dzień / liczniki */
  const bms = pages.map((p, i) => [p.bm, i]).filter(x => x[0]); const info0 = 3 + N * 3, olR = info0 + 1;
  const u16 = t => '<FEFF' + Array.from(String(t), c => c.charCodeAt(0).toString(16).padStart(4, '0')).join('').toUpperCase() + '>';
  obj(1, bms.length ? `<< /Type /Catalog /Pages 2 0 R /Outlines ${olR} 0 R /PageMode /UseOutlines >>` : `<< /Type /Catalog /Pages 2 0 R >>`);
  obj(2, `<< /Type /Pages /Kids [${kids}] /Count ${N} >>`);
  pages.forEach((p, i) => { const pn = 3 + i * 3, cn = pn + 1, im = pn + 2; const cs = `q 595.28 0 0 841.89 0 0 cm /Im0 Do Q`;
    obj(pn, `<< /Type /Page /Parent 2 0 R /MediaBox [13.4 17 581.88 824.89] /Resources << /XObject << /Im0 ${im} 0 R >> >> /Contents ${cn} 0 R >>`);
    obj(cn, [`<< /Length ${cs.length} >>\nstream\n`, cs, '\nendstream']);
    const hex = p.idx ? Array.from(p.pal, v => v.toString(16).padStart(2, '0')).join('') : '';
    obj(im, [p.idx ? `<< /Type /XObject /Subtype /Image /Width ${p.w} /Height ${p.h} /ColorSpace [/Indexed /DeviceRGB ${p.pal.length / 3 - 1} <${hex}>] /BitsPerComponent 8 /Filter /FlateDecode /DecodeParms << /Predictor 15 /Colors 1 /BitsPerComponent 8 /Columns ${p.w} >> /Length ${p.bytes.length} >>\nstream\n`
      : `<< /Type /XObject /Subtype /Image /Width ${p.w} /Height ${p.h} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${p.bytes.length} >>\nstream\n`, p.bytes, '\nendstream']); });
  const info = 3 + N * 3; const tt = String(title || '').replace(/[()\\]/g, '').replace(/[^\x20-\x7e]/g, c => ({ 'ą': 'a', 'ć': 'c', 'ę': 'e', 'ł': 'l', 'ń': 'n', 'ó': 'o', 'ś': 's', 'ź': 'z', 'ż': 'z', 'Ą': 'A', 'Ć': 'C', 'Ę': 'E', 'Ł': 'L', 'Ń': 'N', 'Ó': 'O', 'Ś': 'S', 'Ź': 'Z', 'Ż': 'Z' }[c] || ''));
  obj(info, `<< /Title (${tt}) /Producer (Dyspozytor Trakcji PRS Gdynia) >>`);
  let last = info;
  if (bms.length) { const K = bms.length; obj(olR, `<< /Type /Outlines /First ${olR + 1} 0 R /Last ${olR + K} 0 R /Count ${K} >>`);
    bms.forEach(([t, pi], j) => { const n = olR + 1 + j; obj(n, `<< /Title ${u16(t)} /Parent ${olR} 0 R${j ? ` /Prev ${n - 1} 0 R` : ''}${j < K - 1 ? ` /Next ${n + 1} 0 R` : ''} /Dest [${3 + pi * 3} 0 R /Fit] >>`); });
    last = olR + K; }
  const xref = len; let x = `xref\n0 ${last + 1}\n0000000000 65535 f \n`; for (let n = 1; n <= last; n++) x += String(off[n]).padStart(10, '0') + ' 00000 n \n';
  put(x + `trailer\n<< /Size ${last + 1} /Root 1 0 R /Info ${info} 0 R >>\nstartxref\n${xref}\n%%EOF\n`);
  return new Blob(parts, { type: 'application/pdf' });
}
/* nazwa dokumentu (plik PDF/Excel, tytuł wydruku): „Sytuacja taborowa grudzień 2026 – 09-10” / „Liczniki grudzień 2026 – 01.12” */
/* 10.62 MECHANIZM (22.12.2026, dyspozytor): domyślna nazwa pliku PDF/Excel jednego dnia Sytuacji = nazwa zakładki z programu („22/23” → plik „22-23”,
   bo „/” nie może być w nazwie pliku). Cały miesiąc – jak dotąd „Sytuacja taborowa <miesiąc>”. Liczniki bez zmian. Nie usuwać. */
/* 10.70 MECHANIZM (dyspozytor 23.12.2026): nazwa pliku i karty Excela = „22/23” (łamane kreską, jak zakładka w programie). Prawdziwego „/” nie wolno w nazwie pliku ani karty Excela, dlatego kreska ułamkowa U+2215 „∕” – wygląda tak samo, działa na PC, Androidzie i iOS. Nie zmieniać. */
const SY_SL = '\u2215';
function syDocBase(kind, d) { return kind === 'l' ? `Liczniki ${monTxt(d)} dzień ${d.slice(8)}` : `${d.slice(8)}${SY_SL}${addDays(d, 1).slice(8)}`; } /* nazwa POBIERANEGO pliku = nazwa zakładki („22/23”, 10.70) */
/* 10.69 MECHANIZM: nazwa KARTKI do druku – jak w 10.61 („Sytuacja taborowa … dzień 22-23”); od niej zależy zielona ramka tytułu i układ kartki Sytuacji. Nazwa pliku zostaje „22-23”. Nie zmieniać. */
function syPrnTitle(kind, d) { return kind === 'l' ? syDocBase(kind, d) : `Sytuacja taborowa ${monTxt(d)} dzień ${d.slice(8)}-${addDays(d, 1).slice(8)}`; }
/* 10.62 MECHANIZM: kolor dnia Sytuacji – TEN SAM w programie (zakładki dni), w Excelu (kolor karty arkusza) i w PDF:
   sobota = zielony, niedziela i święto = niebieski, dzień roboczy = biały. Nie usuwać. */
/* MECHANIZM KOLORÓW DNI – NA ZAWSZE (dyspozytor 23.12.2026: „tak zawsze będzie”): dzień ROBOCZY = BIAŁY, SOBOTA = ZIELONY, NIEDZIELA i KAŻDE ŚWIĘTO = CZERWONY.
   GDZIE: zakładki dni w programie + karty arkuszy w Excelu. Data w tytule (program/wydruk/PDF/Excel) ZOSTAJE ZAWSZE CZERWONA (potwierdzone 23.12.2026). Nigdy nie zmieniać. */
const SY_DAYCOL = d => isHol(d) || dow(d) === 0 ? 'FFFF0000' : dow(d) === 6 ? 'FFC6E0B4' : 'FFFFFFFF'; /* 10.62 (dyspozytor 23.12): sobota zielona, niedziela i każde święto CZERWONE, robocze białe – kolor karty arkusza w Excelu */
/* 10.70 MECHANIZM (dyspozytor 23.12.2026): lista kartek Sytuacji – ['one'] (1 kartka), ['veh','hala'] (wybrana „hala na 2. kartce”) albo ['p1','p2',…] gdy pojazdów jest za dużo na 1 kartkę.
   Liczbę kartek liczy ta sama kartka co druk z programu (data-pages) → druk, PDF i Excel mają zawsze te same kartki. Nie usuwać. */
async function syParts(key) {
  const kind = key[0], d = key.slice(2); if (kind !== 'y') return ['one']; if ((S.sytu[d] || {})._prn === 'split') return ['veh', 'hala'];
  const html = sytuSnapHtml(key, 'one'); if (!html) return ['one'];
  const fr = document.createElement('iframe'); fr.setAttribute('aria-hidden', 'true'); fr.style.cssText = 'position:fixed;left:-3000px;top:0;width:794px;height:1123px;border:0;opacity:0;pointer-events:none'; document.body.append(fr);
  try { const doc = fr.contentDocument; doc.open(); doc.write(html.replace('<body>', '<body style="padding:7mm;width:210mm;height:297mm;overflow:hidden">')); doc.close();
    await new Promise(r => setTimeout(r, 60)); try { await doc.fonts.ready; } catch (e) { } try { fr.contentWindow.dispatchEvent(new Event('beforeprint')); } catch (e) { }
    const n = +doc.documentElement.getAttribute('data-pages') || 1; return n > 1 ? Array.from({ length: n }, (_, i) => 'p' + (i + 1)) : ['one'];
  } catch (e) { return ['one']; } finally { fr.remove(); }
}
async function sytuPdf(keys, name) {
  if (!keys || !keys.length) { toast('Brak zakładek sytuacji / liczników do zapisania', 'warn'); return; }
  const back = curTabKey(), cur0 = S.cur; const pages = []; const slow = keys.length > 3; const doneK = [], missK = [];
  try {
    for (let i = 0; i < keys.length; i++) {
      if (slow) toast(`PDF: strona ${i + 1} z ${keys.length}…`);
      await syTabReady(keys[i]); const parts = await syParts(keys[i]); /* 10.70 */ let okK = false;
      for (const part of parts) { const html = sytuSnapHtml(keys[i], part); if (!html) continue; const pj = await a4PageJpeg(html, 2.2); if (!pj || !pj.bytes) throw new Error('nie udało się przygotować strony ' + (i + 1)); { const k0 = keys[i], d0 = k0.slice(2); pj.bm = part === 'hala' || /^p([2-9]|\d\d)$/.test(part) ? '' : (k0[0] === 'l' ? 'LICZNIKI ' + lkLabel(d0) : 'SYTUACJA ' + sytuLabel(d0)); } pages.push(pj); okK = true; }
      if (okK) doneK.push(keys[i]); else missK.push(keys[i]); await new Promise(r => setTimeout(r, 0));
    }
  } catch (e) { toast('Nie udało się utworzyć PDF: ' + (e && e.message || e) + ' – użyj „🖨 Drukuj A4” → Zapisz jako PDF', 'err'); return; }
  finally { if (S.prace.some(p => p.id === cur0)) S.cur = cur0; if (curTabKey() !== back) openTab(back); }
  if (!pages.length) { toast('Brak stron do zapisania', 'warn'); return; }
  const ok = await saveBlob(dlName(name, 'pdf'), pdfFromJpegs(pages, name));
  if (ok) { syDlSummary(`Zapisano PDF (${pages.length} str. A4)`, doneK, missK); logChange('PDF sytuacji taborowej: ' + name); }
}

const plAscii = t => String(t).replace(/[ąćęłńóśźżĄĆĘŁŃÓŚŹŻ]/g, c => 'acelnoszzACELNOSZZ'['ąćęłńóśźżĄĆĘŁŃÓŚŹŻ'.indexOf(c)]);

/* ====================== EKSPORT DO EXCELA = wierne odwzorowanie arkusza z programu ======================
   te same kolumny, kolory, pogrubienia, czcionki, wyśrodkowanie, paski grup, ramka, równe wiersze; 1 strona A4 pionowo.
   Ukryty arkusz „_dyspozytor” przechowuje formatowanie programu – ponowny import odtwarza je 1:1. */
const cssArgb = c => { const m = String(c || '').match(/rgba?\(\s*(\d+)[,\s]+(\d+)[,\s]+(\d+)(?:[,\s/]+([\d.]+))?/); if (!m) return null; if (m[4] != null && +m[4] < 0.05) return null; return 'FF' + [m[1], m[2], m[3]].map(x => (+x).toString(16).padStart(2, '0')).join('').toUpperCase(); };
let XL_HINTS = null;
/* dopasowanie szerokości kolumn i wysokości wierszy do tekstu (jak Autodopasowanie w Excelu) */
function xlTight(ws) {
  const cv = xlTight.cv || (xlTight.cv = document.createElement('canvas')); const cx = cv.getContext('2d');
  const tw = (t, f) => { cx.font = `${f && f.italic ? 'italic ' : ''}${f && f.bold ? '700 ' : ''}${(f && f.size) || 11}pt "${(f && f.name) || 'Calibri'}", Calibri, Carlito, Arial`; return cx.measureText(t).width; };
  const txt = c => { const v = c.value; if (v == null) return ''; if (typeof v === 'object' && v.richText) return v.richText.map(x => x.text).join(''); if (v instanceof Date) return '00.00.0000'; return String(v); };
  const N = ws.columnCount, R = ws.rowCount; const merged = new Set(); const mr = (ws.model && ws.model.merges) || [];
  for (const m of mr) { const [a, b] = m.split(':'); const ca = ws.getCell(a), cb = ws.getCell(b); if (ca.col !== cb.col) for (let r = ca.row; r <= cb.row; r++) merged.add(r + ':' + ca.col); }
  const W = Array(N + 1).fill(0); const WR = [];
  for (let r = 1; r <= R; r++) for (let c = 1; c <= N; c++) { if (merged.has(r + ':' + c)) continue; const cell = ws.getCell(r, c); if (cell.isMerged && cell.master !== cell) continue; const t = txt(cell); if (!t) continue; const lines = t.split('\n'); const w = Math.max(...lines.map(l => tw(l, cell.font))); W[c] = Math.max(W[c], w); }
  const CAP = 420; /* px – dłuższe teksty (Uwagi, Praca) zawijają się */
  for (let c = 1; c <= N; c++) { const px = Math.min(CAP, Math.max(W[c], 18)) + 14; ws.getColumn(c).width = Math.round(px / 7 * 10) / 10; WR[c] = px; }
  for (let r = 1; r <= R; r++) { let h = 0; const row = ws.getRow(r);
    for (let c = 1; c <= N; c++) { const cell = ws.getCell(r, c); if (cell.isMerged && cell.master !== cell) continue; const t = txt(cell); const rt = cell.value && cell.value.richText; const f = rt ? (rt.map(x => x.font || {}).sort((a, b) => (b.size || 0) - (a.size || 0))[0] || {}) : (cell.font || {}); const sz = f.size || 11; let colPx = WR[c]; if (merged.has(r + ':' + c)) { colPx = 0; for (let k = c; k <= N; k++) colPx += WR[k]; }
      let lines = 1; if (t) lines = t.split('\n').reduce((a, l) => a + Math.max(1, Math.ceil(tw(l, f) / Math.max(20, colPx - 10))), 0); h = Math.max(h, lines * sz * 1.28 + 6); }
    if (h) row.height = Math.round(Math.max(h, 15)); }
}
/* Łatka 10.36 – pasek tytułu w Excelu jak w programie i PDF: zielony napis na jasnozielonym tle + data w czerwonej „plakietce” (białe litery), granatowa ramka kartki */
/* 10.64 MECHANIZM (23.12.2026, dyspozytor): data w tytule Sytuacji ma KOLOR DNIA – sobota zielona, niedziela i każde święto czerwone, dzień roboczy biały.
   Ten sam kolor: w programie (tytuł), w PDF (zdjęcie programu 1:1) i w Excelu (komórka daty w tytule). Dzień = dzień zakładki (np. 22 z „22/23”), tak jak kolor zakładki dnia. Liczniki bez zmian (czerwone). Nie usuwać. */
/* 10.68 MECHANIZM (dyspozytor 23.12): data w tytule Sytuacji ZAWSZE czerwona z białym napisem (program, PDF, wydruk, Excel). Kolory dni (sobota zielona, niedziela/święto czerwone, robocze białe) są tylko na ZAKŁADKACH/kartach arkuszy. Nie zmieniać. */
const SY_PILLCLS = d => '';
const SY_PILLXL = d => null; /* 10.68: zawsze czerwona (domyślna w xlTitlePill) */
function xlTitlePill(ws, pill) { pill = pill || { bg: 'FFD4001A', fg: 'FFFFFFFF' };
  const t = ws.getCell(1, 1); const rt = t.value && t.value.richText; if (!rt) return false; const iR = rt.findIndex(x => x.font && /D4001A/i.test((x.font.color || {}).argb || '')); if (iR < 0) return false;
  const N = ws.columnCount; if (N < 3) return false; const ttl = rt.slice(0, iR).map(x => x.text).join('').trimEnd(), dat = rt.slice(iR).map(x => x.text).join('').trim(); const f0 = rt[0].font || t.font || { size: 14 };
  const cv = xlTight.cv || (xlTight.cv = document.createElement('canvas')); const cx = cv.getContext('2d'); cx.font = `700 ${f0.size || 14}pt "${f0.name || 'Calibri'}", Calibri, Carlito, Arial`;
  const px = s => cx.measureText(s).width; /* px */
  const CW = []; let W = 0; for (let c = 1; c <= N; c++) { CW[c] = (ws.getColumn(c).width || 9) * 7 + 5; W += CW[c]; }
  const tw = px(ttl), dw = px(dat) + 30, gap = 16; const x0 = Math.max(0, (W - tw - gap - dw) / 2); const want = x0 + tw + gap;
  let acc = 0, c1 = 2; for (let c = 1; c <= N; c++) { if (acc + CW[c] / 2 >= want) { c1 = c; break; } acc += CW[c]; c1 = c + 1; } c1 = Math.max(2, Math.min(N - 1, c1));
  let c2 = c1, dwid = CW[c1]; while (dwid < dw && c2 < N - 1) { c2++; dwid += CW[c2]; }
  const fill = t.fill, bd = t.border; try { ws.unMergeCells(1, 1, 1, N); } catch (e) { }
  const g = { style: 'medium', color: { argb: 'FFA9D08E' } };
  for (let c = 1; c <= N; c++) { const x = ws.getCell(1, c); x.value = null; x.fill = fill; x.border = { top: g, bottom: g, left: c === 1 ? g : undefined, right: c === N ? g : undefined }; }
  ws.mergeCells(1, 1, 1, c1 - 1); const a = ws.getCell(1, 1); a.value = { richText: [{ text: ttl + '  ', font: { ...f0, bold: true, color: { argb: 'FF006600' } } }] }; a.alignment = { horizontal: 'right', vertical: 'middle' };
  ws.mergeCells(1, c1, 1, c2); const d = ws.getCell(1, c1); const red = { style: 'thick', color: { argb: pill.bg === 'FFFFFFFF' ? 'FF1D2B3E' : 'FFFFFFFF' } };
  d.value = { richText: [{ text: dat, font: { ...f0, bold: true, color: { argb: pill.fg } } }] }; d.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: pill.bg } }; d.alignment = { horizontal: 'center', vertical: 'middle', shrinkToFit: true };
  d.border = { top: red, bottom: red, left: red, right: red };
  if (c2 < N) { ws.mergeCells(1, c2 + 1, 1, N); }
  /* granatowa ramka całej kartki – jak w programie */
  const R = ws.rowCount, nv = { style: 'medium', color: { argb: 'FF1D2B3E' } };
  for (let r = 1; r <= R; r++) for (const c of (N > 1 ? [1, N] : [1])) { const x = ws.getCell(r, c); const b = { ...(x.border || {}) }; if (c === 1) b.left = nv; if (c === N) b.right = nv; if (r === 1) b.top = nv; x.border = b; }
  for (let c = 1; c <= N; c++) { const x = ws.getCell(R, c); x.border = { ...(x.border || {}), bottom: nv }; const y = ws.getCell(1, c); y.border = { ...(y.border || {}), top: nv }; }
  return true;
}
/* Sytuacja do Excela – wydruk z Excela na CAŁĄ szerokość kartki A4 (jak wydruk z programu): jeśli tabela jest za wysoka względem kartki,
   litery zmniejszają się równo (wszystkie komórki), a wiersze dostają dopasowaną wysokość – kolumny bez zmian, treść 1:1 */
function xlFitA4(ws) {
  const cv = xlTight.cv || (xlTight.cv = document.createElement('canvas')); const cx = cv.getContext('2d');
  const tw = (t, f, sz) => { cx.font = `${f && f.italic ? 'italic ' : ''}${f && f.bold ? '700 ' : ''}${sz}pt "${(f && f.name) || 'Calibri'}", Calibri, Carlito, Arial`; return cx.measureText(t).width; };
  const txt = c => { const v = c.value; if (v == null) return ''; if (typeof v === 'object' && v.richText) return v.richText.map(x => x.text).join(''); if (v instanceof Date) return '00.00.0000'; return String(v); };
  const N = ws.columnCount, R = ws.rowCount; const span = {}; for (const m of ((ws.model && ws.model.merges) || [])) { const [a, b] = m.split(':'); const ca = ws.getCell(a), cb = ws.getCell(b); span[ca.row + ':' + ca.col] = cb.col; }
  const WR = []; let Wpx = 0; for (let c = 1; c <= N; c++) { WR[c] = (ws.getColumn(c).width || 9) * 7; Wpx += WR[c] + 5; }
  const M = (ws.pageSetup && ws.pageSetup.margins) || {}; const ratio = (11.69 - (M.top || 0.3) - (M.bottom || 0.3)) / (8.27 - (M.left || 0.25) - (M.right || 0.25));
  const cells = []; for (let r = 1; r <= R; r++) for (let c = 1; c <= N; c++) { const cell = ws.getCell(r, c); if (cell.isMerged && cell.master !== cell) continue; const t = txt(cell); if (!t) continue; const rt = cell.value && cell.value.richText; const f = rt ? (rt.map(x => x.font || {}).sort((x, y) => (y.size || 0) - (x.size || 0))[0] || {}) : (cell.font || {}); let colPx = WR[c]; const e = span[r + ':' + c]; if (e) { colPx = 0; for (let k = c; k <= e; k++) colPx += WR[k]; } cells.push({ r, t, f, sz: f.size || 11, colPx }); }
  const heights = k => { const H = Array(R + 1).fill(0); for (const x of cells) { const sz = x.sz * k; const lines = x.t.split('\n').reduce((a, l) => a + Math.max(1, Math.ceil(tw(l, x.f, sz) / Math.max(20, x.colPx - 10))), 0); H[x.r] = Math.max(H[x.r], lines * sz * 1.28 + 4); } for (let r = 1; r <= R; r++) H[r] = Math.max(H[r] || 0, 15 * k, 8); return H; };
  const tot = H => H.reduce((a, b) => a + b, 0), lim = Wpx * 0.75 * ratio; /* pt */
  /* 10.36: tekst za mały → powiększ (do 1,6×), za duży → zmniejsz; potem wiersze rozciągnięte na całą kartkę A4 (bez pustego paska na dole) */
  const up = tot(heights(1)) <= lim; let lo = up ? 1 : 0.25, hi = up ? 1.6 : 1; for (let i = 0; i < 18; i++) { const mid = (lo + hi) / 2; if (tot(heights(mid)) <= lim) lo = mid; else hi = mid; }
  const k = lo, H = heights(k); const sc = f => f && f.size ? { ...f, size: Math.max(4, Math.round(f.size * k * 2) / 2) } : f;
  for (let r = 1; r <= R; r++) { for (let c = 1; c <= N; c++) { const cell = ws.getCell(r, c); if (cell.isMerged && cell.master !== cell) continue; if (cell.font) cell.font = sc(cell.font); if (cell.value && cell.value.richText) cell.value = { richText: cell.value.richText.map(x => ({ ...x, font: sc(x.font) })) }; } ws.getRow(r).height = Math.round(H[r] * 10) / 10; }
  { const T = tot(H), f = lim * 0.99 / T; if (T > 0 && f > 1.005) for (let r = 1; r <= R; r++) ws.getRow(r).height = Math.floor(H[r] * f * 10) / 10; }
  return k;
}
/* czcionka 1:1 z programu do Excela: krój (nazwa jak w Excelu), rozmiar = rozmiar z programu (jak na wstążce), pogrubienie, kursywa */
const XL_FAM = { carlito: 'Calibri', calibri: 'Calibri', inter: 'Segoe UI', 'system-ui': 'Segoe UI', '-apple-system': 'Segoe UI', 'sans-serif': 'Segoe UI', 'liberation sans': 'Arial', arimo: 'Arial', 'liberation serif': 'Times New Roman', tinos: 'Times New Roman', serif: 'Times New Roman', 'liberation mono': 'Consolas', monospace: 'Consolas', 'dejavu sans': 'Segoe UI' };
function xlFam(ff) { const f = String(ff || '').split(',')[0].replace(/["']/g, '').trim(); return XL_FAM[f.toLowerCase()] || f || 'Calibri'; }
function xlFontOf(el) { if (!el) return null; const c = getComputedStyle(el); const g = parseFloat(c.getPropertyValue('--gfs')) || 1; const px = parseFloat(c.fontSize) || 16; return { name: xlFam(c.fontFamily), size: Math.max(6, Math.round(px / g * 2) / 2), bold: +c.fontWeight >= 600, italic: c.fontStyle === 'italic' }; }
/* ZNAK WODNY – mechanizm dla KAŻDEGO pliku Excel z programu (Praca D/C, PALIWO, PK+PH, Sytuacja, Liczniki, Oznaczenia, Parametry – każdy miesiąc):
   przezroczysty herb na środku każdego widocznego arkusza; drukuje się, linie i tekst prześwitują */
async function xlWmAll(wb) {
  try { if (typeof wmEnsure === 'function') wmEnsure(); const m = (getComputedStyle(document.body).getPropertyValue('--wm') || '').match(/url\(\s*["']?(data:image\/[^"')]+)/); if (!m) return 0;
    const im = new Image(); im.src = m[1]; await im.decode(); const ar = (im.naturalHeight / im.naturalWidth) || 1;
    const cv = document.createElement('canvas'); cv.width = 900; cv.height = Math.round(900 * ar); const cx = cv.getContext('2d'); cx.drawImage(im, 0, 0, cv.width, cv.height);
    const id = cx.getImageData(0, 0, cv.width, cv.height), p = id.data; for (let i = 0; i < p.length; i += 4) { const l = (p[i] + p[i + 1] + p[i + 2]) / 3; p[i + 3] = l > 238 ? 0 : Math.round(p[i + 3] * 0.10); } cx.putImageData(id, 0, 0);
    const img = wb.addImage({ base64: cv.toDataURL('image/png').split(',')[1], extension: 'png' }); let n = 0;
    for (const ws of wb.worksheets) { if (ws.state && ws.state !== 'visible') continue; if (ws.name === 'DRUK') continue; /* kartki A4 mają już znak wodny */ if (!ws.rowCount || !ws.columnCount) continue; if (ws.getImages && ws.getImages().some(x => x && x.__wm)) continue;
      const cw = [], rh = []; for (let i = 1; i <= (ws.__dataCols || ws.columnCount); i++) { const c = ws.getColumn(i); cw.push(c.hidden ? 0 : (c.width || 9) * 7 + 5); } for (let i = 1; i <= (ws.__dataRows || ws.rowCount); i++) { const r = ws.getRow(i); rh.push(r.hidden ? 0 : (r.height || 15) * 4 / 3); }
      const W = cw.reduce((a, b) => a + b, 0), H = rh.reduce((a, b) => a + b, 0); if (!W || !H) continue; let ww = Math.min(W * 0.6, 900), hh = ww * ar; if (hh > H * 0.8) { hh = H * 0.8; ww = hh / ar; }
      const at = (arr, px) => { let s = 0; for (let i = 0; i < arr.length; i++) { if (s + arr[i] > px) return [i, Math.round((px - s) * 9525)]; s += arr[i]; } return [Math.max(0, arr.length - 1), 0]; };
      const [c0, co] = at(cw, (W - ww) / 2), [r0, ro] = at(rh, Math.max(0, H * 0.5 - hh / 2));
      ws.addImage(img, { tl: { nativeCol: c0, nativeColOff: co, nativeRow: r0, nativeRowOff: ro }, ext: { width: Math.round(ww), height: Math.round(hh) }, editAs: 'absolute' }); n++; }
    return n; } catch (e) { console.warn('xlWmAll', e); return 0; } }
/* tytuł arkusza do Excela – tak jak w programie (np. „EWIDENCJA PALIWA GRUDZIEŃ 2026r.”), bez podpowiedzi i przycisków */
function xlTitleOf(sh) { try { const th = sh.wrap.querySelector('th.title'); if (!th) return ''; const c = th.cloneNode(true); c.querySelectorAll('button,.btn,select,input,.fuhint,.fuhint2,.sshint,.tbtn,small.muted').forEach(e => e.remove()); return c.textContent.replace(/\s+/g, ' ').replace(/[·\s]+$/, '').trim(); } catch (e) { return ''; } }
function xlSheetFromView(wb, sh, wsName, titleRuns) {
  const tbl = sh.wrap.querySelector('table.grid'); if (!tbl) return null;
  const HL = ['insel', 'cur', 'colhl', 'rowhl', 'colhov', 'rowhov', 'ssfp', 'syau', 'sydf']; const saved = [];
  for (const el of tbl.querySelectorAll('td,th,tr')) { const cl = HL.filter(c => el.classList.contains(c)); if (cl.length) { saved.push([el, cl]); el.classList.remove(...cl); } }
  try {
    const cols = sh.cols, N = cols.length; const fs0 = parseFloat(getComputedStyle(tbl.querySelector('tbody td') || tbl).fontSize) || 16; const gfs0 = parseFloat(getComputedStyle(tbl.querySelector('tbody td') || tbl).getPropertyValue('--gfs')) || 1; const sc = 1 / (gfs0 * 0.75); // skala: rozmiar w Excelu = rozmiar z programu (jak na wstążce), czcionka po czcionce
    const ws = wb.addWorksheet(wsName.slice(0, 31), { properties: { defaultRowHeight: 15 }, views: [{ state: 'frozen', ySplit: 2, xSplit: 0, showGridLines: false }] });
    cols.forEach((c, i) => ws.getColumn(i + 1).width = Math.max(3, Math.round(c.w * sc / 7 * 10) / 10));
    const font = (cs, extra) => { const fam = xlFam(cs.fontFamily); const f = { name: fam, size: Math.max(6, Math.round(parseFloat(cs.fontSize) * 0.75 * sc * 2) / 2), bold: +cs.fontWeight >= 600, italic: cs.fontStyle === 'italic' }; const col = cssArgb(cs.color); if (col) f.color = { argb: col }; if (/underline/.test(cs.textDecorationLine)) f.underline = true; if (/line-through/.test(cs.textDecorationLine)) f.strike = true; return Object.assign(f, extra || {}); };
    const bside = (cs, side) => { const w = parseFloat(cs['border' + side + 'Width']) || 0; if (!w) return undefined; let col = cssArgb(cs['border' + side + 'Color']) || 'FF7D8796'; if (/^FF(F[0-9A-F]){3}$/.test(col)) col = 'FF7D8796'; /* biała/niewidoczna linia → zwykła ramka */ return { style: w >= 3 ? 'thick' : w >= 2 ? 'medium' : 'thin', color: { argb: col } }; };
    const styleCell = (cell, el, fillDef) => { const cs = getComputedStyle(el); cell.font = font(cs); const bg = cssArgb(cs.backgroundColor) || fillDef; if (bg) cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: bg } }; const ta = cs.textAlign; cell.alignment = { horizontal: /left|start/.test(ta) ? 'left' : /right|end/.test(ta) ? 'right' : 'center', vertical: /top/.test(cs.verticalAlign) ? 'top' : /bottom/.test(cs.verticalAlign) ? 'bottom' : 'middle', wrapText: true }; cell.border = { top: bside(cs, 'Top'), bottom: bside(cs, 'Bottom'), left: bside(cs, 'Left') || { style: 'thin', color: { argb: 'FF7D8796' } }, right: bside(cs, 'Right') || { style: 'thin', color: { argb: 'FF7D8796' } } }; if (!cell.border.top) cell.border.top = { style: 'thin', color: { argb: 'FF7D8796' } }; if (!cell.border.bottom) cell.border.bottom = { style: 'thin', color: { argb: 'FF7D8796' } }; };
    // tytuł (jak w programie: zielony napis + czerwona data)
    ws.mergeCells(1, 1, 1, N); const t = ws.getCell(1, 1); const tf = xlFontOf(sh.wrap.querySelector('th.title .sytt') || sh.wrap.querySelector('th.title') || (sh.host && sh.host.querySelector && (sh.host.querySelector('th.title .sytt') || sh.host.querySelector('th.title'))) || document.querySelector('#sheethost th.title .sytt') || document.querySelector('#sheethost th.title')) || { name: 'Segoe UI', size: 14 }; t.value = { richText: titleRuns.map(r => ({ text: r.t, font: { name: tf.name, size: tf.size, bold: true, color: { argb: r.red ? 'FFD4001A' : 'FF006600' } } })) }; t.font = { name: tf.name, size: tf.size, bold: true, color: { argb: 'FF006600' } };
    t.alignment = { horizontal: 'center', vertical: 'middle' }; t.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFE2EFDA' } }; { const g = { style: 'medium', color: { argb: 'FFA9D08E' } }; for (let c = 1; c <= N; c++) { const x = ws.getCell(1, c); x.fill = t.fill; x.border = { top: g, bottom: g, left: c === 1 ? g : undefined, right: c === N ? g : undefined }; } } ws.getRow(1).height = Math.max(30, Math.round((tf.size || 14) * 1.6));
    // nagłówek kolumn
    const hr = tbl.querySelector('thead tr.h2s'); let r = 2;
    if (hr) { [...hr.cells].forEach((th, i) => { const c = ws.getCell(r, i + 1); c.value = th.innerHTML.replace(/<br\s*\/?>/gi, '\n').replace(/<[^>]+>/g, '').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').trim(); styleCell(c, th, 'FFE4E8EE'); c.font = { ...c.font, bold: true }; c.border = { ...(c.border || {}), top: { style: 'thick', color: { argb: 'FF33435A' } } }; }); ws.getRow(r).height = Math.round(parseFloat(getComputedStyle(hr.cells[0]).height) * 0.75 * sc) || 30; }
    const SYX = /^(SYTUACJA|LICZNIKI)/.test(String(sh.cfg.name || '')); // Sytuacja i Liczniki – wygląd pliku bez zmian (świętość)
    const trs = [...tbl.querySelectorAll('tbody tr')]; const rowH = Math.max(15, Math.round(parseFloat(getComputedStyle(trs.find(x => !x.classList.contains('sylbl')) || trs[0] || tbl).height) * 0.75 * sc));
    trs.forEach((tr, ri) => {
      if (tr.classList.contains('newrow')) return; // pusty wiersz „+” (nowy wpis) nie trafia do pliku
      r++; const row = sh.rows[ri]; const xr = ws.getRow(r);
      if (tr.classList.contains('sylbl')) { ws.mergeCells(r, 1, r, N); const c = ws.getCell(r, 1); c.value = (tr.querySelector('.sylt') || tr).textContent.trim(); { const lt = tr.querySelector('.sylt') || tr; const lc = getComputedStyle(lt); const lg = parseFloat(getComputedStyle(tr.querySelector('td') || lt).getPropertyValue('--gfs')) || 1; c.font = { name: String(lc.fontFamily || 'Calibri').split(',')[0].replace(/["']/g, '').trim() || 'Calibri', size: Math.round(parseFloat(lc.fontSize) / lg), bold: true, color: { argb: 'FF1D2B3E' } }; ws.getRow(r).height = Math.max(ws.getRow(r).height || 15, Math.round(parseFloat(lc.fontSize) / lg * 1.6)); } c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFDFE6F0' } }; { const td0 = tr.querySelector('td'); if (td0 && /\bfmt\b/.test(td0.className)) { const cs = getComputedStyle(tr.querySelector('.sylt') || td0); c.font = font(cs); const bg = cssArgb(getComputedStyle(td0).backgroundColor); if (bg) c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: bg } }; } } c.alignment = { horizontal: 'center', vertical: 'middle' }; { const LB = { style: 'medium', color: { argb: 'FF33435A' } }, TB = { style: 'thin', color: { argb: 'FF7D8796' } }; for (let cc = 1; cc <= N; cc++) { const x = ws.getCell(r, cc); x.border = { top: LB, bottom: LB, left: cc === 1 ? TB : undefined, right: cc === N ? TB : undefined }; if (cc > 1) x.fill = c.fill; } } xr.height = Math.max(Math.round(rowH * 0.7), Math.round(((c.font && c.font.size) || 11) * 1.6)); return; }
      let cx = 0; [...tr.cells].forEach((td) => { const ci = cx; cx += td.colSpan || 1; if ((td.colSpan || 1) > 1) { try { ws.mergeCells(r, ci + 1, r, ci + td.colSpan); } catch (e) { } const TB = { style: 'thin', color: { argb: 'FF7D8796' } }; for (let k = ci + 2; k <= ci + td.colSpan; k++) ws.getCell(r, k).border = { top: TB, bottom: TB, right: k === ci + td.colSpan ? TB : undefined }; } const col = cols[ci]; const c = ws.getCell(r, ci + 1); let v;
        if (td.querySelector('.syhint')) { v = td.querySelector('.syhint').textContent.trim(); if (row && col && XL_HINTS) XL_HINTS.push(row.id + '|' + col.k); } else if (td.querySelector('.syna')) v = '—'; else if (td.classList.contains('sykmv') || td.classList.contains('sykm0')) v = td.textContent.trim(); else { const raw = row && col && !(sh.cfg.readonly && sh.cfg.readonly(row, col)) ? sh.val(row, col) : null; v = raw != null && raw !== '' ? String(raw) : td.textContent.replace(/▾/g, '').trim(); }
        const xn = typeof v === 'string' ? v.trim().match(/^(-?\d{1,3}(?:[\s\u00a0\u202f]\d{3})+|-?\d+)(?:,(\d+))?(\s?L)?$/) : null;
        if (col && /^(km|ma|mb)$/.test(col.k) && /^\d+$/.test(v)) { c.value = +v; c.numFmt = /\d[\s\u00a0\u202f]\d{3}\b/.test(td.textContent) ? '#,##0' : '0'; }
        else if (xn && col && !SYX && !/^(day|nr|sl|lp|ob|id|veh|t|tasma|time)$/.test(col.k) && getComputedStyle(td).textAlign === 'right' && !/^0\d/.test(xn[1])) { c.value = +(xn[1].replace(/[\s\u00a0\u202f]/g, '') + (xn[2] ? '.' + xn[2] : '')); c.numFmt = (/[\s\u00a0\u202f]/.test(xn[1]) || Math.abs(c.value) >= 1000 ? '#,##0' : '0') + (xn[2] ? '.' + '0'.repeat(Math.min(3, xn[2].length)) : '') + (xn[3] ? '" L"' : ''); } // liczby jako liczby – SUMA w Excelu działa
        else c.value = v;
        styleCell(c, td, 'FFFFFFFF'); { const hs = td.querySelector('.syhint'); if (hs) { const q = getComputedStyle(hs); c.font = { ...(c.font || {}), color: { argb: cssArgb(q.color) || 'FF8A8F98' }, italic: q.fontStyle === 'italic' }; } } });
      xr.height = rowH;
    });
    // ramka wokół całej tabeli
    const last = r; for (let rr = 1; rr <= last; rr++) for (const cc of [1, N]) { const c = ws.getCell(rr, cc); c.border = { ...(c.border || {}), [cc === 1 ? 'left' : 'right']: { style: 'thick', color: { argb: 'FF1D2B3E' } } }; }
    for (let cc = 1; cc <= N; cc++) { const a = ws.getCell(1, cc), b = ws.getCell(last, cc); a.border = { ...(a.border || {}), top: { style: 'thick', color: { argb: 'FF1D2B3E' } } }; b.border = { ...(b.border || {}), bottom: { style: 'thick', color: { argb: 'FF1D2B3E' } } }; }
    const wide = !SYX && N > 16, longT = !SYX && r > 70; // szerokie arkusze (PK+PH) – poziomo; długie (PALIWO) – na szerokość strony, w dół na wiele kartek
    { const nfz = cols.filter(c => c.fz).length; if (nfz && !SYX) ws.views = [{ state: 'frozen', ySplit: 2, xSplit: nfz, showGridLines: false }]; }
    ws.pageSetup = { paperSize: 9, orientation: wide ? 'landscape' : 'portrait', fitToPage: true, fitToWidth: 1, fitToHeight: wide || longT ? 0 : 1, ...(SYX ? {} : { printTitlesRow: '1:2' }), horizontalCentered: true, verticalCentered: false, margins: { left: 0.2, right: 0.2, top: 0.25, bottom: 0.25, header: 0.1, footer: 0.1 } };
    ws.headerFooter = { oddFooter: '&R&8Dyspozytor Trakcji PRS Gdynia · &D' };
    return ws;
  } finally { for (const [el, cl] of saved) el.classList.add(...cl); }
}
/* Łatka 10.7 – BEZBŁĘDNY MECHANIZM: wydruk z Excela wygląda dosłownie tak samo jak wydruk z programu i pobrany PDF.
   Obok danych (zostają do edycji i ponownego importu) jest ten sam obraz kartki A4, który trafia do PDF,
   a obszar wydruku to ten obraz (1 kartka; wersja „hala na 2. kartce” – 2 kartki). Każdy dzień, miesiąc, rok. */
async function xlPrintImg(wb, ws, key, kind, d) {
  const parts = await syParts(key); /* 10.70 */
  const imgs = []; for (const part of parts) { const html = sytuSnapHtml(key, part); if (!html) continue; const pj = await a4PageJpeg(html, 2.2, true); if (pj && pj.png) imgs.push(pj); }
  if (!imgs.length) return false;
  ws.__dataCols = ws.columnCount; ws.__dataRows = ws.rowCount; const NC = 10, NR = 40, c0 = ws.__dataCols + 2, top0 = ws.__dataRows + 3; const colL = n => { let t = ''; while (n > 0) { const m = (n - 1) % 26; t = String.fromCharCode(65 + m) + t; n = Math.floor((n - 1) / 26); } return t; };
  /* skala 100% (bez „dopasuj do strony”, które zaokrągla do pełnych procent): obszar 790×1120 px mieści się na A4 (794×1123) */
  for (let c = c0; c < c0 + NC; c++) ws.getColumn(c).width = (79 - 5) / 7; /* 79 px */
  if (Array.isArray(ws.rowBreaks)) ws.rowBreaks.length = 0; /* stare podziały stron z obszaru danych nie dzielą obrazu */
  let last = top0;
  imgs.forEach((img, i) => { const top = top0 + i * NR; for (let r = top; r < top + NR; r++) ws.getRow(r).height = 21; /* 28 px × 40 = 1120 px */
    const im = wb.addImage({ base64: img.png.split(',')[1], extension: 'png' }); const hh = 1117, ww = Math.min(790, Math.round(hh * 794 / 1123));
    ws.addImage(im, { tl: { col: c0 - 1, row: top - 1 }, ext: { width: ww, height: hh }, editAs: 'oneCell' }); /* 1117 px < 1120 px obszaru; „dopasuj do strony” → nic nie ucięte */
    last = top + NR - 1; if (i < imgs.length - 1) ws.getRow(last).addPageBreak(); });
  const ps = { ...(ws.pageSetup || {}) }; delete ps.fitToWidth; delete ps.fitToHeight;
  /* Łatka 10.21: „dopasuj do 1 strony” – Excel sam dopasowuje obraz do kartki (każda drukarka, A4/Letter, marginesy sprzętowe) → cała kartka, nic nie ucięte */
  ws.pageSetup = { ...ps, paperSize: 9, orientation: 'portrait', fitToPage: true, fitToWidth: 1, fitToHeight: imgs.length, horizontalCentered: true, verticalCentered: true,
    margins: { left: 0, right: 0, top: 0, bottom: 0, header: 0, footer: 0 }, printArea: `${colL(c0)}$${top0}:${colL(c0 + NC - 1)}$${last}` };
  return true;
}
/* Łatka 10.10 – BEZBŁĘDNY MECHANIZM druku z Excela: pierwszy arkusz „DRUK” zawiera TYLKO gotowe kartki A4
   (ten sam obraz co PDF i wydruk z programu) – Excel nie ma czego innego wydrukować, więc wydruk = 1:1.
   Arkusze z danymi zostają dalej (edycja i ponowny import). Każdy dzień, cały miesiąc, każdy rok. */
async function xlPageImgs(key, kind, d) {
  const out = [];
  for (const part of (await syParts(key))) { /* 10.70 */ const html = sytuSnapHtml(key, part); if (!html) continue; const pj = await a4PageJpeg(html, 2.2, true); if (pj && pj.png) out.push(pj); }
  return out;
}
function xlDrukSheet(wb, ws, imgs) {
  const NC = 10, NR = 40; const colL = n => { let t = ''; while (n > 0) { const m = (n - 1) % 26; t = String.fromCharCode(65 + m) + t; n = Math.floor((n - 1) / 26); } return t; };
  for (let c = 1; c <= NC; c++) ws.getColumn(c).width = (79 - 5) / 7; /* 79 px × 10 = 790 px */
  const W = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFFFFFFF' } };
  imgs.forEach((img, i) => { const top = 1 + i * NR;
    for (let r = top; r < top + NR; r++) { const row = ws.getRow(r); row.height = 21; /* 28 px × 40 = 1120 px */ for (let c = 1; c <= NC; c++) row.getCell(c).fill = W; }
    const im = wb.addImage({ base64: img.png.split(',')[1], extension: 'png' }); const hh = 1117, ww = Math.min(790, Math.round(hh * 794 / 1123));
    ws.addImage(im, { tl: { col: Math.max(0, (790 - ww) / 2 / 79), row: top - 1 }, ext: { width: ww, height: hh }, editAs: 'oneCell' });
    if (i < imgs.length - 1) ws.getRow(top + NR - 1).addPageBreak(); });
  const last = Math.max(1, imgs.length * NR);
  ws.pageSetup = { paperSize: 9, orientation: 'portrait', fitToPage: false, scale: 100, horizontalCentered: true, verticalCentered: true,
    margins: { left: 0, right: 0, top: 0, bottom: 0, header: 0, footer: 0 }, printArea: `A1:${colL(NC)}${last}` };
  ws.headerFooter = { oddHeader: '', oddFooter: '' };
  ws.views = [{ showGridLines: false, zoomScale: 60 }];
}
async function sytuExport(m, only) {
  if (!window.ExcelJS) { toast('Brak biblioteki ExcelJS', 'err'); return; }
  const keys = only ? [only[0] + ':' + only[1]] : sytuMonthKeys(m); if (!keys.length) { toast('Brak zakładek sytuacji / liczników w tym miesiącu', 'warn'); return; }
  toast(keys.length > 1 ? `⏳ Przygotowuję Excel – ${plN(keys.length, 'kartka', 'kartki', 'kartek')} 1:1, chwilę to potrwa…` : '⏳ Przygotowuję Excel…', 'ok');
  const back = curTabKey(), cur0 = S.cur; const wb = new ExcelJS.Workbook(); wb.creator = 'Dyspozytor Trakcji PRS Gdynia'; wb.created = new Date(); const used = new Set(); const fmtOut = {}; const doneK = [], missK = [];
  // znak wodny jak w programie (tło arkusza w Excelu – widoczne na ekranie)
  let wmId = null, wmAR = 1; try { const wm = (getComputedStyle(document.body).getPropertyValue('--wm') || '').match(/url\(\s*["']?(data:image\/[^"')]+)/); if (wm) { const im = new Image(); im.src = wm[1]; await im.decode(); wmAR = (im.naturalHeight / im.naturalWidth) || 1;
    const cv = document.createElement('canvas'); cv.width = 900; cv.height = Math.round(cv.width * wmAR); const cx = cv.getContext('2d'); cx.drawImage(im, 0, 0, cv.width, cv.height); { const id = cx.getImageData(0, 0, cv.width, cv.height), p = id.data; for (let i = 0; i < p.length; i += 4) { const l = (p[i] + p[i + 1] + p[i + 2]) / 3; p[i + 3] = l > 238 ? 0 : Math.round(p[i + 3] * 0.10); } cx.putImageData(id, 0, 0); }
    wmId = wb.addImage({ base64: cv.toDataURL('image/png').split(',')[1], extension: 'png' }); } } catch (e) { wmId = null; }
  const addWm = ws => { // na środku tabeli, ~60% szerokości – jak w programie
    const cw = []; for (let i = 1; i <= ws.columnCount; i++) cw.push((ws.getColumn(i).width || 9) * 7 + 5); const rh = []; for (let i = 1; i <= ws.rowCount; i++) rh.push((ws.getRow(i).height || 15) * 4 / 3);
    const W = cw.reduce((a, b) => a + b, 0), H = rh.reduce((a, b) => a + b, 0); const w = W * 0.6, hh = Math.min(w * wmAR, H * 0.8), ww = hh / wmAR; const x0 = (W - ww) / 2, y0 = Math.max(0, H * 0.5 - hh / 2);
    const at = (arr, px) => { let s = 0; for (let i = 0; i < arr.length; i++) { if (s + arr[i] > px) return [i, Math.round((px - s) * 9525)]; s += arr[i]; } return [arr.length, 0]; };
    const [c0, co] = at(cw, x0), [r0, ro] = at(rh, y0);
    ws.addImage(wmId, { tl: { nativeCol: c0, nativeColOff: co, nativeRow: r0, nativeRowOff: ro }, ext: { width: Math.round(ww), height: Math.round(hh) }, editAs: 'absolute' }); };
  let n = 0; /* 10.17: bez arkusza DRUK – każdy arkusz dnia drukuje się sam jako kartka A4 1:1 z programem */
  try {
    for (const key of keys) {
      const kind = key[0], d = key.slice(2); if (curTabKey() !== key) openTab(key);
      await syTabReady(key); const sh = kind === 'l' ? VR._lkSheet : VR._sytuSheet; if (!sh || !sh.wrap || !sh.wrap.isConnected) { missK.push(key); continue; } doneK.push(key);
      const nd = addDays(d, 1), od = (S.lk[d] || {}).od || addDays(d, -1);
      let name = kind === 'l' ? 'LICZNIKI ' + lkLabel(d) : `${d.slice(8)}${SY_SL}${addDays(d, 1).slice(8)}`; /* 10.70: karta = nazwa zakładki („22/23”, kreska U+2215) */ if (kind !== 'l' && used.has(name)) name += '.' + addDays(d, 1).slice(5, 7); name = name.replace(/\//g, '-').replace(/[\\*?:\[\]]/g, '.'); /* „11-12.12”, nie „11.12.12” (wyglądało jak data) */ while (used.has(name)) name += '_'; used.add(name);
      const runs = kind === 'l' ? [{ t: 'SYTUACJA TABORU PRZYPISANEGO NA STAN PRS GDYNIA – na godz. 6:00 dnia ' }, { t: `${plDate(od).slice(0, 5)}-${plDate(d)}r.`, red: 1 }] : [{ t: ((S.settings || {}).syTitle || 'SYTUACJA TABOROWA PRS GDYNIA') + ' ' + String(monName(syMon(d)) || '').toUpperCase() + '   ' }, { t: `${d.slice(8)}/${nd.slice(8)}.${nd.slice(5, 7)}.${nd.slice(0, 4)}r.`, red: 1 }];
      XL_HINTS = []; const ws = xlSheetFromView(wb, sh, name, runs); const hints = XL_HINTS; XL_HINTS = null; if (!ws) continue; n++;
      if (kind === 'y') try { /* rozmiary niezależne od ekranu: Seria (kol. B) wiersza pojazdu = 22, reszta proporcjonalnie (Uwagi 20, nagłówki 19, tytuł 19) */
        const cnt = {}; for (let rr = 3; rr <= ws.rowCount; rr++) { const c = ws.getCell(rr, 2); if (!c.isMerged && c.value && c.font && c.font.size) cnt[c.font.size] = (cnt[c.font.size] || 0) + 1; }
        const base = +Object.entries(cnt).sort((a, b) => b[1] - a[1])[0]?.[0]; const k = base ? 22 / base : 1;
        if (Math.abs(k - 1) > 0.01) { const sc2 = f => f && f.size ? { ...f, size: Math.round(f.size * k * 2) / 2 } : f; for (let rr = 1; rr <= ws.rowCount; rr++) for (let cc = 1; cc <= ws.columnCount; cc++) { const c = ws.getCell(rr, cc); if (c.isMerged && c.master !== c) continue; if (c.font) c.font = sc2(c.font); if (c.value && c.value.richText) c.value = { richText: c.value.richText.map(x => ({ ...x, font: sc2(x.font) })) }; } }
      } catch (e) { }
      if (kind === 'y') try { for (let cc = 1; cc <= ws.columnCount; cc++) { const c = ws.getCell(2, cc); if (c.font) c.font = { ...c.font, size: 22, bold: true }; } const t1 = ws.getCell(1, 1); if (t1.value && t1.value.richText) t1.value = { richText: t1.value.richText.map(x => ({ ...x, font: { ...(x.font || {}), size: 22 } })) }; if (t1.font) t1.font = { ...t1.font, size: 22 }; } catch (e) { } /* nagłówki i tytuł = rozmiar pasków grup (22) */
      try { xlTight(ws); } catch (e) { } /* kolumny i wiersze dopasowane do tekstu – wydruk z Excela wygląda jak wydruk z programu */
      if (kind === 'y' && (S.sytu[d] || {})._prn !== 'split') try { xlFitA4(ws); } catch (e) { }
      try { xlTitlePill(ws, kind === 'y' ? SY_PILLXL(d) : null); } catch (e) { console.warn('xlTitlePill', e); } /* 10.36 */ /* jedna kartka A4 na całą szerokość – pojazdy i hala razem */
      if (kind === 'y' && (S.sytu[d] || {})._prn === 'split') try { for (let rr = 3; rr <= ws.rowCount; rr++) { const txt = (ws.getRow(rr).values || []).map(v => v && v.richText ? v.richText.map(x => x.text).join('') : String(v ?? '')).join(' '); if (/RZUT\s*[–-]\s*HALA/i.test(txt)) { ws.getRow(rr - 1).addPageBreak(); ws.pageSetup.fitToHeight = 2; break; } } } catch (e) { } /* wybrana wersja: hala na 2. kartce */
      
      try { ws.headerFooter = { oddHeader: '', oddFooter: '' }; } catch (e) { } /* bez dopisku na dole kartki */
      try { ws.properties.tabColor = { argb: kind === 'l' ? 'FF7C3AED' : SY_DAYCOL(d) }; } catch (e) { } /* 10.68 MECHANIZM (dyspozytor 23.12): kolor karty ustawiony PRZED kkSwap – kkSwap przenosi go na WIDOCZNĄ kartkę (wcześniej trafiał tylko do ukrytej „_d …”). Sobota zielona, niedziela/święto czerwona, robocze białe. Nie usuwać. */
      let xrOk = false; if (typeof kkSwap === 'function') try { const parts = await syParts(key); /* 10.70 */ xrOk = !!(await kkSwap(wb, ws, parts.map(pp => sytuSnapHtml(key, pp)), false)); } catch (e) { console.warn('kkSwap', e); } /* 10.36: arkusz = kopia kartki 1:1 */
      if (!xrOk) try { await xlPrintImg(wb, ws, key, kind, d); } catch (e) { console.warn('xlPrintImg', e); } /* 10.17: obszar wydruku arkusza = ta sama kartka A4 co w programie i PDF */
      try { ws.properties.tabColor = { argb: kind === 'l' ? 'FF7C3AED' : SY_DAYCOL(d) }; /* 10.62: jak w programie */ } catch (e) { }
      const pre = 's|' + (kind === 'l' ? 'LK ' : 'SYTU ') + d + '|'; for (const [k, v] of Object.entries(S.fmt || {})) if (k.startsWith(pre)) fmtOut[k] = v;
      { const src = kind === 'l' ? S.lk[d] : S.sytu[d]; const mt = {}; for (const k of ['_x', '_hn', '_lbl', '_hid', '_hidT', '_xAt']) if (src && src[k]) mt[k] = src[k]; if (src) { const ov = {}; const IDK = kind === 'l' ? LK_ID_F : SY_ID_F; const add = (id, o) => { if (!o || typeof o !== 'object') return; const x = {}; for (const k of IDK) if (o[k]) x[k] = o[k]; if (Object.keys(x).length) ov[id] = x; }; if (kind === 'l') { for (const [id, o] of Object.entries(src.rows || {})) add(id, o); } else { for (const [id, o] of Object.entries(src)) if (id[0] !== '_') add(id, o); for (const [hk, o] of Object.entries(src._hala || {})) add('H:' + hk, o); } if (Object.keys(ov).length) mt._ov = ov; } if (hints && hints.length) mt._hint = hints; if (Object.keys(mt).length) (fmtOut.__meta = fmtOut.__meta || {})[kind + ':' + d] = mt; }
      if (kind === 'y') { const M = {}; for (const [id, o] of Object.entries(S.sytu[d] || {})) { if (id.startsWith('_') || !o || typeof o !== 'object') continue; const ks = ['pr', 'pol'].filter(k => o[k] && !(o._s && o._s[k])); if (ks.length) M[id] = ks.join(','); } (fmtOut.__man = fmtOut.__man || {})[d] = M; }
    }
  } finally { if (S.prace.some(p => p.id === cur0)) S.cur = cur0; if (curTabKey() !== back) openTab(back); }
  if (!n) { toast('Brak zakładek do zapisania', 'warn'); return; }
  wb.views = [{ x: 0, y: 0, width: 20000, height: 12000, firstSheet: 0, activeTab: 0, visibility: 'visible' }];
  // ukryty arkusz z formatowaniem programu (ponowny import 1:1)
  const hid = wb.addWorksheet('_dyspozytor', { state: 'veryHidden' }); const js = JSON.stringify(fmtOut); for (let i = 0, r = 1; i < js.length; i += 30000, r++) hid.getCell(r, 1).value = js.slice(i, i + 30000);
  await xlWmAll(wb); const buf = await wb.xlsx.writeBuffer();
  const fn = only ? syDocBase(only[0], only[1]) : `Sytuacja taborowa ${monTxt(m)}`;
  const ok = await saveBlob(dlName(fn, 'xlsx'), new Blob([buf], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }));
  if (ok) { syDlSummary('Zapisano do Excela', doneK, missK); logChange('Eksport sytuacji taborowej do Excela'); }
}

/* TSV z Excela: komórki w cudzysłowie mogą zawierać tabulatory i nowe linie */
function ssParseTsv(t) {
  t = t.replace(/\r\n?/g, '\n'); if (t.endsWith('\n')) t = t.slice(0, -1);
  if (!t.includes('"')) return t.split('\n').map(l => l.split('\t'));
  const rows = [[]]; let cell = '', q = false, i = 0, start = true;
  while (i < t.length) { const ch = t[i];
    if (q) { if (ch === '"') { if (t[i + 1] === '"') { cell += '"'; i += 2; continue; } q = false; i++; continue; } cell += ch; i++; continue; }
    if (ch === '"' && start) { q = true; start = false; i++; continue; }
    if (ch === '\t') { rows[rows.length - 1].push(cell); cell = ''; start = true; i++; continue; }
    if (ch === '\n') { rows[rows.length - 1].push(cell); rows.push([]); cell = ''; start = true; i++; continue; }
    cell += ch; start = false; i++; }
  rows[rows.length - 1].push(cell); return rows;
}
/* suma / średnia / licznik zaznaczenia na pasku stanu (jak w Excelu) */
function ssSelStat(sh) {
  const el = $('#stSel'); if (!el || !sh.wrap || !sh.wrap.isConnected) return; const cs = sh.cells();
  if (cs.length <= 1) { const col = sh.cols[sh.sel.c]; el.innerHTML = col ? `${colName(sh.sel.c)}${sh.sel.r + 1} · ${esc(String(col.t || '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim())}` : ''; return; }
  let n = 0, cnt = 0, sum = 0, mn = Infinity, mx = -Infinity;
  for (const x of cs) { const v = String(sh.val(x.row, x.col) ?? '').trim(); if (!v) continue; cnt++; const z = v.replace(/\s/g, ''); if (/^-?\d+([.,]\d+)?$/.test(z)) { const k = +z.replace(',', '.'); n++; sum += k; mn = Math.min(mn, k); mx = Math.max(mx, k); } }
  const f = v => NFA.format(Math.round(v * 100) / 100); const { r0, r1, c0, c1 } = sh.rect();
  el.innerHTML = `Zaznaczono: <b>${r1 - r0 + 1}×${c1 - c0 + 1}</b> · Licznik: <b>${cnt}</b>` + (n ? ` · <span class="selsum">Suma: <b>${f(sum)}</b> · Średnia: <b>${f(sum / n)}</b> · Min: <b>${f(mn)}</b> · Maks: <b>${f(mx)}</b></span>` : '');
}
(function () {
  const P = SimpleSheet.prototype; const _paint = P.paint, _build = P.build, _set = P.set;
  P.paint = function () { _paint.apply(this, arguments); try { ssSelStat(this); } catch (e) { } };
  P.build = function () {
    _build.apply(this, arguments); const sh = this;
    // klik w nagłówek kolumny = zaznacz kolumnę (Shift – rozszerz)
    this.wrap.addEventListener('click', e => { if (sh.wrap.classList.contains('ssrs')) return; const th = e.target.closest && e.target.closest('th[data-hc]'); if (!th || e.target.closest('button,input,a')) return; const c = +th.dataset.hc; if (e.shiftKey) Object.assign(sh.sel, { c, r: sh.rows.length - 1 }); else Object.assign(sh.sel, { ar: 0, ac: c, r: sh.rows.length - 1, c }); sh.paint(); sh.wrap.focus({ preventScroll: true }); });
    // przeciąganie zaznaczenia poza krawędź – automatyczne przewijanie
    let dragging = false, lastY = 0, lastX = 0, iv = 0;
    this.wrap.addEventListener('mousedown', e => { if (e.button === 0 && e.target.closest && e.target.closest('td[data-r]')) { dragging = true; clearInterval(iv); iv = setInterval(() => { if (!dragging || !sh.wrap.isConnected) { clearInterval(iv); return; } const b = sh.wrap.getBoundingClientRect(); let dy = lastY > b.bottom - 24 ? 1 : lastY < b.top + 90 && lastY ? -1 : 0, dx = lastX > b.right - 24 ? 1 : 0; if (!dy && !dx) return; if (dy) sh.wrap.scrollTop += dy * 40; if (dx) sh.wrap.scrollLeft += dx * 60; const t = document.elementFromPoint(Math.min(Math.max(lastX, b.left + 5), b.right - 30), Math.min(Math.max(lastY, b.top + 95), b.bottom - 30)); const td = t && t.closest && t.closest('td[data-r]'); if (td && sh.wrap.contains(td)) { sh.sel.r = +td.dataset.r; sh.sel.c = +td.dataset.c; sh.paint(); } }, 70); } });
    document.addEventListener('mousemove', e => { if (dragging) { lastY = e.clientY; lastX = e.clientX; } }, true);
    window.addEventListener('mouseup', () => { dragging = false; clearInterval(iv); });
    // Ctrl+kółko – powiększenie arkusza
    this.wrap.addEventListener('wheel', e => { if (!(e.ctrlKey || e.metaKey)) return; e.preventDefault(); const now = performance.now(); if (now - (SimpleSheet._wt || 0) < 120) return; SimpleSheet._wt = now; if (typeof setGfs === 'function') setGfs(e.deltaY < 0 ? 1 : -1); }, { passive: false });
  };
  // zmiana zapamiętana z zakładką – Ctrl+Z wraca na właściwą zakładkę
  P.set = function () { const r = _set.apply(this, arguments); return r; };
})();
// każda operacja cofania pamięta zakładkę, na której ją wykonano
(function () { const _push = undoStack.push; undoStack.push = function (...a) { for (const o of a) if (o && o.tab === undefined) o.tab = (typeof S !== 'undefined' && S && S.view === 'grid' && typeof curTabKey === 'function') ? curTabKey() : null; return _push.apply(this, a); }; })();

function sytuSoften(D) {
  for (const [id, o] of Object.entries(D || {})) { if (id.startsWith('_') || !o || typeof o !== 'object') continue;
    if (o.pr && /^\d{3,6}(\s*\/\s*\d+)?(\s*[-–,]\s*\d{3,6}(\s*\/\s*\d+)?)*$/.test(String(o.pr).trim())) delete o.pr;
    const s = {}; if (o.pr) s.pr = 1; if (o.pol) s.pol = 1; if (Object.keys(s).length) o._s = s; else delete o._s;
    if (!Object.keys(o).length) delete D[id]; }
  return D;
}

/* górny pasek przewijania tuż POD wierszem z nazwami kolumn (Położenie, PRACA…) – zawsze widoczny, jak w Excelu */
function ssPlaceTopBar(sh) {
  { const sp = sh && sh.wrap && sh.wrap.querySelector('thead tr.ssbr'); if (sp) sp.remove(); }
  const bar = sh.hbarTop; if (!bar || !sh.wrap || !sh.wrap.isConnected) return;
  const thead = sh.wrap.querySelector('thead'); if (!thead) return;
  const hr = thead.querySelector('tr.h2s'); if (!hr) return; const n = sh.cols.length;
  let sp = thead.querySelector('tr.ssbr');
  if (!sp) { sp = document.createElement('tr'); sp.className = 'ssbr'; sp.innerHTML = `<th colspan="${n}"></th>`; thead.append(sp); }
  const th0 = hr.querySelector('th'); const top = (parseFloat(getComputedStyle(th0).top) || 0) + th0.offsetHeight;
  sp.firstChild.style.top = top + 'px';
  const host = sh.host; if (getComputedStyle(host).position === 'static') host.style.position = 'relative';
  bar.classList.add('ssbelow'); if (bar.parentNode !== host) host.append(bar);
  const fzW = sh.cols.filter(c => c.fz).reduce((a, c) => a + c.w, 0);
  bar.style.top = (sh.wrap.offsetTop + sh.wrap.clientTop + top) + 'px'; bar.style.left = (sh.wrap.offsetLeft + sh.wrap.clientLeft + fzW) + 'px';
  bar.style.width = Math.max(40, sh.wrap.clientWidth - fzW) + 'px'; bar.style.marginLeft = '0';
  if (sh._fit) sh._fit();
}
(function () {
  const P = SimpleSheet.prototype; const _render = P.render;
  P.render = function () { const r = _render.apply(this, arguments); try { ssPlaceTopBar(this); requestAnimationFrame(() => ssPlaceTopBar(this)); } catch (e) { } return r; };
  window.addEventListener('resize', () => { const sh = SimpleSheet.active; if (sh) try { ssPlaceTopBar(sh); if (sh.wrap) sh.wrap.style.setProperty('--syvw', sh.wrap.clientWidth + 'px'); } catch (e) { } });
})();

/* ---- zwijanie grup pojazdów w Sytuacji i Licznikach (jak grupowanie w Excelu) ---- */
let SY_EXPAND = false; // druk / PDF / Excel – zawsze wszystkie pojazdy
const syColl = () => (S.settings.syColl = S.settings.syColl || {});
const syCollKey = k => SY_EXPAND ? 'ALL' : Object.keys(syColl()).filter(x => x.startsWith(k + '|')).sort().join(',');
function syCollFilter(k, out) {
  if (SY_EXPAND) { for (const r of out) if (r.lbl) { r.coll = false; } return out; }
  const C = syColl(); const res = []; let cur = null;
  for (const r of out) { if (r.lbl) { cur = r; r.coll = !!C[k + '|' + r.grp]; r.cnt = 0; res.push(r); continue; } if (cur && cur.grp === r.grp) { cur.cnt++; if (cur.coll) continue; } res.push(r); }
  return res;
}
function sylLblHtml(k, r) {
  return `<button class="sytg" data-sytg="${esc(String(r.grp))}" tabindex="-1" title="${r.coll ? 'Rozwiń grupę' : 'Zwiń grupę'}">${r.coll ? '▸' : '▾'}</button><span class="sylt">${esc(r.lbl)}</span>${r.coll ? `<span class="sycnt">zwinięte: ${r.cnt} ${r.grp && String(r.grp).startsWith('H') ? 'poz.' : 'poj.'}</span>` : ''}`;
}
function syToggleGrp(k, row) {
  const C = syColl(); const id = k + '|' + row.grp; if (C[id]) delete C[id]; else C[id] = 1; save();
  const sh = SimpleSheet.active; const lid = row.id; renderSheet();
  const s2 = SimpleSheet.active; if (s2) { const i = s2.rows.findIndex(r => r.id === lid); if (i >= 0) s2.setSel(i, 0); }
}
function syCollAll(k, on) {
  const C = syColl(); for (const x of Object.keys(C)) if (x.startsWith(k + '|')) delete C[x];
  if (on) { const rows = (k === 'l' ? lkRows : sytuRows)(curTabKey().slice(2)); for (const r of rows) if (r.lbl) C[k + '|' + r.grp] = 1; }
  save(); _syRC = _lkRC = null; renderSheet(); toast(on ? 'Grupy zwinięte – ▸ rozwija' : 'Wszystkie grupy rozwinięte', 'ok');
}
document.addEventListener('mousedown', e => {
  const b = e.target.closest && e.target.closest('.sytg'); if (!b) return; e.preventDefault(); e.stopImmediatePropagation();
  const sh = SimpleSheet.active; const td = b.closest('td[data-r]'); if (!sh || !td) return; const row = sh.rows[+td.dataset.r]; const k = curTabKey()[0];
  if (row && row.lbl && (k === 'y' || k === 'l')) syToggleGrp(k, row);
}, true);
/* druk / PDF / Excel – z kompletem pojazdów, także gdy grupy są zwinięte */
(function () {
  const anyColl = () => Object.keys(syColl()).length > 0;
  const on = () => { SY_EXPAND = true; _syRC = _lkRC = null; };
  const off = () => { SY_EXPAND = false; _syRC = _lkRC = null; try { if (S.view === 'grid' && /^(y|l):/.test(curTabKey())) renderSheet(); } catch (e) { } };
  const pre = () => { on(); if (/^(y|l):/.test(curTabKey())) renderSheet(); };
  const _pr = sytuPrint, _pdf = sytuPdf, _ex = sytuExport, _sn = sytuSnapHtml;
  sytuSnapHtml = function () { if (!anyColl() || SY_EXPAND) return _sn.apply(this, arguments); pre(); try { return _sn.apply(this, arguments); } finally { off(); } };
  sytuPrint = function () { if (!anyColl() || SY_EXPAND) return _pr.apply(this, arguments); pre(); try { return _pr.apply(this, arguments); } finally { off(); } };
  sytuPdf = async function () { if (!anyColl() || SY_EXPAND) return _pdf.apply(this, arguments); pre(); try { return await _pdf.apply(this, arguments); } finally { off(); } };
  sytuExport = async function () { if (!anyColl() || SY_EXPAND) return _ex.apply(this, arguments); pre(); try { return await _ex.apply(this, arguments); } finally { off(); } };
})();
/* tytuł (SYTUACJA TABOROWA … + przyciski) nad arkuszem – przewija się tylko część od nazw kolumn w dół */
(function () {
  const P = SimpleSheet.prototype; const _r = P.render;
  P.render = function () {
    const res = _r.apply(this, arguments);
    try { if (this.wrap) this.wrap.style.setProperty('--syvw', this.wrap.clientWidth + 'px'); } catch (e) { }
    try {
      if (this.cfg.hbar && this.cfg.title) {
        let t = this._ttl; if (!t || !t.isConnected) { t = this._ttl = document.createElement('div'); t.className = 'ssttlw'; }
        t.innerHTML = `<table class="grid ss ssttlt"><thead><tr class="h0"><th class="title"><div class="sstt">${this.cfg.title()}</div></th></tr></thead></table>`;
        if (t.parentNode !== this.host || t.nextSibling !== this.wrap) this.host.insertBefore(t, this.wrap);
      } else if (this._ttl) { this._ttl.remove(); this._ttl = null; }
      ssPlaceTopBar(this);
    } catch (e) { }
    return res;
  };
})();

/* kopia sytuacji z uwzględnieniem wartości z Pracy (położenie po ostatnim kursie dnia poprzedniego) */
/* „＋ Nowy dzień”: dokładna kopia 1:1 tego, co widać w poprzedniej sytuacji (pociągi, położenie, uwagi, daty) – potem dyspozytor sam poprawia */
/* Łatka 10.10 (jednorazowo): w dniach od wczoraj wzwyż numer pociągu / położenie identyczne jak w poprzednim dniu = kopia z „＋ Nowy dzień”,
   a nie wpis ręczny – staje się podpowiedzią, więc Praca zaplanowana na D+1 wchodzi do sytuacji. Inne (ręcznie zmienione) wpisy zostają. */
function syCopySoften(from0) {
  const days = Object.keys(S.sytu || {}).filter(d => /^\d{4}-\d\d-\d\d$/.test(d)).sort(); const from = from0 || addDays(todayIso(), -1); const ch = [];
  for (let i = 1; i < days.length; i++) { const d = days[i], p = days[i - 1]; if (d < from || addDays(p, 1) !== d) continue; const D = S.sytu[d];
    for (const [id, o] of Object.entries(D || {})) { if (id[0] === '_' || !o || typeof o !== 'object') continue; for (const k of ['pr', 'pol']) { if (!o[k] || (o._s && o._s[k])) continue; let pv = ''; try { pv = sytuGet(p, { id }, k); } catch (e) { } if (pv && String(pv).trim() === String(o[k]).trim()) ch.push([o, k]); } } }
  for (const [o, k] of ch) o._s = { ...(o._s || {}), [k]: 1 };
  return ch.length;
}
/* 10.71 MECHANIZM „NOWY DZIEŃ = KOPIA 1:1” (dyspozytor 23.12.2026, wybór A): „＋ Nowy dzień” kopiuje dzień otwarty DOKŁADNIE tak, jak go widać –
   także PRACA/numer pociągu i Położenie (np. SA136-005 zostaje SOMONINO, nie zmienia się samo na GDYNIA POST.). Każda skopiowana wartość pamięta
   stan Pracy tej jednostki w chwili kopiowania (o._pin = syWorkSig). Dopóki w Pracy dla tej jednostki nic się nie zmieni – zostaje kopia 1:1.
   Gdy potem zaplanujesz / zmienisz jednostkę w Pracy na ten dzień – pociąg i położenie z Pracy wchodzą jak dotąd (mechanizm ściągania z Pracy bez zmian).
   Wpis ręczny, Delete, Ctrl+Z – jak dotąd. Nie usuwać. */
let SY_COPY11 = true;
function sytuCopyExact(prev, day) {
  const D = sytuCopyEff(prev);
  for (const f of S.fleet) { const r = { id: f.id, f }; let A = null; if (day) { try { A = sytuAuto(day, f.id); } catch (e) { } }
    for (const k of ['pr', 'pol']) { if (A && A[k] && !SY_COPY11) { const o = D[f.id]; if (o) { delete o[k]; if (o._s) { delete o._s[k]; if (!Object.keys(o._s).length) delete o._s; } if (!Object.keys(o).length) delete D[f.id]; } continue; } /* Praca na nowy dzień wygrywa z kopią poprzedniego dnia */
      const v = sytuGet(prev, r, k); const o = D[f.id] = D[f.id] || {}; if (v) { o[k] = v; o._s = { ...(o._s || {}), [k]: 1 }; for (const fl of ['_ca', '_cw', '_ct']) if (o[fl]) { delete o[fl][k]; if (!Object.keys(o[fl]).length) delete o[fl]; } } else { delete o[k]; if (o._s) { delete o._s[k]; if (!Object.keys(o._s).length) delete o._s; } /* 10.50 MECHANIZM (20.12.2026): komórka wyczyszczona (Delete) w D jest wyczyszczona także w kopii D+1 – inaczej w D+1 pojawiało się samo „GDYNIA CIS.”, dni się różniły i późniejszy wpis w D (NAPRAWA, położenie) nie przechodził na D+1 (zdjęcie dyspozytora 20/21 → 21/22). */ if (syIsClr(prev, r, k)) o._c = { ...(o._c || {}), [k]: 1 }; else for (const fl of ['_ca', '_cw', '_ct']) if (o[fl]) { delete o[fl][k]; if (!Object.keys(o[fl]).length) delete o[fl]; } } if (!Object.keys(o).length) delete D[f.id]; } } /* Łatka 10.10: wartość skopiowana z poprzedniego dnia jest tylko podpowiedzią – gdy później zaplanujesz pojazd w Pracy na D+1, Praca wygrywa (wpis wpisany ręcznie w tym dniu – zawsze wygrywa) */
  if (SY_COPY11 && day) for (const f of S.fleet) { const o = D[f.id]; if (!o || typeof o !== 'object') continue; const pk = ['pr', 'pol'].filter(k => o[k] && o._s && o._s[k]); if (pk.length) { const sg = syWorkSig(f.id, day); o._pin = {}; for (const k of pk) o._pin[k] = sg; } }
  return D;
}
function sytuCopyEff(prev) {
  const D = JSON.parse(JSON.stringify(S.sytu[prev] || {}));
  const noLp = B => { for (const [k, o] of Object.entries(B || {})) if (k[0] !== '_' && o && typeof o === 'object') { if ('lp' in o) delete o.lp; delete o._c; delete o._m; delete o._ma; delete o._mw; delete o._noTr; if (!Object.keys(o).length) delete B[k]; } }; noLp(D); if (D._hala) { noLp(D._hala); if (!Object.keys(D._hala).length) delete D._hala; } // Lp zależy od miejsca w tabeli – nie przechodzi na kolejny dzień
  for (const f of S.fleet) { const r = { id: f.id, f }; const pol = sytuGet(prev, r, 'pol'); if (pol) { const o = D[f.id] = D[f.id] || {}; o.pol = pol; } }
  return D;
}
/* liczniki: „305.193,4”, „1 234,56”, „305 193 km”, „12345,5” (motogodziny z 1 miejscem po przecinku) */
/* Liczniki: ostrzeżenie, gdy wpisany stan jest mniejszy od poprzedniego albo podejrzanie duży (wpis zostaje – decyduje dyspozytor) */
const LK_WARN = { L: [], t: 0 };
function lkSanity(d, r, k, s) {
  try { const num = x => { const z = String(x || '').replace(/[\s\u00a0]/g, '').replace(',', '.'); return /^\d+(\.\d+)?$/.test(z) ? +z : null; };
    const v = num(s); if (v == null || !r || r.lbl) return;
    const prevD = Object.keys(S.lk || {}).filter(x => x < d && num(lkGet(x, r, k)) != null).sort().pop(); if (!prevD) return;
    const pv = num(lkGet(prevD, r, k)), days = Math.max(1, Math.round((new Date(d) - new Date(prevD)) / 864e5));
    const lim = (k === 'km' ? 2500 : 40) * days, nm = (k === 'km' ? 'km' : 'motogodziny') + ' ' + (r.id || '');
    let w = ''; if (v < pv) w = `${nm}: ${s} – mniej niż poprzednio (${plDate(prevD)}: ${pv})`; else if (v - pv > lim) w = `${nm}: ${s} – o ${Math.round(v - pv)} więcej niż ${plDate(prevD)} (podejrzanie dużo)`;
    if (!w) return; LK_WARN.L.push(w); clearTimeout(LK_WARN.t);
    LK_WARN.t = setTimeout(() => { const L = LK_WARN.L.splice(0); toast('⚠ Sprawdź licznik: ' + L.slice(0, 3).join(' · ') + (L.length > 3 ? ` (+${L.length - 3})` : ''), 'warn'); }, 150);
  } catch (e) { }
}
function lkNum(s, dec) {
  let z = String(s).toLowerCase().replace(/\s*(km|mth|mtg|h)\.?\s*$/, '').replace(/[\s ]/g, ''); if (!/^\d[\d.,]*$/.test(z)) return null;
  const hasD = z.includes('.'), hasC = z.includes(',');
  if (hasD && hasC) { const last = Math.max(z.lastIndexOf('.'), z.lastIndexOf(',')); z = z.slice(0, last).replace(/[.,]/g, '') + '.' + z.slice(last + 1); }
  else if (/^\d{1,3}([.,]\d{3})+$/.test(z)) z = z.replace(/[.,]/g, '');
  else z = z.replace(',', '.');
  const n = parseFloat(z); if (!isFinite(n)) return null;
  return dec ? String(Math.round(n * 10) / 10).replace('.', ',') : String(Math.round(n));
}

/* SYTUACJA / LICZNIKI zawsze mieszczą się w szerokości ekranu (bez paska w bok):
   najpierw zwężane są kolumny z tekstem (UWAGI, PRACA, Położenie – tekst się zawija), potem całość z czcionką */
function ssFitPrep(sh) {
  const cols = sh.cols, avail = sh.wrap ? sh.wrap.clientWidth - 2 : 0;
  if (!(avail > 200)) { sh._fitK = 1; sh._fitAvail = avail; return; }
  // jak w Excelu (arkusz „dopasuj do strony”): kolumny tekstowe (PRACA, UWAGI) dostają stały udział szerokości, reszta skaluje się z czcionką
  const w = cols.map(c => +c.w || 0); const flex = (sh.cfg.fitW && sh.cfg.fitW.flex) || {}; const share = (sh.cfg.fitW && sh.cfg.fitW.share) || 0.5;
  const isF = c => flex[c.k] != null; const F = cols.reduce((a, c, i) => a + (isF(c) ? 0 : w[i]), 0); const X = cols.reduce((a, c, i) => a + (isF(c) ? w[i] : 0), 0);
  let k = 1; if (F + X > avail) k = Math.max(0.5, Math.min(1, ((1 - share) * avail) / (F || 1)));
  const fixedW = cols.map((c, i) => isF(c) ? 0 : Math.max(20, Math.floor(w[i] * k))); const rest = Math.max(0, avail - fixedW.reduce((a, b) => a + b, 0));
  const fsum = cols.reduce((a, c) => a + (isF(c) ? +flex[c.k] : 0), 0) || 1;
  cols.forEach((c, i) => { c.w = isF(c) ? Math.max(60, Math.floor(rest * flex[c.k] / fsum)) : fixedW[i]; });
  let left = 0; for (const c of cols) if (c.fz) { c.left = left; left += c.w; }
  sh._fitK = k; sh._fitAvail = avail;
}
function ssFitPost(sh) {
  const tbl = sh.wrap && sh.wrap.querySelector('table.grid.ss'); if (!tbl) return;
  const k = sh._fitK || 1; tbl.style.setProperty('--gfs', String((+(S.settings.gfs || 1)) * k));
  const tot = sh.cols.reduce((a, c) => a + c.w, 0); const fits = tot <= (sh._fitAvail || 0) + 1;
  if (sh.hbar) sh.hbar.style.display = fits ? 'none' : '';
  if (!sh._fitRaf) sh._fitRaf = requestAnimationFrame(() => { sh._fitRaf = 0; if (sh.wrap && sh.wrap.isConnected && Math.abs((sh.wrap.clientWidth - 2) - (sh._fitAvail || 0)) > 4) sh.render(); });
}
(function () {
  const P = SimpleSheet.prototype; const _render = P.render;
  P.render = function () { const r = _render.apply(this, arguments); if (this.cfg && this.cfg.fitW) try { ssFitPost(this); } catch (e) { } return r; };
  let t = 0; window.addEventListener('resize', () => { clearTimeout(t); t = setTimeout(() => { const sh = SimpleSheet.active; if (sh && sh.cfg && sh.cfg.fitW && sh.wrap && sh.wrap.isConnected && Math.abs((sh.wrap.clientWidth - 2) - (sh._fitAvail || 0)) > 4) sh.render(); }, 120); });
})();


/* ====================== ARKUSZE: autofiltr, sortowanie, ukrywanie kolumn, Ctrl+G, menu nagłówka (jak w Excelu) ======================
   Tylko WIDOK – dane, numeracja i formatowanie zostają bez zmian. Pamiętane osobno dla każdego rodzaju arkusza (np. wszystkie Sytuacje). */
const SSV = { f: {}, s: {} }; // f[rodzaj] = { kolumna: tekst }, s[rodzaj] = { k, dir }
function ssCellTxt(sh, row, col) { const x = sh.cfg.cell(row, col) || {}; return String(x.raw != null ? x.raw : x.text != null ? x.text : String(x.html || '').replace(/<[^>]+>/g, ' ')).replace(/\s+/g, ' ').trim(); }
function ssVis(all) { const sh = SimpleSheet.active; return sh && sh.cfg && sh.cfg.rows && !SSV.off ? ssViewRows(sh, all) : all; }
function ssViewRows(sh, all) {
  if (SSV.off) return all;
  const kind = ssKind(sh), F = SSV.f[kind], So = SSV.s[kind]; if (!F && !So) return all;
  const sig = JSON.stringify([F, So]); const C = sh._vcache; if (C && C.all === all && C.sig === sig) return C.res;
  const res = ssViewRows0(sh, all, kind, F, So); sh._vcache = { all, sig, res }; return res;
}
function ssViewRows0(sh, all, kind, F, So) {
  const cols = sh.cfg.cols(); let rows = all;
  if (F && Object.keys(F).length) rows = rows.filter(r => r._new || r.lbl || r._sum || Object.entries(F).every(([k, t]) => { const c = cols.find(x => x.k === k); return !c || ssCellTxt(sh, r, c).toUpperCase().includes(String(t).toUpperCase()); }));
  if (So) { const c = cols.find(x => x.k === So.k); if (c) {
    // sortujemy w obrębie grup (wiersze-etykiety grup zostają na swoich miejscach), nowy wiersz zawsze na końcu
    const out = []; let blk = []; const cmp = (a, b) => { const x = ssCellTxt(sh, a, c), y = ssCellTxt(sh, b, c); const nx = parseFloat(x.replace(',', '.')), ny = parseFloat(y.replace(',', '.')); const r = (!isNaN(nx) && !isNaN(ny) && /^-?[\d.,\s]+$/.test(x) && /^-?[\d.,\s]+$/.test(y)) ? nx - ny : x.localeCompare(y, 'pl', { numeric: true }); return So.dir * r; };
    const flush = () => { out.push(...blk.sort(cmp)); blk = []; };
    for (const r of rows) { if (r.lbl || r._new || r._sum) { flush(); out.push(r); } else blk.push(r); } flush(); rows = out; } }
  return rows;
}
function ssViewCols(sh, all) { if (SSV.off) return all; const hid = ((S.settings.ssHid || {})[ssKind(sh)]) || []; return hid.length ? all.filter((c, i) => i === 0 || !hid.includes(c.k)) : all; }
function ssViewInfo(sh) { const kind = ssKind(sh); const F = SSV.f[kind] || {}, So = SSV.s[kind], hid = ((S.settings.ssHid || {})[kind]) || []; return { F, So, hid, n: Object.keys(F).length }; }
function ssRefresh(sh) { SSV.tick = (SSV.tick || 0) + 1; sh._vcache = null; sh.sel.r = Math.min(sh.sel.r, Math.max(0, sh.rows.length - 1)); sh.sel.ar = sh.sel.r; sh.sel.c = Math.min(sh.sel.c, sh.cols.length - 1); sh.sel.ac = sh.sel.c; sh.render(); }
async function ssFilterCol(sh, col) {
  const kind = ssKind(sh); const cur = (SSV.f[kind] || {})[col.k] || '';
  const vals = [...new Set(sh.cfg.rows().filter(r => !r._new && !r.lbl && !r._sum).map(r => ssCellTxt(sh, r, col)).filter(Boolean))].slice(0, 12);
  const t = await uiPrompt(`Filtr kolumny „${String(col.t || col.k).replace(/<[^>]+>/g, ' ').trim()}” – pokaż tylko wiersze zawierające tekst (puste = pokaż wszystkie).${vals.length ? '\nPrzykłady: ' + vals.join(', ') : ''}`, cur);
  if (t == null) return; const F = SSV.f[kind] = SSV.f[kind] || {}; if (String(t).trim()) F[col.k] = String(t).trim(); else delete F[col.k];
  ssRefresh(sh); const n = sh.rows.filter(r => !r._new && !r.lbl && !r._sum).length; toast(Object.keys(F).length ? `Filtr: widać ${n} ${n === 1 ? 'wiersz' : (n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 12 || n % 100 > 14)) ? 'wiersze' : 'wierszy'} – wyłączysz: prawy klik na nagłówku → Wyłącz filtr` : 'Filtr wyłączony – pokazano wszystko', 'ok');
}
function ssFilterOff(sh) { delete SSV.f[ssKind(sh)]; delete SSV.s[ssKind(sh)]; ssRefresh(sh); toast('Filtr i sortowanie wyłączone – pokazano wszystko w pierwotnej kolejności', 'ok'); }
function ssSort(sh, col, dir) { const kind = ssKind(sh), prev = SSV.s[kind] ? { ...SSV.s[kind] } : null, nw = { k: col.k, dir }, nm = String(col.t || col.k).replace(/<[^>]+>/g, ' ').trim(); const ap = v => { if (v) SSV.s[kind] = { ...v }; else delete SSV.s[kind]; const a = SimpleSheet.active; ssRefresh(a && ssKind(a) === kind ? a : sh); }; ap(nw); /* 10.32: Ctrl+Z cofa sortowanie (jak w Excelu) */ undoStack.push({ label: 'Sortowanie: ' + nm, custom: true, view: S.view, tab: curTabKey(), undo: () => ap(prev), redo: () => ap(nw) }); redoStack.length = 0; toast(`Posortowano wg „${nm}” ${dir > 0 ? 'A→Z' : 'Z→A'} (tylko widok – dane bez zmian; Ctrl+Z cofa)`, 'ok'); }
function ssHideCol(sh, col, on) { const kind = ssKind(sh); const H = S.settings.ssHid = S.settings.ssHid || {}; const L = new Set(H[kind] || []); on ? L.add(col.k) : L.delete(col.k); H[kind] = [...L]; if (!H[kind].length) delete H[kind]; save(); ssRefresh(sh); }
function ssUnhideAll(sh) { const H = S.settings.ssHid || {}; delete H[ssKind(sh)]; save(); ssRefresh(sh); toast('Odkryto wszystkie kolumny', 'ok'); }
function ssFilterMenu(sh, x, y) {
  const col = sh.cols[sh.sel.c] || sh.cols[0]; const v = ssViewInfo(sh);
  if (x == null) { const td = sh.tds && sh.tds[sh.sel.r] && sh.tds[sh.sel.r][sh.sel.c]; const b = td ? td.getBoundingClientRect() : { left: 200, bottom: 200 }; x = b.left; y = b.bottom + 4; }
  ssColMenu(sh, col, x, y);
}
function ssColMenu(sh, col, x, y, hdr) {
  const v = ssViewInfo(sh); const nm = String(col.t || col.k).replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
  if (hdr && typeof axhSelCol === 'function') { axhSelCol(sh.cols.indexOf(col)); /* 10.76: menu kolumny jak w Excelu (agXH.js) */
    showContext(x, y, [{ hd: 'Kolumna: ' + nm }, ...axhColTop(), { t: 'Wyczyść zawartość', k: 'Del', f: xaClear }, { sep: 1 }, ...axhColSize(), { t: 'Szerokość domyślna (jak w Excelu)', f: axhColDefault }, { sep: 1 },
      { t: 'Sortuj A → Z (rosnąco)', f: () => ssSort(sh, col, 1) }, { t: 'Sortuj Z → A (malejąco)', f: () => ssSort(sh, col, -1) }, { t: 'Filtruj tę kolumnę…', k: 'Ctrl+Shift+L', f: () => ssFilterCol(sh, col) },
      { t: `Wyłącz filtr i sortowanie${v.n ? ' (' + v.n + ')' : ''}`, f: () => ssFilterOff(sh), dis: !v.n && !v.So }]); return; }
  showContext(x, y, [
    { hd: 'Kolumna: ' + nm },
    { t: 'Sortuj A → Z (rosnąco)', f: () => ssSort(sh, col, 1) },
    { t: 'Sortuj Z → A (malejąco)', f: () => ssSort(sh, col, -1) },
    { t: 'Filtruj tę kolumnę…', k: 'Ctrl+Shift+L', f: () => ssFilterCol(sh, col) },
    { t: `Wyłącz filtr i sortowanie${v.n ? ' (' + v.n + ')' : ''}`, f: () => ssFilterOff(sh), dis: !v.n && !v.So },
    { sep: 1 },
    { t: 'Ukryj kolumnę', f: () => { ssHideCol(sh, col, true); toast(`Ukryto kolumnę „${nm}” – prawy klik na nagłówku → Odkryj`); }, dis: sh.cols.indexOf(col) === 0 },
    { t: `Odkryj wszystkie kolumny${v.hid.length ? ' (' + v.hid.length + ')' : ''}`, f: () => ssUnhideAll(sh), dis: !v.hid.length },
    { t: 'Szerokość domyślna (jak w Excelu)', f: () => { const W = S.ssW && S.ssW[ssKind(sh)]; if (W) { delete W[col.k]; save(); } sh.render(); } },
  ]);
}
async function ssGoto(sh) {
  const q0 = await uiPrompt('Przejdź do: adres komórki (np. D12), numer pojazdu (np. 1450) albo dowolny tekst:', ''); if (!q0) return;
  const q = q0.trim().toUpperCase(); const m = /^([A-Z]{1,2})(\d{1,4})$/.exec(q);
  const go = (r, c) => { sh.sel = { r, c, ar: r, ac: c }; sh.render(); const td = sh.tds && sh.tds[r] && sh.tds[r][c]; td && td.scrollIntoView({ block: 'center', inline: 'nearest' }); sh.wrap.focus({ preventScroll: true }); };
  if (m) { let c = 0; for (const ch of m[1]) c = c * 26 + (ch.charCodeAt(0) - 64); c--; const r = +m[2] - 1; if (r >= 0 && r < sh.rows.length && c >= 0 && c < sh.cols.length) { go(r, c); return; } }
  const R0 = sh.rows, C0 = sh.cols;
  for (let r = 0; r < R0.length; r++) for (let c = 0; c < C0.length; c++) { const t = ssCellTxt(sh, R0[r], C0[c]).toUpperCase(); if (t && (t === q || t.endsWith('-' + q) || (q.length >= 3 && t.includes(q)))) { go(r, c); toast(`${colName(c)}${r + 1}: ${t.slice(0, 40)}`); return; } }
  toast(`Nie znaleziono „${q0}”`, 'warn');
}
/* prawy klik na nagłówku kolumny arkusza; Shift+F10 / klawisz menu w arkuszu */
document.addEventListener('contextmenu', e => {
  const th = e.target.closest && e.target.closest('#sheethost thead th[data-hc]'); if (!th || !SimpleSheet.active) return;
  const sh = SimpleSheet.active; const col = sh.cols[+th.dataset.hc]; if (!col) return; e.preventDefault(); e.stopPropagation(); ssColMenu(sh, col, e.clientX, e.clientY, true);
}, true);
document.addEventListener('keydown', e => {
  if (!((e.key === 'F10' && e.shiftKey) || e.key === 'ContextMenu')) return; const sh = SimpleSheet.active;
  if (!sh || !sh.wrap || !sh.wrap.isConnected || $('#sheethost').style.display !== 'flex' || sh.ed || S.view !== 'grid' || $('.uiov') || $('.modal-bg')) return; const a = document.activeElement; if (a && /^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName)) return;
  e.preventDefault(); e.stopImmediatePropagation(); const td = sh.tds && sh.tds[sh.sel.r] && sh.tds[sh.sel.r][sh.sel.c]; const b = td ? td.getBoundingClientRect() : { left: 200, bottom: 200 }; sh.ctx(b.left + 10, b.bottom);
}, true);
/* znacznik w nagłówku: kolumna z filtrem / sortowaniem */
(function () { const P = SimpleSheet.prototype, _r = P.render; P.render = function () { _r.apply(this, arguments); try { if (SSV.off) return; const v = ssViewInfo(this); if (!v.n && !v.So) return; this.wrap.querySelectorAll('thead th[data-hc]').forEach(th => { const c = this.cols[+th.dataset.hc]; if (!c) return; if (v.F[c.k]) th.insertAdjacentHTML('beforeend', ' <b class="ssfm" title="Filtr: ' + esc(v.F[c.k]) + '">⧩</b>'); if (v.So && v.So.k === c.k) th.insertAdjacentHTML('beforeend', ' <b class="ssfm">' + (v.So.dir > 0 ? '▲' : '▼') + '</b>'); }); } catch (e) { } }; })();
/* skróty Excela w arkuszach: Ctrl+G przejdź do, Ctrl+Shift+L filtr kolumny */
document.addEventListener('keydown', e => {
  const sh = SimpleSheet.active; if (!sh || !sh.wrap || !sh.wrap.isConnected || $('#sheethost').style.display !== 'flex' || sh.ed || S.view !== 'grid') return;
  const a = document.activeElement; if (a && /^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName)) return; if ($('.uiov') || $('.modal-bg')) return;
  const ctrl = e.ctrlKey || e.metaKey, k = (e.key || '').toLowerCase();
  if (ctrl && !e.altKey && !e.shiftKey && k === 'g') { e.preventDefault(); e.stopImmediatePropagation(); ssGoto(sh); }
  else if (ctrl && e.shiftKey && !e.altKey && k === 'l') { e.preventDefault(); e.stopImmediatePropagation(); ssFilterMenu(sh); }
}, true);

/* pamięć widoku (wiersze danych są tą samą tablicą tylko w obrębie jednego zdarzenia) */
(function () { const P = SimpleSheet.prototype; const d = Object.getOwnPropertyDescriptor(P, 'rows');
  Object.defineProperty(P, 'rows', { configurable: true, get() { const all0k = ssKind(this); if (SSV.off || (!SSV.f[all0k] && !SSV.s[all0k])) { const a = this.cfg.rows(); return SSV.off ? a : ssViewRows(this, a); } if (this._rowsMemo && this._rowsMemoT === SSV.tick) return this._rowsMemo; const all = this.cfg.rows(); const v = typeof ssViewRows === 'function' ? ssViewRows(this, all) : all; this._rowsMemo = v; this._rowsMemoT = SSV.tick; if (!SSV.tq) { SSV.tq = 1; setTimeout(() => { SSV.tick = (SSV.tick || 0) + 1; SSV.tq = 0; }, 0); } return v; } });
  const _set = P.set; P.set = function () { SSV.tick = (SSV.tick || 0) + 1; this._vcache = null; const r = _set.apply(this, arguments); SSV.tick = (SSV.tick || 0) + 1; this._vcache = null; return r; };
  const _rn = P.render; P.render = function () { SSV.tick = (SSV.tick || 0) + 1; this._vcache = null; return _rn.apply(this, arguments); };
})();
/* eksport / wydruk / PDF zawsze z PEŁNYMI danymi (bez filtra, sortowania i ukrytych kolumn) */
function ssFullWrap(fn) {
  return function () {
    const sh = SimpleSheet.active; const had = !!(sh && sh.wrap && sh.wrap.isConnected && (Object.keys(SSV.f).length || Object.keys(SSV.s).length || Object.keys(S.settings.ssHid || {}).length));
    SSV.off = (SSV.off || 0) + 1; SSV.tick = (SSV.tick || 0) + 1; if (had) try { sh.render(); } catch (e) { }
    const done = () => { SSV.off--; SSV.tick++; if (had) try { if (sh.wrap && sh.wrap.isConnected) sh.render(); else if (S.view === 'grid' && !SSV.off) renderSheet(); } catch (e) { } };
    let r; try { r = fn.apply(this, arguments); } catch (e) { done(); throw e; }
    if (r && typeof r.then === 'function') return r.finally(done); done(); return r;
  };
}
sytuSnapHtml = ssFullWrap(sytuSnapHtml); xlSheetFromView = ssFullWrap(xlSheetFromView); ssPrintSnapshot = ssFullWrap(ssPrintSnapshot);
sytuPdf = ssFullWrap(sytuPdf); sytuExport = ssFullWrap(sytuExport); sytuPrint = ssFullWrap(sytuPrint); sytuPrintHtml = ssFullWrap(sytuPrintHtml);

/* PALIWO: usuń zaznaczone tankowanie przyciskiem (to samo co Ctrl+Del) */
function fuelDelSel() { const sh = SimpleSheet.active; if (!sh || !sh.cfg.delRow) return; const r = sh.rows[sh.sel.r]; if (!r || r._new) { toast('Kliknij najpierw wiersz z tankowaniem, które chcesz usunąć', 'warn'); return; } sh.cfg.delRow(r); }

/* liczniki na nowy miesiąc: z poprzedniej tabeli przechodzą tylko UWAGI – km, motogodziny i położenie są puste (spis od nowa) */
function lkCarry(pd) { const out = {}; const P = pd && S.lk[pd] && S.lk[pd].rows; if (P) for (const [id, o] of Object.entries(P)) if (o) { const x = {}; for (const k of ['uw', 'veh']) if (o[k]) x[k] = o[k]; if (Object.keys(x).length) out[id] = x; } return out; }

/* =====================================================================
   OZNACZENIA SA – stała zakładka (ta sama lista w każdym miesiącu, bez końca).
   Pojazdy spalinowe i hybrydy stacjonujące w Gdyni oraz w Chojnicach (należące do Gdyni),
   numery i uwagi wg wykazu z tablicy (24.09.2024). Edycja jak w Excelu, wiersz „+” dodaje, Ctrl+Del usuwa, Ctrl+Z cofa.
   ===================================================================== */
const OZN_NOTE = { 'SA133-026': 'PESA', 'SA133-029': 'PKM', 'SA133-030': 'PKM', 'SA133-031': 'PKM', 'SA136-008': 'nowy', 'SA136-013': 'PKM', 'SA136-014': 'PKM', 'SA136-015': 'PKM', 'SA136-016': 'PKM', 'SA136-017': 'PKM', 'SA136-018': 'PKM', 'SA136-019': 'PKM', 'SA137-001': 'PKM', 'SA137-002': 'PKM', 'SA138-001': 'PKM', '36WEhb-005': 'Hybryda' };
const oznBaza = b => b === 'CH' ? 'Chojnice' : b === 'GD' ? 'Gdynia' : (b || '');
const oznSer = v => (/^(SA\d{3}|SN\d+|36WEhb|SU\d+|SM\d+)/i.exec(String(v || '').trim()) || [''])[0];
function oznSeed() {
  const L = S.fleet.filter(f => (isDieselVeh(f) || /^36WE/i.test(f.id)) && (f.baza === 'GD' || f.baza === 'CH') && f.alias && !/^S[UM]\d/i.test(f.id))
    .sort((a, b) => (parseInt(a.alias) || 999) - (parseInt(b.alias) || 999) || a.id.localeCompare(b.id));
  return L.map(f => ({ id: uid(), nr: String(f.alias).split(/[,\s]+/)[0], veh: f.id, ser: f.ser || oznSer(f.id), baza: oznBaza(f.baza), uw: OZN_NOTE[f.id] || '' }));
}
function oznList() { if (!Array.isArray(S.ozn)) S.ozn = oznSeed(); return S.ozn; }
/* 10.72 MECHANIZM (dyspozytor 25.12.2026): OZNACZENIA SA → Praca. Numer wpisany przy pojeździe (np. 70 = SA136-020) działa w Pracy
   jako stałe oznaczenie tego pojazdu – sam, od razu po wpisie. Nowy pojazd z Oznaczeń, którego nie ma w taborze, trafia do taboru (Gdynia/Chojnice).
   Działa przy KAŻDEJ zmianie Oznaczeń (wpis, wklejenie, usunięcie wiersza, Ctrl+Z). Przy pierwszym uruchomieniu tylko zapamiętuje stan – istniejących
   danych nie zmienia. Numer przypisany innemu pojazdowi przechodzi na nowy (jedno oznaczenie = jeden pojazd). Niezależny mechanizm – nie usuwać. */
function oznAliasSync() {
  if (!Array.isArray(S.ozn) || !Array.isArray(S.fleet)) return false;
  const rows = S.ozn.filter(r => r && String(r.nr || '').trim() && String(r.veh || '').trim()).map(r => ({ nr: String(r.nr).trim().toUpperCase(), veh: String(r.veh).trim(), baza: r.baza }));
  const sig = JSON.stringify(rows.map(r => [r.nr, r.veh, r.baza || '']));
  if (S.oznSig === sig) return false;
  const first = S.oznSig == null; const prev = S.oznAl || {}; const now = {}; for (const r of rows) now[r.veh.toUpperCase()] = r.nr;
  S.oznSig = sig; S.oznAl = now; if (first) return false;
  let ch = false; const fById = id => S.fleet.find(f => f.id.toUpperCase() === id.toUpperCase());
  const al = f => String(f.alias || '').split(/[,\s]+/).filter(Boolean), setAl = (f, L) => { const s = L.join(', '); if (s !== (f.alias || '')) { f.alias = s; ch = true; } };
  for (const [veh, nr] of Object.entries(prev)) if (now[veh] !== nr) { const f = fById(veh); if (f) setAl(f, al(f).filter(a => a.toUpperCase() !== nr)); } /* stary numer zdjęty */
  for (const r of rows) {
    let f = fById(r.veh);
    if (!f) { const id = typeof syNormVeh === 'function' ? syNormVeh(r.veh) : r.veh; if (!id || !/[A-Za-z]/.test(id) || !/-\d+$/.test(id) || /[|:]/.test(id) || id.length > 30) continue;
      const ser = (typeof vSeries === 'function' && vSeries(id)) || id.replace(/-\d+$/, '');
      f = { id, cyk: ser, ser, owner: 'POLREGIO', p1: [], ph: [], uw: '', alias: '', baza: /chojn/i.test(r.baza || '') ? 'CH' : 'GD', stan: 'OK', added: 1 }; S.fleet.push(f); S.fleetDel = (S.fleetDel || []).filter(x => x !== id); ch = true; }
    for (const g of S.fleet) if (g !== f && al(g).some(a => a.toUpperCase() === r.nr)) setAl(g, al(g).filter(a => a.toUpperCase() !== r.nr)); /* jedno oznaczenie = jeden pojazd */
    const L = al(f).filter(a => a.toUpperCase() !== r.nr); setAl(f, [r.nr, ...L]);
  }
  if (ch) { try { _resCache = null; if (typeof _pkRF !== 'undefined') _pkRF = null; MECH.invalidate(); } catch (e) { } }
  return ch;
}
function oznStruct(label, fn) {
  if (typeof LIVE !== 'undefined' && LIVE.mode === 'view') { liveRoWarn(); return 0; }
  const before = JSON.stringify(oznList()); fn(); const after = JSON.stringify(S.ozn); if (before === after) return;
  const put = js => { S.ozn = JSON.parse(js); save(); renderSheet(); };
  undoStack.push({ label, custom: true, snap: true, undo: () => put(before), redo: () => put(after) }); redoStack.length = 0; save(); renderSheet(); toast(label + ' (Ctrl+Z cofa)', 'ok');
}
// Grupy kolorów wg dyspozytora: jeden kolor = pojazdy, które można łączyć razem.
function oznGrp(v) {
  const m = /^(SA\d{3})-0*(\d+)/i.exec(String(v || '').trim()); if (!m) return '';
  const s = m[1].toUpperCase(), n = +m[2];
  if (s === 'SA137') return 'g1';
  if (s === 'SA138') return 'g2';
  if (s === 'SA133') return n <= 28 ? 'g3' : 'g4';
  if (s === 'SA136') return n <= 9 ? 'g5' : 'g4';
  return '';
}
function oznCls(r) { const g = oznGrp(r.veh); if (g) return 'oz-' + g; const s = oznSer(r.veh || r.ser).toUpperCase(); return s ? 'oz-' + s.toLowerCase().replace(/[^a-z0-9]/g, '') : 'oz-x'; }
function renderOznSheet(m) {
  const host = $('#sheethost'); host.innerHTML = ''; const NEW = { _new: true };
  const COLS = [
    { k: 'nr', t: 'NR', w: 70, cls: 'c ozbig', htitle: 'Numer pojazdu z wykazu na tablicy (np. 60 = SA136-007)' },
    { k: 'veh', t: 'POJAZD', w: 190, cls: 'c ozbig', ac: () => S.fleet.map(f => f.id) },
  ];
  const sheet = new SimpleSheet(host, {
    name: 'Oznaczenia spalinowych', fmtName: 'OZN', hbar: true, narrow: true,
    title: () => `OZNACZENIA SA
      <button class="btn sm cykbtn" data-act="ozn-add" title="Dodaj pojazd (Ctrl+Shift++). Usuwanie: Ctrl+Delete">＋ Dodaj wiersz</button>
      <span class="sub syhint">🎨 ten sam kolor = pojazdy do łączenia · 👉 wpis w ostatnim wierszu (＋) dodaje pojazd · Ctrl+Del usuwa · Ctrl+Z cofa</span>`,
    rows: () => [...oznList(), NEW], cols: () => COLS,
    rowCls: r => r._new ? 'newrow' : oznCls(r),
    cell: (r, c) => {
      if (r._new) return { text: c.k === 'nr' ? '+' : '', cls: 'muted' };
      return { text: r[c.k] ?? '' };
    },
    oldVal: (r, c) => c.k === 'veh' ? '\u0001OZ' + JSON.stringify({ veh: r.veh || '', nr: r.nr || '', baza: r.baza || '' }) : null,
    setVal: (r, c, v) => { if (typeof v === 'string' && v.startsWith('\u0001OZ')) { const o = JSON.parse(v.slice(3)); r.veh = o.veh; r.nr = o.nr; r.baza = o.baza; return; } // Ctrl+Z – razem z dopisanym numerem
      let s = String(v ?? '').replace(/\s+/g, ' ').trim(); if (c.k === 'veh') s = s.toUpperCase().replace(/^36WEHB/, '36WEhb'); r[c.k] = s; if (c.k === 'veh' && s && !r.ser) { const f = S.fleet.find(x => x.id.toLowerCase() === s.toLowerCase()); if (f) { if (!r.nr && f.alias) r.nr = String(f.alias).split(/[,\s]+/)[0]; if (!r.baza) r.baza = oznBaza(f.baza); } } },
    newRow: () => { const r = { id: uid(), nr: '', veh: '', ser: '', baza: '', uw: '' }; oznList().push(r); return r; },
    resolve: r => (r && r.id && oznList().find(x => x.id === r.id)) || r,
    dropRow: r => { S.ozn = oznList().filter(x => x !== r && x.id !== r.id); },
    reAddRow: r => { if (!oznList().some(x => x === r || x.id === r.id)) S.ozn.push(r); },
    delRow: async r => { if (!r || r._new) return; if (!(await uiConfirm(`Usunąć wiersz ${r.nr || ''} ${r.veh || ''}? Ctrl+Z cofa.`))) return; const id = r.id; oznStruct('Oznaczenia: usunięcie wiersza', () => { S.ozn = oznList().filter(x => x.id !== id); }); },
    ctxExtra: s => [{ sep: 1 },
      { t: 'Wstaw wiersz poniżej', k: 'Ctrl+Shift++', f: () => oznInsert(s) },
      { t: 'Usuń wiersz', k: 'Ctrl+Del', f: () => s.cfg.delRow(s.rows[s.sel.r]) },
      { t: 'Sortuj wg numeru (oznaczenia)', k: '', f: () => oznStruct('Oznaczenia: sortowanie wg numeru', () => { S.ozn = [...oznList()].sort((a, b) => (+a.nr || 1e9) - (+b.nr || 1e9) || String(a.nr).localeCompare(String(b.nr))); }) },
      { t: 'Dopisz brakujące pojazdy spalinowe z taboru', k: '', f: () => oznStruct('Oznaczenia: dopisanie pojazdów z taboru', () => { const have = new Set(oznList().map(x => String(x.veh).toLowerCase())); for (const x of oznSeed()) if (!have.has(x.veh.toLowerCase())) S.ozn.push(x); }) }],
  });
  VR._oznSheet = sheet; sheet.wrap.focus({ preventScroll: true });
}
function oznInsert(s) { const r0 = s && s.rows[s.sel.r]; const i = r0 && !r0._new ? oznList().indexOf(r0) + 1 : oznList().length; oznStruct('Oznaczenia: wstawienie wiersza', () => { S.ozn.splice(i, 0, { id: uid(), nr: '', veh: '', ser: '', baza: '', uw: '' }); }); const sh = VR._oznSheet; if (sh) sh.setSel(i, 0); }
document.addEventListener('click', e => { const b = e.target.closest && e.target.closest('[data-act="ozn-add"]'); if (!b) return; e.preventDefault(); oznInsert(VR._oznSheet); });

/* =====================================================================
   PARAMETRY TABORU – stała zakładka (ta sama tabela w każdym miesiącu, bez końca).
   Serie z Gdyni wg tabeli „Parametry taboru” z planu obiegów. Edycja jak w Excelu, wiersz „+” dodaje, Ctrl+Del usuwa, Ctrl+Z cofa.
   ===================================================================== */
const PAR_SEED = [['EN57', 188, 468, 138, 123, 64, 110], ['EN57AL', 180, 374, 170, 132, 65, 120], ['EN57ALd', 170, 214, 156, 132, 65, 120], ['EN57AP', 165, 210, 149, 125, 65, 120], ['36WEhb (hybryda)', 144, 158, 138, 122, 59, 160], ['SA133', 120, 140, 103, 82, 42, 120], ['SA136', 150, 200, 136, 108, '54,73', 120], ['SA137', 120, 125, 101, 75, 43, 120], ['SA138', 190, 200, 135, 105, 59, 120]];
const PAR_K = ['ser', 'msi', 'mst', 'mld', 'msl', 'dl', 'v'];
function parList() { if (!Array.isArray(S.par)) S.par = PAR_SEED.map(a => { const o = { id: uid() }; PAR_K.forEach((k, i) => o[k] = String(a[i])); return o; }); return S.par; }
function parInsert(s) { const r0 = s && s.rows[s.sel.r]; const L = parList(); const i = r0 && !r0._new && L.includes(r0) ? L.indexOf(r0) + 1 : L.length; parStruct('Parametry taboru: wstawienie wiersza', () => { const r = { id: uid() }; PAR_K.forEach(k => r[k] = ''); parList().splice(i, 0, r); }); const sh = SimpleSheet.active; if (sh && sh.setSel) try { sh.setSel(i, 0); } catch (e) { } } // jak w Oznaczeniach: nowy wiersz POD zaznaczonym
function parStruct(label, fn) {
  if (typeof LIVE !== 'undefined' && LIVE.mode === 'view') { liveRoWarn(); return 0; }
  const before = JSON.stringify(parList()); fn(); const after = JSON.stringify(S.par); if (before === after) return;
  const put = js => { S.par = JSON.parse(js); save(); renderSheet(); };
  undoStack.push({ label, custom: true, snap: true, undo: () => put(before), redo: () => put(after) }); redoStack.length = 0; save(); renderSheet(); toast(label + ' (Ctrl+Z cofa)', 'ok');
}
function renderParSheet(m) {
  const host = $('#sheethost'); host.innerHTML = ''; const NEW = { _new: true };
  const COLS = [
    { k: 'ser', t: 'SERIA POJAZDU', w: 170, cls: 'ozbig' },
    { k: 'msi', t: 'MIEJSCA SIEDZĄCE', w: 95, cls: 'c' }, { k: 'mst', t: 'MIEJSCA STOJĄCE', w: 95, cls: 'c' },
    { k: 'mld', t: 'MASA ŁADOWNA [t]', w: 95, cls: 'c' }, { k: 'msl', t: 'MASA SŁUŻBOWA [t]', w: 95, cls: 'c' },
    { k: 'dl', t: 'DŁUGOŚĆ CAŁKOWITA [m]', w: 105, cls: 'c' }, { k: 'v', t: 'PRĘDKOŚĆ MAKS. [km/h]', w: 105, cls: 'c' },
  ];
  const sheet = new SimpleSheet(host, {
    name: 'Parametry taboru', fmtName: 'PAR', hbar: true, narrow: true,
    title: () => `PARAMETRY TABORU
      <button class="btn sm cykbtn" data-act="par-add" title="Dodaj serię. Usuwanie: Ctrl+Delete">＋ Dodaj wiersz</button>
      <span class="sub syhint">👉 wpis w ostatnim wierszu (＋) dodaje serię · Ctrl+Del usuwa · Ctrl+Z cofa</span>`,
    rows: () => [...parList(), NEW], cols: () => COLS,
    rowCls: r => r._new ? 'newrow' : '',
    cell: (r, c) => r._new ? { text: c.k === 'ser' ? '+' : '', raw: '', cls: 'muted' } : { text: r[c.k] ?? '' },
    setVal: (r, c, v) => { r[c.k] = String(v ?? '').replace(/\s+/g, ' ').trim(); },
    newRow: () => { const r = { id: uid() }; PAR_K.forEach(k => r[k] = ''); parList().push(r); return r; },
    resolve: r => (r && r.id && parList().find(x => x.id === r.id)) || r,
    dropRow: r => { S.par = parList().filter(x => x !== r && x.id !== r.id); },
    reAddRow: r => { if (!parList().some(x => x === r || x.id === r.id)) S.par.push(r); },
    delRow: async r => { if (!r || r._new) return; if (!(await uiConfirm(`Usunąć wiersz ${r.ser || ''}? Ctrl+Z cofa.`))) return; const id = r.id; parStruct('Parametry taboru: usunięcie wiersza', () => { S.par = parList().filter(x => x.id !== id); }); },
    addRow: () => parInsert(SimpleSheet.active),
    ctxExtra: s => [{ sep: 1 }, { t: 'Wstaw wiersz pod zaznaczonym (seria)', k: 'Ctrl+Shift++', f: () => parInsert(s) }, { t: 'Usuń wiersz', k: 'Ctrl+Del', f: () => s.cfg.delRow(s.rows[s.sel.r]) }],
  });
  host.querySelector('[data-act="par-add"]')?.addEventListener('click', () => { const t = host.querySelector('tr.newrow td'); if (t) t.dispatchEvent(new MouseEvent('dblclick', { bubbles: true })); else parStruct('Parametry taboru: nowy wiersz', () => { parList().push({ id: uid(), ser: '', msi: '', mst: '', mld: '', msl: '', dl: '', v: '' }); }); });
  return sheet;
}

/* =====================================================================
   PARAMETRY EZT · PRZEKROCZENIE GODZIN · TAŚMY PRĘDKOŚCIOMIERZY – stałe zakładki (jak OZNACZENIA SA i PARAMETRY TABORU:
   ta sama tabela w każdym miesiącu). Wygląd i obsługa jak SYTUACJA / LICZNIKI: Calibri, zielony tytuł, edycja jak w Excelu,
   formatowanie, wiersz „+” dodaje, Ctrl+Del usuwa, Ctrl+Z cofa. Klucze zakładek: e: / g: / t: · dane: S.parEzt, S.przek, S.tasmy.
   Wydruk / PDF / Excel tymi samymi mechanizmami co Sytuacja (ssPrintSnapshot, PDF ze stron A4, ExcelJS);
   PRZEKROCZENIE GODZIN – A4 poziomo; TAŚMY – formularz jak w PDF, 1, 4 albo 6 sztuk na kartce A4.
   ===================================================================== */

/* WSPÓLNY MECHANIZM KOLEJNOŚCI WPISÓW (Paliwo, Przekroczenie godzin, Taśmy, Parametry EZT i każda przyszła tabela z datą/godziną):
   wiersze stoją w kolejności wpisywania; wiersze z datą układają się dzień po dniu (wpis z datą 13 trafia do 13),
   a w dniu wiersze z godziną wg godziny w dobie (00:00→23:59) – wiersze bez godziny i bez daty zostają na swoim miejscu. */
function recDateKey(v) { const t = String(v == null ? '' : v).trim(); let m = t.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/); if (m) return `${m[1]}-${String(m[2]).padStart(2, '0')}-${String(m[3]).padStart(2, '0')}`; m = t.match(/^(\d{1,2})[.\-/](\d{1,2})(?:[.\-/](\d{2,4}))?\.?$/); if (!m) return null; let y = m[3] ? +m[3] : +todayIso().slice(0, 4); if (y < 100) y += 2000; const mo = +m[2], d = +m[1]; if (mo < 1 || mo > 12 || d < 1 || d > 31) return null; return `${y}-${String(mo).padStart(2, '0')}-${String(d).padStart(2, '0')}`; }
function recTimeMin(v) { const x = String(v == null ? '' : v).trim().match(/^(\d{1,2})[:.]?(\d{2})$/); if (!x) return null; const h = +x[1], mi = +x[2]; return h < 24 && mi < 60 ? h * 60 + mi : null; }
function recOrder(L, dOf, tOf) {
  const pos = [], dated = []; L.forEach((r, i) => { const d = dOf(r); if (d) { pos.push(i); dated.push({ r, d, i }); } });
  dated.sort((a, b) => a.d < b.d ? -1 : a.d > b.d ? 1 : a.i - b.i);
  const out = []; let i = 0; while (i < dated.length) { let j = i; while (j < dated.length && dated[j].d === dated[i].d) j++; const day = dated.slice(i, j); const tm = x => tOf ? recTimeMin(tOf(x.r)) : null; const timed = day.filter(x => tm(x) != null).sort((a, b) => tm(a) - tm(b) || a.i - b.i); let k = 0; for (const x of day) out.push(tm(x) != null ? timed[k++] : x); i = j; }
  const R = L.slice(); pos.forEach((p, n) => { R[p] = out[n].r; }); return R;
}
const XT_EZT_SEED = [['EN57', 1112], ['EN57', 1128], ['EN57', 1184], ['EN57AL', 1324], ['EN57AP', 1435], ['EN57AL', 1464], ['EN57AP', 1507], ['EN57AL', 1531], ['EN57AL', 1550], ['EN57AP', 1603], ['EN57AP', 1618], ['EN57AL', 1786],
  ...[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map(n => ['EN90', n]), ...[17, 18, 19, 28, 29, 30, 31, 32, 33, 34, 35, 36, 37].map(n => ['31Webb', n]), ...[5, 6, 7, 8].map(n => ['36WEhb', n])];
const XT = {
  e: { st: 'parEzt', tab: 'ZMIANY PARAMETRÓW EZT', ttl: 'ZMIANA PARAMETRÓW NA EZT', fmt: 'PEZT', doc: 'Parametry EZT', land: 0,
    tip: 'Zmiana parametrów na EZT (data, pociąg, pojazd pierwotny i po zmianie, przyczyna, dyspozytorzy) – ta sama tabela w każdym miesiącu',
    cols: [{ k: 'data', t: 'DATA', w: 150, cls: 'c' }, { k: 'poc', t: 'NR POCIĄGU', w: 150, cls: 'c' }, { k: 'pp', t: 'POJAZD<br>PIERWOTNY', w: 150, cls: 'c' }, { k: 'pz', t: 'POJAZD<br>PO ZMIANIE', w: 150, cls: 'c' },
      { k: 'prz', t: 'PRZYCZYNA', w: 276, cls: 'c sywr' }, { k: 'dprdt', t: 'NAZWISKO<br>DYSPOZYTORA PRDT', w: 240, cls: 'c' }, { k: 'dprd', t: 'NAZWISKO<br>DYSPOZYTORA PRD', w: 240, cls: 'c' }],
    seed: () => [...XT_EZT_SEED.map(([s, n]) => ({ data: 'UM Pomorski', poc: s, pp: String(n) })), {}, {}, {}, {}, {}] },
  g: { st: 'przek', tab: 'PRZEKROCZENIE GODZIN', ttl: 'PRZEKROCZENIE GODZIN', fmt: 'PRZEK', doc: 'Przekroczenie godzin', land: 1,
    tip: 'Przekroczenie godzin pracy maszynistów (polecenia dyspozytora) – ta sama tabela w każdym miesiącu, wydruk A4 poziomo',
    cols: [{ k: 'data', t: 'Data', w: 127, cls: 'c' }, { k: 'godz', t: 'Godzina', w: 127, cls: 'c' }, { k: 'nrp', t: 'Nr Polecenia', w: 127, cls: 'c' }, { k: 'masz', t: 'Imię i nazwisko<br>maszynisty', w: 194, cls: 'c' },
      { k: 'poc', t: 'Numer<br>pociągu', w: 127, cls: 'c' }, { k: 'czas', t: 'Czas<br>przekroczenia', w: 177, cls: 'c' }, { k: 'st', t: 'Nazwa stacji', w: 144, cls: 'c' },
      { k: 'prz', t: 'Przyczyna wydania polecenia', w: 610, cls: 'c sywr' }, { k: 'p1', t: 'Podpis', w: 140, cls: 'c', hs: 2 }, { k: 'p2', t: 'Podpis', w: 139, cls: 'c' }],
    seed: () => Array.from({ length: 16 }, () => ({})) },
  t: { st: 'tasmy', tab: 'TAŚMY PRĘDKOŚCIOMIERZY', ttl: 'TAŚMY PRĘDKOŚCIOMIERZY', fmt: 'TASMY', doc: 'Taśmy prędkościomierzy', land: 0,
    tip: 'Opisy taśm prędkościomierzy (formularz POLREGIO – Pomorski Zakład w Gdyni) – jeden wiersz = jedna taśma; druk 1, 4 albo 6 na kartce A4',
    cols: [{ k: '_lp', t: 'Lp', w: 60, cls: 'c', ro: 1 }, { k: 'ser', t: 'SERIA I NR. POJ.', w: 200, cls: 'c' }, { k: 'masz', t: 'NAZWISKO I IMIĘ<br>MASZYNISTY', w: 250, cls: 'c' }, { k: 'karta', t: 'NUMER KARTY<br>PRACY', w: 180, cls: 'c' },
      { k: 'data', t: 'DATA', w: 160, cls: 'c' }, { k: 'poc', t: 'NR. POC. – STACJA<br>I REJ. MAN.', w: 300, cls: 'c' }, { k: 'ark', t: 'NR. W KS.<br>ARCH.', w: 170, cls: 'c' }],
    seed: () => Array.from({ length: 9 }, () => ({})) },
};
const xtIs = key => /^[egtn]:\d{4}-\d\d$/.test(String(key || ''));
function xtList(k) { const d = XT[k]; if (d.perM) { let O = S[d.st]; if (!O || typeof O !== 'object' || Array.isArray(O)) O = S[d.st] = {}; const m = xtMonth(k); if (!Array.isArray(O[m])) O[m] = (d.seedM ? d.seedM() : []).map(o => { const r = xtBlank(k); Object.assign(r, o); return r; }); return O[m]; } if (!Array.isArray(S[d.st])) S[d.st] = d.seed().map(o => { const r = xtBlank(k); Object.assign(r, o); return r; }); return S[d.st]; }
/* 10.44: tabela osobna dla każdego miesiąca (EWIDENCJA NAPRAW: S.ewid = { 'RRRR-MM': [wiersze] }) */
function xtMonth(k) { if (k === 'n' && typeof EWV !== 'undefined' && EWV) return EWV; return monthOfKey(curTabKey()) || curMonth(); }
function xtSet(k, arr) { const d = XT[k]; if (d.perM) { xtList(k); S[d.st][xtMonth(k)] = arr; } else S[d.st] = arr; }
function xtBlank(k) { const r = { id: uid() }; for (const c of XT[k].cols) if (!c.ro) r[c.k] = ''; return r; }
function xtStruct(k, label, fn) {
  if (typeof LIVE !== 'undefined' && LIVE.mode === 'view') { liveRoWarn(); return 0; }
  const st = XT[k].st; xtList(k); const before = JSON.stringify(S[st]); fn(); const after = JSON.stringify(S[st]); if (before === after) return;
  const put = js => { S[st] = JSON.parse(js); save(); renderSheet(); };
  undoStack.push({ label, custom: true, snap: true, undo: () => put(before), redo: () => put(after) }); redoStack.length = 0; save(); renderSheet(); toast(label + ' (Ctrl+Z cofa)', 'ok');
}
function xtInsert(k, s) { const r0 = s && s.rows[s.sel.r]; const L = xtList(k); const i = r0 && !r0._new ? L.indexOf(r0) + 1 : L.length; xtStruct(k, XT[k].tab + ': wstawienie wiersza', () => { xtList(k).splice(Math.max(0, i), 0, xtBlank(k)); }); const sh = VR._xtSheet; if (sh && sh.wrap && sh.wrap.isConnected) sh.setSel(Math.max(0, i), k === 't' ? 1 : 0); }
/* nagłówek scalony (np. „Podpis” nad dwiema kolumnami) – jak scalone komórki w Excelu */
class XtSheet extends SimpleSheet {
  render() { const r = super.render(); try { for (const th of this.wrap.querySelectorAll('thead tr.h2s th[data-hc]')) { const c = this.cols[+th.dataset.hc]; if (c && c.hs > 1) { let n = th.nextElementSibling, m = 1; while (n && m < c.hs) { const x = n.nextElementSibling; n.remove(); n = x; m++; } th.colSpan = m; } } } catch (e) { } return r; }
}
function xtCss() {
  if (document.getElementById('xtcss')) return;
  const H = '#sheethost.xthost'; const st = document.createElement('style'); st.id = 'xtcss';
  st.textContent = `${H} .ssttlw table.ssttlt th.title,${H} .grid.ss th.title{background:#e2efda!important;background-color:#e2efda!important;box-shadow:inset 0 0 0 3px #a9d08e!important}
${H} .grid.ss thead tr:not(.h0) th:not(.title):not(.fmtbg){background:#e2efda!important;background-color:#e2efda!important;color:#1d2b3e}
${H} .grid.ss thead tr:last-child th{border-bottom:1.5px solid #33435a!important}
${H} .grid.ss,${H} .grid.ss th,${H} .grid.ss td,${H} .grid.ss td *,${H} th.title *,${H} .ssttlw th.title{font-family:Calibri,Carlito,'Segoe UI',Arial,sans-serif!important}
${H} .grid.ss thead th,${H} .grid.ss thead th *,${H} .ssttlw table.ssttlt th.title,${H} .ssttlw th.title .sytt{font-weight:700!important}
${H} .grid.ss thead th,${H} .ssttlw table.ssttlt th.title,${H} .ssttlw th.title .sytt{font-size:calc(22px * var(--gfs,1))!important}
${H} .ssttlw th.title,${H} .ssttlw th.title .sytt{color:#006600!important;-webkit-text-fill-color:#006600}
${H} .ssttlw th.title .btn,${H} .ssttlw th.title .sub{font-size:13px!important;font-weight:600!important}
${H} .grid.ss tbody tr.xtr td{font-size:calc(22px * var(--gfs,1))!important}
${H} .grid.ss tbody tr.xtr:first-child td{border-top:2px solid #33435a!important}
${H}[data-xt="g"] .grid.ss tbody tr.xtr:not(.newrow) td{height:calc(66px * var(--gfs,1))}
${H}[data-xt="t"] .grid.ss tbody tr.xtr td:first-child{color:#6b7686}`;
  document.head.append(st);
}
function xtBtns(k) {
  const pr = k === 't' ? 'Drukuj taśmy: 1, 4 albo 6 na kartce A4 (Ctrl+P)' : k === 'g' ? 'Drukuj na kartce A4 poziomo (Ctrl+P)' : 'Drukuj na kartce A4 pionowo (Ctrl+P)';
  return `<button class="btn sm cykbtn" data-act="xt-add" title="Dodaj wiersz (Ctrl+Shift++). Usuwanie: Ctrl+Delete">＋ Dodaj wiersz</button>
    <button class="btn sm cykbtn pri" data-act="xt-dl" title="Pobierz na komputer jako PDF albo Excel (np. do wysłania mailem)">⬇ Pobierz PDF / Excel</button>
    <button class="btn sm cykbtn" data-act="xt-print" title="${pr}">🖨 ${k === 't' ? 'Drukuj taśmy' : k === 'g' ? 'Drukuj A4 poziomo' : 'Drukuj A4'}</button>
    ${typeof fmtBtnHtml === 'function' ? fmtBtnHtml() : ''}`;
}
function xtRender(key) {
  const k = key[0], d = XT[k]; xtCss();
  const host = $('#sheethost'); host.innerHTML = ''; host.classList.add('xthost'); host.dataset.xt = k;
  const NEW = { _new: true }; const COLS = d.cols.map(c => ({ ...c })); const c0 = COLS.find(c => !c.ro);
  const sheet = new XtSheet(host, {
    name: d.tab, fmtName: d.fmt, hbar: true,
    title: () => `<span class="sytt">${esc(d.ttl)}</span> ${xtBtns(k)}
      <span class="sub syhint">👉 wpis w ostatnim wierszu (＋) dodaje wiersz · Ctrl+Del usuwa · Ctrl+Z cofa${k === 't' ? ' · jeden wiersz = jedna taśma' : ''}</span>`,
    rows: () => XT._noNew ? xtList(k) : [...xtList(k), NEW], cols: () => COLS,
    rowCls: r => 'xtr' + (r._new ? ' newrow' : ''),
    readonly: (r, c) => !!c.ro,
    cell: (r, c, ri) => {
      if (c.ro) return { text: r._new ? '' : String(xtList(k).indexOf(r) + 1 || ri + 1), raw: '' };
      if (r._new) return { text: c === c0 ? '+' : '', raw: '', cls: 'muted' };
      return { text: r[c.k] ?? '' };
    },
    setVal: (r, c, v) => { if (c.ro) return; r[c.k] = String(v ?? '').replace(/[ \t]+/g, ' ').trim(); if (c.k === 'data' || c.k === 'godz') { const L = xtList(k); const R = recOrder(L, x => recDateKey(x.data), x => x.godz); if (R.some((x, i) => x !== L[i])) { L.length = 0; L.push(...R); } } },
    newRow: () => { const r = xtBlank(k); xtList(k).push(r); return r; },
    resolve: r => (r && r.id && xtList(k).find(x => x.id === r.id)) || r,
    dropRow: r => { xtSet(k, xtList(k).filter(x => x !== r && x.id !== r.id)); },
    reAddRow: r => { if (!xtList(k).some(x => x === r || x.id === r.id)) xtList(k).push(r); },
    delRow: async r => { if (!r || r._new) return; if (!(await uiConfirm(`Usunąć wiersz ${xtList(k).indexOf(r) + 1}? Ctrl+Z cofa.`))) return; const id = r.id; xtStruct(k, d.tab + ': usunięcie wiersza', () => { xtSet(k, xtList(k).filter(x => x.id !== id)); }); },
    ctxExtra: s => [{ sep: 1 },
      { t: 'Wstaw wiersz poniżej', k: 'Ctrl+Shift++', f: () => xtInsert(k, s) },
      { t: 'Usuń wiersz', k: 'Ctrl+Del', f: () => s.cfg.delRow(s.rows[s.sel.r]) }, { sep: 1 },
      { t: k === 't' ? '🖨 Drukuj taśmy (1 / 4 / 6 na kartce)…' : '🖨 Drukuj', k: 'Ctrl+P', f: () => xtPrint(k) },
      { t: '⬇ Pobierz PDF / Excel…', k: '', f: () => xtDlDialog(k) }],
  });
  if (c0 !== COLS[0] && sheet.sel.c === 0) { sheet.sel.c = sheet.sel.ac = COLS.indexOf(c0); sheet.paint(); }
  VR._xtSheet = sheet; sheet.wrap.focus({ preventScroll: true }); return sheet;
}
document.addEventListener('mousedown', e => {
  const b = e.target.closest && e.target.closest('[data-act^="xt-"]'); if (!b) return; const key = curTabKey(); if (!xtIs(key)) return;
  e.preventDefault(); e.stopImmediatePropagation(); const k = key[0], a = b.dataset.act;
  if (a === 'xt-ewg') { if (typeof ewgSetup === 'function') ewgSetup(); return; } /* 10.72 (dyspozytor 25.12.2026: „klikam Z Google – nie działa”): ten ogólny przechwytywacz przycisków xt-* zjadał kliknięcie „🔗 Z Google” – teraz je przekazuje. Nie usuwać. */
  if (a === 'xt-ewimp') ewImportPick(); else if (a === 'xt-add') xtInsert(k, VR._xtSheet); else if (a === 'xt-dl') xtDlDialog(k); else if (a === 'xt-print') xtPrint(k);
}, true);
document.addEventListener('keydown', e => { if ((e.ctrlKey || e.metaKey) && !e.altKey && !e.shiftKey && e.key.toLowerCase() === 'p' && S.view === 'grid' && xtIs(curTabKey()) && !document.querySelector('.uiov')) { e.preventDefault(); e.stopPropagation(); xtPrint(curTabKey()[0]); } }, true);
/* zakładki: po PARAMETRACH TABORU w każdym miesiącu; renderowanie; usuwanie = ukrycie w tym miesiącu (jak OZNACZENIA SA) */
(function () {
  const _all = sheetTabsAll; sheetTabsAll = function () {
    const tabs = _all.apply(this, arguments); try { const hid = new Set(S.hidTabs || []);
      for (const m of [...months()].reverse()) { let i = -1; tabs.forEach((t, j) => { if (monthOfKey(t.key) === m) i = j; }); const add = Object.entries(XT).map(([k, d]) => ({ key: k + ':' + m, t: d.tab, title: d.tip, kind: 'ozn' })).filter(t => !hid.has(t.key)); if (i < 0) tabs.push(...add); else tabs.splice(i + 1, 0, ...add); }
    } catch (e) { } return tabs; };
  const _rs = renderSheet; renderSheet = function () { const hs = $('#sheethost'); if (hs) { hs.classList.remove('xthost'); delete hs.dataset.xt; } return _rs.apply(this, arguments); };
  const _pk = renderPkphSheet; renderPkphSheet = function () { const k = curTabKey(); if (xtIs(k)) return xtRender(k); return _pk.apply(this, arguments); };
  const _del = tabDelete; tabDelete = function (key) { if (!xtIs(key)) return _del.apply(this, arguments); if (typeof LIVE !== 'undefined' && LIVE.mode === 'view') { liveRoWarn(); return; } const name = XT[key[0]].tab;
    uiConfirm(`Ukryć zakładkę „${name}” w tym miesiącu?\nTabela zostaje (w innych miesiącach dalej jest). Przywrócisz: prawy przycisk na zakładce → ↺ Przywróć albo Ctrl+Z.`).then(ok => { if (!ok) return; const all = sheetTabs(); const i = all.findIndex(x => x.key === key); const nx = all[i - 1] || all[i + 1];
      tabUndoable('Ukrycie zakładki ' + name, () => { S.hidTabs = [...new Set([...(S.hidTabs || []), key])]; S.tab = nx && nx.key !== key ? nx.key : 'p:' + S.cur; if (S.tab.startsWith('p:')) S.cur = S.tab.slice(2); }, () => { renderAll(); if (S.view === 'grid') openTab(S.tab); });
      toast(`Ukryto zakładkę ${name} (Ctrl+Z przywraca)`, 'warn'); }); };
  const _tm = tabMenu; tabMenu = function (e, key) { const m = monthOfKey(key); const hidM = (S.hidTabs || []).filter(k => monthOfKey(k) === m); const sc = showContext;
    showContext = function (x, y, items) { showContext = sc; try { let j = 0; for (const it of items) if (it && typeof it.t === 'string' && it.t.startsWith('↺ Przywróć')) { const hk = hidM[j++]; if (hk && xtIs(hk)) it.t = '↺ Przywróć ' + XT[hk[0]].tab + ' ' + monName(hk.slice(2)); } } catch (e2) { } return sc.apply(this, arguments); };
    try { return _tm.apply(this, arguments); } finally { showContext = sc; } };
})();
/* ---------- wydruk / PDF (te same mechanizmy co Sytuacja: wierne odwzorowanie arkusza) ---------- */
function xtTitleHtml(k) { return esc(XT[k].ttl); }
function xtDocName(k) { return `${XT[k].doc} ${monTxt(k === 'n' ? xtMonth(k) : (monthOfKey(curTabKey()) || curMonth()))}`; }
function xtSnapHtml(k) {
  const d = XT[k]; if (curTabKey()[0] !== k || !xtIs(curTabKey())) openTab(k + ':' + (monthOfKey(curTabKey()) || curMonth()));
  const sh = VR._xtSheet; if (!sh || !sh.wrap || !sh.wrap.isConnected) return null;
  let html = null; XT._noNew = 1; try { sh.render(); html = ssPrintSnapshot(sh, xtTitleHtml(k), xtDocName(k), ''); } finally { XT._noNew = 0; try { sh.render(); } catch (e) { } } if (!html) return null; /* bez wiersza „+” na wydruku */
  html = html.replace(',SY=0,', ',SY=1,').replace('</style>', "h1,th,td,td *,.foot{font-family:Calibri,Carlito,'Segoe UI',Arial,sans-serif!important}h1{background:#e2efda;border:2px solid #a9d08e;border-radius:2mm;padding:.8mm 0;color:#006600}</style>");
  if (d.land) html = html.replace('size:A4 portrait', 'size:A4 landscape').replace('#pg{width:196mm', '#pg{width:283mm').replace(/279\*MM/g, '192*MM').replace(/283\*MM/g, '196*MM').replace(/K=([\d.]+)/, (_, x) => 'K=' + (x * 278 / 191).toFixed(5));
  return html;
}
function xtPrintFrame(html, land, what) {
  const fr = document.createElement('iframe'); fr.setAttribute('aria-hidden', 'true'); fr.style.cssText = `position:fixed;right:0;bottom:0;width:${land ? 1123 : 794}px;height:${land ? 794 : 1123}px;border:0;opacity:0;pointer-events:none;z-index:-1`;
  fr.className = 'xtprnfr'; fr.dataset.land = land ? '1' : '0'; document.body.append(fr); const doc = fr.contentDocument; doc.open(); doc.write(html); doc.close();
  const go = () => {
    try {
      const back = () => { const sh = SimpleSheet.active; if (document.activeElement === fr || document.activeElement === document.body || !document.activeElement) { if (sh && sh.wrap && sh.wrap.isConnected) sh.wrap.focus({ preventScroll: true }); else if (typeof refocus === 'function') refocus(); } };
      try { fr.contentWindow.addEventListener('afterprint', () => setTimeout(() => { back(); fr.remove(); }, 50)); } catch (e) { }
      fr.contentWindow.focus(); fr.contentWindow.print(); setTimeout(back, 0);
    } catch (e) { toast('Drukowanie zablokowane w tym oknie – użyj „⬇ Pobierz PDF” i drukuj z PDF', 'warn'); }
    setTimeout(() => { if (fr.isConnected) fr.remove(); }, 60000);
  };
  setTimeout(go, 120); if (typeof logChange === 'function') logChange('Druk: ' + what);
}
function xtPrint(k) {
  if (k === 't') { xtTasDialog('print'); return; }
  let html = null; try { html = xtSnapHtml(k); } catch (e) { html = null; }
  if (!html) { toast('Nie udało się przygotować wydruku', 'warn'); return; }
  xtPrintFrame(html, XT[k].land, XT[k].tab);
}
/* strona A4 (pionowo albo poziomo) → obraz – jak a4PageJpeg w Sytuacji */
async function xtPageImg(html, land, scale) {
  const W = land ? 1123 : 794, H = land ? 794 : 1123;
  const fr = document.createElement('iframe'); fr.setAttribute('aria-hidden', 'true');
  fr.style.cssText = `position:fixed;left:-3000px;top:0;width:${W}px;height:${H}px;border:0;opacity:0;pointer-events:none`;
  document.body.append(fr);
  try {
    const doc = fr.contentDocument; doc.open(); doc.write(html.replace('<body>', `<body style="padding:7mm;width:${land ? 297 : 210}mm;height:${land ? 210 : 297}mm;overflow:hidden">`)); doc.close();
    await new Promise(r => setTimeout(r, 60)); try { await doc.fonts.ready; } catch (e) { }
    try { fr.contentWindow.dispatchEvent(new Event('beforeprint')); } catch (e) { }
    for (const sc of doc.querySelectorAll('script')) sc.remove();
    const xml = new XMLSerializer().serializeToString(doc.documentElement);
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}"><foreignObject x="0" y="0" width="${W}" height="${H}">${xml}</foreignObject></svg>`;
    const img = new Image(); img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg); await img.decode();
    const c = document.createElement('canvas'); c.width = Math.round(W * scale); c.height = Math.round(H * scale);
    const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(img, 0, 0, c.width, c.height);
    try { const ix = await pdfIndexed(x.getImageData(0, 0, c.width, c.height)); if (ix) return { ...ix, land }; } catch (e) { }
    const blob = await new Promise(r => c.toBlob(r, 'image/jpeg', 0.85));
    return { bytes: new Uint8Array(await blob.arrayBuffer()), w: c.width, h: c.height, land };
  } finally { fr.remove(); }
}
/* PDF jak pdfFromJpegs, ale strona może być A4 poziomo */
function xtPdfBlob(pages, title) {
  const enc = new TextEncoder(); const parts = []; let len = 0; const off = [];
  const put = x => { const b = typeof x === 'string' ? enc.encode(x) : x; parts.push(b); len += b.length; };
  const obj = (n, body) => { off[n] = len; put(`${n} 0 obj\n`); for (const b of [].concat(body)) put(b); put('\nendobj\n'); };
  put('%PDF-1.4\n'); put(new Uint8Array([37, 226, 227, 207, 211, 10]));
  const N = pages.length, kids = pages.map((_, i) => `${3 + i * 3} 0 R`).join(' ');
  obj(1, `<< /Type /Catalog /Pages 2 0 R >>`); obj(2, `<< /Type /Pages /Kids [${kids}] /Count ${N} >>`);
  pages.forEach((p, i) => { const pn = 3 + i * 3, cn = pn + 1, im = pn + 2; const PW = p.land ? '841.89' : '595.28', PH = p.land ? '595.28' : '841.89'; const cs = `q ${PW} 0 0 ${PH} 0 0 cm /Im0 Do Q`;
    obj(pn, `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${PW} ${PH}] /Resources << /XObject << /Im0 ${im} 0 R >> >> /Contents ${cn} 0 R >>`);
    obj(cn, [`<< /Length ${cs.length} >>\nstream\n`, cs, '\nendstream']);
    const hex = p.idx ? Array.from(p.pal, v => v.toString(16).padStart(2, '0')).join('') : '';
    obj(im, [p.idx ? `<< /Type /XObject /Subtype /Image /Width ${p.w} /Height ${p.h} /ColorSpace [/Indexed /DeviceRGB ${p.pal.length / 3 - 1} <${hex}>] /BitsPerComponent 8 /Filter /FlateDecode /DecodeParms << /Predictor 15 /Colors 1 /BitsPerComponent 8 /Columns ${p.w} >> /Length ${p.bytes.length} >>\nstream\n`
      : `<< /Type /XObject /Subtype /Image /Width ${p.w} /Height ${p.h} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${p.bytes.length} >>\nstream\n`, p.bytes, '\nendstream']); });
  const info = 3 + N * 3; const tt = plAscii(String(title || '')).replace(/[()\\]/g, '').replace(/[^\x20-\x7e]/g, '');
  obj(info, `<< /Title (${tt}) /Producer (Dyspozytor Trakcji PRS Gdynia) >>`);
  const xref = len; let x = `xref\n0 ${info + 1}\n0000000000 65535 f \n`; for (let n = 1; n <= info; n++) x += String(off[n]).padStart(10, '0') + ' 00000 n \n';
  put(x + `trailer\n<< /Size ${info + 1} /Root 1 0 R /Info ${info} 0 R >>\nstartxref\n${xref}\n%%EOF\n`);
  return new Blob(parts, { type: 'application/pdf' });
}
async function xtPdf(k, opt) {
  const name = xtDocName(k); let pages = [];
  try {
    if (k === 't') { const o = opt || {}; const pg = xtTasPages(xtTasRecs(o.what), o.per); for (const html of pg.pages) pages.push(await xtPageImg(html, pg.land, 2.2)); }
    else { const html = xtSnapHtml(k); if (!html) throw new Error('brak arkusza'); pages.push(await xtPageImg(html, XT[k].land, 2.2)); }
  } catch (e) { toast('Nie udało się utworzyć PDF: ' + (e && e.message || e) + ' – użyj „🖨 Drukuj” → Zapisz jako PDF', 'err'); return null; }
  const blob = xtPdfBlob(pages, name); XT._lastPdf = { pages: pages.length, land: pages.map(p => !!p.land), size: blob.size };
  const ok = await saveBlob(dlName(name, 'pdf'), blob);
  if (ok) { toast(`Zapisano PDF (${pages.length} str. A4 ${pages[0] && pages[0].land ? 'poziomo' : 'pionowo'})`, 'ok'); if (typeof logChange === 'function') logChange('PDF: ' + name); }
  return blob;
}
/* ---------- Excel 1:1 jak oryginalne pliki (kolumny, scalenia, czcionki, szare nagłówki, ramki, ustawienie strony) ---------- */
function xtXlBook(k) {
  const wb = new ExcelJS.Workbook(); wb.creator = 'Dyspozytor Trakcji PRS Gdynia'; wb.created = new Date();
  const T = { style: 'thin' }, M = { style: 'medium' }, GR = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFD9D9D9' } };
  const num = v => /^\d{1,9}$/.test(String(v || '')) ? +v : (v || null);
  const rows = xtList(k);
  if (k === 'e') {
    const ws = wb.addWorksheet('Arkusz1'); [7.63, 11.63, 11.63, 11.63, 11.63, 10.63, 10.63, 11.63, 11.63].forEach((w, i) => ws.getColumn(i + 1).width = w);
    const box = c => { c.border = { top: T, left: T, bottom: T, right: T }; };
    ws.mergeCells('B1:I1'); const t = ws.getCell('B1'); t.value = 'ZMIANA PARAMETRÓW NA EZT'; t.font = { name: 'Calibri', size: 16, bold: true }; t.alignment = { horizontal: 'center', vertical: 'middle' };
    for (let c = 2; c <= 9; c++) { const x = ws.getCell(1, c); x.fill = GR; box(x); } ws.getRow(1).height = 24.95;
    const HD = [[2, 2, 'DATA', 18], [3, 3, 'NR POCIĄGU', 17], [4, 4, 'POJAZD PIERWOTNY', 17], [5, 5, 'POJAZD PO ZMIANIE', 17], [6, 7, 'PRZYCZYNA', 18], [8, 8, 'NAZWISKO DYSPOZYTORA PRDT', 14], [9, 9, 'NAZWISKO DYSPOZYTORA PRD', 14]];
    for (const [a, b, txt, sz] of HD) { ws.mergeCells(2, a, 4, b); const x = ws.getCell(2, a); x.value = txt; x.font = { name: 'Calibri', size: sz, bold: true }; x.alignment = { horizontal: 'center', vertical: 'middle', wrapText: true }; for (let r = 2; r <= 4; r++) for (let c = a; c <= b; c++) { const y = ws.getCell(r, c); y.fill = GR; box(y); } }
    for (let r = 2; r <= 4; r++) ws.getRow(r).height = 20.1;
    rows.forEach((o, i) => { const r = 5 + i; ws.mergeCells(r, 6, r, 7); const V = [o.data, o.poc, num(o.pp), num(o.pz), o.prz, null, o.dprdt, o.dprd];
      V.forEach((v, j) => { const x = ws.getCell(r, 2 + j); if (j !== 5) x.value = v || null; x.font = { name: 'Calibri', size: 16 }; x.alignment = { vertical: 'middle', wrapText: j === 4 }; box(x); }); ws.getRow(r).height = 24.95; });
    ws.pageSetup = { paperSize: 9, orientation: 'portrait', fitToPage: true, fitToWidth: 1, fitToHeight: 1, margins: { left: 0, right: 0, top: 0, bottom: 0, header: 0, footer: 0 } };
  } else if (k === 'g') {
    const ws = wb.addWorksheet('Arkusz1'); [12.71, 12.71, 12.71, 9.71, 9.71, 12.71, 17.71, 9.14, 6, 9.14, 9.14, 9.14, 35.71, 9.14, 5.57, 9.14, 5.43].forEach((w, i) => ws.getColumn(i + 1).width = w);
    const GP = [[1, 1], [2, 2], [3, 3], [4, 5], [6, 6], [7, 7], [8, 9], [10, 13], [14, 15], [16, 17]]; const KS = XT.g.cols.map(c => c.k);
    const HD = [[1, 1, 'Data'], [2, 2, 'Godzina'], [3, 3, 'Nr Polecenia'], [4, 5, 'Imię i nazwisko maszynisty'], [6, 6, 'Numer pociągu'], [7, 7, 'Czas przekroczenia'], [8, 9, 'Nazwa stacji'], [10, 13, 'Przyczyna wydania polecenia'], [14, 17, 'Podpis']];
    const last = 3 + rows.length * 3;
    const bd = (r, c) => ({ top: r === 1 ? M : T, bottom: r === last ? M : T, left: c === 1 ? M : T, right: c === 17 ? M : T });
    for (const [a, b, txt] of HD) { ws.mergeCells(1, a, 3, b); const x = ws.getCell(1, a); x.value = txt; x.font = { name: 'Arial', size: 13, bold: true }; x.alignment = { horizontal: 'center', vertical: 'middle', wrapText: true }; for (let r = 1; r <= 3; r++) for (let c = a; c <= b; c++) { const y = ws.getCell(r, c); y.fill = GR; y.border = bd(r, c); } }
    rows.forEach((o, i) => { const r0 = 4 + i * 3; GP.forEach(([a, b], j) => { ws.mergeCells(r0, a, r0 + 2, b); const x = ws.getCell(r0, a); x.value = num(o[KS[j]]) ?? null; x.font = { name: 'Calibri', size: 11 }; x.alignment = { horizontal: 'center', vertical: 'middle', wrapText: true }; for (let r = r0; r <= r0 + 2; r++) for (let c = a; c <= b; c++) ws.getCell(r, c).border = bd(r, c); }); });
    ws.pageSetup = { paperSize: 9, orientation: 'landscape', fitToPage: true, fitToWidth: 1, fitToHeight: 0, horizontalCentered: true, margins: { left: 0.7, right: 0.7, top: 0.75, bottom: 0.75, header: 0.3, footer: 0.3 } };
  } else {
    const ws = wb.addWorksheet('Taśmy'); const C = XT.t.cols; [6, 22, 30, 20, 16, 32, 18].forEach((w, i) => ws.getColumn(i + 1).width = w);
    ws.mergeCells(1, 1, 1, C.length); const t = ws.getCell(1, 1); t.value = 'POLREGIO Sp. z o.o. POMORSKI ZAKŁAD W GDYNI – TAŚMY PRĘDKOŚCIOMIERZY'; t.font = { name: 'Calibri', size: 14, bold: true, color: { argb: 'FF006600' } }; t.alignment = { horizontal: 'center', vertical: 'middle' }; t.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFE2EFDA' } }; ws.getRow(1).height = 26;
    C.forEach((c, i) => { const x = ws.getCell(2, i + 1); x.value = c.t.replace(/<br>/g, ' '); x.font = { name: 'Calibri', size: 11, bold: true }; x.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFE2EFDA' } }; x.alignment = { horizontal: 'center', vertical: 'middle', wrapText: true }; x.border = { top: M, left: T, bottom: T, right: T }; }); ws.getRow(2).height = 32;
    rows.forEach((o, i) => { C.forEach((c, j) => { const x = ws.getCell(3 + i, j + 1); x.value = c.ro ? i + 1 : (o[c.k] || null); x.font = { name: 'Calibri', size: 12 }; x.alignment = { horizontal: 'center', vertical: 'middle', wrapText: true }; x.border = { top: T, left: T, bottom: T, right: T }; }); ws.getRow(3 + i).height = 22; });
    ws.pageSetup = { paperSize: 9, orientation: 'landscape', fitToPage: true, fitToWidth: 1, fitToHeight: 0, horizontalCentered: true, margins: { left: 0.3, right: 0.3, top: 0.4, bottom: 0.4, header: 0.2, footer: 0.2 } };
  }
  return wb;
}
async function xtExcel(k) {
  if (!window.ExcelJS) { toast('Brak biblioteki ExcelJS', 'err'); return null; }
  const wb = xtXlBook(k); if (typeof pgXlAdd === 'function') { const ck = curTabKey(); await pgXlAdd(wb, wb.worksheets[0], xtIs(ck) && ck[0] === k ? ck : k + ':' + (monthOfKey(ck) || curMonth())); } try { await xlWmAll(wb); } catch (e) { }
  const buf = await wb.xlsx.writeBuffer(); const name = xtDocName(k);
  const ok = await saveBlob(dlName(name, 'xlsx'), new Blob([buf], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }));
  if (ok) { toast('Zapisano do Excela: ' + name, 'ok'); if (typeof logChange === 'function') logChange('Excel: ' + name); }
  return buf;
}
/* okno „Pobierz” – jak w Sytuacji (Zapisz jako → pulpit / folder) */
function xtDlDialog(k) {
  if (k === 't') { xtTasDialog('dl'); return; }
  const d = XT[k]; const prevFocus = document.activeElement; let ov; const name = xtDocName(k);
  const close = () => { ov.remove(); try { prevFocus && prevFocus.focus({ preventScroll: true }); } catch (e) { } };
  const B = (t, sub, f, file) => h('button', { class: 'btn sydlb', onclick: async () => { close(); if (file) { const tg = await pickSaveTarget(file); if (tg === 'cancel') return; if (tg) tg.__for = file; SAVE_TARGET = tg; } try { await f(); } finally { const left = SAVE_TARGET; SAVE_TARGET = null; if (left && left.__for) await saveTargetLeft(left, left.__for); } } }, h('b', {}, t), h('small', {}, sub));
  const box = h('div', { class: 'uidlg sydlg', tabindex: '-1' },
    h('div', { class: 'uimsg' }, h('b', {}, 'Pobierz – ' + d.tab), h('div', { class: 'sub' }, typeof window.showSaveFilePicker === 'function' && !(typeof hasPlatform === 'function' && hasPlatform()) ? 'Po kliknięciu otworzy się okno „Zapisz jako” – wybierz miejsce: pulpit albo dowolny folder na komputerze.' : 'Plik zapisze się w folderze Pobrane.')),
    h('div', { class: 'sydlgrid' },
      B('📄 PDF', `${d.tab} · 1 strona A4 ${d.land ? 'poziomo' : 'pionowo'}`, () => xtPdf(k), dlName(name, 'pdf')),
      B('📊 Excel', `${d.tab} · układ jak w oryginalnym pliku, druk A4 ${d.land ? 'poziomo' : 'pionowo'}`, () => xtExcel(k), dlName(name, 'xlsx'))),
    h('div', { class: 'uibtn' }, h('button', { class: 'btn', onclick: close }, 'Anuluj')));
  ov = h('div', { class: 'uiov' }, box);
  ov.addEventListener('keydown', e => { e.stopPropagation(); if (e.key === 'Escape') { e.preventDefault(); close(); } });
  ov.addEventListener('mousedown', e => { if (e.target === ov) close(); });
  document.body.append(ov); setTimeout(() => { const f = box.querySelector('.sydlb'); f && f.focus(); }, 0);
}
/* ---------- TAŚMY PRĘDKOŚCIOMIERZY: formularz 1:1 jak w PDF, 1 / 4 / 6 na kartce A4 ---------- */
function xtTasRecs(what) {
  const L = xtList('t');
  if (what === 'blank') return [];
  if (what === 'sel') { const sh = VR._xtSheet; if (sh && sh.wrap && sh.wrap.isConnected && curTabKey()[0] === 't') { const { r0, r1 } = sh.rect(); const R = sh.rows.slice(r0, r1 + 1).filter(r => !r._new); if (R.length) return R; } }
  return L.slice();
}
function xtTasPages(recs, per) {
  per = [1, 4, 6].includes(+per) ? +per : 6; const land = per !== 6, cols = per === 1 ? 1 : 2, rows = per === 1 ? 1 : per / 2;
  const IW = land ? 283 : 196, IH = land ? 196 : 283; const cw = IW / cols, ch = IH / rows; /* kartka A4 bez marginesów 7 mm */
  const v = (r, k) => r && r[k] ? `<span class="tv">${esc(r[k])}</span>` : '';
  const fld = (r, k, l, x) => `<div class="fd" style="left:${x}%"><div class="dl">${v(r, k)}</div><div class="lb">${l}</div></div>`;
  const form = r => `<div class="f"><div class="hd">POLREGIO Sp. z o.o.<br>POMORSKI ZAKŁAD W GDYNI</div>
<div class="rw" style="top:22cqh">${fld(r, 'ser', 'SERIA I NR. POJ.', 6)}${fld(r, 'masz', 'NAZWISKO I IMIĘ MASZYNISTY', 36)}${fld(r, 'karta', 'NUMER KARTY PRACY', 66.5)}</div>
<div class="rw" style="top:41cqh">${fld(r, 'data', 'DATA', 6)}${fld(r, 'poc', 'NR. POC. – STACJA I REJ. MAN.', 36)}${fld(r, 'ark', 'NR. W KS. ARCH.', 66.5)}</div>
<div class="ft">Tu rozpocząć owijanie taśmy</div></div>`;
  const list = recs.length ? recs.slice() : [null]; const n = Math.ceil(list.length / per) * per; while (list.length < n) list.push(null); /* niepełna kartka – reszta to puste formularze */
  const css = `@page{size:A4 ${land ? 'landscape' : 'portrait'};margin:7mm}*{box-sizing:border-box;-webkit-print-color-adjust:exact;print-color-adjust:exact}html,body{margin:0;padding:0;background:#fff}
.pg{width:${IW}mm;height:${IH}mm;display:grid;grid-template-columns:repeat(${cols},${cw}mm);grid-template-rows:repeat(${rows},${ch}mm);overflow:hidden;break-after:page;page-break-after:always}.pg:last-child{break-after:auto;page-break-after:auto}
.f{position:relative;width:${cw}mm;height:${ch}mm;container-type:size;outline:.25mm dashed #b5b5b5;outline-offset:-.15mm;overflow:hidden;color:#000;font-family:Calibri,Carlito,'Segoe UI',Arial,sans-serif}
.hd{position:absolute;left:0;right:0;top:4cqh;text-align:center;font-family:Arial,'Liberation Sans',Helvetica,sans-serif;font-weight:900;font-size:min(3.4cqw,6cqh);line-height:1.08}
.rw{position:absolute;left:0;right:0;height:14cqh}.fd{position:absolute;top:0;width:28%;text-align:center}
.dl{height:min(5.4cqw,8.5cqh);border-bottom:min(.32cqw,.55cqh) dotted #000;margin:0 4%;display:flex;align-items:flex-end;justify-content:center;overflow:hidden;padding-bottom:min(.5cqw,.9cqh)}
.tv{font-size:min(2.6cqw,4.6cqh);font-weight:700;line-height:1.05;white-space:nowrap}
.lb{margin-top:min(2.2cqw,3.9cqh);font-size:min(1.95cqw,3.5cqh);white-space:nowrap;letter-spacing:-.01em}
.ft{position:absolute;left:0;right:0;top:61cqh;text-align:center;font-size:min(2.3cqw,4.1cqh)}`;
  const pages = []; for (let i = 0; i < list.length; i += per) pages.push(`<!DOCTYPE html><html lang="pl"><head><meta charset="utf-8"><title>Taśmy prędkościomierzy</title><style>${css}</style></head><body><div class="pg">${list.slice(i, i + per).map(form).join('')}</div></body></html>`);
  const all = `<!DOCTYPE html><html lang="pl"><head><meta charset="utf-8"><title>${esc(xtDocName('t'))}</title><style>${css}</style></head><body>${pages.map(p => p.slice(p.indexOf('<div class="pg">'), p.lastIndexOf('</body>'))).join('')}</body></html>`;
  return { pages, all, land, per, n: list.length };
}
function xtTasDialog(mode) {
  const prevFocus = document.activeElement; let ov; const L = xtList('t'); S.settings = S.settings || {};
  let per = [1, 4, 6].includes(+S.settings.tasPer) ? +S.settings.tasPer : 6, what = 'all';
  const sh = VR._xtSheet; const nSel = sh && sh.wrap && sh.wrap.isConnected ? (r => sh.rows.slice(r.r0, r.r1 + 1).filter(x => !x._new).length)(sh.rect()) : 0;
  const close = () => { ov.remove(); try { prevFocus && prevFocus.focus({ preventScroll: true }); } catch (e) { } };
  const opt = (name, val, txt, on, f) => h('label', { class: 'xtopt', style: 'display:block;margin:3px 0;cursor:pointer' }, h('input', { type: 'radio', name, value: String(val), checked: on ? true : null, onchange: f }), ' ', txt);
  const box = h('div', { class: 'uidlg sydlg xttas', tabindex: '-1' },
    h('div', { class: 'uimsg' }, h('b', {}, mode === 'dl' ? 'Pobierz taśmy prędkościomierzy' : 'Drukuj taśmy prędkościomierzy'), h('div', { class: 'sub' }, 'Formularz jak w PDF „Taśmy”: POLREGIO – Pomorski Zakład w Gdyni. Jeden wiersz tabeli = jedna taśma. Linie przerywane – do cięcia.')),
    h('div', { style: 'display:flex;gap:28px;flex-wrap:wrap;margin:10px 0 4px' },
      h('div', {}, h('b', {}, 'Ile na jednej kartce A4:'),
        opt('xtper', 1, '1 (A4 poziomo)', per === 1, () => { per = 1; }), opt('xtper', 4, '4 (A4 poziomo, 2 × 2)', per === 4, () => { per = 4; }), opt('xtper', 6, '6 (A4 pionowo, 2 × 3)', per === 6, () => { per = 6; })),
      h('div', {}, h('b', {}, 'Co drukować:'),
        opt('xtwh', 'all', `wszystkie wiersze tabeli (${L.length})`, true, () => { what = 'all'; }),
        opt('xtwh', 'sel', `zaznaczone wiersze (${nSel})`, false, () => { what = 'sel'; }),
        opt('xtwh', 'blank', 'puste formularze – jedna kartka', false, () => { what = 'blank'; }))),
    h('div', { class: 'uibtn' },
      h('button', { class: 'btn pri', 'data-xt': 'print', onclick: () => { S.settings.tasPer = per; save(); close(); xtTasPrint({ per, what }); } }, '🖨 Drukuj'),
      h('button', { class: 'btn', 'data-xt': 'pdf', onclick: async () => { S.settings.tasPer = per; save(); close(); const file = dlName(xtDocName('t'), 'pdf'); const tg = await pickSaveTarget(file); if (tg === 'cancel') return; if (tg) tg.__for = file; SAVE_TARGET = tg; try { await xtPdf('t', { per, what }); } finally { const left = SAVE_TARGET; SAVE_TARGET = null; if (left && left.__for) await saveTargetLeft(left, left.__for); } } }, '📄 Zapisz PDF'),
      h('button', { class: 'btn', 'data-xt': 'xls', onclick: async () => { close(); const file = dlName(xtDocName('t'), 'xlsx'); const tg = await pickSaveTarget(file); if (tg === 'cancel') return; if (tg) tg.__for = file; SAVE_TARGET = tg; try { await xtExcel('t'); } finally { const left = SAVE_TARGET; SAVE_TARGET = null; if (left && left.__for) await saveTargetLeft(left, left.__for); } } }, '📊 Excel (tabela)'),
      h('button', { class: 'btn', onclick: close }, 'Anuluj')));
  ov = h('div', { class: 'uiov' }, box);
  ov.addEventListener('keydown', e => { e.stopPropagation(); if (e.key === 'Escape') { e.preventDefault(); close(); } });
  ov.addEventListener('mousedown', e => { if (e.target === ov) close(); });
  document.body.append(ov); setTimeout(() => { const f = box.querySelector('.uibtn .btn'); f && f.focus(); }, 0);
}
function xtTasPrint(o) { o = o || {}; const pg = xtTasPages(xtTasRecs(o.what), o.per); XT._lastTas = { per: pg.per, land: pg.land, pages: pg.pages.length, n: pg.n }; xtPrintFrame(pg.all, pg.land, `taśmy prędkościomierzy (${pg.n} szt., ${pg.per} na kartce)`); return pg; }

/* PK+PH: kolor wpisu przeglądu (tekst, bez tła) */
function pkColor(v, av) {
  { const m = /^\s*(P2|PU2)\s*[-–]?\s*(g\w*\.?|ch\w*\.?|c\.?)?\s*$/i.exec(String(v)); if (m) { const ch = m[2] ? /^c/i.test(m[2]) : av === 'CH'; /* samo P2 – miejsce wg lokalizacji pojazdu */ const col = ch ? '#a34100' : '#0d3c8c'; /* 10.18: zawsze „P2 - Gdynia” / „P2 - Chojnice” w barwach miejsca */ return `<b class="pkw pk2m" style="color:${col};white-space:nowrap">${esc(m[1].toUpperCase())}<span style="font-size:.7em;letter-spacing:-.2px"> - ${ch ? 'Chojnice' : 'Gdynia'}</span></b>`; } } // samo „P2” – bez dopisków miejsca // „P2 Gdynia” / „P2 Chojn.” – dwie linie, mieści się w kratce
  return String(v).toUpperCase().split(/(\+|\s+)/).map(t => { const u = t.toUpperCase(); const col = /^CH$/.test(u) ? '#d4001a' : /^(P1|PK|PM)$/.test(u) ? '#000' : /^PH$/.test(u) ? '#6d0019' : /^(P2|PU2)/.test(u) ? (av === 'CH' ? '#a34100' : '#0d3c8c') : ''; return col ? `<b class="pkw" style="color:${col}">${esc(t)}</b>` : esc(t); }).join(''); }

/* dwie przykładowe sytuacje do wyboru wydruku: A = wszystko na 1 kartce, B = hala (I–III rzut) na 2. kartce; cały tabor (też z Chojnic), wszystko wypełnione.
   Oznaczone _sample – nie są źródłem kopii nowego dnia ani podpowiedzi; usuwa się je przyciskiem „Usuń zakładkę”. */
function syMakeSample() {
  try {
    S.settings = S.settings || {}; if (S.settings.sySample4) return; if (todayIso() > '2026-12-31') { S.settings.sySample4 = 1; return; } /* nowa instalacja po grudniu 2026 – bez zmyślonych dni */ sytuInit(); S.fmt = S.fmt || {};
    if (sytuDays().some(d => S.sytu[d] && S.sytu[d]._sample)) { S.settings.sySample4 = 1; save(); return; } /* przykłady już są */
    const old = S.settings.sySampleDay; if (old && S.sytu[old]) { delete S.sytu[old]; for (const k of Object.keys(S.fmt)) if (k.startsWith(`s|SYTU ${old}|`)) delete S.fmt[k]; }
    delete S.settings.sySampleDay;
    const cand = []; for (let i = 0; i < 12; i++) cand.push(addDays('2026-12-11', i)); const days = cand.filter(d => !S.sytu[d]).slice(0, 2);
    const UW = ['NIESPRAWNE OGRZEWANIE CZŁON A, ZDEMONTOWANY MONITOR PODGLĄDU KABINA B DO NAPRAWY, USZKODZONA SZYBA CZOŁOWA KABINA A – WYMIANA PO P2, STUKI POD WÓZKIEM NAPĘDOWYM, NIESPRAWNA TOALETA',
      'USZKODZONY PANTOGRAF – JAZDA TYLKO NA JEDNYM, NIESPRAWNA KLIMATYZACJA CZŁON B', 'PK LEKKIE STUKI POD KABINĄ RA, WYCIEK OLEJU Z PRZEKŁADNI, NIESPRAWNY SYSTEM INFORMACJI PASAŻERSKIEJ, DRZWI NR 3 BLOKADA',
      '210 KM ODSTAWIĆ NA P2', 'WYMIANA WYCIERACZKI KABINA A, NIESPRAWNE OŚWIETLENIE PRZEDZIAŁU CZŁON B', 'PO MYCIU – GOTOWY DO PRACY, BRAK GAŚNICY W KABINIE B – UZUPEŁNIĆ',
      'ZDEMONTOWANY REJESTRATOR MONITORINGU, ZDEMONTOWANE TABLICE LCD W CZŁONIE C, NIESPRAWNA WINDA DLA NIEPEŁNOSPRAWNYCH, PISK HAMULCA WÓZEK 2'];
    const PR = ['55403', '55286', 'MYCIE OKRESOWE PO P2', '50673', '50691', 'REZERWA', '90404', 'USTERKA – DRZWI CZŁON B', 'POSTÓJ', '55405'];
    const HG = ['09:00', '10:30', '12:15', '13:45', '14:30', '15:15', '17:10', '18:00', '19:20', '20:40'];
    const HALA = ['EN57-1250 MYCIE OKRESOWE PO P2 – DO 14:00, POTEM ODSTAWIENIE NA TOR 5', 'SA136-015 WYMIANA ZESTAWÓW KOŁOWYCH – CZŁON B, ZAKOŃCZENIE OK. 22:00', 'EN57AP-1603 PRZEGLĄD PK – GOTOWY 18:15, PRÓBA HAMULCA'];
    days.forEach((day, di) => {
      const src = sytuPrev(day); S.sytu[day] = src ? JSON.parse(JSON.stringify(S.sytu[src])) : {}; const D = S.sytu[day]; delete D._auto; D._sample = 1; D._prn = di === 0 ? 'one' : 'split';
      if (src) for (const [k, v] of Object.entries(S.fmt)) if (k.startsWith(`s|SYTU ${src}|`)) S.fmt[`s|SYTU ${day}|` + k.slice(`s|SYTU ${src}|`.length)] = JSON.parse(JSON.stringify(v));
      D._x = S.fleet.filter(f => MECH.isCH(f.id, day)).map(f => f.id); /* cały tabor Gdyni – także pojazdy stojące w Chojnicach */
      const nd = n => { const x = addDays(day, n); return x.slice(8) + '.' + x.slice(5, 7) + '.' + x.slice(0, 4); }; let i = 0;
      for (const r of sytuRows(day)) {
        if (r.lbl) continue;
        if (r.hala) { D._hala = D._hala || {}; const k = `${r.hala}-${r.n}`; const o = D._hala[k] = D._hala[k] || {}; o.pr = HALA[(r.n - 1) % 3] + ` (${r.hala} RZUT)`; continue; }
        const o = D[r.id] = D[r.id] || {}; const km = typeof syKmCell === 'function' && syKmCell(day, r);
        if (!o.pd) o.pd = km ? String(800 + (i * 137) % 4200) : nd(1 + i % 5); if (!km && !o.pg) o.pg = HG[i % HG.length];
        if (!o.p2) o.p2 = nd(-(i % 6) - 2); if (!o.puc) o.puc = nd(-(i % 4) - 1); if (!o.pr) o.pr = PR[i % PR.length]; o.uw = UW[i % UW.length]; i++;
      }
    });
    S.settings.sySample1 = S.settings.sySample2 = S.settings.sySample3 = S.settings.sySample4 = 1; /* znacznik dopiero PO udanym dodaniu */
    save(); if (days.length) { if (typeof logChange === 'function') logChange('Przykładowe sytuacje do wyboru wydruku: ' + days.join(', ')); try { renderAll(); } catch (e) { } toast(`Dodano przykładowe SYTUACJE TABOROWE do wydruku: ${days.map((d, i) => sytuLabel(d) + (i ? ' (hala na 2. kartce)' : ' (wszystko na 1 kartce)')).join(' oraz ')} – zobacz w Sytuacji taborowej, grudzień`, 'ok'); }
  } catch (e) { console.warn('syMakeSample', e); }
}
/* 10.17: PK+PH – skrócony tekst (jedna linia) pokazuje całość po najechaniu myszą */
document.addEventListener('mouseover', e => { const td = e.target && e.target.closest && e.target.closest('tr.pkr > td:not(.dd)'); if (!td || td.title) return; if (td.scrollWidth > td.clientWidth + 1) td.title = td.textContent.replace(/\s+/g, ' ').trim(); }, true);

/* 10.17 – BEZBŁĘDNY MECHANIZM: grupy pojazdów w Sytuacji mają swój kolor. Pojazd bez własnego koloru (np. nowo dodany SA133-031)
   dostaje kolor swojej grupy – taki, jaki mają pozostałe pojazdy tej grupy w tym dniu (Twoje kolory), a gdy grupa nie ma jeszcze koloru – domyślny, inny dla każdej grupy.
   Własny kolor komórki zawsze wygrywa. Każdy dzień, miesiąc, rok; nowy pojazd serii bez grupy – kolor serii. */
const SY_GRP = [['SA133', 25, 28, '#e2efda'], ['SA133', 29, 31, '#deebf7'], ['SA136', 13, 19, '#ffffff'], ['SA136', 7, 9, '#fce4d6'], ['SA137', 1, 9, '#e4dfec'], ['SA138', 1, 999, '#ffe699']];
const SY_GRP_PAL = ['#e2efda', '#fce4d6', '#e4dfec', '#ddebf7', '#fff2cc', '#d9f2f2', '#f2dcdb', '#ededed'];
function syGrpOf(id) { const m = String(id || '').match(/^([A-Z]+\d+[A-Z]*)-0*(\d+)$/i); if (!m) return null; const ser = m[1].toUpperCase(), n = +m[2];
  for (let i = 0; i < SY_GRP.length; i++) { const g = SY_GRP[i]; if (g[0] === ser && n >= g[1] && n <= g[2]) return { key: i, ser, def: g[3], has: x => { const q = String(x).match(/^([A-Z]+\d+[A-Z]*)-0*(\d+)$/i); return !!q && q[1].toUpperCase() === ser && +q[2] >= g[1] && +q[2] <= g[2]; } }; }
  if (!SY_GRP.some(g => g[0] === ser)) return null; /* inne serie (EN57 itd.) – bez koloru grupy */
  let h = 0; for (const ch of ser) h = (h * 31 + ch.charCodeAt(0)) >>> 0; return { key: 'S' + ser, ser, def: SY_GRP_PAL[h % SY_GRP_PAL.length], has: x => { const q = String(x).match(/^([A-Z]+\d+[A-Z]*)-0*(\d+)$/i); return !!q && q[1].toUpperCase() === ser && !syGrpOf(x).key.toString().match(/^\d/); } }; }
let _syGrpC = { t: 0, m: new Map() };
function syGrpBg(day, id) { const g = syGrpOf(id); if (!g) return null; const now = Date.now(); if (now - _syGrpC.t > 400) _syGrpC = { t: now, m: new Map() };
  const ck = day + '|' + g.key; if (_syGrpC.m.has(ck)) return _syGrpC.m.get(ck);
  /* 10.38 – BEZBŁĘDNIE: jeden głos na pojazd (kolor jego Serii/Numeru/Lp, nie pojedynczej kratki), tylko pojazdy tej grupy widoczne w tym dniu; kolor obcej grupy (np. SA133-029…031) nigdy nie przechodzi na SA136-013…019 */
  const pre = 's|SYTU ' + day + '|', per = {}; for (const [k, v] of Object.entries(S.fmt || {})) { if (!k.startsWith(pre) || !v || !v.bg) continue; const [rid, col] = k.slice(pre.length).split('|'); if (!['ser', 'nr', 'lp'].includes(col)) continue; let vid = rid; try { const o = S.sytu[day] && S.sytu[day][rid]; if (o && o.ser && o.nr) vid = String(o.ser).trim() + '-' + String(o.nr).trim(); } catch (e) { } if (!g.has(vid)) continue; const bg = String(v.bg).toLowerCase(); if (bg === '#ffff00' || bg === '#bfbfbf') continue; (per[vid] = per[vid] || {})[bg] = ((per[vid] || {})[bg] || 0) + 1; }
  const votes = {}; for (const m of Object.values(per)) { const b = Object.entries(m).sort((a, b) => b[1] - a[1])[0][0]; votes[b] = (votes[b] || 0) + 1; }
  const ord = Object.entries(votes).sort((a, b) => b[1] - a[1]); const best = ord[0] && ord[0][1] >= 2 && (!ord[1] || ord[0][1] > ord[1][1]) ? ord[0] : null; /* min. 2 pojazdy grupy w tym kolorze – jeden pomalowany wiersz nie przefarbowuje innych */ const res = best ? best[0] : g.def; _syGrpC.m.set(ck, res); return res; }
function syVisId(day, row) { try { const o = S.sytu[day] && S.sytu[day][row.id]; if (o && o.ser && o.nr) { const v = String(o.ser).trim() + '-' + String(o.nr).trim().padStart(3, '0'); if (syGrpOf(v)) return v; } } catch (e) { } return row.id; }

/* =====================================================================
   10.44 MECHANIZM (19.12.2026): EWIDENCJA NAPRAW – plik od mistrzów (raz na rok, w pliku zakładki miesięcy STYCZEŃ…GRUDZIEŃ RRRR).
   Przycisk „📥 Wczytaj plik ewidencji” w zakładce EWIDENCJA NAPRAW (każdy miesiąc). Każdy arkusz miesiąca → S.ewid['RRRR-MM'] = wiersze 1:1
   (16 kolumn jak w pliku: Lp, mistrz/brygadzista, rok, miesiąc, dzień, godz. od/do, seria, numer, przebieg, miejsce, rodzaj czynności,
   prace dodatkowe, wyłączony, włączony, uwagi). Kolumny rozpoznawane po nagłówkach (inna kolejność też działa). Puste wiersze pomijane.
   Miesiąc już wczytany – zastąpienie tylko po potwierdzeniu; Ctrl+Z cofa całe wczytanie. Dane z pliku zostają u użytkownika (nie w kodzie).
   Później z tej ewidencji będą liczone km / przeglądy w PK+PH (opis od dyspozytora – w kolejnym kroku).
   ===================================================================== */
var EWV = null;
const EW_COLS = [
  { k: 'lp', t: 'Lp.', w: 60, cls: 'c', re: /^l\.?\s*p/ },
  { k: 'mi', t: 'Imię i nazwisko Mistrza<br>albo Brygadzisty', w: 190, cls: 'c', re: /nazwisk|mistrz|brygadz/ },
  { k: 'rok', t: 'Rok', w: 70, cls: 'c', re: /^rok/ },
  { k: 'mies', t: 'Miesiąc', w: 120, cls: 'c', re: /^miesi/ },
  { k: 'dz', t: 'Dzień', w: 60, cls: 'c', re: /^dzie/ },
  { k: 'g1', t: 'Godzina<br>rozpoczęcia prac', w: 110, cls: 'c', re: /rozpocz/ },
  { k: 'g2', t: 'Godzina<br>zakończenia prac', w: 110, cls: 'c', re: /zako[nń]cz/ },
  { k: 'ser', t: 'Seria<br>pojazdu', w: 90, cls: 'c', re: /seria/ },
  { k: 'nr', t: 'Numer<br>pojazdu', w: 100, cls: 'c', re: /numer|^nr/ },
  { k: 'km', t: 'Przebieg<br>pojazdu', w: 100, cls: 'c', re: /przebieg/ },
  { k: 'msc', t: 'Miejsce wykonania<br>czynności', w: 110, cls: 'c', re: /miejsce/ },
  { k: 'rodz', t: 'Rodzaj czynności<br>utrzymaniowej', w: 110, cls: 'c', re: /rodzaj/ },
  { k: 'prace', t: 'Wykonane prace dodatkowe', w: 300, cls: 'sywr', re: /prace dod|wykonane/ },
  { k: 'wyl', t: 'Czy pojazd został<br>wyłączony', w: 100, cls: 'c', re: /zosta[łl] wy[łl]/ },
  { k: 'wl', t: 'Czy pojazd został<br>włączony', w: 100, cls: 'c', re: /zosta[łl] w[łl][aą]cz/ },
  { k: 'uw', t: 'Uwagi eksploatacyjne', w: 260, cls: 'sywr', re: /uwagi/ }];
XT.n = { st: 'ewid', perM: 1, tab: 'EWIDENCJA NAPRAW', ttl: 'EWIDENCJA WYKONANYCH NAPRAW', fmt: 'EWID', doc: 'Ewidencja napraw', land: 1,
  tip: 'Ewidencja wykonanych napraw / czynności utrzymaniowych (plik od mistrzów, wczytywany raz na rok) – osobna tabela dla każdego miesiąca',
  cols: EW_COLS.map(({ re, ...c }) => c), seed: () => [],
  /* 10.44 MECHANIZM (19.12.2026): pusty miesiąc (przed wczytaniem pliku mistrzów) = 20 pustych wierszy, jak pusty arkusz w Excelu – wpisywanie, Wypełnij serią,
     Ctrl+Enter, Ctrl+1, schowek działają od razu (test agF „Excel 1:1 w każdej zakładce”). Puste wiersze NIE liczą się jako dane: wczytanie pliku nie pyta „zastąpić?”,
     lista miesięcy ich nie pokazuje. Wczytanie pliku zastępuje miesiąc 1:1. Nie zmieniać na [] bez poprawienia testów agF. */
  seedM: () => Array.from({ length: 20 }, () => ({})) };
function ewHasData(L) { return Array.isArray(L) && L.some(r => r && Object.entries(r).some(([k, v]) => k !== 'id' && v != null && String(v).trim() !== '')); }
/* tekst komórki jak w Excelu (liczby bez „.0”, godziny GG:MM, daty DD.MM.RRRR, formuły – wynik, tekst bogaty – sam tekst) */
function ewCellTxt(v) {
  if (v == null) return ''; const pad = x => String(x).padStart(2, '0');
  if (v instanceof Date) { if (isNaN(v.getTime())) return ''; v = new Date(Math.round(v.getTime() / 1000) * 1000); /* 07:00 zapisane w Excelu jako 0,29166… → nie 06:59 */ const y = v.getUTCFullYear(); if (y <= 1900) { const s = v.getUTCSeconds(); return `${pad(v.getUTCHours())}:${pad(v.getUTCMinutes())}${s ? ':' + pad(s) : ''}`; } return `${pad(v.getUTCDate())}.${pad(v.getUTCMonth() + 1)}.${y}`; }
  if (typeof v === 'number') { if (!isFinite(v)) return ''; if (Number.isInteger(v)) return String(v); return String(+v.toFixed(6)).replace('.', ','); }
  if (typeof v === 'boolean') return v ? 'TAK' : 'NIE';
  if (typeof v === 'object') { if (v.richText) return ewCellTxt(v.richText.map(x => x.text).join('')); if ('result' in v) return ewCellTxt(v.result); if (v.text != null) return ewCellTxt(v.text); if (v.error) return ''; return ''; }
  return String(v).replace(/\r\n?/g, '\n').replace(/^[\s\u00a0]+|[\s\u00a0]+$/g, '');
}
function ewNorm(s) { return String(s || '').toLowerCase().replace(/\s+/g, ' ').trim(); }
/* jeden skoroszyt ExcelJS → { 'RRRR-MM': [wiersze] } + statystyka; bez zmian w programie (czysta funkcja – testowana) */
function ewParseWb(wb) {
  const out = {}, info = []; const MN = MONTHS.map(x => ewNorm(x));
  for (const ws of wb.worksheets) {
    let hdr = 0, map = null; const rowsTxt = [];
    ws.eachRow({ includeEmpty: false }, (row, rn) => { if (hdr) return; const a = ewNorm(ewCellTxt(row.getCell(1).value)); if (/^l\.?\s*p\.?$/.test(a)) { hdr = rn; map = {}; row.eachCell({ includeEmpty: true }, (c, cn) => { const t = ewNorm(ewCellTxt(c.value)); for (const col of EW_COLS) if (!(col.k in map) && col.re.test(t)) { map[col.k] = cn; break; } }); } });
    if (!hdr) continue;
    EW_COLS.forEach((c, i) => { if (!(c.k in map)) map[c.k] = i + 1; });
    /* miesiąc: z nazwy arkusza („GRUDZIEŃ 2026”), inaczej z wierszy nad nagłówkiem, inaczej z kolumn Rok / Miesiąc */
    const fromTxt = t => { t = ewNorm(t); const i = MN.findIndex(m => t.includes(m)); const y = (t.match(/(20\d\d)/) || [])[1]; return i >= 0 && y ? `${y}-${String(i + 1).padStart(2, '0')}` : null; };
    let m = fromTxt(ws.name); if (!m) for (let r = 1; r < hdr && !m; r++) ws.getRow(r).eachCell(c => { if (!m) m = fromTxt(ewCellTxt(c.value)); });
    const L = [];
    ws.eachRow({ includeEmpty: false }, (row, rn) => { if (rn <= hdr) return; const o = { id: uid() }; let any = false;
      for (const c of EW_COLS) { const v = ewCellTxt(row.getCell(map[c.k]).value); o[c.k] = v; if (v && c.k !== 'lp') any = true; }
      if (any) L.push(o); });
    if (!m && L.length) { const r0 = L[0]; const i = MN.indexOf(ewNorm(r0.mies)); if (i >= 0 && /^\d{4}$/.test(r0.rok)) m = `${r0.rok}-${String(i + 1).padStart(2, '0')}`; }
    if (!m) { info.push({ ws: ws.name, skip: 'brak miesiąca' }); continue; }
    if (out[m]) out[m].push(...L); else out[m] = L; info.push({ ws: ws.name, m, n: L.length });
  }
  return { months: out, info };
}
function ewImportPick() {
  if (typeof LIVE !== 'undefined' && LIVE.mode === 'view') { liveRoWarn(); return; }
  const inp = h('input', { type: 'file', accept: '.xlsx,.xlsm', style: 'display:none' }); document.body.append(inp);
  inp.onchange = async () => { const f = inp.files && inp.files[0]; inp.remove(); if (f) await ewImport(f); }; inp.click();
}
async function ewImport(file, opts) {
  opts = opts || {};
  if (typeof LIVE !== 'undefined' && LIVE.mode === 'view') { liveRoWarn(); return null; }
  if (!window.ExcelJS) { toast('Brak biblioteki ExcelJS', 'err'); return null; }
  let res; try { if (!opts.auto) toast('⏳ Wczytuję ewidencję napraw…', 'ok'); const wb = new ExcelJS.Workbook(); await wb.xlsx.load(await file.arrayBuffer()); res = ewParseWb(wb); }
  catch (e) { toast('Nie udało się odczytać pliku: ' + (e && e.message || e), 'err'); return null; }
  const ms = Object.keys(res.months).filter(m => res.months[m].length).sort();
  if (!ms.length) { toast('W pliku nie ma arkuszy ewidencji (nagłówek „Lp.” i nazwa miesiąca, np. GRUDZIEŃ 2026)', 'warn'); return null; }
  const E = (S.ewid && typeof S.ewid === 'object' && !Array.isArray(S.ewid)) ? S.ewid : {};
  const busy = ms.filter(m => ewHasData(E[m]) && JSON.stringify(E[m].map(({ id, ...r }) => r)) !== JSON.stringify(res.months[m].map(({ id, ...r }) => r)));
  if (busy.length && !opts.yes) { const ok = await uiConfirm(`W programie jest już ewidencja za: ${busy.map(monTxt).join(', ')}.\nZastąpić ją danymi z pliku? (Ctrl+Z cofa całe wczytanie)`); if (!ok) return null; }
  const before = JSON.stringify(S.ewid ?? null); const nE = {}; for (const [k, v] of Object.entries(E)) nE[k] = v; for (const m of ms) nE[m] = res.months[m]; S.ewid = nE; const after = JSON.stringify(S.ewid);
  const put = js => { const o = JSON.parse(js); if (o == null) delete S.ewid; else S.ewid = o; save(); if (S.view === 'grid' && xtIs(curTabKey()) && curTabKey()[0] === 'n') renderSheet(); };
  if (before !== after) { undoStack.push({ label: 'Wczytanie ewidencji napraw', custom: true, snap: true, undo: () => put(before), redo: () => put(after) }); redoStack.length = 0; save(); if (typeof logChange === 'function') logChange('Wczytano ewidencję napraw: ' + ms.map(monTxt).join(', ')); }
  const n = ms.reduce((a, m) => a + res.months[m].length, 0);
  if (opts.auto) { if (before !== after) toast('🔗 Ewidencja z Google odświeżona: ' + ms.map(monTxt).join(', '), 'ok'); if (before !== after && S.view === 'grid' && xtIs(curTabKey()) && curTabKey()[0] === 'n') renderSheet(); return { months: ms, n, info: res.info }; } /* 10.71: odświeżanie z Google – cicho, tylko gdy coś się zmieniło */
  const cm = monthOfKey(curTabKey()) || curMonth(); EWV = ms.includes(cm) ? null : ms[ms.length - 1];
  if (!opts.noOpen && S.view === 'grid') { const key = 'n:' + cm; if (sheetTabsAll().some(t => t.key === key)) { openTab(key); } }
  toast(`Wczytano ewidencję napraw: ${ms.length} ${ms.length === 1 ? 'miesiąc' : ms.length < 5 ? 'miesiące' : 'miesięcy'}, ${n} wpisów`, 'ok');
  return { months: ms, n, info: res.info };
}
/* wygląd: mniejsza czcionka (16 kolumn), wybór miesiąca w tytule */
function ewCss() { if (document.getElementById('ewcss')) return; const H = '#sheethost.xthost[data-xt="n"]'; const st = document.createElement('style'); st.id = 'ewcss';
  st.textContent = `${H} .grid.ss tbody tr.xtr td{font-size:calc(14px * var(--gfs,1))!important}
${H} .grid.ss thead th,${H} .grid.ss thead th *{font-size:calc(13px * var(--gfs,1))!important}
${H} .ssttlw table.ssttlt th.title,${H} .ssttlw th.title .sytt{font-size:calc(20px * var(--gfs,1))!important}
${H} select.ewm{font-size:13px;padding:2px 6px;margin:0 6px;border:1px solid #a9d08e;border-radius:4px;background:#fff}`; document.head.append(st); }
function ewMonths() { const E = (S.ewid && typeof S.ewid === 'object' && !Array.isArray(S.ewid)) ? S.ewid : {}; const cm = monthOfKey(curTabKey()) || curMonth(); return [...new Set([...Object.keys(E).filter(m => ewHasData(E[m])), cm, EWV].filter(Boolean))].sort().reverse(); }
(function () {
  const _b = xtBtns; xtBtns = function (k) { if (k !== 'n') return _b.apply(this, arguments); ewCss(); const cur = xtMonth('n');
    return `<button class="btn sm cykbtn pri" data-act="xt-ewimp" title="Plik od mistrzów (Excel, zakładki miesięcy) – wczytuje wszystkie miesiące z pliku">📥 Wczytaj plik ewidencji</button>
      <select class="ewm" data-ewm title="Pokaż ewidencję z innego miesiąca">${ewMonths().map(m => `<option value="${m}"${m === cur ? ' selected' : ''}>${esc(monTxt(m))}</option>`).join('')}</select>
      <button class="btn sm cykbtn" data-act="xt-add" title="Dodaj wiersz (Ctrl+Shift++). Usuwanie: Ctrl+Delete">＋ Dodaj wiersz</button>
      ${typeof fmtBtnHtml === 'function' ? fmtBtnHtml() : ''}`; };
  const _p = xtPrint; xtPrint = function (k) { if (k === 'n') { toast('Ewidencję wydrukujesz z pliku od mistrzów (Excel)', 'warn'); return; } return _p.apply(this, arguments); };
  const _ot = openTab; let lastN = null; openTab = function (key) { if (typeof key === 'string' && key.startsWith('n:') && key !== lastN) { if (lastN !== null) EWV = null; lastN = key; } else if (typeof key === 'string' && !key.startsWith('n:')) { lastN = null; EWV = null; } return _ot.apply(this, arguments); };
})();
document.addEventListener('mousedown', e => { const b = e.target.closest && e.target.closest('[data-act="xt-ewimp"]'); if (!b) return; e.preventDefault(); e.stopImmediatePropagation(); ewImportPick(); }, true);
document.addEventListener('change', e => { const s = e.target && e.target.closest && e.target.closest('select[data-ewm]'); if (!s) return; EWV = s.value === (monthOfKey(curTabKey()) || curMonth()) ? null : s.value; renderSheet(); });
