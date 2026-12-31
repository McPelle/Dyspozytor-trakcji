// 10.84 MECHANIZMY (dyspozytor 31.12.2026) – test na kopii w pamięci, zmyślone teksty TST, bez sieci:
//  1) PK+PH Lokalizacja: pytanie TAK/NIE „zostaje w Sytuacji” (domyślnie TAK) – autobus CH i EZT „Inna”: TAK zostaje, NIE znika; stare zapisy bez wyboru – jak dawniej
//  2) PALIWO: „Usuń – przesuń do góry” = usunięcie całych tankowań z pytaniem (NIE nic nie zmienia), inne tankowania nietknięte; „Wstaw – w dół” = nowe puste tankowanie; Ctrl+Z
//  3) Praca: żółta godzina przyjazdu tylko z PALIWEM w UWAGACH PRZEJŚCIA (odznaczenie → bez żółtego)
//  4) Praca: szerokości kolumn wspólne dla wszystkich Prac (największa zmierzona)
//  5) CH w naszych obiegach: bez błędu „Pojazd niedostępny”; X (wyłączony) – błąd zostaje
// użycie: node t84.js <program.html> <dane.json> [powtórzeń]
const { chromium } = require('playwright'); const fs = require('fs');
process.on('unhandledRejection', e => { console.log(JSON.stringify({ crash: [0, 1], err: String(e).slice(0, 200) })); process.exit(0); });
(async () => {
  const N = +(process.argv[4] || 1); const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1500, height: 900 } }); await p.route(/^https?:/, r => r.abort());
  const errs = []; p.on('pageerror', e => errs.push(String(e).slice(0, 200)));
  await p.goto('file://' + process.argv[2]); await p.waitForTimeout(1500);
  await p.evaluate(k => { applyLoadedState(k); save(true); }, JSON.parse(fs.readFileSync(process.argv[3], 'utf8'))); await p.reload(); await p.waitForTimeout(2500);
  const res = {}; const ok = (k, v, info) => { res[k] = res[k] || [0, 0]; res[k][v ? 0 : 1]++; if (!v) (res.ex = res.ex || []).length < 12 && res.ex.push(k + ':' + JSON.stringify(info || '').slice(0, 200)); };
  const closeAll = () => p.evaluate(() => document.querySelectorAll('.uiov,.modal-bg').forEach(x => x.remove()));
  const snap = () => p.evaluate(() => { window._t84s = JSON.stringify({ locMan: S.locMan || {}, avail: S.avail || {}, locT: S.locT || {}, locNames: S.locNames || {}, locAbbr: S.locAbbr || {}, fuel: S.fuel || [], prace: S.prace, fleet: S.fleet }); });
  const rest = () => p.evaluate(() => { const o = JSON.parse(window._t84s); Object.assign(S, o); MECH.invalidate(); try { G._fitK = null; } catch (e) { } });
  const ctx = await p.evaluate(() => { const L = Object.keys(S.sytu).filter(d => /^\d{4}-\d\d-\d\d$/.test(d)).sort(); let d0 = null; for (let i = L.length - 1; i > 0; i--) if (addDays(L[i - 1], 1) === L[i]) { d0 = L[i - 1]; break; } if (!d0) return null;
    const d1 = addDays(d0, 1); const ids = sytuRows(d0).map(r => r.id || (r.f && r.f.id)).filter(Boolean); const has = id => sytuRows(d0).some(r => (r.id || (r.f && r.f.id)) === id);
    const bus = S.fleet.find(f => !isElecVeh(f.id) && sytuGrp(f) >= 2 && has(f.id) && MECH.avail(f.id, d0) === 'GD' && MECH.avail(f.id, d1) === 'GD');
    const ezt = S.fleet.find(f => isElecVeh(f.id) && has(f.id) && MECH.avail(f.id, d0) === 'GD' && MECH.avail(f.id, d1) === 'GD');
    return { d0, d1, bus: bus && bus.id, ezt: ezt && ezt.id, n: ids.length }; });
  if (!ctx || !ctx.bus || !ctx.ezt) { console.log(JSON.stringify({ nodays: [0, 1], ctx })); await b.close(); return; }
  const inRows = (id, d) => p.evaluate(([id, d]) => { MECH.invalidate(); return sytuRows(d).some(r => (r.id || (r.f && r.f.id)) === id); }, [id, d]);
  /* okno Lokalizacja: wybór, zakres d0–d1, TAK/NIE (null = nie klikaj – domyślnie) */
  const dlg = async (id, pre, inna, keep) => {
    await closeAll(); await p.evaluate(([id, pre, d0]) => pkLocDlg(id, pre, null, d0), [id, pre, ctx.d0]); await p.waitForTimeout(150);
    const st = await p.evaluate(([inna, d1]) => { const ov = document.querySelector('.uiov'); if (!ov) return { open: 0 };
      if (inna) { ov.querySelector('.locb[data-v="O"]').click(); const i = ov.querySelector('input[type=text].inp'); i.value = inna; i.dispatchEvent(new Event('input')); }
      const dd = ov.querySelectorAll('input[type=date]'); dd[1].value = d1; dd[1].dispatchEvent(new Event('change'));
      const y = ov.querySelector('.locc[data-k="1"]'); const row = y && y.closest('.ufield'); return { open: 1, vis: !!(row && row.style.display !== 'none'), defY: !!(y && y.classList.contains('pri')) }; }, [inna, ctx.d1]);
    if (st.open && keep !== null) await p.evaluate(k => document.querySelector('.uiov .locc[data-k="' + k + '"]').click(), keep ? 1 : 0);
    if (st.open) await p.evaluate(() => { const ov = document.querySelector('.uiov'); const b = [...ov.querySelectorAll('button.btn.pri')].find(x => !x.classList.contains('locb') && !x.classList.contains('locc')); b && b.click(); });
    await p.waitForTimeout(200); await closeAll(); return st; };
  /* potwierdzenie uiConfirm: yes = przycisk główny */
  const answer = async yes => { for (let i = 0; i < 20; i++) { const done = await p.evaluate(y => { const ov = document.querySelector('.uiov'); if (!ov) return false; const bs = [...ov.querySelectorAll('button')]; const pr = bs.find(x => x.classList.contains('pri')); const ot = bs.find(x => !x.classList.contains('pri')); (y ? pr : ot || pr).click(); return true; }, yes); if (done) return true; await p.waitForTimeout(50); } return false; };
  await snap();
  for (let it = 0; it < N; it++) {
    try {
      /* 1) Sytuacja TAK/NIE */
      let s = await dlg(ctx.bus, 'CH', null, null); ok('dlg_open', s.open); ok('kp_visible', s.vis); ok('kp_default_tak', s.defY);
      ok('bus_ch_tak_zostaje', await inRows(ctx.bus, ctx.d0), await p.evaluate(id => S.locMan[id], ctx.bus));
      ok('bus_ch_tak_pol', await p.evaluate(([d, id]) => { const v = syLocPol(d, id); return !!v && /chojn/i.test(JSON.stringify(v.v)); }, [ctx.d0, ctx.bus]));
      await rest();
      s = await dlg(ctx.bus, 'CH', null, false); ok('bus_ch_nie_znika', !(await inRows(ctx.bus, ctx.d0)), await p.evaluate(id => S.locMan[id], ctx.bus)); await rest();
      s = await dlg(ctx.ezt, null, 'Tstmiasto', true); ok('ezt_inna_tak', s.open && await inRows(ctx.ezt, ctx.d0), await p.evaluate(id => [S.locMan[id], 0], ctx.ezt)); await rest();
      /* skrót do edycji: znana miejscowość, nowy skrót → obowiązuje; zarezerwowany → odmowa */
      { await closeAll(); await p.evaluate(([id, d0]) => pkLocDlg(id, null, null, d0), [ctx.ezt, ctx.d0]); await p.waitForTimeout(150);
        const r6 = await p.evaluate(() => { const ov = document.querySelector('.uiov'); if (!ov) return null; ov.querySelector('.locb[data-v="O"]').click(); const ins = ov.querySelectorAll('input[type=text].inp'); ins[0].value = 'Tstmiasto'; ins[0].dispatchEvent(new Event('input')); return { dis: ins[1].disabled, v: ins[1].value }; });
        await p.waitForTimeout(50); const r7 = await p.evaluate(() => { const ov = document.querySelector('.uiov'); const ins = ov.querySelectorAll('input[type=text].inp'); ins[1].value = 'TQZ'; ins[1].dispatchEvent(new Event('input')); [...ov.querySelectorAll('button.btn.pri')].find(x => !x.classList.contains('locb') && !x.classList.contains('locc')).click(); const k = locFind('Tstmiasto'); return { k, show: k && locShow(k) }; });
        ok('skrot_edytowalny', r6 && !r6.dis, r6); ok('skrot_obowiazuje', r7.show === 'TQZ', r7); await closeAll();
        ok('skrot_zarezerwowany', !!(await p.evaluate(() => locAbbrOk(locFind('Tstmiasto'), 'CH')))); }
      await rest();
      s = await dlg(ctx.ezt, null, 'Tstmiasto', false); ok('ezt_inna_nie', s.open && !(await inRows(ctx.ezt, ctx.d0))); await rest();
      /* stary zapis bez wyboru: autobus CH – jak dawniej (znika) */
      ok('stary_zapis', await p.evaluate(([id, d0, d1]) => { const A = (S.avail = S.avail || {})[id] = S.avail[id] || {}; A[d0] = 'CH'; A[d1] = 'CH'; (S.locMan = S.locMan || {})[id] = [{ a: d0, b: d1 }]; (S.locT = S.locT || {})[id] = Date.now(); MECH.invalidate(); return !sytuRows(d0).some(r => (r.id || (r.f && r.f.id)) === id); }, [ctx.bus, ctx.d0, ctx.d1])); await rest();
      ok('inne_pojazdy', await p.evaluate(n => sytuRows(Object.keys(S.sytu).filter(d => /^\d{4}-/.test(d)).sort().slice(-2)[0]).length > 0, 0));
      /* 2) PALIWO */
      const fk = await p.evaluate(() => { const ms = [...new Set((S.fuel || []).map(f => String(f.date).slice(0, 7)))].sort(); return ms.length ? ms[ms.length - 1] : null; });
      if (fk) {
        await closeAll(); await p.evaluate(m => { showView('grid'); openTab('f:' + m); }, fk).catch(() => { }); await p.waitForTimeout(400);
        const sel = await p.evaluate(() => { const sh = XA.sh(); if (!sh || !/^Paliwo /.test(sh.cfg.name)) return null; const I = sh.rows.map((r, i) => [r, i]).filter(([r]) => r && !r._new && !r._sum && r.id); if (I.length < 4) return null; const i0 = I[1][1]; const cD = sh.cols.findIndex(c => c.k === 'dysp' || c.k === 'date' || c.k === 'day'); sh.setSel(i0, Math.max(0, cD)); sh.setSel(I[2][1], Math.max(0, cD), true); const ids = sh.rows.slice(Math.min(i0, I[2][1]), Math.max(i0, I[2][1]) + 1).filter(r => r && r.id && !r._new && !r._sum).map(r => r.id); window._t84f = JSON.stringify(S.fuel.map(f => [f.id, f.date, f.dysp, f.time, f.veh, f.l])); return { ids, n: S.fuel.length }; });
        if (sel) {
          const same = () => p.evaluate(ex => { const o = new Map(JSON.parse(window._t84f).map(x => [x[0], x])); let bad = 0; for (const f of S.fuel) { const x = o.get(f.id); if (x && JSON.stringify(x) !== JSON.stringify([f.id, f.date, f.dysp, f.time, f.veh, f.l])) bad++; } return bad; }, 0);
          p.evaluate(() => xaShift('up')).catch(() => { }); ok('fuel_pyta', await answer(false)); await p.waitForTimeout(200);
          ok('fuel_nie_bez_zmian', await p.evaluate(n => S.fuel.length === n, sel.n) && (await same()) === 0);
          p.evaluate(() => xaShift('up')).catch(() => { }); await answer(true); await p.waitForTimeout(300);
          const after = await p.evaluate(ids => ({ n: S.fuel.length, gone: ids.every(id => !S.fuel.some(f => f.id === id)) }), sel.ids);
          ok('fuel_usuwa_cale', after.gone && after.n === sel.n - sel.ids.length, [after, sel.ids.length]); ok('fuel_inne_nietkniete', (await same()) === 0);
          await closeAll(); await p.keyboard.press('Control+z'); await p.waitForTimeout(400); ok('fuel_undo', await p.evaluate(n => S.fuel.length === n, sel.n) && (await same()) === 0);
          await p.evaluate(() => xaShift('down')); await p.waitForTimeout(300); await closeAll();
          ok('fuel_wstaw_bez_przesuwania', (await same()) === 0, await p.evaluate(n => [S.fuel.length, n], sel.n));
        } else ok('fuel_sel', false);
        await rest(); await closeAll();
      }
      /* 3) żółta godzina */
      const y = await p.evaluate(() => { const P = S.prace.find(pp => pp.obiegi.some(o => o.rows.some(r => /paliw/i.test(r.uw || '') && /paliw/i.test(r.uwagi || '') && r.prz))); if (!P) return null; return P.id; });
      if (y) {
        await p.evaluate(id => { showView('grid'); openTab('p:' + id); }, y).catch(() => { }); await p.waitForTimeout(500);
        const r3 = await p.evaluate(() => { const ci = G.cols.findIndex(c => c.k === 'prz'); const ri = G.rows.findIndex(x => x.r && !x.sum && /paliw/i.test(x.r.uw || '') && /paliw/i.test(x.r.uwagi || '') && x.r.prz); if (ci < 0 || ri < 0) return null; const p0 = curPraca(); const a = /fuelt/.test(cellHTML(G.rows[ri], G.cols[ci], p0, ci, ri)); const u = G.rows[ri].r.uid; const old = G.rows[ri].r.uw; applyChanges([{ u, f: 'uw', v: '' }], 'tst'); const ri2 = G.rows.findIndex(x => x.r && x.r.uid === u); const bq = /fuelt/.test(cellHTML(G.rows[ri2], G.cols[ci], curPraca(), ci, ri2)); applyChanges([{ u, f: 'uw', v: old }], 'tst'); const ri3 = G.rows.findIndex(x => x.r && x.r.uid === u); const c = /fuelt/.test(cellHTML(G.rows[ri3], G.cols[ci], curPraca(), ci, ri3)); return { a, b: bq, c }; });
        if (r3) { ok('zolta_z_paliwem', r3.a); ok('zolta_odznaczona_biala', !r3.b); ok('zolta_undo', r3.c); } else ok('zolta_wiersz', false);
        /* 4) wspólne szerokości */
        const w = await p.evaluate(() => { const P = curPraca(); const g = +(S.settings.gfs || 1); G._fitC = G._fitC || {}; const k = 'tstinna@' + g; G._fitC[k] = { g, w: { od: 777 }, h: 'x', t: 1 }; G._fitK = null; const cols = gridCols(P); const c = cols.find(x => x.k === 'od'); delete G._fitC[k]; G._fitK = null; const cu = (S.settings.colW || {}).od; return { w: c && c.w, user: !!cu }; });
        ok('kolumny_wspolne', w.user || w.w === 777, w);
        const kw = await p.evaluate(() => { const c = G.cols.find(x => x.k === 'kurs'); const t = Math.max(...G.cols.filter(x => x.k === 'odj' || x.k === 'prz').map(x => x.w)); return { k: c && c.w, t, u: !!(c && c.userW), h: c && c.t }; });
        ok('kursuje_jak_godzina', kw.u || kw.k === kw.t, kw); ok('kursuje_naglowek', kw.h === 'Kursuje' || kw.h === 'Kurs.', kw);
      }
      /* 5) CH w obiegach */
      const v5 = await p.evaluate(() => { const P = curPraca() || S.prace[0]; for (const ob of P.obiegi) for (const r of ob.rows) for (const d of pracaDates(P)) { const v = getCell(P, r.uid, d); if (!v) continue; for (const t of vehTokens(v)) { const vid = resolveVeh2(t); if (!vid || MECH.avail(vid, d) !== 'GD') continue; const A = (S.avail = S.avail || {})[vid] = S.avail[vid] || {}; const has = () => validate(P).issues.some(x => x.cat === 'Pojazd niedostępny' && x.d === d && String(x.txt).includes(vid)); A[d] = 'CH'; MECH.invalidate(); const ch = has(); A[d] = 'X'; MECH.invalidate(); const x = has(); delete A[d]; MECH.invalidate(); return { ch, x }; } } return null; });
      if (v5) { ok('ch_bez_bledu', !v5.ch); ok('x_blad_zostaje', v5.x); } else ok('ch_brak_danych', false);
      await rest();
    } catch (e) { ok('wyjatek', false, String(e).slice(0, 200)); await rest().catch(() => { }); await closeAll().catch(() => { }); }
  }
  res.errs = errs.slice(0, 5); console.log(JSON.stringify(res)); await b.close();
})();
