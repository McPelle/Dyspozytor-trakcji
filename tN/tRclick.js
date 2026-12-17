// prawdziwa mysz: przeciągnij zaznaczenie, prawy przycisk w środku → zaznaczenie zostaje, Kopiuj kopiuje całość
const { chromium } = require('playwright'); const load = require('./ukLoad');
(async () => { const b = await chromium.launch(); const ctx = await b.newContext({ viewport: { width: 1600, height: 1000 }, permissions: ['clipboard-read', 'clipboard-write'] }); const p = await ctx.newPage();
  let bad = 0; const ok = (n, c, d) => { console.log((c ? 'OK ' : 'ZLE ') + n + (c ? '' : ' → ' + d)); if (!c) bad++; };
  const html = process.argv[2]; if (process.argv[3] === 'uk') await load(p, html, process.env.S + '/ukopia/k17.json'); else { await p.goto('file://' + html); await p.waitForTimeout(2500); }
  const tabs = await p.evaluate(() => { const d = sytuDays().filter(x => S.sytu[x] && Object.keys(S.sytu[x]).length > 3).pop(); return ['y:' + d, 'p:' + S.prace[0].id, 'k:' + curMonth()]; });
  for (const t of tabs) {
    await p.evaluate(t => openTab(t), t); await p.waitForTimeout(1500);
    const tds = await p.$$('.gridwrap td[data-r][data-c], #gridwrap td[data-r][data-c]'); const vis = [];
    for (const td of tds) { const bb = await td.boundingBox(); if (bb && bb.width > 20 && bb.y > 250 && bb.y < 800 && bb.x > 100 && bb.x < 1400) vis.push({ r: +(await td.getAttribute('data-r')), c: +(await td.getAttribute('data-c')), bb }); if (vis.length > 400) break; }
    const pick = (r, c) => vis.find(v => v.r === r && v.c === c);
    const r0 = Math.min(...vis.map(v => v.r)) + 1, c0 = vis.filter(v => v.r === r0).map(v => v.c).sort((a, b) => a - b)[1];
    const A = pick(r0, c0), B = pick(r0 + 2, c0 + 2), M = pick(r0 + 1, c0 + 1);
    if (!A || !B || !M) { ok(t + ': komórki widoczne', false, JSON.stringify([r0, c0])); continue; }
    const mid = x => [x.bb.x + x.bb.width / 2, x.bb.y + x.bb.height / 2];
    await p.mouse.move(...mid(A)); await p.mouse.down(); await p.mouse.move(...mid(M), { steps: 4 }); await p.mouse.move(...mid(B), { steps: 4 }); await p.mouse.up(); await p.waitForTimeout(300);
    await p.evaluate(() => { window.__cp = ''; const w = navigator.clipboard && navigator.clipboard.writeText && navigator.clipboard.writeText.bind(navigator.clipboard); if (w && !window.__h) { navigator.clipboard.writeText = t => { window.__cp = t; return w(t); }; const ww = navigator.clipboard.write && navigator.clipboard.write.bind(navigator.clipboard); if (ww) navigator.clipboard.write = async it => { try { for (const i of it) if (i.types.includes('text/plain')) window.__cp = await (await i.getType('text/plain')).text(); } catch (e) { } return ww(it); }; window.addEventListener('copy', e => { try { const d = e.clipboardData && e.clipboardData.getData('text/plain'); if (d) window.__cp = d; else { const a = document.activeElement; if (a && a.value) window.__cp = a.value.slice(a.selectionStart, a.selectionEnd); } } catch (x) { } }); const ex = document.execCommand.bind(document); document.execCommand = (c, ...r) => { if (c === 'copy') { const a = document.activeElement; if (a && a.value != null) window.__cp = window.__cp || a.value; } return ex(c, ...r); }; window.__h = 1; } if (!window.__h2 && typeof copyTSV === 'function') { const o = copyTSV; window.copyTSV = copyTSV = (...a) => { const t = o(...a); window.__ct = t; return t; }; window.__h2 = 1; } });
    const before = await p.$$eval('td.insel', e => e.length);
    await p.mouse.click(...mid(M), { button: 'right' }); await p.waitForTimeout(500);
    const after = await p.$$eval('td.insel', e => e.length);
    ok(t + ': prawy przycisk w zaznaczeniu nie zmienia zaznaczenia (' + before + ' kom.)', before >= 9 && after === before, before + ' → ' + after);
    const bx = await p.evaluate(() => { const el = [...document.querySelectorAll('div.it')].find(e => e.getClientRects().length && /Kopiuj/.test(e.textContent) && !/obsad|wynik/.test(e.textContent)); if (!el) return null; const r = el.getBoundingClientRect(); return [r.x + 20, r.y + r.height / 2]; }); ok(t + ': menu ma „Kopiuj”', !!bx, await p.evaluate(() => [...document.querySelectorAll('.ctx .it')].map(e => e.textContent).join(' | ').slice(0, 30) + ' HTML ' + ([...document.querySelectorAll('body *')].filter(e => /Kopiuj/.test(e.textContent) && e.children.length < 3).map(e => e.outerHTML.slice(0, 160) + ' rects=' + e.getClientRects().length).slice(0, 2).join(' || '))));
    if (bx) { await p.mouse.click(...bx); await p.waitForTimeout(500); let txt = ''; txt = await p.evaluate(() => window.__cp || (G.clip && Date.now() - G.clip.t < 3000 && G.clip.tsv) || window.__ct || ''); if (!txt) try { txt = await p.evaluate(() => navigator.clipboard.readText()); } catch (e) { txt = 'ERR ' + e.message; }
      const rows = txt.replace(/\r?\n$/, '').split(/\r?\n/); ok(t + ': skopiowano 3 wiersze × 3 kolumny', rows.length === 3 && rows.every(r => r.split('\t').length === 3), JSON.stringify(txt).slice(0, 200)); }
    await p.keyboard.press('Escape');
  }
  console.log(bad ? 'WYNIK ZLE ' + bad : 'WYNIK OK'); await b.close(); })();
