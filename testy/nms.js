// agN: mysz jak w Excelu – w każdej zakładce
require('./h.js')(async (pg, ok) => {
  const U = require('./u.js')(pg);
  await pg.evaluate(() => { showView('grid'); });
  const ev = (f, a) => pg.evaluate(f, a);
  const clean = () => ev(() => { document.querySelectorAll('.uiov,.ctx,.modal-bg,.agnkt').forEach(x => x.remove()); try { xpClose(); } catch (e) { } });
  const rect = () => ev(() => XA.rect());
  const pick = () => ev(() => { const nR = XA.nR(), nC = XA.nC(); const pref = []; for (let c = 1; c < nC; c++) { const col = XA.col(c); if (col && !col.list && !col.date && col.k !== 'km' && !['time', 'l', 'lit', 'litry', 'day', 'd', 'veh'].includes(col.k)) pref.push(c); } for (let c = 0; c < nC; c++) if (!pref.includes(c)) pref.push(c);
    for (const c of pref) for (let r = 1; r < Math.min(nR - 4, 60); r++) if ([0, 1, 2, 3].every(i => agnCanEdit(r + i, c)) && !XA.col(c).list) return { r, c }; return null; });
  const center = async (r, c) => { await U.vis(r, c); const b = await U.boxNo(r, c); return b ? { x: b.x + b.width / 2, y: b.y + b.height / 2, b } : null; };
  for (const key of await U.tabs()) {
    await U.open(key); const nm = await U.name(); await U.seedFuel(); await U.grow(5); const T = s => nm + ': ' + s;
    const P = await pick(); const sy = /^y:/.test(key);
    // przycisk „zaznacz wszystko” w rogu
    await pg.waitForTimeout(800); const all = await ev(() => { const e = document.querySelector('#agnAll'); if (!e || e.style.display === 'none') return null; const b = e.getBoundingClientRect(); return { x: b.left + 3, y: b.top + 3 }; });
    if (all) { await pg.mouse.click(all.x, all.y); const R = await rect(); const n = await ev(() => [XA.nR(), XA.nC()]); ok(T('róg „zaznacz wszystko”'), R.r0 === 0 && R.c0 === 0 && R.r1 === n[0] - 1 && R.c1 === n[1] - 1, JSON.stringify(R)); } else ok(T('róg „zaznacz wszystko” widoczny'), false);
    // nagłówki kolumn: klik, przeciąganie, Shift+klik
    const th = async ci => { const b = await ev(ci => { const w = XA.sh() ? XA.sh().wrap : document.querySelector('#gridwrap'); const t = [...w.querySelectorAll(`thead th[data-hc="${ci}"]`)].find(x => x.getBoundingClientRect().width > 10); if (!t) return null; t.scrollIntoView({ block: 'nearest', inline: 'nearest' }); const b = t.getBoundingClientRect(); return { x: b.left + b.width / 2, y: b.top + Math.min(b.height / 2, 10) }; }, ci); return b; };
    const c0 = Math.max(0, Math.min(P ? P.c : 1, (await ev(() => XA.nC())) - 2)); const h0 = await th(c0), h1 = await th(c0 + 1);
    if (h0 && h1) {
      await pg.mouse.click(h0.x, h0.y); await pg.waitForTimeout(150); const R1 = await rect(); ok(T('klik w nagłówek kolumny zaznacza kolumnę'), R1.c0 === c0 && R1.c1 === c0 && R1.r1 - R1.r0 >= 2, JSON.stringify(R1));
      await pg.keyboard.down('Shift'); await pg.mouse.click(h1.x, h1.y); await pg.keyboard.up('Shift'); await pg.waitForTimeout(150); const R2 = await rect(); ok(T('Shift+klik w nagłówek rozszerza o kolumny'), R2.c0 === c0 && R2.c1 === c0 + 1, JSON.stringify(R2));
      const h0b = await th(c0), h1b = await th(c0 + 1); await pg.mouse.move(h0b.x, h0b.y); await pg.mouse.down(); await pg.mouse.move(h1b.x, h1b.y, { steps: 5 }); await pg.mouse.up(); await pg.waitForTimeout(150); const R3 = await rect(); ok(T('przeciąganie po nagłówkach zaznacza kolumny'), R3.c0 === c0 && R3.c1 === c0 + 1, JSON.stringify(R3));
    } else ok(T('nagłówki kolumn'), false, 'brak th');
    if (!P) { console.log('   ' + nm + ': brak 4 edytowalnych komórek w kolumnie – reszta n/d'); continue; }
    const { r, c } = P;
    // prawy przycisk na uchwycie → menu → Wypełnij serią / Kopiuj komórki
    await U.set(r, c, '5'); for (let i = 1; i < 4; i++) await U.set(r + i, c, ''); await U.sel(r, c); await pg.waitForTimeout(250);
    const fh = async () => ev(() => { const e = document.querySelector(XA.sh() ? '.gridwrap.ss .ssfh' : '#xlFill'); if (!e || e.style.display === 'none') return null; const b = e.getBoundingClientRect(); return { x: b.left + b.width / 2, y: b.top + b.height / 2 }; });
    let F = await fh(); let t2 = await center(r + 2, c); F = await fh();
    if (F && t2) {
      await pg.mouse.move(F.x, F.y); await pg.mouse.down({ button: 'right' }); await pg.mouse.move(t2.x, t2.y, { steps: 6 }); await pg.mouse.up({ button: 'right' }); await pg.waitForTimeout(150);
      const menu = await ev(() => (document.querySelector('.ctx') || {}).innerText || ''); ok(T('prawy przycisk na uchwycie → menu wypełniania'), /Kopiuj komórki/.test(menu) && /Wypełnij serią/.test(menu) && /Tylko formaty/.test(menu) && /Bez formatów/.test(menu), menu);
      await ev(() => { const it = [...document.querySelectorAll('.ctx .it')].find(x => /Wypełnij serią/.test(x.innerText)); it && it.click(); }); await pg.waitForTimeout(150);
      const s = [await U.txt(r + 1, c), await U.txt(r + 2, c)]; ok(T('Wypełnij serią: 5 → 6, 7'), (s[0] === '6' && s[1] === '7') || (/06:00$/.test(s[0]) && /07:00$/.test(s[1])), JSON.stringify(s));
      await pg.keyboard.press('Control+z'); await pg.waitForTimeout(100);
      const v1b = await U.txt(r + 1, c); await U.setFmt(r, c, { bg: '#ffeb3b' }); await U.sel(r, c); await pg.waitForTimeout(200); F = await fh(); t2 = await center(r + 2, c); F = await fh();
      await pg.mouse.move(F.x, F.y); await pg.mouse.down({ button: 'right' }); await pg.mouse.move(t2.x, t2.y, { steps: 6 }); await pg.mouse.up({ button: 'right' }); await pg.waitForTimeout(150);
      await ev(() => { const it = [...document.querySelectorAll('.ctx .it')].find(x => /Tylko formaty/.test(x.innerText)); it && it.click(); }); await pg.waitForTimeout(150);
      const tf = [await U.txt(r + 1, c), (await U.fmt(r + 2, c)).bg]; ok(T('Tylko formaty: kolor bez wartości'), tf[0] === v1b && tf[1] === '#ffeb3b', JSON.stringify(tf)); await pg.keyboard.press('Control+z'); await U.setFmt(r, c, null);
    } else ok(T('uchwyt wypełniania widoczny'), false);
    await clean();
    // dwuklik na uchwycie – do końca danych w sąsiedniej kolumnie
    const DP = await ev(([r0, c0]) => { const nC = XA.nC(), nR = XA.nR(); const ed = (r, c) => [0, 1, 2, 3, 4].every(i => agnCanEdit(r + i, c)); if (ed(r0, c0)) for (const cc of [c0 - 1, c0 + 1]) if (cc >= 0 && cc < nC && ed(r0, cc)) return [r0, c0, cc];
      for (let c = 0; c < nC; c++) for (const cc of [c - 1, c + 1]) { if (cc < 0 || cc >= nC) continue; for (let r = 1; r < Math.min(nR - 5, 60); r++) if (ed(r, c) && ed(r, cc)) return [r, c, cc]; } return [r0, c0, -1]; }, [r, c]);
    { const [r, c, adj] = DP; const adjEd = adj >= 0;
    if (adj >= 0 && adjEd) { for (let i = 0; i < 4; i++) await U.set(r + i, adj, 'Q' + i); await U.set(r + 4, adj, ''); await U.set(r, c, 'DD'); for (let i = 1; i < 4; i++) await U.set(r + i, c, ''); await U.sel(r, c); await pg.waitForTimeout(250); F = await fh();
      if (F) { await pg.mouse.dblclick(F.x, F.y); await pg.waitForTimeout(200); const d = [await U.txt(r + 1, c), await U.txt(r + 3, c)]; ok(T('dwuklik na uchwycie wypełnia do końca danych obok'), d[0] === 'DD' && d[1] === 'DD', JSON.stringify(d)); await pg.keyboard.press('Control+z'); } }
    else console.log('   ' + nm + ': dwuklik na uchwycie – brak dwóch sąsiednich edytowalnych kolumn (n/d)'); }
    // Shift+przeciąganie krawędzi = przeniesienie z rozsunięciem
    await U.set(r, c, 'A'); await U.set(r + 1, c, 'B'); await U.set(r + 2, c, 'C'); await U.sel(r, c); await pg.waitForTimeout(200);
    await center(r + 2, c); const a = await center(r, c); const zb = await ev(([r, c]) => { const w = XA.sh() ? XA.sh().wrap : document.querySelector('#gridwrap'); const W = w.getBoundingClientRect(); const t = [...w.querySelectorAll(`td[data-r="${r}"][data-c="${c}"]`)].find(t => { const b = t.getBoundingClientRect(); return b.width > 3 && b.left >= W.left - 2 && b.left < W.right; }); const b = t.getBoundingClientRect(); return { x: b.left + b.width / 2, y: b.top + b.height / 2 }; }, [r + 2, c]); const z = zb;
    await pg.keyboard.down('Shift'); await pg.mouse.move(a.x, a.b.y + 2); await pg.mouse.down(); await pg.mouse.move(z.x, z.y, { steps: 6 }); await pg.mouse.up(); await pg.keyboard.up('Shift'); await pg.waitForTimeout(150);
    const mv = [await U.txt(r, c), await U.txt(r + 1, c), await U.txt(r + 2, c)]; ok(T('Shift+przeciąganie krawędzi – przeniesienie z rozsunięciem'), mv.join() === 'B,C,A', mv.join());
    await pg.keyboard.press('Control+z'); await pg.waitForTimeout(100); const mu = [await U.txt(r, c), await U.txt(r + 1, c), await U.txt(r + 2, c)]; ok(T('Ctrl+Z cofa przeniesienie'), mu.join() === 'A,B,C', mu.join());
    // Alt+przeciąganie – zwykłe zaznaczanie
    const a2 = await center(r, c), z2 = await ev(([r, c]) => { const w = XA.sh() ? XA.sh().wrap : document.querySelector('#gridwrap'); const W = w.getBoundingClientRect(); const t = [...w.querySelectorAll(`td[data-r="${r}"][data-c="${c}"]`)].find(t => { const b = t.getBoundingClientRect(); return b.width > 3 && b.left >= W.left - 2 && b.left < W.right; }); const b = t.getBoundingClientRect(); return { x: b.left + b.width / 2, y: Math.min(b.top + b.height / 2, innerHeight - 60) }; }, [r + 2, c]); await pg.keyboard.down('Alt'); await pg.mouse.move(a2.x, a2.y); await pg.mouse.down(); await pg.mouse.move(z2.x, z2.y, { steps: 4 }); await pg.mouse.up(); await pg.keyboard.up('Alt');
    const ra = await rect(); ok(T('Alt+przeciąganie – zwykłe zaznaczenie, bez zmian danych'), ra.r1 - ra.r0 >= 1 && (await U.txt(r, c)) === 'A', JSON.stringify(ra)); await clean();
    // malarz formatów: klik = raz, dwuklik = wielokrotnie (Esc kończy)
    await U.setFmt(r, c, { fc: '#c00000', b: 1 }); for (const i of [1, 2, 3]) await U.setFmt(r + i, c, null); await U.sel(r, c); await ev(() => { if (S.settings.fmtHide) fmtToggleBar(true); xrShow('home'); }); await pg.waitForTimeout(200);
    const pb = async () => ev(() => { const b = [...document.querySelectorAll('#fmtBar .fpaint')].find(x => x.offsetParent); if (!b) return null; const q = b.getBoundingClientRect(); return { x: q.left + q.width / 2, y: q.top + q.height / 2 }; });
    let B = await pb(); if (B) { await pg.mouse.click(B.x, B.y); await pg.waitForTimeout(350); let q = await center(r + 1, c); await pg.mouse.click(q.x, q.y); await pg.waitForTimeout(150); q = await center(r + 2, c); await pg.mouse.click(q.x, q.y); await pg.waitForTimeout(150);
      const p1 = [(await U.fmt(r + 1, c)).fc, (await U.fmt(r + 2, c)).fc]; ok(T('malarz formatów – jeden raz'), p1[0] === '#c00000' && !p1[1], JSON.stringify(p1));
      await U.sel(r, c); B = await pb(); await pg.mouse.dblclick(B.x, B.y); await pg.waitForTimeout(300); for (const i of [2, 3]) { q = await center(r + i, c); await pg.mouse.click(q.x, q.y); await pg.waitForTimeout(150); }
      const p2 = [(await U.fmt(r + 2, c)).fc, (await U.fmt(r + 3, c)).fc]; await pg.keyboard.press('Escape'); const on = await ev(() => !!FMT.painter); ok(T('malarz formatów – dwuklik wielokrotnie, Esc kończy'), p2[0] === '#c00000' && p2[1] === '#c00000' && !on, JSON.stringify([p2, on]));
    } else ok(T('przycisk malarza formatów'), false);
    for (const i of [0, 1, 2, 3]) await U.setFmt(r + i, c, null);
    // pole nazwy: B5:C9 / A1
    await ev(() => { const b = document.querySelector('#fxBar'); if (b) b.style.display = ''; }); const nb = await ev(() => { const e = document.querySelector('#fxName'); const b = e.getBoundingClientRect(); return { x: b.left + 5, y: b.top + b.height / 2 }; });
    const off = await ev(() => XA.sh() ? 1 : 4); const adr = `A${off + 2}:B${off + 4}`;
    await pg.mouse.click(nb.x, nb.y); await pg.keyboard.press('Control+a'); await pg.keyboard.type(adr); await pg.keyboard.press('Enter'); await pg.waitForTimeout(150);
    const rn = await rect(); ok(T('pole nazwy ' + adr + ' zaznacza zakres'), rn.c0 === 0 && rn.c1 === 1 && rn.r0 === 2 && rn.r1 === 4, JSON.stringify(rn));
    // wysokość wiersza: przeciągnij dolną krawędź komórki 1. kolumny, 2×klik = automatyczna
    await U.vis(r, 0); const e0 = await ev(r => { const w = XA.sh() ? XA.sh().wrap : document.querySelector('#gridwrap'); const W = w.getBoundingClientRect(); const td = [...w.querySelectorAll(`td[data-r="${r}"][data-c="0"]`)].find(t => { const b = t.getBoundingClientRect(); return b.width > 5 && b.left >= W.left - 2 && b.right <= W.right; }); if (!td) return null; const b = td.getBoundingClientRect(); const e = document.elementFromPoint(b.left + 8, b.bottom - 2); return { x: b.left + 8, y: b.bottom - 2, h: td.parentNode.getBoundingClientRect().height, hit: !!(e && e.closest('td[data-r]') && +e.closest('td[data-r]').dataset.r === r) }; }, r);
    if (e0 && e0.hit) { await pg.mouse.move(e0.x, e0.y); await pg.mouse.down(); await pg.mouse.move(e0.x, e0.y + 25, { steps: 5 }); await pg.mouse.up(); await pg.waitForTimeout(250);
      const hh = await ev(r => { const w = XA.sh() ? XA.sh().wrap : document.querySelector('#gridwrap'); const td = [...w.querySelectorAll(`td[data-r="${r}"][data-c="1"], td[data-r="${r}"][data-c="0"]`)].pop(); return td.parentNode.getBoundingClientRect().height; }, r);
      ok(T('przeciągnięcie krawędzi – wyższy wiersz'), hh >= e0.h + 15, JSON.stringify([e0.h, hh]));
      const e1 = await ev(r => { const w = XA.sh() ? XA.sh().wrap : document.querySelector('#gridwrap'); const W = w.getBoundingClientRect(); const td = [...w.querySelectorAll(`td[data-r="${r}"][data-c="0"]`)].find(t => { const b = t.getBoundingClientRect(); return b.width > 5 && b.left >= W.left - 2 && b.right <= W.right; }); const b = td.getBoundingClientRect(); return { x: b.left + 8, y: b.bottom - 2 }; }, r);
      await pg.mouse.move(e1.x, e1.y); await pg.mouse.down(); await pg.mouse.up(); await pg.mouse.down(); await pg.mouse.up(); await pg.waitForTimeout(250);
      const h2 = await ev(r => { const w = XA.sh() ? XA.sh().wrap : document.querySelector('#gridwrap'); const td = [...w.querySelectorAll(`td[data-r="${r}"][data-c="0"]`)].pop(); return td.parentNode.getBoundingClientRect().height; }, r);
      ok(T('2×klik na krawędzi – wysokość automatyczna'), Math.abs(h2 - e0.h) <= 2, JSON.stringify([e0.h, h2])); } else ok(T('krawędź wiersza w 1. kolumnie dostępna'), false, JSON.stringify(e0));
    await clean();
  }
  // zakładki: przeciąganie (kolejność), dwuklik (zmiana nazwy), Ctrl+przeciąganie zakładki Pracy (kopia)
  const tb = () => ev(() => [...document.querySelectorAll('#sheettabs .stab[data-key]')].map(b => { const q = b.getBoundingClientRect(); return { k: b.dataset.key, x: q.left + q.width / 2, y: q.top + q.height / 2 }; }));
  await ev(() => openTab(sheetTabs()[0].key)); await pg.waitForTimeout(400); let L = await tb();
  await pg.mouse.move(L[1].x, L[1].y); await pg.mouse.down(); await pg.mouse.move(L[0].x - 20, L[0].y, { steps: 8 }); await pg.mouse.up(); await pg.waitForTimeout(300); let L2 = await tb();
  ok('przeciąganie zakładki zmienia kolejność', L2[0].k === L[1].k, L2.map(x => x.k).slice(0, 3).join()); await pg.keyboard.press('Control+z'); await pg.waitForTimeout(300);
  L = await tb(); await pg.mouse.dblclick(L[0].x, L[0].y); await pg.waitForTimeout(250); const rn = await ev(() => (document.querySelector('.uiov') || {}).innerText || ''); ok('dwuklik na zakładce – zmiana nazwy', /Zmień nazwę/.test(rn), rn.slice(0, 50)); await clean();
  const n0 = await ev(() => S.prace.length); L = await tb(); const pk = L.find(x => x.k[0] === 'p');
  await pg.keyboard.down('Control'); await pg.mouse.move(pk.x, pk.y); await pg.mouse.down(); await pg.mouse.move(L[L.length - 1].x + 30, pk.y, { steps: 8 }); await pg.mouse.up(); await pg.keyboard.up('Control'); await pg.waitForTimeout(400);
  const n1 = await ev(() => S.prace.length); ok('Ctrl+przeciąganie zakładki Pracy – kopia', n1 === n0 + 1, n0 + '→' + n1);
  await ev(() => undoRedo(false)); await pg.waitForTimeout(300); ok('Ctrl+Z usuwa kopię zakładki (jednym krokiem)', (await ev(() => S.prace.length)) === n0);
  const sk = L.find(x => x.k[0] !== 'p'); await pg.keyboard.down('Control'); await pg.mouse.move(sk.x, sk.y); await pg.mouse.down(); await pg.mouse.move(L[0].x - 20, sk.y, { steps: 8 }); await pg.mouse.up(); await pg.keyboard.up('Control'); await pg.waitForTimeout(300);
  ok('Ctrl+przeciąganie innej zakładki – komunikat (kopia tylko Pracy)', (global._toasts || []).some(t => /tylko dla zakładki Pracy/.test(t)));
});
