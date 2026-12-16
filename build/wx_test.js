const { chromium } = require('playwright');
const scen = {
  snieg: { temperature_2m: -3.2, apparent_temperature: -9, relative_humidity_2m: 92, precipitation: 1.4, rain: 0, showers: 0, snowfall: 1.8, snow_depth: 0.12, weather_code: 73, cloud_cover: 100, visibility: 1800, wind_speed_10m: 38, wind_direction_10m: 300, wind_gusts_10m: 62, is_day: 1 },
  burza: { temperature_2m: 17, apparent_temperature: 17, relative_humidity_2m: 88, precipitation: 9.5, rain: 9.5, showers: 0, snowfall: 0, snow_depth: 0, weather_code: 95, cloud_cover: 100, visibility: 6000, wind_speed_10m: 45, wind_direction_10m: 240, wind_gusts_10m: 80, is_day: 1 },
  mgla: { temperature_2m: 1, apparent_temperature: -2, relative_humidity_2m: 100, precipitation: 0.2, rain: 0.2, showers: 0, snowfall: 0, snow_depth: 0, weather_code: 45, cloud_cover: 100, visibility: 350, wind_speed_10m: 4, wind_direction_10m: 90, wind_gusts_10m: 8, is_day: 1 },
};
(async () => { const b = await chromium.launch(); 
for (const [name, cur] of Object.entries(scen)) {
  const pg = await b.newPage({ viewport: { width: 1536, height: 900 } }); pg.on('pageerror', e => console.log('ERR', e.message)); pg.on('console', m => m.type() === 'error' && console.log('CON', m.text()));
  let calls = 0;
  await pg.route('https://api.open-meteo.com/**', r => { calls++; const t = []; const base = new Date(); base.setDate(base.getDate() - 7); for (let i = 0; i < 14 * 24; i++) { const d = new Date(base.getFullYear(), base.getMonth(), base.getDate(), i); t.push(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}T${String(d.getHours()).padStart(2, '0')}:00`); }
    const hourly = { time: t }; for (const k of Object.keys(cur)) if (k !== 'is_day') hourly[k] = t.map(() => cur[k]);
    const one = { current: Object.assign({ time: 'x' }, cur), hourly }; r.fulfill({ status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: JSON.stringify(Array.from({ length: decodeURIComponent(new URL(r.request().url()).searchParams.get("latitude")).split(",").length }, () => one)) }); });
  await pg.goto('file://' + __dirname + '/' + (process.env.F || 'dev.html')); await pg.waitForTimeout(1500);
  await pg.evaluate(() => { MECH.setSim(MECH.nowIso(), 11 * 60, 1); showView('mapa'); }); await pg.waitForTimeout(5000);
  await pg.evaluate(() => MV.ctl.focusStation('Gdynia Główna')); await pg.evaluate(() => MV.ctl.setCamera({ radius: 120, phi: 1.05 })); await pg.waitForTimeout(2500);
  if (name === 'snieg') { await pg.locator('.wxcard .wxl span', { hasText: 'Jastarnia' }).click(); await pg.waitForTimeout(1500); }
  console.log(name, 'calls', calls, JSON.stringify(await pg.evaluate(() => MV.ctl.weather)), await pg.evaluate(() => document.querySelector('.wxcard') ? document.querySelector('.wxcard').innerText.replace(/\s+/g, ' ').slice(0, 900) : 'BRAK KARTY'));
  await pg.screenshot({ path: `shots/wx_${name}.png` }); await pg.close(); }
await b.close(); })();
