const { chromium } = require('playwright'); const fs = require('fs');
const N = +process.argv[4] || 20, SEED = +process.argv[5] || 5;
(async () => { const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1600, height: 900 } }); let js = 0; p.on('pageerror', () => js++);
  await p.route(/open-meteo|firebase|gstatic|wikimedia|googleapis/, r => r.abort()); p.on('dialog', d => d.accept());
  await p.goto('file://' + process.argv[2]); await p.waitForTimeout(1500);
  await p.evaluate(k => { applyLoadedState(k); save(true); }, JSON.parse(fs.readFileSync(process.argv[3], 'utf8'))); await p.reload(); await p.waitForTimeout(3000);
  await p.evaluate(() => document.querySelectorAll('.twload,.uiov,.modal-bg').forEach(e => e.remove()));
  const res = { cen: {}, box: [0, 0], ed: [0, 0], val: [0, 0], del: [0, 0], f2: [0, 0], ex: [] }; let s = SEED; const R = n => { s = (s * 1103515245 + 12345) % 2147483648; return Math.floor(s / 65536) % n; };
  for (const gz of [1, 0.85]) { const pids = await p.evaluate(gz => { if (gz !== 1) setGfs(1); return S.prace.map(x => x.id); }, gz);
    for (const pid of pids) { await p.evaluate(id => openTab('p:' + id), pid); await p.waitForTimeout(600);
      const cen = await p.evaluate(() => { const o = {}; for (const td of document.querySelectorAll('#gridwrap .gmain tbody td[data-r][data-c]')) { const col = G.cols[+td.dataset.c]; if (!col.date) continue; const row = G.rows[+td.dataset.r];
          const kind = row.sum ? 'sum' : td.classList.contains('x') ? 'x' : td.querySelector('.vc') ? 'veh' : td.textContent.trim() ? 'txt' : 'empty'; const vc = td.querySelector('.vc'); if (kind === 'veh' && !/font-size:\s*17|font-size:\s*14\.4|font-size:\s*14\.5/.test(vc.getAttribute('style') || '')) continue;
          const g = parseFloat(getComputedStyle(td).getPropertyValue('--gfs')) || 1; const f = Math.round(parseFloat(getComputedStyle(vc || td).fontSize) / g * 2) / 2; const k = kind + ':' + f; o[k] = (o[k] || 0) + 1; } return o; });
      for (const k in cen) res.cen[k] = (res.cen[k] || 0) + cen[k];
      const cells = await p.evaluate(() => { const L = { empty: [], x: [], sum: [], veh: [] }; for (const td of document.querySelectorAll('#gridwrap .gmain tbody td[data-r][data-c]')) { const col = G.cols[+td.dataset.c]; if (!col.date) continue; const row = G.rows[+td.dataset.r]; if (row.sum && row.ob && !G.rows.some(r => r === row)) continue;
          const kind = row.sum ? 'sum' : td.classList.contains('x') ? 'x' : td.querySelector('.vc') ? 'veh' : td.textContent.trim() ? null : 'empty'; if (kind) L[kind].push([+td.dataset.r, +td.dataset.c]); } return L; });
      for (let q = 0; q < N; q++) { const kinds = Object.keys(cells).filter(k => k !== 'sum' && cells[k].length); const kind = kinds[R(kinds.length)]; const [r, c] = cells[kind][R(cells[kind].length)];
        let pos = await p.evaluate(([r, c]) => { const td = document.querySelector(`#gridwrap .gmain td[data-r="${r}"][data-c="${c}"]`); if (!td) return null; td.scrollIntoView({ block: 'center', inline: 'center' }); return 1; }, [r, c]); if (!pos) continue; await p.waitForTimeout(80);
        pos = await p.evaluate(([r, c]) => { const b = document.querySelector(`#gridwrap .gmain td[data-r="${r}"][data-c="${c}"]`).getBoundingClientRect(); return { x: b.x + b.width / 2, y: b.y + b.height / 2 }; }, [r, c]);
        const okSel = async () => p.evaluate(([r, c]) => G.sel && G.sel.r === r && G.sel.c === c, [r, c]);
        const sel = () => p.evaluate(([r, c]) => { setSel(r, c); document.querySelector('#gridwrap').focus && document.activeElement && document.activeElement.blur && document.activeElement.tagName === 'INPUT' && document.activeElement.blur(); }, [r, c]); await sel(); await p.waitForTimeout(30); if (!(await okSel())) { res.ex.length < 15 && res.ex.push(['sel', kind]); res.selmiss = (res.selmiss || 0) + 1; continue; }
        const bx = await p.evaluate(() => { fmtSync(); return document.querySelector('input.fsize').value; }); const hasMan = await p.evaluate(([r, c]) => { const k = gridFmtKey(curPraca(), G.rows[r], G.cols[c]); const f = fmtEff(k, S.fmt && S.fmt[k]); return !!(f && f.fs); }, [r, c]);
        if (!hasMan) { if (bx === '17') res.box[0]++; else { res.box[1]++; if (res.ex.length < 15) res.ex.push(['box', kind, bx]); } }
        const word = kind === 'sum' ? String(1000 + R(8000)) : ['AB-OBA PK', 'TEST-PK', 'X1-OBA PK', 'ZMYSLONY'][R(4)];
        await p.keyboard.type(word, { delay: 5 }); await p.waitForTimeout(30);
        const ed = await p.evaluate(() => { const e = document.querySelector('#gridwrap input.editor'); return e ? [e.value, parseFloat(getComputedStyle(e).fontSize) / (parseFloat(getComputedStyle(document.querySelector('#gridwrap')).getPropertyValue('--gfs')) || 1)] : null; });
        if (ed && Math.abs(ed[1] - 17) < 0.1 && ed[0] === word) res.ed[0]++; else { res.ed[1]++; if (res.ex.length < 15) res.ex.push(['ed', kind, ed]); }
        await p.keyboard.press('Enter'); await p.waitForTimeout(60);
        const get = () => p.evaluate(([r, c, kind]) => { const pr = curPraca(), row = G.rows[r], col = G.cols[c]; if (kind === 'sum') return ageSumOv(pr, row.ob.id, col.k) ?? ''; if (kind === 'x') return ageXman(pr, row.r.uid, col.date) || ''; return getCell(pr, row.r.uid, col.date) || ''; }, [r, c, kind]);
        const v1 = await get(); if (v1 === word) res.val[0]++; else { res.val[1]++; if (res.ex.length < 15) res.ex.push(['val', kind, word, v1]); }
        /* F2 + Backspace×2 + dopisz */
        await sel(); await p.waitForTimeout(30); await p.keyboard.press('F2'); await p.keyboard.press('End'); await p.keyboard.press('Backspace'); await p.keyboard.press('Backspace'); await p.keyboard.type('77', { delay: 5 }); await p.keyboard.press('Enter'); await p.waitForTimeout(60);
        const v2 = await get(); const exp2 = word.slice(0, -2) + '77'; if (v2 === exp2) res.f2[0]++; else { res.f2[1]++; if (res.ex.length < 15) res.ex.push(['f2', kind, exp2, v2]); }
        const useBs = q % 2 === 1; await sel(); await p.waitForTimeout(30); if (useBs) await p.keyboard.press('Backspace'); else await p.keyboard.press('Delete'); await p.waitForTimeout(60);
        const v3 = await get(); if (v3 === '') res.del[0]++; else { res.del[1]++; if (res.ex.length < 15) res.ex.push(['del', kind, useBs ? 'BS' : 'DEL', v3]); }
      } } }
  console.log(JSON.stringify({ js, ...res })); await b.close(); })();
