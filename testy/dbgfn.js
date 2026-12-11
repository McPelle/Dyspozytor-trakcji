const { chromium } = require('playwright');
(async()=>{const b=await chromium.launch();const ctx=await b.newContext({viewport:{width:1600,height:1000},acceptDownloads:true});const pg=await ctx.newPage();const errs=[];pg.on('pageerror',e=>errs.push(e.message));await pg.route(/open-meteo|firebase|gstatic/,r=>r.abort());
await pg.goto('file://'+process.env.S+'/build/Dyspozytor_Trakcji_PRS_Gdynia.html');await pg.waitForTimeout(2500);
await pg.evaluate(()=>{window.showSaveFilePicker=undefined;showView('grid');});
await pg.evaluate(()=>{window.__n=[];saveBlob=async(n)=>{window.__n.push(n);return true;};});const names={get length(){return 0}};
const steps=[
 ['Sytuacja miesiąc Excel',()=>{const t=sheetTabsAll().filter(t=>t.key.startsWith('y:'));openTab(t[t.length-1].key);return sytuExport('2026-12');}],
 ['Sytuacja zakładka Excel',()=>{const k=curTabKey();return sytuExport('2026-12',[k[0],k.slice(2)]);}],
 ['Sytuacja zakładka PDF',()=>{const k=curTabKey();return sytuPdf([k],syDocBase('y',k.slice(2)));}],
 ['Liczniki zakładka Excel',()=>{const t=sheetTabsAll().filter(t=>t.key.startsWith('l:'));openTab(t[t.length-1].key);const k=curTabKey();return sytuExport(k.slice(2,9),[k[0],k.slice(2)]);}],
 ['PALIWO Excel',()=>{const t=sheetTabsAll().find(t=>/PALIWO/i.test(t.t||t.title||''));openTab(t.key);return x2ExportSheet();}],
 ['PK+PH Excel',()=>{const t=sheetTabsAll().find(t=>t.key.startsWith('k:'));openTab(t.key);return x2ExportSheet();}],
 ['Praca Excel',()=>exportExcel()],
];
for(const [n,f] of steps){const before=await pg.evaluate(()=>__n.length);try{await pg.evaluate(f);}catch(e){errs.push(n+': '+e.message);}await pg.waitForTimeout(3000);console.log(n.padEnd(26),'→',(await pg.evaluate(b=>__n.slice(b),before)).join(' | ')||'(brak)');}
const all=await pg.evaluate(()=>__n);const bad=all.filter(x=>!/(styczeń|luty|marzec|kwiecień|maj|czerwiec|lipiec|sierpień|wrzesień|październik|listopad|grudzień) 20\d\d/.test(x)||/[_\\/:*?"<>|]/.test(x)||/\./.test(x.replace(/\.(xlsx|pdf|json)$/,'')));
console.log('bledy',errs);console.log(!bad.length&&all.length>=7&&!errs.length?'WYNIK OK':'WYNIK ZLE '+bad);await b.close();})();
