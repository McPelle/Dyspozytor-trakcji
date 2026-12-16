const { chromium } = require('playwright');
(async () => { const b = await chromium.launch(); const pg = await b.newPage(); pg.on('pageerror', e => console.log('ERR', e.message, (e.stack||'').split('\n')[1])); pg.on('console', m => m.type()==='error' && console.log('CON', m.text()));
await pg.goto('file://' + __dirname + '/' + (process.env.F || 'dev.html')); await pg.waitForTimeout(2000); await b.close(); })();
