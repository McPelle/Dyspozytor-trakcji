// nocka u góry i na dole tej samej służby (205) – pytanie o drugą nockę (nazwiska fikcyjne). Użycie: node tNocki3.js <html>
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); const pg = await (await b.newContext({ viewport: { width: 1600, height: 900 } })).newPage();
  const errs = []; pg.on('pageerror', e => errs.push(e.message)); await pg.route(/open-meteo|firebase|gstatic/, r => r.abort());
  await pg.goto('file://' + process.argv[2]); await pg.waitForTimeout(3000);
  await pg.evaluate(() => { document.querySelectorAll('.uiov,.modal-bg').forEach(x => x.remove()); showView('grid'); });
  let bad = 0; const ok = (n, c, x) => { console.log((c ? 'OK  ' : 'ZLE ') + n + (x !== undefined ? ' → ' + x : '')); if (!c) bad++; };
  // przygotowanie: w Pracy (D) obieg z kursami rano i wieczorem – rano (do 8:00) i wieczór (od 19:00) = służba 205, środek dnia = 204 (dniówka)
  const info = await pg.evaluate(() => {
    const D = S.prace.find(p => p.cal === 'D');
    let best = null; for (const ob of D.obiegi) { const sp = ob.rows.map(r => rowSpan(r)).filter(Boolean); const early = sp.some(s => s[0] < 300), late = sp.some(s => s[1] > 1380); if (early && late) { best = ob; break; } if (!best && sp.some(s => s[0] < 330) && sp.some(s => s[1] > 1330)) best = ob; }
    for (const r of best.rows) { const sp = rowSpan(r); if (!sp) continue; r.sl = sp[0] < 8 * 60 ? '205' : sp[0] >= 19 * 60 ? '205' : '204'; r.m1 = ''; r.m2 = ''; delete r.mx; }
    S.cur = D.id; S.tab = 'p:' + D.id; save(); renderAll(); openTab('p:' + D.id);
    const s = agsSplit(D, '205'); return { pid: D.id, ob: best.id, split: s ? { top: s.top.size, bot: s.bot.size, t: ageHM(s.topA) + '-' + ageHM(s.topB), b: ageHM(s.botA) + '-' + ageHM(s.botB) } : null };
  });
  ok('służba 205 rozpoznana jako koniec nocki (góra) + początek nocki (dół)', !!info.split, JSON.stringify(info));
  const D0 = await pg.evaluate(pid => JSON.stringify(S.prace.filter(p => p.id !== pid)), info.pid); // inne prace – nie mogą się zmienić
  const parts = () => pg.evaluate(([pid]) => { const p = S.prace.find(x => x.id === pid), s = agsSplit(p, '205'); const all = p.obiegi.flatMap(o => o.rows); const nm = set => [...new Set(all.filter(r => set.has(r.uid)).map(r => r.m1 || '—'))].join(','); return { top: nm(s.top), bot: nm(s.bot), d204: [...new Set(all.filter(r => r.sl === '204').map(r => r.m1 || '—'))].join(',') }; }, [info.pid]);
  const typeAt = async (which, name, alt) => {
    await pg.evaluate(([pid, which]) => { const p = S.prace.find(x => x.id === pid), s = agsSplit(p, '205'); const set = which === 'top' ? s.top : which === 'bot' ? s.bot : null;
      const ri = G.rows.findIndex(r => !r.sum && r.r && (set ? set.has(r.r.uid) : r.r.sl === '204')); const ci = G.cols.findIndex(c => c.k === 'm1'); setSel(ri, ci); paintSel(); $('#gridwrap').focus(); }, [info.pid, which]);
    if (name === '') await pg.keyboard.press('Delete'); else { await pg.keyboard.type(name); await pg.keyboard.press('Enter'); }
    await pg.waitForTimeout(700);
  };
  const dlg = () => pg.evaluate(() => { const d = document.querySelector('.uiov .uimsg'); return d ? d.textContent : ''; });
  const ans = async t => { await pg.click(`.uiov button:has-text("${t}")`); await pg.waitForTimeout(600); };
  // 1. góra 205 = KOWALSKI → tylko góra, pytanie
  await typeAt('top', 'KOWALSKI'); let t = await dlg(); let P = await parts();
  ok('wpis u góry 205: od razu pytanie „drugą nockę z rzędu”', /DRUGĄ NOCKĘ Z RZĘDU/.test(t) && /u góry/.test(t), t.split('\n').slice(0, 3).join(' | '));
  ok('przed odpowiedzią: góra KOWALSKI, dół pusty (nie przeszedł sam)', P.top === 'KOWALSKI' && P.bot === '—', JSON.stringify(P));
  await pg.screenshot({ path: process.argv[3] ? process.argv[3] + '/n1_pytanie.png' : '/dev/null' }).catch(() => { });
  await ans('NIE'); P = await parts(); ok('NIE → dół 205 „—” (myślniki), góra KOWALSKI', P.top === 'KOWALSKI' && P.bot === '—', JSON.stringify(P));
  // 2. dzienna 204 – bez pytania o nockę
  await typeAt('204', 'NOWAK'); t = await dlg(); ok('dniówka 204 – bez pytania', !t, t.split('\n')[0]); P = await parts(); ok('204 = NOWAK we wszystkich kursach 204', P.d204 === 'NOWAK', P.d204);
  if (t) await ans('TAK');
  // 3. dół 205 = WÓJCIK (dół pusty → góra ma KOWALSKIEGO) → bez pytania, góra nietknięta
  await typeAt('bot', 'WÓJCIK'); t = await dlg(); P = await parts();
  ok('wpis na dole, gdy u góry ktoś jest – bez pytania, góra nietknięta', !t && P.top === 'KOWALSKI' && P.bot === 'WÓJCIK', JSON.stringify(P) + ' ' + t.split('\n')[0]);
  // 4. Ctrl+Z ×2 (dół, potem 204) – i góra 205 zmieniona na LEWANDOWSKI: dół pusty → pytanie → TAK → dół LEWANDOWSKI
  await pg.keyboard.press('Control+z'); await pg.waitForTimeout(400); P = await parts(); ok('Ctrl+Z cofa wpis na dole', P.bot === '—', JSON.stringify(P));
  await typeAt('top', 'LEWANDOWSKI'); t = await dlg(); P = await parts();
  ok('zmiana góry przy pustym dole → znów pytanie', /DRUGĄ NOCKĘ/.test(t) && P.top === 'LEWANDOWSKI' && P.bot === '—', JSON.stringify(P));
  await ans('TAK'); P = await parts(); ok('TAK → dół 205 też LEWANDOWSKI (druga nocka z rzędu)', P.top === 'LEWANDOWSKI' && P.bot === 'LEWANDOWSKI', JSON.stringify(P));
  await pg.keyboard.press('Control+z'); await pg.waitForTimeout(400); P = await parts(); ok('Ctrl+Z cofa samo przepisanie na dół', P.top === 'LEWANDOWSKI' && P.bot === '—', JSON.stringify(P));
  // 5. wpis od dołu przy pustej górze → pytanie o górę
  await typeAt('top', ''); await pg.waitForTimeout(300); P = await parts(); ok('Delete u góry czyści tylko górę', P.top === '—' && P.bot === '—', JSON.stringify(P));
  await typeAt('bot', 'ZIELIŃSKI'); t = await dlg(); ok('wpis na dole przy pustej górze → pytanie o górę', /DRUGĄ NOCKĘ/.test(t) && /na dole/.test(t), t.split('\n').slice(0, 2).join(' | '));
  await ans('NIE'); P = await parts(); ok('NIE → góra „—”, dół ZIELIŃSKI', P.top === '—' && P.bot === 'ZIELIŃSKI', JSON.stringify(P));
  // 6. wklejenie nazwiska w górę (Ctrl+V) – ten sam mechanizm
  await pg.evaluate(([pid]) => { const p = S.prace.find(x => x.id === pid), s = agsSplit(p, '205'); const ri = G.rows.findIndex(r => !r.sum && r.r && s.top.has(r.r.uid)); const ci = G.cols.findIndex(c => c.k === 'm1'); setSel(ri, ci); paintSel(); pasteTSV('KAMIŃSKI'); }, [info.pid]);
  await pg.waitForTimeout(700); P = await parts(); t = await dlg();
  ok('wklejenie u góry przy obsadzonym dole – dół nietknięty, bez pytania', P.top === 'KAMIŃSKI' && P.bot === 'ZIELIŃSKI' && !t, JSON.stringify(P));
  ok('inne Prace (C, inne miesiące) nietknięte', D0 === await pg.evaluate(pid => JSON.stringify(S.prace.filter(p => p.id !== pid)), info.pid));
  ok('bez błędów JS', !errs.length, errs.join(';'));
  console.log(bad ? 'WYNIK ZLE ' + bad : 'WYNIK OK'); await b.close();
})().catch(e => { console.log('ZLE wyjątek', e.message); console.log('WYNIK ZLE'); process.exit(1); });
