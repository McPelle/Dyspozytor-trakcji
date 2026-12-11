const { chromium } = require('playwright');
(async()=>{const b=await chromium.launch();const pg=await (await b.newContext({viewport:{width:1600,height:1000}})).newPage();const errs=[];pg.on('pageerror',e=>errs.push(e.message));await pg.route(/open-meteo|firebase|gstatic/,r=>r.abort());
await pg.goto('file://'+process.env.S+'/build/Dyspozytor_Trakcji_PRS_Gdynia.html');await pg.waitForTimeout(2500);
const r=await pg.evaluate(async()=>{const w=t=>new Promise(r=>setTimeout(r,t));const o=[];let bad=0;showView('grid');
 // dyspozytor robi Sytuację „po kolei” aż do 31.12/01.01 przyciskiem + Nowy dzień
 const last=()=>Object.keys(S.sytu).sort().pop();
 openTab(sheetTabsAll().filter(t=>t.key.startsWith('y:')).pop().key);await w(400);
 let guard=0;while(last()<'2026-12-31'&&guard++<40){sytuNew();await w(120);}
 const sd=last();o.push('ostatnia Sytuacja: '+plDate(sd)+'/'+plDate(addDays(sd,1)));
 // w Sytuacji 31.12 wpisuje położenie
 const R=sytuRows(sd).filter(x=>!x.lbl&&!x.hala);const set={};
 const pick=['EN57-1185','EN57-1247','SA137-006','SA138-002'];const vals=['GDYNIA CIS.','GDYNIA POST.','HEL','KOŚCIERZYNA'];
 for(const [i,id] of pick.entries()){const row=R.find(x=>x.id===id);if(!row){o.push(id+' brak w sytuacji');continue;}sytuSet(sd,row,'pol',vals[i]);set[id]=vals[i];}
 await w(200);
 // Liczniki na 01.01 (stan na 6:00) – „+ Nowe liczniki”
 openTab(sheetTabsAll().filter(t=>t.key.startsWith('l:')).pop().key);await w(300);let g=0;while(Object.keys(S.lk).sort().pop()<'2027-01-01'&&g++<5){lkNew();await w(300);}
 const ld=Object.keys(S.lk).sort().pop();o.push('Liczniki: '+tabTitle('l:'+ld)+' (dzień '+ld+', bierze Sytuację '+((S.lk[ld]&&S.lk[ld].od)||addDays(ld,-1))+')');
 for(const id of Object.keys(set)){const row=lkRows(ld).find(x=>x.id===id);const v=row?lkVal(ld,row,'pol'):'(brak wiersza)';const ok=v===set[id];if(!ok)bad++;o.push((ok?'OK  ':'ZLE ')+id+': Sytuacja „'+set[id]+'” → Liczniki „'+v+'”');}
 // zmiana w Sytuacji po założeniu Liczników – Liczniki podążają
 const row=sytuRows(sd).find(x=>x.id==='EN57-1185');sytuSet(sd,row,'pol','GDAŃSK GŁ.');await w(100);const v2=lkVal(ld,lkRows(ld).find(x=>x.id==='EN57-1185'),'pol');o.push((v2==='GDAŃSK GŁ.'?'OK  ':'ZLE ')+'zmiana w Sytuacji później → Liczniki: '+v2);if(v2!=='GDAŃSK GŁ.')bad++;
 // ręczny wpis w Licznikach ma pierwszeństwo
 return o.join('\n')+'\n'+(bad?'WYNIK BŁĘDY':'WYNIK OK');});
console.log(r);console.log(errs.slice(0,3));await b.close();})();
