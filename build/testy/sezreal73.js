// 10.73: prawdziwy plan obiegów sezonu (plik tylko lokalnie, nie w repo): służby rozpisane jak u dyspozytora, wpisy z klawiatury, sprawdzany każdy wiersz.
// node real.js <program.html> <dane.json> <obiegi.json>
const { chromium } = require('playwright'); const fs = require('fs');
(async () => { const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1600, height: 900 } }); await p.route(/^https?:/, r => r.abort());
  const errs = []; p.on('pageerror', e => errs.push(String(e).slice(0, 150)));
  await p.goto('file://' + process.argv[2]); await p.waitForTimeout(1500); await p.evaluate(k => { applyLoadedState(k); save(true); }, JSON.parse(fs.readFileSync(process.argv[3], 'utf8'))); await p.reload(); await p.waitForTimeout(3000);
  const esc = async () => { for (let j = 0; j < 3 && await p.evaluate(() => !!document.querySelector('.modal-bg')); j++) { await p.keyboard.press('Escape'); await p.waitForTimeout(300); } };
  await esc();
  const OB = JSON.parse(fs.readFileSync(process.argv[4], 'utf8'));
  const res = { prace: [], ok: 0, bad: [], nocki: 0, dniowki: 0, laczone: 0 };
  for (const sheet of Object.keys(OB).filter(k => Object.keys(OB[k]).length >= 5)) {
    const info = await p.evaluate(([obs, sheet]) => {
      let n = 0; const U = () => 'tr' + (++n).toString(36) + Math.random().toString(36).slice(2, 6);
      const tm = s => { const m = /^(\d\d):(\d\d)/.exec(s || ''); return m ? +m[1] * 60 + +m[2] : null; };
      let sl = 600; const svc = {}; const obiegi = [];
      for (const [k, rows0] of Object.entries(obs)) {
        const rows = rows0.map(r => ({ uid: U(), rodz: r.rodz, nr: r.nr, linia: '', kurs: r.kurs, od: r.od, odj: r.odj, do: r.do, prz: r.prz, km: r.km, vmax: '120', seria: r.seria, ile: '1', uwagi: '', vf: '2027-06-14', vt: '2027-08-29', nx: '', vd: '', sl: '', m1: '', m2: '', uw: '', carry: false }));
        const sp = rows.map(r => rowSpan(r)); const shifts = []; let cur = [], st = null, end = null;
        rows.forEach((r, i) => { const s = sp[i]; if (!s) { if (cur.length) cur.push(i); return; } if (cur.length && (s[0] - end >= 240 || s[1] - st > 660 || s[0] < st)) { shifts.push(cur); cur = []; } if (!cur.length) { st = s[0]; end = s[1]; } cur.push(i); end = Math.max(end, s[1]); });
        if (cur.length) shifts.push(cur);
        const ids = shifts.map(() => String(sl++));
        const first = shifts[0], last = shifts[shifts.length - 1];
        const fA = sp[first[0]] && sp[first[0]][0], lB = Math.max(...last.map(i => sp[i] ? sp[i][1] : 0));
        const night = shifts.length >= 3 && fA != null && fA < 7 * 60 && lB > 23 * 60;
        if (night) ids[ids.length - 1] = ids[0];
        shifts.forEach((S1, j) => S1.forEach(i => { rows[i].sl = ids[j]; }));
        for (let j = 0; j + 1 < shifts.length; j++) { const a = shifts[j][shifts[j].length - 1], c = shifts[j + 1][0]; const g = sp[c] && sp[a] ? sp[c][0] - sp[a][1] : 999; if (g < 60 && ids[j] !== ids[j + 1]) rows[a].sl = ids[j] + ' / ' + ids[j + 1]; }
        shifts.forEach((S1, j) => { const id = ids[j]; (svc[id] ||= { night: night && (j === 0 || j === shifts.length - 1), parts: { top: [], bot: [] }, all: [] }); const part = night && j === shifts.length - 1 ? 'bot' : 'top'; S1.forEach(i => { svc[id].parts[part].push(rows[i].uid); svc[id].all.push(rows[i].uid); }); });
        for (let j = 0; j + 1 < shifts.length; j++) { const a = shifts[j][shifts[j].length - 1]; if (!/\//.test(rows[a].sl)) continue; const id2 = ids[j + 1]; const part = night && j + 1 === shifts.length - 1 ? 'bot' : 'top'; if (!svc[id2].all.includes(rows[a].uid)) { svc[id2].all.push(rows[a].uid); svc[id2].parts[part].push(rows[a].uid); } }
        obiegi.push({ id: U(), k: k, rows });
      }
      for (const [id, v] of Object.entries(svc)) { const by = {}; for (const ob of obiegi) for (const r of ob.rows) by[r.uid] = r; const L = v.all.map(u => [u, rowSpan(by[u])]).filter(x => x[1]).sort((x, y) => x[1][0] - y[1][0]); let gap = 0; for (let i = 1; i < L.length; i++) gap = Math.max(gap, L[i][1][0] - Math.max(...L.slice(0, i).map(x => x[1][1])));
        const night = gap >= 300 && L.length && Math.max(...L.map(x => x[1][1])) - L[0][1][0] > 690; /* dwie części: przerwa ≥ 5 h i razem ponad ~12 h (z przygotowaniem i zdaniem) */ v.night = night; if (night) { let gi = 1, gb = -1, e = L[0][1][1]; for (let i = 1; i < L.length; i++) { const g = L[i][1][0] - e; if (g > gb) { gb = g; gi = i; } e = Math.max(e, L[i][1][1]); } v.parts = { top: L.slice(0, gi).map(x => x[0]), bot: L.slice(gi).map(x => x[0]) }; } /* podział w miejscu najdłuższej przerwy */ else v.parts = { top: v.all.slice(), bot: [] }; }
      const pr = { id: 'tstreal' + sheet.length, name: 'LIPIEC 2027 w (D) TEST ' + sheet, from: '2027-07-01', to: '2027-07-31', cal: 'D', source: 'test', created: Date.now(), obiegi, cells: {} };
      S.prace.push(pr); S.cur = pr.id; save(true); showView('grid'); openTab('p:' + pr.id);
      const rowsBy = {}; for (const ob of obiegi) for (const r of ob.rows) rowsBy[r.uid] = { sl: r.sl, a: r.odj };
      return { pid: pr.id, svc, rowsBy };
    }, [OB[sheet], sheet]);
    await p.waitForTimeout(1500); await esc();
    const { pid, svc, rowsBy } = info; res.prace.push(sheet + ': ' + Object.keys(svc).length + ' służb');
    const snap = () => p.evaluate(pid => { const o = {}; for (const ob of S.prace.find(x => x.id === pid).obiegi) for (const r of ob.rows) o[r.uid] = r.m1 || ''; return o; }, pid);
    const reset = () => p.evaluate(pid => { for (const ob of S.prace.find(x => x.id === pid).obiegi) for (const r of ob.rows) { r.m1 = ''; r.m2 = ''; } save(true); renderAll(); }, pid);
    const type = async (uid, txt) => { await esc(); const ok1 = await p.evaluate(uid => { const ri = G.rows.findIndex(x => !x.sum && x.r && x.r.uid === uid); if (ri < 0) return false; setSel(ri, G.cols.findIndex(c => c.k === 'm1')); paintSel(); $('#gridwrap').focus(); return true; }, uid); if (!ok1) return false; await p.keyboard.type(txt); await p.keyboard.press('Enter'); await p.waitForTimeout(300); return true; };
    const dlg = () => p.evaluate(() => { const d = document.querySelector('.uiov'); return d ? d.textContent.slice(0, 60) : ''; });
    const ids = r => rowsBy[r].sl.split('/').map(x => x.trim());
    const put = (exp, u, s, v) => { const L = ids(u); if (L.length === 1) { exp[u] = v; return; } const c = (exp[u] || '').split('/').map(x => x.trim()); while (c.length < L.length) c.push(''); c[L.indexOf(s)] = v; exp[u] = c.join(' / '); };
    const SUF = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'; let q = 0; const nm = () => 'TESTOWY' + SUF[Math.floor(q / 26) % 26] + SUF[(q++) % 26];
    const tm = s => { const m = /^(\d\d):(\d\d)/.exec(s || ''); return m ? m[1] + ':' + m[2] : '?'; };
    for (const [s, v] of Object.entries(svc)) {
      if (v.night) res.nocki++; else res.dniowki++;
      if (v.all.some(u => ids(u).length > 1)) res.laczone++;
      const single = arr => arr.filter(u => ids(u).length === 1);
      // 1) wpis w części wieczornej nocki / w dniówce
      await reset(); let exp = await snap(); const X = nm();
      const tgt = v.night ? single(v.parts.bot) : single(v.all); if (!tgt.length) continue;
      await type(tgt[tgt.length - 1], X); let d = await dlg(); if (d) { res.bad.push(s + ': pytanie przy ' + (v.night ? 'wieczorze' : 'dniówce') + ' ' + d.slice(0, 30)); await p.keyboard.press('Escape'); await p.waitForTimeout(300); }
      for (const u of (v.night ? v.parts.bot : v.all)) put(exp, u, s, X);
      let now = await snap(); let diff = Object.keys(now).filter(u => now[u] !== exp[u]);
      if (diff.length) res.bad.push(s + (v.night ? ' nocka wieczór' : ' dniówka') + ': ' + diff.length + ' wierszy inaczej (np. ' + diff.slice(0, 2).map(u => rowsBy[u].sl + ' ' + tm(rowsBy[u].a) + ' jest=' + JSON.stringify(now[u]) + ' ma=' + JSON.stringify(exp[u])).join(', ') + ')'); else res.ok++;
      // 2) nocka: wpis rano → pytanie; NIE → wieczór pusty
      if (v.night) { await reset(); exp = await snap(); const Y = nm(); const t2 = single(v.parts.top); if (!t2.length) continue;
        await type(t2[0], Y); d = await dlg(); if (!/DRUGĄ NOCKĘ/.test(d)) res.bad.push(s + ': brak pytania o drugą nockę (rano ' + tm(rowsBy[v.parts.top[0]].a) + ', wieczór do ' + tm(rowsBy[v.parts.bot[v.parts.bot.length - 1]].a) + ')'); else { await p.locator('.uiov button', { hasText: /^NIE/ }).first().click(); await p.waitForTimeout(300); }
        for (const u of v.parts.top) put(exp, u, s, Y); now = await snap(); diff = Object.keys(now).filter(u => now[u] !== exp[u]);
        if (diff.length) res.bad.push(s + ' nocka rano: ' + diff.length + ' wierszy inaczej ' + diff.slice(0, 2).map(u => rowsBy[u].sl + ' ' + tm(rowsBy[u].a) + ' jest=' + JSON.stringify(now[u]) + ' ma=' + JSON.stringify(exp[u])).join(', ')); else res.ok++; }
    }
    await p.evaluate(pid => { S.prace = S.prace.filter(x => x.id !== pid); save(true); }, pid);
  }
  res.nbad = res.bad.length; res.bad = res.bad.slice(0, 25); res.errs = errs.slice(0, 5); console.log(JSON.stringify(res)); await b.close(); })();
