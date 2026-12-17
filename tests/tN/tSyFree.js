/* Łatka 10.10: pusty wiersz w Sytuacji, pojazd jeżdżący wraca mimo usunięcia, PDF „w trakcie” poprawny */
const fs = require('fs');
require('../agF/t/h.js')(async (pg, ok) => {
  const r = await pg.evaluate(async () => { showView('grid'); const k = sheetTabs().filter(t => t.key[0] === 'y').at(-1).key; const day = k.slice(2); openTab(k); await new Promise(r => setTimeout(r, 300));
    const s0 = XA.sh(); const i = s0.rows.findIndex(x => x.f && x.grp === 2); s0.setSel(i, 1); const n0 = s0.rows.length;
    syAddFree(day); await new Promise(r => setTimeout(r, 200)); const s1 = XA.sh(); const fr = s1.rows.find(x => syFree(x.id)); const n1 = s1.rows.length;
    const ser0 = fr ? ssCellTxt(s1, fr, s1.cols[1]) : 'X'; const grp = fr && fr.grp;
    s1.set([{ row: fr, col: s1.cols[1], v: 'SA999' }, { row: fr, col: s1.cols[2], v: '001' }, { row: fr, col: s1.cols.find(c => c.k === 'uw'), v: 'WOLNY WIERSZ' }], 't');
    const s2 = XA.sh(); const fr2 = s2.rows.find(x => x.id === fr.id); const vals = [1, 2].map(c => ssCellTxt(s2, fr2, s2.cols[c]));
    /* jeżdżący pojazd usunięty z sytuacji wraca */ const run = S.fleet.find(f => sytuGrp(f) === 2 && !MECH.isCH(f.id, day)); const fu0 = window.fleetUsage; window.fleetUsage = () => new Map([[run.id, { [addDays(day, 1)]: { km: 10 } }]]);
    let back = null; if (run) { const D = S.sytu[day]; D._hid = [run.id]; renderSheet(); back = XA.sh().rows.some(x => x.id === run.id); delete D._hid; } window.fleetUsage = fu0;
    const pb = await placeholderBlob('pdf', false); const u8 = new Uint8Array(await pb.arrayBuffer()); let bs = ''; for (const x of u8) bs += String.fromCharCode(x);
    return { n0, n1, ser0, grp, vals, run: run && run.id, back, pdf: btoa(bs) }; });
  fs.writeFileSync(process.env.S + '/plh.pdf', Buffer.from(r.pdf, 'base64')); const pi = require('child_process').execSync('pdfinfo ' + process.env.S + '/plh.pdf 2>&1').toString();
  delete r.pdf;
  ok('Pusty wiersz: wstawiony, pusta Seria/Numer, w grupie SA', r.n1 === r.n0 + 1 && r.ser0 === '' && r.grp === 2, JSON.stringify(r));
  ok('Pusty wiersz: wpisana Seria i Numer zostają', r.vals[0] === 'SA999' && r.vals[1] === '001', JSON.stringify(r));
  ok('Usunięty, ale jeżdżący pojazd wraca do Sytuacji', r.run && r.back === true, JSON.stringify(r));
  ok('PDF „w trakcie tworzenia” jest poprawnym PDF', /Pages:\s+1/.test(pi), pi);
});
require('../agF/t/h.js')(async (pg, ok) => {
  const r = await pg.evaluate(async () => { showView('grid'); const k = sheetTabs().filter(t => t.key[0] === 'y').at(-1).key; const day = k.slice(2); openTab(k); await new Promise(r => setTimeout(r, 300));
    const n0 = XA.sh().rows.length; const ud = window.uiDialog; window.uiDialog = () => Promise.resolve(''); syAddRow(day); await new Promise(r => setTimeout(r, 400)); window.uiDialog = ud;
    const ud2 = window.uiDialog; window.uiDialog = () => Promise.resolve('133-029'); const D = S.sytu[day] = S.sytu[day] || {}; D._hid = ['SA133-029']; D._hidT = { 'SA133-029': Date.now() + 1e7 }; renderSheet(); const h0 = XA.sh().rows.some(x => x.id === 'SA133-029'); syAddRow(day); await new Promise(r => setTimeout(r, 400)); window.uiDialog = ud2;
    return { add: XA.sh().rows.length - n0, h0, back: XA.sh().rows.some(x => x.id === 'SA133-029') }; });
  ok('„＋ Dodaj wiersz” z pustym polem = pusty wiersz', r.add >= 1, JSON.stringify(r));
  ok('„＋ Dodaj wiersz” 133-029 przywraca usunięty SA133-029', r.h0 === false && r.back === true, JSON.stringify(r));
});
