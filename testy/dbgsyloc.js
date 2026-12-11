const { chromium } = require('playwright');
(async()=>{const b=await chromium.launch();const pg=await (await b.newContext({viewport:{width:1600,height:900}})).newPage();const errs=[];pg.on('pageerror',e=>errs.push(e.message));await pg.route(/open-meteo|firebase|gstatic/,r=>r.abort());
await pg.goto('file://'+process.env.S+'/build/Dyspozytor_Trakcji_PRS_Gdynia.html');await pg.waitForTimeout(2500);
const r=await pg.evaluate(async()=>{const out={n:0,bad:[],ex:[],pr:0,prBad:[]};const d1='2026-12-15',d2='2026-12-16';
 const day=d1; const fleet=sytuRows(day).filter(x=>!x.lbl&&!x.hala&&x.id&&!x.x);
 const tokOf=id=>{const c=[id,String(id).replace(/^\D+/,''),String(id).split('-').pop(),String(id).replace(/\D/g,'').slice(-3),String(id).replace(/\D/g,'')];return c.find(t=>t&&resolveVeh2(t)===id)||null;};
 // dyspozytor wpisuje pojazdy do obiegów w Pracy na dwa dni (D i C)
 const used=new Set();const plan=[];
 for(const p of S.prace)for(const ob of p.obiegi){const A=ob.rows.filter(r=>runsOn(r,d1)&&!r.strike),B=ob.rows.filter(r=>runsOn(r,d2)&&!r.strike);if(!A.length||!pracaDates(p).includes(d1))continue;
  const veh=fleet.find(v=>!used.has(v.id)&&tokOf(v.id));if(!veh)break;used.add(veh.id);const t=tokOf(veh.id);plan.push({p,ob,veh,t,A,B});if(plan.length>=40)break;}
 for(const x of plan){const S0=S.cur;S.cur=x.p.id;applyChanges([...x.A.map(r=>({u:r.uid,f:'d:'+d1,v:x.t})),...(pracaDates(x.p).includes(d2)?x.B.map(r=>({u:r.uid,f:'d:'+d2,v:x.t})):[])],'test');S.cur=S0;}
 MECH.invalidate&&MECH.invalidate();
 for(const x of plan){const row=fleet.find(v=>v.id===x.veh.id);const L=x.A.slice().sort((a,b)=>syMin(a.odj)-syMin(b.odj));const want=sytuSt(L[L.length-1].do),got=sytuGet(day,row,'pol');out.n++;
  if(got!==want)out.bad.push(x.veh.id+' (obieg '+x.ob.id+'): jest „'+got+'”, powinno „'+want+'”');
  const B=x.B.slice().sort((a,b)=>syMin(a.odj)-syMin(b.odj)).filter(r=>r.nr);if(B.length&&pracaDates(x.p).includes(d2)){const pr=sytuGet(day,row,'pr');out.pr++;const tr=B.find(r=>/^R/i.test(r.rodz||''))||B.find(r=>!/MAN|^P/i.test(r.rodz||''))||B[0];if(!String(pr).includes(String(tr.nr)))out.prBad.push(x.veh.id+': praca „'+pr+'”, pierwszy pociąg '+tr.nr);}
  if(out.ex.length<8)out.ex.push(x.veh.id+' obieg '+x.ob.id+': ostatni kurs '+L[L.length-1].nr+' → '+L[L.length-1].do+' ⇒ Położenie: '+got+' | PRACA: '+sytuGet(day,row,'pr'));}
 // wpis ręczny ma pierwszeństwo, Ctrl+Z
 const x=plan[0];const row=fleet.find(v=>v.id===x.veh.id);sytuSet&&0;S.sytu[day]=S.sytu[day]||{};const keep=JSON.stringify(S.sytu[day][row.id]||null);S.sytu[day][row.id]=Object.assign({},S.sytu[day][row.id]||{},{pol:'HALA RĘCZNIE'});out.reczny=sytuGet(day,row,'pol');S.sytu[day][row.id]=JSON.parse(keep);if(S.sytu[day][row.id]===null)delete S.sytu[day][row.id];
 return out;});
console.log('sprawdzonych położeń:',r.n,'błędów:',r.bad.length,'| sprawdzonych PRACA nazajutrz:',r.pr,'błędów:',r.prBad.length,'| wpis ręczny:',r.reczny);
r.bad.slice(0,10).forEach(x=>console.log(' ZLE',x));r.prBad.slice(0,10).forEach(x=>console.log(' ZLE',x));r.ex.forEach(x=>console.log(' przykład:',x));
const ok=r.n>0&&!r.bad.length&&!r.prBad.length&&r.reczny==='HALA RĘCZNIE'&&!errs.length;console.log('BŁĘDY STRONY:',errs.slice(0,3));console.log(ok?'WYNIK OK':'WYNIK BŁĘDY');await b.close();})();
