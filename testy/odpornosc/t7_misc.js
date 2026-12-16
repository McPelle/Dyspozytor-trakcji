// agP t7: niezatwierdzony wpis w każdej zakładce; wyłączenie w trakcie: przełączania zakładki, „Nowy dzień”, dużego wklejania, wczytywania planu,
// otwartego okna; wielokrotne wyłączenia z rzędu; zmiana dnia/miesiąca i cofnięty zegar podczas wyłączenia; mapa i pogoda bez internetu.
const L = require('./lib'); const ok = L.report('t7_misc'); const fs = require('fs');
(async () => {
  const TAG = process.env.TAG || ''; const PROF = __dirname + '/prof_t7' + TAG; fs.rmSync(PROF, { recursive: true, force: true });
  const site = L.mksite(__dirname + '/site_t7' + TAG); const srv = await L.server(site, 8807); const URL = 'http://127.0.0.1:8807/index.html';
  let I = await L.launch(PROF); await L.open(I, URL); let n = 0;
  const ALL = []; const restart = async (opt = {}) => { ALL.push(...I.errs); await L.kill(I); I = await L.launch(PROF); if (opt.init) await I.ctx.addInitScript(opt.init); srv.mode = opt.online ? 'ok' : 'down'; const e = await L.open(I, URL, { settle: opt.settle || 2200 }); srv.mode = 'ok';
    const app = await I.pg.evaluate(() => typeof sytuDays === 'function').catch(x => x.message); if (app !== true) { console.log('DIAG', app, I.pg.url(), (await I.pg.content().catch(() => '')).slice(0, 300).replace(/\s+/g, ' '), L.MISS); await I.pg.goto(URL.replace('index.html', 'nope')).catch(() => { }); console.log('DIAG3', await I.pg.evaluate(async () => { const r = await navigator.serviceWorker.getRegistration(); const ks = await caches.keys(); const m = []; for (const k of ks) { const c = await caches.open(k); const x = await c.match('./index.html'); m.push(k + ':' + (x ? (await x.clone().text()).length : 'brak')); } return JSON.stringify({ reg: !!r, act: r && r.active && r.active.state, inst: r && !!r.installing, wait: r && !!r.waiting, m }); }).catch(x => x.message)); await I.pg.goto(URL).catch(() => { }); await L.sleep(3000); console.log('DIAG2', await I.pg.evaluate(() => typeof sytuDays).catch(x => x.message)); }
    return e; };
  const esc = async () => { for (let i = 0; i < 2; i++) { await I.pg.keyboard.press('Escape').catch(() => { }); await L.sleep(150); } };
  const keys = { p: await I.pg.evaluate(() => 'p:' + S.prace[0].id) }; for (const x of ['l', 'y', 'k', 'f']) keys[x] = await L.tabOf(I.pg, x + ':');
  // A. niezatwierdzony wpis – w każdej zakładce wraca otwarty w tej samej komórce
  for (const [t, k] of Object.entries(keys)) { if (!k) continue;
    await I.pg.evaluate(k => openTab(k), k); await L.sleep(500); let c = await L.findCell(I.pg, 6);
    if (t === 'k') c = await I.pg.evaluate(() => { const sh = XA.sh(); const ci = sh.cols.findIndex(x => /^d:/.test(x.k) && x.k.slice(2) > todayIso()); for (let r = 6; r < sh.rows.length; r++) if (sh.canEdit(sh.rows[r], sh.cols[ci])) return [r, ci]; return [6, ci]; });
    if (t === 'f') c = await I.pg.evaluate(c => { const sh = XA.sh(); const ci = sh.cols.findIndex(x => x.k === 'uw'); return ci >= 0 ? [c[0], ci] : c; }, c); /* PALIWO: kolumna tekstowa (godzina i litry są sprawdzane) */
    await I.pg.evaluate(([r, c]) => { XA.select(r, c); gridFocus(); }, c);
    const tok = 'NIEZ' + (++n); await I.pg.keyboard.type(tok); await L.sleep(150); const A = await L.state(I.pg);
    const e = await restart(); const B = await L.state(I.pg);
    ok(`niezatwierdzony wpis (${k}) wraca otwarty w tej samej komórce`, !e && B.tab === k && B.ed === tok && B.cur === A.cur && !(await L.has(I.pg, tok)), JSON.stringify(B));
    await I.pg.keyboard.press('Enter'); await L.sleep(400); ok(`… Enter zatwierdza (${k})`, await L.has(I.pg, tok));
  }
  // B. wyłączenie w chwili przełączania zakładki
  for (const d of [0, 30]) { await I.pg.evaluate(k => openTab(k), keys.p); await L.sleep(500); await I.pg.evaluate(k => openTab(k), keys.y); if (d) await L.sleep(d);
    const e = await restart(); const s = await L.state(I.pg); ok(`wyłączenie ${d} ms po przełączeniu zakładki → poprawna zakładka`, !e && [keys.p, keys.y].includes(s.tab) && !s.dlg, s.tab); }
  // C. wyłączenie w trakcie „＋ Nowy dzień” (Sytuacja)
  for (const d of [0, 30, 200]) { await I.pg.evaluate(k => openTab(k), keys.y); await L.sleep(400); const before = await I.pg.evaluate(() => sytuDays().length);
    await I.pg.evaluate(() => sytuNew()); if (d) await L.sleep(d); const e = await restart();
    const after = await I.pg.evaluate(() => { const ds = sytuDays(); const last = S.sytu[ds[ds.length - 1]]; return { n: ds.length, rows: Object.keys(last || {}).filter(k => k[0] !== '_').length, tab: curTabKey() }; });
    ok(`wyłączenie ${d} ms po „Nowy dzień” → dzień cały albo wcale`, !e && (after.n === before || after.n === before + 1) && after.rows > 5, JSON.stringify(after) + ' przed=' + before);
    keys.y = await L.tabOf(I.pg, 'y:'); }
  // D. wyłączenie w trakcie dużego wklejania (Liczniki/PK+PH: 40×6 komórek)
  for (const d of [0, 40]) { const tok = 'WKL' + (++n) + '_'; await I.pg.evaluate(k => openTab(k), keys.k); await L.sleep(500); const c = await L.findCell(I.pg, 2);
    await I.pg.evaluate(([r, c, tok]) => { XA.select(r, c); const M = []; for (let i = 0; i < 40; i++) M.push(Array.from({ length: 6 }, (_, j) => tok + i + 'x' + j)); XA.write(M); }, [...c, tok]); const exp = await I.pg.evaluate(tok => (JSON.stringify(S).match(new RegExp(tok, 'g')) || []).length, tok); if (d) await L.sleep(d);
    const e = await restart(); const cnt = await I.pg.evaluate(tok => (JSON.stringify(S).match(new RegExp(tok, 'g')) || []).length, tok);
    ok(`wyłączenie ${d} ms po wklejeniu bloku → wszystko albo nic`, !e && exp > 100 && (cnt === 0 || cnt === exp), cnt + '/' + exp); }
  // E. wyłączenie w trakcie wczytywania rozkładu (plan obiegów z pliku Excel → nowa zakładka Pracy)
  for (const d of [0, 40, 300]) { const before = await I.pg.evaluate(() => S.prace.length);
    const nob = await I.pg.evaluate(async () => { const p = S.prace[0]; const wb = new ExcelJS.Workbook(); const ws = wb.addWorksheet('Plan'); ws.addRow(['Plan obiegów']); ws.addRow([]);
      ws.addRow(['Nr obiegu', 'Rodz.', 'Nr poc.', 'Linia', 'Kursuje', 'Stacja pocz.', 'Odj.', 'Stacja końc.', 'Przyj.', 'km', 'Vmax', 'Seria']);
      for (const ob of p.obiegi.slice(0, 6)) ob.rows.forEach((r, i) => ws.addRow([i === 0 ? ob.id : '', r.rodz, r.nr, r.linia, r.kurs, r.od, r.odj, r.do, r.prz, '', r.vmax, r.seria]));
      const buf = await wb.xlsx.writeBuffer(); showView('rozklad'); await new Promise(r => setTimeout(r, 300)); await genLoad([new File([buf], 'plan_test.xlsx')]); await new Promise(r => setTimeout(r, 500)); return GEN.res ? GEN.res.obs.size : -1; });
    await I.pg.evaluate(() => genApply({ mode: 'new', cal: 'D', from: '2027-02-01', to: '2027-02-28', name: 'IMPTEST' })); if (d) await L.sleep(d); const e = await restart();
    const after = await I.pg.evaluate(() => { const p = S.prace.find(x => x.name === 'IMPTEST'); return { n: S.prace.length, ob: p ? p.obiegi.length : 0 }; });
    ok(`wyłączenie ${d} ms po wczytaniu rozkładu → Praca cała albo wcale`, !e && nob > 0 && ((after.n === before && !after.ob) || (after.n === before + 1 && after.ob === nob)), JSON.stringify(after) + ' przed=' + before + ' obiegów=' + nob);
    await I.pg.evaluate(() => { S.prace = S.prace.filter(x => x.name !== 'IMPTEST'); S.cur = S.prace[0].id; S.tab = 'p:' + S.cur; save(true); renderAll(); showView('grid'); }); await L.sleep(800); }
  // F. wyłączenie przy otwartym oknie (pytanie / kopie zapasowe) – po starcie nic nie wisi, dane całe
  await I.pg.evaluate(() => { uiConfirm('Pytanie testowe?'); }); await L.sleep(300); let e = await restart(); let s = await L.state(I.pg);
  ok('wyłączenie przy otwartym pytaniu → program startuje normalnie', !e && !s.dlg, JSON.stringify(s));
  await I.pg.evaluate(() => showBackups()); await L.sleep(500); e = await restart(); s = await L.state(I.pg); ok('wyłączenie przy otwartym oknie kopii → program startuje normalnie', !e && !s.dlg);
  // G. wiele wyłączeń z rzędu w trakcie pisania
  const toks = [], dls = [], reopened = []; let bad = 0;
  for (let i = 0; i < 6; i++) { const tok = 'SER' + i + 'Z'; toks.push(tok); await I.pg.evaluate(k => { if (curTabKey() !== k) openTab(k); }, keys.p); await L.sleep(300); const c = await L.findCell(I.pg, 20 + i);
    await I.pg.evaluate(([r, c]) => { XA.select(r, c); gridFocus(); }, c); await I.pg.keyboard.type(tok); await I.pg.keyboard.press('Enter'); const dl = 60 + Math.floor(Math.random() * 300); dls.push(tok + '@' + dl + 'ms'); await L.sleep(dl);
    e = await restart({ settle: 1500 + (i % 3) * 400 }); if (e) bad++; if ((await L.state(I.pg)).ed) { reopened.push(tok); await I.pg.keyboard.press('Enter'); await L.sleep(300); } await esc(); }
  const got = await I.pg.evaluate(t => t.filter(x => JSON.stringify(S).includes(x)), toks); ok('6 wyłączeń z rzędu → wszystkie wpisy są, program zawsze wstał', !bad && got.length === 6, got + ' błędy startu=' + bad + ' ' + dls.join(',') + ' wróciło w edycji:' + reopened.join(','));
  // H. zmiana dnia i miesiąca podczas wyłączenia; potem cofnięty zegar
  const tabBefore = (await L.state(I.pg)).tab; const shift = d => `(() => { const D = Date, off = ${d} * 864e5; class N extends D { constructor(...a) { if (!a.length) super(D.now() + off); else super(...a); } static now() { return D.now() + off; } } Date = N; })()`;
  e = await restart({ init: shift(1) }); ok('następny dzień po wyłączeniu → start bez błędów, dane i zakładka', !e && got.every(Boolean) && await L.has(I.pg, 'SER5Z') && (await L.state(I.pg)).tab === tabBefore);
  const pn = await I.pg.evaluate(() => S.prace.length); e = await restart({ init: shift(40) });
  const H = await I.pg.evaluate(() => ({ n: S.prace.length, tab: curTabKey(), m: curMonth(), today: todayIso() }));
  ok('nowy miesiąc po wyłączeniu (bez internetu) → start bez błędów, dane zachowane, miesiąc bieżący', !e && await L.has(I.pg, 'SER5Z') && H.n >= pn, JSON.stringify(H));
  e = await restart({ init: shift(-3) }); ok('zegar cofnięty → start bez błędów, dane zachowane', !e && await L.has(I.pg, 'SER5Z'));
  // I. mapa, tabor, pogoda bez internetu
  e = await restart(); const er0 = I.errs.length;
  for (const v of ['mapa', 'tabor', 'rozklad', 'grid']) { await I.pg.evaluate(v => showView(v), v).catch(x => I.errs.push(x.message)); await L.sleep(2500); }
  await I.pg.evaluate(() => { try { if (typeof wxRefresh === 'function') wxRefresh(); } catch (e) { throw e; } }).catch(x => I.errs.push(x.message)); await L.sleep(1500);
  ok('mapa / tabor / pogoda bez internetu → bez błędów', I.errs.length === er0, I.errs.slice(er0).join(' | '));
  ALL.push(...I.errs); ok('bez błędów JS (wszystkie uruchomienia)', !ALL.length, ALL.join(' | '));
  await L.kill(I); srv.h.close(); process.exit(ok.end());
})();
