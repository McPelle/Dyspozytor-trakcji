// 10.70 – test kartek Sytuacji przy różnej liczbie pojazdów (zmyślone numery 9xx): druk z programu, PDF, Excel – te same kartki,
// najwyżej 2 kartki, nic nie ucięte, żaden wiersz nie zginął ani się nie powtórzył, zwinięta grupa się nie drukuje.
// Użycie: node k2pg.js <program.html> <dane.json> <N rund> [dodatkowe pojazdy, np. 0,10,20,30,40,60,80]
const { chromium } = require('playwright'); const fs = require('fs');
/* MECHANIZM NR 1 (10.82, ZESTAW pkt 8): awaria node nie może zniknąć bez śladu – przyczyna w ostatniej linii i w k2pg_err.log. Nie usuwać. */
const crash = e => { const m = String((e && e.stack) || e).slice(0, 600); try { fs.appendFileSync(require('path').join(__dirname, '..', '..', 'k2pg_err.log'), new Date().toISOString() + ' ' + m + '\n'); } catch (x) { } console.log(JSON.stringify({ crash: [0, 1], err: m.slice(0, 300) })); process.exit(0); };
process.on('unhandledRejection', crash); process.on('uncaughtException', crash);
const N = +process.argv[4] || 300, EX = (process.argv[5] || '0,10,20,30,40,60,80').split(',').map(Number);
(async () => { const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1500, height: 900 } }); const pe = [];
  p.on('pageerror', e => pe.push(e.message.slice(0, 160))); await p.route(/^https?:/, r => r.abort()); p.on('dialog', d => d.accept());
  await p.goto('file://' + process.argv[2]); await p.waitForTimeout(1500);
  const K = JSON.parse(fs.readFileSync(process.argv[3], 'utf8')); const tot = { druk: [0, 0], pdf: [0, 0], excel: [0, 0], rows: [0, 0], max2: [0, 0], coll: [0, 0], err: [], pages: {} };
  const per = Math.ceil(N / EX.length); const EVERY = +(process.env.EVERY || 1);
  for (const ex of EX) {
    await p.evaluate(k => { applyLoadedState(k); save(true); }, K); await p.reload(); await p.waitForTimeout(2500); await p.evaluate(e => { window.__XL_EVERY = e; window.__PDF_EVERY = e; }, EVERY);
    const r = await p.evaluate(async ([ex, per, seed]) => {
      const ser = ['EN57', 'SA136', 'EN57AP', 'SA133', 'SA138', '36WEhb', '120A']; for (let i = 0; i < ex; i++) vehFleetAdd(ser[i % ser.length] + '-' + (900 + i)); save(true);
      const W = ms => new Promise(r => setTimeout(r, ms)); let s = seed; const R = n => { s = (s * 1103515245 + 12345) % 2147483648; return Math.floor(s / 65536) % n; };
      const res = { druk: [0, 0], pdf: [0, 0], excel: [0, 0], rows: [0, 0], max2: [0, 0], coll: [0, 0], err: [], pages: {} }; const E = (t, m) => { res[t][1]++; if (res.err.length < 12) res.err.push(t + ' ex' + ex + ' ' + m); };
      const got = []; window.saveBlob = async (n, bl) => { got.push(bl); return true; };
      const keys = sheetTabs().map(t => t.key).filter(k => /^y:/.test(k));
      const rowTxt = tr => [...tr.cells].slice(0, 3).map(c => c.textContent.trim()).join('|');
      const rowFmt = (tr, w) => [...tr.cells].map(c => { const q = w.getComputedStyle(c), sp = c.querySelector('span'), qs = sp ? w.getComputedStyle(sp) : q; return [q.backgroundColor, qs.color, qs.fontWeight, qs.fontStyle, qs.fontSize, q.borderTopWidth, q.borderBottomWidth].join(','); }).join(';');
      const pageCheck = (doc, pgEl) => { const w = doc.defaultView; const h = pgEl.querySelector('h1'), dt = h && h.querySelector('.dt'); if (!h || !dt) return 'brak tytułu';
        const c = w.getComputedStyle(h); if (c.backgroundColor !== 'rgb(226, 239, 218)' || c.borderTopWidth !== '2px') return 'brak zielonej ramki';
        const R0 = pgEl.getBoundingClientRect(); if (R0.height > 1070) return 'kartka za wysoka ' + Math.round(R0.height);
        const trs = [...pgEl.querySelectorAll('tbody tr')]; const tw = pgEl.querySelector('.tw').getBoundingClientRect();
        for (const tr of trs) { const rr = tr.getBoundingClientRect(); if (rr.bottom > R0.bottom + 0.5 || rr.height < 8) return 'wiersz poza kartką/za niski ' + Math.round(rr.bottom) + '/' + Math.round(R0.bottom);
          for (const sp of tr.querySelectorAll('td>.x>span')) { const x = sp.parentNode; if (sp.scrollWidth > x.clientWidth + 1.5 || sp.offsetHeight > x.clientHeight + 1.5) return 'ucięty tekst: ' + sp.textContent.slice(0, 12).replace(/[A-ZŁŚŻŹĆŃÓĘĄ]{4,}/g, 'X'); } }
        return ''; };
      for (let i = 0; i < per; i++) {
        const k = keys[R(keys.length)], d = k.slice(2); const C = syColl(); for (const x of Object.keys(C)) if (x.startsWith('y|')) delete C[x];
        let collG = null; if (R(3) === 0) { collG = R(2) ? '3' : '0'; C['y|' + collG] = 1; } save(true); _syRC = null; openTab(k); await W(200); await syTabReady(k);
        // oczekiwane wiersze: wszystkie wiersze arkusza (rozwinięte) bez zwiniętej grupy
        SY_EXPAND = true; _syRC = null; renderSheet(); await W(50); const all = (VR._sytuSheet.rows || []); SY_EXPAND = false; _syRC = null; renderSheet(); await W(50);
        const expN = all.filter(r => !(collG != null && String(r.grp) === collG)).length; const collIds = collG == null ? [] : all.filter(r => String(r.grp) === collG && !r.lbl).map(r => r.id);
        const parts = await syParts(k); res.pages[parts.length] = (res.pages[parts.length] || 0) + 1; if (parts.length > 2) E('max2', parts.length + ' kartki'); else res.max2[0]++;
        // druk z programu
        let drukPages = null, drukFmt = null; try { const before = new Set(document.querySelectorAll('iframe')); sytuPrint('y', d); await W(40); { const bt = [...document.querySelectorAll('button')].find(x => x.textContent === 'Drukuj tak jak jest'); if (bt) { bt.click(); await W(40); } }
          const fr = [...document.querySelectorAll('iframe')].find(f => !before.has(f)); if (!fr) E('druk', 'brak ramki'); else { const doc = fr.contentDocument; try { fr.contentWindow.dispatchEvent(new Event('beforeprint')); } catch (e) { }
            const pgs = [doc.getElementById('pg'), ...doc.querySelectorAll('.pgx')]; drukPages = pgs.map(pg => [...pg.querySelectorAll('tbody tr')].map(rowTxt)); drukFmt = pgs.map(pg => [...pg.querySelectorAll('tbody tr')].map(tr => rowFmt(tr, doc.defaultView))); let e = '';
            for (const pg of pgs) { e = e || pageCheck(doc, pg); } if (pgs.length > 1) { const p1 = pgs[0], ft = p1.querySelector('.foot').getBoundingClientRect(), free = p1.getBoundingClientRect().bottom - ft.bottom - 3; const r2 = pgs[1].querySelector('tbody tr'); const h2 = r2.getBoundingClientRect().height; const lastGl = [...p1.querySelectorAll('tbody tr')].pop(); if (free > h2 + 2 && !r2.classList.contains('glbl') && !(r2.previousElementSibling == null && lastGl && lastGl.classList.contains('glbl'))) e = e || ('kartka 1 niezapełniona: wolne ' + Math.round(free) + ' px, wiersz ' + Math.round(h2)); res.free = Math.max(res.free || 0, Math.round(free)); } if (pgs.length !== parts.length) e = e || ('kartek ' + pgs.length + ' a części ' + parts.length);
            const n = drukPages.reduce((a, x) => a + x.length, 0); if (n !== expN) { E('rows', 'druk wierszy ' + n + ' zamiast ' + expN); } else res.rows[0]++;
            const cellSet = new Set(drukPages.flat().flatMap(t => t.split('|'))); const bad = collIds.filter(id => cellSet.has(id)); if (bad.length) E('coll', 'zwinięta grupa na wydruku: ' + bad.length + ' ' + bad.slice(0, 2).join(',').replace(/[A-ZŁŚŻŹĆŃÓĘĄ]{4,}/g, 'X')); else res.coll[0]++;
            e ? E('druk', k + ' ' + e) : res.druk[0]++; fr.remove(); } } catch (x) { E('druk', x.message); }
        // PDF: te same kartki co druk (strona po stronie) + prawdziwy plik PDF
        try { let e = ''; for (let pi = 0; pi < parts.length; pi++) { const h = sytuSnapHtml(k, parts[pi]); const fr = document.createElement('iframe'); fr.style.cssText = 'position:fixed;left:-3000px;top:0;width:794px;height:1123px'; document.body.append(fr);
            const dd = fr.contentDocument; dd.open(); dd.write(h.replace('<body>', '<body style="padding:7mm;width:210mm;height:297mm;overflow:hidden">')); dd.close(); await W(60); try { await dd.fonts.ready; } catch (x) { } fr.contentWindow.dispatchEvent(new Event('beforeprint'));
            const pg = dd.getElementById('pg'); e = e || pageCheck(dd, pg); const seq = [...pg.querySelectorAll('tbody tr')].map(rowTxt); if (drukPages && JSON.stringify(seq) !== JSON.stringify(drukPages[pi])) e = e || ('kartka ' + (pi + 1) + ' inna niż w druku');
            if (drukFmt) { const fm = [...pg.querySelectorAll('tbody tr')].map(tr => rowFmt(tr, fr.contentWindow)); const bi = fm.findIndex((x, ii) => x !== drukFmt[pi][ii]); if (bi >= 0) e = e || ('formatowanie kartki ' + (pi + 1) + ' wiersz ' + (bi + 1) + ' inne niż w druku'); } fr.remove(); }
          if (i % (+(window.__PDF_EVERY || 1)) === 0) { got.length = 0; await sytuPdf([k], 'test'); const txt = await got[0].text(); const np = (txt.match(/\/Type\s*\/Page(?!s)/g) || []).length; if (np !== parts.length) e = e || ('PDF stron ' + np + ' a kartek ' + parts.length); }
          e ? E('pdf', k + ' ' + e) : res.pdf[0]++; } catch (x) { E('pdf', x.message); }
        // Excel: kartki Excela z tych samych stron
        if (i % (+(window.__XL_EVERY || 1)) === 0) try { got.length = 0; await sytuExport(d.slice(0, 7), ['y', d]); const wb = new ExcelJS.Workbook(); await wb.xlsx.load(await got[0].arrayBuffer());
          const ws = wb.worksheets.find(w => w.state !== 'hidden' && w.state !== 'veryHidden'); let e = ''; const nb = (ws.rowBreaks || []).length + 1; const fh = ws.pageSetup && ws.pageSetup.fitToHeight;
          if (nb !== parts.length && fh !== parts.length) e = 'Excel kartek ' + nb + '/' + fh + ' a druk ' + parts.length;
          const c = ws.getCell('C3'); if (!(c.fill && c.fill.fgColor && c.fill.fgColor.argb === 'FFE2EFDA')) e = e || 'Excel bez zielonej ramki tytułu';
          let tx = ''; const xcells = new Set(); ws.eachRow(r => r.eachCell(c => { const v = c.value; const t = (v && v.richText ? v.richText.map(x => x.text).join('') : String(v ?? '')); tx += ' ' + t; xcells.add(t.trim()); }));
          if (collIds.some(id => xcells.has(id))) e = e || 'Excel: zwinięta grupa na kartce';
          if (drukPages) { const ids = drukPages.flat().map(t => t.split('|').find(x => /^[A-Z0-9]+-\d+/i.test(x))).filter(Boolean); const miss = ids.filter(id => !tx.includes(id)); if (miss.length) e = e || ('Excel brak ' + miss.length + ' pojazdów'); }
          e ? E('excel', k + ' ' + e) : res.excel[0]++; } catch (x) { E('excel', x.message); }
      }
      return res; }, [ex, per, 7 + ex]);
    for (const t of ['druk', 'pdf', 'excel', 'rows', 'max2', 'coll']) { tot[t][0] += r[t][0]; tot[t][1] += r[t][1]; } tot.err.push(...r.err.slice(0, 4)); for (const [a, c] of Object.entries(r.pages)) tot.pages[a] = (tot.pages[a] || 0) + c;
    console.log('ex' + ex, JSON.stringify(r).slice(0, 400));
  }
  tot.js = pe.slice(0, 5); console.log(JSON.stringify(tot)); await b.close(); })();
