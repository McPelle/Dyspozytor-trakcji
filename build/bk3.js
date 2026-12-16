const { chromium } = require('playwright');
(async () => { const b = await chromium.launch(); const pg = await b.newPage(); await pg.goto('file://' + __dirname + '/dev.html'); await pg.waitForTimeout(1500);
console.log(await pg.evaluate(() => { const N = GFX.NET; return ['Słupsk', 'Lębork', 'Wejherowo', 'Luzino'].map(n => n + '=' + (N.find ? N.find(n) : '?') + ' path:' + N.path('Gdynia Główna', n).length).join(' | ') + ' adj x26:' + JSON.stringify(N.adj.x26.map(a => a[0])) + ' slp:' + JSON.stringify(N.adj.slp.map(a => a[0])); }));
console.log(await pg.evaluate(() => { const N = GFX.NET; return [['Gdynia Główna','Reda'],['Reda','Wejherowo'],['Gdynia Główna','Rumia'],['Rumia','Reda']].map(([a,b]) => a+'>'+b+': '+N.path(a,b).map(i=>N.byId[i].name).join(',')).join('\n') + ' red adj ' + JSON.stringify(N.adj.red.map(a=>a[0])) + ' rum ' + JSON.stringify(N.adj.rum.map(a=>a[0])); }));
await b.close(); })();
