const { chromium } = require('playwright');
(async()=>{const b=await chromium.launch();const pg=await (await b.newContext()).newPage();const errs=[];pg.on('pageerror',e=>errs.push(e.message));await pg.route(/open-meteo|firebase|gstatic/,r=>r.abort());
await pg.goto('file://'+process.env.S+'/build/Dyspozytor_Trakcji_PRS_Gdynia.html');await pg.waitForTimeout(2500);
console.log(await pg.evaluate(async()=>{const o=[];let bad=0;
 for(const d of Object.keys(S.lk).sort()){const inL=id=>lkRows(d).some(r=>r.id===id);const chs=S.fleet.filter(f=>MECH.avail(f.id,d)==='CH').map(f=>f.id);const wrong=chs.filter(inL);if(wrong.length)bad++;o.push(d+': Chojnice w PK+PH = '+chs.join(', ')+' → w Licznikach: '+(wrong.join(',')||'żaden'));
  const gd=S.fleet.filter(f=>MECH.avail(f.id,d)==='GD'&&!inL(f.id)&&!syDayHid(S.lk[d]).has(f.id)).map(f=>f.id);if(gd.length){bad++;o.push('  brakuje z Gdyni: '+gd.join(','));}}
 // zmiana w PK+PH: SA137-006 → Chojnice od dnia, potem z powrotem
 const d=Object.keys(S.lk).sort().pop(),id='SA137-006';const inL=x=>lkRows(d).some(r=>r.id===x);const a=inL(id);MECH.setAvailDay(id,d,'CH');const b2=inL(id);MECH.setAvailDay(id,d,'');const c=inL(id);
 o.push(id+': przed '+(a?'jest':'brak')+' → po ustawieniu Chojnice: '+(b2?'JEST (źle)':'znika')+' → po powrocie do Gdyni: '+(c?'wraca':'BRAK (źle)'));if(!a||b2||!c)bad++;
 // nowe liczniki też
 showView('grid');openTab(sheetTabsAll().find(t=>t.key.startsWith('l:')).key);await new Promise(r=>setTimeout(r,500));lkNew();await new Promise(r=>setTimeout(r,500));const nd=Object.keys(S.lk).sort().pop();const w2=S.fleet.filter(f=>MECH.avail(f.id,nd)==='CH').filter(f=>lkRows(nd).some(r=>r.id===f.id));o.push('nowe liczniki '+nd+': Chojnice w Licznikach: '+(w2.map(f=>f.id).join(',')||'żaden'));if(w2.length)bad++;
 return o.join('\n')+'\n'+(bad?'WYNIK BŁĘDY':'WYNIK OK');}));
console.log(errs);await b.close();})();
