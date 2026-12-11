// t117: stałe mechanizmy PK+PH i Sytuacji – CH/X w każdym dniu tą samą czcionką, lokalizacja od–do, pole km, wiersz PKM, PH od P1/P2, prognoza na kolejne miesiące
const { chromium } = require('playwright');
(async () => { const b = await chromium.launch(); const pg = await b.newPage({ viewport: { width: 1500, height: 900 } }); const errs = []; pg.on('pageerror', e => errs.push(e.message)); pg.on('dialog', d => d.accept()); await pg.route(/open-meteo|wikipedia|wikimedia|overpass|firebase|github/, r => r.abort());
await pg.goto('file://' + process.argv[2]); await pg.waitForTimeout(2500); const bad = [];
// 1) CH w każdym dniu (wpis, Delete, X) jednakową czcionką
await pg.evaluate(async () => { (S.pkph['2026-12'] = S.pkph['2026-12'] || {})['SA133-025'] = { 1: 'P1', 5: 'P2', 7: 'CH' }; pkClr('2026-12', 'SA133-025', '2026-12-03', true); S.avail = S.avail || {}; S.avail['SA133-025'] = {}; for (let i = 1; i <= 31; i++) S.avail['SA133-025']['2026-12-' + String(i).padStart(2, '0')] = i === 2 ? 'X' : 'CH'; MECH.invalidate(); openTab('k:2026-12'); await new Promise(r => setTimeout(r, 700)); });
const r1 = await pg.evaluate(() => { const r = [...document.querySelectorAll('#sheethost tr.pkr')].find(x => x.innerText.includes('SA133-025')); const c = [...r.cells].slice(6, 37); return { miss: c.map((t, i) => /CH|X/.test(t.innerText) ? 0 : i + 1).filter(Boolean), fs: [...new Set(c.flatMap(t => [...t.querySelectorAll('.hint')].map(h => getComputedStyle(h).fontSize)))] }; });
if (r1.miss.length) bad.push('dni bez CH/X: ' + r1.miss); if (r1.fs.length !== 1) bad.push('różne czcionki CH/X: ' + r1.fs);
// 2) lokalizacja od–do: SA137-001 (baza CH) → CH 11–27, reszta Gdynia; drugi zakres nie kasuje pierwszego
const mp = () => pg.evaluate(() => { let o = ''; for (let i = 1; i <= 31; i++) o += MECH.avail('SA137-001', '2026-12-' + String(i).padStart(2, '0'))[0]; return o; });
for (const [sel, od, doo] of [['CH', '11', '27'], ['X', '05', '06']]) { await pg.evaluate(() => pkLocDlg('SA137-001', null, null, '2026-12-11')); await pg.waitForTimeout(250); await pg.click(`.uidlg .locb[data-v="${sel}"]`); const ins = pg.locator('.uidlg input[type=date]'); await ins.nth(0).fill('2026-12-' + od); await ins.nth(1).fill('2026-12-' + doo); await pg.click('.uidlg button.pri:has-text("Zapisz")'); await pg.waitForTimeout(300); }
const m2 = await mp(); if (m2 !== 'GGGGXXGGGGCCCCCCCCCCCCCCCCCGGGG') bad.push('lokalizacja od–do: ' + m2);
// 3) PH od P1/P2 i prognoza w styczniu
const f = await pg.evaluate(() => { S.avail['SA133-026'] = {}; (S.pkph['2026-12'])['SA133-026'] = { 1: 'P1', 5: 'P2' }; MECH.invalidate(); const F = MECH.forecast('SA133-026'); return Object.keys(F.by).sort().filter(d => d < '2027-02-01').map(d => d.slice(5) + F.by[d].map(x => x.typ).join('+')).join(','); });
if (!/12-12PH,12-19PH,12-20P1,12-27PH/.test(f) || !/2027|01-/.test(f)) bad.push('prognoza: ' + f);
// 4) Sytuacja: pole km i wiersz PKM dla SA133-031
await pg.evaluate(async () => { const k = sheetTabsAll().find(x => x.key.startsWith('y:') && !(S.sytu[x.key.slice(2)] && S.sytu[x.key.slice(2)]._sample)).key; openTab(k); await new Promise(r => setTimeout(r, 800)); });
const s4 = await pg.evaluate(() => { const r = [...document.querySelectorAll('#sheethost tr.pkr.syr')].find(x => /SA133[\s\S]*031/.test(x.innerText)); if (!r) return 'brak wiersza'; return r.cells[3].innerText.trim() + '|' + getComputedStyle(r.cells[3]).backgroundColor + '|' + getComputedStyle(r.cells[1]).backgroundColor; });
if (!/^km\|rgb\(227, 221, 235\)\|rgb\(219, 238, 244\)$/.test(s4)) bad.push('SA133-031 w Sytuacji: ' + s4);
// 5) UTK w Chojnicach → CH; inna lokalizacja → skrót
const u5 = await pg.evaluate(() => { const a = MECH.avail('SA138-004', '2026-12-11'); const k = locCode('Bydgoszcz'); MECH.setAvailDay('EN57-1185', '2026-12-12', k); return a + '|' + k + '|' + MECH.avail('EN57-1185', '2026-12-12') + '|' + MECH.availLabel[k]; });
if (u5 !== 'CH|BYD|BYD|Bydgoszcz') bad.push('lokalizacje: ' + u5);
if (errs.length) bad.push('błędy JS: ' + errs.join(' | '));
console.log(bad.length ? 'WYNIK BŁĘDY\n' + bad.join('\n') : 'WYNIK OK'); await b.close(); })();
