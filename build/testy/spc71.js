// 10.71: Sytuacja – UWAGI: spacja wiele razy (bez limitu), Backspace i Delete w środku tekstu, zwykły tekst i z formatowaniem części (np. czerwone „ZDEMONTOWANY”)
// użycie: node spc71.js <program.html> <dane.json>
const { chromium } = require('playwright'); const fs = require('fs');
(async () => { const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1500, height: 900 } }); await p.route(/^https?:/, r => r.abort()); p.on('dialog', d => d.accept());
  const errs = []; p.on('pageerror', e => errs.push(String(e.message).slice(0, 120)));
  await p.goto('file://' + process.argv[2]); await p.waitForTimeout(1500); await p.evaluate(k => { applyLoadedState(k); save(true); }, JSON.parse(fs.readFileSync(process.argv[3], 'utf8'))); await p.reload(); await p.waitForTimeout(3000);
  const out = { ok: 0, bad: [] }; const okk = (c, m) => c ? out.ok++ : out.bad.push(m);
  const ci = await p.evaluate(async () => { const k = sheetTabs().find(t => t.key.startsWith('y:')).key; openTab(k); await new Promise(r => setTimeout(r, 1000)); return XA.sh().cols.findIndex(c => c.k === 'uw'); });
  const RI = 3;
  const val = () => p.evaluate(([ri, ci]) => { const sh = XA.sh(); return String(sh.cfg.cell(sh.rows[ri], sh.cols[ci]).raw ?? ''); }, [RI, ci]);
  const shown = () => p.evaluate(([ri, ci]) => { const td = XA.sh().wrap.querySelector(`td[data-r="${ri}"][data-c="${ci}"]`); if (!td) return null; const r = document.createRange(); const tn = [...td.querySelectorAll('*'), td].flatMap(e => [...e.childNodes]).filter(x => x.nodeType === 3); let w = -1; try { const t = tn.find(x => /PK/.test(x.nodeValue)) || tn[0]; const a = t.nodeValue.indexOf('K') + 1, b2 = t.nodeValue.search(/Z/); r.setStart(t, a); r.setEnd(t, b2 < 0 ? t.nodeValue.length : b2); const fs = parseFloat(getComputedStyle(td).fontSize); w = r.getBoundingClientRect().width / (fs * 0.25); } catch (e) { } return [td.textContent, getComputedStyle(td).whiteSpace, Math.round(w * 10) / 10]; }, [RI, ci]);
  const click = async () => { const bx = await p.evaluate(([ri, ci]) => { const td = XA.sh().wrap.querySelector(`td[data-r="${ri}"][data-c="${ci}"]`); td.scrollIntoView({ block: 'center' }); const r = td.getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; }, [RI, ci]); await p.mouse.click(bx.x, bx.y); await p.waitForTimeout(200); };
  for (let n = 1; n <= 12; n += (n < 4 ? 1 : 4)) {
    await click(); await p.keyboard.press('Delete'); await p.waitForTimeout(150);
    await p.keyboard.type('PK'); for (let i = 0; i < n; i++) await p.keyboard.press('Space'); await p.keyboard.type('ZDEMONTOWANY'); await p.keyboard.press('Enter'); await p.waitForTimeout(250);
    const v = await val(); okk(v === 'PK' + ' '.repeat(n) + 'ZDEMONTOWANY', `${n} spacji: zapisane ${JSON.stringify(v)}`);
    const s = await shown(); okk(s && s[0].replace(/\u00a0/g, ' ') === v && s[2] >= n * 0.8, `${n} spacji: na ekranie ${JSON.stringify(s)}`);
  }
  // edycja w środku: F2, Home, w prawo 2 → spacje / Backspace / Delete
  const mid = async (keys, exp, name) => { await click(); await p.keyboard.press('F2'); await p.keyboard.press('Home'); await p.keyboard.press('ArrowRight'); await p.keyboard.press('ArrowRight'); for (const k of keys) await p.keyboard.press(k); await p.keyboard.press('Enter'); await p.waitForTimeout(250); const v = await val(); okk(v === exp, `${name}: ${JSON.stringify(v)} ≠ ${JSON.stringify(exp)}`); };
  await click(); await p.keyboard.press('Delete'); await p.keyboard.type('PK ZDEM'); await p.keyboard.press('Enter'); await p.waitForTimeout(250);
  await mid(['Space', 'Space', 'Space'], 'PK    ZDEM', 'w środku 3× spacja');
  await mid(['Backspace'], 'P    ZDEM', 'Backspace w środku');
  await mid(['Delete', 'Delete'], 'P  ZDEM', 'Delete w środku');
  await mid(['Space', 'Space', 'Space', 'Space', 'Space', 'Space', 'Space', 'Space', 'Space', 'Space'], 'P' + ' '.repeat(10) + ' ZDEM'.replace(/^ /, '  ').slice(0) , 'w środku 10× spacja');
  // z formatowaniem części: czerwone „ZDEM”
  await click(); await p.keyboard.press('Delete'); await p.keyboard.type('PK ZDEM'); await p.keyboard.press('Enter'); await p.waitForTimeout(250);
  await p.evaluate(([ri, ci]) => { const sh = XA.sh(); const key = agmEdKey ? null : null; }, [RI, ci]);
  const fm = await p.evaluate(async ([ri, ci]) => { const sh = XA.sh(); sh.setSel(ri, ci); sh.edit(); await new Promise(r => setTimeout(r, 100)); const R = agmRich(sh); if (!R) return 'brak edytora z formatowaniem'; R.setSel(3, 7); try { agmApply ? agmApply({ fc: '#ff0000' }) : null; } catch (e) { } return 'ok'; }, [RI, ci]).catch(e => 'ERR ' + e.message.slice(0, 80));
  await p.keyboard.press('Home'); await p.keyboard.press('ArrowRight'); await p.keyboard.press('ArrowRight'); for (let i = 0; i < 4; i++) await p.keyboard.press('Space'); await p.keyboard.press('Backspace'); await p.keyboard.press('Delete'); await p.keyboard.press('Enter'); await p.waitForTimeout(250);
  const v2 = await val(); okk(v2 === 'PK   ZDEM' || v2 === 'PK    ZDEM'.slice(0, 0) + 'PK   ZDEM', `z formatowaniem (${fm}): ${JSON.stringify(v2)}`);
  okk(!errs.length, 'błędy JS: ' + errs.join(' | '));
  // wydruk: klasa i spacje w obrazie wydruku (HTML)
  const pr = await p.evaluate(async () => { try { const k = curTabKey(); const parts = await syParts(k); const h = sytuSnapHtml(k, parts[0]); return /PK(?: |&nbsp;|\u00a0){2,}ZDEM/.test(h) ? 'ok' : 'brak: ' + (h.match(/PK[^<]{0,20}ZDEM/) || [''])[0]; } catch (e) { return 'ERR ' + e.message; } });
  okk(pr === 'ok', 'wydruk: ' + pr);
  console.log(JSON.stringify(out)); await b.close(); })();
