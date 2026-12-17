// usunięcie wiersza pojazdu w Sytuacji (prawy przycisk → Usuń wiersz → potwierdzenie) – znika i nie wraca po odświeżeniu
const { chromium } = require('playwright'); const S = process.env.S;
(async () => { const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 1600, height: 1000 } }); let bad = 0;
  await require('./ukLoad.js')(p, process.argv[2], S + '/ukopia/k17.json');
  for (const [D, id] of [['2026-12-17', 'SA133-030'], ['2026-12-17', 'SA138-005'], ['2026-12-16', 'EN57-1247']]) {
    await p.evaluate(([D, id]) => { openTab('y:' + D); const s = VR._sytuSheet; const r = s.rows.findIndex(x => x.id === id); s.setSel(r, 2); s.wrap.focus(); s.cfg.delRow(s.rows[r]); }, [D, id]); await p.waitForTimeout(500);
    const btns = await p.evaluate(() => [...document.querySelectorAll('.uidlg button, dialog button, .modal button, [class*=dlg] button')].filter(x => x.getClientRects().length).map(x => x.textContent.trim()));
    await p.evaluate(() => { const bs = [...document.querySelectorAll('.uidlg button, dialog button, .modal button, [class*=dlg] button')].filter(x => x.getClientRects().length); const ok = bs.find(x => /^(OK|Tak|Usuń)/i.test(x.textContent.trim())) || bs[bs.length - 1]; ok && ok.click(); }); await p.waitForTimeout(600);
    const a = await p.evaluate(([D, id]) => { openTab('y:' + D); return VR._sytuSheet.rows.some(r => r.id === id); }, [D, id]);
    await p.reload(); await p.waitForTimeout(2500);
    const c = await p.evaluate(([D, id]) => { openTab('y:' + D); return VR._sytuSheet.rows.some(r => r.id === id); }, [D, id]);
    const ok = !a && !c; if (!ok) bad++; console.log((ok ? 'OK ' : 'FAIL ') + `${D} ${id}: przyciski [${btns}] po usunięciu jest=${a}, po odświeżeniu jest=${c}`);
  }
  // zmiana planu w Pracy PO usunięciu → pojazd wraca (SA133-030: plan na 18.12 skrócony o ostatni kurs)
  const back = await p.evaluate(() => { const u = fleetUsage().get('SA133-030') || {}; const rows = (u['2026-12-18'] || {}).rows || []; const last = rows[rows.length - 1]; for (const P of S.prace) if (P.cells && P.cells[last.r.uid] && P.cells[last.r.uid]['2026-12-18']) { P.cells[last.r.uid]['2026-12-18'] = ''; } try { MECH.invalidate(); } catch (e) { } try { DATA_REV++; } catch (e) { } save(); openTab('y:2026-12-17'); return VR._sytuSheet.rows.some(r => r.id === 'SA133-030'); });
  if (!back) bad++; console.log((back ? 'OK ' : 'FAIL ') + 'po późniejszej zmianie planu w Pracy SA133-030 wrócił: ' + back);
  console.log(bad ? 'WYNIK FAIL' : 'WYNIK OK'); await b.close(); })();
