/* 10.60 MECHANIZM (22.12.2026, prośba dyspozytora): podpowiedź zastępstwa przy awarii – za przełącznikiem S.settings.awZast. Nie usuwać. */
/* Prawy przycisk na komórce z pojazdem w Pracy → „🛠 Awaria – podpowiedz zastępstwo”. Okno pokazuje najlepsze pojazdy na resztę obiegu
   w tym dniu (ta sama seria / rodzaj, wolny w tym czasie, położenie, km do P1, ważny P1). „Podmień” zmienia pojazd tylko w tym obiegu,
   od klikniętego kursu do końca dnia – jako JEDEN krok (Ctrl+Z cofa w całości). Sytuacja liczy się sama z Pracy.
   Wyłączony przełącznik = nic się nie zmienia (brak pozycji w menu). Program niczego sam nie usuwa. */
const AW = {
  on() { return !!(S && S.settings && S.settings.awZast); },
  fl(id) { return (S.fleet || []).find(f => f.id === id) || null; },
  grp(f) { try { return sytuGrp(f); } catch (e) { return /^EN/i.test(f.id) ? 0 : /^36WE/i.test(f.id) ? 1 : /^120A/i.test(f.id) ? 3 : 2; } },
  lbl(f) { const a = String(f.alias || '').split(/[,\s]+/).filter(Boolean)[0]; return a || (/^EN/i.test(f.id) ? f.id.slice(-4) : f.id); },
  ids(v) { const out = []; for (const t of vehTokens(v)) { const id = resolveVeh2(t); if (id && !out.includes(id)) out.push(id); } return out; },
  span(r, d) { try { return rowSpan(r, d); } catch (e) { return null; } },
  hm(m) { m = ((m % 1440) + 1440) % 1440; return String(Math.floor(m / 60)).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0'); },
  st(x) { const a = typeof stAlias === 'function' ? stAlias(x) : ''; if (a === 'GP') return 'GP'; if (a === 'CIS') return 'Cisowa'; if (a === 'GO') return 'Gdynia Gł.'; return String(x || '').trim(); },
  esc(s) { return String(s).replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); },
  /* kursy obiegu od klikniętego wiersza (w tym dniu), w których jedzie pojazd z awarią */
  rest(p, ob, r0, date, oldId) {
    const i0 = ob.rows.indexOf(r0); if (i0 < 0) return [];
    return ob.rows.slice(i0).filter(r => runsOn(r, date) && !r.strike && AW.ids(getCell(p, r.uid, date)).includes(oldId));
  },
  /* nowy wpis komórki: stary pojazd → nowy, reszta wpisu (dopiski, drugi pojazd) bez zmian; null = nie da się bezpiecznie */
  swapCell(v, oldId, nf) {
    const lits = [...new Set(vehTokens(v).filter(t => resolveVeh2(t) === oldId))]; if (!lits.length) return null;
    let out = String(v), hit = false;
    for (const lit of lits.sort((a, b) => b.length - a.length)) {
      const re = new RegExp('(^|[^0-9A-Za-zĄĆĘŁŃÓŚŹŻąćęłńóśźż])(' + AW.esc(lit) + ')(?![0-9])', 'gi');
      const nl = /^[A-Z]/i.test(lit) ? nf.id : /^\d{3}-\d{3}$/.test(lit) ? nf.id.replace(/^[A-Za-z]+/, '') : AW.lbl(nf);
      out = out.replace(re, (m, a) => { hit = true; return a + nl; });
    }
    if (!hit) return null;
    const before = AW.ids(v), after = AW.ids(out);
    const want = before.map(x => x === oldId ? nf.id : x);
    if (after.length !== want.length || want.some(x => !after.includes(x)) || after.includes(oldId)) return null;
    return out;
  },
  /* lista kandydatów z powodami */
  rank(p, ob, r0, date, oldId) {
    const of = AW.fl(oldId); const rows = AW.rest(p, ob, r0, date, oldId); if (!of || !rows.length) return { rows, list: [], skip: {} };
    let w0 = Infinity, w1 = -Infinity; for (const r of rows) { const s = AW.span(r, date); if (s) { w0 = Math.min(w0, s[0]); w1 = Math.max(w1, s[1]); } }
    if (!isFinite(w0)) { w0 = 0; w1 = 3000; }
    const need = rows.reduce((a, r) => a + (+r.km || 0), 0);
    const g0 = AW.grp(of), from = rows[0].od; const U = fleetUsage(); const cellIds = new Set(); for (const r of rows) for (const x of AW.ids(getCell(p, r.uid, date))) cellIds.add(x);
    const skip = { zaj: 0, nied: 0 }; const list = [];
    for (const f of S.fleet || []) {
      if (f.id === oldId || cellIds.has(f.id)) continue;
      const g = AW.grp(f); const okG = g === g0 || (g0 === 2 && g === 1) || (g0 === 1 && g === 2); if (!okG) continue;
      let av = 'GD'; try { av = MECH.avail(f.id, date) || 'GD'; } catch (e) { }
      if (av !== 'GD' || f.stan === 'UTK') { skip.nied++; continue; }
      const day = (U.get(f.id) || {})[date]; const L = ((day && day.rows) || []).filter(x => x.r && !x.r.strike);
      let busy = false, endB = null, begA = null;
      for (const x of L) { const s = AW.span(x.r, date); if (!s) { busy = true; break; } if (s[0] < w1 && s[1] > w0) { busy = true; break; } if (s[1] <= w0) { if (!endB || s[1] > endB.e) endB = { e: s[1], r: x.r }; } else if (begA == null || s[0] < begA) begA = s[0]; }
      if (busy) { skip.zaj++; continue; }
      const why = []; let sc = 0;
      if (f.ser === of.ser) { sc += 100; why.push('ta sama seria'); } else if (g === g0) { sc += 60; why.push('ten sam rodzaj'); } else { sc += 20; why.push(g === 1 ? 'hybryda zamiast SA' : 'SA zamiast hybrydy'); }
      if (!L.length) { sc += 50; why.push('wolna cały dzień'); }
      else { sc += 25; why.push('wolna' + (endB ? ' od ' + AW.hm(endB.e) : '') + (begA != null ? ' do ' + AW.hm(begA) : '')); }
      let loc = endB ? endB.r.do : ''; if (!loc) { try { loc = sytuGet(addDays(date, -1), { id: f.id, f }, 'pol') || ''; } catch (e) { loc = ''; } }
      if (loc) { let same = false; try { same = sameSt(loc, from); } catch (e) { } if (same) { sc += 30; why.push('stoi na miejscu (' + AW.st(loc) + ')'); } else { const dp = typeof stDep === 'function' && stDep(loc); if (dp) sc += 10; why.push('stoi ' + AW.st(loc)); } }
      let st = null; try { st = MECH.status(f.id, 'P1', date); } catch (e) { }
      let kmL = null;
      if (st) { kmL = st.kmLim != null ? st.kmLim : null;
        if (st.lv === 'err') { sc -= 300; why.push('⚠ P1 nieważny'); }
        else if (st.lv === 'unk' || (kmL == null && st.dniLeft == null)) { sc -= 40; why.push('brak danych o P1 – sprawdź w PK+PH'); }
        else if (kmL != null && kmL < need) { sc -= 120; why.push('⚠ za mało km do P1 (' + NF0.format(Math.max(0, kmL)) + ' km, trzeba ' + NF0.format(Math.round(need)) + ')'); }
        else { if (kmL != null) { sc += Math.min(30, Math.max(0, kmL) / 200); why.push('do P1 ' + NF0.format(kmL) + ' km'); } if (st.dniLeft != null) why.push(st.dniLeft > 0 ? 'P1 jeszcze ' + st.dniLeft + ' dni' : 'P1 ostatni dzień'); } }
      list.push({ f, sc, why, kmL });
    }
    list.sort((a, b) => b.sc - a.sc || (b.kmL ?? -1e9) - (a.kmL ?? -1e9) || a.f.id.localeCompare(b.f.id));
    return { rows, list, skip, need, w0, w1 };
  },
  apply(p, ob, r0, date, oldId, nid) {
    const nf = AW.fl(nid); if (!nf) return 0; if (p !== curPraca()) { toast('Ta Praca nie jest już otwarta – nic nie zmieniono', 'warn'); return 0; }
    const rows = AW.rest(p, ob, r0, date, oldId); const ch = []; let bad = 0;
    for (const r of rows) { const v = getCell(p, r.uid, date); const nv = AW.swapCell(v, oldId, nf); if (nv == null) { bad++; continue; } if (nv !== v) ch.push({ u: r.uid, f: 'd:' + date, v: nv }); }
    if (!ch.length) { toast('Nie udało się podmienić – wpisy w komórkach są nietypowe. Zmień ręcznie.', 'warn'); return 0; }
    const of = AW.fl(oldId); const n = applyChanges(ch, `Awaria: ${of ? AW.lbl(of) : oldId} → ${AW.lbl(nf)} (obieg ${ob.id}, ${shortDate(date)})`);
    if (n) toast(`Podmieniono: ${of ? AW.lbl(of) : oldId} → ${AW.lbl(nf)} w obiegu ${ob.id} (${n} kurs${n === 1 ? '' : n < 5 ? 'y' : 'ów'})` + (bad ? ` · ${bad} kom. nietypowych – sprawdź ręcznie` : '') + ' · Ctrl+Z cofa', bad ? 'warn' : undefined);
    return n;
  },
  dlg(p, ob, r0, date, pick) {
    const ids = AW.ids(getCell(p, r0.uid, date)); if (!ids.length) { toast('W tej komórce nie ma pojazdu', 'warn'); return; }
    let oldId = pick && ids.includes(pick) ? pick : ids[0];
    const body = h('div', { class: 'awz', style: 'min-width:520px;max-width:760px' });
    const draw = () => {
      body.textContent = '';
      if (ids.length > 1) body.append(h('div', { style: 'margin-bottom:8px;font-weight:700' }, 'Który pojazd ma awarię? ',
        h('select', { onchange: e => { oldId = e.target.value; draw(); } }, ...ids.map(id => { const o = h('option', { value: id }, (AW.fl(id) ? AW.lbl(AW.fl(id)) + ' (' + id + ')' : id)); if (id === oldId) o.selected = true; return o; }))));
      const R = AW.rank(p, ob, r0, date, oldId);
      body.append(h('div', { class: 'small', style: 'margin-bottom:8px' }, `Obieg ${ob.id}, ${plDate(date)}: od kursu ${r0.nr || ''} do końca dnia – ${R.rows.length} kurs(ów)` + (R.need ? `, ok. ${NF0.format(Math.round(R.need))} km` : '') + (isFinite(R.w0) && R.rows.length ? `, ${AW.hm(R.w0)}–${AW.hm(R.w1)}` : '') + '.'));
      if (!R.rows.length) body.append(h('div', { style: 'padding:10px;font-weight:700' }, 'Ten kurs nie jedzie w tym dniu (albo jest wykreślony) – nie ma czego podmieniać.'));
      else if (!R.list.length) body.append(h('div', { style: 'padding:10px;font-weight:700' }, 'Brak wolnego pojazdu tego rodzaju w tym czasie.'));
      for (const c of R.list.slice(0, 8)) {
        const warn = c.why.some(x => x.startsWith('⚠'));
        body.append(h('div', { class: 'awzc', style: `display:flex;gap:10px;align-items:center;padding:7px 8px;margin:4px 0;border:1px solid ${warn ? '#d9a400' : '#9fb4d8'};border-radius:8px;background:${warn ? '#fff8e0' : '#f6f9ff'}` },
          h('div', { style: 'flex:1' }, h('b', { style: 'font-size:15px' }, AW.lbl(c.f) + ' '), h('span', { class: 'small' }, c.f.id), h('div', { class: 'small' }, c.why.join(', '))),
          h('button', { class: 'btn pri', 'data-aw': c.f.id, onclick: () => { closeModal(); AW.apply(p, ob, r0, date, oldId, c.f.id); } }, 'Podmień')));
      }
      const sk = []; if (R.skip.zaj) sk.push(R.skip.zaj + ' zajętych w tym czasie'); if (R.skip.nied) sk.push(R.skip.nied + ' niedostępnych (naprawa, Chojnice, wyłączone)'); if (R.list.length > 8) sk.push((R.list.length - 8) + ' dalszych');
      if (sk.length) body.append(h('div', { class: 'small', style: 'margin-top:6px;color:#555' }, 'Nie pokazano: ' + sk.join(', ') + '.'));
      body.append(h('div', { class: 'small', style: 'margin-top:6px' }, 'Podmiana tylko w tym obiegu i tylko w tym dniu. Cofnięcie: Ctrl+Z.'));
    };
    draw();
    modal('🛠 Awaria – podpowiedź zastępstwa', body, h('button', { class: 'btn', onclick: closeModal }, 'Zamknij'), { w: '640px' });
  },
};
/* menu prawego przycisku w Pracy – pozycja tylko przy włączonym przełączniku */
(() => {
  if (typeof gridContextMenu !== 'function') return; const og = gridContextMenu;
  gridContextMenu = function (x, y) {
    if (!AW.on()) return og.apply(this, arguments);
    let it = null; try { const row = G.rows[G.sel.r], col = G.cols[G.sel.c]; if (row && !row.sum && row.r && col && col.date) { const p = curPraca(), v = getCell(p, row.r.uid, col.date); const ob = row.ob, r = row.r, d = col.date;
      it = { t: '🛠 Awaria – podpowiedz zastępstwo', k: '', f: () => AW.dlg(p, ob, r, d), dis: !AW.ids(v).length }; } } catch (e) { it = null; }
    if (!it) return og.apply(this, arguments);
    const sc = showContext; showContext = function (x2, y2, items) { showContext = sc; try { if (Array.isArray(items)) { items = items.slice(); const i = items.findIndex(q => q && /^Wypełnij cały obieg/.test(q.t || '')); items.splice(i >= 0 ? i + 1 : Math.min(1, items.length), 0, it); } } catch (e) { } return sc.apply(this, [x2, y2, items]); };
    try { return og.apply(this, arguments); } finally { if (showContext !== sc) showContext = sc; }
  };
})();
/* przełącznik w Ustawieniach (domyślnie WYŁĄCZONY) */
(() => {
  if (typeof VR === 'undefined' || !VR.ust) return; const oU = VR.ust;
  VR.ust = function () { const r = oU.apply(this, arguments); try {
    const host = document.getElementById('v-ust'); if (!host || host.querySelector('.awzsw')) return r;
    const box = h('div', { class: 'card awzsw', style: 'margin:10px 0;padding:12px 14px;border:2px solid #0b3d91;border-radius:10px;background:#f3f7ff' },
      h('label', { style: 'display:flex;gap:10px;align-items:center;font-weight:800;font-size:16px;cursor:pointer' },
        h('input', { type: 'checkbox', checked: AW.on(), style: 'width:20px;height:20px', onchange: e => { S.settings = S.settings || {}; S.settings.awZast = !!e.target.checked; save(); toast(S.settings.awZast ? 'Podpowiedź zastępstwa przy awarii – WŁĄCZONA' : 'Podpowiedź zastępstwa przy awarii – wyłączona'); } }),
        '🛠 Podpowiedź zastępstwa przy awarii'),
      h('div', { class: 'small', style: 'margin-top:6px' }, 'Włączona: w Pracy prawy przycisk na pojeździe → „🛠 Awaria – podpowiedz zastępstwo”. Program pokaże wolne pojazdy (seria, położenie, km do P1) i jednym kliknięciem „Podmień” zmieni pojazd do końca obiegu w tym dniu. Ctrl+Z cofa. Wyłączona: wszystko jak dotąd.'));
    const l54 = host.querySelector('.l54sw'); if (l54) l54.after(box); else host.prepend(box);
  } catch (e) { console.warn('awZast sw', e); } return r; };
})();
