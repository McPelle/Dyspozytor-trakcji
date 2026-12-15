/* ==========================================================================================
   agK: wagon rowerowy 120A w składzie na mapie 3D + oblot wagonu na stacjach końcowych
   - rozpoznawanie wszystkich zapisów wagonu w Pracy: „18+115b”, „18 + 115B”, „115b+18”, „18+115b+19”,
     „18+115-+19”, „120A-115+SA137-001”, „120a - 115”, „18+115 b” (wielkość liter, spacje, myślniki)
   - jedna funkcja orderForDirection(skład, kierunek) – kolejność składu od czoła do końca w kierunku jazdy:
     wagon na końcu składu (pierwszy albo ostatni) jedzie ZAWSZE z tyłu, autobusy z przodu (oblot na stacji
     końcowej); wagon w środku (autobus + wagon + autobus) – bez oblotu, skład tylko zmienia kabinę
   - mapConsist() – ta sama kolejność w zapisie dla renderera mapy 3D (który przy zmianie kabiny odwraca listę)
   - podpowiedź „🚲 oblot wagonu na stacji końcowej X” na liście pociągów obok mapy i w dymku po kliknięciu pociągu
   Mapa bierze skład wyłącznie z Pracy EZT + SA (pracaFor/getCell w mapTick) – Sytuacja taborowa nie jest używana.
   ========================================================================================== */

/* numery wagonów 120A (z tabeli danych wagonów; zapas: z taboru) */
function agkWagNums() {
  const s = new Set(Object.keys(typeof WAG120A_DATA !== 'undefined' ? WAG120A_DATA : {}));
  try { for (const f of (S && S.fleet) || []) if (isCoachVeh(f)) { const m = /-(\d{3})$/.exec(f.id); if (m) s.add(m[1]); } } catch (e) { }
  return [...s];
}
/* sprowadzenie zapisów wagonu do jednej postaci „115B” (rozpoznawanej przez resolveVeh2 – alias wagonu) */
function agkNormVeh(v) {
  if (v == null) return v;
  let s = String(v);
  if (!/120A|\d{3}\s*[-–bB]|\d{3}\s+[bB]/i.test(s)) return s;
  s = s.replace(/(^|[^0-9A-Za-z])120A\s*[-–]?\s*(\d{3})(?!\d)/gi, '$1$2B'); // „120A-115”, „120a 115” → „115B”
  const N = agkWagNums().join('|');
  if (N) {
    s = s.replace(new RegExp('(^|[+\\s])(' + N + ')\\s+B(?=\\s*(?:\\+|$))', 'gi'), '$1$2B'); // „115 b” → „115B”
    s = s.replace(new RegExp('(^|[+\\s])(' + N + ')\\s*–\\s*(?=\\+|$)', 'g'), '$1$2B'); // „115–” (półpauza) → „115B”
  }
  return s;
}
/* wpięcie w jedyny parser wpisów Pracy (vehTokens → vehTokens_) – działa wszędzie, gdzie program czyta pojazdy z Pracy */
if (typeof vehTokens_ === 'function') {
  vehTokens_ = (f => function (v) { return f.call(this, agkNormVeh(v)); })(vehTokens_);
  try { _vtC.clear(); } catch (e) { }
}

/* ---------- jedna funkcja kolejności składu ---------- */
const agkIsWag = x => !!x && (isCoachVeh(String(x)) || /^\d{3}B$/i.test(String(x)));
/* units – pojazdy w kolejności wpisu w Pracy; rev – 0/1: zmiana kabiny (kierunek jazdy przeciwny do pierwszego kursu obiegu).
   Zwraca skład od CZOŁA do KOŃCA w kierunku jazdy. */
function orderForDirection(units, rev) {
  const a = (units || []).slice(); if (rev) a.reverse();
  if (a.length < 2 || (!agkIsWag(a[0]) && !agkIsWag(a[a.length - 1]))) return a; // wagon w środku albo brak wagonu – tylko zmiana kabiny
  let i = 0; while (i < a.length && agkIsWag(a[i])) i++;
  if (i === a.length) return a; // same wagony (bez autobusu) – nic do oblotu
  let j = a.length; while (j > i && agkIsWag(a[j - 1])) j--;
  return a.slice(i, j).concat(a.slice(0, i), a.slice(j)); // autobus(y) z przodu, wagon(y) z końca składu – z tyłu
}
/* czy skład wymaga oblotu przy zmianie kierunku (wagon na końcu składu, jest też autobus) */
function needsOblot(units) {
  const a = units || []; if (a.length < 2) return false;
  if (!agkIsWag(a[0]) && !agkIsWag(a[a.length - 1])) return false;
  return a.some(x => !agkIsWag(x));
}
/* zapis dla renderera mapy 3D: renderer przy rev=1 odwraca listę (zmiana kabiny), więc podajemy odwrotność kolejności jazdy */
function mapConsist(units, rev) { const o = orderForDirection(units, rev); return rev ? o.reverse() : o; }

/* ---------- podpowiedź dyspozytorska: oblot wagonu na stacji końcowej ---------- */
function agkOblotHint(t, d) {
  if (!t || !t.r) return '';
  const p = pracaFor(d).find(p => p.obiegi.some(o => o.id === t.ob && o.rows.some(r => r.uid === t.id))); if (!p) return '';
  const ob = p.obiegi.find(o => o.id === t.ob && o.rows.some(r => r.uid === t.id));
  const units = vehTokens(getCell(p, t.id, d)).map(resolveVeh2).filter(Boolean);
  if (!needsOblot(units)) return '';
  const R = obRev(p, ob, d); const rows = ob.rows.filter(r => !r.strike && runsOn(r, d)); const i = rows.findIndex(r => r.uid === t.id); if (i < 0) return '';
  const nx = rows[i + 1], pv = rows[i - 1];
  if (t.stopped && !(+t.frac > 0) && pv && (R[pv.uid] || 0) !== (R[t.id] || 0)) return `🚲 po oblocie na st. ${t.from}: wagon z tyłu`;
  if (nx && (R[nx.uid] || 0) !== (R[t.id] || 0)) return `🚲 oblot wagonu na stacji końcowej ${t.to}`;
  return '';
}
function agkMapDay() { const d0 = MECH.nowIso(), m = MECH.nowMin(); return m < 120 ? addDays(d0, -1) : d0; }
if (typeof mapTick === 'function') mapTick = (f => function () {
  const r = f.apply(this, arguments);
  try {
    const d = agkMapDay(); const side = $('#m3side');
    for (const t of MV.list || []) {
      t.oblot = agkOblotHint(t, d);
      if (!side || !t.oblot) continue;
      const el = side.querySelector(`.m3t[data-id="${CSS.escape(String(t.id))}"]`); if (!el) continue;
      const o = el.querySelector('.agk-ob'); if (o && o.textContent === t.oblot) continue; if (o) o.remove();
      el.insertAdjacentHTML('beforeend', `<div class="agk-ob" title="Wagon rowerowy na końcu składu jedzie zawsze z tyłu – przy zmianie kierunku autobus objeżdża wagon.">${esc(t.oblot)}</div>`);
    }
  } catch (e) { console.warn('agK oblot', e); }
  return r;
})(mapTick);
if (typeof focusMapTrain === 'function') focusMapTrain = (f => function (id) {
  const r = f.apply(this, arguments);
  try { const t = (MV.list || []).find(x => x.id === id); if (t && t.oblot) setTimeout(() => toast(t.oblot, 'warn'), 50); } catch (e) { }
  return r;
})(focusMapTrain);
/* zaplecze na mapie: pojazd jadący w składzie wielu jednostek (np. wagon w „18+115b”) nie stoi jednocześnie na zapleczu */
if (typeof depotList === 'function') depotList = (f => function (d, L) {
  const busy = new Set((L || []).flatMap(t => String(t.series || '').split('+')));
  return f.apply(this, arguments).filter(x => !busy.has(x.series));
})(depotList);
document.head.insertAdjacentHTML('beforeend', '<style>.m3t .agk-ob{font-size:12px;font-weight:700;color:#0a6a3a;margin-top:2px}</style>');

/* ---------- Samouczek ---------- */
try {
  const i0 = TUT.findIndex(t => t.g === 'Nowości'); const at = i0 < 0 ? TUT.length : i0;
  TUT.splice(at, 0,
    { g: 'Nowości', t: 'Wagon rowerowy na mapie i oblot', ic: '🚲', kw: 'wagon rowerowy 120a mapa 3d oblot skład autobus kierunek stacja końcowa zmiana kabiny 115b',
      s: ['W <b>Pracy</b> wpisz skład jak zwykle, np. <b>18+115b</b> (autobus + wagon), <b>18+115b+19</b> albo <b>120A-115+SA137-001</b>. Wielkie czy małe litery i spacje nie mają znaczenia.',
        'Kliknij <b>Mapa 3D</b> – pociąg jedzie dokładnie w tym składzie.',
        'Gdy wagon jest <b>na końcu</b> składu, na stacji końcowej jest <b>oblot</b>: wagon zawsze jedzie <b>z tyłu</b>, autobus z przodu.',
        'Gdy wagon jest <b>w środku</b> (autobus + wagon + autobus) – oblotu nie ma, skład tylko zmienia kabinę.',
        'Na liście pociągów obok mapy widać podpowiedź <b>🚲 oblot wagonu na stacji końcowej …</b>.'] });
} catch (e) { console.warn('agK TUT', e); }
