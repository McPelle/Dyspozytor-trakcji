const { chromium } = require('playwright');
// „＋ Nowy dzień” w SYTUACJI: zawsze kopia OTWARTEGO dnia na dzień następny (13/14 → 14/15), także przez koniec miesiąca;
// gdy następny dzień już jest – otwiera go (bez tworzenia „dziur”); Ctrl+Z cofa
(async () => { const b = await chromium.launch(); const ctx = await b.newContext({ viewport: { width: 1366, height: 768 }, timezoneId: 'Europe/Warsaw', locale: 'pl-PL' }); const pg = await ctx.newPage(); const errs = []; pg.on('pageerror', e => errs.push(e.message));
await pg.route(/open-meteo|firebase|github|wiki|overpass/, r => r.abort());
await pg.goto('file://' + (process.argv[2] || (__dirname + '/' + (process.env.F || 'dev.html')))); await pg.waitForTimeout(2000);
const days = () => pg.evaluate(() => Object.keys(S.sytu).filter(k => /^\d{4}-\d\d-\d\d$/.test(k)).sort());
const st = () => pg.evaluate(() => ({ tab: curTabKey(), dt: (document.querySelector('#sheethost .sytd') || {}).textContent }));
const add = async () => { await pg.click('#sytabs .syadd >> nth=0'); await pg.waitForTimeout(500); };
const bad = [];
const d0 = (await days())[0];
await pg.evaluate(d => openTab('y:' + d), d0); await pg.waitForTimeout(600);
// 1) 3 razy z rzędu: d0 → d0+1 → d0+2 → d0+3
for (let i = 1; i <= 3; i++) { await add(); const s = await st(); const exp = await pg.evaluate(([d, i]) => addDays(d, i), [d0, i]); if (s.tab !== 'y:' + exp) bad.push(`krok ${i}: ${s.tab} zamiast y:${exp}`); }
// kopia: wpis z pierwszego dnia jest w nowym
const copied = await pg.evaluate(([a, b]) => { const A = S.sytu[a], B = S.sytu[b]; return !!(A && B && Object.keys(A).filter(k => !k.startsWith('_')).length && Object.keys(B).filter(k => !k.startsWith('_')).length); }, [d0, await pg.evaluate(d => addDays(d, 3), d0)]);
if (!copied) bad.push('brak kopii danych');
// 2) wracam na pierwszy dzień i klikam – następny już jest → ma go otworzyć, nie tworzyć nowego
const n1 = (await days()).length; await pg.evaluate(d => openTab('y:' + d), d0); await pg.waitForTimeout(400); await add();
const s2 = await st(); const n2 = (await days()).length; const exp2 = await pg.evaluate(d => addDays(d, 1), d0);
if (s2.tab !== 'y:' + exp2 || n2 !== n1) bad.push(`istniejący dzień: ${s2.tab}, dni ${n1}→${n2}`);
// 3) koniec miesiąca: 31.12 → 01.01
await pg.evaluate(() => { const ds = Object.keys(S.sytu).filter(k => /^\d{4}-\d\d-\d\d$/.test(k)).sort(); const last = ds[ds.length - 1]; S.sytu['2026-12-31'] = JSON.parse(JSON.stringify(S.sytu[last])); save(); openTab('y:2026-12-31'); }); await pg.waitForTimeout(600);
await add(); const s3 = await st(); if (s3.tab !== 'y:2027-01-01') bad.push(`koniec miesiąca: ${s3.tab}`);
// 4) Ctrl+Z cofa ostatni nowy dzień
await pg.evaluate(() => document.querySelector('#sheethost .gridwrap') && document.querySelector('#sheethost .gridwrap').focus());
await pg.keyboard.press('Control+z'); await pg.waitForTimeout(500); const gone = !(await days()).includes('2027-01-01'); if (!gone) bad.push('Ctrl+Z nie cofnął');
// etykiety dni na dole: „13/14”
const lab = await pg.evaluate(() => [...document.querySelectorAll('#sytabs .syd:not(.syadd):not(.sylk)')].map(x => x.textContent.trim()));
if (!lab.length || !lab.every(x => /^\d\d\/\d\d$/.test(x))) bad.push('etykiety ' + JSON.stringify(lab));
// 5) bez końca: ponad rok dzień po dniu (31.12 → 01.01 → … → 28.02 → 01.03, rok przestępny 29.02.2028) – każdy krok kopia otwartego dnia
await pg.evaluate(() => openTab('y:2026-12-31')); await pg.waitForTimeout(400);
const long = await pg.evaluate(async () => { const errs = []; let d = '2026-12-31'; const mons = new Set();
  for (let i = 0; i < 430; i++) { const nx = addDays(d, 1); sytuNew(); await new Promise(r => setTimeout(r, 0));
    if (curTabKey() !== 'y:' + nx) { errs.push(`${d} → ${curTabKey()} (miało być ${nx})`); if (errs.length > 5) break; }
    if (!S.sytu[nx]) errs.push('brak ' + nx);
    const tabs = sheetTabs().filter(t => t.key && /^y:/.test(t.key) || /SYTU/.test(t.title || t.t || '')).map(t => (t.title || t.t || t.key)); mons.add(nx.slice(0, 7));
    d = nx; }
  const lab = [...document.querySelectorAll('#sytabs .syd:not(.syadd):not(.sylk)')].map(x => x.textContent.trim());
  return { errs, last: d, mons: mons.size, feb29: !!S.sytu['2028-02-29'], lab: lab.slice(-3) }; });
if (long.errs.length) bad.push('długi ciąg: ' + long.errs.slice(0, 3).join('; '));
if (long.last !== '2028-03-05' || !long.feb29) bad.push('długi ciąg koniec ' + long.last + ' 29.02=' + long.feb29);
console.log('ciąg 430 dni: do', long.last, 'miesięcy', long.mons, '29.02.2028', long.feb29, 'ostatnie etykiety', JSON.stringify(long.lab));
console.log('dni', JSON.stringify((await days()).slice(0, 5)), 'etykiety', JSON.stringify(lab.slice(0, 6)));
console.log(`nowy dzień: błędy: ${bad.length}${bad.length ? ' ' + bad.join(' | ') : ''}`);
console.log('errors', JSON.stringify(errs)); await b.close(); })();
