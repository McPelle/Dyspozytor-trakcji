const { chromium } = require('playwright');
(async()=>{const b=await chromium.launch();const pg=await (await b.newContext({viewport:{width:1600,height:900}})).newPage();const errs=[];pg.on('pageerror',e=>errs.push(e.message));await pg.route(/open-meteo|firebase|gstatic/,r=>r.abort());
await pg.goto('file://'+process.env.S+'/build/Dyspozytor_Trakcji_PRS_Gdynia.html');await pg.waitForTimeout(2500);let bad=0;const ok=(n,c,x)=>{console.log((c?'OK  ':'ZLE ')+n+(x!==undefined?' → '+x:''));if(!c)bad++;};
// wczytaj sytuacje z Excela uzytkownika do 14/15 (realne dane), dopisz recznie pociag i AdBlue
await pg.evaluate(()=>{showView('grid');sytuNew('2026-12-14');});await pg.waitForTimeout(500);
const [fc]=await Promise.all([pg.waitForEvent('filechooser'),pg.click('[data-act="sy-imp"]:visible')]);await fc.setFiles(process.env.S+'/sy_xl/in.xlsx');await pg.waitForTimeout(3000);await pg.evaluate(()=>closeModal());
const dump=()=>pg.evaluate(()=>{const sh=SimpleSheet.active;return sh.rows.map(r=>sh.cols.filter(c=>c.k!=='lp').map(c=>{const x=sh.cfg.cell(r,c);return x?(x.text??x.raw??''):'';}).join('|'));});
await pg.evaluate(()=>{const p=S.prace.find(p=>/\(D\)/.test(p.name)&&/GRUDZIE/.test(p.name));const ob=p.obiegi.find(o=>o.id==='803-1');ob.rows.filter(r=>runsOn(r,'2026-12-15')).forEach(r=>setCellRaw(p,r.uid,'2026-12-15','63'));afterChange();MECH.invalidate();openTab('y:2026-12-14');});await pg.waitForTimeout(600);
const a=await dump();
await pg.evaluate(()=>sytuNew());await pg.waitForTimeout(800);
const tab=await pg.evaluate(()=>curTabKey());ok('otwarta nowa zakładka 15/16',tab==='y:2026-12-15',tab);
const bb=await dump();const autoRows=await pg.evaluate(()=>{const sh=SimpleSheet.active;return sh.rows.map(r=>{if(!r.id)return 0;const A=sytuAuto('2026-12-15',r.id);return A&&(A.pr||A.pol)?1:0;});});let diff=[];a.forEach((x,i)=>{if(x!==bb[i]&&!autoRows[i])diff.push(i+': '+x.slice(0,80)+' ≠ '+(bb[i]||'').slice(0,80));});
ok('kopia 1:1 (poza pociągiem/położeniem z Pracy na nowy dzień) ('+a.length+' wierszy)',a.length===bb.length&&!diff.length,diff.slice(0,5).join(' || '));
// zmiana w Pracy nie zmienia skopiowanej
await pg.evaluate(()=>{const p=S.prace.find(p=>/\(D\)/.test(p.name)&&/GRUDZIE/.test(p.name));const ob=p.obiegi.find(o=>o.id==='803-1');ob.rows.filter(r=>runsOn(r,'2026-12-16')).forEach(r=>setCellRaw(p,r.uid,'2026-12-16','63'));afterChange();MECH.invalidate();renderSheet();});await pg.waitForTimeout(500);
const cc=await dump();{const au=await pg.evaluate(()=>{const sh=SimpleSheet.active;return sh.rows.map(r=>{if(!r.id)return 0;const A=sytuAuto('2026-12-15',r.id);return A&&(A.pr||A.pol)?1:0;});});const d2=[];bb.forEach((x,i)=>{if(x!==cc[i]&&!au[i])d2.push(i);});ok('Łatka 10.10: po zmianie Pracy zmieniają się TYLKO wiersze pojazdów z Pracy na D+1 (reszta kopii bez zmian)',cc.length===bb.length&&!d2.length,d2.slice(0,5).join(','));}
await pg.keyboard.press('Control+z');await pg.waitForTimeout(500);ok('Ctrl+Z cofa nowy dzień',await pg.evaluate(()=>!S.sytu['2026-12-15']));
ok('bez błędów JS',!errs.length,errs.join(';'));console.log(bad?'WYNIK ZLE':'WYNIK OK');await b.close();})();
