// Samouczek musi opisywać każdy przycisk, który widzi użytkownik (górne menu, paski zakładek, menu „⋯ Więcej”).
// Jeżeli dodamy coś nowego, a nie dopiszemy tego do samouczka – ten test zatrzyma wydanie.
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); const pg = await b.newPage({ viewport: { width: 1366, height: 768 } }); const errs = [];
  pg.on('pageerror', e => errs.push(e.message));
  await pg.route(/open-meteo|firebase|github|wiki|overpass/, r => r.abort());
  await pg.goto('file://' + (process.argv[2] || (__dirname + '/' + (process.env.F || 'dev.html')))); await pg.waitForTimeout(2000);
  const N = s => String(s).toLowerCase().replace(/<[^>]+>/g, ' ').normalize('NFC').replace(/[^a-ząćęłńóśźż0-9+ ]/g, ' ').replace(/\s+/g, ' ').trim();
  const tutText = N(await pg.evaluate(() => TUT.map(c => [c.t, c.kw, ...(c.s || []), c.tip || ''].join(' ')).join(' ')));
  const labels = new Map(); // etykieta -> gdzie
  const grab = async where => {
    const L = await pg.evaluate(() => [...document.querySelectorAll('button, .btn, .ctx .it')]
      .filter(e => e.offsetParent !== null).map(e => (e.querySelector('.t') || e).innerText.split('\n')[0]));
    for (const l of L) { const n = N(l); if (n && n.length > 2 && !/^\d+( \d+)*$/.test(n)) if (!labels.has(n)) labels.set(n, where); }
  };
  // tryb prosty (domyślny dla starszych osób) i wszystkie zakładki miesiąca
  await grab('start');
  const tabs = await pg.evaluate(() => (typeof sheetTabs === 'function' ? sheetTabs().map(t => t.key) : []));
  for (const k of tabs.concat(await pg.evaluate(() => (S.pracas || []).map(p => 'p:' + p.id)))) {
    await pg.evaluate(k => { try { openTab(k); } catch (e) { } }, k); await pg.waitForTimeout(350); await grab(k);
    // menu „⋯ Więcej” na tej zakładce
    const more = await pg.$$('#sheethost [data-act$="-more"]');
    for (const m of more) { try { await m.click(); await pg.waitForTimeout(250); await grab(k + ' ⋯'); await pg.keyboard.press('Escape'); await pg.mouse.click(5, 760); await pg.waitForTimeout(150); } catch (e) { } }
  }
  for (const v of ['tabor', 'rozklad', 'ust', 'grid']) { await pg.evaluate(v => { try { showView(v); } catch (e) { } }, v); await pg.waitForTimeout(400); await grab('widok ' + v); }
  // drobne słowa, które nie są funkcjami
  const SKIP = /^(ok|tak|nie|anuluj|zamknij|x|dziś|więcej|\+|−|-|1|a4|wyczyść)$/;
  const miss = [];
  for (const [l, w] of labels) {
    if (SKIP.test(l)) continue;
    const words = l.split(' ').filter(x => x.length > 3);
    const hit = tutText.includes(l) || (words.length && words.every(x => tutText.includes(x.slice(0, Math.max(4, x.length - 2)))));
    if (!hit) miss.push(l + '  [' + w + ']');
  }
  console.log('etykiet: ' + labels.size);
  miss.forEach(m => console.log('BRAK W SAMOUCZKU: ' + m));
  console.log('samouczek: etykiet=' + labels.size + ' brakuje: ' + miss.length + (errs.length ? ' błędy JS: ' + errs.join(' | ') : ''));
  await b.close();
})();
