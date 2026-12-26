// 10.74: plany sezonu (lokalnie): (1) trzecia nocka z rzędu – „Sprawdź plan”, (2) przejście służb do przodu – pytanie przy wpisie.
// node sezprz74.js <program.html> <dane.json> <obiegi.json>
const { chromium } = require('playwright'); const fs = require('fs');
(async () => { const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1600, height: 900 } }); await p.route(/^https?:/, r => r.abort());
  const errs = []; p.on('pageerror', e => errs.push(String(e).slice(0, 150)));
  await p.goto('file://' + process.argv[2]); await p.waitForTimeout(1500); await p.evaluate(k => { applyLoadedState(k); save(true); }, JSON.parse(fs.readFileSync(process.argv[3], 'utf8'))); await p.reload(); await p.waitForTimeout(3000);
  const esc = async () => { for (let j = 0; j < 3 && await p.evaluate(() => !!document.querySelector('.modal-bg')); j++) { await p.keyboard.press('Escape'); await p.waitForTimeout(300); } };
  await esc();
  const OB = JSON.parse(fs.readFileSync(process.argv[4], 'utf8'));
  const res = { prace: [], n3ok: 0, n3nocki: 0, rotok: 0, rotpary: 0, bad: [] };
  for (const sheet of Object.keys(OB).filter(k => Object.keys(OB[k]).length >= 5)) {
    const info = await p.evaluate(([obs, sheet, DBG]) => {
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
        const night = gap >= 300 && L.length && Math.max(...L.map(x => x[1][1])) - L[0][1][0] > 690 && (L[0][1][0] - 30 < 301 || Math.max(...L.map(x => x[1][1])) + 15 > 1379); /* dwie części: przerwa ≥ 5 h, razem ponad ~12 h (z przygotowaniem i zdaniem) ORAZ praca przed 05:01 albo po 22:59 (zasada nocki od 10.73: zwykła dniówka z długą przerwą, np. 06:15–20:05, zostaje jedną służbą) */ v.night = night; if (night) { let gi = 1, gb = -1, e = L[0][1][1]; for (let i = 1; i < L.length; i++) { const g = L[i][1][0] - e; if (g > gb) { gb = g; gi = i; } e = Math.max(e, L[i][1][1]); } v.parts = { top: L.slice(0, gi).map(x => x[0]), bot: L.slice(gi).map(x => x[0]) }; } /* podział w miejscu najdłuższej przerwy */ else v.parts = { top: v.all.slice(), bot: [] }; }
      const pr = { id: 'tstreal' + sheet.length, name: 'LIPIEC 2027 w (D) TEST ' + sheet, from: '2027-07-01', to: '2027-07-31', cal: 'D', source: 'test', created: Date.now(), obiegi, cells: {} };
      const prD = { id: 'tstD' + sheet.length, name: 'TEST 2027 w (D) ' + sheet, from: '2027-07-01', to: '2027-07-31', cal: 'D', source: 'test', created: Date.now(), obiegi, cells: {} };
      const prC = { id: 'tstC' + sheet.length, name: 'TEST 2027 w (C) ' + sheet, from: '2027-07-01', to: '2027-07-31', cal: 'C', source: 'test', created: Date.now() + 1, obiegi: JSON.parse(JSON.stringify(obiegi)), cells: {} };
      S.prace.push(prD, prC); S.settings.chkPlan = true; S.cur = prD.id; save(true);
      const out = { bad: [], n3ok: 0, n3nocki: 0, rotok: 0, rotpary: 0 };
      const rowsOf = (pr, s) => { const L = []; for (const ob of pr.obiegi) for (const r of ob.rows) { const ids = String(r.sl).split('/').map(x => x.trim()); if (ids.includes(s)) L.push([r, ids]); } return L; };
      const setX = (pr, s, X) => { for (const [r, ids] of rowsOf(pr, s)) { if (ids.length === 1) r.m1 = X; else { const c = String(r.m1 || '').split('/').map(x => x.trim()); while (c.length < ids.length) c.push(''); c[ids.indexOf(s)] = X; r.m1 = c.join(' / '); } } };
      const clr = () => { for (const pr of [prD, prC]) for (const ob of pr.obiegi) for (const r of ob.rows) { r.m1 = ''; r.m2 = ''; } };
      const runs = (pr, s, d) => rowsOf(pr, s).some(([r]) => !r.strike && runsOn(r, d));
      // 1) trzecia nocka z rzędu (Sprawdź plan): nocka w Pracy D codziennie -> od 3. kolejnej nocy; dniówka -> nigdy
      for (const [s, v] of Object.entries(svc)) {
        clr(); setX(prD, s, 'TSTNOC'); const dates = pracaDates(prD); const N = new Set(dates.filter(d => ageDayOwner()(prD, d) && runs(prD, s, d)));
        const st0 = S.settings || {}; const part = v.night ? v.parts.bot : v.all; const byU = {}; for (const ob of prD.obiegi) for (const r of ob.rows) byU[r.uid] = r;
        const isN = d => { let a = null, b = null; for (const u of part) { const r = byU[u]; if (!r || r.strike || !runsOn(r, d)) continue; const m1 = /^(\d\d):(\d\d)/.exec(r.odj || ''), m2 = /^(\d\d):(\d\d)/.exec(r.prz || ''); if (!m1 || !m2) continue; let x = +m1[1] * 60 + +m1[2], y = +m2[1] * 60 + +m2[2]; if (y < x) y += 1440; if (a != null && x < a - 600) { x += 1440; y += 1440; } if (a == null || x < a) a = x; if (b == null || y > b) b = y; } if (a == null) return null; return a - (+st0.przyg || 0) < 301 || b + (+st0.zdanie || 0) > 1379; }; /* wzorzec liczony z godzin planu: nocka = start przed 05:01 albo koniec po 22:59 (z przygotowaniem i zdaniem) */
        const NN = new Set([...N].filter(d => v.night ? v.parts.bot.some(u => byU[u] && !byU[u].strike && runsOn(byU[u], d)) : isN(d))); /* nocka = dzień, w którym jedzie jej część wieczorna */ /* nocka dwuczęściowa (wieczór + rano następnego dnia) = zawsze nocka */ const exp = [...NN].filter(d => NN.has(addDays(d, -1)) && NN.has(addDays(d, -2))).sort(); v.n3 = NN.size > 0;
        const got = ((cpCheck(prD, dates).n3 || []).find(x => x.X === 'TSTNOC') || { days: [] }).days.slice().sort();
        if (v.n3) out.n3nocki++;
        if (JSON.stringify(exp) === JSON.stringify(got)) out.n3ok++; else out.bad.push(`n3 ${s} ${v.night ? 'nocka' : 'dniówka'}: ma ${exp.length} dni, jest ${got.length} (${got.slice(0, 3).join(',')})` + (DBG ? ' ' + JSON.stringify(rowsOf(prD, s).map(([r, ids]) => [r.sl, r.odj, r.prz, r.m1, (rowSpan(r, '2027-07-07') || []).join('-')])) + ' pairs=' + JSON.stringify(rowsOf(prD, s).map(([r]) => ageRowPairs(r))) + ' part=' + JSON.stringify((() => { const m = ageSlIndex()(prD); const pt = agePart(prD, s, m.get(s), 'TSTNOC'); return [pt.rows.length, pt.night, pracaDates(prD).slice(0, 8).map(d => [d.slice(8), ageDayOwner()(prD, d), ageStart(pt.rows, d)])]; })()) + ' W=' + JSON.stringify([...ageWork('TSTNOC', new Set(), ageSlIndex(), ageDayOwner())].slice(0, 6)) + ' split=' + JSON.stringify((() => { const q = agsSplit(prD, s); return q ? { top: q.top.size, bot: q.bot.size } : null; })()) + ' przyg=' + (S.settings || {}).przyg + ' zd=' + (S.settings || {}).zdanie : ''));
      }
      return { svc, out, ids: [prD.id, prC.id] };
    }, [OB[sheet], sheet, !!process.env.DBG]);
    const { svc, out, ids } = info; res.prace.push(sheet + ': ' + Object.keys(svc).length + ' służb'); res.n3ok += out.n3ok; res.n3nocki += out.n3nocki; res.bad.push(...out.bad);
    // 2) przejście służb do przodu (pytanie przy wpisie, gdy włączone): D = dni robocze, C = weekend; inna godzina startu -> pytanie, ta sama służba -> brak
    if (process.env.DBG) { res.bad.push(...[]); }
    const rot = await p.evaluate(async ([svc, ids]) => {
      const prD = S.prace.find(x => x.id === ids[0]), prC = S.prace.find(x => x.id === ids[1]); const o = { ok: 0, pary: 0, bad: [] };
      const rowsOf = (pr, s) => { const L = []; for (const ob of pr.obiegi) for (const r of ob.rows) { const q = String(r.sl).split('/').map(x => x.trim()); if (q.length === 1 && q[0] === s) L.push(r); } return L; };
      const st = s => { const L = rowsOf(prD, s).map(r => /^(\d\d):(\d\d)/.exec(r.odj || '')).filter(Boolean).map(m => +m[1] * 60 + +m[2]); return L.length ? Math.min(...L) : null; };
      const rowsAll = (pr, s) => { const L = []; for (const ob of pr.obiegi) for (const r of ob.rows) if (String(r.sl).split('/').map(x => x.trim()).includes(s)) L.push(r); return L; };
      const stD = (pr, s, d) => { const L = rowsAll(pr, s).filter(r => !r.strike && runsOn(r, d)).map(r => /^(\d\d):(\d\d)/.exec(r.odj || '')).filter(Boolean).map(m => +m[1] * 60 + +m[2]); return L.length ? Math.min(...L) : null; };
      const D = Object.entries(svc).filter(([s, v]) => !v.night && !ageSlNight(prD, s, '2027-07-05') && rowsOf(prD, s).length && st(s) != null).map(([s]) => s);
      const msgs = []; const oU = uiChoice; uiChoice = async m => { msgs.push(m); return 'yes'; }; S.settings.ageAsk = true;
      let k = 0;
      for (let i = 0; i < D.length && k < 60; i++) { const A = D[i], B = D[(i * 7 + 3) % D.length]; const same = A === B; if (!same && Math.abs(st(A) - st(B)) < 60) continue; k++; o.pary++;
        for (const pr of [prD, prC]) for (const ob of pr.obiegi) for (const r of ob.rows) { r.m1 = ''; r.m2 = ''; }
        rowsOf(prD, A).forEach(r => { r.m1 = 'TSTROT'; }); S.cur = prC.id; msgs.length = 0;
        applyChanges(rowsOf(prC, B).map(r => ({ u: r.uid, f: 'm1', v: 'TSTROT' })), 'test'); await new Promise(r => setTimeout(r, 30));
        const q = msgs.some(m => /wcześniej niż dzień wcześniej/.test(m));
        /* wzorzec z godzin planu, dzień po dniu: D = dni robocze (Praca D), C = weekend/święta (Praca C); pytanie, gdy następnego dnia start wcześniej */
        const own = ageDayOwner(); const tA = d => own(prD, d) ? stD(prD, A, d) : null, tB = d => own(prC, d) ? stD(prC, B, d) : null; let want = false;
        for (const d of pracaDates(prC)) { const b2 = tB(d); if (b2 == null) continue; const y = tA(addDays(d, -1)), t = tA(addDays(d, 1)); if ((y != null && b2 < y) || (t != null && t < b2)) want = true; }
        if (q === want) o.ok++; else o.bad.push(`przejście ${A}→${B} (${st(A)}/${st(B)} min): pytanie ${q ? 'jest' : 'brak'}, ma ${want ? 'być' : 'brak'} msg=${(msgs.find(m => /wcześniej/.test(m)) || '').slice(40, 200)} daysB=${pracaDates(prC).filter(d => tB(d) != null).join(',')} splitA=${!!agsSplit(prD, A)} splitB=${!!agsSplit(prC, B)} nB=${ageSlNight(prC, B, '2027-07-03')} runsB=${rowsOf(prC, B).some(r => runsOn(r, '2027-07-03'))} rowsB=${JSON.stringify(rowsOf(prC, B).map(r => [r.odj, r.prz]))}`);
      }
      uiChoice = oU; S.settings.ageAsk = false; return o; }, [svc, ids]);
    await p.waitForTimeout(300);
    res.rotok += rot.ok; res.rotpary += rot.pary; res.bad.push(...rot.bad);
    await p.evaluate(ids => { S.prace = S.prace.filter(x => !ids.includes(x.id)); save(true); }, ids);
  }
  res.nbad = res.bad.length; res.bad = res.bad.slice(0, 25); res.errs = errs.slice(0, 5); console.log(JSON.stringify(res)); await b.close(); })();