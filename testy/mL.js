const { chromium } = require('playwright');
(async () => { const b = await chromium.launch(); const f = process.env.S + '/build/Dyspozytor_Trakcji_PRS_Gdynia.html'; let bad = 0;
for (const [w, h] of [[1280, 720], [1366, 768], [1600, 900], [1920, 1080], [390, 844]]) { const p = await b.newPage({ viewport: { width: w, height: h } });
await p.goto('file://' + f); await p.waitForTimeout(3000);
for (const txt of ['● PODGLĄD · odświeżono 23:21:34', '● PODGLĄD NA ŻYWO · zmiana 23:21 · Dyspozytor trakcji']) {
const r = await p.evaluate(t => { document.body.classList.add('liveview'); liveInd(t, 'ok'); const e = document.getElementById('liveInd'); const tp = document.querySelector('.top'); const c = document.querySelector('#clock'); const cr = c ? c.getBoundingClientRect().right + Math.max(0, c.scrollWidth - c.clientWidth) * 1000 : 0;
 return { full: e.scrollWidth <= e.clientWidth + 1, ew: e.clientWidth, sw: tp.scrollWidth, cw: tp.clientWidth, clockOk: cr <= innerWidth + 1, er: Math.round(e.getBoundingClientRect().right) }; }, txt);
const ok = r.full && (w < 700 || (r.sw <= r.cw + 1 && r.clockOk)); if (!ok) bad++; console.log((ok ? 'OK  ' : 'ZLE ') + w + ' ' + txt + ' ' + JSON.stringify(r)); }
await p.screenshot({ path: process.env.S + '/shots/live_' + w + '.png', clip: { x: 0, y: 0, width: w, height: Math.min(h, 140) } }); await p.close(); }
console.log(bad ? 'WYNIK ZLE ' + bad : 'WYNIK OK'); await b.close(); })();
