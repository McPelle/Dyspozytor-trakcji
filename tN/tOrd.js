/* Łatka 10.13: pojazdy po kolei (seria, numer) w PK+PH, Sytuacji, Licznikach i Taborze – także dodane później i przy pomieszanym taborze */
require('../agF/t/h.js')(async (pg, ok) => {
  const W = ms => pg.waitForTimeout(ms);
  const ans = async v => { await pg.waitForTimeout(400); await pg.keyboard.type(v); await pg.keyboard.press('Enter'); await pg.waitForTimeout(500); for (let i = 0; i < 3; i++) { const d = await pg.evaluate(() => { const x = document.querySelector('.uiov'); return x ? x.innerText.slice(0, 200) : ''; }); if (!d) break; console.log('  okno:', d.replace(/\n/g, ' | ')); await pg.keyboard.press('Enter'); await pg.waitForTimeout(500); } };
  const m = await pg.evaluate(() => { showView('grid'); const d = sytuDays().filter(x => !syIsSample(x)).pop(); window._d = d;
    /* pomieszany tabor: SA138 przed SA137, SA136 na końcu */ const F = S.fleet; const take = re => F.filter(f => re.test(f.id)); const a = take(/^SA138-/), b = take(/^SA137-/), c = take(/^SA136-/); const rest = F.filter(f => !/^SA13[678]-/.test(f.id)); S.fleet = [...rest, ...a, ...b, ...c].reverse(); MECH.invalidate(); return d.slice(0, 7); });
  await pg.evaluate(m => openTab('k:' + m), m); await W(500); await pg.click('[data-act="pk-addveh"]'); await ans('SA137-001');
  const r = await pg.evaluate(() => { const d = window._d; const sa = L => L.filter(id => /^SA13[678]-/.test(id));
    const isSorted = L => L.every((id, i) => !i || (id.slice(0, 5) > L[i - 1].slice(0, 5)) || (id.slice(0, 5) === L[i - 1].slice(0, 5) && sytuNum(id) > sytuNum(L[i - 1])));
    const pk = sa(pkRows().map(f => f.id)); const sy = sa(sytuRows(d).map(r => r.id)); const ld = lkDays().pop() || d; const lk = sa(lkRows(ld).map(r => r.id));
    showView('tabor'); const tb = sa([...document.querySelectorAll('#v-tabor .vcards [data-id], #v-tabor .vcards .vcard')].map(e => e.dataset.id || (e.querySelector('b,h3') || e).textContent.trim()).map(x => (x.match(/SA13[678]-\d+/) || [''])[0]).filter(Boolean));
    return { has: S.fleet.some(f => f.id === 'SA137-001'), pk, sy, lk, tb, ok: { pk: isSorted(pk), sy: isSorted(sy), lk: isSorted(lk), tb: isSorted(tb) } }; });
  ok('Dodano SA137-001', r.has, JSON.stringify(r));
  ok('PK+PH: SA136 → SA137 (001 pierwszy) → SA138', r.ok.pk && r.pk.indexOf('SA137-001') >= 0 && r.pk.indexOf('SA137-001') < r.pk.findIndex(x => /^SA137-0(0[2-9]|[1-9])/.test(x)), JSON.stringify(r.pk));
  ok('Sytuacja po kolei', r.ok.sy, JSON.stringify(r.sy));
  ok('Liczniki po kolei', r.ok.lk, JSON.stringify(r.lk));
  ok('Tabor po kolei', r.ok.tb && r.tb.length > 3, JSON.stringify(r.tb));
});
