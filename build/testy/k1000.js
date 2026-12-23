const { chromium } = require('playwright'); const fs = require('fs');
const N = +process.argv[4] || 1000;
(async () => { const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1500, height: 900 } });
  await p.route(/^https?:/, r => r.abort()); p.on('dialog', d => d.accept());
  await p.goto('file://' + process.argv[2]); await p.waitForTimeout(1500);
  await p.evaluate(k => { applyLoadedState(k); save(true); }, JSON.parse(fs.readFileSync(process.argv[3], 'utf8'))); await p.reload(); await p.waitForTimeout(3000);
  const r = await p.evaluate(async N => {
    const keys = sheetTabs().map(t => t.key).filter(k => /^y:/.test(k)); const W = ms => new Promise(r => setTimeout(r, ms));
    const chkDoc = doc => { const h = doc.querySelector('h1'), dt = h && h.querySelector('.dt'); if (!h || !dt) return 'brak h1/daty'; const w = doc.defaultView, c = w.getComputedStyle(h), cd = w.getComputedStyle(dt);
      const ok = c.backgroundColor === 'rgb(226, 239, 218)' && c.borderTopWidth === '2px' && c.borderTopColor === 'rgb(169, 208, 142)' && c.borderBottomWidth === '2px' && cd.backgroundColor === 'rgb(212, 0, 26)' && cd.color === 'rgb(255, 255, 255)';
      return ok ? '' : [c.backgroundColor, c.borderTopWidth, c.borderTopColor, cd.backgroundColor, cd.color].join('|'); };
    const res = { druk: [0, 0], pdf: [0, 0], excel: [0, 0], err: [], xlj: typeof ExcelJS };
    const got = []; window.saveBlob = async (n, bl) => { got.push(bl); return true; };
    const ifr = document.createElement('iframe'); ifr.style.cssText = 'position:fixed;left:0;top:0;width:794px;height:1123px;opacity:0'; document.body.append(ifr);
    for (let i = 0; i < N; i++) { const k = keys[i % keys.length], d = k.slice(2);
      try { // druk z programu
        const before = new Set(document.querySelectorAll('iframe')); const op = Window.prototype.print; sytuPrint('y', d); await W(30); { const bt = [...document.querySelectorAll('button')].find(x => x.textContent === 'Drukuj tak jak jest'); if (bt) { bt.click(); await W(30); } }
        const fr = [...document.querySelectorAll('iframe')].find(f => !before.has(f)); let e = fr ? chkDoc(fr.contentDocument) : 'brak ramki druku'; if (fr) fr.remove();
        res.druk[e ? 1 : 0]++; if (e && res.err.length < 10) res.err.push('druk ' + k + ' ' + e);
      } catch (x) { res.druk[1]++; res.err.length < 10 && res.err.push('druk ' + x.message); }
      try { // PDF (ta sama strona, która idzie do PDF)
        await syTabReady(k); const html = sytuSnapHtml(k, 'one'); const dd = ifr.contentDocument; dd.open(); dd.write(html); dd.close(); const e = chkDoc(dd);
        res.pdf[e ? 1 : 0]++; if (e && res.err.length < 10) res.err.push('pdf ' + k + ' ' + e);
      } catch (x) { res.pdf[1]++; res.err.length < 10 && res.err.push('pdf ' + x.message); }
      try { // Excel (ta zakładka)
        got.length = 0; await sytuExport('2026-12', ['y', d]); const wb = new ExcelJS.Workbook(); await wb.xlsx.load(await got[0].arrayBuffer());
        const ws = wb.worksheets.find(w => w.state !== 'hidden' && w.state !== 'veryHidden'); const c = ws.getCell('C3'); const f = c.fill && c.fill.fgColor && c.fill.fgColor.argb, bt = c.border && c.border.top;
        const rt = c.value && c.value.richText || []; const red = rt.some(x => /\d\d\.\d\d\.\d{4}r\./.test(x.text) && x.font && x.font.color && /FFFFFF$/i.test(x.font.color.argb || ''));
        const pill = ws.getCell('L3'); const e = (f === 'FFE2EFDA' && bt && bt.style === 'medium' && /A9D08E$/i.test(bt.color && bt.color.argb || '')) ? '' : 'C3 ' + f + ' ' + JSON.stringify(bt);
        res.excel[e ? 1 : 0]++; if (e && res.err.length < 10) res.err.push('excel ' + k + ' ' + e); if (i === 0) res.excelTab = ws.name + ' tab=' + JSON.stringify(ws.properties.tabColor) + ' rt=' + rt.length + ' red=' + red + ' L3=' + JSON.stringify(pill.value).slice(0, 40);
      } catch (x) { res.excel[1]++; res.err.length < 10 && res.err.push('excel ' + x.message); }
    }
    return res; }, N);
  console.log(JSON.stringify(r)); await b.close(); })();
