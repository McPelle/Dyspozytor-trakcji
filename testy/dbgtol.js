const { chromium } = require('playwright');
(async()=>{const b=await chromium.launch();const ctx=await b.newContext({viewport:{width:1600,height:1000},deviceScaleFactor:2});const pg=await ctx.newPage();const errs=[];pg.on('pageerror',e=>errs.push(e.message));await pg.route(/open-meteo|firebase|gstatic/,r=>r.abort());
await pg.goto('file://'+process.env.S+'/build/Dyspozytor_Trakcji_PRS_Gdynia.html');await pg.waitForTimeout(2500);let bad=0;const ok=(n,c,x)=>{console.log((c?'OK  ':'ZLE ')+n+(x!==undefined?' → '+x:''));if(!c)bad++;};
const open=()=>pg.evaluate(()=>{showView('grid');openTab(sheetTabsAll().find(t=>t.key.startsWith('k:')&&monthOfKey(t.key)==='2026-12').key);});
await open();await pg.waitForTimeout(800);
ok('WYŁ.: brak licznika',await pg.$('.pktolb')===null);
// wlacz + ustaw przeglady: SA138-002 P1 7 dni temu (6 dni cyklu -> na tolerancji), EN57-1185 P1 dzis
await pg.evaluate(()=>{S.settings.pkCyc=true;const set=(id,ago,v)=>{const d=addDays(todayIso(),-ago);S.pk=S.pk||{};const k=Object.keys(S).find(k=>/^pk/i.test(k));};MECH.invalidate();renderAll();});
await pg.waitForTimeout(800);
const r1=await pg.evaluate(()=>{const e=document.querySelector('.pktolb');return e?{t:e.textContent,ids:e.dataset.ids||''}:null;});ok('WŁ.: licznik widoczny',!!r1,r1&&r1.t);
// porownanie z kalendarzem: czerwone komorki dzisiaj (cyl err) w kolumnie dzis
const r2=await pg.evaluate(()=>{const sh=XA.sh();const ci=sh.cols.findIndex(c=>c.date===todayIso());const red=[];sh.rows.forEach((r,ri)=>{const td=sh.tds&&sh.tds[ri]&&sh.tds[ri][ci];if(td&&td.querySelector('.kmh.cyl.err'))red.push(r.id);});return red;});
const ids=r1&&r1.ids?r1.ids.split(','):[];ok('zgodne z czerwonymi w kalendarzu (dzis)',JSON.stringify([...ids].sort())===JSON.stringify([...r2].sort()),ids.join(',')+' | kal: '+r2.join(','));
if(ids.length){await pg.mouse.move(0,0);await pg.click('.pktolb');await pg.waitForTimeout(500);const s=await pg.evaluate(()=>{const sh=XA.sh();return sh.rows[sh.sel.r].id+'|'+sh.cols[sh.sel.c].date;});ok('klik → pierwszy pojazd, dziś',s===ids[0]+'|'+await pg.evaluate(()=>todayIso()),s);
 if(ids.length>1){await pg.click('.pktolb');await pg.waitForTimeout(400);const s2=await pg.evaluate(()=>{const sh=XA.sh();return sh.rows[sh.sel.r].id;});ok('drugi klik → następny',s2===ids[1],s2);}}
await pg.screenshot({path:process.env.S+'/tol.png',clip:{x:0,y:190,width:1600,height:200}});
// punkt 3: ostatnie wczytanie
await pg.evaluate(()=>{const t=sheetTabsAll().filter(t=>t.key.startsWith('y:'));openTab(t[t.length-1].key);});await pg.waitForTimeout(600);
ok('przed wczytaniem brak napisu',!(await pg.$('.syimplast:visible')));
const [fc]=await Promise.all([pg.waitForEvent('filechooser'),pg.click('[data-act="sy-imp"]:visible')]);await fc.setFiles(process.env.S+'/sy_xl/in.xlsx');await pg.waitForTimeout(3000);
await pg.evaluate(()=>closeModal());await pg.waitForTimeout(400);
const L=await pg.evaluate(()=>{const e=[...document.querySelectorAll('.syimplast')].find(e=>e.offsetParent);return e?e.textContent+' || '+e.title:null;});ok('po wczytaniu napis „ostatnio”',!!L&&/ostatnio: \d\d\.\d\d \d\d:\d\d · in/.test(L),L);
await pg.screenshot({path:process.env.S+'/implast.png',clip:{x:0,y:190,width:1600,height:200}});
await pg.reload();await pg.waitForTimeout(2500);await pg.evaluate(()=>{showView('grid');const t=sheetTabsAll().filter(t=>t.key.startsWith('l:'));openTab(t[t.length-1].key);});await pg.waitForTimeout(600);
ok('po odświeżeniu, w Licznikach też',!!(await pg.evaluate(()=>[...document.querySelectorAll('.syimplast')].some(e=>e.offsetParent))));
ok('bez błędów JS',!errs.length,errs.join(';'));console.log(bad?'WYNIK ZLE':'WYNIK OK');await b.close();})();
