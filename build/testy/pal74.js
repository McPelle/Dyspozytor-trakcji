// 10.74: paleta kolorów jak w Excelu – w każdej zakładce: wstążka (wypełnienie + czcionka), kolory motywu 60, standardowe 10, Brak wypełnienia,
// Więcej kolorów… → okno Kolory (Standardowy plaster miodu, Niestandardowy RGB), OK / Anuluj / Esc.  użycie: node pal74.js <program.html> <dane.json> [zrzut.png]
const { chromium } = require('playwright'); const fs = require('fs');
(async () => { const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1500, height: 900 } }); await p.route(/^https?:/, r => r.abort()); p.on('dialog', d => d.accept());
  const errs = []; p.on('pageerror', e => errs.push(String(e).slice(0, 200)));
  await p.goto('file://' + process.argv[2]); await p.waitForTimeout(1500); await p.evaluate(k => { applyLoadedState(k); save(true); }, JSON.parse(fs.readFileSync(process.argv[3], 'utf8'))); await p.reload(); await p.waitForTimeout(3000);
  const bad = []; let ok = 0; const chk = (c, m) => { if (c) ok++; else bad.push(m); };
  const tabs = await p.evaluate(() => { const T = sheetTabs(); const pick = re => (T.find(t => re.test(t.key)) || {}).key; return [...new Set(T.map(t => t.key.slice(0, 2)))].map(pf => T.find(t => t.key.startsWith(pf)).key); });
  for (const tk of tabs) {
    await p.keyboard.press('Escape');
    const prep = await p.evaluate(async tk => { if (/^p:/.test(tk)) { openTab(tk); await new Promise(r => setTimeout(r, 1500)); const r = G.rows.findIndex(x => x && x.r && !x.sum); G.sel.r = G.sel.ar = r; G.sel.c = G.sel.ac = 2; paintSel(); $('#gridwrap').focus(); return 'grid'; }
      openTab(tk); await new Promise(r => setTimeout(r, 1200)); const sh = XA.sh(); if (!sh) return 'skip'; const r = sh.rows.findIndex(x => x && !x.lbl && !x._new && !x._sum && (!x.id || !/^k:/.test(tk) || ['GD', 'X', 'UTK', 'NAPR'].includes(MECH.avail(x.id, (sh.cols.find(c => c.date) || {}).date)))); const c = sh.cols.findIndex(c => (/^k:/.test(tk) ? !!c.date : true) && sh.canEdit(sh.rows[r], c)); sh.setSel(r, Math.max(0, c)); sh.wrap.focus(); return 'sh'; }, tk);
    if (prep === 'skip') { bad.push(tk + ': nie otwiera się jako arkusz'); continue; }
    const key = () => p.evaluate(() => { const t = fmtTarget(); return t && t.cur; });
    const fmt = () => p.evaluate(() => { const t = fmtTarget(); return t && t.cur ? Object.assign({}, (S.fmt || {})[t.cur]) : null; });
    for (const kind of ['bg', 'fc']) {
      const open = async () => { await p.evaluate(k => { const b = [...document.querySelectorAll('.fdd')].find(x => x.offsetParent && x.title === (k === 'fc' ? 'Wybierz kolor czcionki' : 'Wybierz kolor wypełnienia')); if (b) b.click(); else fmtPalette(document.body, k); }, kind); await p.waitForTimeout(150); };
      await open(); const n = await p.evaluate(() => { const P = document.querySelector('.fmtpal.xlpal'); return P ? { sw: P.querySelectorAll('.fps').length, txt: P.innerText } : null; });
      chk(n && n.sw >= 70 && /Kolory motywu/.test(n.txt) && /Kolory standardowe/.test(n.txt) && /Więcej kolorów/.test(n.txt) && (kind === 'fc' ? /Automatyczny/.test(n.txt) : /Brak wypełnienia/.test(n.txt)), `${tk} ${kind}: paleta ${JSON.stringify(n && n.sw)}`);
      await p.click('.fmtpal.xlpal .fps[data-c="#ddebf7"]'); await p.waitForTimeout(100); let f = await fmt(); chk(f && f[kind] === '#ddebf7', `${tk} ${kind}: motyw → ${JSON.stringify(f)}`);
      await open(); await p.click('.fmtpal.xlpal .fps[data-c="#c00000"]'); await p.waitForTimeout(100); f = await fmt(); chk(f && f[kind] === '#c00000', `${tk} ${kind}: standardowy`);
      await open(); await p.click('.fmtpal.xlpal .fpmore'); await p.waitForTimeout(150); chk(await p.isVisible('.xcdlg .xcbox'), `${tk} ${kind}: okno Kolory`);
      await p.click('.xcdlg .xct:nth-child(2)'); for (const [i, v] of [[1, '12'], [2, '34'], [3, '56']]) { await p.fill(`.xcdlg .xcnum >> nth=${i - 1}`, v); }
      await p.click('.xcdlg .xcok'); await p.waitForTimeout(100); f = await fmt(); chk(f && f[kind] === '#0c2238', `${tk} ${kind}: RGB 12,34,56 → ${JSON.stringify(f)}`);
      await open(); await p.click('.fmtpal.xlpal .fpmore'); await p.waitForTimeout(150); await p.click('.xcdlg .xchoney .xchx >> nth=20'); const hc = await p.evaluate(() => document.querySelectorAll('.xcdlg .xchoney .xchx')[20].dataset.c); await p.click('.xcdlg .xcok'); await p.waitForTimeout(100); f = await fmt(); chk(f && f[kind] === hc, `${tk} ${kind}: plaster`);
      await open(); await p.click('.fmtpal.xlpal .fpmore'); await p.waitForTimeout(150); await p.click('.xcdlg .xchoney .xchx >> nth=3'); await p.click('.xcdlg .xccancel'); f = await fmt(); chk(f && f[kind] === hc, `${tk} ${kind}: Anuluj nie zmienia`);
      await open(); await p.click('.fmtpal.xlpal .fpmore'); await p.waitForTimeout(150); await p.keyboard.press('Escape'); chk(!(await p.isVisible('.xcdlg')), `${tk} ${kind}: Esc zamyka`);
      await open(); const rec = await p.evaluate(() => /Ostatnie kolory/.test(document.querySelector('.fmtpal.xlpal').innerText)); chk(rec, `${tk} ${kind}: ostatnie kolory`);
      await p.click(kind === 'fc' ? '.fmtpal.xlpal .fpauto' : '.fmtpal.xlpal .fpnone'); await p.waitForTimeout(100); f = await fmt(); chk(!f || !f[kind], `${tk} ${kind}: brak/automatyczny`);
      await p.evaluate(() => { const t = fmtTarget(); }); await p.keyboard.press('Control+z'); await p.waitForTimeout(80); f = await fmt(); chk(f && f[kind] === hc, `${tk} ${kind}: Ctrl+Z`);
    }
  }
  const shot = process.argv[4]; if (shot) { await p.evaluate(() => fmtPalette(document.querySelector('.fdd') || document.body, 'bg')); await p.waitForTimeout(200); await p.screenshot({ path: shot.replace('.png', '_a.png') }); await p.click('.fmtpal.xlpal .fpmore'); await p.waitForTimeout(200); await p.screenshot({ path: shot.replace('.png', '_b.png') }); await p.click('.xcdlg .xct:nth-child(2)'); await p.waitForTimeout(200); await p.screenshot({ path: shot.replace('.png', '_c.png') }); }
  console.log(JSON.stringify({ ok, bad, errs, tabs: tabs.length })); await b.close(); })();
