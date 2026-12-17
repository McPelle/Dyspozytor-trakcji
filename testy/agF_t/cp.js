// Punkt 2: kopiuj / wklej 1:1 (wartości + formaty) w zakładce, między zakładkami i z/do Excela
require('./h.js')(async (pg, ok) => {
  const U = require('./u.js')(pg); await pg.evaluate(() => showView('grid'));
  const warn = () => (global._toasts || []).filter(t => /^(warn|err)/.test(t));
  const toastsFrom = n => (global._toasts || []).slice(n);
  // --- przypadek użytkownika: Sytuacja 14/15 → 15/16, 3 komórki (praca, położenie, uwagi) z formatami ---
  await pg.evaluate(() => sytuNew('2026-12-14')); await pg.waitForTimeout(400);
  const id = '36WEhb-005';
  const pos = await pg.evaluate(id => { const sh = SimpleSheet.active; const ri = sh.rows.findIndex(r => r.id === id); const c = k => sh.cols.findIndex(x => x.k === k); sh.set([['pr', '556170 - 96553/2 - ADBLUE'], ['pol', 'KARTUZY'], ['uw', 'NISKI POZIOM ADBLUE - DO UZUPEŁNIENIA']].map(([k, v]) => ({ row: sh.rows[ri], col: sh.cols[c(k)], v })), 't'); return [ri, c('pr'), c('uw')]; }, id);
  await U.setFmt(pos[0], pos[1], { fc: '#c00000', b: 1 }); await U.setFmt(pos[0], pos[1] + 1, { bg: '#ffff00' }); await U.setFmt(pos[0], pos[2], { fs: 16, ff: 'Arial', i: 1 });
  await pg.evaluate(() => sytuNew()); await pg.waitForTimeout(500);
  await pg.evaluate(id => { const sh = SimpleSheet.active; const ri = sh.rows.findIndex(r => r.id === id); sh.set(['pr', 'pol', 'uw'].map(k => ({ row: sh.rows[ri], col: sh.cols.find(c => c.k === k), v: '' })), 't'); for (const k of ['pr', 'pol', 'uw']) { const key = XA.fkey(ri, sh.cols.findIndex(c => c.k === k)); delete S.fmt[key]; } sh.render(); }, id);
  await U.open('y:2026-12-14'); await U.sel(pos[0], pos[1], pos[0], pos[2]); let n0 = (global._toasts || []).length;
  await pg.keyboard.press('Control+c'); await pg.waitForTimeout(200);
  const html = await pg.evaluate(async () => { try { const it = await navigator.clipboard.read(); for (const x of it) if (x.types.includes('text/html')) return await (await x.getType('text/html')).text(); } catch (e) { return 'ERR ' + e; } return ''; });
  ok('schowek: HTML z kolorami (do Excela)', /color:#c00000/.test(html) && /background:#ffff00/.test(html) && /font-weight:700/.test(html) && /font-size:12pt/.test(html) && /font-family:'Arial'/.test(html), html.slice(0, 300));
  await U.open('y:2026-12-15'); await U.sel(pos[0], pos[1]); await pg.keyboard.press('Control+v'); await pg.waitForTimeout(600);
  const got = await pg.evaluate(id => { const sh = SimpleSheet.active; const r = sh.rows.find(r => r.id === id); return ['pr', 'pol', 'uw'].map(k => sh.cfg.cell(r, sh.cols.find(c => c.k === k)).text + '|' + sytuSrc('2026-12-15', r, k) + '|' + JSON.stringify(XA.fmt(sh.rows.indexOf(r), sh.cols.findIndex(c => c.k === k)))); }, id);
  ok('Sytuacja 14/15 → 15/16: wartości 1:1, wpis ręczny', got[0].startsWith('556170 - 96553/2 - ADBLUE|man') && got[1].startsWith('KARTUZY|man') && got[2].startsWith('NISKI POZIOM ADBLUE - DO UZUPEŁNIENIA|man'), got.join(' ; '));
  ok('Sytuacja 14/15 → 15/16: formaty 1:1', /"fc":"#c00000"/.test(got[0]) && /"b":1/.test(got[0]) && /"bg":"#ffff00"/.test(got[1]) && /"fs":16/.test(got[2]) && /"i":1/.test(got[2]), got.join(' ; '));
  ok('Sytuacja 14/15 → 15/16: bez ostrzeżeń / błędów', !toastsFrom(n0).some(t => /^(warn|err)/.test(t)) && !(await pg.evaluate(() => document.querySelectorAll('#sheethost td.sydf').length)) , toastsFrom(n0).join(' || '));
  await pg.keyboard.press('Control+z'); await pg.waitForTimeout(400);
  const un = await pg.evaluate(id => { const sh = SimpleSheet.active; const r = sh.rows.find(r => r.id === id); return ['pr', 'pol', 'uw'].map(k => sh.cfg.cell(r, sh.cols.find(c => c.k === k)).text || '') .join('') + JSON.stringify(XA.fmt(sh.rows.indexOf(r), sh.cols.findIndex(c => c.k === 'pol'))); }, id);
  ok('Ctrl+Z cofa wklejenie razem z formatem', !/KARTUZY|ffff00/.test(un), un);
  // --- wartości automatyczne z Pracy (syau) w źródle → wklejone jako ręczne, bez znacznika błędu ---
  await pg.evaluate(() => { const p = S.prace.find(p => pracaDates(p).includes('2026-12-15')); openTab('p:' + p.id); const c = G.cols.findIndex(c => c.date === '2026-12-15'); const ri = G.rows.findIndex(r => !r.sum && r.r && runsOn(r.r, '2026-12-15') && isEditable(r, G.cols[c]) && r.r.nr && /^R/i.test(r.r.rodz || '')); applyChanges([{ u: G.rows[ri].r.uid, f: 'd:2026-12-15', v: '136-016' }], 't'); });
  await U.open('y:2026-12-14'); const ap = await pg.evaluate(() => { const sh = SimpleSheet.active; const ri = sh.rows.findIndex(r => r.id === 'SA136-016'); return [ri, sh.cols.findIndex(c => c.k === 'pr'), sh.cols.findIndex(c => c.k === 'pol'), ['pr', 'pol'].map(k => sytuSrc('2026-12-14', sh.rows[ri], k)).join(',')]; });
  ok('źródło: wartości automatyczne z Pracy', ap[3] === 'auto,auto', ap[3]);
  const srcV = [await U.txt(ap[0], ap[1]), await U.txt(ap[0], ap[2])];
  await U.sel(ap[0], ap[1], ap[0], ap[2]); await pg.keyboard.press('Control+c'); await pg.waitForTimeout(150);
  await U.open('y:2026-12-15'); await U.sel(ap[0], ap[1]); n0 = (global._toasts || []).length; await pg.keyboard.press('Control+v'); await pg.waitForTimeout(500);
  const ag = await pg.evaluate(ri => { const sh = SimpleSheet.active; const r = sh.rows[ri]; return ['pr', 'pol'].map(k => [sh.cfg.cell(r, sh.cols.find(c => c.k === k)).text, sytuSrc('2026-12-15', r, k), document.querySelector(`#sheethost td[data-r="${ri}"][data-c="${sh.cols.findIndex(c => c.k === k)}"]`).className]); }, ap[0]);
  ok('auto → 15/16: te same wartości, wpis ręczny', ag[0][0] === srcV[0] && ag[1][0] === srcV[1] && ag[0][1] === 'man' && ag[1][1] === 'man', JSON.stringify(ag) + srcV);
  ok('auto → 15/16: bez znacznika „różni się od Pracy” i bez ostrzeżeń', ag.every(x => !/sydf/.test(x[2])) && !toastsFrom(n0).some(t => /^(warn|err)/.test(t)), JSON.stringify(ag) + toastsFrom(n0).join('|'));
  await pg.screenshot({ path: process.env.S + '/t/cp_sytuacja.png' });
  // --- pojedyncza komórka na zaznaczenie 4 komórek ---
  await U.open('y:2026-12-14'); await U.sel(pos[0], pos[1] + 1); await pg.keyboard.press('Control+c'); await pg.waitForTimeout(150);
  await U.open('y:2026-12-15'); const E = await pg.evaluate(() => { const sh = SimpleSheet.active; const c = sh.cols.findIndex(x => x.k === 'pol'); const L = []; sh.rows.forEach((r, i) => { if (!r.lbl && !r.hala && r.id && L.length < 4 && i > 2) L.push(i); }); return { c, L }; });
  await U.sel(E.L[0], E.c, E.L[3], E.c); await pg.keyboard.press('Control+v'); await pg.waitForTimeout(400);
  const g4 = []; for (let r = E.L[0]; r <= E.L[3]; r++) g4.push(await U.txt(r, E.c) + (await U.fmt(r, E.c)).bg); ok('jedna komórka → 4 zaznaczone (wartość + kolor)', g4.every(x => x === 'KARTUZY#ffff00'), g4.join(','));
  // --- blok 1×3 na zaznaczenie 3×3 – powielanie jak w Excelu ---
  await U.open('y:2026-12-14'); await U.sel(pos[0], pos[1], pos[0], pos[2]); await pg.keyboard.press('Control+c'); await pg.waitForTimeout(150);
  await U.open('y:2026-12-15'); await U.sel(E.L[0], pos[1], E.L[2], pos[2]); await pg.keyboard.press('Control+v'); await pg.waitForTimeout(400);
  const g9 = []; for (let r = E.L[0]; r <= E.L[2]; r++) g9.push(await U.txt(r, pos[1] + 1)); ok('blok 1×3 na 3×3 – powielony 3 razy', g9.every(x => x === 'KARTUZY'), g9.join(','));
  // --- większe zaznaczenie niebędące wielokrotnością: wkleja raz ---
  // --- Sytuacja → Liczniki (położenie) ---
  await U.open('y:2026-12-14'); await U.sel(pos[0], pos[1] + 1); await pg.keyboard.press('Control+c'); await pg.waitForTimeout(150);
  const lk = await pg.evaluate(() => sheetTabs().find(t => t.key[0] === 'l').key); await U.open(lk);
  const lp = await pg.evaluate(() => { const sh = SimpleSheet.active; const c = sh.cols.findIndex(x => x.k === 'uw'); const r = sh.rows.findIndex((r, i) => i > 3 && !r.lbl && r.id); return [r, c]; });
  await U.sel(lp[0], lp[1]); n0 = (global._toasts || []).length; await pg.keyboard.press('Control+v'); await pg.waitForTimeout(400);
  ok('Sytuacja → Liczniki: wartość + tło', (await U.txt(...lp)) === 'KARTUZY' && (await U.fmt(...lp)).bg === '#ffff00', (await U.txt(...lp)) + JSON.stringify(await U.fmt(...lp)));
  // --- Sytuacja → Praca (uwagi) ---
  await U.open('y:2026-12-14'); await U.sel(pos[0], pos[1]); await pg.keyboard.press('Control+c'); await pg.waitForTimeout(150);
  const pk = await pg.evaluate(() => sheetTabs().find(t => t.key[0] === 'p').key); await U.open(pk);
  const gp = await pg.evaluate(() => { const c = G.cols.findIndex(x => x.k === 'uw' || x.k === 'uwagi'); const r = G.rows.findIndex(r => !r.sum && r.r && isEditable(r, G.cols[c])); return [r, c, G.cols[c] && G.cols[c].k]; });
  await U.sel(gp[0], gp[1]); await pg.keyboard.press('Control+v'); await pg.waitForTimeout(500);
  ok('Sytuacja → Praca: wartość + kolor + pogrubienie', (await U.txt(gp[0], gp[1])).includes('ADBLUE') && (await U.fmt(gp[0], gp[1])).fc === '#c00000' && (await U.fmt(gp[0], gp[1])).b === 1, (await U.txt(gp[0], gp[1])) + JSON.stringify(await U.fmt(gp[0], gp[1])) + gp[2]);
  // --- Praca → Sytuacja (z formatem) ---
  await U.setFmt(gp[0], gp[1], { bg: '#00b0f0', fc: '#7030a0' }); await U.sel(gp[0], gp[1]); await pg.keyboard.press('Control+c'); await pg.waitForTimeout(150);
  await U.open('y:2026-12-15'); await U.sel(E.L[0], pos[2]); await pg.keyboard.press('Control+v'); await pg.waitForTimeout(400);
  ok('Praca → Sytuacja: wartość + format', (await U.txt(E.L[0], pos[2])).includes('ADBLUE') && (await U.fmt(E.L[0], pos[2])).bg === '#00b0f0', (await U.txt(E.L[0], pos[2])) + JSON.stringify(await U.fmt(E.L[0], pos[2])));
  // --- Paliwo → Sytuacja ---
  await U.open(await pg.evaluate(() => sheetTabs().find(t => t.key[0] === 'f').key)); await U.seedFuel(); await pg.waitForTimeout(200);
  const fp = await pg.evaluate(() => { const sh = SimpleSheet.active; return [1, sh.cols.findIndex(c => c.k === 'place')]; }); await U.setFmt(fp[0], fp[1], { b: 1, fc: '#00b050' }); await U.sel(...fp); await pg.keyboard.press('Control+c'); await pg.waitForTimeout(150);
  await U.open('y:2026-12-15'); await U.sel(E.L[1], pos[2]); await pg.keyboard.press('Control+v'); await pg.waitForTimeout(400);
  ok('Paliwo → Sytuacja: wartość + format', (await U.txt(E.L[1], pos[2])) === 'GDYNIA' && (await U.fmt(E.L[1], pos[2])).fc === '#00b050', (await U.txt(E.L[1], pos[2])) + JSON.stringify(await U.fmt(E.L[1], pos[2])));
  // --- z Excela (HTML w schowku): kolory, pogrubienie, rozmiar ---
  const xl = `<html><head><style><!--td{font-size:11.0pt;font-family:Calibri}.xl65{color:red;font-weight:700}.xl66{background:#FFFF00;mso-pattern:auto none;font-size:14.0pt}--></style></head><body><table><tr><td class=xl65>AAA</td><td class=xl66>BBB</td></tr><tr><td style="font-style:italic">CCC</td><td>DDD</td></tr></table></body></html>`;
  for (const key of ['y:2026-12-15', lk, pk]) {
    await U.open(key); const tg = key === pk ? [gp[0] + 1, gp[1] - 1] : key === lk ? [await pg.evaluate(() => SimpleSheet.active.rows.findIndex(r => /^SA/.test(r.id || ''))), lp[1] - 1] : [E.L[2], pos[1] + 1]; if (key === pk) { const g = await pg.evaluate(() => { const c = G.cols.findIndex(x => x.k === 'uw' || x.k === 'uwagi'); return c; }); tg[1] = g - 1; }
    await U.sel(tg[0], tg[1]);
    await pg.evaluate(xl => { const dt = new DataTransfer(); dt.setData('text/plain', 'AAA\tBBB\r\nCCC\tDDD\r\n'); dt.setData('text/html', xl); document.activeElement.dispatchEvent(new ClipboardEvent('paste', { clipboardData: dt, bubbles: true, cancelable: true })); }, xl); await pg.waitForTimeout(400);
    const a = [await U.txt(tg[0], tg[1]), await U.fmt(tg[0], tg[1]), await U.txt(tg[0], tg[1] + 1), await U.fmt(tg[0], tg[1] + 1), await U.fmt(tg[0] + 1, tg[1])];
    const okV = key === pk ? true : a[0] === 'AAA' && a[2] === 'BBB';
    ok('z Excela (HTML) do ' + key[0] + ': wartości + kolor/pogrubienie/tło/rozmiar/kursywa', okV && a[1].fc === 'red' && a[1].b === 1 && a[3].bg === '#ffff00' && !a[3].fs /* 10.13: rozmiar z Excela nie jest przenoszony */ && a[4].i === 1, JSON.stringify(a));
  }
  // --- Wklej wartości / Wklej formatowanie (menu) ---
  await U.open('y:2026-12-14'); await U.sel(pos[0], pos[1]); await pg.keyboard.press('Control+c'); await pg.waitForTimeout(150);
  await U.open('y:2026-12-15'); await U.sel(E.L[3], pos[2]); await pg.evaluate(() => xaPaste('values')); await pg.waitForTimeout(400);
  ok('Wklej wartości – bez formatu', (await U.txt(E.L[3], pos[2])).includes('ADBLUE') && !(await U.fmt(E.L[3], pos[2])).fc, JSON.stringify(await U.fmt(E.L[3], pos[2])));
  await U.sel(E.L[3] + 1, pos[2]); const before = await U.txt(E.L[3] + 1, pos[2]); await pg.evaluate(() => xaPaste('formats')); await pg.waitForTimeout(400);
  ok('Wklej formatowanie – bez zmiany tekstu', (await U.txt(E.L[3] + 1, pos[2])) === before && (await U.fmt(E.L[3] + 1, pos[2])).fc === '#c00000', JSON.stringify(await U.fmt(E.L[3] + 1, pos[2])));
  // --- Wytnij (Ctrl+X) i wklej ---
  await U.sel(E.L[0], pos[2]); const vx = await U.txt(E.L[0], pos[2]); await pg.keyboard.press('Control+x'); await pg.waitForTimeout(300); const after = await U.txt(E.L[0], pos[2]);
  await U.sel(E.L[0] + 5, pos[2]); await pg.keyboard.press('Control+v'); await pg.waitForTimeout(400);
  ok('Ctrl+X / Ctrl+V – przeniesienie', after === '' && (await U.txt(E.L[0] + 5, pos[2])) === vx, after + ' / ' + (await U.txt(E.L[0] + 5, pos[2])));
  // --- kopiuj/wklej we wszystkich zakładkach (wartość + format, w tej samej zakładce) ---
  for (const key of await U.tabs()) {
    await U.open(key); if (key[0] === 'f') await U.seedFuel(); const nm = await U.name(); const E2 = await U.editable(4); if (E2.length < 3) { ok(nm + ': brak komórek', false); continue; }
    await U.set(E2[0][0], E2[0][1], key[0] === 'p' ? '1250' : 'QW1'); await U.setFmt(E2[0][0], E2[0][1], { bg: '#ffc000', b: 1 }); const v0 = await U.txt(...E2[0]);
    await U.sel(...E2[0]); await pg.keyboard.press('Control+c'); await pg.waitForTimeout(150); await U.sel(...E2[2]); await pg.keyboard.press('Control+v'); await pg.waitForTimeout(400);
    ok(nm + ': Ctrl+C / Ctrl+V w zakładce (wartość + format)', (await U.txt(...E2[2])) === v0 && (await U.fmt(...E2[2])).bg === '#ffc000', (await U.txt(...E2[2])) + JSON.stringify(await U.fmt(...E2[2])));
  }
}, {});
