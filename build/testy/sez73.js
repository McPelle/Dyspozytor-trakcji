// 10.73: ZMYŚLONY SEZON (dużo dodatkowych kursów na Hel) – 36 służb: dniówki, nocki (góra/dół), nocki jak 52 (rano w wierszu łączonym),
// dniówki łączone ze zmianą na szlaku. Prawdziwe wpisywanie z klawiatury, odpowiedzi TAK/NIE, 3 rundy. Po każdym wpisie sprawdzane
// WSZYSTKIE wiersze: zmienia się tylko to, co powinno. Nazwiska zmyślone. użycie: node sez73.js <program.html> <dane.json>
const { chromium } = require('playwright'); const fs = require('fs');
(async () => { const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1600, height: 900 } }); await p.route(/^https?:/, r => r.abort());
  const errs = []; p.on('pageerror', e => errs.push(String(e).slice(0, 150)));
  await p.goto('file://' + process.argv[2]); await p.waitForTimeout(1500); await p.evaluate(k => { applyLoadedState(k); save(true); }, JSON.parse(fs.readFileSync(process.argv[3], 'utf8'))); await p.reload(); await p.waitForTimeout(3000);
  const esc = async () => { for (let j = 0; j < 3 && await p.evaluate(() => !!document.querySelector('.modal-bg')); j++) { await p.keyboard.press('Escape'); await p.waitForTimeout(300); } };
  await esc();
  const pid = await p.evaluate(() => {
    let n = 0; const U = () => 'tz' + (++n).toString(36) + Math.random().toString(36).slice(2, 6); const ob = [];
    const R = (sl, a, z, nr) => ({ uid: U(), rodz: 'ROJ', nr: String(nr), linia: '', kurs: 'H', od: 'Gdynia Gł.', odj: a, do: 'Hel', prz: z, km: 76, vmax: '120', seria: '36WEhb', ile: '1', uwagi: '', vf: '2027-04-01', vt: '2027-06-30', nx: '', vd: '', sl, m1: '', m2: '', uw: '', carry: false });
    let nr = 97000; const O = rows => ob.push({ id: U(), k: 'TST ' + ob.length, rows });
    for (let i = 1; i <= 12; i++) O([R(String(100 + i), '07:10', '08:40', nr++), R(String(100 + i), '09:00', '10:30', nr++), R(String(100 + i), '11:00', '12:30', nr++), R(String(100 + i), '13:00', '14:50', nr++)]);
    for (let i = 1; i <= 8; i++) O([R(String(200 + i), '04:10', '05:30', nr++), R(String(200 + i), '05:50', '07:00', nr++), R(String(200 + i), '19:30', '21:00', nr++), R(String(200 + i), '22:40', '00:30', nr++)]);
    for (let i = 1; i <= 5; i++) { O([R(`${300 + i} / ${400 + i}`, '05:46', '07:15', nr++), R(String(400 + i), '08:50', '10:20', nr++), R(String(400 + i), '15:30', '17:04', nr++), R(String(300 + i), '22:25', '22:31', nr++), R(String(300 + i), '22:51', '00:16', nr++)]); }
    for (let i = 1; i <= 3; i++) O([R(String(500 + 2 * i - 1), '07:00', '09:00', nr++), R(`${500 + 2 * i - 1} / ${500 + 2 * i}`, '09:10', '11:00', nr++), R(String(500 + 2 * i), '11:10', '15:00', nr++)]);
    const pr = { id: 'tstsezon73', name: 'KWIECIEŃ 2027 w (D) TEST', from: '2027-04-01', to: '2027-04-30', cal: 'D', source: 'test', created: Date.now(), obiegi: ob, cells: {} };
    S.prace.push(pr); S.cur = pr.id; save(true); showView('grid'); openTab('p:' + pr.id); return pr.id; });
  await p.waitForTimeout(1500); await esc();
  const bad = []; let ok = 0;
  const snap = () => p.evaluate(pid => { const o = {}; for (const ob of S.prace.find(x => x.id === pid).obiegi) for (const r of ob.rows) o[r.uid] = r.m1 || ''; return o; }, pid);
  const rowsOf = () => p.evaluate(pid => S.prace.find(x => x.id === pid).obiegi.map(ob => ob.rows.map(r => ({ u: r.uid, sl: r.sl, a: r.odj }))), pid);
  const type = async (uid, txt) => { await esc(); const ok1 = await p.evaluate(uid => { const ri = G.rows.findIndex(x => !x.sum && x.r && x.r.uid === uid); if (ri < 0) return false; setSel(ri, G.cols.findIndex(c => c.k === 'm1')); paintSel(); $('#gridwrap').focus(); return true; }, uid); if (!ok1) return false; await p.keyboard.type(txt); await p.keyboard.press('Enter'); await p.waitForTimeout(350); return true; };
  const dlg = () => p.evaluate(() => { const d = document.querySelector('.uiov'); return d ? d.textContent.slice(0, 60) : ''; });
  const answer = async t => { await p.locator('.uiov button', { hasText: new RegExp('^' + t) }).first().click(); await p.waitForTimeout(350); };
  const check = async (lbl, exp) => { const now = await snap(); const diff = Object.keys(now).filter(u => now[u] !== exp[u]); if (diff.length) bad.push(lbl + ': ' + diff.length + ' wierszy inaczej'); else ok++; return now; };
  const OBS = await rowsOf(); const NB = ['TESTOWY', 'ZMYSLONY', 'NOWAKOWSKI', 'KOWALSKI'], SUF = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
  for (let rd = 0; rd < 3; rd++) {
    await p.evaluate(pid => { for (const ob of S.prace.find(x => x.id === pid).obiegi) for (const r of ob.rows) { r.m1 = ''; r.m2 = ''; } save(true); renderAll(); }, pid); await p.waitForTimeout(500);
    let exp = await snap(), q = 0; const nm = () => NB[rd % 4] + SUF[(q++) % 26] + SUF[rd];
    const setExp = (pred, f) => { for (const ob of OBS) for (const r of ob) if (pred(r)) exp[r.u] = f(r, exp[r.u]); };
    const has = (r, s) => r.sl.split('/').map(x => x.trim()).includes(s);
    const putAt = (r, s, v) => { const ids = r.sl.split('/').map(x => x.trim()); if (ids.length === 1) return v; const cur = (exp[r.u] || '').split('/').map(x => x.trim()); while (cur.length < ids.length) cur.push(''); cur[ids.indexOf(s)] = v; return cur.join(' / '); };
    for (let i = 1; i <= 12; i++) { const s = String(100 + i), X = nm(); const ob = OBS.find(o => o[0].sl === s); await type(ob[i % 4].u, X); if (await dlg()) { bad.push('pytanie przy dniówce ' + s); await p.keyboard.press('Escape'); } setExp(r => r.sl === s, () => X); exp = await check('dniówka ' + s, exp); }
    for (let i = 1; i <= 8; i++) { const s = String(200 + i), X = nm(); const ob = OBS.find(o => o[0].sl === s);
      if (i <= 4) { await type(ob[3].u, X); if (await dlg()) { bad.push('pytanie przy wpisie na dole ' + s); await p.keyboard.press('Escape'); } setExp(r => r.u === ob[2].u || r.u === ob[3].u, () => X); exp = await check('nocka dół ' + s, exp); }
      else { await type(ob[0].u, X); const d = await dlg(); if (!/DRUGĄ NOCKĘ/.test(d)) { bad.push('brak pytania o drugą nockę ' + s); } else await answer(i % 2 ? 'TAK' : 'NIE'); setExp(r => r.u === ob[0].u || r.u === ob[1].u || (i % 2 && (r.u === ob[2].u || r.u === ob[3].u)), () => X); exp = await check('nocka góra ' + s + (i % 2 ? ' TAK' : ' NIE'), exp); } }
    for (let i = 1; i <= 5; i++) { const s = String(300 + i), m = String(400 + i), ob = OBS.find(o => o[0].sl.startsWith(s + ' /'));
      const X = nm(); await type(ob[4].u, X); if (await dlg()) { bad.push('pytanie przy wpisie wieczorem ' + s); await p.keyboard.press('Escape'); } setExp(r => r.u === ob[3].u || r.u === ob[4].u, () => X); exp = await check('jak 52: wieczór ' + s, exp);
      const Y = nm(), Z = nm(); await type(ob[0].u, Y + ' / ' + Z); const d = await dlg(); if (/DRUGĄ NOCKĘ/.test(d)) await answer('NIE – zostaw'); else if (d) { bad.push('inne okno ' + s); await p.keyboard.press('Escape'); }
      setExp(r => r.u === ob[0].u, () => Y + ' / ' + Z); setExp(r => r.sl === m, () => Z); exp = await check('jak 52: rano łączony ' + s, exp); }
    for (let i = 1; i <= 3; i++) { const a = String(500 + 2 * i - 1), c = String(500 + 2 * i), ob = OBS.find(o => o[0].sl === a); const X = nm(), Y = nm();
      await type(ob[1].u, X + ' / ' + Y); if (await dlg()) { bad.push('pytanie przy łączonej ' + a); await p.keyboard.press('Escape'); } setExp(r => r.u === ob[0].u, () => X); setExp(r => r.u === ob[1].u, () => X + ' / ' + Y); setExp(r => r.u === ob[2].u, () => Y); exp = await check('łączona ' + a + '/' + c, exp);
      const W = nm(); await type(ob[2].u, W); if (await dlg()) { bad.push('pytanie łączona 2 ' + c); await p.keyboard.press('Escape'); } setExp(r => r.u === ob[2].u, () => W); setExp(r => r.u === ob[1].u, (r, v) => putAt(r, c, W)); exp = await check('łączona zmiana drugiej ' + c, exp); }
  }
  await p.evaluate(pid => { S.prace = S.prace.filter(x => x.id !== pid); save(true); }, pid);
  console.log(JSON.stringify({ ok, bad: bad.slice(0, 12), nbad: bad.length, errs: errs.slice(0, 5) })); await b.close(); })();
