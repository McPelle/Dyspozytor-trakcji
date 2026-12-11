const { chromium } = require('playwright');
(async()=>{const b=await chromium.launch();const ctx=await b.newContext({viewport:{width:1600,height:900},deviceScaleFactor:2});const pg=await ctx.newPage();const errs=[];pg.on('pageerror',e=>errs.push(e.message));await pg.route(/open-meteo|firebase|gstatic/,r=>r.abort());
await pg.goto('file://'+process.env.S+'/build/Dyspozytor_Trakcji_PRS_Gdynia.html');await pg.waitForTimeout(2500);
for(const pre of ['y:','l:']){await pg.evaluate(pre=>{showView('grid');const t=sheetTabsAll().filter(t=>t.key.startsWith(pre));openTab(t[t.length-1].key);},pre);await pg.waitForTimeout(800);
 const v=await pg.evaluate(()=>{const e=[...document.querySelectorAll('[data-act="sy-imp"]')].find(e=>e.offsetParent);return e?e.getBoundingClientRect().width:0;});console.log(pre,'widoczny',v>0);
 if(pre==='y:')await pg.screenshot({path:process.env.S+'/syimpbtn.png',clip:{x:0,y:190,width:1600,height:220}});}
await pg.evaluate(()=>{const t=sheetTabsAll().filter(t=>t.key.startsWith('y:'));openTab(t[t.length-1].key);});await pg.waitForTimeout(600);
const [fc]=await Promise.all([pg.waitForEvent('filechooser'),pg.click('[data-act="sy-imp"]:visible')]);await fc.setFiles(process.env.S+'/sy_xl/in.xlsx');await pg.waitForTimeout(3000);
console.log('po kliknieciu dni:',await pg.evaluate(()=>Object.keys(S.sytu).filter(d=>d<'2026-12-10').length),'bledy',errs.length);await b.close();})();
