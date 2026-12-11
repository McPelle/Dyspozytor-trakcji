const { chromium } = require('playwright');
(async()=>{const b=await chromium.launch();const pg=await (await b.newContext({viewport:{width:1600,height:900}})).newPage();const errs=[];pg.on('pageerror',e=>errs.push(e.message));await pg.route(/open-meteo|firebase|gstatic/,r=>r.abort());
await pg.goto('file://'+process.env.S+'/build/Dyspozytor_Trakcji_PRS_Gdynia.html');await pg.waitForTimeout(2500);
console.log(await pg.evaluate(async()=>{const W=ms=>new Promise(r=>setTimeout(r,ms));S.settings.pkCyc=true;MECH.invalidate();showView('grid');const key=sheetTabsAll().find(t=>t.key.startsWith('k:')&&monthOfKey(t.key)==='2026-12').key;const o=[];let bad=0;
 for(const id of ['SA138-001','EN57-1185','36WEhb-005']){S.pkph['2026-12']=S.pkph['2026-12']||{};(S.pkph['2026-12'][id]=S.pkph['2026-12'][id]||{})[10]='P1';}
 MECH.invalidate();openTab(key);await W(900);const sh=XA.sh();
 const cell=(id,d)=>{const ri=sh.rows.findIndex(r=>r.id===id),ci=sh.cols.findIndex(c=>c.date===d);const td=sh.tds[ri]&&sh.tds[ri][ci];return td?td.textContent.replace(/\s+/g,' ').trim()+' ['+(td.title||'').split('\n')[0]+']':'?';};
 for(const id of ['SA138-001','EN57-1185','36WEhb-005']){for(const d of ['2026-12-10','2026-12-11','2026-12-16','2026-12-17'])o.push(id+' '+d.slice(8)+': '+cell(id,d));if(!/\/\d/.test(cell(id,'2026-12-11')))bad++;}
 return o.join('\n')+'\n'+(bad?'WYNIK BŁĘDY':'WYNIK OK');}));
console.log(errs);await b.close();})();
