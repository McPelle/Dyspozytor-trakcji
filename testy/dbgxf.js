const { chromium } = require('playwright');
(async()=>{const b=await chromium.launch();const pg=await (await b.newContext({viewport:{width:1600,height:900}})).newPage();const errs=[];pg.on('pageerror',e=>errs.push(e.message));await pg.route(/open-meteo|firebase|gstatic/,r=>r.abort());
await pg.goto('file://'+process.env.S+'/build/Dyspozytor_Trakcji_PRS_Gdynia.html');await pg.waitForTimeout(2500);
let bad=0;const ok=(n,c,x)=>{console.log((c?'OK  ':'ZLE ')+n+(x!==undefined?'  → '+x:''));if(!c)bad++;};
const tx=(r,c)=>pg.evaluate(([r,c])=>XA.txt(r,c),[r,c]);
const sel=(r,c)=>pg.evaluate(([r,c])=>{XA.select(r,c);const sh=XA.sh();(sh?sh.wrap:$('#gridwrap')).focus();},[r,c]);
const type=async(r,c,v)=>{await sel(r,c);await pg.keyboard.type(v);await pg.keyboard.press('Enter');await pg.waitForTimeout(250);};
const key=async k=>{await pg.keyboard.press(k);await pg.waitForTimeout(300);};
// ---------- PARAMETRY ----------
await pg.evaluate(()=>{showView('grid');openTab(sheetTabsAll().find(t=>t.key.startsWith('q:')&&monthOfKey(t.key)==='2026-12').key);});await pg.waitForTimeout(700);
const C1=await tx(0,2),D1=await tx(0,3);
await type(0,1,'=C1+D1');ok('=C1+D1',await tx(0,1)===String(+C1+ +D1),await tx(0,1));
ok('pasek fx pokazuje formułę',(await pg.evaluate(()=>{XA.select(0,1);return fxCur().val;}))==='=C1+D1');
await type(0,2,'500');ok('przeliczenie po zmianie C1',await tx(0,1)===String(500+ +D1),await tx(0,1));
await sel(0,0);await key('Control+z');ok('Ctrl+Z cofa zmianę i przeliczenie',await tx(0,2)===C1&&await tx(0,1)===String(+C1+ +D1),(await tx(0,2))+' / '+(await tx(0,1)));
await key('Control+z');ok('Ctrl+Z cofa formułę',await tx(0,1)!==String(+C1+ +D1)&&!(await pg.evaluate(()=>xfFormulaAt(0,1))),await tx(0,1));
await key('Control+y');await key('Control+y');ok('Ctrl+Y przywraca',await tx(0,2)==='500'&&await tx(0,1)===String(500+ +D1)&&(await pg.evaluate(()=>xfFormulaAt(0,1)))==='=C1+D1',await tx(0,1));
// F2 pokazuje formułę
await sel(0,1);await key('F2');ok('F2 pokazuje formułę',(await pg.evaluate(()=>XA.sh().ed&&XA.sh().ed.inp.value))==='=C1+D1');await key('Escape');
// Pokaż formuły
await sel(0,0);await key('Control+Backquote');ok('Ctrl+` pokazuje formułę w komórce',(await pg.evaluate(()=>XA.sh().tds[0][1].textContent))==='=C1+D1');await key('Control+Backquote');ok('Ctrl+` wraca do wyniku',(await pg.evaluate(()=>XA.sh().tds[0][1].textContent)).includes(String(500+ +D1)));
// nadpisanie
await type(0,1,'100');ok('wpis wartości usuwa formułę',!(await pg.evaluate(()=>xfFormulaAt(0,1))));await type(0,2,'600');ok('…i nie przelicza już',await tx(0,1)==='100');
// funkcje
await type(1,1,'=SUMA(B1:B3)');const ex=[0,1,2].map(i=>0);const s3=await pg.evaluate(()=>[0,1,2].reduce((s,r)=>s+(r===1?0:xrNum(XA.txt(r,1))||0),0));ok('=SUMA(B1:B3) (cykl? nie – B2 to ona sama)',['#CYKL!'].includes(await tx(1,1)),await tx(1,1));
await type(1,1,'=SUMA(C1:C3)');ok('=SUMA(C1:C3)',await tx(1,1)===String(await pg.evaluate(()=>[0,1,2].reduce((s,r)=>s+(xrNum(XA.txt(r,2))||0),0))),await tx(1,1));
await type(2,1,'=JEŻELI(C1>100;"dużo";"mało")');ok('JEŻELI',await tx(2,1)==='dużo',await tx(2,1));
await type(3,1,'=1/0');ok('dzielenie przez 0',await tx(3,1)==='#DZIEL/0!',await tx(3,1));
await type(4,1,'=ŚREDNIA(C1:C2)*2');ok('ŚREDNIA*2',await tx(4,1)===String((await pg.evaluate(()=>(xrNum(XA.txt(0,2))+xrNum(XA.txt(1,2)))))),await tx(4,1));
await type(5,1,'=ZAOKR(10/3;2)');ok('ZAOKR',await tx(5,1)==='3,33'||await tx(5,1)==='3.33',await tx(5,1));
await type(6,1,'=LICZ.JEŻELI(A1:A9;"EN57")');ok('LICZ.JEŻELI',+(await tx(6,1))>=1,await tx(6,1));
await type(7,1,'=XYZ(1)');ok('nieznana funkcja → #NAZWA?',await tx(7,1)==='#NAZWA?',await tx(7,1));
// łańcuch: B3 zależy od C1; zmiana C1 → B2 (SUMA C) i B3
await type(0,2,'50');ok('łańcuch: JEŻELI przelicza',await tx(2,1)==='mało',await tx(2,1));
// ręczne obliczanie
await pg.evaluate(()=>xfManual(true));await type(0,2,'700');ok('ręczne: bez przeliczenia',await tx(2,1)==='mało');await sel(0,0);await key('F9');ok('F9 przelicza',await tx(2,1)==='dużo',await tx(2,1));await pg.evaluate(()=>xfManual(false));
// śledzenie
await sel(1,1);await pg.evaluate(()=>xfTracePrec());ok('Śledź poprzedniki – ramki',(await pg.evaluate(()=>document.querySelectorAll('.xf-hl').length))>=2);
await sel(0,2);await pg.evaluate(()=>xfTraceDep());ok('Śledź zależności – ramki',(await pg.evaluate(()=>document.querySelectorAll('.xf-hl').length))>=3);await pg.evaluate(()=>xfClearHl());
// Delete czyści formułę
await sel(2,1);await key('Delete');ok('Delete usuwa formułę',!(await pg.evaluate(()=>xfFormulaAt(2,1))));
// trwałość po przeładowaniu
await pg.evaluate(()=>save(true));await pg.reload();await pg.waitForTimeout(2500);await pg.evaluate(()=>{showView('grid');openTab(sheetTabsAll().find(t=>t.key.startsWith('q:')&&monthOfKey(t.key)==='2026-12').key);});await pg.waitForTimeout(700);
ok('formuła zostaje po ponownym otwarciu',(await pg.evaluate(()=>xfFormulaAt(1,1)))==='=SUMA(C1:C3)');
await type(1,2,'1');ok('…i dalej przelicza',await tx(1,1)===String(await pg.evaluate(()=>[0,1,2].reduce((s,r)=>s+(xrNum(XA.txt(r,2))||0),0))),await tx(1,1));
// ---------- PRACA D ----------
await pg.evaluate(()=>{openTab(sheetTabsAll().find(t=>t.key.startsWith('p:')&&monthOfKey(t.key)==='2026-12').key);});await pg.waitForTimeout(900);
const g=await pg.evaluate(()=>{const km=G.cols.findIndex(c=>c.k==='km'),uw=G.cols.findIndex(c=>c.k==='uw');const rs=[];G.rows.forEach((r,i)=>{if(!r.sum&&r.r&&rs.length<4)rs.push(i);});return {km,uw,rs};});
const A=(r,c)=>pg.evaluate(([r,c])=>xfAddr(r,c),[r,c]);
const f='=SUMA('+await A(g.rs[0],g.km)+':'+await A(g.rs[2],g.km)+')';
const sumKm=async()=>pg.evaluate(([a,b,k])=>{let s=0;for(let r=a;r<=b;r++)s+=xrNum(XA.txt(r,k))||0;return Math.round(s*1e6)/1e6;},[g.rs[0],g.rs[2],g.km]);
await type(g.rs[3],g.uw,f);const want=String(await sumKm()).replace('.',',');ok('Praca: '+f+' w uwagach',await tx(g.rs[3],g.uw)===want,await tx(g.rs[3],g.uw)+' (oczek. '+want+')');
await type(g.rs[1],g.km,'99');const want2=String(await sumKm()).replace('.',',');ok('Praca: zmiana km przelicza',await tx(g.rs[3],g.uw)===want2,await tx(g.rs[3],g.uw)+' (oczek. '+want2+')');
await sel(0,0);await key('Control+z');ok('Praca: Ctrl+Z',await tx(g.rs[3],g.uw)===want,await tx(g.rs[3],g.uw));
await key('Control+z');ok('Praca: Ctrl+Z usuwa formułę',!(await pg.evaluate(([r,c])=>xfFormulaAt(r,c),[g.rs[3],g.uw])));
// zwykła praca bez formuł – nic się nie zmienia w działaniu
const n0=await pg.evaluate(()=>undoStack.length);await type(g.rs[0],g.uw,'test');ok('zwykły wpis = 1 krok cofania',(await pg.evaluate(()=>undoStack.length))===n0+1);await key('Control+z');
// Sytuacja – nietknięta
await pg.evaluate(()=>{openTab(sheetTabsAll().find(t=>t.key.startsWith('y:')).key);});await pg.waitForTimeout(800);ok('Sytuacja otwiera się, brak formuł',await pg.evaluate(()=>XA.ok()&&xfPos().at.size===0));
await pg.evaluate(()=>{openTab(sheetTabsAll().find(t=>t.key.startsWith('q:')&&monthOfKey(t.key)==='2026-12').key);});await pg.waitForTimeout(600);await type(8,1,'=> zjazd');ok('tekst „=> zjazd” zostaje tekstem',await tx(8,1)==='=> zjazd'&&!(await pg.evaluate(()=>xfFormulaAt(8,1))),await tx(8,1));
console.log('BŁĘDY STRONY:',errs.slice(0,5));console.log(bad?'WYNIK: '+bad+' BŁĘDÓW':'WYNIK OK');await b.close();})();
