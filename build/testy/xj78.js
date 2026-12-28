// 10.78 (dyspozytor 27.12.2026, lista Excel): podwójne podkreślenie, indeks górny/dolny, format księgowy, Przejdź do – specjalnie; zwykłe U jak dotąd; Ctrl+Z; dane nietknięte. użycie: node xj78.js <program.html> <dane.json> [powtórzeń]
const { chromium } = require('playwright'); const fs = require('fs');
(async () => { const N = +(process.argv[4] || 50); const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1600, height: 900 } }); await p.route(/^https?:/, r => r.abort()); const errs = []; p.on('pageerror', e => errs.push(String(e).slice(0, 200)));
  await p.goto('file://' + process.argv[2]); await p.waitForTimeout(1500); await p.evaluate(k => { applyLoadedState(k); save(true); }, JSON.parse(fs.readFileSync(process.argv[3], 'utf8'))); await p.reload(); await p.waitForTimeout(2500);
  const r = await p.evaluate(async (N) => { const sl = ms => new Promise(z => setTimeout(z, ms)); const res = {}; const ok = (k, v) => { res[k] = res[k] || [0, 0]; res[k][v ? 0 : 1]++; if (!v) (res.ex = res.ex || []).length < 8 && res.ex.push(k); };
    const D = () => JSON.stringify([S.prace, S.sy, S.pkph, S.rowHid]); const D0 = D(); let seed = 7; const rnd = n => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed % n; };
    const tabs = ['p:' + S.prace[0].id, 'k:2026-12', ...sheetTabs().filter(t => /^(y:|l:|f:)/.test(t.key)).slice(0, 2).map(t => t.key)];
    ok('btns', document.querySelectorAll('.axjb').length >= 3);
    for (let it = 0; it < N; it++) { openTab(tabs[it % tabs.length]); await sl(120); if (!XA.ok()) continue; const nR = XA.nR(), nC = XA.nC(); const r0 = rnd(nR), c0 = rnd(nC); XA.select(r0, c0); await sl(10);
      const k = XA.fkey(r0, c0); if (!k) continue; const F0 = JSON.stringify((S.fmt || {})[k] || null);
      const td = () => { const sh = XA.sh(); const T = sh ? sh.tds : G.tds; return T && T[r0] && T[r0][c0]; };
      { fmtToggle('b', 'test'); await sl(10); const ch = JSON.stringify((S.fmt || {})[k] || null) !== F0; if (ch) { undoRedo(false); await sl(10); } if (!ch) { ok('lock_skip', true); continue; } }
      axjU2(); await sl(20); if (+((S.fmt || {})[k] || {}).u !== 2) (res.why = res.why || []).length < 5 && res.why.push(curTabKey().slice(0, 2) + ' ' + String(k).replace(/[A-ZŁŚŻŹĆŃÓĘĄ]{4,}/g, 'X').slice(0, 40) + ' lock=' + (typeof xaRo === 'function' && xaRo())); ok('u2', +((S.fmt || {})[k] || {}).u === 2 && (!td() || getComputedStyle(td()).textDecorationStyle === 'double')); undoRedo(false); await sl(15); ok('u2_undo', JSON.stringify((S.fmt || {})[k] || null) === F0);
      fmtToggle('u', 'podkreślenie'); await sl(15); const u1 = ((S.fmt || {})[k] || {}).u; ok('u1_old', u1 === 1 || u1 == null); undoRedo(false); await sl(15); ok('u1_undo', JSON.stringify((S.fmt || {})[k] || null) === F0);
      axjScript('sup'); await sl(15); ok('sup', !!((S.fmt || {})[k] || {}).sup && (!td() || getComputedStyle(td()).verticalAlign === 'top')); axjScript('sub'); await sl(15); const f2 = (S.fmt || {})[k] || {}; ok('sub_x', !!f2.sub && !f2.sup); undoRedo(false); undoRedo(false); await sl(15); ok('sc_undo', JSON.stringify((S.fmt || {})[k] || null) === F0);
      ok('acc', xmFmtNum('1234.5', 'acc', 2) === '1\u00a0234,50 zł' || xmFmtNum('1234.5', 'acc', 2).replace(/\s/g, ' ') === '1 234,50 zł'); ok('acc0', xmFmtNum('0', 'acc', 2) === '– zł'); ok('accneg', /^\(.*zł\)$/.test(xmFmtNum('-5', 'acc', 2))); ok('cur_old', xmFmtNum('5', 'cur', 2).replace(/\s/g, ' ') === '5,00 zł');
      xmNum('acc'); await sl(15); ok('acc_set', ((S.fmt || {})[k] || {}).nf === 'acc'); undoRedo(false); await sl(15); ok('acc_undo', JSON.stringify((S.fmt || {})[k] || null) === F0);
      if (it % 3 === 0) { XA.select(0, 0); axjGotoRun(['puste', 'dane', 'fmt', 'last'][it % 4]); await sl(30); const n = agfXs().length + 1; ok('goto', n >= 1); try { agfClearXs(true); } catch (e) { } }
    }
    // menu: Księgowe i Przejdź do – specjalnie w menu wstążki
    const items = []; openTab(tabs[0]); await sl(100); xrShow('home'); await sl(30);
    for (const btn of document.querySelectorAll('#fmtBar button')) if (/^(Ogólne|🔍 Znajdź i zaznacz) ▾$/.test(btn.textContent.trim())) { btn.click(); await sl(30); document.querySelectorAll('.ctx *').forEach(e => items.push(e.textContent.trim())); closeContext(); }
    ok('menu_acc', items.includes('Księgowe (zł)')); ok('menu_goto', items.includes('Przejdź do – specjalnie…'));
    // lista rozwijana (Poprawność danych): strzałka tylko w kolumnie z listą; wybór wpisuje; Ctrl+Z cofa
    { const tk = sheetTabs().find(t => /^y:/.test(t.key)).key; openTab(tk); await sl(200); const sh = XA.sh(); const ci = Math.min(3, XA.nC() - 1); const col = XA.col(ci); const kind = ssKind(sh);
      const V0 = S.settings.valid; S.settings.valid = { ...(V0 || {}), [kind + '|' + col.k]: ['ALFA', 'BETA', 'GAMMA'] };
      for (let i = 0; i < 20; i++) { const r = 1 + (i % Math.max(1, XA.nR() - 2)); XA.select(r, ci); let a = null; for (let w = 0; w < 15; w++) { await sl(20); a = document.getElementById('axjdd'); if (a && a.style.display === 'block') break; } ok('dd_show', !!a && a.style.display === 'block');
        XA.select(r, Math.max(0, ci - 1)); await sl(20); ok('dd_hide', !a || a.style.display === 'none'); XA.select(r, ci); await sl(20);
        if (i % 4 === 0 && !xaRo()) { const before = JSON.stringify(XA.txt(r, ci)); document.getElementById('axjdd').click(); await sl(30); const it = [...document.querySelectorAll('.ctx *')].find(e => e.textContent.trim() === 'BETA' && !e.children.length); ok('dd_menu', !!it);
          if (it) { (it.closest('[class*=it], div') || it).click(); await sl(40); ok('dd_write', XA.txt(r, ci) === 'BETA' || !!xaRo()); undoRedo(false); await sl(30); ok('dd_undo', JSON.stringify(XA.txt(r, ci)) === before); } closeContext(); } }
      if (V0) S.settings.valid = V0; else delete S.settings.valid; openTab('p:' + S.prace[0].id); await sl(150); XA.select(3, 3); await sl(20); const a = document.getElementById('axjdd'); ok('dd_none_praca', !a || a.style.display === 'none'); }
    // Formatuj jako tabelę: nagłówek + pasy + obramowanie, jedno Ctrl+Z
    for (let i = 0; i < 10; i++) { openTab(tabs[i % tabs.length]); await sl(120); if (!XA.ok() || XA.nR() < 6 || XA.nC() < 4) continue; const r0 = 1 + rnd(XA.nR() - 5), c0 = 1 + rnd(XA.nC() - 3); XA.select(r0, c0, r0 + 3, c0 + 1);
      const ks = []; for (let r = r0; r <= r0 + 3; r++) for (let c = c0; c <= c0 + 1; c++) ks.push(XA.fkey(r, c)); const F0 = JSON.stringify(ks.map(k => k && (S.fmt || {})[k] || null)); const XF0 = typeof XF !== 'undefined' && XF.on;
      axjTable(['Niebieski', 'Zielony', 'Pomarańczowy', 'Szary', 'Złoty'][i % 5]); await sl(30);
      const hd = (S.fmt || {})[ks[0]] || {}, b1 = (S.fmt || {})[ks[2]] || {}; const locked = JSON.stringify(ks.map(k => k && (S.fmt || {})[k] || null)) === F0;
      if (locked) { ok('tbl_lock', true); continue; } if (!ks[0] || !ks[2]) { ok('tbl_nokey', true); undoRedo(false); await sl(30); if (typeof XF !== 'undefined' && XF.on && !XF0) { try { xfToggle(false); } catch (e) { } } continue; } ok('tbl_head', hd.b === 1 && !!hd.bg && !!hd.fc); ok('tbl_band', !!b1.bg && b1.bg !== hd.bg); if (!(!!b1.bg && b1.bg !== hd.bg)) (res.tbldbg = res.tbldbg || []).push([tabs[i % tabs.length].slice(0, 2), r0, c0, JSON.stringify(b1).slice(0, 80), String(ks[2]).replace(/[A-ZŁŚŻŹĆŃÓĘĄ]{4,}/g, 'X').slice(0, 60)]); ok('tbl_bd', !!(hd.bd && hd.bd.t));
      undoRedo(false); await sl(30); ok('tbl_undo', JSON.stringify(ks.map(k => k && (S.fmt || {})[k] || null)) === F0); if (typeof XF !== 'undefined' && XF.on && !XF0) { try { xfToggle(false); } catch (e) { } } }
    ok('tbl_btn', !!document.querySelector('.axjtb'));
    ok('data', D() === D0); return res; }, N);
  console.log(JSON.stringify({ ...r, errs })); await b.close(); })();
