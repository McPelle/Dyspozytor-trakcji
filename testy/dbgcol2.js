const { chromium } = require('playwright');
(async()=>{const b=await chromium.launch();const pg=await (await b.newContext({viewport:{width:1600,height:900},deviceScaleFactor:2})).newPage();const errs=[];pg.on('pageerror',e=>errs.push(e.message));await pg.route(/open-meteo|firebase|gstatic/,r=>r.abort());
await pg.goto('file://'+process.env.S+'/build/Dyspozytor_Trakcji_PRS_Gdynia.html');await pg.waitForTimeout(2500);
console.log(await pg.evaluate(async()=>{const W=ms=>new Promise(r=>setTimeout(r,ms));const o=[];let bad=0;const ok=(n,c,x)=>{o.push((c?'OK  ':'ZLE ')+n+(x!==undefined?' → '+x:''));if(!c)bad++;};
 showView('grid');const tabs=sheetTabsAll().filter(t=>t.key.startsWith('y:'));const key=tabs[tabs.length-1].key;openTab(key);await W(700);let sh=XA.sh();const fn=sh.cfg.fmtName,d=fn.slice(-10),cols=sh.cols.map(c=>c.k);
 const re=async()=>{openTab('p:'+S.cur);await W(300);openTab(key);await W(700);sh=XA.sh();};const bg=id=>(S.fmt['s|'+fn+'|'+id+'|'+cols[1]]||{}).bg||null;const inR=id=>sh.cfg.rows().some(r=>r.id===id);
 for(const id of ['SA136-007','SA136-008','SA136-009','SA137-001','SA137-002']){MECH.setAvailDay(id,d,'CH');for(const k of cols)delete S.fmt['s|'+fn+'|'+id+'|'+k];delete (S.fmtInh||{})[fn+'|'+id];}
 MECH.setAvailDay('SA136-007',d,'GD');await re();ok('SA136-007 wraca (grupa pusta – bez koloru)',inR('SA136-007')&&bg('SA136-007')===null,bg('SA136-007'));
 for(const k of cols)S.fmt['s|'+fn+'|SA136-007|'+k]={bg:'#ffeeaa'};
 MECH.setAvailDay('SA136-008',d,'GD');MECH.setAvailDay('SA136-009',d,'GD');await re();ok('SA136-008 kolor jak SA136-007',bg('SA136-008')==='#ffeeaa',bg('SA136-008'));ok('SA136-009 kolor jak SA136-007',bg('SA136-009')==='#ffeeaa',bg('SA136-009'));
 ok('SA136-013…019 nie dostały koloru 007',bg('SA136-014')!=='#ffeeaa',bg('SA136-014'));
 const c137=bg('SA137-006');MECH.setAvailDay('SA137-001',d,'GD');MECH.setAvailDay('SA137-002',d,'GD');await re();ok('SA137-001 kolor jak grupa SA137/SA138',bg('SA137-001')===c137,bg('SA137-001')+' / '+c137);ok('SA137-002 kolor jak grupa',bg('SA137-002')===c137);
 const ri=sh.rows.findIndex(r=>r.id==='SA136-008');sh.tds[ri][1].scrollIntoView({block:'center'});
 return o.join('\n')+'\n'+(bad?'WYNIK BŁĘDY':'WYNIK OK');}));await pg.waitForTimeout(400);await pg.screenshot({path:process.env.S+'/sycol.png'});console.log(errs);await b.close();})();
