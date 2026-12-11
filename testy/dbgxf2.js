const { chromium } = require('playwright');
(async()=>{const b=await chromium.launch();const pg=await (await b.newContext({viewport:{width:1600,height:900}})).newPage();const errs=[];pg.on('pageerror',e=>errs.push(e.message));await pg.route(/open-meteo|firebase|gstatic/,r=>r.abort());
await pg.goto('file://'+process.env.S+'/build/Dyspozytor_Trakcji_PRS_Gdynia.html');await pg.waitForTimeout(2500);
let bad=0;const ok=(n,c,x)=>{console.log((c?'OK  ':'ZLE ')+n+(x!==undefined?'  → '+x:''));if(!c)bad++;};
const F=(r,c)=>pg.evaluate(([r,c])=>xfFormulaAt(r,c),[r,c]);const tx=(r,c)=>pg.evaluate(([r,c])=>XA.txt(r,c),[r,c]);
const sel=(r,c,r1,c1)=>pg.evaluate(([r,c,r1,c1])=>{XA.select(r,c,r1,c1);const sh=XA.sh();(sh?sh.wrap:$('#gridwrap')).focus();},[r,c,r1??r,c1??c]);
const type=async(r,c,v)=>{await sel(r,c);await pg.keyboard.type(v);await pg.keyboard.press('Enter');await pg.waitForTimeout(250);};
const key=async k=>{await pg.keyboard.press(k);await pg.waitForTimeout(350);};
await pg.evaluate(()=>{showView('grid');openTab(sheetTabsAll().find(t=>t.key.startsWith('q:')&&monthOfKey(t.key)==='2026-12').key);});await pg.waitForTimeout(700);
const num=(r,c)=>pg.evaluate(([r,c])=>xrNum(XA.txt(r,c)),[r,c]);
await type(0,1,'=C1+D1');await sel(0,1,3,1);await key('Control+d');
ok('Ctrl+D: B2 = =C2+D2',await F(1,1)==='=C2+D2',await F(1,1));ok('Ctrl+D: B4 = =C4+D4 i wynik',await F(3,1)==='=C4+D4'&&await num(3,1)===(await num(3,2))+(await num(3,3)),await tx(3,1));
await sel(0,0);await key('Control+z');ok('Ctrl+Z cofa wypełnienie',!(await F(1,1))&&!(await F(3,1))&&await F(0,1)==='=C1+D1');
await sel(0,1);await key('Control+c');await sel(5,1);await key('Control+v');await pg.waitForTimeout(300);ok('Ctrl+C/V: B6 = =C6+D6',await F(5,1)==='=C6+D6',await F(5,1)+' '+await tx(5,1));
await type(0,1,'=$C$1+D1');await sel(0,1,2,1);await key('Control+d');ok('$: B3 = =$C$1+D3',await F(2,1)==='=$C$1+D3',await F(2,1));
// Ctrl+R
await type(0,4,'=B1*2');await sel(0,4,0,5);await key('Control+r');ok('Ctrl+R: F1 = =C1*2',await F(0,5)==='=C1*2',await F(0,5));
// Ctrl+Enter w kilku
await sel(6,1,8,1);await pg.keyboard.type('=C9*10');await key('Control+Enter');ok('Ctrl+Enter: B7 = =C7*10',await F(6,1)==='=C7*10'&&await num(6,1)===(await num(6,2))*10,await F(6,1)+' '+await tx(6,1));
// F4
await sel(0,6);await pg.keyboard.type('=C1');await key('F4');let v=await pg.evaluate(()=>XA.sh().ed.inp.value);ok('F4 → $C$1',v==='=$C$1',v);await key('F4');v=await pg.evaluate(()=>XA.sh().ed.inp.value);ok('F4 → C$1',v==='=C$1',v);await key('F4');await key('F4');v=await pg.evaluate(()=>XA.sh().ed.inp.value);ok('F4 x4 → C1',v==='=C1',v);await key('Escape');
// zwykłe Ctrl+D bez formuł – bez zmian w działaniu
await type(1,6,'77');await sel(1,6,2,6);await key('Control+d');ok('zwykłe Ctrl+D kopiuje wartość',await tx(2,6)==='77'&&!(await F(2,6)),await tx(2,6));
// Praca: wypełnij w dół
await pg.evaluate(()=>openTab(sheetTabsAll().find(t=>t.key.startsWith('p:')&&monthOfKey(t.key)==='2026-12').key));await pg.waitForTimeout(900);
const g=await pg.evaluate(()=>{const km=G.cols.findIndex(c=>c.k==='km'),uw=G.cols.findIndex(c=>c.k==='uw');const rs=[];G.rows.forEach((r,i)=>{if(!r.sum&&r.r&&rs.length<4)rs.push(i);});return {km,uw,rs};});
const A=(r,c)=>pg.evaluate(([r,c])=>xfAddr(r,c),[r,c]);
await type(g.rs[0],g.uw,'='+await A(g.rs[0],g.km)+'*2');await sel(g.rs[0],g.uw,g.rs[2],g.uw);await key('Control+d');
const want=await A(g.rs[2],g.km);ok('Praca Ctrl+D: formuła przesunięta',await F(g.rs[2],g.uw)==='='+want+'*2',await F(g.rs[2],g.uw));
console.log('BŁĘDY STRONY:',errs.slice(0,5));console.log(bad||errs.length?'WYNIK: '+bad+' BŁĘDÓW':'WYNIK OK');await b.close();})();
