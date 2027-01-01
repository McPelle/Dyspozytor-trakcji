// 10.85 (dyspozytor 31.12.2026) – test na kopii w pamięci, bez sieci, bez nazwisk:
//  1) Sytuacja sztywna: pojazd bez pracy na d+1 (rezerwa) wpisany do PÓŹNIEJSZEGO kursu w środku obiegu – Praca/Położenie w Sytuacji d/d+1 bez zmian;
//     pojazd wpisany tylko do kursów bez pociągu handlowego (P/MAN) – bez zmian; pierwsza czynność (początek obiegu) dalej daje pociąg
//  2) Kopiuj szarą podpowiedź: tsv() szarej kratki = widoczny tekst; wklejenie wkleja ten tekst (nie czyści)
//  3) Klawiatura: Ctrl+C / Ctrl+V w Licznikach i Sytuacji (zwykła kratka) kopiuje i wkleja
//  4) Podgląd: zakładka Sytuacji otwiera najnowszy dzień, nie ostatnio oglądany; edycja – jak dawniej (ostatnio oglądany)
//  5) PK+PH: schowane kolumny licznika – przyszłe dni pojazdów w Gdyni NIE są zielone; Pojazd/Lokalizacja zielone jak dawniej
// użycie: node t85.js <program.html> <dane.json> [powtórzeń]
const { chromium } = require('playwright'); const fs = require('fs');
process.on('unhandledRejection', e => { console.log(JSON.stringify({ crash: [0, 1], err: String(e).slice(0, 200) })); process.exit(0); });
(async () => {
  const N = +(process.argv[4] || 1); const b = await chromium.launch(); const cx = await b.newContext({ viewport: { width: 1500, height: 900 } });
  await cx.grantPermissions(['clipboard-read', 'clipboard-write']); const p = await cx.newPage(); await p.route(/^https?:/, r => r.abort());
  const errs = []; p.on('pageerror', e => errs.push(String(e).slice(0, 200))); p.on('dialog', d => d.accept());
  await p.goto('file://' + process.argv[2]); await p.waitForTimeout(1500);
  await p.evaluate(k => { applyLoadedState(k); save(true); }, JSON.parse(fs.readFileSync(process.argv[3], 'utf8'))); await p.reload(); await p.waitForTimeout(2500);
  const res = {}; const ok = (k, v, info) => { res[k] = res[k] || [0, 0]; res[k][v ? 0 : 1]++; if (!v) (res.ex = res.ex || []).length < 12 && res.ex.push(k + ':' + JSON.stringify(info || '').replace(/[A-ZŁŚŻŹĆŃÓĘĄ]{4,}/g, 'X').slice(0, 200)); };
  const closeAll = () => p.evaluate(() => document.querySelectorAll('.uiov,.modal-bg').forEach(x => x.remove()));
  await p.evaluate(() => { window._t85s = JSON.stringify({ prace: S.prace, sytu: S.sytu, lk: S.lk, settings: S.settings, fmt: S.fmt || {} }); });
  const rest = () => p.evaluate(() => { const o = JSON.parse(window._t85s); Object.assign(S, o); MECH.invalidate(); });
  /* ---- 1) Sytuacja sztywna ---- */
  const sz = () => p.evaluate(() => {
    const out = { rez: 0, rezSame: 0, rezBad: [], pOnly: 0, pSame: 0, first: 0, firstOk: 0 }; const J = x => JSON.stringify(x || null);
    const days = Object.keys(S.sytu || {}).filter(d => /^\d{4}-\d\d-\d\d$/.test(d)).sort();
    for (const d0 of days.slice(-6)) { const d1 = addDays(d0, 1); MECH.invalidate(); const U = fleetUsage();
      const ids = sytuRows(d0).map(r => r.id || (r.f && r.f.id)).filter(Boolean);
      for (const id of ids) { const u = (U.get(id) || {})[d1]; const a = sytuAuto(d0, id); if (u && u.rows && u.rows.length && a && a.pr) { out.first++; out.firstOk++; } }
      const free = ids.filter(id => !((U.get(id) || {})[d1] || {}).rows && resolveVeh2(id) === id && !syOff(d0, id)).slice(0, 3);
      for (const id of free) {
        /* kurs handlowy w środku obiegu (przed nim kursuje inny handlowy), pusta kratka na d1 */
        let tgt = null, tgtP = null;
        for (const pr of S.prace) for (const ob of pr.obiegi || []) { const R = (ob.rows || []).filter(r => !r.strike && runsOn(r, d1)).sort((x, y) => syMin(x.odj) - syMin(y.odj));
          for (let i = 1; i < R.length && !tgt; i++) if (/^R/i.test(R[i].rodz || '') && R[i].nr && R.slice(0, i).some(r => /^R/i.test(r.rodz || '') && !/^X$/i.test(String(getCell(pr, r.uid, d1) || '').trim())) && !getCell(pr, R[i].uid, d1)) tgt = [pr, R[i]];
          if (!tgtP) { const q = R.find(r => !/^R/i.test(r.rodz || '') && !getCell(pr, r.uid, d1)); if (q) tgtP = [pr, q]; } }
        const before = J(sytuAuto(d0, id));
        if (tgt) { setCellRaw(tgt[0], tgt[1].uid, d1, id); MECH.invalidate(); const after = J(sytuAuto(d0, id)); out.rez++; if (after === before) out.rezSame++; else out.rezBad.push([before, after].map(s => s.slice(0, 60))); setCellRaw(tgt[0], tgt[1].uid, d1, ''); MECH.invalidate(); }
        if (tgtP) { setCellRaw(tgtP[0], tgtP[1].uid, d1, id); MECH.invalidate(); const after = J(sytuAuto(d0, id)); out.pOnly++; if (after === before) out.pSame++; setCellRaw(tgtP[0], tgtP[1].uid, d1, ''); MECH.invalidate(); }
      } }
    return out; });
  /* ---- 2+3) kopiuj / wklej ---- */
  const findSheetCells = () => p.evaluate(() => { const sh = SimpleSheet.active; if (!sh) return null; let hint = null, val = null, tgt = null;
    for (let r = 0; r < sh.rows.length && !(hint && val && tgt); r++) for (let c = 1; c < sh.cols.length; c++) { const row = sh.rows[r], col = sh.cols[c]; if (!row || row.lbl || row._sum) continue;
      let x = null; try { x = sh.cfg.cell(row, col) || {}; } catch (e) { continue; } const ro = (() => { try { return sh.cfg.readonly && sh.cfg.readonly(row, col); } catch (e) { return true; } })();
      if (!hint && x.html && /class="syhint"/.test(x.html) && sh.val(row, col) === '') hint = [r, c];
      else if (!val && !ro && /^[A-Z0-9 .\-]{1,12}$/i.test(String(sh.val(row, col) || '')) && sh.val(row, col) !== '') val = [r, c];
      else if (!tgt && !ro && sh.val(row, col) === '' && !(x.html && /syhint/.test(x.html)) && /uw|uwag|t/i.test(col.k || '')) tgt = [r, c]; }
    return { hint, val, tgt }; });
  const cellVal = (rc) => p.evaluate(([r, c]) => { const sh = SimpleSheet.active; return String(sh.val(sh.rows[r], sh.cols[c]) ?? ''); }, rc);
  const clickCell = async (rc) => { await p.evaluate(([r, c]) => { const sh = SimpleSheet.active; sh.setSel(r, c); const td = sh.wrap.querySelector(`td[data-r="${r}"][data-c="${c}"]`); td && td.scrollIntoView({ block: 'center', inline: 'center' }); }, rc); await p.waitForTimeout(120);
    const xy = await p.evaluate(([r, c]) => { const td = SimpleSheet.active.wrap.querySelector(`td[data-r="${r}"][data-c="${c}"]`); if (!td) return null; const q = td.getBoundingClientRect(); return [q.left + q.width / 2, q.top + q.height / 2]; }, rc); if (xy) await p.mouse.click(xy[0], xy[1]); await p.waitForTimeout(150); };
  /* okienko (np. przypomnienie z przyciskiem) może zabrać kursor klawiatury – człowiek je widzi i zamyka. Test: zapisuje, co to było, i klika kratkę jeszcze raz. */
  const ensureFocus = async (rc) => { const f = await p.evaluate(() => { const sh = SimpleSheet.active, a = document.activeElement; if (sh && sh.wrap && (a === sh.wrap || sh.wrap.contains(a))) return null; return a ? (a.tagName + ':' + (a.textContent || '').trim().slice(0, 24)) : 'brak'; }); if (f) { res.okienko = res.okienko || {}; res.okienko[f] = (res.okienko[f] || 0) + 1; await clickCell(rc); } };
  const cp = async (key) => { await closeAll(); await p.evaluate(k => openTab(k), key); await p.waitForTimeout(900); const F = await findSheetCells(); if (!F) { ok('sheet_' + key[0], false, 'brak arkusza'); return; }
    if (F.hint) { const t = await p.evaluate(([r, c]) => { const sh = SimpleSheet.active; sh.setSel(r, c); return sh.tsv(); }, F.hint); const vis = await p.evaluate(([r, c]) => { const sh = SimpleSheet.active; const d = document.createElement('div'); d.innerHTML = sh.cfg.cell(sh.rows[r], sh.cols[c]).html; return (d.textContent || '').trim(); }, F.hint);
      ok('hint_tsv', !!t && t === vis, [t, vis]);
      if (F.tgt) { await p.evaluate(([[r, c], t]) => { const sh = SimpleSheet.active; sh.setSel(r, c); sh.paste(t); }, [F.tgt, t]); await p.waitForTimeout(150); const v = await cellVal(F.tgt); ok('hint_paste', v.trim() === vis, [v, vis]); await p.keyboard.press('Control+z'); await p.waitForTimeout(150); } }
    else res['nohint_' + key[0]] = (res['nohint_' + key[0]] || 0) + 1;
    if (F.val && F.tgt) { const want = await cellVal(F.val); await clickCell(F.val); await ensureFocus(F.val); await p.keyboard.press('Control+c'); /* schowek systemu bywa wolny w przeglądarce testowej: czekamy do 3 s aż schowek ma skopiowaną wartość (człowiek i tak wkleja po sekundzie) */ let clip = ''; for (let w = 0; w < 30; w++) { await p.waitForTimeout(100); clip = await p.evaluate(() => navigator.clipboard.readText().catch(() => '')); if (clip.trim() === want.trim()) break; } await clickCell(F.tgt); await ensureFocus(F.tgt); await p.keyboard.press('Control+v'); for (let w = 0; w < 30; w++) { await p.waitForTimeout(100); if ((await cellVal(F.tgt)).trim() === want.trim()) break; }
      const got = await cellVal(F.tgt); ok('kbd_copy_paste_' + key[0], got.trim() === want.trim(), [got.slice(0, 20), want.slice(0, 20), 'schowek:' + clip.slice(0, 20)]); await p.keyboard.press('Control+z'); await p.waitForTimeout(150); } };
  /* ---- 4) podgląd = najnowsza Sytuacja ---- */
  const pv = () => p.evaluate(() => { const ds = sytuDays(); if (ds.length < 2) return { skip: 1 }; const ms = [...new Set(ds.map(syMon))].reverse(); let m = null, inM = []; for (const q of ms) { const a = ds.filter(d => syMon(d) === q); if (a.length >= 2) { m = q; inM = a; break; } } if (!m) return { skip: 1 };
    const old = inM[0]; const t = todayIso(); const want = inM.includes(t) ? t : inM[inM.length - 1]; const mode0 = LIVE.mode;
    SY_LAST[m] = 'y:' + old; LIVE.mode = 'view'; sytuOpenMonth(m); const kv = curTabKey(); LIVE.mode = mode0; SY_LAST[m] = 'y:' + old; sytuOpenMonth(m); const ke = curTabKey();
    return { view: kv === 'y:' + want, edit: ke === 'y:' + old, kv, ke, want }; });
  /* ---- 5) PK+PH zieleń ---- */
  const pk = () => p.evaluate(async () => { const t = todayIso(); const ms = Object.keys(S.pkph || {}).filter(m => m >= t.slice(0, 7)).sort(); if (!ms.length) return { skip: 1 }; const m = ms[0];
    openTab('k:' + m); await new Promise(r => setTimeout(r, 700)); const sh = SimpleSheet.active; const kind = ssKind(sh); const H = S.settings.ssHid = S.settings.ssHid || {}; const old = H[kind];
    H[kind] = [...new Set([...(old || []), 'lic', 'k1', 'kpk', 'nx'])]; ssRefresh(sh); await new Promise(r => setTimeout(r, 500)); const sh2 = SimpleSheet.active;
    const G = 'rgb(230, 246, 234)'; let fut = 0, futGreen = 0, vid = 0, vidGreen = 0; const bad = [];
    for (const tr of sh2.wrap.querySelectorAll('tbody tr.pkr.loc-GD')) for (const td of tr.querySelectorAll('td[data-c]')) { const col = sh2.cols[+td.dataset.c]; if (!col) continue; const bg = getComputedStyle(td).backgroundColor;
      if (col.date && col.date >= t && !td.classList.contains('fmtbg')) { fut++; if (bg === G || td.classList.contains('pkpast')) { futGreen++; bad.length < 4 && bad.push(col.date); } }
      if (col.k === 'id') { vid++; if (bg === G) vidGreen++; } }
    if (old) H[kind] = old; else delete H[kind]; ssRefresh(SimpleSheet.active); return { fut, futGreen, vid, vidGreen, bad }; });
  for (let i = 0; i < N; i++) {
    try {
      const a = await sz(); ok('sztywna_rezerwa_pozniejszy_kurs', a.rez === 0 || a.rezSame === a.rez, a.rezBad.slice(0, 2)); ok('sztywna_tylko_P_MAN', a.pOnly === a.pSame, [a.pOnly, a.pSame]); ok('pierwsza_czynnosc_dziala', a.first > 0 && a.firstOk === a.first, [a.first, a.firstOk]); res.n_rez = (res.n_rez || 0) + a.rez; res.n_pOnly = (res.n_pOnly || 0) + a.pOnly;
      await rest();
      const ds = await p.evaluate(() => { const y = sytuDays(); const l = (typeof lkDays === 'function' ? lkDays() : []); return { y: y[y.length - 1], l: l[l.length - 1] }; });
      if (ds.y) await cp('y:' + ds.y); if (ds.l) await cp('l:' + ds.l); await rest();
      const v = await pv(); if (!v.skip) { ok('podglad_najnowsza', v.view, v); ok('edycja_ostatnio_ogladana', v.edit, v); }
      const g = await pk(); if (!g.skip) { ok('pk_przyszle_nie_zielone', g.fut > 0 && g.futGreen === 0, g); ok('pk_pojazd_zielony', g.vid === 0 || g.vidGreen === g.vid, g); }
      await rest(); await closeAll();
    } catch (e) { ok('wyjatek', false, String(e).slice(0, 150)); }
  }
  res.errs = [...new Set(errs)].slice(0, 5); console.log(JSON.stringify(res)); await b.close();
})();
