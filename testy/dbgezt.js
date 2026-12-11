const { chromium } = require('playwright');
(async()=>{const b=await chromium.launch();const pg=await (await b.newContext({viewport:{width:1600,height:900}})).newPage();const errs=[];pg.on('pageerror',e=>errs.push(e.message));await pg.route(/open-meteo|firebase|gstatic/,r=>r.abort());
await pg.goto('file://'+process.env.S+'/build/Dyspozytor_Trakcji_PRS_Gdynia.html');await pg.waitForTimeout(2500);
console.log(await pg.evaluate(async()=>{const W=ms=>new Promise(r=>setTimeout(r,ms));showView('grid');const key=sheetTabsAll().find(t=>t.key.startsWith('k:')&&monthOfKey(t.key)==='2026-12').key;openTab(key);await W(800);const o=[];let bad=0;const id='EN57-1185',t=todayIso();
 const prog=()=>{const sh=XA.sh();const ri=sh.rows.findIndex(r=>r.id===id);let n=0;sh.cols.forEach((c,ci)=>{const td=sh.tds[ri]&&sh.tds[ri][ci];if(c.date&&td&&/PROGNOZA/.test(td.title||''))n++;});return n;};
 // 1. przycisk WYL
 o.push('WYŁ: pkAuto='+pkAuto(id)+' prognoz km/dni w kalendarzu='+prog());
 // 2. ręczne km
 const kb=MECH.kmBetween(id,'2026-12-01','2026-12-10');S.pkph['2026-12']=S.pkph['2026-12']||{};S.pkph['2026-12'][id]=S.pkph['2026-12'][id]||{};S.pkph['2026-12'][id][5]='500 km';MECH.invalidate();const ka=MECH.kmBetween(id,'2026-12-01','2026-12-10');
 const U=(fleetUsage().get(id)||{})['2026-12-05'];const exp=kb-(U?U.km:0)+500;o.push(`ręczne km: przed ${kb}, po ${ka}, oczekiwane ${exp}`);if(ka!==exp)bad++;
 const ev=MECH.events(id,'P1').length;S.pkph['2026-12'][id][6]='P1 300 km';MECH.invalidate();o.push('„P1 300 km” liczy się jako P1: '+(MECH.events(id,'P1').length>ev)+', km 6.12='+MECH.kmMan(id)['2026-12-06']);if(MECH.kmMan(id)['2026-12-06']!==300||MECH.events(id,'P1').length<=ev)bad++;
 delete S.pkph['2026-12'][id][6];S.pkph['2026-12'][id][7]='412';MECH.invalidate();o.push('samo „412” nie jest km dziennym: '+(MECH.kmMan(id)['2026-12-07']==null));if(MECH.kmMan(id)['2026-12-07']!=null)bad++;delete S.pkph['2026-12'][id][7];MECH.invalidate();
 // 3. przycisk WŁ – EZT jak SA
 document.querySelector('[data-act="pkauto"]').dispatchEvent(new MouseEvent('mousedown',{bubbles:true}));await W(800);openTab(key);await W(800);
 const st=MECH.status(id,'P1',t),F=MECH.forecast(id);o.push('WŁ: pkAuto='+pkAuto(id)+' P1 kmLeft='+st.kmLeft+' dniLeft='+st.dniLeft+' next='+JSON.stringify(F.next)+' prognoz w kalendarzu='+prog());
 if(!pkAuto(id)||st.kmLeft==null)bad++;
 const sa=S.fleet.find(f=>/^SA/.test(f.id)).id;const sF=MECH.forecast(sa);o.push('SA bez zmian: '+sa+' next='+JSON.stringify(sF.next));
 document.querySelector('[data-act="pkauto"]').dispatchEvent(new MouseEvent('mousedown',{bubbles:true}));await W(500);o.push('po wyłączeniu pkAuto='+pkAuto(id));if(pkAuto(id))bad++;
 return o.join('\n')+'\n'+(bad?'WYNIK BŁĘDY':'WYNIK OK');}));console.log(errs);await b.close();})();
