const { chromium } = require('playwright');
(async()=>{const b=await chromium.launch();const pg=await (await b.newContext()).newPage();const errs=[];pg.on('pageerror',e=>errs.push(e.message));await pg.route(/open-meteo|firebase|gstatic/,r=>r.abort());
await pg.goto('file://'+process.env.S+'/build/Dyspozytor_Trakcji_PRS_Gdynia.html');await pg.waitForTimeout(2500);
console.log(await pg.evaluate(()=>{const out=[];let bad=0,n=0;const dep=t=>/post/i.test(t||'')?'GP':/cis/i.test(t||'')?'CIS':'';
 for(const p of S.prace.filter(p=>/GRUDZIEŃ/.test(p.name))){
  const d1=calDates(p.cal,p.from,p.to).find(d=>d>'2026-12-14'); const d=addDays(d1,-1); const veh=S.fleet[0].id;
  for(const ob of p.obiegi){
   for(const q of S.prace) for(const o of q.obiegi) for(const r of o.rows){const c=q.cells[r.uid];if(c){delete c[d1];delete c[d];}}
   const rows=ob.rows.filter(r=>runsOn(r,d1)).sort((a,b)=>syMin(a.odj)-syMin(b.odj)); if(!rows.length)continue; for(const r of rows)(p.cells[r.uid]||={})[d1]=veh;
   const ti=rows.findIndex(r=>r.nr&&/^R/i.test(r.rodz||'')); const tr=rows[ti]; const cand=tr?rows.slice(0,ti).filter(x=>x.nr&&/^P/i.test(x.rodz||'')&&dep(x.od)&&normNr(x.nr)!==normNr(tr.nr)):[];
   const line=[];
   for(const pos of ['GDYNIA POST.','GDYNIA CIS.','GDAŃSK GŁ.','']){
     (S.sytu||={})[d]=S.sytu[d]||{}; if(pos)S.sytu[d][veh]={pol:pos,_c:{pol:1}}; else delete S.sytu[d][veh];
     MECH.invalidate(); _syAU=null; const res=sytuAuto(d,veh);
     let w=null; if(cand.length){ if(pos) w=cand.filter(x=>dep(x.od)===dep(pos)).pop(); else if(new Set(cand.map(x=>dep(x.od))).size===1) w=cand[cand.length-1]; }
     const exp=tr?(w?w.nr+' - ':'')+tr.nr:res.pr; n++; const ok=res.pr===exp; if(!ok)bad++;
     line.push(`${pos||'nieznane'}: ${res.pr}${ok?'':' (oczek. '+exp+')'}`);
   }
   out.push(`${p.name.replace(' 2026','')} ${ob.id.padEnd(7)} ${line.join(' | ')}`);
   for(const r of rows)delete p.cells[r.uid][d1];}}
 return out.join('\n')+`\nSPRAWDZEŃ: ${n}, BŁĘDÓW: ${bad}`;}),errs);await b.close();})();
