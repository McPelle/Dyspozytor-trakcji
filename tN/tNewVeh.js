/* Łatka 10.13: pojazdy po kolei (seria, numer) w PK+PH, Sytuacji, Licznikach i Taborze – także dodane później i przy pomieszanym taborze */
require('../agF/t/h.js')(async (pg, ok) => {
  const W = ms => pg.waitForTimeout(ms);
  const ans = async v => { await pg.waitForTimeout(400); await pg.keyboard.type(v); await pg.keyboard.press('Enter'); await pg.waitForTimeout(500); for (let i = 0; i < 3; i++) { const d = await pg.evaluate(() => { const x = document.querySelector('.uiov'); return x ? x.innerText.slice(0, 200) : ''; }); if (!d) break; console.log('  okno:', d.replace(/\n/g, ' | ')); await pg.keyboard.press('Enter'); await pg.waitForTimeout(500); } };
  const m = await pg.evaluate(() => { showView('grid'); const d = sytuDays().filter(x => !syIsSample(x)).pop(); window._d = d; return d.slice(0, 7); });
  /* nowy pojazd z innego województwa – do taboru (PK+PH) i do Sytuacji (＋ Dodaj wiersz) */
  await pg.evaluate(m => openTab('k:' + m), m); await W(500); await pg.click('[data-act="pk-addveh"]'); await ans('SA105-007');
  await pg.evaluate(() => { openTab('y:' + window._d); renderSheet(); }); await W(400); await pg.click('[data-act="sy-addrow"]'); await ans('SA139-002');
  const r = await pg.evaluate(() => { const out = {}; out.od = (S.fleet.find(f => f.id === 'SA105-007') || {}).od; const d = window._d = out.od && out.od > window._d ? out.od : window._d; if (!S.sytu[d]) sytuNew(d); if (S.sytu[d]._x && !S.sytu[d]._x.includes('SA139-002')) S.sytu[d]._x.push('SA139-002'); const ids = sytuRows(d).map(r => r.id); out.inSy = ['SA105-007', 'SA139-002'].map(id => ids.includes(id));
    const sa = ids.filter(id => /^SA1\d\d-/.test(id)); out.sorted = sa.every((id, i) => !i || id.slice(0, 5) > sa[i - 1].slice(0, 5) || (id.slice(0, 5) === sa[i - 1].slice(0, 5) && sytuNum(id) > sytuNum(sa[i - 1]))); out.sa = sa;
    const fu0 = window.fleetUsage; const res = {};
    for (const id of ['SA105-007', 'SA139-002']) { const plan = (nr, st) => { const U = new Map([[id, { [d]: { rows: [{ r: { nr: '1', od: 'Gdynia Gł.', do: st, odj: '20:00', rodz: 'R' }, ob: { id: 'A' } }] }, [addDays(d, 1)]: { rows: [{ r: { nr, od: st, do: 'Gdynia Gł.', odj: '05:10', rodz: 'R' }, ob: { id: 'B' } }] } }]]); window.fleetUsage = () => U; _syAU = null; _syAC = new Map(); };
      const r1 = { id }; plan('9404', 'Gdynia Gł.'); sytuSet(d, r1, 'pr', '9404'); sytuSet(d, r1, 'pol', 'GDYNIA GŁ.'); plan('9400', 'Władysławowo'); const a = [sytuGet(d, r1, 'pr'), sytuGet(d, r1, 'pol')]; sytuSet(d, r1, 'pr', '1234'); res[id] = { a, b: sytuGet(d, r1, 'pr') }; }
    window.fleetUsage = fu0; _syAU = null; _syAC = new Map(); out.res = res;
    const D = S.sytu[d]; const fid = 'R~2~t9'; D._x = [...(D._x || []), fid]; D[fid] = { ser: 'SA105', nr: '7' }; out.dup = sytuRows(d).filter(r => r.id === 'SA105-007' || r.id === fid).length;
    out.pk = pkRows().map(f => f.id).filter(id => /^SA1\d\d-/.test(id)); out.fl = ['SA105-007','SA139-002'].map(id => S.fleet.some(f => f.id === id)); const ld = addDays(d, 1); if (!S.lk[ld]) S.lk[ld] = { od: d, rows: {} }; out.lk = ['SA105-007','SA139-002'].map(id => lkRows(ld).some(r => r.id === id)); return out; });
  ok('Dodany w Sytuacji i w PK+PH – oba w taborze', r.fl.every(Boolean), JSON.stringify(r.fl)); ok('Oba w PK+PH', ['SA105-007','SA139-002'].every(id => r.pk.includes(id)), JSON.stringify(r.pk)); ok('Oba w Licznikach', r.lk.every(Boolean), JSON.stringify(r.lk));
  ok('Nowe pojazdy są w Sytuacji', r.inSy.every(Boolean), JSON.stringify(r.inSy));
  ok('Nowe pojazdy po kolei w Sytuacji', r.sorted, JSON.stringify(r.sa));
  ok('Nowa seria po kolei w PK+PH (SA105 przed SA133)', r.pk.indexOf('SA105-007') < r.pk.findIndex(x => /^SA133-/.test(x)), JSON.stringify(r.pk.slice(0, 5)));
  for (const [id, x] of Object.entries(r.res)) ok(`${id}: plan później → 9400 WŁADYSŁAWOWO; wpis później → wpis`, x.a[0] === '9400' && x.a[1] === 'WŁADYSŁAWOWO' && x.b === '1234', JSON.stringify(x));
  ok('Nowy pojazd: pusty wiersz z jego numerem nie robi dubla', r.dup === 1, r.dup);
}, { h: 1000 });
