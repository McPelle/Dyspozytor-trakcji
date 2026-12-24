// 10.71: TE SAME linki (podgląd i edycja) działają też jako APLIKACJA z ikonki (Chrome „Zainstaluj”, telefon „Do ekranu”).
// Ikonka otwiera program BEZ „#…” – program sam wraca do linku, z którego go zainstalowano. Zmyślony pokój, bez prawdziwego Firebase.
// użycie: node pwa71.js <program.html> <dane.json>
const { chromium } = require('playwright'); const fs = require('fs');
(async () => { const [, , H, D] = process.argv; const b = await chromium.launch(); const out = { ok: 0, bad: [] }; const okk = (c, m) => c ? out.ok++ : out.bad.push(m);
  const A = await (await b.newContext()).newPage(); await A.route(/^https?:/, r => r.abort()); A.on('dialog', d => d.accept());
  await A.goto('file://' + H); await A.waitForTimeout(1500); await A.evaluate(k => { applyLoadedState(k); save(true); }, JSON.parse(fs.readFileSync(D, 'utf8'))); await A.reload(); await A.waitForTimeout(2500);
  const parts = await A.evaluate(() => { const o = {}, t = Date.now(); for (const [k, json] of Object.entries(liveParts())) o[k] = { json, t, by: 'TESTOWY', c: 'zmyslonycid' }; return o; }); await A.close();
  const VL = '#podglad=zmyslonypokoj1@test-zmyslona.firebaseio.com', EL = '#edycja=zmyslonypokoj1@test-zmyslona.firebaseio.com~zmyslonyklucz~zmyslonysekret';
  async function dev(own) { const ctx = await b.newContext({ viewport: { width: 1400, height: 850 } }); let st = false; await ctx.exposeBinding('__st', () => st);
    await ctx.addInitScript(() => { const o = window.matchMedia.bind(window); window.matchMedia = q => /display-mode:\s*standalone/.test(q) && window.__ST ? { matches: true, media: q, addListener() { }, removeListener() { }, addEventListener() { }, removeEventListener() { } } : o(q); });
    const p = await ctx.newPage(); p.on('dialog', d => d.accept()); const errs = []; p.on('pageerror', e => errs.push(String(e.message).slice(0, 120)));
    const rt = r => { const u = r.request().url();
      if (/zmyslonypokoj1/.test(u) && /parts|\.json/.test(u) && r.request().method() === 'GET') return r.fulfill({ status: 200, headers: { 'content-type': 'text/event-stream', 'cache-control': 'no-cache', 'access-control-allow-origin': '*' }, body: 'event: put\ndata: ' + JSON.stringify({ path: '/', data: parts }) + '\n\n' });
      if (/zmyslonypokoj1|googleapis|firebase/.test(u)) return r.fulfill({ status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: /signUp|accounts/.test(u) ? '{"idToken":"x","refreshToken":"y","expiresIn":"3600","localId":"z"}' : 'null' });
      return r.abort(); }; await p.route(/^https?:/, rt);
    if (own) { await p.goto('file://' + H); await p.waitForTimeout(1500); await p.evaluate(() => { save(true); }); }
    return { ctx, p, errs, rt }; }
  const state = p => p.evaluate(() => ({ mode: typeof LIVE !== 'undefined' && LIVE.mode, got: typeof LIVE !== 'undefined' && !!LIVE.got, room: typeof LIVE !== 'undefined' && LIVE.room, hash: location.hash.slice(0, 9) }));
  /* ikonka aplikacji = nowe okno, adres BEZ „#”, tryb standalone */
  const asApp = async (ctx, old) => { if (!ctx.__st) { ctx.__st = 1; await ctx.addInitScript(() => { window.__ST = true; }); } const errs = old.errs; await old.p.close(); const p = await ctx.newPage(); p.on('dialog', d => d.accept()); p.on('pageerror', e => errs.push(String(e.message).slice(0, 120))); await p.route(/^https?:/, old.rt); await p.goto('file://' + H); await p.waitForTimeout(9000); old.p = p; return p; };
  for (const own of [false, true]) {
    // PODGLĄD: link w przeglądarce → potem ikonka (bez #)
    let o = await dev(own), { ctx, p, errs } = o; await p.goto('file://' + H + VL); await p.reload(); await p.waitForTimeout(8000);
    let s = await state(p); okk(s.mode === 'view' && s.got, `podgląd w przeglądarce (${own ? 'z danymi' : 'czyste'}): ${JSON.stringify(s)}`);
    p = await asApp(ctx, o); s = await state(p); okk(s.mode === 'view' && s.got, `podgląd z IKONKI (${own ? 'z danymi' : 'czyste'}): ${JSON.stringify(s)}`);
    p = await asApp(ctx, o); s = await state(p); okk(s.mode === 'view' && s.got, `podgląd z ikonki 2. raz (${own ? 'z danymi' : 'czyste'}): ${JSON.stringify(s)}`);
    okk(!errs.length, 'błędy JS podgląd: ' + errs.join(' | ')); await ctx.close();
    // EDYCJA: link w przeglądarce → potem ikonka
    o = await dev(own); ({ ctx, p, errs } = o); await p.goto('file://' + H + EL); await p.reload(); await p.waitForTimeout(8000);
    s = await state(p); okk(s.room === 'zmyslonypokoj1', `edycja w przeglądarce (okno Dołącz) (${own ? 'z danymi' : 'czyste'}): ${JSON.stringify(s)}`);
    await p.evaluate(() => localStorage.setItem('pracaSA.live', JSON.stringify({ mode: 'edit', db: 'https://test-zmyslona.firebaseio.com', room: 'zmyslonypokoj1', key: 'zmyslonyklucz', sec: 'zmyslonysekret' }))); /* jak po kliknięciu „Dołącz” */
    p = await asApp(ctx, o); s = await state(p); s.join = await p.evaluate(() => !!document.querySelector('.modal-bg,.uiov')); okk(s.room === 'zmyslonypokoj1' && s.mode === 'edit' && !s.join, `edycja z IKONKI bez ponownego Dołącz (${own ? 'z danymi' : 'czyste'}): ${JSON.stringify(s)}`);
    okk(!errs.length, 'błędy JS edycja: ' + errs.join(' | ')); await ctx.close();
  }
  console.log(JSON.stringify(out)); await b.close(); })();
