/* ====================================================================================================
   agJ – praca na żywo:
   A. POWIADOMIENIA w PODGLĄDZIE (LIVE.mode==='view'): gdy dyspozytor zmieni coś istotnego, oglądający dostaje
      konkretną informację (gdzie, było → jest). Jeden mechanizm dla wszystkiego: porównanie poprzedniego i nowego
      stanu części z serwera (LIVE.last przed i po liveApply) – po stronie podglądu, nic dodatkowego nie jest wysyłane
      (działa też ze starszym edytorem). Edytor powiadomień nie dostaje.
   B. SZYBKOŚĆ I NIEZAWODNOŚĆ połączenia (podgląd i edycja): wysyłka 300 ms po ostatniej zmianie (maks. 1 s przy ciągłym
      pisaniu), szybkie ponawianie strumienia (1 s → 10 s), ponowne łączenie po „online” / powrocie karty, strażnik co 10 s
      (lekki znacznik rooms/<pokój>/meta = czas ostatniego zapisu), „odświeżono hh:mm:ss” / „brak internetu – łączę…”.
   Wszystko przez opakowania funkcji z live.js – live.js bez zmian.
   ==================================================================================================== */

/* ---------------------------------------------------------------- B. połączenie ---------------------------------------------------------------- */
const AGJ = { kaMax: 75e3, bo: 0, rcT: null, errAt: 0, lastEv: 0, fresh: 0, chk: false, fails: 0, wdT: null, nextChk: 0, hidAt: 0, metaW: 0, shT: 0, off: false };
const agjHms = t => new Date(t).toLocaleTimeString('pl-PL', { timeZone: 'Europe/Warsaw', hour: '2-digit', minute: '2-digit', second: '2-digit' });
const agjMaxT = () => { let m = 0; for (const v of Object.values(LIVE.remote || {})) if (v && v.t > m) m = v.t; return m; };
function agjIndFresh() {
  if (LIVE.mode !== 'view' || AGJ.off || !LIVE.got) return;
  liveInd('● PODGLĄD · odświeżono ' + agjHms(AGJ.fresh || Date.now()), 'ok');
}
const agjNarrow = () => innerWidth <= 820; // telefon: krótszy napis, żeby obok zmieścił się dzwonek 🔔
function agjOffInd() {
  AGJ.off = true;
  if (LIVE.mode === 'view') liveInd(agjNarrow() ? '● brak internetu – łączę…' : '● PODGLĄD · brak internetu – łączę…', 'warn agjoff', 'Brak połączenia z serwerem. Program sam połączy się ponownie, gdy wróci internet – wtedy pokaże zmiany, które w tym czasie zrobił dyspozytor.');
  else if (LIVE.mode === 'edit') liveInd('● NA ŻYWO · brak internetu – łączę…', 'warn agjoff', 'Brak połączenia z serwerem. Twoje zmiany są zapisane na tym komputerze i zostaną wysłane, gdy wróci internet.');
}
function agjMark() { AGJ.lastEv = Date.now(); AGJ.fresh = AGJ.lastEv; AGJ.bo = 0; AGJ.fails = 0; if (AGJ.off) { AGJ.off = false; if (LIVE.mode === 'view') agjIndFresh(); } }
/* w podglądzie pasek pokazuje „odświeżono hh:mm:ss” (czas ostatnich danych / potwierdzenia z serwera); ostatnia zmiana dyspozytora – w podpowiedzi */
if (typeof liveInd === 'function') liveInd = (o => function (txt, cls, title) {
  try {
    if (typeof LIVE !== 'undefined' && LIVE.mode === 'view' && cls === 'ok' && /^● PODGLĄD/.test(String(txt))) {
      if (AGJ.off && /połączono/.test(txt)) AGJ.off = false;
      const lc = LIVE.lastRemoteT ? `Ostatnia zmiana od dyspozytora: ${agjHms(LIVE.lastRemoteT)}${LIVE.lastBy ? ' (' + LIVE.lastBy + ')' : ''}.\n` : '';
      txt = (agjNarrow() ? '● PODGLĄD · odśw. ' : '● PODGLĄD · odświeżono ') + agjHms(AGJ.fresh || Date.now()); title = lc + 'Dane są aktualne na tę godzinę. Kliknij, aby zobaczyć link.';
    }
  } catch (e) { }
  const r = o.call(this, txt, cls, title);
  try { agjBellEnsure(); } catch (e) { }
  return r;
})(liveInd);

/* wysyłka: 300 ms po ostatniej zmianie, przy ciągłym pisaniu najpóźniej 1 s od pierwszej niewysłanej zmiany */
if (typeof liveSave === 'function') liveSave = function () {
  if (LIVE.mode !== 'edit' || !LIVE.got) return;
  const now = Date.now(); if (!AGJ.sv0) AGJ.sv0 = now;
  clearTimeout(LIVE.t); LIVE.t = setTimeout(() => { AGJ.sv0 = 0; liveFlush(); }, Math.max(0, Math.min(300, AGJ.sv0 + 1000 - now)));
};
/* odbiór: scalenie paczki zdarzeń 60 ms (było 150 ms) */
if (typeof liveScheduleApply === 'function') liveScheduleApply = function () { clearTimeout(LIVE.applyT); LIVE.applyT = setTimeout(liveApply, 60); };
/* edytor: po wysłaniu zapisuje mały znacznik rooms/<pokój>/meta = { t } – strażnik podglądu porównuje go ze swoimi danymi */
if (typeof liveFlush === 'function') liveFlush = (o => async function () {
  AGJ.flushAt = Date.now(); const t0 = performance.now(); const r = await o.apply(this, arguments); AGJ.flushMs = Math.round(performance.now() - t0);
  try {
    if (LIVE.mode === 'edit' && LIVE.got && LIVE.room) {
      let mx = 0; for (const v of Object.values(LIVE.remote || {})) if (v && v.c === LIVE.cid && v.t > mx) mx = v.t;
      if (mx > AGJ.metaW) { AGJ.metaW = mx; fetch(liveUrl(`rooms/${LIVE.room}/meta`, liveTokenNow()), { method: 'PUT', body: JSON.stringify({ t: mx }), signal: AbortSignal.timeout(10000) }).then(x => { if (!x.ok) AGJ.metaW = 0; }, () => { AGJ.metaW = 0; }); }
    }
  } catch (e) { }
  return r;
})(liveFlush);
/* strumień: znacznik świeżości przy każdym zdarzeniu (także keep-alive), szybkie ponawianie 1 s → 2 → 4 → 7 → 10 s */
if (typeof liveListen === 'function') liveListen = (o => function () {
  clearTimeout(AGJ.rcT); AGJ.rcT = null;
  const r = o.apply(this, arguments);
  const es = LIVE.es;
  if (es) {
    for (const ev of ['put', 'patch', 'keep-alive']) es.addEventListener(ev, () => { if (LIVE.es !== es) return; agjMark(); if (ev !== 'keep-alive') AGJ.rxAt = Date.now(); if (ev === 'keep-alive') agjIndFresh(); });
    const oo = es.onopen; es.onopen = function () { if (LIVE.es === es) agjMark(); return oo && oo.apply(this, arguments); };
    es.onerror = () => { if (LIVE.es !== es) return; AGJ.errAt = Date.now(); agjOffInd(); agjReconnect(); };
  }
  agjWatchStart();
  return r;
})(liveListen);
function agjReconnect(now) {
  if (LIVE.mode === 'off' || !LIVE.room) return;
  if (AGJ.rcT && !now) return; clearTimeout(AGJ.rcT);
  const d = now ? 0 : [1000, 2000, 4000, 7000, 10000][Math.min(AGJ.bo++, 4)]; const t0 = Date.now();
  AGJ.rcT = setTimeout(() => {
    AGJ.rcT = null; if (LIVE.mode === 'off') return;
    if (LIVE.mode === 'edit' && !LIVE.got) { if (typeof liveRetryStart === 'function') liveRetryStart(); return; } // edytor przed pierwszym połączeniem – start sam ponawia
    if (!now && LIVE.es && LIVE.es.readyState === 1 && AGJ.lastEv > t0) return; // przeglądarka zdążyła połączyć się sama
    liveListen();
  }, d);
}
/* strażnik: co 10 s (karta w tle – co 60 s) sprawdza strumień i znacznik ostatniego zapisu; różnica / błąd → połącz ponownie i dociągnij dane */
const AGJ_WD_VIS = 10e3, AGJ_WD_HID = 60e3;
function agjWatchStart() { if (AGJ.wdT) return; AGJ.nextChk = Date.now() + AGJ_WD_VIS; AGJ.wdT = setInterval(() => { if (Date.now() >= AGJ.nextChk) agjCheck(); }, 1000); }
async function agjCheck() {
  AGJ.nextChk = Date.now() + (document.hidden ? AGJ_WD_HID : AGJ_WD_VIS);
  if (LIVE.mode === 'off' || !LIVE.room || (LIVE.mode === 'edit' && !LIVE.got) || AGJ.chk) return;
  const es = LIVE.es; if (!es || es.readyState === 2) { agjReconnect(true); return; }
  // strumień „otwarty”, ale od 75 s nic nie przyszło (Firebase co ~30 s wysyła keep-alive) → połączenie martwe
  if (es.readyState === 1 && AGJ.lastEv && Date.now() - AGJ.lastEv > AGJ.kaMax) { AGJ.nDead = (AGJ.nDead || 0) + 1; agjReconnect(true); return; }
  AGJ.chk = true; AGJ.nChk = (AGJ.nChk || 0) + 1;
  try {
    const r = await fetch(liveUrl(`rooms/${LIVE.room}/meta`), { cache: 'no-store', signal: AbortSignal.timeout(6000) }); if (!r.ok) throw new Error('HTTP ' + r.status);
    const m = await r.json();
    if (m && m.t) {
      if (m.t > agjMaxT()) { await new Promise(res => setTimeout(res, 2500)); if (LIVE.es === es && m.t > agjMaxT()) { AGJ.nMiss = (AGJ.nMiss || 0) + 1; agjReconnect(true); return; } }
    } else if (Date.now() - AGJ.shT > 60e3) { // starszy edytor (bez znacznika): raz na minutę lista części (?shallow=true)
      AGJ.shT = Date.now(); const su = liveUrl(`rooms/${LIVE.room}/parts`); const s = await fetch(su + (su.includes('?') ? '&' : '?') + 'shallow=true', { cache: 'no-store', signal: AbortSignal.timeout(8000) });
      if (s.ok) { const K = Object.keys((await s.json()) || {}).sort().join('|'); const H = Object.keys(LIVE.remote || {}).filter(k => LIVE.remote[k] && LIVE.remote[k].json != null).sort().join('|'); if (K !== H && LIVE.es === es) { agjReconnect(true); return; } }
    }
    AGJ.fails = 0;
    if (es.readyState === 1) { AGJ.fresh = Date.now(); if (AGJ.off) { AGJ.off = false; } agjIndFresh(); }
    else if (es.readyState === 0 && Date.now() - AGJ.errAt > 3000) agjReconnect(true); // sieć jest, a strumień wciąż „łączy” – połącz od razu
  } catch (e) {
    AGJ.fails++; agjOffInd();
    if (es.readyState !== 1 || AGJ.fails >= 2) agjReconnect();
  } finally { AGJ.chk = false; }
}
addEventListener('online', () => { if (typeof LIVE !== 'undefined' && LIVE.mode !== 'off') { AGJ.bo = 0; agjReconnect(true); } });
addEventListener('offline', () => { if (typeof LIVE !== 'undefined' && LIVE.mode !== 'off') agjOffInd(); });
document.addEventListener('visibilitychange', () => {
  if (typeof LIVE === 'undefined' || LIVE.mode === 'off') return;
  if (document.hidden) { AGJ.hidAt = Date.now(); return; }
  // telefon wybudzony / karta wraca na wierzch: po dłuższej przerwie od razu nowe połączenie, inaczej szybkie sprawdzenie
  if (AGJ.hidAt && Date.now() - AGJ.hidAt > 60e3) { AGJ.bo = 0; agjReconnect(true); } else agjCheck();
  AGJ.hidAt = 0;
});

/* ---------------------------------------------------------------- A. powiadomienia (podgląd) ---------------------------------------------------------------- */
const AGJ_NKEY = 'pracaSA.notes', AGJ_FIRM = 'Dyspozytor Trakcji PRS Gdynia';
const agjDd = d => { d = String(d || ''); return /^\d{4}-\d\d-\d\d/.test(d) ? d.slice(8, 10) + '.' + d.slice(5, 7) : d; };
const agjQ = v => { const s = v == null ? '' : typeof v === 'object' ? JSON.stringify(v) : String(v); const t = s.replace(/\s+/g, ' ').trim(); return t ? '„' + (t.length > 60 ? t.slice(0, 58) + '…' : t) + '”' : 'puste'; };
const agjJ = s => { try { return s == null ? null : JSON.parse(s); } catch (e) { return null; } };
const agjSame = (a, b) => JSON.stringify(a ?? null) === JSON.stringify(b ?? null);
const agjDep = od => ({ GP: ' z GP', CIS: ' z Cisowej' })[stDep(od)] || '';
/* 10.27: powiadomienia TYLKO o zmianach pociągowych – który pojazd jedzie którym pociągiem (komórki dni: było X z GP, jest Y z Cisowej), dodany / usunięty pociąg, zmiana numeru pociągu. Służby, maszyniści, godziny, relacje, uwagi, km, nazwy i dni Prac – bez powiadomień. */
const AGJ_TRF = ['nr'];
const AGJ_ROWF = { sl: 'nr służby', rodz: 'rodzaj pociągu', nr: 'nr pociągu', kurs: 'kursuje', km: 'km', seria: 'seria taboru', od: 'relacja – od', odj: 'odjazd', do: 'relacja – do', prz: 'przyjazd', uw: 'uwagi przejścia', uwagi: 'uwagi', linia: 'linia', ile: 'liczba jednostek', m1: 'maszynista 1', m2: 'maszynista 2' };
const AGJ_SYF = { pd: 'termin PK (dzień)', pg: 'PK – godz.', p2: 'P2', puc: 'mycie PUC4', pr: 'praca / usterka / rezerwa', pol: 'położenie', uw: 'uwagi', lp: 'Lp', ser: 'seria', nr: 'numer' };
const AGJ_LKF = { pol: 'położenie', km: 'kilometry', ma: 'motogodz. człon A', mb: 'motogodz. człon B', uw: 'uwagi', veh: 'pojazd' };
const AGJ_FLF = { stan: 'stan', baza: 'baza', uw: 'uwagi', alias: 'oznaczenie', owner: 'właściciel', swiad: 'świadectwo do', p2Data: 'data P2', p2Typ: 'rodzaj przeglądu', lic: 'licznik km', licData: 'data licznika', p2Nast: 'następny P2 (km)', ser: 'seria', cyk: 'cykl przeglądów', p1: 'historia przeglądów P1', ph: 'historia PH' };
/* zakładki danych bez własnego opisu – ogólne „zmiana w zakładce …” */
const AGJ_GEN = { ozn: ['Oznaczenia SA', 'o:'], par: ['Parametry taboru', 'q:'], parEzt: ['Zmiana parametrów EZT', 'e:'], przek: ['Przekroczenie godzin pracy', 'g:'], tasmy: ['Opisy taśm', 't:'], rules: ['Reguły przeglądów PK', ''], dayAs: ['Kalendarz dni Pracy', ''], drivers: ['Lista maszynistów', ''], fleetDel: ['Tabor (usunięte pojazdy)', ''] };
/* zmiany techniczne / wyglądu / porządkowe – bez powiadomień */
const AGJ_SKIP = new Set(['settings', 'log', 'fmt', 'fmtInh', 'track', 'xfx', 'prot', 'names', 'hidTabs', 'locNames', 'planFile', 'planFileCal', 'noAuto', 'sytuInit', 'v', 'view', 'tab', 'cur', 'ssW', 'lastveh', 'mapping', 'rawPlans']);
function agjMonthName(m) { try { return monName(m).toLowerCase(); } catch (e) { return m; } }
function agjPracaLbl(id, head) { try { const t = sheetTabsAll().find(x => x.key === 'p:' + id); if (t && t.t) return t.t; } catch (e) { } return head && head.name ? String(head.name) : 'Praca'; }
function agjCurMonth() { try { return curMonth(); } catch (e) { return todayIso().slice(0, 7); } }
function agjCnt(a, b) { // liczba różniących się liści
  if (agjSame(a, b)) return 0; const isO = x => x && typeof x === 'object';
  if (!isO(a) || !isO(b)) return 1; let n = 0; for (const k of new Set([...Object.keys(a), ...Object.keys(b)])) n += agjCnt(a[k], b[k]); return n;
}
/* porównanie: A, B = części z serwera (klucz → json) przed i po; wynik: lista zmian { loc, what, txt, tg } */
const AGJ_ALL = false;
function agjDiff(A, B) {
  const out = []; const add = (loc, what, tg, nom) => out.push({ loc, what, txt: (nom || loc) + (what ? ': ' + what : ''), tg });
  const keys = [...new Set([...Object.keys(A), ...Object.keys(B)])].filter(k => A[k] !== B[k]);
  if (!keys.length) return out;
  /* --- Prace --- */
  const ids0 = agjJ(A['c~praceIds']) || [], ids1 = agjJ(B['c~praceIds']) || [];
  const heads = (M, pk) => agjJ(M['p~' + pk]);
  const idOf = pk => [...ids1, ...ids0].find(id => fbk(id) === pk);
  if (AGJ_ALL) for (const id of ids1) if (!ids0.includes(id)) { const hd = heads(B, fbk(id)); add('nowa Praca ' + agjPracaLbl(id, hd), '', { tab: 'p:' + id }); }
  if (AGJ_ALL) for (const id of ids0) if (!ids1.includes(id)) { const hd = heads(A, fbk(id)); add('usunięto Pracę ' + agjPracaLbl(id, hd), '', null); }
  const pks = new Set(); for (const k of keys) { const m = /^([op])~([^~]+)/.exec(k); if (m) pks.add(m[2]); }
  for (const pk of pks) {
    const id = idOf(pk); if (!id || !ids1.includes(id) || !ids0.includes(id)) continue; // nowa / usunięta Praca – wyżej
    const h0 = heads(A, pk) || {}, h1 = heads(B, pk) || {}; const pl = agjPracaLbl(id, h1); const tab = 'p:' + id;
    if (AGJ_ALL && h0.name !== h1.name && h0.name && h1.name) add(`Praca ${pl}`, `nowa nazwa ${agjQ(h1.name)} (było ${agjQ(h0.name)})`, { tab });
    if (AGJ_ALL) for (const f of ['dAdd', 'dDel']) { const a = new Set(h0[f] || []), b = new Set(h1[f] || []); const pl1 = [...b].filter(x => !a.has(x)), mi = [...a].filter(x => !b.has(x));
      if (pl1.length) add(`Praca ${pl}`, (f === 'dAdd' ? 'dodano dzień ' : 'usunięto dzień ') + pl1.map(agjDd).join(', '), { tab, date: pl1[0] });
      if (mi.length) add(`Praca ${pl}`, (f === 'dAdd' ? 'usunięto dodany dzień ' : 'przywrócono dzień ') + mi.map(agjDd).join(', '), { tab, date: mi[0] }); }
    // obiegi tej Pracy: wszystkie zmienione części, dopasowane po numerze obiegu
    const ob0 = new Map(), ob1 = new Map();
    for (const k of keys) { if (!k.startsWith('o~' + pk + '~')) continue; const a = agjJ(A[k]), b = agjJ(B[k]); if (a && a.ob) ob0.set(String(a.ob.id), a); if (b && b.ob) ob1.set(String(b.ob.id), b); }
    for (const oid of new Set([...ob0.keys(), ...ob1.keys()])) agjDiffOb(add, pl, tab, oid, ob0.get(oid), ob1.get(oid), ob1.has(oid) && !ob0.has(oid) ? A : null, pk);
    // komórki wierszy spoza obiegów
    if (!agjSame(h0.cells, h1.cells)) { const n = agjCnt(h0.cells || {}, h1.cells || {}); if (n) add(`Praca ${pl}`, `zmiana wpisów (${n})`, { tab }); }
  }
  /* Łatka 10.10: powiadomienia TYLKO z Prac z obiegami (D, C – każdy miesiąc i rok). Sytuacja, PK+PH, Liczniki, Paliwo, Tabor i inne zakładki – bez powiadomień. */
  if (!AGJ_ALL) return out;
  /* --- pozostałe dane (c~…) --- */
  for (const k of keys) {
    if (!k.startsWith('c~') || k === 'c~praceIds') continue; const nm = k.slice(2); if (AGJ_SKIP.has(nm) || nm[0] === '_') continue;
    const a = agjJ(A[k]), b = agjJ(B[k]); if (agjSame(a, b)) continue;
    if ((a != null && typeof a !== 'object') || (b != null && typeof b !== 'object')) continue; // znaczniki techniczne (wersje, migracje)
    try {
      if (nm === 'sytu') agjDiffSytu(add, a || {}, b || {});
      else if (nm === 'lk') agjDiffLk(add, a || {}, b || {});
      else if (nm === 'pkph') agjDiffPk(add, a || {}, b || {});
      else if (nm === 'kmpk') agjDiffKmpk(add, a || {}, b || {});
      else if (nm === 'fleet') agjDiffFleet(add, a || [], b || []);
      else if (nm === 'avail') agjDiffAvail(add, a || {}, b || {});
      else if (nm === 'fuel') agjDiffFuel(add, a || [], b || []);
      else if (nm === 'delays') agjDiffDelays(add, a || {}, b || {});
      else { const g = AGJ_GEN[nm]; const n = agjCnt(a, b); if (!n) continue; const m = agjCurMonth(); add(`zakładka ${g ? g[0] : nm}`, `${plN(n, 'zmiana', 'zmiany', 'zmian')}`, g && g[1] ? { tab: g[1] + m } : null, `Zmiana w zakładce ${g ? g[0] : 'dane programu (' + nm + ')'}`); }
    } catch (e) { console.warn('agJ diff', nm, e); add(`zakładka ${nm}`, 'zmiana danych', null); }
  }
  return out;
}
/* jeden obieg: komórki dni (pojazdy), wiersze (pociągi), pola wierszy */
function agjDiffOb(add, pl, tab, oid, a, b) {
  const loc = `w obiegu ${oid} (${pl})`, nom = `obieg ${oid} (${pl})`;
  const ad = (what, tg) => add(loc, what, tg, nom);
  if (!a && b) { ad('nowy obieg', { tab, uid: (b.ob.rows[0] || {}).uid }); return; }
  if (a && !b) { ad('obieg usunięty', { tab }); return; }
  const R0 = a.ob.rows || [], R1 = b.ob.rows || []; const m0 = new Map(R0.map(r => [r.uid, r])), m1 = new Map(R1.map(r => [r.uid, r]));
  const rl = r => (r.nr ? `${/^P|MAN/i.test(r.rodz || '') ? (r.rodz || '') + ' ' : 'pociąg '}${r.nr}` : 'wiersz') + (r.od ? ` (${r.od} ${r.odj || ''})`.replace(/ \)$/, ')') : '');
  for (const r of R1) if (!m0.has(r.uid)) ad('dodano ' + rl(r), { tab, uid: r.uid });
  for (const r of R0) if (!m1.has(r.uid)) ad('usunięto ' + rl(r), { tab });
  for (const r of R1) { const o = m0.get(r.uid); if (!o) continue; for (const f of AGJ_TRF) { const x = o[f] ?? '', y = r[f] ?? ''; if (String(x) === String(y)) continue;
    const pr = (r.nr || o.nr) ? `pociąg ${o.nr || r.nr}` : 'wiersz';
    ad(/^m[12]$/.test(f) ? `${pr} – zmieniono obsadę (${AGJ_ROWF[f]})` : `${pr} – ${AGJ_ROWF[f]}: było ${agjQ(x)}, jest ${agjQ(y)}`, { tab, uid: r.uid, f, was: /^m[12]$/.test(f) ? '' : String(x), now: /^m[12]$/.test(f) ? '' : String(y), what: /^m[12]$/.test(f) ? `zmieniono obsadę (${AGJ_ROWF[f]})` : '' }); } }
  // komórki dni
  const C0 = a.cells || {}, C1 = b.cells || {}; const order = [...R1, ...R0.filter(r => !m1.has(r.uid))]; const rowOf = u => m1.get(u) || m0.get(u);
  const dates = new Set(); for (const C of [C0, C1]) for (const u in C) for (const d in (C[u] || {})) dates.add(d);
  const lines = []; // { d, key, txt, uid }
  for (const d of [...dates].sort()) {
    const pairs = new Map();
    for (const r of order) { const x = ((C0[r.uid] || {})[d] || '').trim(), y = ((C1[r.uid] || {})[d] || '').trim(); if (x === y) continue; const k = x + '\u0001' + y; if (!pairs.has(k)) pairs.set(k, { x, y, rows: [] }); pairs.get(k).rows.push(r); }
    if (!pairs.size) continue;
    // wyjazd / zjazd tej samej zamiany (X → puste i puste → Y) wchodzi do linii „było X, jest Y”
    for (const p of [...pairs.values()]) if (p.x && p.y) for (const k of [p.x + '\u0001', '\u0001' + p.y]) { const q = pairs.get(k); if (q) { p.rows.push(...q.rows); pairs.delete(k); } }
    const origin = (C, v, rows) => { for (const r of rows) if (((C[r.uid] || {})[d] || '').trim() === v) return agjDep(r.od); return ''; };
    for (const p of pairs.values()) {
      const rows = order.filter(r => p.rows.includes(r)); const tr = rows.filter(r => r.nr && !/^P|MAN/i.test(r.rodz || '')); const T = tr.length ? tr : rows.filter(r => r.nr);
      const tl = !T.length ? 'wiersz' : T.length === 1 ? `pociąg ${T[0].nr}` : T.length === 2 ? `pociągi ${T[0].nr}, ${T[1].nr}` : `pociąg ${T[0].nr} i kolejne (${T.length} kursów)`;
      const ox = p.x ? origin(C0, p.x, R0) : '', oy = p.y ? origin(C1, p.y, R1) : '';
      const vt = p.x && p.y ? `było ${p.x}${ox}, jest ${p.y}${oy}` : p.y ? `wpisano ${p.y}${oy}` : `było ${p.x}${ox}, teraz puste`;
      const u = (T[0] || rows[0] || {}).uid; lines.push({ d, key: tl + '|' + vt, tl, vt, uid: u && rowOf(u) && m1.has(u) ? u : (rows.find(r => m1.has(r.uid)) || {}).uid, cells: rows.filter(r => m1.has(r.uid)).map(r => r.uid), x: p.x, y: p.y });
    }
  }
  // ta sama zmiana w wielu dniach → jedna linia z listą dni
  const grp = new Map(); for (const L of lines) { if (!grp.has(L.key)) grp.set(L.key, []); grp.get(L.key).push(L); }
  for (const G of grp.values()) {
    const ds = G.map(x => x.d); let dtx; if (ds.length <= 3) dtx = ds.map(agjDd).join(', '); else dtx = `${agjDd(ds[0])}–${agjDd(ds[ds.length - 1])} (${ds.length} dni)`;
    ad(`${dtx}: ${G[0].tl} – ${G[0].vt}`, { tab, uid: G[0].uid, date: ds[0], cells: G.flatMap(L => (L.cells || []).map(u => [u, L.d])), was: G[0].x, now: G[0].y });
  }
}
function agjDiffSytu(add, a, b) {
  for (const day of [...new Set([...Object.keys(a), ...Object.keys(b)])].sort()) {
    if (day[0] === '_') continue; let lbl; try { lbl = sytuLabel(day); } catch (e) { lbl = agjDd(day); }
    const loc = `w Sytuacji taborowej ${lbl}`, nom = `Sytuacja taborowa ${lbl}`, tab = 'y:' + day; const ad = (w, tg) => add(loc, w, tg, nom);
    const A = a[day], B = b[day]; if (agjSame(A, B)) continue;
    if (!A) { ad('nowy dzień', { tab }); continue; } if (!B) { ad('usunięto dzień', null); continue; }
    for (const id of new Set([...Object.keys(A), ...Object.keys(B)])) {
      if (id[0] === '_') { if (id === '_hala' && !agjSame(A[id], B[id])) ad('zmiana w hali', { tab }); continue; }
      const x = A[id] || {}, y = B[id] || {}; if (agjSame(x, y)) continue;
      if (typeof x !== 'object' || typeof y !== 'object') { ad(`${id} – zmiana`, { tab, id }); continue; }
      for (const f of new Set([...Object.keys(x), ...Object.keys(y)])) {
        if (f[0] === '_') continue; const vx = x[f] ?? '', vy = y[f] ?? ''; if (agjSame(vx, vy)) continue;
        const au = o => !!(o._s && o._s[f]); if (au(y) && (au(x) || !vx)) continue; // wartość wpisana automatycznie z Pracy – opisuje ją zmiana Pracy
        ad(`${id} – ${AGJ_SYF[f] || f}: było ${agjQ(vx)}, jest ${agjQ(vy)}`, { tab, id, k: f, was: agjQ(vx), now: agjQ(vy) });
      }
    }
  }
}
function agjDiffLk(add, a, b) {
  for (const d of new Set([...Object.keys(a), ...Object.keys(b)])) {
    const A = a[d], B = b[d]; if (agjSame(A, B)) continue; const loc = `w zakładce Liczniki ${agjDd(d)}`, nom = `Liczniki ${agjDd(d)}`, tab = 'l:' + d; const ad = (w, tg) => add(loc, w, tg, nom);
    if (!A) { ad('nowa zakładka', { tab }); continue; } if (!B) { ad('usunięto zakładkę', null); continue; }
    const ra = A.rows || {}, rb = B.rows || {}; let n = 0;
    for (const id of new Set([...Object.keys(ra), ...Object.keys(rb)])) { const x = ra[id] || {}, y = rb[id] || {}; for (const f of new Set([...Object.keys(x), ...Object.keys(y)])) { if (f[0] === '_' || agjSame(x[f] ?? '', y[f] ?? '')) continue; ad(`${id} – ${AGJ_LKF[f] || f}: było ${agjQ(x[f])}, jest ${agjQ(y[f])}`, { tab, id, k: f, was: agjQ(x[f]), now: agjQ(y[f]) }); n++; } }
    if (!n) { const c = agjCnt({ ...A, rows: 0 }, { ...B, rows: 0 }); if (c) ad('zmiana nagłówka', { tab }); }
  }
}
function agjDiffPk(add, a, b) {
  for (const m of new Set([...Object.keys(a), ...Object.keys(b)])) {
    const A = a[m] || {}, B = b[m] || {}; if (agjSame(A, B)) continue; const loc = `w PK+PH ${agjMonthName(m)}`, nom = `PK+PH ${agjMonthName(m)}`, tab = 'k:' + m; const ad = (w, tg) => add(loc, w, tg, nom);
    for (const id of new Set([...Object.keys(A), ...Object.keys(B)])) {
      const x = A[id] || {}, y = B[id] || {}; if (agjSame(x, y)) continue;
      if (typeof x !== 'object' || typeof y !== 'object') { ad(`${id} – zmiana`, { tab, id }); continue; }
      for (const f of new Set([...Object.keys(x), ...Object.keys(y)])) {
        if (f[0] === '_' || agjSame(x[f] ?? '', y[f] ?? '')) continue;
        if (/^\d{1,2}$/.test(f)) { const d = `${m}-${String(f).padStart(2, '0')}`; ad(`${id}, ${agjDd(d)} – było ${agjQ(x[f])}, jest ${agjQ(y[f])}`, { tab, id, date: d, was: agjQ(x[f]), now: agjQ(y[f]) }); }
        else ad(`${id} – ${f === 'lic' ? 'licznik' : f}: było ${agjQ(x[f])}, jest ${agjQ(y[f])}`, { tab, id });
      }
    }
  }
}
function agjDiffKmpk(add, a, b) {
  for (const id of new Set([...Object.keys(a), ...Object.keys(b)])) { const x = a[id] || {}, y = b[id] || {}; if (agjSame(x, y)) continue;
    for (const d of new Set([...Object.keys(x), ...Object.keys(y)])) { if (agjSame(x[d] ?? '', y[d] ?? '')) continue; const m = String(d).slice(0, 7);
      add(`w PK+PH ${agjMonthName(m)}`, `${id}, ${agjDd(d)} – km: było ${agjQ(x[d])}, jest ${agjQ(y[d])}`, { tab: 'k:' + m, id, date: d }, `PK+PH ${agjMonthName(m)}`); } }
}
function agjDiffFleet(add, a, b) {
  const ma = new Map(a.map(x => [x && x.id, x])), mb = new Map(b.map(x => [x && x.id, x])); const ad = (w, id) => add('w taborze', w, id ? { view: 'tabor', id } : { view: 'tabor' }, 'Tabor');
  for (const [id] of mb) if (!ma.has(id)) ad(`dodano pojazd ${id}`, id);
  for (const [id] of ma) if (!mb.has(id)) ad(`usunięto pojazd ${id}`);
  for (const [id, y] of mb) { const x = ma.get(id); if (!x || agjSame(x, y)) continue;
    for (const f of new Set([...Object.keys(x), ...Object.keys(y)])) { if (agjSame(x[f], y[f]) || !(f in AGJ_FLF)) continue;
      ad(Array.isArray(x[f]) || Array.isArray(y[f]) ? `${id} – zmieniono: ${AGJ_FLF[f]}` : `${id} – ${AGJ_FLF[f]}: było ${agjQ(x[f])}, jest ${agjQ(y[f])}`, id); } }
}
function agjDiffAvail(add, a, b) {
  const L = v => { if (v && typeof v === 'object') return JSON.stringify(v); try { return MECH.availLabel[v] || v; } catch (e) { return v; } };
  for (const id of new Set([...Object.keys(a), ...Object.keys(b)])) if (!agjSame(a[id], b[id])) add('w taborze', `${id} – dostępność: było ${agjQ(L(a[id]))}, jest ${agjQ(L(b[id]))}`, { view: 'tabor', id }, 'Tabor');
}
function agjDiffFuel(add, a, b) {
  const key = x => x && (x.id || JSON.stringify(x)); const ma = new Map(a.map(x => [key(x), x])), mb = new Map(b.map(x => [key(x), x]));
  const ds = x => `${x.veh || x.v || ''}${x.date ? ', ' + agjDd(x.date) : ''}${x.l != null && x.l !== '' ? ', ' + x.l + ' l' : ''}`.replace(/^, /, '');
  const tg = x => ({ tab: 'f:' + String((x && x.date) || agjCurMonth()).slice(0, 7) });
  for (const [k, y] of mb) { const x = ma.get(k);
    if (!x) add('w ewidencji paliwa', 'nowe tankowanie – ' + ds(y), tg(y), 'PALIWO');
    else if (!agjSame(x, y)) { const fs = [...new Set([...Object.keys(x), ...Object.keys(y)])].filter(f => f !== 'o' && !agjSame(x[f], y[f])); if (fs.length) add('w ewidencji paliwa', `tankowanie ${ds(y)} – ` + fs.map(f => `${f === 'l' ? 'litry' : f === 'veh' ? 'pojazd' : f === 'date' ? 'data' : f === 'time' ? 'godz.' : f === 'place' ? 'miejsce' : f === 'uw' ? 'uwagi' : f}: ${agjQ(x[f])} → ${agjQ(y[f])}`).join('; '), tg(y), 'PALIWO'); } }
  for (const [k, x] of ma) if (!mb.has(k)) add('w ewidencji paliwa', 'usunięto tankowanie – ' + ds(x), tg(x), 'PALIWO');
}
function agjDiffDelays(add, a, b) {
  const nr = u => { try { for (const p of S.prace) for (const ob of p.obiegi) for (const r of ob.rows) if (r.uid === u) return r.nr; } catch (e) { } return '?'; };
  for (const d of new Set([...Object.keys(a), ...Object.keys(b)])) { const x = a[d] || {}, y = b[d] || {};
    for (const u of new Set([...Object.keys(x), ...Object.keys(y)])) if (!agjSame(x[u], y[u])) add('w opóźnieniach', `${agjDd(d)}: pociąg ${nr(u)} – było ${x[u] != null ? x[u] + ' min' : 'bez opóźnienia'}, jest ${y[u] != null ? y[u] + ' min' : 'bez opóźnienia'}`, { view: 'dysp' }, 'Opóźnienia'); }
}

/* ---------- historia, karta, dźwięk, powiadomienie systemowe ---------- */
function agjStore() { try { const o = JSON.parse(localStorage.getItem(AGJ_NKEY) || '{}'); return { list: Array.isArray(o.list) ? o.list : [], sound: o.sound !== false }; } catch (e) { return { list: [], sound: true }; } }
function agjStoreSet(o) { try { o.list = o.list.slice(0, 100); localStorage.setItem(AGJ_NKEY, JSON.stringify(o)); } catch (e) { } }
const AGJ_MAXL = 5;
function agjTitle(n) { return n.items.length === 1 ? `${AGJ_FIRM} dokonał zmiany ${n.items[0].loc}${n.items[0].what ? ', ' + n.items[0].what : ''}` : `${AGJ_FIRM} dokonał ${plN(n.items.length, 'zmiany', 'zmian', 'zmian')}:`; }
function agjNotify(items) {
  if (!items.length) return;
  const st = agjStore(); const now = Date.now();
  // kolejna paczka w ciągu 4 s, a karta jeszcze otwarta i nieprzeczytana → dopisz do tej samej
  const last = st.list[0]; const open = last && !last.read && last.room === LIVE.room && now - last.t < 4000 && document.querySelector(`.agjcard[data-id="${last.id}"]`);
  let n;
  if (open) { n = last; n.items = n.items.concat(items); n.t = now; }
  else { n = { id: now.toString(36) + Math.random().toString(36).slice(2, 6), t: now, room: LIVE.room, by: LIVE.lastBy || '', items, read: false }; st.list.unshift(n); }
  agjStoreSet(st); agjCard(n); agjBellEnsure(); AGJ.notAt = Date.now();
  if (st.sound) agjBeep();
  agjSys(n);
}
function agjBeep() {
  try { const C = window.AudioContext || window.webkitAudioContext; if (!C) return; const ac = AGJ.ac || (AGJ.ac = new C()); if (ac.state === 'suspended') ac.resume().catch(() => { });
    const t = ac.currentTime; for (const [f, s] of [[880, 0], [1175, 0.16]]) { const o = ac.createOscillator(), g = ac.createGain(); o.type = 'sine'; o.frequency.value = f; g.gain.setValueAtTime(0.0001, t + s); g.gain.exponentialRampToValueAtTime(0.22, t + s + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t + s + 0.14); o.connect(g).connect(ac.destination); o.start(t + s); o.stop(t + s + 0.16); }
    AGJ.beeps = (AGJ.beeps || 0) + 1; } catch (e) { }
}
addEventListener('pointerdown', () => { try { if (AGJ.ac && AGJ.ac.state === 'suspended') AGJ.ac.resume(); } catch (e) { } }, true);
function agjSys(n) {
  try {
    if (!('Notification' in window) || Notification.permission !== 'granted') return;
    if (!document.hidden && document.hasFocus()) return; // program na wierzchu – wystarczy karta w programie
    const body = n.items.slice(0, 4).map(x => x.txt).join('\n') + (n.items.length > 4 ? `\n…i jeszcze ${n.items.length - 4}` : '');
    const title = n.items.length === 1 ? `${AGJ_FIRM} – zmiana` : `${AGJ_FIRM} – ${plN(n.items.length, 'zmiana', 'zmiany', 'zmian')}`;
    const opt = { body, tag: 'dyspozytor-zmiana', renotify: true, icon: 'icons/icon-192.png', badge: 'icons/icon-192.png', data: { url: location.href } };
    AGJ.sysN = (AGJ.sysN || 0) + 1; AGJ.sysLast = { title, body };
    const page = () => { try { const x = new Notification(title, opt); x.onclick = () => { try { window.focus(); } catch (e) { } x.close(); }; } catch (e) { } };
    if (navigator.serviceWorker && navigator.serviceWorker.getRegistration) navigator.serviceWorker.getRegistration().then(r => r && r.showNotification ? r.showNotification(title, opt).catch(page) : page(), page); else page();
  } catch (e) { }
}
async function agjAskPerm() {
  if (!('Notification' in window)) { typeof uiAlert === 'function' ? uiAlert('Ta przeglądarka nie obsługuje powiadomień systemowych. Na iPhonie: najpierw dodaj program do ekranu początkowego (Udostępnij → Do ekranu początkowego), otwórz go z ikonki i wtedy kliknij „Włącz powiadomienia”.') : toast('Ta przeglądarka nie obsługuje powiadomień', 'warn'); return; }
  try { const p = await Notification.requestPermission(); toast(p === 'granted' ? 'Powiadomienia włączone ✓' : 'Powiadomienia zablokowane – włącz je w ustawieniach przeglądarki (kłódka obok adresu → Powiadomienia → Zezwalaj)', p === 'granted' ? 'ok' : 'warn'); } catch (e) { }
  agjBellEnsure(); const pn = document.querySelector('.agjhist'); if (pn) { pn.remove(); agjHist(); }
}
const agjPermState = () => !('Notification' in window) ? 'brak' : Notification.permission;
function agjCard(n) {
  let box = document.getElementById('agjNotes'); if (!box) { box = h('div', { id: 'agjNotes', class: 'agjnotes', role: 'alert', 'aria-live': 'assertive' }); document.body.append(box); }
  const old = box.querySelector(`.agjcard[data-id="${n.id}"]`);
  const close = () => { c.remove(); agjRead(n.id); };
  const c = h('div', { class: 'agjcard', 'data-id': n.id },
    h('div', { class: 'agjhd' }, h('span', { class: 'agjic' }, '🔔'), h('b', {}, 'Zmiana od dyspozytora'), h('span', { class: 'agjtm' }, agjHms(n.t) + (n.by ? ' · ' + n.by : '')), h('button', { class: 'agjx', title: 'Zamknij', onclick: close }, '✕')),
    h('div', { class: 'agjtt' }, agjTitle(n)),
    n.items.length > 1 ? h('ul', { class: 'agjul' }, ...n.items.slice(0, AGJ_MAXL).map(x => h('li', {}, h('span', {}, x.txt), x.tg ? h('button', { class: 'agjgo', title: 'Przejdź do tego miejsca', onclick: () => agjShow(x.tg) }, 'Pokaż') : ''))) : '',
    n.items.length > AGJ_MAXL ? h('div', { class: 'agjmore' }, `…i jeszcze ${plN(n.items.length - AGJ_MAXL, 'zmiana', 'zmiany', 'zmian')} – lista w 🔔`) : '',
    h('div', { class: 'agjbt' },
      agjPermState() === 'default' ? h('button', { class: 'btn sm', title: 'Powiadomienia także wtedy, gdy program jest w tle', onclick: agjAskPerm }, '🔔 Włącz powiadomienia') : '',
      n.items[0].tg ? h('button', { class: 'btn sm', onclick: () => agjShow(n.items[0].tg) }, 'Pokaż') : '',
      h('button', { class: 'btn sm pri', onclick: close }, 'OK')));
  if (old) old.replaceWith(c); else box.prepend(c);
  [...box.querySelectorAll('.agjcard')].slice(3).forEach(x => x.remove()); // na ekranie najwyżej 3 karty – reszta w historii 🔔
}
function agjRead(id) { const st = agjStore(); for (const n of st.list) if (!id || n.id === id) n.read = true; agjStoreSet(st); agjBellEnsure(); }
function agjBellEnsure() {
  if (typeof LIVE === 'undefined' || LIVE.mode !== 'view') { const b0 = document.getElementById('agjBell'); if (b0) b0.remove(); return; }
  const ind = document.getElementById('liveInd'); if (!ind) return;
  let b = document.getElementById('agjBell');
  if (!b) { b = h('button', { id: 'agjBell', class: 'agjbell', title: 'Powiadomienia o zmianach dyspozytora – historia', onclick: () => { const p = document.querySelector('.agjhist'); if (p) p.remove(); else agjHist(); } }); }
  if (b.previousElementSibling !== ind) ind.after(b);
  const st = agjStore(); const un = st.list.filter(n => !n.read && n.room === LIVE.room).length;
  b.innerHTML = '🔔' + (un ? `<span class="agjcnt">${un > 99 ? '99+' : un}</span>` : ''); b.classList.toggle('un', !!un);
}
function agjHist() {
  const st = agjStore(); const L = st.list.filter(n => n.room === LIVE.room);
  const pn = h('div', { class: 'agjhist' });
  const perm = agjPermState();
  pn.append(h('div', { class: 'agjhd' }, h('b', {}, '🔔 Powiadomienia o zmianach'), h('button', { class: 'agjx', title: 'Zamknij', onclick: () => pn.remove() }, '✕')),
    h('div', { class: 'agjopt' },
      perm === 'granted' ? h('span', { class: 'agjok' }, '✓ Powiadomienia systemowe włączone') : perm === 'denied' ? h('span', { class: 'agjwarn' }, 'Powiadomienia zablokowane w przeglądarce (kłódka obok adresu → Powiadomienia → Zezwalaj)') : h('button', { class: 'btn sm pri', onclick: agjAskPerm }, '🔔 Włącz powiadomienia'),
      h('button', { class: 'btn sm', title: 'Krótki dźwięk przy nowej zmianie', onclick: () => { const s = agjStore(); s.sound = !s.sound; agjStoreSet(s); if (s.sound) agjBeep(); pn.remove(); agjHist(); } }, st.sound ? '🔊 Dźwięk: włączony' : '🔇 Dźwięk: wyłączony'),
      L.length ? h('button', { class: 'btn sm', onclick: () => { const s = agjStore(); s.list = s.list.filter(n => n.room !== LIVE.room); agjStoreSet(s); pn.remove(); agjBellEnsure(); agjHist(); } }, 'Wyczyść historię') : ''),
    L.length ? h('div', { class: 'agjlist' }, ...L.map(n => h('div', { class: 'agjit' + (n.read ? '' : ' un') },
      h('div', { class: 'agjtm' }, new Date(n.t).toLocaleString('pl-PL', { timeZone: 'Europe/Warsaw', day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit' }) + (n.by ? ' · ' + n.by : '')),
      h('ul', { class: 'agjul' }, ...n.items.slice(0, 12).map(x => h('li', {}, h('span', {}, x.txt), x.tg ? h('button', { class: 'agjgo', onclick: () => { pn.remove(); agjShow(x.tg); } }, 'Pokaż') : ''))),
      n.items.length > 12 ? h('div', { class: 'agjmore' }, `…i jeszcze ${n.items.length - 12}`) : ''))) : h('div', { class: 'agjempty' }, 'Na razie bez zmian. Gdy dyspozytor coś zmieni, zobaczysz tu krótki opis (np. „obieg 803-5, 16.12: pociąg 90404 – było SA133-018 z GP, jest SA138-005 z Cisowej”).'));
  document.body.append(pn); agjRead(null);
}
document.addEventListener('mousedown', e => { const p = document.querySelector('.agjhist'); if (p && !p.contains(e.target) && !(e.target.closest && e.target.closest('#agjBell'))) p.remove(); }, true);

/* „Pokaż”: otwiera zakładkę i podświetla zmienioną komórkę */
function agjShow(tg) {
  try {
    if (!tg) return;
    if (tg.view && tg.view !== 'grid') { showView(tg.view); return; }
    if (tg.tab && !sheetTabsAll().some(t => t.key === tg.tab)) { toast('Tej zakładki już nie ma', 'warn'); return; }
    if (S.view !== 'grid') showView('grid');
    if (tg.tab && curTabKey() !== tg.tab) openTab(tg.tab);
    setTimeout(() => agjFocus(tg), 120);
  } catch (e) { console.warn('agJ pokaż', e); }
}
function agjFocus(tg) {
  let td = null;
  if (tg.tab && tg.tab.startsWith('p:')) {
    if (typeof G === 'undefined' || !G.rows) return;
    let ri = tg.uid ? G.rows.findIndex(r => r.r && r.r.uid === tg.uid) : -1;
    let ci = tg.date ? G.cols.findIndex(c => c.date === tg.date) : tg.f ? G.cols.findIndex(c => c.k === tg.f) : -1;
    if (ci < 0 && tg.uid) ci = G.cols.findIndex(c => c.k === 'nr');
    if (ri < 0 && tg.date) ri = G.rows.findIndex(r => r.r);
    if (ri < 0 || ci < 0) return;
    setSel(ri, ci); td = G.tds && G.tds[ri] && G.tds[ri][ci]; AGJ.shown = { ri, ci };
  } else {
    const s = typeof SimpleSheet !== 'undefined' && SimpleSheet.active; if (!s || !s.rows) return;
    const ri = tg.id ? s.rows.findIndex(r => r && (r.id === tg.id || r.veh === tg.id)) : -1;
    let ci = tg.date ? s.cols.findIndex(c => c.date === tg.date) : tg.k ? s.cols.findIndex(c => c.k === tg.k) : -1; if (ci < 0) ci = Math.max(0, s.cols.findIndex(c => c.k === 'nr' || c.k === 'veh'));
    if (ri < 0) return; s.setSel(ri, ci); td = s.tds && s.tds[ri] && s.tds[ri][ci]; AGJ.shown = { ri, ci };
  }
  if (td) agjHl(td);
}
function agjHl(td) {
  document.querySelectorAll('.agjhlbox').forEach(x => x.remove());
  const bx = h('div', { class: 'agjhlbox' }); document.body.append(bx); td.classList.add('agjhl'); AGJ.hlTd = td; const end = Date.now() + 5000;
  const place = () => { if (!bx.isConnected) return; if (Date.now() > end) { bx.remove(); td.classList.remove('agjhl'); return; }
    const r = td.getBoundingClientRect(); if (!td.isConnected || !r.width) bx.style.display = 'none'; else { bx.style.display = ''; bx.style.cssText = `left:${r.left - 3}px;top:${r.top - 3}px;width:${r.width + 6}px;height:${r.height + 6}px`; }
    requestAnimationFrame(place); };
  place();
}
/* liveApply: w podglądzie porównaj części przed i po – opis zmian → powiadomienie */
/* w czasie liveApply widok rysuje się raz: renderAll() już wywołuje showView(widok) – drugie showView(ten sam widok) zaraz po nim pomijamy (podwójne rysowanie Pracy) */
if (typeof showView === 'function') showView = (o => function (id) {
  if (AGJ.inApply && AGJ.svDone && id === S.view) return;
  const r = o.apply(this, arguments); if (AGJ.inApply) AGJ.svDone = true; return r;
})(showView);
const agjApplyRun = (o, th, args) => { AGJ.inApply = true; AGJ.svDone = false; try { return o.apply(th, args); } finally { AGJ.inApply = false; AGJ.svDone = false; } };
if (typeof liveApply === 'function') liveApply = (o => function () {
  if (typeof LIVE === 'undefined' || LIVE.mode !== 'view') return agjApplyRun(o, this, arguments);
  const had = LIVE.got && !!(LIVE.last && LIVE.last['c~praceIds']); const prev = had ? { ...LIVE.last } : null;
  const t0 = performance.now(); const r = agjApplyRun(o, this, arguments); AGJ.applyMs = Math.round(performance.now() - t0);
  try {
    if (LIVE.got) { AGJ.fresh = Date.now(); AGJ.off = false; agjIndFresh(); }
    if (prev && LIVE.mode === 'view' && LIVE.last['c~praceIds']) {
      let ch = false; for (const k of new Set([...Object.keys(prev), ...Object.keys(LIVE.last)])) if (prev[k] !== LIVE.last[k]) { ch = true; break; }
      if (ch) { const items = agjDiff(prev, LIVE.last); AGJ.lastItems = items; if (items.length) agjNotify(items); }
    }
  } catch (e) { console.warn('agJ powiadomienia', e); }
  return r;
})(liveApply);
setTimeout(() => { try { agjBellEnsure(); } catch (e) { } }, 0);

/* ---------- wygląd ---------- */
document.head.append(h('style', {}, `
.agjnotes{position:fixed;top:104px;right:14px;z-index:9000;display:flex;flex-direction:column;gap:10px;width:min(460px,calc(100vw - 20px));pointer-events:none}
.agjcard{pointer-events:auto;background:#fff;color:#1b1b1b;border:2px solid #d4001a;border-radius:12px;box-shadow:0 10px 32px rgba(0,0,0,.35);padding:10px 12px;font-size:14px;line-height:1.35;animation:agjin .25s ease-out}
@keyframes agjin{from{transform:translateY(-10px);opacity:0}to{transform:none;opacity:1}}
.agjcard .agjhd,.agjhist .agjhd{display:flex;align-items:center;gap:8px;margin-bottom:6px}
.agjcard .agjhd b{color:#d4001a;font-size:14px}.agjtm{color:#666;font-size:12px;margin-left:auto}
.agjx{border:0;background:transparent;font-size:16px;cursor:pointer;color:#555;padding:0 4px}
.agjtt{font-weight:700;font-size:15px}
.agjul{margin:6px 0 0;padding-left:18px}.agjul li{margin:3px 0}.agjul li span{margin-right:6px}
.agjgo{font-size:12px;border:1px solid #d4001a;color:#d4001a;background:#fff;border-radius:10px;padding:0 8px;cursor:pointer}
.agjmore{color:#555;font-size:12.5px;margin-top:4px}
.agjbt{display:flex;gap:8px;justify-content:flex-end;margin-top:8px;flex-wrap:wrap}
.agjbell{position:relative;white-space:nowrap;flex:none;border:1px solid rgba(255,255,255,.35);background:rgba(255,255,255,.14);color:#fff;border-radius:12px;padding:2px 8px;font-size:14px;cursor:pointer;margin-left:4px}
.agjbell.un{background:#ffd54a;color:#000;animation:livepulse 1.6s ease-in-out infinite}
.agjcnt{display:inline-block;min-width:16px;margin-left:3px;padding:0 4px;border-radius:9px;background:#d4001a;color:#fff;font-size:11px;font-weight:700}
.agjhist{position:fixed;top:56px;right:10px;z-index:9001;width:min(520px,calc(100vw - 16px));max-height:calc(100vh - 80px);overflow:auto;background:#fff;color:#1b1b1b;border:1px solid #bbb;border-radius:12px;box-shadow:0 12px 36px rgba(0,0,0,.35);padding:10px 12px;font-size:13.5px}
.agjopt{display:flex;gap:8px;flex-wrap:wrap;align-items:center;margin-bottom:8px}.agjok{color:#1f8b3b;font-weight:700}.agjwarn{color:#c0392b}
.agjit{border-top:1px solid #e3e3e3;padding:6px 0}.agjit.un{background:#fff7d6}.agjempty{color:#555;padding:8px 0}
.agjhlbox{position:fixed;z-index:8999;pointer-events:none;border:3px solid #ff9800;border-radius:4px;box-shadow:0 0 0 4px rgba(255,152,0,.35);animation:agjhl 0.8s ease-in-out 6 alternate}
@keyframes agjhl{from{box-shadow:0 0 0 2px rgba(255,152,0,.2)}to{box-shadow:0 0 0 10px rgba(255,152,0,.55)}}
td.agjhl{background:#fff3c4 !important}
/* napis „PODGLĄD – tylko do odczytu” dziedziczył z .top::after top:0/right:0/height:48% i zasłaniał pół paska (wskaźnik na żywo) – tylko mała plakietka na dole paska */
body.liveview .top::after{top:auto;right:auto;height:auto}
.top .liveind.agjoff{animation:agjoff 1s step-end infinite}@keyframes agjoff{50%{opacity:.55}}
@media (max-width: 820px), (pointer: coarse) and (max-height: 520px){body.liveview .top .agjbell{order:-1;flex:none}.agjnotes{top:auto;bottom:10px;right:10px;left:10px;width:auto}.agjcard{font-size:15px}}
`));

/* ---------- Samouczek ---------- */
if (typeof TUT !== 'undefined') TUT.push(
  { g: 'Nowości', t: 'Podgląd na żywo: powiadomienia o zmianach dyspozytora', ic: '🔔', kw: 'powiadomienie powiadomienia zmiana dyspozytor podgląd naczelnik mistrz telefon dźwięk dzwonek historia pokaż obieg pojazd położenie włącz powiadomienia',
    s: ['Kto ma <b>link PODGLĄDU</b> (naczelnik, mistrz, dyspozytor zakładu), dostaje u siebie w programie <b>powiadomienie</b>, gdy dyspozytor coś zmieni – np. „<i>Dyspozytor Trakcji PRS Gdynia dokonał zmiany w obiegu 803-5 (GRUDZIEŃ w (D)), 16.12: pociąg 90404 – było SA133-018 z GP, jest SA138-005 z Cisowej</i>”.',
      'Powiadomienie to ramka w prawym górnym rogu (na telefonie – na dole). Zostaje, aż klikniesz <b>OK</b>. Kliknij <b>Pokaż</b> – program otworzy tę zakładkę i podświetli zmienioną komórkę.',
      'Działa w każdej Pracy (D), (C), w każdym miesiącu, w Sytuacji taborowej, PK+PH, Paliwie i Taborze. Kilka zmian naraz – jedna ramka z listą.',
      'U góry obok zielonego napisu <b>PODGLĄD</b> jest dzwonek <b>🔔</b> z liczbą nowych zmian. Kliknij go – zobaczysz historię, możesz wyłączyć <b>🔊 Dźwięk</b> i <b>Wyczyść historię</b>.',
      '<b>Na telefonie</b>: najpierw zainstaluj program z linku podglądu (<b>📱 Zainstaluj na telefonie</b>), otwórz go z ikonki, kliknij <b>🔔</b> → <b>🔔 Włącz powiadomienia</b> → <b>Zezwól</b>. Wtedy zmiany pokażą się też jako powiadomienie telefonu, gdy program jest otwarty w tle. iPhone: tylko z ikonki na ekranie początkowym (iOS 16.4 lub nowszy).',
      'Bez internetu powiadomień nie ma. Gdy internet wróci, program sam się połączy i pokaże zmiany, które w tym czasie zrobił dyspozytor. Dyspozytor, który pracuje z linku edycji, takich powiadomień nie dostaje.'],
    show: { view: 'grid', sel: '#liveInd' } },
  { g: 'Nowości', t: 'Praca na żywo: zmiana u wszystkich w 1–2 sekundy', ic: '⚡', kw: 'na żywo szybkość sekundy odświeżono brak internetu łączę połączenie ponownie telefon wybudzony',
    s: ['Zmiana wpisana przez dyspozytora trafia do wszystkich (link edycji i link podglądu) zwykle w <b>1–2 sekundy</b>.',
      'U góry na zielono: <b>PODGLĄD · odświeżono 14:05:12</b> (na telefonie: <b>odśw.</b>) – dane są aktualne na tę godzinę (program sprawdza to co 10 sekund).',
      'Na czerwono, migające: <b>brak internetu – łączę…</b> – nic nie musisz robić. Program sam połączy się ponownie (najpierw po 1 sekundzie, potem rzadziej), także gdy telefon się wybudzi albo wrócisz do programu.'] }
);
