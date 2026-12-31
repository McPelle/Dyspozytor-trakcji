/* 10.80 (dyspozytor 28.12): poprawka w dniu D Sytuacji (wpis, czcionka, kolor, pogrubienie, wklejenie) przechodzi 1:1 do D+1, D+2… tam, gdzie komórka jest jeszcze kopią;
   osobno zmieniona komórka w D+1 zostaje; plan z Pracy zostaje; Ctrl+Z cofa wszystko; inne dni / inne komórki nietknięte. Użycie: node fd80.js plik.html kopia.json */
const { chromium } = require('playwright'); const fs = require('fs');
(async () => {
  const [, , HTML, DATA] = process.argv; const R = {}; const ex = []; const ok = (k, v, info) => { R[k] = R[k] || [0, 0]; R[k][v ? 0 : 1]++; if (!v && ex.length < 12) ex.push(k + (info ? ':' + info : '')); };
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1600, height: 950 } }); await p.route(/^https?:/, r => r.abort()); const errs = []; p.on('pageerror', e => errs.push(String(e).slice(0, 160)));
  await p.goto('file://' + HTML); await p.waitForTimeout(1500); await p.evaluate(k => { applyLoadedState(k); save(true); }, JSON.parse(fs.readFileSync(DATA, 'utf8'))); await p.reload(); await p.waitForTimeout(2500);
  const days = await p.evaluate(() => sytuDays().filter(d => !S.sytu[d]._auto));
  let D = null; for (let i = days.length - 2; i >= 0; i--) if (days[i + 1] === (await p.evaluate(d => addDays(d, 1), days[i]))) { D = days[i]; break; }
  if (!D) { console.log(JSON.stringify({ skip: 'brak dwóch kolejnych dni' })); await b.close(); return; }
  const D1 = await p.evaluate(d => addDays(d, 1), D);
  const open = async d => { await p.evaluate(d => { showView('grid'); openTab('y:' + d); }, d); await p.waitForTimeout(500); };
  const snapOther = () => p.evaluate(([a, c]) => { const o = {}; for (const [d, v] of Object.entries(S.sytu)) if (d !== a && d !== c && /^\d{4}/.test(d)) o[d] = v; const f = {}; for (const [k, v] of Object.entries(S.fmt || {})) if (!k.startsWith('s|SYTU ' + a + '|') && !k.startsWith('s|SYTU ' + c + '|')) f[k] = v; return JSON.stringify([o, f, S.prace, S.pkph || null]).length + ':' + (function (s) { let h = 0; for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0; return h; })(JSON.stringify([o, f, S.prace])); }, [D, D1]);
  const dataHash = () => p.evaluate(() => { const s = JSON.stringify([S.sytu, S.fmt]); let h = 0; for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0; return h; });
  const st0 = await p.evaluate(() => JSON.stringify([S.sytu, S.fmt]));
  const other0 = await snapOther();
  await open(D);
  /* wiersz, w którym Uwagi w D i D+1 są takie same (kopia) */
  const pick = await p.evaluate(([d, d1]) => { const sh = XA.sh(); const cU = sh.cols.findIndex(c => c.k === 'uw'), cP = sh.cols.findIndex(c => c.k === 'pr'); const L = [];
    sh.rows.forEach((r, i) => { if (!r.id || r.lbl || r.hala || r._new) return; const a = (S.sytu[d][r.id] || {}).uw || '', b = (S.sytu[d1][r.id] || {}).uw || ''; const fa = JSON.stringify((S.fmt || {})['s|SYTU ' + d + '|' + r.id + '|uw'] || null), fb = JSON.stringify((S.fmt || {})['s|SYTU ' + d1 + '|' + r.id + '|uw'] || null); L.push({ i, id: r.id, same: a === b, fsame: fa === fb, a, b }); });
    const prR = []; sh.rows.forEach((r, i) => { if (!r.id || r.lbl || r.hala || r._new) return; const f = S.fleet.find(x => x.id === r.id); const o1 = S.sytu[d1][r.id] || {}; const dv = sytuGet(d, { id: r.id, f }, 'pr'); prR.push({ i, id: r.id, copy: !!(o1.pr && o1.pr === dv && dv), praca: !o1.pr && !!sytuGet(d1, { id: r.id, f }, 'pr') }); });
    return { cU, cP, A: L.find(x => x.same && x.fsame), B: L.filter(x => x.same && x.fsame)[1], prC: prR.find(x => x.copy), prP: prR.find(x => x.praca) }; }, [D, D1]);
  if (!pick.A || !pick.B) { console.log(JSON.stringify({ skip: 'brak wierszy-kopii' })); await b.close(); return; }
  const get = (d, id, k) => p.evaluate(([d, id, k]) => { const f = S.fleet.find(x => x.id === id); return k === 'pr' || k === 'pol' ? sytuGet(d, { id, f }, k) : ((S.sytu[d] || {})[id] || {})[k] || ''; }, [d, id, k]);
  const fm = (d, id, k) => p.evaluate(([d, id, k]) => JSON.stringify((S.fmt || {})['s|SYTU ' + d + '|' + id + '|' + k] || null), [d, id, k]);
  const selId = async (id, c) => { const i = await p.evaluate(id => XA.sh().rows.findIndex(r => r.id === id && !r.hala), id); return sel(i, c); }; /* wiersz szukany po pojeździe – w innym dniu może stać gdzie indziej */
  const sel = async (i, c) => { for (let q = 0; q < 3 && await p.evaluate(() => !!document.querySelector('.modal-bg')); q++) { await p.keyboard.press('Escape'); await p.waitForTimeout(150); } /* okienko programu (np. wybór dyspozytora) – zamyka Esc jak dyspozytor */ const L = p.locator(`#sheethost td[data-r="${i}"][data-c="${c}"]`); const n = await L.count(); let el = null; for (let k = 0; k < n; k++) if (await L.nth(k).isVisible()) { el = L.nth(k); break; } try { await (el || L.first()).click({ timeout: 3000 }); } catch (e) { } await p.waitForTimeout(100); const cur = await p.evaluate(() => XA.cur()); if (cur.r !== i || cur.c !== c) { await p.evaluate(([i, c]) => XA.select(i, c), [i, c]); } }; /* klik myszą jak dyspozytor */
  const until = async (fn, ms = 6000) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { try { if (await fn()) return true; } catch (e) { } await p.waitForTimeout(150); } return false; }; /* 10.80: pod obciążeniem (cały ZESTAW) czekamy na program, zamiast stałej pauzy */
  const undo = async () => { await p.waitForTimeout(200); for (let q = 0; q < 3 && await p.evaluate(() => !!document.querySelector('.modal-bg')); q++) { await p.keyboard.press('Escape'); await p.waitForTimeout(150); } /* 10.80: okienko programu (np. wybór dyspozytora) łapie klawisze – dyspozytor je zamyka przed Ctrl+Z */ await p.keyboard.press('Control+z'); await p.waitForTimeout(500); };
  const A = pick.A, Bq = pick.B, cU = pick.cU;
  /* 1. wpis z klawiatury w Uwagach D → D+1 */
  { const u0 = A.a; await sel(A.i, cU); await p.keyboard.type('POPRAWKA TESTOWA 1'); await p.keyboard.press('Enter'); await p.waitForTimeout(600);
    const a = await get(D, A.id, 'uw'), b2 = await get(D1, A.id, 'uw'); ok('wpis_D', a === 'POPRAWKA TESTOWA 1', a.length); ok('wpis_D1', b2 === 'POPRAWKA TESTOWA 1', b2.length);
    await undo(); ok('wpis_undo_D', (await get(D, A.id, 'uw')) === u0); ok('wpis_undo_D1', (await get(D1, A.id, 'uw')) === u0); }
  /* 2. rozmiar czcionki (jak z listy rozmiarów na wstążce) */
  { const f0 = await fm(D, A.id, 'uw'); await sel(A.i, cU); const fs0 = await p.evaluate(() => fmtCurrent().fs || 0);
    await p.evaluate(n => fmtApply('Rozmiar czcionki', f => { f.fs = n; return f; }), (fs0 || 11) + 1); await p.waitForTimeout(300);
    const a = await fm(D, A.id, 'uw'), b2 = await fm(D1, A.id, 'uw'); ok('rozmiar_D', a !== f0); ok('rozmiar_D1', a === b2, a + ' / ' + b2);
    await undo(); ok('rozmiar_undo', (await fm(D, A.id, 'uw')) === f0 && (await fm(D1, A.id, 'uw')) === f0); }
  /* 3. rodzaj czcionki + pogrubienie z klawiatury (Ctrl+B) */
  { const f0 = await fm(D, A.id, 'uw'); await sel(A.i, cU); await p.evaluate(() => fmtApply('Czcionka', f => { f.ff = 'Times New Roman'; return f; })); await p.waitForTimeout(200); await p.keyboard.press('Control+b'); await p.waitForTimeout(300);
    const a = await fm(D, A.id, 'uw'), b2 = await fm(D1, A.id, 'uw'); ok('rodzaj_pogr_D', /Times/.test(a)); ok('rodzaj_pogr_D1', a === b2, a + ' / ' + b2);
    await undo(); await undo(); if (!((await fm(D, A.id, 'uw')) === f0)) { await until(async () => (await fm(D, A.id, 'uw')) === f0, 2500); if ((await fm(D, A.id, 'uw')) !== f0) await undo(); } await until(async () => (await fm(D, A.id, 'uw')) === f0 && (await fm(D1, A.id, 'uw')) === f0, 3000); ok('rodzaj_pogr_undo', (await fm(D, A.id, 'uw')) === f0 && (await fm(D1, A.id, 'uw')) === f0, JSON.stringify([f0, await fm(D, A.id, 'uw'), await fm(D1, A.id, 'uw'), await p.evaluate(() => undoStack.slice(-4).map(u => u.label))])); }
  /* 4. komórka zmieniona osobno w D+1 zostaje */
  { for (let q = 0; q < 3; q++) { await open(D1); await until(() => p.evaluate(d => curTabKey() === 'y:' + d, D1)); await selId(Bq.id, cU); await p.keyboard.type('WLASNY WPIS JUTRO'); await p.keyboard.press('Enter'); if (await until(async () => (await get(D1, Bq.id, 'uw')) === 'WLASNY WPIS JUTRO', 4000)) break; } await p.waitForTimeout(600);
    await open(D); await until(() => p.evaluate(d => curTabKey() === 'y:' + d, D));
    await open(D); await selId(Bq.id, cU); await p.keyboard.type('ZMIANA DZIS'); await p.keyboard.press('Enter'); await p.waitForTimeout(600);
    ok('osobny_D', (await get(D, Bq.id, 'uw')) === 'ZMIANA DZIS'); { const v1 = await get(D1, Bq.id, 'uw'); /* 10.83 (dyspozytor 30.12): gdy w D kratka była pusta, wpis w D to DOPISEK – przechodzi obok własnego wpisu D+1 (nic nie znika); zamiana tekstu – D+1 nietknięte */ ok('osobny_D1_zostaje', v1 === 'WLASNY WPIS JUTRO' || (!String(Bq.a || '').trim() && v1 === 'WLASNY WPIS JUTRO ZMIANA DZIS'), [Bq.a, v1]); }
    await undo(); ok('osobny_undo_D', (await get(D, Bq.id, 'uw')) === Bq.a); ok('osobny_undo_D1', (await get(D1, Bq.id, 'uw')) === 'WLASNY WPIS JUTRO'); }
  /* 5. Praca/numer pociągu: kopia w D+1 idzie za poprawką; plan z Pracy w D+1 zostaje */
  if (pick.prC) { const c = pick.prC; const v0 = await get(D, c.id, 'pr'); await sel(c.i, pick.cP); await p.keyboard.type('TST 77'); await p.keyboard.press('Enter'); await p.waitForTimeout(600);
    const a = await get(D, c.id, 'pr'), b2 = await get(D1, c.id, 'pr'); ok('pr_kopia', a === b2 && a !== v0, (a === b2) + '');
    await undo(); ok('pr_undo', (await get(D, c.id, 'pr')) === v0 && (await get(D1, c.id, 'pr')) === v0); } else ok('pr_kopia_brak', true);
  if (pick.prP) { const c = pick.prP; const v1 = await get(D1, c.id, 'pr'), v0 = await get(D, c.id, 'pr'); await sel(c.i, pick.cP); await p.keyboard.type('TST 78'); await p.keyboard.press('Enter'); await p.waitForTimeout(600);
    ok('pr_praca_zostaje', (await get(D1, c.id, 'pr')) === v1); await undo(); ok('pr_praca_undo', (await get(D, c.id, 'pr')) === v0); } else ok('pr_praca_brak', true);
  /* 6. wklejenie 2 komórek w Uwagach (A i następny wiersz) */
  { const u0 = await get(D, A.id, 'uw'); await sel(A.i, cU); await p.evaluate(() => XA.write([['WKLEJONE TST']])); await p.waitForTimeout(300); ok('wklej_D1', (await get(D1, A.id, 'uw')) === 'WKLEJONE TST');
    await undo(); ok('wklej_undo', (await get(D, A.id, 'uw')) === u0 && (await get(D1, A.id, 'uw')) === u0); }
  /* 7. łańcuch: nowy dzień D+2 z D+1, poprawka w D przechodzi przez D+1 do D+2 */
  { const D2 = await p.evaluate(d => addDays(d, 1), D1); const had = await p.evaluate(d => !!(S.sytu[d] && !S.sytu[d]._auto), D2);
    if (!had) { await open(D1); await p.evaluate(() => sytuNew()); await p.waitForTimeout(600); }
    const okChain = (await get(D2, A.id, 'uw')) === (await get(D, A.id, 'uw'));
    await open(D); await sel(A.i, cU); await p.keyboard.type('LANCUCH TST'); await p.keyboard.press('Enter'); await p.waitForTimeout(600);
    if (okChain) ok('lancuch_D2', (await get(D2, A.id, 'uw')) === 'LANCUCH TST'); else ok('lancuch_D2_inny', (await get(D2, A.id, 'uw')) !== 'LANCUCH TST');
    await undo(); ok('lancuch_undo', (await get(D2, A.id, 'uw')) === A.a || !okChain); }
  /* 8. inne dni / Praca nietknięte */
  { const o1 = await p.evaluate(([a, c]) => { const o = {}; for (const [d, v] of Object.entries(S.sytu)) if (d !== a && d !== c && /^\d{4}/.test(d)) o[d] = v; return o; }, [D, D1]); }
  ok('inne_dni', (await p.evaluate(([a, c, s0]) => { const O = JSON.parse(s0); const D2 = addDays(c, 1); for (const d of Object.keys(O[0])) { if (d === a || d === c || d === D2 || !/^\d{4}/.test(d)) continue; if (JSON.stringify(O[0][d]) !== JSON.stringify(S.sytu[d])) return d; } for (const k of Object.keys(O[1])) { if (/^s\|SYTU /.test(k) && [a, c, D2].includes(k.slice(7, 17))) continue; if (JSON.stringify(O[1][k]) !== JSON.stringify(S.fmt[k])) return k.slice(0, 20); } return true; }, [D, D1, st0])) === true);
  ok('D_D1_wrocily', await p.evaluate(([a, c, s0, bq]) => { const O = JSON.parse(s0); const cl = o => JSON.stringify(o, (k, v) => /^_(ct|mw|ma|m|s|pin|c|ca|cw|noTr|p)$/.test(k) ? undefined : v); const y1 = JSON.parse(JSON.stringify(S.sytu[c] || {})); if (y1[bq]) { delete y1[bq].uw; if (!Object.keys(y1[bq]).length) delete y1[bq]; } /* własny wpis testu w D+1 (pkt 4) */ return cl(O[0][a]) === cl(S.sytu[a]) && cl(O[0][c]) === cl(y1); }, [D, D1, st0, Bq.id]));
  /* 9. zmiana bez dyspozytora (np. wczytanie) nie przenosi się */
  { await p.waitForTimeout(5600); const b0 = await get(D1, A.id, 'uw'); await p.evaluate(id => { const f = S.fleet.find(x => x.id === id); const d = curTabKey().slice(2); sytuSet(d, { id, f }, 'uw', 'BEZ DYSPOZYTORA'); save(); }, A.id); ok('bez_wpisu_nie_przenosi', (await get(D1, A.id, 'uw')) === b0); }
  console.log(JSON.stringify({ D: D.slice(5), ...R, ex, errs: errs.slice(0, 5) })); await b.close();
})();
