const { chromium } = require('playwright');
(async()=>{const b=await chromium.launch();const ctx=await b.newContext({viewport:{width:1600,height:1000},deviceScaleFactor:2});const pg=await ctx.newPage();const errs=[];pg.on('pageerror',e=>errs.push(e.message));await pg.route(/open-meteo|firebase|gstatic/,r=>r.abort());
await pg.goto('file://'+process.env.S+'/build/Dyspozytor_Trakcji_PRS_Gdynia.html');await pg.waitForTimeout(2500);
await pg.evaluate(()=>{showView('grid');const t=sheetTabsAll().filter(t=>t.key.startsWith('y:'));openTab(t[t.length-1].key);});await pg.waitForTimeout(600);
const [fc]=await Promise.all([pg.waitForEvent('filechooser'),pg.click('[data-act="sy-imp"]:visible')]);await fc.setFiles(process.env.S+'/sy_xl/in.xlsx');await pg.waitForTimeout(3000);
const r=await pg.evaluate(()=>{const m=document.querySelector('.modal .syskip');if(!m)return null;const t=m.innerText;const fleet=new Set(S.fleet.map(f=>f.id.toUpperCase()));const bad=[...m.querySelectorAll('tr')].slice(1).flatMap(tr=>{const s=tr.cells[0].textContent;return tr.cells[1].textContent.split(', ').filter(n=>fleet.has((s+'-'+String(n).padStart(3,'0')).toUpperCase())||fleet.has((s+'-'+n).toUpperCase())).map(n=>s+'-'+n);});return {t:t.slice(0,400),bad};});
console.log(JSON.stringify(r,null,1));await pg.screenshot({path:process.env.S+'/syskip.png'});
await pg.click('.modal .foot .btn.pri');await pg.waitForTimeout(300);const open=await pg.$('.modal');
let ok=r&&r.bad.length===0&&!open&&!errs.length;
// plik bez pominietych -> brak okna: eksport programu i ponowne wczytanie
console.log('bledy',errs,'okno zamkniete',!open);console.log(ok?'WYNIK OK':'WYNIK ZLE');await b.close();})();
