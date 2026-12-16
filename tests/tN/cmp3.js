/* Łatka 10.7: wydruk z programu = pobrany PDF = pobrany Excel (po wydrukowaniu) – kilka scenariuszy */
const { chromium } = require('playwright'); const fs = require('fs'); const OUT = process.env.S + '/cmp3';
(async () => { fs.rmSync(OUT, { recursive: true, force: true }); fs.mkdirSync(OUT);
  const b = await chromium.launch(); const ctx = await b.newContext({ viewport: { width: 1600, height: 900 } }); const pg = await ctx.newPage(); await pg.route(/open-meteo|firebase|gstatic/, r => r.abort());
  await pg.goto('file://' + process.env.S + '/build/Dyspozytor_Trakcji_PRS_Gdynia.html'); await pg.waitForTimeout(2500);
  await pg.evaluate(() => { showView('grid'); window.__enc = async bl => { const u = new Uint8Array(await bl.arrayBuffer()); let s = ''; for (let i = 0; i < u.length; i += 8192) s += String.fromCharCode.apply(null, u.subarray(i, i + 8192)); return btoa(s); }; window.__got = {}; window.saveBlob = async (n, bl) => { window.__got[/xlsx$/.test(n) ? 'x' : 'p'] = bl; return true; }; });
  const SC = [['A_zwykly', 'y', ''], ['B_sezon_wagony', 'y', 'season'], ['C_hala_2_kartki', 'y', 'split'], ['D_liczniki', 'l', '']];
  for (const [name, kind, mode] of SC) {
    const r = await pg.evaluate(async ([kind, mode]) => { const k = sheetTabs().filter(t => t.key[0] === kind).at(-1).key; const d = k.slice(2);
      if (mode === 'season') { MECH.isCH = () => false; S.avail = S.avail || {}; for (const f of S.fleet.filter(isCoachVeh)) { S.avail[f.id] = S.avail[f.id] || {}; S.avail[f.id][d] = 'GD'; } }
      if (mode === 'split') { S.sytu[d] = S.sytu[d] || {}; S.sytu[d]._prn = 'split'; }
      _syRC = null; openTab(k); await new Promise(z => setTimeout(z, 700)); renderSheet(); await new Promise(z => setTimeout(z, 400));
      const parts = mode === 'split' ? ['veh', 'hala'] : ['one']; const htmls = parts.map(p => sytuSnapHtml(k, p));
      window.__got = {}; await sytuPdf([k], 't'); await sytuExport(d.slice(0, 7), [kind, d]);
      const out = { htmls, p: await __enc(__got.p), x: await __enc(__got.x) };
      if (mode === 'split') delete S.sytu[d]._prn; return out; }, [kind, mode]);
    const dir = OUT + '/' + name; fs.mkdirSync(dir);
    fs.writeFileSync(dir + '/pdf.pdf', Buffer.from(r.p, 'base64')); fs.writeFileSync(dir + '/excel.xlsx', Buffer.from(r.x, 'base64'));
    for (let i = 0; i < r.htmls.length; i++) { const p2 = await ctx.newPage(); await p2.setViewportSize({ width: 794, height: 1123 }); await p2.setContent(r.htmls[i]); await p2.waitForTimeout(1000); await p2.emulateMedia({ media: 'print' }); await p2.pdf({ path: `${dir}/program${i}.pdf`, preferCSSPageSize: true, printBackground: true }); await p2.close(); }
    console.log(name, 'ok');
  }
  await b.close(); })();
