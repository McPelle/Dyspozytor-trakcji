/* ======================================================================
   agW – MENU TYTUŁOWE (ekran startowy) w barwach POLREGIO
   Układ wzorowany na ekranie tytułowym z Dziewiątki (scena wektorowa w tle,
   herb, nazwa, duże przyciski). Pociąg rysuje istniejący generator GFX.trainSVG,
   herb – ASSETS.herbPR (w wersji pokazowej bez herbu: GFX.emblem).
   Pokazuje się przy starcie aplikacji (ikona na pulpicie / telefon / strona),
   nie przy otwieraniu pliku z dysku. Przycisk „🏠 Menu” otwiera je w każdej chwili.
   ====================================================================== */
const TITLE = { el: null, tick: 0 };
function titleScene(o) {
  o = o || {}; const _pp = plParts(new Date()), hr = _pp.h + _pp.mi / 60, mo = _pp.mo - 1; /* 10.44: czas polski (CET/CEST) */
  const sr = [7.7, 7.1, 6.1, 6.0, 5.1, 4.5, 4.6, 5.3, 6.2, 7.0, 7.0, 7.7][mo], ss = [15.8, 16.8, 17.8, 19.7, 20.5, 21.2, 21.1, 20.3, 19.1, 17.9, 15.9, 15.4][mo]; // Gdynia: wschód/zachód (czas lokalny)
  const ph = hr < sr - 0.7 || hr > ss + 0.9 ? 'noc' : (hr < sr + 0.8 || hr > ss - 0.8 ? 'zmierzch' : 'dzien');
  const SKY = { noc: ['#07090d', '#141821', '#3a0a12', '#15171c'], zmierzch: ['#1b2440', '#5b2a4a', '#d5462e', '#2a1c1c'], dzien: ['#3e7fc1', '#86b6e0', '#e8eef3', '#4a4f57'] }[ph];
  const snow = mo === 11 || mo <= 1 || o.snow;
  const st = [];
  for (let i = 0; i < 46; i++) { const x = (i * 97.3) % 1200, y = (i * 53.7) % 300, r = (i % 5 === 0) ? 1.6 : 0.9; st.push(`<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${r}" fill="#fff" opacity="${(0.25 + (i % 4) * 0.15).toFixed(2)}"/>`); }
  const masts = [];
  for (const x of [40, 190, 1010, 1160]) { masts.push(`<rect x="${x - 3}" y="250" width="6" height="250" fill="#1a1d22"/><rect x="${x - 3}" y="262" width="70" height="5" fill="#1a1d22"/><rect x="${x + 60}" y="262" width="4" height="16" fill="#1a1d22"/>`); }
  // tory w perspektywie (zbieżne do punktu na horyzoncie)
  const vx = 600, vy = 455, rails = [];
  for (const b of [-560, -470, 470, 560, -150, -60, 60, 150]) rails.push(`<line x1="${vx + b * 0.04}" y1="${vy}" x2="${vx + b * 2.2}" y2="900" stroke="#9aa3ad" stroke-width="3" opacity=".55"/>`);
  const sleepers = [];
  for (let i = 1; i < 16; i++) { const t = Math.pow(i / 16, 1.8), y = vy + (900 - vy) * t, w = 40 + 1300 * t; sleepers.push(`<rect x="${vx - w / 2}" y="${y.toFixed(1)}" width="${w.toFixed(1)}" height="${(2 + 9 * t).toFixed(1)}" fill="#2a2e35" opacity=".8"/>`); }
  return `<svg viewBox="0 0 1200 900" preserveAspectRatio="xMidYMid slice" width="100%" height="100%" aria-hidden="true">
  <defs>
    <linearGradient id="twSky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${SKY[0]}"/><stop offset=".55" stop-color="${SKY[1]}"/><stop offset=".8" stop-color="${SKY[2]}"/><stop offset="1" stop-color="${SKY[3]}"/></linearGradient>
    <radialGradient id="twSun" cx=".5" cy=".53" r=".55"><stop offset="0" stop-color="#ff5a4a" stop-opacity=".55"/><stop offset=".45" stop-color="#d5001c" stop-opacity=".22"/><stop offset="1" stop-color="#d5001c" stop-opacity="0"/></radialGradient>
    <radialGradient id="twVig" cx=".5" cy=".45" r=".8"><stop offset=".55" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".6"/></radialGradient>
    <linearGradient id="twGround" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1c1f25"/><stop offset="1" stop-color="#0c0d10"/></linearGradient>
  </defs>
  <rect width="1200" height="900" fill="url(#twSky)"/>
  ${ph === 'noc' ? st.join('') : ''}
  <rect width="1200" height="900" fill="url(#twSun)" opacity="${ph === 'dzien' ? .25 : 1}"/>${ph === 'dzien' ? '<circle cx="930" cy="150" r="46" fill="#fff6d6" opacity=".9"/>' : ph === 'noc' ? '<circle cx="960" cy="120" r="30" fill="#f4f1e6" opacity=".9"/><circle cx="972" cy="112" r="28" fill="' + SKY[0] + '"/>' : ''}
  <path d="M0 455 L90 430 L170 445 L260 418 L340 440 L430 425 L520 447 L600 438 L690 450 L780 422 L860 444 L950 428 L1040 446 L1120 432 L1200 448 L1200 470 L0 470 Z" fill="#14161b" opacity=".9"/>
  <rect x="0" y="455" width="1200" height="445" fill="url(#twGround)"/>${snow ? '<rect x="0" y="455" width="1200" height="445" fill="#e9eef3" opacity=".22"/><path d="M0 455 L1200 455 L1200 470 L0 470Z" fill="#f4f7fa" opacity=".5"/>' : ''}
  ${sleepers.join('')}${rails.join('')}
  ${masts.join('')}
  <path d="M0 270 Q 300 292 600 270 T 1200 270" stroke="#3a3f47" stroke-width="2" fill="none"/>
  <path d="M0 280 Q 300 302 600 280 T 1200 280" stroke="#3a3f47" stroke-width="1.4" fill="none"/>
  <g class="tw-sem" transform="translate(1085 395)" style="cursor:pointer"><title>${esc(o.sigT || '')}</title><rect x="-6" y="0" width="12" height="110" fill="#1a1d22"/><rect x="-22" y="-60" width="44" height="78" rx="8" fill="#0d0f12" stroke="#3a3f47" stroke-width="2"/><circle cx="0" cy="-44" r="9" fill="#33373e"/><circle cx="0" cy="-20" r="9" fill="${o.sig || '#2bd46b'}"/><circle cx="0" cy="-20" r="26" fill="${o.sig || '#2bd46b'}" opacity=".22"/><circle cx="0" cy="4" r="9" fill="#33373e"/></g>
  <rect width="1200" height="900" fill="url(#twVig)"/>
</svg>${snow ? '<div class="tw-snow"></div><div class="tw-snow b"></div>' : ''}`;
}
function titleGo(kind) {
  titleClose();
  try {
    if (kind === 'start') { const v = S.view && S.view !== 'title' ? S.view : 'grid'; titleLoading('Wczytywanie…', 800).then(() => showView(v)); return; }
    if (['mapa', 'tabor', 'rozklad', 'ust'].includes(kind)) { showView(kind); return; }
    if (kind === 'tut') { tutOpen(); return; }
    showView('grid');
    if (kind === 'p') { openTab('p:' + S.cur); return; }
    const tabs = sheetTabs(), today = todayIso();
    const pick = tabs.filter(t => t.key[0] === kind);
    const t = pick.find(x => x.key.includes(today)) || (kind === 'y' ? pick.filter(x => x.key.slice(2) <= today).pop() : null) || pick[0];
    if (t) openTab(t.key); else toast('Brak takiej zakładki w tym miesiącu', 'warn');
  } catch (e) { console.warn('menu', e); }
}
function titleClose() {
  if (!TITLE.el) return; clearInterval(TITLE.tick); const el = TITLE.el; TITLE.el = null;
  el.classList.add('out'); setTimeout(() => el.remove(), 380);
  removeEventListener('keydown', titleKey, true);
}
function titleKey(e) {
  if (!TITLE.el) return;
  if (e.key === 'Enter' || e.key === 'Escape') { e.preventDefault(); e.stopImmediatePropagation(); titleGo('start'); return; }
  const m = { '1': 'p', '2': 'y', '3': 'k', '4': 'f', '5': 'l', '6': 'mapa', '7': 'tabor', '8': 'rozklad', '9': 'tut', '0': 'ust' }[e.key];
  if (m && !e.ctrlKey && !e.altKey && !e.metaKey) { e.preventDefault(); e.stopImmediatePropagation(); titleGo(m); return; }
  e.stopImmediatePropagation(); // menu na wierzchu – klawisze nie trafiają do arkusza pod spodem
}
/* stan dnia z danych programu: kursy, tabor, drużyny, przeglądy, rozkład – na tablicę i semafor */
function titleStats() {
  const R = { ok: 1 }, iso = d => plIso(d), t0 = new Date(), t1 = new Date(Date.now() + 864e5), D0 = iso(t0), D1 = iso(t1);
  const day = d => { let run = 0, veh = 0, crew = 0; for (const p of S.prace || []) { if (!pracaDates(p).includes(d)) continue; for (const ob of p.obiegi) for (const r of ob.rows) { if (!runsOn(r, d) || r.strike) continue; run++; const v = getCell(p, r.uid, d); if (v && v !== 'X') veh++; if (r.sl && (r.m1 || r.m2)) crew++; } } return { run, veh, crew }; };
  try { R.d0 = day(D0); R.d1 = day(D1); } catch (e) { }
  try { let late = 0, due0 = 0, due1 = 0; for (const f of S.fleet || []) { const F = MECH.forecast(f.id); for (const x of F.by[D0] || []) { due0++; if (x.k === 'late') late++; } for (const x of F.by[D1] || []) { due1++; if (x.k === 'late') late++; } } R.pk = { due0, due1, late }; } catch (e) { }
  try { const pf = S.planFile; if (pf && pf.to) { R.planTo = pf.to; R.planLeft = Math.round((new Date(pf.to + 'T12:00') - new Date(D0 + 'T12:00')) / 864e5); } } catch (e) { }
  try { const w = typeof wxAt === 'function' && WX.data ? wxAt(0, null, null, true) : null; if (w && w.temp != null) R.wx = w; } catch (e) { }
  const miss1 = R.d1 ? R.d1.run - R.d1.veh : 0;
  if ((R.pk && R.pk.late) || miss1 > 0) { R.sig = '#ff3030'; R.sigT = 'Semafor „Stój” – na jutro są braki: ' + (miss1 > 0 ? miss1 + ' kurs(ów) bez taboru' : '') + (R.pk && R.pk.late ? (miss1 > 0 ? ', ' : '') + R.pk.late + ' przegląd(ów) po terminie' : '') + '. Kliknij – Gotowość na jutro (F9).'; }
  else if (R.pk && R.pk.due1) { R.sig = '#ffc400'; R.sigT = 'Semafor „Ostrożnie” – jutro przeglądy do zrobienia: ' + R.pk.due1 + '. Kliknij – Gotowość na jutro (F9).'; }
  else { R.sig = '#2bd46b'; R.sigT = 'Semafor „Droga wolna” – na jutro wszystko obsadzone. Kliknij – Gotowość na jutro (F9).'; }
  return R;
}
/* znak wodny na całym tle: EN57ALd-2208 („Aldona”, najnowszy EZT w Gdyni) + SA138-005 – rysunki z generatora taboru */
function titleWatermark() {
  if (!window.GFX) return '';
  try {
    const W1 = 1180, W2 = 520, a = GFX.trainSVG('EN57ALd-2208', { width: W1 }), b = GFX.trainSVG('SA138-005', { width: W2 });
    const vb = x => { const m = /viewBox="([\d.\s-]+)"/.exec(x); return m ? m[1].split(/\s+/).map(Number) : [0, 0, 100, 20]; };
    const ha = W1 * vb(a)[3] / vb(a)[2], hb = W2 * vb(b)[3] / vb(b)[2], H = Math.max(ha, hb);
    const put = (x, w, y, h) => x.replace(/^<svg[^>]*?viewBox=/, `<svg xmlns="http://www.w3.org/2000/svg" x="${w}" y="${y}" width="${h}" viewBox=`);
    const TW = W1 + W2 + 140, TH = Math.round(H + 70);
    const tile = `<svg xmlns="http://www.w3.org/2000/svg" width="${TW}" height="${TH}">${put(a, 0, H - ha, W1)}${put(b, W1 - 4, H - hb, W2)}<rect x="0" y="${H + 6}" width="${W1 + W2}" height="3" fill="#8a929c"/></svg>`;
    TITLE.wmW = TW; TITLE.wmH = TH;
    return 'url("data:image/svg+xml;charset=utf-8,' + encodeURIComponent(tile) + '")';
  } catch (e) { return ''; }
}
function titleClock() { // zegar dworcowy (tarcza jak na peronie, czerwony sekundnik z „lizakiem”)
  let m = ''; for (let i = 0; i < 60; i++) { const a = i * 6 * Math.PI / 180, l = i % 5 ? 4 : 11, w = i % 5 ? 1.6 : 4.2; m += `<line x1="${(50 + 44 * Math.sin(a)).toFixed(2)}" y1="${(50 - 44 * Math.cos(a)).toFixed(2)}" x2="${(50 + (44 - l) * Math.sin(a)).toFixed(2)}" y2="${(50 - (44 - l) * Math.cos(a)).toFixed(2)}" stroke="#111" stroke-width="${w}"/>`; }
  return `<svg viewBox="0 0 100 100" class="tw-clk"><circle cx="50" cy="50" r="49" fill="#fff" stroke="#2b2f35" stroke-width="2"/>${m}<g class="h"><rect x="47.6" y="22" width="4.8" height="32" fill="#111"/></g><g class="m"><rect x="48.3" y="9" width="3.4" height="45" fill="#111"/></g><g class="s"><rect x="49.3" y="10" width="1.4" height="50" fill="#d5001c"/><circle cx="50" cy="16" r="4.4" fill="#d5001c"/></g><circle cx="50" cy="50" r="2.6" fill="#111"/></svg>`;
}
/* 10.34: tło menu – grafit POLREGIO + tory w perspektywie (bez zdjęcia) */
function twRailSVG() {
  const W = 1600, H = 900, vx = 800, vy = 330; let g = '';
  const rails = [[-1700, -1380], [-620, -300], [300, 620], [1380, 1700]];
  for (const [a, b] of rails) {
    for (const x of [a, b]) g += `<line x1="${vx}" y1="${vy}" x2="${vx + x}" y2="${H}" class="r"/>`;
    for (let i = 1; i <= 26; i++) { const t = Math.pow(i / 26, 2.2), y = vy + (H - vy) * t, xa = vx + a * t, xb = vx + b * t, ex = (xb - xa) * .12; g += `<line x1="${(xa - ex).toFixed(1)}" y1="${y.toFixed(1)}" x2="${(xb + ex).toFixed(1)}" y2="${y.toFixed(1)}" class="s" style="stroke-width:${(0.6 + 5 * t).toFixed(2)}"/>`; }
  }
  for (let k = -3; k <= 3; k++) { if (!k) continue; const x = vx + k * 260; g += `<line x1="${vx + k * 40}" y1="${vy - 70}" x2="${x}" y2="${vy - 260}" class="c"/>`; }
  g += `<line x1="0" y1="${vy}" x2="${W}" y2="${vy}" class="hz"/>`;
  return `<svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMax slice" aria-hidden="true"><defs><linearGradient id="twrf" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset=".45" stop-color="#fff" stop-opacity=".6"/><stop offset="1" stop-color="#fff" stop-opacity="1"/></linearGradient><mask id="twrm"><rect width="${W}" height="${H}" fill="url(#twrf)"/></mask></defs><g mask="url(#twrm)">${g}</g></svg>`;
}
/* 10.34: „Czy wiesz, że…” – ciekawostki kolejowe + porady z Samouczka, zmieniane przyciskiem */
const TW_FACTS = [
  'EN57 to najliczniej zbudowany polski elektryczny zespół trakcyjny – Pafawag we Wrocławiu produkował go w latach 1961–1993, powstało ponad 1400 składów.',
  'EN57AL i EN57ALd to zmodernizowane EN57 – mają nowe napędy, nowe wnętrze i oszczędniejsze silniki.',
  'Nasze szynobusy są z dwóch fabryk: SA136 to Pesa z Bydgoszczy, a SA137 i SA138 – Newag z Nowego Sącza. Jeżdżą tam, gdzie nie ma sieci trakcyjnej.',
  'Sieć trakcyjna na polskich kolejach ma napięcie 3 kV prądu stałego.',
  'Rozstaw szyn na torach normalnych w Polsce to 1435 mm.',
  'POLREGIO to dawne Przewozy Regionalne – nazwę zmieniono w 2017 roku.',
  'Zegar w menu zawsze pokazuje czas polski – także gdy telefon lub komputer ma ustawioną inną strefę.',
  'W menu klawisze 1–9 i 0 otwierają kafelki, a Enter – „Rozpocznij pracę”.',
  'Ctrl+Z cofa ostatnią zmianę w tabeli, a Ctrl+Y ją przywraca – jak w Excelu.',
  'Nowa łatka pobiera się sama na czerwonym ekranie startowym – Twoje dane zostają bez zmian.',
  'Program sam robi kopie zapasowe – przywrócisz je w Ustawieniach.',
  'Przycisk 🏠 Menu na górnym pasku otwiera to menu w każdej chwili.',
  'Na telefonie menu i tabele przewijasz palcem – program działa jak na komputerze.'
];
function twTipShow(el, step) {
  const box = el.querySelector('.tw-tip'); if (!box) return;
  let tuts = []; try { tuts = (typeof TUT !== 'undefined' ? TUT : []).map((t, i) => ({ t, i })).filter(x => x.t && x.t.g !== 'Nowości' && x.t.t); } catch (e) { }
  const pool = TW_FACTS.map(f => ({ f })).concat(tuts.map(x => ({ f: String(x.t.t).replace(/<[^>]+>/g, ''), i: x.i })));
  if (TITLE.tip == null) TITLE.tip = Math.floor(Math.random() * pool.length);
  TITLE.tip = (TITLE.tip + step) % pool.length; const it = pool[TITLE.tip];
  box.querySelector('.tw-tipt').textContent = it.f; const go = box.querySelector('.tw-tipgo'); go.hidden = it.i == null; if (it.i != null) go.dataset.tip = it.i;
}
function titleOpen() {
  try { if (window.tutN35put) tutN35put(); } catch (e) { }
  if (TITLE.el) return;
  const A = (typeof ASSETS !== 'undefined' && ASSETS) || {};
  const herb = A.herbPR || A.logo || (window.GFX ? 'data:image/svg+xml;utf8,' + encodeURIComponent(GFX.emblem(400)) : '');
  const firm = A.herbPR ? 'POLREGIO · Pomorski Zakład w Gdyni' : 'Pomorski Zakład w Gdyni';
  const ST = titleStats();
  TITLE.n = ((TITLE.n | 0) + 1); const runner = TITLE.n % 2 ? 'EN57ALd-2208' : 'SA138-005';
  let train = ''; try { train = window.GFX ? GFX.trainSVG(runner, { width: runner[0] === 'E' ? 1100 : 560 }) : ''; } catch (e) { }
  const ver = (document.querySelector('meta[name="app-ver"]') || {}).content || '';
  const vtxt = (document.querySelector('.appver') || {}).textContent || '';
  const who = String((S.settings && S.settings.dyspozytor) || '').trim();
  const hr = +new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Warsaw', hour: 'numeric', hourCycle: 'h23' }).format(new Date()), hi = hr < 5 ? 'Spokojnej nocnej zmiany' : hr < 10 ? 'Dzień dobry' : hr < 18 ? 'Miłej służby' : hr < 22 ? 'Dobry wieczór' : 'Spokojnej nocnej zmiany';
  const tiles = [
    ['p', '🚆', 'Praca', 'Obiegi D / C, służby, pojazdy', '1'],
    ['y', '📋', 'Sytuacja taborowa', 'Położenie i stan pojazdów', '2'],
    ['k', '🔧', 'PK+PH', 'Przeglądy P1 / P2 / PH', '3'],
    ['f', '⛽', 'Paliwo', 'Tankowania SA', '4'],
    ['l', '🔢', 'Liczniki', 'Stany km jednostek', '5'],
    ['mapa', '🗺️', 'Mapa 3D', 'Pociągi na żywo, pogoda', '6'],
    ['tabor', '🚃', 'Tabor', 'Karty pojazdów', '7'],
    ['rozklad', '📥', 'Rozkład / import', 'Nowy plan obiegów', '8'],
    ['tut', '📖', 'Samouczek', 'Instrukcja krok po kroku', '9'],
    ['ust', '⚙️', 'Ustawienia', 'Dyspozytor, kopia, PLK', '0'],
  ];
  const n = x => (x == null ? '–' : String(x));
  const board = [
    ['DZIŚ', ST.d0 ? `${n(ST.d0.run)} kursów · tabor ${n(ST.d0.veh)} · drużyny ${n(ST.d0.crew)}` : '–', 'p', ST.d0 && ST.d0.veh < ST.d0.run ? 'warn' : ''],
    ['JUTRO', ST.d1 ? `${n(ST.d1.run)} kursów · tabor ${n(ST.d1.veh)} · drużyny ${n(ST.d1.crew)}` : '–', 'ready', ST.d1 && ST.d1.veh < ST.d1.run ? 'err' : ''],
    ['PRZEGLĄDY', ST.pk ? `dziś ${ST.pk.due0} · jutro ${ST.pk.due1}${ST.pk.late ? ' · po terminie ' + ST.pk.late : ''}` : '–', 'k', ST.pk && ST.pk.late ? 'err' : (ST.pk && ST.pk.due1 ? 'warn' : '')],
    ['ROZKŁAD', ST.planTo ? `ważny do ${ST.planTo.split('-').reverse().join('.')}${ST.planLeft >= 0 ? ' · zostało ' + ST.planLeft + ' dni' : ' · NIEAKTUALNY'}` : 'wczytany w programie', 'rozklad', ST.planLeft != null && ST.planLeft < 14 ? 'warn' : ''],
  ];
  if (ST.wx) board.push(['POGODA', `Gdynia ${ST.wx.ic || ''} ${Math.round(ST.wx.temp)}°C · ${ST.wx.txt || ''}`, 'mapa', '']);
  let tip = null; try { const L = (typeof TUT !== 'undefined' ? TUT : []).map((t, i) => ({ t, i })).filter(x => x.t && x.t.g !== 'Nowości' && x.t.t); tip = L[Math.floor(Date.now() / 864e5) % L.length]; } catch (e) { }
  const el = h('div', { id: 'titleMenu', class: 'twov' + (A.wmALd && A.wmSA ? ' photo' : ''), role: 'dialog', 'aria-label': 'Menu tytułowe' });
  const wm = (A.wmALd && A.wmSA) ? '' : titleWatermark(); if (wm) { el.style.setProperty('--twwm', wm); const k = innerWidth < 700 ? 0.55 : 0.8; el.style.setProperty('--twws', Math.round(TITLE.wmW * k) + 'px'); el.style.setProperty('--twwh', Math.round(TITLE.wmH * k * 2) + 'px'); }
  el.innerHTML = `<div class="tw-bgrail">${twRailSVG()}</div>${A.wmALd && A.wmSA ? `<div class="tw-wmph"><img class="sa" alt="" src="${A.wmSA}"><img class="ald" alt="" src="${A.wmALd}">${A.wmEN57 ? `<img class="en57" alt="" src="${A.wmEN57}">` : ''}${A.wmSA137 ? `<img class="sa137" alt="" src="${A.wmSA137}">` : ''}</div>` : '<div class="tw-wm"></div>'}
  <div class="tw-scene">${titleScene(ST)}<div class="tw-train">${train}</div>
    <div class="tw-clkbox" title="Zegar dworcowy – czas polski">${titleClock()}</div>
    <div class="tw-hero">
      <div class="tw-crest"><img alt="" src="${herb}"></div>
      <h1 class="tw-title">DYSPOZYTOR TRAKCJI</h1>
      <div class="tw-sub"><i></i><span>${esc(firm)}</span><i></i></div>
      <div class="tw-pill">PRS Gdynia</div>
    </div>
  </div>
  <div class="tw-panel">
    <div class="tw-info"><span class="tw-hi">${hi}${who ? ', <b>' + esc(who) + '</b>' : ''}!</span><span class="tw-date"></span><span class="tw-clock"></span></div>
    <div class="tw-upd" hidden><div class="tw-updt"></div><div class="tw-updbar"><i></i></div><div class="tw-updp"></div></div>
    <button class="tw-start" data-k="start"><b>▶</b><span><small>Wejdź do programu</small>Rozpocznij pracę</span><kbd>Enter</kbd></button>
    <div class="tw-grid">${tiles.map(([k, ic, t, d, nn]) => `<button class="tw-tile" data-k="${k}"><em>${ic}</em><span><b>${t}</b><small>${d}</small></span><kbd>${nn}</kbd></button>`).join('')}</div>
    <div class="tw-tip"><em>💡</em><span><small>Czy wiesz, że…</small><b class="tw-tipt"></b></span><button class="tw-tipgo" hidden>Pokaż ›</button><button class="tw-tipnx" title="Następna ciekawostka">Następna ›</button></div>
    <div class="tw-foot"><span>${esc(vtxt || ('wersja ' + ver))}</span></div>
  </div>`;
  el.addEventListener('click', e => {
    if (e.target.closest('.tw-tipnx')) { twTipShow(el, 1); return; }
    const tp = e.target.closest('.tw-tipgo'); if (tp) { const i = +tp.dataset.tip; titleClose(); tutOpen(i); return; }
    if (e.target.closest('.tw-sem')) { titleClose(); readyDlg(); return; }
    const b = e.target.closest('button[data-k]'); if (!b) return; if (b.dataset.k === 'ready') { titleClose(); readyDlg(); return; } titleGo(b.dataset.k);
  });
  twTipShow(el, 0);
  document.body.append(el); TITLE.el = el;
  const upd = () => { const d = new Date(), TZ = 'Europe/Warsaw'; const dd = el.querySelector('.tw-date'), cc = el.querySelector('.tw-clock'); if (dd) dd.textContent = d.toLocaleDateString('pl-PL', { timeZone: TZ, weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }); if (cc) cc.textContent = d.toLocaleTimeString('pl-PL', { timeZone: TZ, hour: '2-digit', minute: '2-digit', second: '2-digit' });
    const P = Object.fromEntries(new Intl.DateTimeFormat('en-GB', { timeZone: TZ, hour: 'numeric', minute: 'numeric', second: 'numeric', hourCycle: 'h23' }).formatToParts(d).map(x => [x.type, x.value])); /* czas polski (CET/CEST) niezależnie od strefy urządzenia */
    const s = +P.second, m = +P.minute + s / 60, hh = (+P.hour % 12) + m / 60, rot = (q, a) => { const g = el.querySelector('.tw-clk .' + q); if (g) g.setAttribute('transform', `rotate(${a} 50 50)`); };
    rot('s', s * 6); rot('m', m * 6); rot('h', hh * 30); };
  upd(); TITLE.tick = setInterval(upd, 1000);
  addEventListener('keydown', titleKey, true);
  titleUpdDone(el);
  setTimeout(() => { const b = el.querySelector('.tw-start'); b && b.focus({ preventScroll: true }); }, 50);
}
/* przycisk „🏠 Menu” w górnym pasku + pokaz przy starcie (aplikacja / strona; nie przy pliku z dysku – testy) */
(function () {
  const go = () => {
    try {
      const nav = document.querySelector('.stut'); if (nav && !document.querySelector('.stitle')) nav.before(h('button', { class: 'btn sm stitle', title: 'Menu tytułowe – szybkie przejście do Pracy, Sytuacji, PK+PH…', onclick: () => titleOpen(), html: '🏠 Menu' }));
      const app = matchMedia('(display-mode: standalone)').matches || matchMedia('(display-mode: window-controls-overlay)').matches || navigator.standalone;
      const force = /[?&#]menu\b/.test(location.href);
      if (force || ((app || /^https?:$/.test(location.protocol)) && !/[?&#]podglad|view=1/.test(location.href))) titleBoot();
    } catch (e) { console.warn('menu', e); }
  };
  document.readyState === 'loading' ? addEventListener('DOMContentLoaded', () => setTimeout(go, 0)) : setTimeout(go, 0);
})();

/* 10.33: łatka na ekranie startowym – pasek pobierania, potem ekran „Wczytywanie…” (jak w Dziewiątce) i nowa wersja */
function twSplash(txt) {
  const A = (typeof ASSETS !== 'undefined' && ASSETS) || {};
  const crest = A.herbPR || A.logo || '';
  const firm = A.herbPR ? 'POLREGIO · Pomorski Zakład w Gdyni' : 'Pomorski Zakład w Gdyni';
  return h('div', { class: 'twload', role: 'status', html: `<div class="twl-bg"></div><div class="twl-box">${crest ? `<img class="twl-crest" alt="" src="${crest}">` : `<div class="twl-crest twl-svg">${typeof GFX !== 'undefined' && typeof GFX.emblem === 'function' ? GFX.emblem(400) : ''}</div>`}<div class="twl-name">DYSPOZYTOR TRAKCJI</div><div class="twl-line"></div><div class="twl-sub">PRS Gdynia</div><div class="twl-row"><span class="twl-spin"></span><span class="twl-txt">${esc(txt)}</span></div><div class="tw-upd twl-upd" hidden><div class="tw-updt"></div><div class="tw-updbar"><i></i></div><div class="tw-updp"></div></div></div><div class="twl-foot">${esc(firm)}</div><div class="twl-livery"><i></i><b></b><u></u></div>` });
}
function titleLoading(txt, ms) {
  return new Promise(res => {
    const ov = twSplash(txt);
    document.body.append(ov);
    setTimeout(() => { res(); ov.classList.add('out'); setTimeout(() => ov.remove(), 260); }, ms);
  });
}
/* 10.34: ekran startowy przy każdym uruchomieniu (~1 s); gdy jest nowa łatka – pasek pobierania na nim, potem nowa wersja */
async function titleBoot() {
  if (TITLE.el || document.querySelector('.twload')) return;
  const ov = twSplash('Wczytywanie…'); document.body.append(ov);
  const t0 = Date.now(), wait = ms => new Promise(r => setTimeout(r, ms));
  let res = 'none';
  try { const pr = titleUpd(ov, true); res = await Promise.race([pr, wait(3000).then(() => 'slow')]); if (res === 'slow' && ov.classList.contains('upd')) res = await pr; } catch (e) { }
  if (res === 'reload') return; // pobrano – zaraz nowa wersja
  if (res === 'fail') await wait(1800);
  const left = 1000 - (Date.now() - t0); if (left > 0) await wait(left);
  titleOpen(); ov.classList.add('out'); setTimeout(() => ov.remove(), 300);
}
function titleUpdDone(el) {
  /* 10.35: bez okienka „Zainstalowano” – na dole menu przycisk „📰 Co nowego” (po świeżej łatce wyróżniony na czerwono) */
  let d = ''; try { d = sessionStorage.getItem('twUpdDone') || ''; sessionStorage.removeItem('twUpdDone'); } catch (e) { }
  try { if (window.tutN35put) tutN35put(); const i = (typeof TUT !== 'undefined' ? TUT : []).findIndex(x => x && x.g === 'Nowości' && /^Łatka /.test(x.t || ''));
    const foot = el.querySelector('.tw-foot'); if (i < 0 || !foot || foot.querySelector('.tw-news')) return; const T = TUT[i];
    const v = (String(T.t || '').match(/^Łatka ([\d.]+)/) || [])[1] || '';
    const b = h('button', { class: 'tw-news' + (d ? ' fresh' : ''), title: 'Otwórz opis zmian w Samouczku' }, '📰 Co nowego' + (v ? ' w łatce ' + v : '') + ' ›');
    b.addEventListener('click', e => { e.stopPropagation(); titleClose(); tutOpen(i); }); foot.prepend(b); } catch (e) { }
}
async function titleUpd(el, boot) {
  if (typeof APP_VER === 'undefined' || !APP_VER || !/^https?:$/.test(location.protocol) || /claude/.test(location.hostname) || !navigator.onLine) return 'none';
  let v = '';
  try { const r = await fetch(new URL('ver.txt', location.href).pathname + '?v=' + Date.now(), { cache: 'no-store' }); if (!r.ok) return 'none'; v = (await r.text()).trim(); } catch (e) { return 'none'; }
  if (!/^[0-9a-f]{6,40}$/.test(v) || v === APP_VER) return 'none';
  if (boot) { el.classList.add('upd'); const rt = el.querySelector('.twl-txt'); if (rt) rt.textContent = 'Jest nowa łatka – pobieram…'; }
  try { UPD_SHOWN = true; } catch (e) { }
  const box = el.querySelector('.tw-upd'), bar = box && box.querySelector('i'), t = box && box.querySelector('.tw-updt'), p = box && box.querySelector('.tw-updp');
  const show = (pct, txt) => { if (!box) return; box.hidden = false; bar.style.width = pct + '%'; t.textContent = 'Pobieranie nowej łatki… ' + Math.floor(pct) + '%'; if (txt) p.textContent = txt; };
  const fail = () => { if (box) { box.classList.add('err'); t.textContent = 'Nie udało się pobrać łatki – spróbuję później'; p.textContent = 'Program działa normalnie na obecnej wersji.'; } try { UPD_SHOWN = false; } catch (e) { } return 'fail'; };
  show(0, 'Nie zamykaj programu – to potrwa chwilę. Dane zostają bez zmian.');
  try {
    const r = await fetch(new URL('index.html', location.href).pathname + '?v=' + v, { cache: 'no-store' });
    if (!r.ok || !r.body) return fail();
    const cl = +(r.headers.get('content-length') || 0), enc = r.headers.get('content-encoding');
    const est = (!enc && cl) ? cl : Math.max(cl, document.documentElement.outerHTML.length);
    const rd = r.body.getReader(), parts = []; let got = 0;
    for (;;) { const { done, value } = await rd.read(); if (done) break; parts.push(value); got += value.length; show(Math.min(99, got / est * 100)); }
    const buf = new Uint8Array(got); let o = 0; for (const c of parts) { buf.set(c, o); o += c.length; }
    const txt = new TextDecoder().decode(buf);
    if (!txt.includes('name="app-ver" content="' + v + '"') || !/<\/html>\s*$/i.test(txt)) return fail();
    try { const c = await caches.open('dyspozytor-v3'); await c.put(new URL('index.html', location.href).pathname.replace(/[^/]*$/, '') + 'index.html', new Response(buf, { headers: { 'content-type': 'text/html; charset=utf-8' } })); } catch (e) { }
    const ls = [...txt.matchAll(/Łatka (\d+)\.(\d+)/g)].map(m => [+m[1], +m[2]]).sort((a, b) => b[0] - a[0] || b[1] - a[1])[0];
    const name = ls ? 'łatkę ' + ls[0] + '.' + ls[1] : 'nową wersję';
    show(100, 'Pobrano ' + name + '.'); t.textContent = 'Pobrano ' + name + ' – 100%';
    try { sessionStorage.setItem('twUpdDone', name); } catch (e) { }
    if (boot) { const rt = el.querySelector('.twl-txt'); setTimeout(() => { if (rt) rt.textContent = 'Instaluję ' + name + '… Wczytywanie…'; }, 500); setTimeout(() => { try { UPD_V = v; updGo(v); } catch (e) { try { save(); } catch (e2) { } location.reload(); } }, 1700); return 'reload'; } /* 10.53: updGo = adres ?v= (bez starej kopii serwera) */
    if (!TITLE.el) { try { UPD_SHOWN = false; UPD_V = v; updFound(); } catch (e) { } return 'none'; } // już pracuje – zwykły pasek „Odśwież”
    setTimeout(() => titleLoading('Instaluję ' + name + '… Wczytywanie…', 1200).then(() => { try { UPD_V = v; updGo(v); } catch (e) { try { save(); } catch (e2) { } location.reload(); } }), 500);
    return 'reload';
  } catch (e) { return fail(); }
}

/* 10.35 (propozycja 41): kto dyżuruje – pytanie przy pierwszym wejściu, zmiana kliknięciem nazwiska na górnym pasku.
   Nazwisko jest osobiste (LIVE_KEEP_SET) i wpisuje się samo w kolumnie DYSPOZYTOR przy nowym tankowaniu w PALIWIE. */
function dyspPick(first) {
  const cur = String(S.settings.dyspozytor || '').trim().toUpperCase();
  const set = n => { n = String(n || '').trim().toUpperCase(); S.settings.dyspozytor = n; S.settings.dyspAsk = 1; save(); try { renderDyspName(); } catch (e) { } closeModal(); if (n) toast('Dyspozytor: ' + n + ' – wpisze się sam w PALIWIE przy nowym tankowaniu'); };
  const inp = h('input', { type: 'text', placeholder: 'albo wpisz nazwisko i Enter', style: 'width:100%;margin-top:10px;text-transform:uppercase;font-size:15px;padding:8px' });
  inp.addEventListener('keydown', e => { if (e.key === 'Enter' && inp.value.trim()) { e.preventDefault(); set(inp.value); } });
  const L = dyspList();
  const box = h('div', { class: 'dpk' }, ...L.map(n => h('button', { class: 'btn' + (n === cur ? ' pri' : ''), style: `border-left:6px solid ${dyspColor(n)};font-size:15px;padding:8px 12px;text-align:left`, onclick: () => set(n) }, n)));
  const body = h('div', {}, h('p', { class: 'small', style: 'margin:0 0 10px' }, 'Nazwisko pokaże się na górnym pasku i wpisze się samo w kolumnie DYSPOZYTOR w PALIWIE (zawsze możesz je zmienić ręcznie). Zmiana później: kliknij nazwisko na górnym pasku.'), box, inp);
  modal('👤 Kto dziś dyżuruje?', body, [
    h('button', { class: 'btn', onclick: () => { S.settings.dyspAsk = 1; save(); closeModal(); } }, first ? 'Pomiń' : 'Anuluj'),
    h('button', { class: 'btn pri', onclick: () => inp.value.trim() ? set(inp.value) : closeModal() }, 'OK')], { w: 'min(520px,94vw)' });
  setTimeout(() => { try { (box.querySelector('.pri') || box.querySelector('button') || inp).focus(); } catch (e) { } }, 30);
}
function dyspAskStart(n) {
  try { if (typeof LIVE !== 'undefined' && LIVE && LIVE.mode === 'view') return; } catch (e) { }
  if (String(S.settings.dyspozytor || '').trim() || S.settings.dyspAsk || document.querySelector('.modal-bg,.uiov')) return;
  if (document.querySelector('.twov,.twload')) { if ((n | 0) < 20) setTimeout(() => dyspAskStart((n | 0) + 1), 400); return; }
  dyspPick(true);
}
(function () {
  const oC = titleClose; titleClose = function () { const was = !!TITLE.el; const r = oC.apply(this, arguments); if (was) setTimeout(dyspAskStart, 420); return r; };
  document.addEventListener('click', e => { const d = e.target.closest && e.target.closest('.top .dysp'); if (!d || !d.querySelector('#dyspName')) return; try { if (typeof LIVE !== 'undefined' && LIVE && LIVE.mode === 'view') return; } catch (x) { } dyspPick(false); });
})();

/* 10.35 (propozycja 46): przed „🖨 Drukuj A4” w Sytuacji – ile pól jest jeszcze szarych i ile pojazdów nie ma położenia */
function syPrintCheck(d) {
  const s = VR._sytuSheet; if (!s || !s.rows || curTabKey() !== 'y:' + d) return null;
  const prev = sytuPrev(d), ch = []; let np = 0;
  for (const r of s.rows) { if (!r || r._new) continue;
    for (const k of SYTU_F) { if (sytuGet(d, r, k)) continue; const hn = sytuHint(d, r, k, prev); if (hn && hn.v) ch.push({ row: r, col: (s.cols || []).find(c => c.k === k), v: hn.v }); }
    const veh = sytuGet(d, r, 'nr') || r.nr; if (veh && !sytuGet(d, r, 'pol')) np++; }
  return { s, ch: ch.filter(x => x.col), np };
}
(function () {
  const o = sytuPrint;
  sytuPrint = function (kind, d) {
    if (kind !== 'y' || !d || sytuPrint._go) return o.apply(this, arguments);
    let c = null; try { if (curTabKey() !== 'y:' + d) openTab('y:' + d); c = syPrintCheck(d); } catch (e) { c = null; }
    if (!c || (!c.ch.length && !c.np)) return o.apply(this, arguments);
    const go = () => { closeModal(); sytuPrint._go = 1; try { o.call(this, kind, d); } finally { sytuPrint._go = 0; } };
    const body = h('div', {}); body.innerHTML = '<p style="margin:0 0 8px;font-size:15px">Zanim wydrukujesz:</p><ul style="margin:0 0 6px 18px;font-size:15px;line-height:1.6">' +
      (c.ch.length ? `<li><b>${plN(c.ch.length, 'pole jest szare', 'pola są szare', 'pól jest szarych')}</b> – to tylko podpowiedzi, na wydruku ich nie będzie.</li>` : '') +
      (c.np ? `<li><b>${plN(c.np, 'pojazd nie ma', 'pojazdy nie mają', 'pojazdów nie ma')}</b> wpisanego położenia.</li>` : '') + '</ul>';
    const btns = [h('button', { class: 'btn', onclick: closeModal }, 'Anuluj'), h('button', { class: 'btn', onclick: go }, 'Drukuj tak jak jest')];
    if (c.ch.length) btns.push(h('button', { class: 'btn pri', onclick: () => { try { c.s.set(c.ch.map(x => ({ row: x.row, col: x.col, v: x.v })), 'Sytuacja: wpisanie podpowiedzi przed drukiem'); toast(`Wpisano ${plN(c.ch.length, 'pole', 'pola', 'pól')} z podpowiedzi (Ctrl+Z cofa)`, 'ok'); } catch (e) { } setTimeout(go, 120); } }, '⤵ Wpisz szare i drukuj'));
    modal('🖨 Sprawdzenie przed drukiem', body, btns, { w: 'min(560px,94vw)' });
  };
})();

/* 10.35 (propozycja 50 + Nowości): Samouczek „Pierwszy dzień – krok po kroku” na samej górze + opis łatki 10.35 */
if (typeof TUT !== 'undefined') {
  const G = 'Pierwszy dzień – krok po kroku';
  TUT.splice(0, 0,
    { g: G, t: 'Otwórz program i zacznij pracę', ic: '1️⃣', kw: 'pierwszy dzień start otwórz rozpocznij pracę enter dyspozytor nazwisko',
      s: ['Otwórz program (ikona na pulpicie, telefon albo strona). Po czerwonym ekranie startowym pokaże się menu.', 'Naciśnij <b>Rozpocznij pracę</b> albo <b>Enter</b>.', 'Za pierwszym razem program zapyta <b>„Kto dziś dyżuruje?”</b> – kliknij swoje nazwisko. Zmienisz je później, klikając nazwisko na górnym pasku.'] },
    { g: G, t: 'Wybierz miesiąc i zakładkę', ic: '2️⃣', kw: 'pierwszy dzień miesiąc zakładka dół d c',
      s: ['U góry wybierz <b>miesiąc</b>. Na dole są <b>zakładki</b>: Praca (D) i (C), PALIWO, PK+PH, SYTUACJA i inne.', 'Kliknij zakładkę, w której chcesz pracować.'], show: { view: 'grid', sel: '#sheettabs' } },
    { g: G, t: 'Wpisz pojazdy do pociągów (Praca)', ic: '3️⃣', kw: 'pierwszy dzień praca pojazd wpisz obieg pociąg maszynista',
      s: ['W zakładce Pracy kliknij komórkę dnia przy obiegu i wpisz numer pojazdu, np. <b>136-013</b>, potem <b>Enter</b>.', 'Maszynistów wpisujesz przy służbie – pojawią się we wszystkich wierszach tej służby.', 'Pomyłka? <b>Ctrl+Z</b> cofa.'], show: { view: 'grid', tab: 'p', sel: '#gridwrap' } },
    { g: G, t: 'Sprawdź, czy wszystko się zgadza', ic: '4️⃣', kw: 'pierwszy dzień kontrola jutro braki przeglądy sprawdź',
      s: ['Kliknij <b>✔ Jutro</b> – program pokaże braki pojazdów i drużyn oraz przeglądy na jutro.', 'Czerwone pola w Pracy to coś do poprawienia – najedź myszą, żeby zobaczyć co.'] },
    { g: G, t: 'Sytuacja taborowa i wydruk', ic: '5️⃣', kw: 'pierwszy dzień sytuacja taborowa nowy dzień szare podpowiedzi drukuj a4',
      s: ['Zakładka <b>SYTUACJA TABOROWA</b> → <b>＋ Nowy dzień</b>.', '<b>⤵ Wpisz szare podpowiedzi</b> – program sam wpisze to, co wie z Pracy.', '<b>🖨 Drukuj A4</b> – jeśli zostały szare pola albo pojazd bez położenia, program najpierw o tym powie.'], show: { view: 'grid', sel: '#sheettabs', text: 'SYTUACJA' } },
    { g: G, t: 'Tankowania (PALIWO)', ic: '6️⃣', kw: 'pierwszy dzień paliwo tankowanie litry dyspozytor',
      s: ['Zakładka <b>PALIWO</b> → wpisz dzień, godzinę, pojazd i litry.', 'Twoje nazwisko w kolumnie <b>DYSPOZYTOR</b> wpisze się samo przy nowym tankowaniu.'], show: { view: 'grid', sel: '#sheettabs', text: 'PALIWO' } },
    { g: G, t: 'Kopia na koniec dyżuru', ic: '7️⃣', kw: 'pierwszy dzień kopia pendrive zapis koniec dyżuru plik',
      s: ['Program zapisuje się sam i robi automatyczne kopie.', 'Na koniec dyżuru możesz zapisać kopię do pliku (np. na pendrive): <b>⚙ Ustawienia</b> → kopia do pliku.'], show: { view: 'ust', sel: 'body', text: 'Zapisz kopię do pliku' } });
  const N35 =
    { g: 'Nowości', t: 'Łatka 10.35 – kto dyżuruje, sprawdzenie przed drukiem, „Co nowego”', ic: '🆕', kw: 'dyspozytor nazwisko dyżur paliwo drukuj szare położenie co nowego pierwszy dzień samouczek',
      s: ['<b>Kto dziś dyżuruje?</b> – przy pierwszym wejściu program pyta o nazwisko dyspozytora. Pokazuje się ono na górnym pasku; kliknij je, żeby zmienić.', 'W <b>PALIWIE</b> nazwisko wpisuje się samo w kolumnie DYSPOZYTOR przy nowym tankowaniu (możesz je zmienić ręcznie).', '<b>🖨 Drukuj A4</b> w Sytuacji: jeśli zostały szare podpowiedzi albo pojazd bez położenia, program o tym powie. Do wyboru: <b>Wpisz szare i drukuj</b> albo <b>Drukuj tak jak jest</b>.', 'Nowa łatka pobiera się na czerwonym ekranie startowym. Na dole <b>menu</b> jest przycisk <b>📰 Co nowego w łatce…</b> – otwiera opis zmian (zaraz po instalacji jest czerwony).', 'W Samouczku na samej górze: <b>Pierwszy dzień – krok po kroku</b> (7 kroków).'] };
  const put = () => { const j = TUT.indexOf(N35); if (j >= 0) TUT.splice(j, 1); const i = TUT.findIndex(t => t.g === 'Nowości' && /^Łatka 10\.3[0-5]/.test(t.t || '')); TUT.splice(i < 0 ? TUT.length : i, 0, N35); };
  put(); window.tutN35put = put;
  const oT = tutOpen; tutOpen = function (st) { try { if (typeof st !== 'number') put(); } catch (e) { } return oT.apply(this, arguments); };
}

/* 10.35: po zainstalowaniu łatki – „✓ Zainstalowano” i „📰 Co nowego” na CZERWONYM ekranie startowym (nie w menu) */
function twSplashDone(ov) {
  let d = ''; try { d = sessionStorage.getItem('twUpdDone') || ''; sessionStorage.removeItem('twUpdDone'); } catch (e) { }
  if (!d) return Promise.resolve(-1);
  const box = ov.querySelector('.twl-upd'); if (!box) return Promise.resolve(-1);
  ov.classList.add('upd'); box.hidden = false; box.classList.add('ok');
  box.querySelector('.tw-updt').textContent = '✓ Zainstalowano ' + d; box.querySelector('i').style.width = '100%';
  box.querySelector('.tw-updp').textContent = 'Program jest aktualny. Twoje dane zostały bez zmian.';
  const t = ov.querySelector('.twl-txt'); if (t) t.textContent = '';
  try { if (window.tutN35put) tutN35put(); } catch (e) { }
  const i = (typeof TUT !== 'undefined' ? TUT : []).findIndex(x => x && x.g === 'Nowości' && /^Łatka /.test(x.t || ''));
  return new Promise(res => {
    let done = false; const fin = v => { if (done) return; done = true; removeEventListener('keydown', kd, true); res(v); };
    const kd = e => { if (e.key === 'Enter' || e.key === 'Escape' || e.key === ' ') { e.preventDefault(); e.stopImmediatePropagation(); fin(-1); } };
    addEventListener('keydown', kd, true);
    if (i >= 0) { const T = TUT[i];
      const row = h('div', { class: 'twl-btns' });
      const bn = h('button', { class: 'twl-news' }, '📰 Co nowego: ' + String(T.t || '').replace(/^Łatka [\d.]+ – /, '') + ' ›');
      const bm = h('button', { class: 'twl-go' }, 'Przejdź do menu ›');
      bn.addEventListener('click', () => fin(i)); bm.addEventListener('click', () => fin(-1)); row.append(bn, bm); box.append(row); }
    setTimeout(() => fin(-1), 9000);
  });
}
