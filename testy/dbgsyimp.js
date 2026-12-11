const { chromium } = require('playwright');const fs=require('fs');
(async()=>{const b=await chromium.launch();const ctx=await b.newContext({viewport:{width:1600,height:900}});const pg=await ctx.newPage();const errs=[];pg.on('pageerror',e=>errs.push(e.message));await pg.route(/open-meteo|firebase|gstatic/,r=>r.abort());
await pg.goto('file://'+process.env.S+'/build/Dyspozytor_Trakcji_PRS_Gdynia.html');await pg.waitForTimeout(2500);
await pg.evaluate(()=>{showView('grid');const t=sheetTabsAll().filter(t=>t.key.startsWith('y:'));openTab(t[t.length-1].key);});await pg.waitForTimeout(800);
const [fc]=await Promise.all([pg.waitForEvent('filechooser'),pg.evaluate(()=>sytuImportPick())]);await fc.setFiles(process.env.S+'/sy_xl/in.xlsx');await pg.waitForTimeout(6000);
const exp=JSON.parse(fs.readFileSync(process.env.S+'/sy_xl/exp.json','utf8'));
const r=await pg.evaluate((exp)=>{const o=[];let bad=0,ok=0;const fleet=new Set(S.fleet.map(f=>f.id));
 for(const [day,E] of Object.entries(exp)){const D=S.sytu[day];if(!D){o.push('BRAK DNIA '+day);bad++;continue;}
  for(const [id,rec] of Object.entries(E)){if(!fleet.has(id)&&!(D._x||[]).includes(id)){o.push('poza taborem '+day+' '+id);continue;}const g=D[id]||{};
   for(const k of ['pd','pg','p2','puc','pr','pol','uw']){const a=String(g[k]??''),e=String(rec[k]??'');if(a===e)ok++;else{bad++;if(o.length<60)o.push(`ZLE ${day} ${id}.${k}: program="${a}" excel="${e}"`);}}}
  // widoczne na ekranie (sytuGet)
 }
 return {ok,bad,o,tabs:sheetTabsAll().filter(t=>t.key.startsWith('y:')).map(t=>t.key).join(' ')};},exp);
console.log(r.o.join('\n'));console.log('pola zgodne',r.ok,'niezgodne',r.bad);console.log(r.tabs);console.log('bledy JS',errs.length,errs.slice(0,3));
const toast=await pg.evaluate(()=>[...document.querySelectorAll('.toast')].map(x=>x.textContent).join(' | '));console.log('komunikat:',toast);
console.log(r.bad===0&&!errs.length?'WYNIK OK':'WYNIK ZLE');await b.close();})();
