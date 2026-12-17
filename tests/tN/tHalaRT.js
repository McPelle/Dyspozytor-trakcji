// Hala: wiersz z tekstem → Pobierz Excel → Wczytaj z Excela → hala zostaje 1:1 (bez rozlania na kolumny)
require('../agF/t/h.js')(async (pg, ok) => {
  const r = await pg.evaluate(async () => { showView('grid'); const k = sheetTabs().filter(t => t.key[0] === 'y').at(-1).key; const d = k.slice(2); const m = d.slice(0, 7);
    const D0 = S.sytu[d] = S.sytu[d] || {}; D0._hala = { ...(D0._hala || {}), 'I-1': { pr: 'SA138-002 - PK' }, 'I-2': { pr: 'SA138-003 - PK' } };
    let blob = null; window.saveBlob = async (n, bl) => { blob = bl; return true; };
    await sytuExport(m, ['y', d]); const buf = await blob.arrayBuffer();
    const P = await sytuParse(buf); const D = (P.sy || {})[d] || {};
    return { d, hala: D._hala, x: D._x, keys: Object.keys(D).filter(k => !k.startsWith('_')).filter(k => /SA138-00[23]|PK/.test(k)) };
  });
  console.log(JSON.stringify(r));
  ok('hala I-1 tylko jako tekst wiersza', Object.keys((r.hala || {})['I-1'] || {}).length === 1, JSON.stringify((r.hala || {})['I-1']));
  ok('hala I-2 tylko jako tekst wiersza', Object.keys((r.hala || {})['I-2'] || {}).length === 1, JSON.stringify((r.hala || {})['I-2']));
  ok('brak dodatkowych wierszy pojazdów', !(r.x || []).some(x => /PK/.test(x)), JSON.stringify([r.x, r.keys]));
});
