// 10.76 (dyspozytor 27.12.2026): wiersze i kolumny jak w Excelu – Wysokość wiersza…, Szerokość kolumny…, Ukryj/Odkryj kolumny, menu nagłówka kolumny,
// przeciąganie przy kilku zaznaczonych. Każda operacja: wynik + Ctrl+Z wraca dokładnie do stanu sprzed + DANE (prace, sytuacja, pkph, fmt) nietknięte. użycie: node xh76.js <program.html> <dane.json> [powtórzeń]
const { chromium } = require('playwright'); const fs = require('fs');
(async () => { const N = +(process.argv[4] || 100); const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1600, height: 900 } }); await p.route(/^https?:/, r => r.abort()); const errs = []; p.on('pageerror', e => errs.push(String(e).slice(0, 200)));
  await p.goto('file://' + process.argv[2]); await p.waitForTimeout(1500); await p.evaluate(k => { applyLoadedState(k); save(true); }, JSON.parse(fs.readFileSync(process.argv[3], 'utf8'))); await p.reload(); await p.waitForTimeout(2500);
  const r = await p.evaluate(async (N) => {
    const sl = ms => new Promise(z => setTimeout(z, ms)); const res = {}; const ok = (k, v) => { res[k] = res[k] || [0, 0]; res[k][v ? 0 : 1]++; if (!v) (res.ex = res.ex || []).length < 8 && res.ex.push(k); };
    let seed = 11; const rnd = n => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed % n; };
    const data = () => JSON.stringify([S.prace, S.sy, S.pkph, S.fmt, S.rowHid]); const D0 = data();
    const st = () => JSON.stringify([S.settings.rowH || {}, S.settings.colW || {}, S.ssW || {}, S.settings.ukryte || [], S.settings.ssHid || {}]);
    const prompt = v => { uiPrompt = async () => v; };
    const tabs = ['p:' + S.prace[0].id, ...(S.prace[1] ? ['p:' + S.prace[1].id] : []), 'k:2026-12', ...sheetTabs().filter(t => /^(y:|l:|f:)/.test(t.key)).slice(0, 3).map(t => t.key)];
    const oP = uiPrompt;
    for (let it = 0; it < N; it++) { const tk = tabs[it % tabs.length]; openTab(tk); await sl(120); if (!XA.ok()) { ok('tab_ok', false); continue; }
      const nR = XA.nR(), nC = XA.nC(); if (nR < 4 || nC < 4) continue; const sh = XA.sh();
      // 1. Wysokość wiersza… dla 1–4 całych wierszy
      { const r0 = rnd(nR - 4), n = 1 + rnd(4); XA.select(r0, 0, r0 + n - 1, nC - 1); const s0 = st(); const pt = [9, 12, 15, 22.5, 30, 45][rnd(6)]; prompt(String(pt).replace('.', ',')); await axhRowHeightDlg(); await sl(30);
        const tr = axhTr(r0); const hpx = tr ? Math.round(tr.getBoundingClientRect().height) : -1; const want = Math.round(pt * 4 / 3);
        ok('rowH_' + (sh ? 'sh' : 'pr'), Math.abs(hpx - want) <= 2 || hpx > want); /* treść wyższa niż wpis – wiersz nie ucina (jak autodopasowanie) */
        const ids = axhRowIds(); const H = (S.settings.rowH || {})[curTabKey()] || {}; ok('rowH_all', ids.every(id => H[id] === Math.max(6, want)));
        undoRedo(false); await sl(20); ok('rowH_undo', st() === s0); }
      // 2. Szerokość kolumny… dla 1–3 kolumn (bez pierwszej)
      { const c0 = 1 + rnd(nC - 4), n = 1 + rnd(3); XA.select(0, c0, nR - 1, c0 + n - 1); const s0 = st(); const ch = [4, 8.43, 12, 20][rnd(4)]; prompt(String(ch).replace('.', ',')); await axhColWidthDlg(); await sl(30);
        const w = Math.round(ch * 7 + 5); const g = +(S.settings.gfs || 1);
        const good = [...Array(n).keys()].every(i => { const col = XA.col(c0 + i); if (!col) return true; if (sh) return ((S.ssW || {})[ssKind(sh)] || {})[col.k] === Math.max(30, w); return (S.settings.colW || {})[col.date ? 'date' : col.k] === Math.round(Math.max(28, w) / g); });
        ok('colW_' + (sh ? 'sh' : 'pr'), good); undoRedo(false); await sl(20); ok('colW_undo', st() === s0); }
      // 3. Ukryj kolumny → Odkryj (zaznaczenie po obu stronach) → stan jak przed; Ctrl+Z
      { const c0 = 1 + rnd(nC - 4); XA.select(0, c0, nR - 1, c0); const col = XA.col(c0); const s0 = st(); const nc0 = XA.nC(); axhHideCols(true); await sl(30);
        const can = sh ? true : !(col.date || col.k === 'ob' || col.k === 'nr');
        if (can) { ok('hide_' + (sh ? 'sh' : 'pr'), XA.nC() === nc0 - 1 && !XA.sh() === !sh); XA.select(0, Math.max(0, c0 - 1), nR - 1, Math.min(XA.nC() - 1, c0)); axhHideCols(false); await sl(30); ok('unhide', XA.nC() === nc0 && st() === s0);
          XA.select(0, c0, nR - 1, c0); axhHideCols(true); await sl(20); undoRedo(false); await sl(20); ok('hide_undo', st() === s0 && XA.nC() === nc0); }
        else ok('hide_block', st() === s0 && XA.nC() === nc0); }
      // 4. menu nagłówka kolumny: pozycje + zaznaczenie kolumny + menu komórki z nowymi pozycjami i starymi
      { const ci = 1 + rnd(nC - 2); const th = document.querySelector((sh ? '#sheethost' : '#gridwrap') + ` thead th[data-hc="${ci}"]`);
        if (th) { const b0 = th.getBoundingClientRect(); th.dispatchEvent(new MouseEvent('contextmenu', { bubbles: true, cancelable: true, clientX: b0.left + 5, clientY: b0.top + 5 })); await sl(30);
          const T = [...document.querySelectorAll('.ctx *')].map(e => e.textContent).join('|'); const need = ['Wytnij', 'Kopiuj', 'Wklej', 'Wklej specjalnie', 'Wyczyść zawartość', 'Formatuj komórki', 'Szerokość kolumny', 'Autodopasowanie szerokości kolumny', 'Ukryj', 'Odkryj'];
          ok('hdrmenu_' + (sh ? 'sh' : 'pr'), need.every(x => T.includes(x)) && (sh ? T.includes('Sortuj') : T.includes('autofiltr')));
          const R = XA.rect(); ok('hdrsel', R.r0 === 0 && R.r1 === XA.nR() - 1 && R.c0 === ci && R.c1 === ci); document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true })); if (typeof hideContext === 'function') hideContext(); document.querySelectorAll('.ctx').forEach(e => e.parentNode && e.parentNode.removeChild(e)); }
        const L = xaCellItems(10, 10).map(x => x && x.t || ''); ok('cellmenu', ['Wysokość wiersza', 'Szerokość kolumny', 'Ukryj kolumny', 'Odkryj kolumny', 'Ukryj wiersze', 'Wytnij', 'Kopiuj', 'Wklej specjalnie', 'Formatuj komórki', 'Wyczyść zawartość'].every(x => L.some(t => t.includes(x)))); }
      // 5. Autodopasowanie wysokości (po ustawieniu) – wraca do automatycznej
      { const r0 = rnd(nR - 2); XA.select(r0, 0, r0 + 1, nC - 1); prompt('40'); await axhRowHeightDlg(); axhRowAuto(); await sl(20); const ids = axhRowIds(); const H = (S.settings.rowH || {})[curTabKey()] || {}; ok('rowAuto', ids.every(id => !(id in H))); undoRedo(false); undoRedo(false); }
    }
    uiPrompt = oP; res.data = data() === D0; res.left = st(); return res; }, N);
  r.errs = errs; console.log(JSON.stringify(r)); await b.close(); })();
