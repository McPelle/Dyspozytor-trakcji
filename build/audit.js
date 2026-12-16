const { chromium } = require('playwright');
(async () => { const b = await chromium.launch(); const pg = await b.newPage({ viewport: { width: 1536, height: 860 } }); const errs = [];
pg.on('pageerror', e => errs.push('PAGE ' + e.message)); pg.on('console', m => m.type() === 'error' && errs.push('CON ' + m.text()));
await pg.goto('file://' + __dirname + '/' + (process.env.F || 'dev.html')); await pg.waitForTimeout(1800);
const R = {};
for (const v of ['grid', 'gantt', 'dysp', 'mapa', 'tabor', 'druzyny', 'rozklad', 'ust', 'grid']) { const t0 = Date.now(); await pg.evaluate(v => showView(v), v); await pg.waitForTimeout(v === 'mapa' ? 3500 : 900); R['view_' + v] = { ms: Date.now() - t0, on: await pg.evaluate(() => [...document.querySelectorAll('.view.on')].map(x => x.id).join(',')) }; }
for (const k of await pg.evaluate(() => sheetTabs().map(t => t.key))) { await pg.evaluate(k => openTab(k), k); await pg.waitForTimeout(700); }
R.data = await pg.evaluate(() => {
  const out = {}; const N = GFX.NET; const unk = {}, m1 = new Set(), noKm = [], noNr = [], midnight = [];
  for (const p of S.prace) for (const ob of p.obiegi) for (const r of ob.rows) {
    for (const n of [r.od, r.do]) if (n && !N.alias(n)) unk[n] = (unk[n] || 0) + 1;
    for (const f of ['m1', 'm2']) if (r[f] && !/^[-—X]*$/.test(r[f])) m1.add(r[f]);
    if (!r.km && r.od !== r.do) noKm.push(p.name + ' ' + ob.id + ' ' + r.nr + ' ' + r.od + '→' + r.do);
    if (!r.nr) noNr.push(p.name + ' ' + ob.id + ' ' + r.od + '→' + r.do);
    if (tmin(r.prz) != null && tmin(r.odj) != null && tmin(r.prz) < tmin(r.odj)) midnight.push(ob.id + ' ' + r.nr);
  }
  out.unknownStations = unk; out.namesM = [...m1]; out.noKm = noKm.slice(0, 15); out.noKmN = noKm.length; out.noNr = noNr.length; out.midnight = midnight.length;
  out.prace = S.prace.map(p => { const v = validate(p); const cat = {}; for (const i of v.issues) cat[i.cat + ' [' + i.lv + ']'] = (cat[i.cat + ' [' + i.lv + ']'] || 0) + 1; return { name: p.name, obiegi: p.obiegi.length, rows: p.obiegi.reduce((a, o) => a + o.rows.length, 0), issues: cat }; });
  out.fleet = S.fleet.length; out.fuelRows = Object.values(S.fuel || {}).reduce((a, x) => a + (Array.isArray(x) ? x.length : 0), 0);
  let ls = 0; for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); ls += (localStorage.getItem(k) || '').length; } out.localStorageKB = Math.round(ls * 2 / 1024);
  out.stations = N.stations.length; out.edges = N.edges.length;
  // stacje bez połączeń
  out.isolated = N.stations.filter(s => !N.adj[s.id].length).map(s => s.name);
  // połączenia nieosiągalne z Gdyni Głównej
  out.unreachable = N.stations.filter(s => s.kind !== 'node' && N.path('gdy', s.id).length < 2 && s.id !== 'gdy').map(s => s.name);
  // pojazdy w komórkach nierozpoznane w ewidencji
  const unv = {}; for (const p of S.prace) for (const [u, ds] of Object.entries(p.cells || {})) for (const v of Object.values(ds)) for (const t of vehTokens(v)) if (!resolveVeh2(t)) unv[t] = (unv[t] || 0) + 1;
  out.unknownVehicles = unv;
  return out;
});
// FPS mapy 3D
await pg.evaluate(() => showView('mapa')); await pg.waitForTimeout(2500);
R.mapFps = await pg.evaluate(() => new Promise(res => { let n = 0; const t0 = performance.now(); const f = () => { n++; if (performance.now() - t0 < 3000) requestAnimationFrame(f); else res(Math.round(n / 3)); }; requestAnimationFrame(f); }));
// wielokrotne wejście na mapę – wyciek pamięci?
const mem = []; for (let i = 0; i < 4; i++) { await pg.evaluate(() => showView('grid')); await pg.waitForTimeout(500); await pg.evaluate(() => showView('mapa')); await pg.waitForTimeout(1500); mem.push(await pg.evaluate(() => performance.memory ? Math.round(performance.memory.usedJSHeapSize / 1048576) : -1)); }
R.mapHeapMB = mem;
R.errors = [...new Set(errs)].slice(0, 30);
console.log(JSON.stringify(R, null, 1)); await b.close(); })();
