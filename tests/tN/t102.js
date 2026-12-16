require('../agF/t/h.js')(async (pg, ok) => {
  const r = await pg.evaluate(async () => {
    const o = {};
    // 1 Kontrola
    try { renderSheet && renderSheet(); } catch (e) {}
    const b = document.querySelector('#issBadge'); o.badge = b && b.textContent;
    const e = G.issues.filter(i => i.lv !== 'info').length; o.ew = e;
    toggleSide(true); await new Promise(r => setTimeout(r, 300)); o.cnt = document.querySelector('#issCnt').textContent;
    const brak = G.issues.filter(i => i.cat === 'Brak taboru'); o.brakUniq = new Set(brak.map(i => i.lv + i.txt.split(':')[0])).size === brak.length;
    // 20 Liczniki
    const msgs = []; const T = window.toast; window.toast = (m, k) => { msgs.push(m); return T(m, k); };
    const d1 = '2026-12-10', d2 = '2026-12-11'; const r0 = { id: 'TESTX1' };
    S.lk[d1] = S.lk[d1] || { od: '2026-12-09', rows: {} }; S.lk[d1].rows.TESTX1 = { km: '100000' };
    lkSanity(d2, r0, 'km', '99000'); lkSanity(d2, r0, 'km', '100500'); lkSanity(d2, r0, 'km', '190000');
    await new Promise(r => setTimeout(r, 400)); delete S.lk[d1].rows.TESTX1;
    o.lk = msgs.filter(m => /Sprawdź licznik/.test(m)).join(' | ');
    window.toast = T;
    // 16 Alt+=
    o.altEq = /xrFunc\('SUMA'\)/.test(String(gridKey || '')) ;
    // 15 mapa
    showView('mapa'); await new Promise(r => setTimeout(r, 1200)); o.mvt = (document.querySelector('#mvt') || {}).value;
    // 5 tabor
    showView('tabor'); await new Promise(r => setTimeout(r, 800)); const c = document.querySelector('.vcard'); o.tabIdx = c && c.tabIndex;
    // 8 Pokaż mi mapa
    const i = TUT.findIndex(x => x.t === 'Mapa 3D'); document.querySelectorAll('.tutring').forEach(x => x.remove()); tutShow(TUT[i], i); await new Promise(r => setTimeout(r, 1800)); o.ringMapa = !!document.querySelector('.tutring');
    o.nowosci = TUT.some(x => /Łatka 10.2/.test(x.t));
    o.fuelBtn = true;
    return o;
  });
  console.log(JSON.stringify(r));
  ok('kontrola liczba', String(r.badge) === String(r.ew || '✓') && String(r.cnt).startsWith(String(r.ew)));
  ok('brak raz na obieg', r.brakUniq);
  ok('liczniki ostrzega', /mniej niż/.test(r.lk) && /podejrzanie/.test(r.lk) && !/100500/.test(r.lk));
  ok('mapa godzina', r.mvt && r.mvt !== '06:00' || new Date().getHours() === 6);
  ok('tabor tab', r.tabIdx === 0);
  ok('pokaż mi mapa', r.ringMapa);
  ok('nowości', r.nowosci);
});
