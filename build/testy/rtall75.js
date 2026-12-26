// 10.75 (dyspozytor 26.12.2026): „jak pokoloruję / powiększę tylko jedną rzecz, ma tak zostać – w każdej zakładce, kolumnie i wierszu”.
// KAŻDA zakładka (Sytuacja, Praca D/C, PK+PH, Liczniki, Paliwo, Oznaczenia, Parametry, …), KAŻDA kolumna, wiersze: pierwszy / środkowy / ostatni.
// Trudne napisy: kilka spacji, spacja na początku/końcu, nowa linia (Alt+Enter), polskie litery, długi tekst. Styl kawałka: kolor, rozmiar, pogrubienie, razem.
// Sprawdza WYŚWIETLANIE po wyjściu z edycji (kratka bez edycji). użycie: node rtall75.js <program.html> <dane.json>
const { chromium } = require('playwright'); const fs = require('fs');
(async () => { const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1500, height: 900 } }); await p.route(/^https?:/, r => r.abort());
  const errs = []; p.on('pageerror', e => errs.push(String(e).slice(0, 200)));
  await p.goto('file://' + process.argv[2]); await p.waitForTimeout(1500); await p.evaluate(k => { applyLoadedState(k); save(true); }, JSON.parse(fs.readFileSync(process.argv[3], 'utf8'))); await p.reload(); await p.waitForTimeout(3000);
  for (let i = 0; i < 3; i++) await p.keyboard.press('Escape');
  const keys = await p.evaluate(() => sheetTabsAll().map(t => t.key));
  const tot = { ok: 0, bad: [], nbad: 0, cells: 0, skip: 0, tabs: 0, byTab: {} };
  for (const key of keys) {
    const r = await p.evaluate(async key => {
      const V = ['P2   ZDEMONTOWANO TESTOWY MODUL', 'DN. 27.12.2026r JAZDA PRÓBNA  ZDEMONTOWANO LICZNIK', '  ZDEMONTOWANO NA POCZATKU', 'NA KONCU ZDEMONTOWANO  ', 'LINIA PIERWSZA\nZDEMONTOWANO DRUGA', 'ZAŻÓŁĆ GĘŚLĄ   ZDEMONTOWANO JAŹŃ', 'BARDZO DLUGI OPIS USTERKI TESTOWEJ KTORY SIE NIE MIESCI W KRATCE I MUSI SIE ZAWINAC ZDEMONTOWANO MODUL DO NAPRAWY W HALI'];
      const ST = [{ fc: '#c00000' }, { fs: 24 }, { b: true }, { fc: '#0070c0', fs: 18, b: true }];
      const W = 'ZDEMONTOWANO'; const out = { ok: 0, bad: [], cells: 0, skip: 0 }; let vi = 0, si = 0;
      const rgb = c => { const d = document.createElement('span'); d.style.color = c; document.body.append(d); const v = getComputedStyle(d).color; d.parentNode.removeChild(d); return v; };
      const nb = x => String(x).replace(/\u00a0/g, ' ');
      const check = (td, T, a, z, st, base) => { if (!td) return 'brak td'; if (td.querySelector('.agmrte[contenteditable]')) return 'edycja';
        const sp = [...td.querySelectorAll('span.agmr')]; if (!sp.length) return 'brak kawałka';
        const txt = nb(sp.map(s => s.textContent).join('')); if (txt.replace(/\s/g, '') !== T.slice(a, z).replace(/\s/g, '')) return 'zły kawałek';
        for (const s of sp) { const cs = getComputedStyle(s); if (st.fc && cs.color !== rgb(st.fc)) return 'kolor'; if (st.b && +cs.fontWeight < 700) return 'pogrubienie'; if (st.fs && base && Math.abs(parseFloat(cs.fontSize) / base - st.fs / 20) > 0.25 && Math.abs(parseFloat(cs.fontSize) - st.fs * (parseFloat(getComputedStyle(document.body).getPropertyValue('--gfs')) || 1)) > 1.5) return 'rozmiar'; }
        return ''; };
      openTab(key); await new Promise(r => setTimeout(r, 900)); const sh = XA.sh();
      if (sh) { const rows = sh.rows.map((r, i) => [r, i]).filter(([r]) => r && !r.lbl && !r._new && !r._sum && !r.hdr); if (!rows.length) return { ...out, note: 'brak wierszy' };
        const pick = [...new Set([0, rows.length >> 1, rows.length - 1])].map(i => rows[i]);
        for (let ci = 0; ci < sh.cols.length; ci++) { const col = sh.cols[ci];
          for (const [row, ri0] of pick) { const T0 = V[vi++ % V.length], st = ST[si++ % ST.length]; let orig; try { orig = sh.val(row, col); } catch (e) { continue; }
            try { sh.set([{ row, col, v: T0 }], 't'); } catch (e) { out.skip++; continue; }
            let T = ''; try { T = String(sh.val(row, col) ?? ''); } catch (e) { } const a = T.indexOf(W); if (a < 0) { out.skip++; try { sh.set([{ row, col, v: orig == null ? '' : orig }], 't'); } catch (e) { } continue; }
            const z = a + W.length; const k = sh.fmtKey(row, col); S.fmt ||= {}; const keep = S.fmt[k]; S.fmt[k] = { rt: { [T]: [[a, z, st]] } }; sh.render();
            let ri = sh.rows.indexOf(row); if (ri < 0) ri = sh.rows.findIndex(x => x && !x._new && !x._sum && sh.fmtKey(x, col) === k); const tr0 = ri >= 0 && sh.tds[ri] && sh.tds[ri][ci]; if (tr0 && tr0.scrollIntoView) tr0.scrollIntoView({ block: 'center' }); await new Promise(r => setTimeout(r, 30)); const td = ri >= 0 && sh.tds[ri] && sh.tds[ri][ci]; out.cells++;
            const base = td ? parseFloat(getComputedStyle(td).fontSize) : 0; const e = check(td, T, a, z, st, base);
            if (e) out.bad.push(`${col.k}#${ri0}/${ri}/${sh.tds.length}: ${e} [${JSON.stringify(T).slice(0, 40)}] ${JSON.stringify(st)}`); else out.ok++;
            if (keep) S.fmt[k] = keep; else delete S.fmt[k]; try { sh.set([{ row, col, v: orig == null ? '' : orig }], 't'); } catch (e) { } }
        }
        sh.render(); return out; }
      if (XA.grid && XA.grid()) { const pr = curPraca(); const rows = G.rows.map((r, i) => [r, i]).filter(([r]) => r && r.r && !r.sum); if (!rows.length) return { ...out, note: 'brak wierszy' };
        const pick = [...new Set([0, rows.length >> 1, rows.length - 1])].map(i => rows[i]);
        for (let ci = 0; ci < G.cols.length; ci++) { const col = G.cols[ci]; if (col.k === 'ob') continue; const f = col.date ? 'd:' + col.date : col.k;
          for (const [row] of pick) { if (col.date && !runsOn(row.r, col.date)) continue; const T0 = V[vi++ % V.length].replace(/\n/g, ' '), st = ST[si++ % ST.length]; let orig = cellText(row, col, pr);
            if (col.k === 'km') { out.skip++; continue; }
            try { applyChanges([{ u: row.r.uid, f, v: T0 }], 'test'); } catch (e) { out.skip++; continue; } renderGrid(true);
            const ri = G.rows.findIndex(x => x.r && x.r.uid === row.r.uid); const row2 = G.rows[ri]; let T = ''; try { T = String(cellText(row2, col, pr) ?? ''); } catch (e) { }
            const a = T.indexOf(W); if (a < 0) { out.skip++; try { applyChanges([{ u: row.r.uid, f, v: orig }], 'test'); } catch (e) { } continue; }
            const z = a + W.length; const k = `g|${pr.id}|${row.r.uid}|${f}`; S.fmt ||= {}; const keep = S.fmt[k]; S.fmt[k] = { rt: { [T]: [[a, z, st]] } }; renderGrid(true);
            const td = G.tds[ri] && G.tds[ri][ci]; out.cells++; const base = td ? parseFloat(getComputedStyle(td).fontSize) : 0; const e = check(td, T, a, z, st, base);
            if (e) out.bad.push(`${f}#${ri}: ${e} [${JSON.stringify(T).slice(0, 40)}] ${JSON.stringify(st)}`); else out.ok++;
            if (keep) S.fmt[k] = keep; else delete S.fmt[k]; try { applyChanges([{ u: row.r.uid, f, v: orig }], 'test'); } catch (e) { } }
        }
        renderGrid(true); return out; }
      return { ...out, note: 'inny widok' };
    }, key);
    tot.tabs++; tot.ok += r.ok; tot.cells += r.cells; tot.skip += r.skip; tot.bad.push(...r.bad.map(x => key.slice(0, 2) + ' ' + x)); tot.byTab[key.slice(0, 14)] = `${r.ok}/${r.cells}` + (r.note ? ' ' + r.note : '');
  }
  tot.nbad = tot.bad.length; tot.bad = tot.bad.slice(0, 40).map(x => x.replace(/[A-ZŁŚŻŹĆŃÓĘĄ]{4,}/g, 'X')); tot.errs = errs.slice(0, 5);
  console.log(JSON.stringify(tot)); await b.close(); })();
