// 10.81 (dyspozytor, IMG_8273): kółko myszy w PODGLĄDZIE przewija jak w edycji – Praca, Sytuacja, Paliwo, Liczniki, PK+PH; pionowo i z Shift w bok; także po zmianie na żywo.
// użycie: node pv81.js <program.html> <dane.json>
process.on('unhandledRejection', e => { console.log(JSON.stringify({ crash: [0, 1], ex: ['crash:' + String(e && e.message || e).split('\n')[0].slice(0, 200)] })); process.exit(1); }); /* awaria testu = XX w JSON, nie wywrotka Node */
const { chromium } = require('playwright'); const fs = require('fs');
(async () => { const [, , HTML, DATA] = process.argv; const b = await chromium.launch(); const ctx = await b.newContext({ viewport: { width: 1500, height: 880 } });
  const A = await ctx.newPage(); await A.route(/^https?:/, r => r.abort()); A.on('dialog', d => d.accept());
  await A.goto('file://' + HTML); await A.waitForTimeout(1500); await A.evaluate(k => { applyLoadedState(k); save(true); }, JSON.parse(fs.readFileSync(DATA, 'utf8'))); await A.reload(); await A.waitForTimeout(2500);
  const parts = await A.evaluate(() => { const o = {}, t = Date.now(); for (const [k, json] of Object.entries(liveParts())) o[k] = { json, t, by: 'TESTOWY', c: 'zmyslonycid' }; return o; });
  const ctx2 = await b.newContext({ viewport: { width: 1500, height: 880 } }); const V = await ctx2.newPage(); V.on('dialog', d => d.accept());
  await V.route(/^https?:/, r => { const u = r.request().url(); if (/zmyslonypokoj1/.test(u) && /parts|\.json/.test(u)) return r.fulfill({ status: 200, headers: { 'content-type': 'text/event-stream', 'cache-control': 'no-cache', 'access-control-allow-origin': '*' }, body: 'event: put\ndata: ' + JSON.stringify({ path: '/', data: parts }) + '\n\n' }); if (/zmyslonypokoj1/.test(u)) return r.fulfill({ status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: 'null' }); return r.abort(); });
  await V.goto('file://' + HTML + '#podglad=zmyslonypokoj1@test-zmyslona.firebaseio.com'); await V.waitForTimeout(9000);
  const out = {};
  for (const [nm, P] of [['edycja', A], ['podglad', V]]) {
    for (let q = 0; q < 4; q++) await P.keyboard.press('Escape');
    for (const tab of ['p', 'y', 'f', 'k', 'l']) {
      const k = await P.evaluate(async tab => { const k = tab === 'p' ? 'p:' + S.prace[0].id : (sheetTabs().filter(t => new RegExp('^' + tab + '(:|$)').test(t.key)).map(t => t.key).sort().pop() || ''); if (!k) return null; openTab(k); await new Promise(r => setTimeout(r, 1500)); return k; }, tab);
      const sc = () => P.evaluate(() => { const els = [...document.querySelectorAll('#gridwrap, .gridwrap, #sheethost, #main, .viewport, body, html')].filter(e => e.offsetParent !== null || e === document.body || e === document.documentElement); return els.map(e => (e.id || e.className.toString().slice(0, 20)) + ':' + Math.round(e.scrollTop) + '/' + Math.round(e.scrollLeft) + '/' + (e.scrollHeight - e.clientHeight) + '/' + (e.scrollWidth - e.clientWidth)).join(' '); });
      await P.mouse.move(700, 500); const s0 = await sc(); await P.mouse.wheel(0, 400); await P.waitForTimeout(400); const s1 = await sc(); await P.keyboard.down('Shift'); await P.mouse.wheel(0, 400); await P.keyboard.up('Shift'); await P.waitForTimeout(400); const s2 = await sc();
      const top = await P.evaluate(() => { const e = document.elementFromPoint(700, 500); return e ? e.tagName + '.' + String(e.className).slice(0, 40) + ' < ' + (e.closest('[id]') || {}).id : null; });
      let s3 = null, s4 = null; if (nm === 'podglad') { /* zmiana przychodzi na żywo (inny dyspozytor) – potem kółko dalej działa */ await V.evaluate(() => { const r = LIVE.remote || {}; const k = Object.keys(r).find(x => /sytu|prace|p_/.test(x)) || Object.keys(r)[0]; if (k) { r[k] = { ...r[k], t: Date.now() }; } liveApply(); }); await V.waitForTimeout(1500); s3 = await sc(); await P.mouse.move(700, 500); await P.mouse.wheel(0, 300); await P.waitForTimeout(400); s4 = await sc(); }
      out[nm + '_' + tab] = { s0, s1, s2, s3, s4, top };
    }
  }
  const R = {}; const ok = (k, v, i) => { R[k] = R[k] || [0, 0]; R[k][v ? 0 : 1]++; if (!v) (R.ex = R.ex || []).length < 10 && R.ex.push(k + ':' + String(i || '').slice(0, 120)); };
  const top = s => { const m = String(s || '').match(/gridwrap[^:]*:(\d+)\/(\d+)\/(\d+)\/(\d+)/); return m ? m.slice(1).map(Number) : null; };
  for (const [k, o] of Object.entries(out)) { if (!o.s0) continue; const a = top(o.s0), b1 = top(o.s1), c = top(o.s2); if (!a) { ok('found_' + k, false, o.s0); continue; }
    ok('wheel_down', a[2] < 50 || b1[0] > a[0], k + ' ' + o.s0 + ' → ' + o.s1); ok('wheel_shift', a[3] < 50 || c[1] > b1[1], k + ' ' + o.s1 + ' → ' + o.s2);
    if (o.s3) { const d = top(o.s3), e = top(o.s4); ok('kept_after_live', d && d[0] === c[0], k); ok('wheel_after_live', e && (a[2] < 400 || e[0] > d[0]), k + ' ' + o.s3 + ' → ' + o.s4); } }
  console.log(JSON.stringify(R)); await b.close(); })();
