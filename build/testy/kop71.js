// Sytuacja: każda kolumna, całe zaznaczenie od pierwszego do ostatniego pojazdu: Ctrl+C = wszystkie wiersze 1:1; wklej do innego dnia = 1:1; Delete = puste
const { chromium } = require('playwright'); const fs = require('fs');
(async () => { const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1500, height: 800 } }); await p.route(/^https?:/, r => r.abort()); p.on('dialog', d => d.accept());
  await p.goto('file://' + process.argv[2]); await p.waitForTimeout(1500); await p.evaluate(k => { applyLoadedState(k); save(true); }, JSON.parse(fs.readFileSync(process.argv[3], 'utf8'))); await p.reload(); await p.waitForTimeout(3000);
  await p.keyboard.press('Enter'); await p.waitForTimeout(500); await p.evaluate(() => document.querySelectorAll('.twload,.uiov,.modal-bg').forEach(e => e.parentNode.removeChild(e)));
  const r = await p.evaluate(async ([src, dst]) => { const w = ms => new Promise(r => setTimeout(r, ms)); const out = { bad: [], ok: 0 };
    const clip = (ty, txt) => { const dt = new DataTransfer(); if (txt != null) dt.setData('text/plain', txt); const ev = new ClipboardEvent(ty, { clipboardData: dt, bubbles: true, cancelable: true }); (document.activeElement || document.body).dispatchEvent(ev); return dt.getData('text/plain'); };
    openTab('y:' + src); await w(600); let sh = XA.sh(); const veh = sh.rows.map((x, i) => [x, i]).filter(([x]) => x.id && !x.lbl && !x.hala);
    const a = veh[0][1], z = veh[veh.length - 1][1]; const nr = z - a + 1;
    for (let ci = 0; ci < sh.cols.length; ci++) { const c = sh.cols[ci]; if (!c.k || ['lp', 'ser', 'nr'].includes(c.k)) continue;
      openTab('y:' + src); await w(300); sh = XA.sh(); sh.wrap.focus(); sh.setSel(a, ci, false); sh.setSel(z, ci, true);
      const t = clip('copy'); const L = t.split('\n'); const exp = []; for (let r = a; r <= z; r++) { let v = String(sh.val(sh.rows[r], c) ?? ''); if (!v.trim()) { const td = sh.wrap.querySelector(`td[data-r="${r}"][data-c="${ci}"]`); const d = td ? td.innerText.replace(/▾/g, '').replace(/\s*\n\s*/g, ' ').trim() : ''; if (d && !/^[.\s…·–-]+$/.test(d)) v = d; } exp.push(v.replace(/[\t\r\n]+/g, ' ')); } /* kopiuje się to, co WIDAĆ (10.50) */
      if (L.length !== nr) out.bad.push([c.k, 'kopiuj: wierszy ' + L.length + ' z ' + nr]); else if (L.join('\n') !== exp.join('\n')) out.bad.push([c.k, 'kopiuj: inne wartości']); else out.ok++;
      // wklej do drugiego dnia
      openTab('y:' + dst); await w(300); const sd = XA.sh(); const a2 = sd.rows.findIndex(x => x.id === sh.rows[a].id); sd.wrap.focus(); sd.setSel(a2, ci, false); clip('paste', t); await w(250);
      const sd2 = XA.sh(); const got = []; for (let r = a2; r < a2 + nr; r++) got.push(String(sd2.val(sd2.rows[r], sd2.cols[ci]) ?? '').replace(/[\t\r\n]+/g, ' '));
      const df = got.map((g, i) => g !== L[i] ? i : -1).filter(i => i >= 0); if (df.length) out.bad.push([c.k, 'wklej: różnych ' + df.length + ' z ' + nr, df.slice(0, 5).map(i => sd2.rows[a2 + i].id.replace(/^[A-Z]+/, ''))]); else out.ok++;
      // Delete
      sd2.wrap.focus(); sd2.setSel(a2, ci, false); sd2.setSel(a2 + nr - 1, ci, true); sd2.wrap.dispatchEvent(new KeyboardEvent('keydown', { key: 'Delete', bubbles: true, cancelable: true })); await w(250);
      const sd3 = XA.sh(); let ne = 0; for (let r = a2; r < a2 + nr; r++) if (String(sd3.cfg.cell(sd3.rows[r], sd3.cols[ci]).raw ?? '').trim()) ne++; if (ne) out.bad.push([c.k, 'Delete: zostało ' + ne]); else out.ok++;
    }
    out.wierszy = nr; return out; }, [process.argv[4] || '2026-12-22', process.argv[5] || '2026-12-23']);
  console.log(JSON.stringify(r)); await b.close(); })();
