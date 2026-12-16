const { chromium } = require('playwright');
// LICZNIKI „＋ Nowe liczniki”: spis na ostatni dzień następnego miesiąca (30.11-01.12 → 31.12-01.01 → …), ta sama tabela pojazdów,
// km / motogodziny / położenie puste, uwagi przechodzą; gdy już są – otwiera. Polski kalendarz (strefa Europe/Warsaw, zmiana czasu),
// lata 365/366 dni – sprawdzone na 100 lat.
(async () => { const b = await chromium.launch(); const ctx = await b.newContext({ viewport: { width: 1366, height: 768 }, timezoneId: process.env.TZT || 'Europe/Warsaw', locale: 'pl-PL' }); const pg = await ctx.newPage(); const errs = []; pg.on('pageerror', e => errs.push(e.message));
await pg.route(/open-meteo|firebase|github|wiki|overpass/, r => r.abort());
await pg.goto('file://' + (process.argv[2] || (__dirname + '/' + (process.env.F || 'dev.html')))); await pg.waitForTimeout(2000);
const bad = [];
// 0) kalendarz: 100 lat dzień po dniu – długości lat i miesięcy jak w kalendarzu gregoriańskim (Polska), bez dziur przy zmianie czasu
const cal = await pg.evaluate(() => { const e = []; let d = '2026-01-01'; const yl = {}, ml = {};
  for (let i = 0; i < 36525; i++) { const y = d.slice(0, 4), m = d.slice(0, 7); yl[y] = (yl[y] || 0) + 1; ml[m] = (ml[m] || 0) + 1; const n = addDays(d, 1);
    const exp = new Date(Date.UTC(+d.slice(0, 4), +d.slice(5, 7) - 1, +d.slice(8) + 1)).toISOString().slice(0, 10); if (n !== exp) { e.push(d + '→' + n); if (e.length > 3) break; } d = n; }
  const leap = y => (y % 4 === 0 && y % 100 !== 0) || y % 400 === 0;
  for (const [y, n] of Object.entries(yl)) if (+y < 2125 && n !== (leap(+y) ? 366 : 365)) e.push(`rok ${y}: ${n} dni`);
  for (const [m, n] of Object.entries(ml)) { const y = +m.slice(0, 4), mo = +m.slice(5); if (y >= 2125) continue; const exp = [31, leap(y) ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31][mo - 1]; if (n !== exp) e.push(`${m}: ${n} dni`); }
  // zmiana czasu w Polsce (ostatnia niedziela marca / października) – dzień tygodnia i ciągłość
  for (const s of ['2027-03-28', '2027-10-31', '2028-03-26', '2028-10-29']) { if (dow(s) !== 0) e.push('niedziela ' + s); if (addDays(s, 1) !== addDays(addDays(s, -1), 2)) e.push('zmiana czasu ' + s); }
  // święta w Polsce (ruchome od Wielkanocy + Wigilia od 2025)
  const H = { '2026-04-05': 'Wielkanoc', '2026-06-04': 'Boże Ciało', '2027-03-28': 'Wielkanoc', '2027-03-29': 'Poniedziałek Wielkanocny', '2027-05-16': 'Zielone Świątki', '2027-05-27': 'Boże Ciało', '2028-04-16': 'Wielkanoc', '2028-06-15': 'Boże Ciało', '2030-04-21': 'Wielkanoc', '2035-03-25': 'Wielkanoc', '2027-12-24': 'Wigilia Bożego Narodzenia', '2027-11-11': 'Święto Niepodległości', '2028-05-03': 'Święto Konstytucji 3 Maja', '2099-04-12': 'Wielkanoc' };
  for (const [d, n] of Object.entries(H)) if (holName(d) !== n) e.push(`święto ${d}: ${holName(d)} zamiast ${n}`);
  for (let y = 2026; y < 2126; y++) { const n = Object.keys(holidays(y)).length; if (n !== 14) e.push(`rok ${y}: ${n} świąt`); }
  // zegar i „dziś” zawsze po polsku: 01:30 UTC w lipcu = 03:30 w Polsce (czas letni), w styczniu = 02:30
  const p1 = plParts(new Date(Date.UTC(2027, 6, 1, 1, 30))), p2 = plParts(new Date(Date.UTC(2027, 0, 1, 1, 30))), p3 = plIso(new Date(Date.UTC(2026, 11, 31, 23, 30)));
  if (p1.h !== 3 || p2.h !== 2 || p3 !== '2027-01-01') e.push(`czas polski: ${p1.h} ${p2.h} ${p3}`);
  return { e, lat: Object.keys(yl).length, tz: Intl.DateTimeFormat().resolvedOptions().timeZone }; });
if (cal.e.length) bad.push('kalendarz: ' + cal.e.slice(0, 4).join('; '));
// 1) klik „＋ Nowe liczniki” na zakładce 30.11-01.12
const base = await pg.evaluate(() => { const d = lkDays()[0]; openTab('l:' + d); return d; }); await pg.waitForTimeout(600);
const nBase = await pg.evaluate(d => lkRows(d).filter(r => !r.lbl).length, base);
await pg.evaluate(d => { lkSet(d, lkRows(d).find(r => !r.lbl), 'uw', 'TEST UWAGA'); }, base);
await pg.click('#sytabs .syadd >> nth=1'); await pg.waitForTimeout(600);
const r1 = await pg.evaluate(() => { const k = curTabKey(), d = k.slice(2); const L = S.lk[d] || {}; const rows = lkRows(d).filter(r => !r.lbl);
  const dirty = rows.filter(r => ['km', 'ma', 'mb', 'pol'].some(c => lkGet(d, r, c))).length; return { k, lab: lkLabel(d), n: rows.length, dirty, uw: lkGet(d, rows[0], 'uw') }; });
if (r1.k !== 'l:2027-01-01' || r1.lab !== '31.12-01.01') bad.push('pierwszy klik: ' + r1.k + ' ' + r1.lab);
if (r1.dirty) bad.push('nie wyczyszczono km/motogodzin/położenia: ' + r1.dirty);
if (r1.n !== nBase) bad.push(`inna tabela: ${nBase} → ${r1.n} pojazdów`);
if (r1.uw !== 'TEST UWAGA') bad.push('uwagi nie przeszły');
// 2) klik na zakładce, której następny miesiąc już jest → otwiera
await pg.evaluate(d => openTab('l:' + d), base); await pg.waitForTimeout(400); const nL = await pg.evaluate(() => lkDays().length);
await pg.click('#sytabs .syadd >> nth=1'); await pg.waitForTimeout(500);
const r2 = await pg.evaluate(() => [curTabKey(), lkDays().length]); if (r2[0] !== 'l:2027-01-01' || r2[1] !== nL) bad.push('istniejące: ' + JSON.stringify(r2));
// 3) bez końca: 40 miesięcy po kolei (luty 28/29, przestępny 2028), zawsze spis na ostatni dzień miesiąca
await pg.evaluate(() => openTab('l:2027-01-01')); await pg.waitForTimeout(300);
const ch = await pg.evaluate(async () => { const e = []; const labs = [];
  for (let i = 0; i < 40; i++) { const k0 = curTabKey().slice(2); lkNew(); await new Promise(r => setTimeout(r, 0)); const d = curTabKey().slice(2);
    const L = S.lk[d]; const od = L && L.od; const last = addDays(d, -1);
    if (d.slice(8) !== '01' || od !== last || addDays(od, 1).slice(8) !== '01') e.push(`${k0} → ${d} (od ${od})`);
    labs.push(lkLabel(d)); }
  return { e, labs }; });
if (ch.e.length) bad.push('ciąg: ' + ch.e.slice(0, 3).join('; '));
const febs = ch.labs.filter(x => /\.02-01\.03$/.test(x));
if (!febs.includes('29.02-01.03') || !febs.includes('28.02-01.03')) bad.push('luty: ' + JSON.stringify(febs));
// 4) Ctrl+Z cofa
const nBefore = await pg.evaluate(() => lkDays().length);
await pg.evaluate(() => document.querySelector('#sheethost .gridwrap') && document.querySelector('#sheethost .gridwrap').focus()); await pg.keyboard.press('Control+z'); await pg.waitForTimeout(400);
if (await pg.evaluate(() => lkDays().length) !== nBefore - 1) bad.push('Ctrl+Z');
console.log('strefa', cal.tz, 'lat sprawdzonych', cal.lat, '| liczniki', r1.lab, 'pojazdy', r1.n, '| ciąg do', ch.labs[ch.labs.length - 1], 'luty', JSON.stringify(febs));
console.log(`liczniki: błędy: ${bad.length}${bad.length ? ' ' + bad.join(' | ') : ''}`);
console.log('errors', JSON.stringify(errs)); await b.close(); })();
