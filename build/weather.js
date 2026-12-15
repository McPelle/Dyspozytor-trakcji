/* =====================================================================
   POGODA NA MAPIE 3D – dane online (Open-Meteo, bez klucza, CORS)
   Kilka punktów w terenie obsługiwanym przez PRS Gdynia; mapa bierze pogodę
   z punktu najbliższego środkowi widoku. Odświeżanie co 5 min (dane modelu
   aktualizują się co 15 min). Dla odtwarzania dnia – pogoda z danej godziny
   (7 dni wstecz / 7 dni naprzód). Offline: ostatnie zapisane dane lub brak efektów.
   Wysyłane są wyłącznie stałe współrzędne poniższych miejscowości.
   ===================================================================== */
const WX = {
  pts: [
    { n: 'Gdynia', lat: 54.52, lon: 18.53 }, { n: 'Gdańsk', lat: 54.36, lon: 18.64 }, { n: 'Hel', lat: 54.61, lon: 18.8 },
    { n: 'Władysławowo', lat: 54.79, lon: 18.4 }, { n: 'Wejherowo', lat: 54.61, lon: 18.24 }, { n: 'Kartuzy', lat: 54.33, lon: 18.2 },
    { n: 'Kościerzyna', lat: 54.12, lon: 17.98 }, { n: 'Lębork', lat: 54.54, lon: 17.75 }, { n: 'Słupsk', lat: 54.46, lon: 17.03 },
    { n: 'Chojnice', lat: 53.7, lon: 17.56 }, { n: 'Szczecinek', lat: 53.71, lon: 16.7 }, { n: 'Tczew', lat: 54.09, lon: 18.78 },
    { n: 'Puck', lat: 54.72, lon: 18.41 }, { n: 'Jastarnia', lat: 54.7, lon: 18.68 }, { n: 'Reda', lat: 54.6, lon: 18.35 },
    { n: 'Łeba', lat: 54.76, lon: 17.56 }, { n: 'Pruszcz Gd.', lat: 54.26, lon: 18.64 }
  ],
  data: null, fetchedAt: 0, err: '', timer: 0, busy: false, applied: '', card: null, pick: 0
};
const WX_EVERY = 5 * 60 * 1000;
const WX_CODES = { 0: ['Bezchmurnie', '☀️'], 1: ['Przeważnie pogodnie', '🌤️'], 2: ['Częściowe zachmurzenie', '⛅'], 3: ['Pochmurno', '☁️'], 45: ['Mgła', '🌫️'], 48: ['Mgła osadzająca szadź', '🌫️'],
  51: ['Lekka mżawka', '🌦️'], 53: ['Mżawka', '🌦️'], 55: ['Gęsta mżawka', '🌧️'], 56: ['Marznąca mżawka', '🧊'], 57: ['Gęsta marznąca mżawka', '🧊'], 61: ['Słaby deszcz', '🌦️'], 63: ['Deszcz', '🌧️'], 65: ['Ulewa', '🌧️'],
  66: ['Marznący deszcz', '🧊'], 67: ['Silny marznący deszcz', '🧊'], 71: ['Słaby śnieg', '🌨️'], 73: ['Śnieg', '🌨️'], 75: ['Intensywny śnieg', '❄️'], 77: ['Ziarna śniegu', '🌨️'],
  80: ['Przelotny deszcz', '🌦️'], 81: ['Przelotne opady deszczu', '🌧️'], 82: ['Gwałtowna ulewa', '⛈️'], 85: ['Przelotny śnieg', '🌨️'], 86: ['Intensywne przelotne opady śniegu', '❄️'],
  95: ['Burza', '⛈️'], 96: ['Burza z gradem', '⛈️'], 99: ['Silna burza z gradem', '⛈️'] };
const WX_VARS = 'temperature_2m,apparent_temperature,relative_humidity_2m,precipitation,rain,showers,snowfall,snow_depth,weather_code,cloud_cover,visibility,wind_speed_10m,wind_direction_10m,wind_gusts_10m,is_day';
function wxUrl() {
  const q = { latitude: WX.pts.map(p => p.lat).join(','), longitude: WX.pts.map(p => p.lon).join(','), current: WX_VARS, hourly: WX_VARS.replace(',is_day', ''), past_days: 7, forecast_days: 7, timezone: 'Europe/Warsaw', wind_speed_unit: 'kmh' };
  return 'https://api.open-meteo.com/v1/forecast?' + Object.entries(q).map(([k, v]) => k + '=' + encodeURIComponent(v)).join('&');
}
async function wxFetch(force) {
  if (WX.busy || (S.settings.wxOff && !force)) return;
  WX.busy = true; wxCard();
  try {
    const ctl = new AbortController(); const to = setTimeout(() => ctl.abort(), 20000);
    const r = await fetch(wxUrl(), { signal: ctl.signal, cache: 'no-store' }); clearTimeout(to);
    if (!r.ok) throw new Error('HTTP ' + r.status);
    let j = await r.json(); if (!Array.isArray(j)) j = [j];
    if (!j.length || !j[0].current) throw new Error('niepełne dane');
    WX.data = j; WX.fetchedAt = Date.now(); WX.err = ''; WX.applied = '';
    try { localStorage.setItem('prs_wx', JSON.stringify({ t: WX.fetchedAt, d: j.map(x => ({ current: x.current, hourly: x.hourly })) })); } catch (e) { /* pełna pamięć – tylko bez kopii offline */ }
  } catch (e) {
    WX.err = navigator.onLine === false ? 'brak internetu' : (e.name === 'AbortError' ? 'przekroczony czas' : 'serwis niedostępny');
    if (!WX.data) { try { const c = JSON.parse(localStorage.getItem('prs_wx') || 'null'); if (c && c.d && Date.now() - c.t < 36 * 3600e3) { WX.data = c.d; WX.fetchedAt = c.t; } } catch (e2) {} }
  } finally { WX.busy = false; wxCard(); }
}
/* pogoda w punkcie i dla danej chwili: „teraz” = current, inaczej najbliższa godzina z prognozy/archiwum */
function wxAt(i, iso, min, live) {
  const d = WX.data && WX.data[i]; if (!d) return null;
  let o = null, when = 'teraz';
  if (!live && d.hourly && d.hourly.time) {
    const key = iso + 'T' + pad(Math.min(23, Math.floor(((min % 1440) + 1440) % 1440 / 60))) + ':00'; const k = d.hourly.time.indexOf(key);
    if (k >= 0) { o = {}; for (const v of Object.keys(d.hourly)) o[v] = d.hourly[v][k]; when = key.slice(11, 16); }
  }
  if (!o) o = d.current || null; if (!o) return null;
  const code = +o.weather_code || 0;
  return {
    code, txt: (WX_CODES[code] || ['—', '🌡️'])[0], ic: (WX_CODES[code] || ['—', '🌡️'])[1], when,
    temp: o.temperature_2m, feel: o.apparent_temperature, hum: o.relative_humidity_2m,
    cloud: Math.max(0, Math.min(1, (+o.cloud_cover || 0) / 100)), rain: (+o.rain || 0) + (+o.showers || 0), snow: +o.snowfall || 0, prec: +o.precipitation || 0,
    vis: o.visibility != null ? +o.visibility : 30000, wind: +o.wind_speed_10m || 0, gust: +o.wind_gusts_10m || 0, dir: +o.wind_direction_10m || 0, snowDepth: +o.snow_depth || 0,
    thunder: code >= 95, freezing: [56, 57, 66, 67].includes(code)
  };
}
const wxDirTxt = d => ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'][Math.round(((d % 360) + 360) % 360 / 45) % 8];
/* ostrzeżenia ważne dla ruchu */
function wxWarn(w) {
  const o = [];
  if (!w) return o;
  if (w.freezing || (w.temp != null && w.temp <= 0.5 && (w.rain > 0 || w.prec > 0) && w.snow === 0)) o.push(['err', 'Gołoledź / marznące opady – oblodzenie sieci trakcyjnej i rozjazdów']);
  if (w.gust >= 75) o.push(['err', `Porywy wiatru ${Math.round(w.gust)} km/h – możliwe przeszkody na torach`]); else if (w.gust >= 55) o.push(['warn', `Silny wiatr w porywach ${Math.round(w.gust)} km/h`]);
  if (w.snow >= 1 || w.snowDepth >= 0.1) o.push(['warn', `Śnieg${w.snow ? ' ' + w.snow.toFixed(1) + ' cm/h' : ''}${w.snowDepth ? ' · pokrywa ' + Math.round(w.snowDepth * 100) + ' cm' : ''} – rozjazdy, ogrzewanie`]);
  if (w.vis < 1000) o.push(['warn', `Mgła – widoczność ${w.vis < 1000 ? Math.round(w.vis) + ' m' : ''}`]);
  if (w.thunder) o.push(['err', 'Burza – możliwe wyładowania i zaniki napięcia']);
  if (w.temp != null && w.temp <= -10) o.push(['warn', `Mróz ${Math.round(w.temp)}°C – kontrola ogrzewania i drzwi EZT`]);
  if (w.rain >= 8) o.push(['warn', `Ulewa ${w.rain.toFixed(1)} mm/h`]);
  return o;
}
/* wybór punktu najbliższego środkowi widoku mapy */
function wxNearest() {
  if (!MV.ctl || !MV.ctl.targetXY || !window.GFX) return 0;
  const t = MV.ctl.targetXY(); let best = 0, bd = Infinity;
  WX.pts.forEach((p, i) => { const [x, y] = GFX.NET.proj(p.lon, p.lat); const d = Math.hypot(x - t.x, y - t.y); if (d < bd) { bd = d; best = i; } });
  return best;
}
/* wywoływane co sekundę z mapTick() */
function wxTick(iso, min) {
  if (!MV.ctl || !MV.ctl.setWeather) return;
  if (!WX.timer) { WX.timer = setInterval(() => { if (S.view === 'mapa') wxFetch(); }, WX_EVERY); wxFetch(); }
  else if (Date.now() - WX.fetchedAt > WX_EVERY && !WX.busy && S.view === 'mapa' && !WX.err) wxFetch();
  if (S.settings.wxOff) { if (WX.applied !== 'off') { WX.applied = 'off'; MV.ctl.setWeather(null); wxCard(); } return; }
  const live = !MECH.clock || MECH.clock.live !== false; const fx = WX.pts.findIndex(q => q.n === S.settings.wxTown); const i = fx >= 0 ? fx : wxNearest();
  const w = wxAt(i, iso, min, live); const key = i + '|' + (w ? w.when + w.code + w.rain + w.snow + w.cloud + w.vis + w.wind : 'none') + '|' + WX.fetchedAt;
  if (key === WX.applied) return;
  WX.applied = key; WX.pick = i; WX.cur = w;
  MV.ctl.setWeather(w ? { cloud: w.cloud, rain: w.rain, snow: w.snow, vis: w.vis, wind: w.wind, dir: w.dir, thunder: w.thunder, snowDepth: w.snowDepth } : null);
  wxCard();
}
function wxCard() {
  const host = document.querySelector('#v-mapa .m3host'); if (!host) return;
  let c = WX.card; if (!c || !c.isConnected) { c = WX.card = h('div', { class: 'wxcard' }); host.append(c); c.addEventListener('click', ev => { const b = ev.target.closest('[data-wx]'); if (!b) return; const a = b.dataset.wx;
    if (a === 'ref') wxFetch(true); else if (a === 'off') { S.settings.wxOff = !S.settings.wxOff; save(); WX.applied = ''; if (!S.settings.wxOff) wxFetch(true); wxCard(); } else if (a === 'min') { c.classList.toggle('min'); } else if (a === 'town') { const n = b.dataset.n; S.settings.wxTown = S.settings.wxTown === n ? '' : n; save(); WX.applied = ''; wxTick(MECH.nowIso(), MECH.nowMin()); } }); }
  const w = WX.cur; const p = WX.pts[WX.pick] || WX.pts[0]; const off = !!S.settings.wxOff;
  const age = WX.fetchedAt ? (plIso(new Date(WX.fetchedAt)) !== todayIso() ? plDate(plIso(new Date(WX.fetchedAt))).slice(0, 5) + ' ' : '') + plHM(new Date(WX.fetchedAt)) : '—';
  const warn = off ? [] : wxWarn(w);
  c.innerHTML = `<div class="wxh"><b>${off ? '🌡️' : w ? w.ic : '🌡️'} Pogoda${w && !off ? ' · ' + esc(p.n) : ''}</b><span>${WX.busy ? 'pobieranie…' : WX.err ? '<i class="wxe">' + esc(WX.err) + '</i>' : 'akt. ' + age}</span>
    <button data-wx="ref" title="Odśwież teraz">⟳</button><button data-wx="off" title="${off ? 'Włącz pogodę na mapie' : 'Wyłącz efekty pogody'}">${off ? 'wł.' : 'wył.'}</button><button data-wx="min" title="Zwiń / rozwiń">▾</button></div>` +
    (off ? '<div class="wxb muted">Efekty pogody wyłączone</div>' : !w ? `<div class="wxb muted">${WX.err ? 'Brak danych pogodowych (' + esc(WX.err) + ') – mapa bez efektów pogody' : 'Pobieranie danych…'}</div>` :
    `<div class="wxb"><div class="wxt">${w.temp != null ? Math.round(w.temp) + '°C' : '—'}<small>${esc(w.txt)}${w.when !== 'teraz' ? ' · godz. ' + w.when : ''}</small></div>
      <div class="wxg"><span>odczuwalna <b>${w.feel != null ? Math.round(w.feel) + '°' : '—'}</b></span><span>wiatr <b>${Math.round(w.wind)} km/h ${wxDirTxt(w.dir)}</b>${w.gust ? ' (porywy ' + Math.round(w.gust) + ')' : ''}</span>
      <span>opad <b>${(w.prec || 0).toFixed(1)} mm/h</b>${w.snow ? ' · śnieg ' + w.snow.toFixed(1) + ' cm/h' : ''}</span><span>widoczność <b>${w.vis >= 10000 ? Math.round(w.vis / 1000) + ' km' : w.vis >= 1000 ? (w.vis / 1000).toFixed(1) + ' km' : Math.round(w.vis) + ' m'}</b></span>
      <span>zachmurzenie <b>${Math.round(w.cloud * 100)}%</b></span><span>wilgotność <b>${w.hum != null ? Math.round(w.hum) + '%' : '—'}</b></span></div>
      ${warn.map(([lv, t]) => `<div class="wxw ${lv}">⚠ ${esc(t)}</div>`).join('')}
      <div class="wxl">${WX.data ? WX.pts.map((q, i) => { const x = wxAt(i, MECH.nowIso(), MECH.nowMin(), !MECH.clock || MECH.clock.live !== false); return x ? `<span data-wx="town" data-n="${esc(q.n)}" title="${esc(q.n + ': ' + x.txt + (S.settings.wxTown === q.n ? ' – kliknij, by wrócić do pogody wg środka mapy' : ' – kliknij, by pokazać tę miejscowość'))}" class="${i === WX.pick ? 'on' : ''}${S.settings.wxTown === q.n ? ' fix' : ''}">${esc(q.n)} ${x.ic}${Math.round(x.temp)}°</span>` : ''; }).join('') : ''}</div>
      ${wxHours(WX.pick, 6)}<div class="wxs">dane: Open-Meteo · odświeżanie co 5 min · ${S.settings.wxTown ? 'wybrana: ' + esc(S.settings.wxTown) + ' (kliknij ją ponownie – wg środka mapy)' : 'pogoda wg środka widoku – kliknij miejscowość, by ją wybrać'}</div></div>`);
}

/* prognoza na kolejne godziny (domyślnie 6) dla wybranej miejscowości */
function wxHours(i, n) {
  const d = WX.data && WX.data[i]; if (!d || !d.hourly || !d.hourly.time) return '';
  let iso = MECH.nowIso(), min = MECH.nowMin(); const out = [];
  for (let k = 1; k <= n; k++) {
    let m = min + k * 60, dd = iso; if (m >= 1440) { const t = new Date(iso + 'T12:00:00'); t.setDate(t.getDate() + Math.floor(m / 1440)); dd = t.getFullYear() + '-' + pad(t.getMonth() + 1) + '-' + pad(t.getDate()); m %= 1440; }
    const w = wxAt(i, dd, m, false); if (!w || w.when === 'teraz') continue;
    out.push(`<span class="wxhr${w.prec >= 0.5 || w.snow > 0 || w.thunder ? ' wet' : ''}" title="${esc(w.txt)} · wiatr ${Math.round(w.wind)} km/h${w.gust ? ' (porywy ' + Math.round(w.gust) + ')' : ''} · opad ${(w.prec || 0).toFixed(1)} mm"><i>${w.when}</i><b>${w.ic}</b><em>${Math.round(w.temp)}°</em><small>${w.prec >= 0.1 ? (w.prec).toFixed(1) + ' mm' : Math.round(w.wind) + ' km/h'}</small></span>`);
  }
  return out.length ? `<div class="wxfh">Prognoza na ${out.length} godz. · ${esc((WX.pts[i] || {}).n || '')}</div><div class="wxf">${out.join('')}</div>` : '';
}
