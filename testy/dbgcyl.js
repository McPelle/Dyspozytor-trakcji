const { chromium } = require('playwright');
(async()=>{const b=await chromium.launch();const pg=await (await b.newContext({viewport:{width:1600,height:900},deviceScaleFactor:2})).newPage();const errs=[];pg.on('pageerror',e=>errs.push(e.message));await pg.route(/open-meteo|firebase|gstatic/,r=>r.abort());
await pg.goto('file://'+process.env.S+'/build/Dyspozytor_Trakcji_PRS_Gdynia.html');await pg.waitForTimeout(2500);
console.log(await pg.evaluate(async()=>{const W=ms=>new Promise(r=>setTimeout(r,ms));showView('grid');const key=sheetTabsAll().find(t=>t.key.startsWith('k:')&&monthOfKey(t.key)==='2026-12').key;const o=[];let bad=0;
 const set=(id,day)=>{S.pkph['2026-12']=S.pkph['2026-12']||{};(S.pkph['2026-12'][id]=S.pkph['2026-12'][id]||{})[day]='P1';};
 S.settings.pkCyc=true;set('SA138-001',5);set('SA138-002',3);set('EN57-1185',4);set('36WEhb-005',8);
 MECH.invalidate();openTab(key);await W(900);const sh=XA.sh();
 const cell=(id,d)=>{const ri=sh.rows.findIndex(r=>r.id===id),ci=sh.cols.findIndex(c=>c.date===d);const td=sh.tds[ri]&&sh.tds[ri][ci];if(!td)return '?';const k=td.querySelector('.cyl');return (k?k.textContent:'-')+' ['+(td.className.match(/cyl-\w+/)||['-'])[0]+']';};
 for(const id of ['SA138-001','SA138-002','EN57-1185','36WEhb-005']){o.push(id+': '+['06','08','10','11'].map(d=>d+' '+cell(id,'2026-12-'+d)).join(' | '));}
 if(!/cyl-warn/.test(cell('SA138-001','2026-12-11')))bad++; if(!/cyl-err/.test(cell('SA138-002','2026-12-11')))bad++; if(!/cyl-ok/.test(cell('SA138-001','2026-12-08')))bad++;
 const ri=sh.rows.findIndex(r=>r.id==='SA138-001');sh.tds[ri][sh.cols.findIndex(c=>c.date==='2026-12-08')].scrollIntoView({block:'center',inline:'center'});
 return o.join('\n')+'\n'+(bad?'WYNIK BŁĘDY':'WYNIK OK');}));
await pg.waitForTimeout(400);await pg.screenshot({path:process.env.S+'/cyl.png'});console.log(errs);await b.close();})();
