'use strict';
/* ====================== WIDOKI ====================== */
function initViews() { FX.tilt(document.body); }
const kmI0 = n => NF0.format(Math.round(n || 0));
function viewDate(v) {
  // domyślnie: dziś, a jeśli przed Pracą EZT + SA – jej pierwszy dzień
  if (v.date) return v.date;
  const t = todayIso(); const all = S.prace.flatMap(pracaDates).sort();
  return all.includes(t) ? t : (all.find(d => d >= t) || all[0]);
}
function pracaFor(d) { return S.prace.filter(p => pracaDates(p).includes(d)); }
function dayTrains(d) {
  const out = [];
  for (const p of pracaFor(d)) for (const ob of p.obiegi) for (const r of ob.rows) {
    if (!runsOn(r, d)) continue; const sp = rowSpan(r, d); if (!sp) continue;
    out.push({ p, ob, r, sp, veh: getCell(p, r.uid, d) });
  }
  return out;
}
const seriesKey = id => { const f = MECH.veh(id); return f ? f.ser : String(id).replace(/-\d+$/, ''); };
function vehPic(id, w) {
  const ser = seriesKey(id); const ph = (typeof PHOTOS !== 'undefined') && (PHOTOS[id] || PHOTOS[ser] || PHOTOS[ser.replace(/d$|AP$|AL$/, '')]);
  if (ph) return `<img class="vphoto" src="${ph}" alt="${esc(ser)}" style="max-width:${w}px">`;
  return window.GFX ? GFX.trainSVG(id, { width: w }) : '';
}
function dayNav(v, rerender) {
  return h('div', { class: 'daynav' },
    h('button', { class: 'btn sm', title: 'Poprzedni dzień (←)', onclick: () => { v.date = addDays(viewDate(v), -1); rerender(); } }, '◀'),
    h('input', { type: 'date', class: 'inp', value: viewDate(v), onchange: e => { v.date = e.target.value; rerender(); } }),
    h('button', { class: 'btn sm', title: 'Następny dzień (→)', onclick: () => { v.date = addDays(viewDate(v), 1); rerender(); } }, '▶'),
    h('span', { class: 'dlbl ' + (isCday(viewDate(v)) ? 'cday' : '') }, `${DOW[dow(viewDate(v))]}${holName(viewDate(v)) ? ' · ' + holName(viewDate(v)) : ''} · ${pracaFor(viewDate(v)).map(p => p.name).join(', ') || 'brak Pracy EZT + SA na ten dzień'}`));
}

/* ---------------------- TABOR / UTRZYMANIE ---------------------- */
const TV = { f: 'all', q: '', i: 0 };
VR.tabor = function () {
  const el = $('#v-tabor'); el.innerHTML = ''; const at = viewDate(GV);
  const fl = fleetSorted();
  const cnt = { all: fl.length, GD: 0, CH: 0, X: 0, err: 0, warn: 0 };
  for (const f of fl) { const a = MECH.avail(f.id, at); if (a === 'CH') cnt.CH++; else if (a === 'X' || a === 'UTK') cnt.X++; else cnt.GD++; const w = MECH.worst(f.id, at); if (w === 'err') cnt.err++; if (w === 'warn') cnt.warn++; }
  const kpi = (k, v, c, f) => h('div', { class: 'kpi ' + (c || '') + (TV.f === f ? ' on' : ''), 'data-tilt': 1, onclick: () => { TV.f = f; VR.tabor(); } }, h('b', {}, String(v)), h('span', {}, k));
  el.append(h('div', { class: 'vhead' }, h('h2', { html: icon('fleet', 20) + ' Tabor i utrzymanie' }), h('span', { class: 'muted adv' }, `stan na ${plDate(at)} · liczniki = ostatni odczyt + km z Pracy EZT + SA`), h('span', { class: 'muted ssimple tbhint' }, `stan na ${plDate(at)} · 👉 Kliknij 2 razy pojazd – otworzy się jego karta · kółka: ile km zostało do przeglądu (czerwone = pilne)`),
    h('div', { style: 'flex:1' }), h('input', { class: 'inp', placeholder: 'Szukaj pojazdu… (/)', value: TV.q, id: 'tvq', oninput: e => { TV.q = e.target.value; drawCards(); } })));
  el.append(h('div', { class: 'kpis' }, kpi('wszystkie', cnt.all, '', 'all'), kpi('w Gdyni', cnt.GD, 'ok', 'GD'), kpi('w Chojnicach', cnt.CH, 'ch', 'CH'), kpi('wyłączone', cnt.X, 'x', 'X'), kpi('po terminie', cnt.err, 'err', 'err'), kpi('blisko terminu', cnt.warn, 'warn', 'warn')));
  const grid = h('div', { class: 'vcards', tabindex: '0', 'data-focus': 1 }); el.append(grid);
  function list() {
    const q = TV.q.toUpperCase();
    return fl.filter(f => {
      if (q && !(f.id + ' ' + (f.alias || '') + ' ' + f.ser).toUpperCase().includes(q)) return false;
      const a = MECH.avail(f.id, at);
      if (TV.f === 'GD') return a === 'GD'; if (TV.f === 'CH') return a === 'CH'; if (TV.f === 'X') return a === 'X' || a === 'UTK';
      if (TV.f === 'err' || TV.f === 'warn') return MECH.worst(f.id, at) === TV.f; return true;
    });
  }
  function ringOf(st, lbl) {
    if (!st) return `<div class="rg na">${FX.ring(0, { size: 58, label: '–', color: '#556' })}<small>${lbl}</small></div>`;
    const c = st.lv === 'err' ? '#ff5a5f' : st.lv === 'warn' ? '#ffb020' : st.lv === 'unk' ? '#7f91a6' : '#31d0aa';
    const lab = st.kmLeft != null ? (st.kmLeft >= 1000 ? String(Math.round(st.kmLeft / 100) / 10).replace('.', ',') + 'k' : st.kmLeft) : st.dniLeft != null ? st.dniLeft + 'd' : '?';
    return `<div class="rg" title="${esc(lbl + ': ' + st.parts.join(' · '))}${st.due ? '\nTermin ok. ' + plDate(st.due) : ''}">${FX.ring(st.lv === 'unk' ? 0 : st.pct, { size: 58, label: lab, color: c })}<small>${st.kmLeft != null ? 'km do ' + lbl : st.dniLeft != null ? 'dni do ' + lbl : lbl}</small></div>`;
  }
  function card(f, i) {
    const a = MECH.avail(f.id, at), w = MECH.worst(f.id, at); const U = fleetUsage().get(f.id) || {}; const today = U[at];
    const c = MECH.cert(f.id, at); const lic = MECH.counter(f.id, at);
    const el = h('div', { class: `vcard lv-${w} av-${a}`, 'data-tilt': 1, 'data-i': i, tabindex: '0', 'aria-label': f.id + ' – Enter otwiera kartę pojazdu', onfocus: () => { if (TV.i !== i) { TV.i = i; paintCur(); } }, ondblclick: () => vehicleCard(f.id), onclick: () => { TV.i = i; paintCur(); } });
    el.innerHTML = `<div class="vc-top"><b>${esc(f.id)}</b><span class="base b-${a}" title="Klik / B – zmień lokalizację">${esc(MECH.availLabel[a] || a)}</span></div>
      <div class="vc-pic">${vehPic(f.id, 260)}</div>
      <div class="vc-rings">${ringOf(MECH.status(f.id, 'P1', at), 'P1')}${ringOf(MECH.status(f.id, 'P2', at), 'P2')}${ringOf(MECH.status(f.id, 'PH', at), 'PH')}
        <div class="rg" title="Świadectwo sprawności">${c ? FX.ring(Math.max(0, 1 - c.left / 365), { size: 58, label: c.left + 'd', color: c.lv === 'err' ? '#ff5a5f' : c.lv === 'warn' ? '#ffb020' : '#4fa3ff' }) : FX.ring(0, { size: 58, label: '–', color: '#556' })}<small>świadectwo</small></div></div>
      <div class="vc-foot"><span title="stan licznika kilometrów">licznik <b>${lic != null ? kmI0(lic) : '—'}</b> km</span><span>${today ? 'dziś: ' + esc([...today.obiegi].join(', ')) + ' · ' + kmI0(today.km) + ' km' : '<i>dziś bez obiegu</i>'}</span></div>`;
    el.querySelector('.base').onclick = ev => { ev.stopPropagation(); cycleBase(f.id, at); };
    return el;
  }
  function drawCards() {
    grid.innerHTML = ''; const L = list(); TV.i = Math.min(TV.i, Math.max(0, L.length - 1));
    L.forEach((f, i) => grid.append(card(f, i))); FX.stagger(grid.children, { step: 18 }); paintCur();
    grid._list = L;
  }
  function paintCur() { [...grid.children].forEach((c, j) => c.classList.toggle('cur', j === TV.i)); const c = grid.children[TV.i]; if (c) { c.scrollIntoView({ block: 'nearest' }); const a = document.activeElement; if (a && a !== c && a !== grid && grid.contains(a)) c.focus({ preventScroll: true }); } }
  grid.onkeydown = ev => {
    const L = grid._list || []; const cols = Math.max(1, Math.round(grid.clientWidth / (grid.children[0] ? grid.children[0].offsetWidth + 14 : 300)));
    const mv = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -cols, ArrowDown: cols }[ev.key];
    if (mv) { ev.preventDefault(); TV.i = Math.max(0, Math.min(L.length - 1, TV.i + mv)); paintCur(); return; }
    const f = L[TV.i]; if (!f) return;
    if (ev.key === 'Enter') { ev.preventDefault(); vehicleCard(f.id); }
    else if (ev.ctrlKey || ev.metaKey || ev.altKey) return;
    else if (ev.key.toLowerCase() === 'b') { ev.preventDefault(); cycleBase(f.id, at); }
    else if (ev.key.toLowerCase() === 'x') { ev.preventDefault(); const cur = MECH.avail(f.id, at); if (cur === 'UTK') { toast(`${f.id} – wyłączony decyzją UTK`, 'warn'); return; } if (!stUndo(`${f.id}: ${cur === 'X' ? 'przywrócony' : 'wyłączony'}`, () => MECH.setBase(f.id, cur === 'X' ? 'GD' : 'X', at))) return; toast(`${f.id}: ${cur === 'X' ? 'przywrócony (Gdynia)' : 'wyłączony z eksploatacji'} od ${plDate(at)}`, 'ok'); VR.tabor(); }
    else if (ev.key === '/') { ev.preventDefault(); $('#tvq').focus(); }
  };
  drawCards(); setTimeout(() => grid.focus(), 50);
};
function cycleBase(id, at) {
  const cur = MECH.avail(id, at); if (cur === 'UTK') { toast(`${id} – wyłączony decyzją UTK; zmiana lokalizacji niemożliwa`, 'warn'); return; }
  const nx = cur === 'GD' ? (isElecVeh(id) ? 'X' : 'CH') : cur === 'CH' ? 'X' : 'GD';
  if (!stUndo(`${id}: lokalizacja ${MECH.availLabel[nx]} od ${plDate(at)}`, () => MECH.setBase(id, nx, at))) return;
  toast(`${id} → ${MECH.availLabel[nx]} od ${plDate(at)}${nx !== 'GD' ? ' – nie będzie podpowiadany w Gdyni' : ''}`, 'ok');
  if (S.view === 'tabor') VR.tabor();
}
function vehicleCard(id) {
  let f = MECH.veh(id); if (!f) { toast('Nie ma takiego pojazdu w ewidencji: ' + id, 'warn'); return; }
  const at = viewDate(GV); const U = fleetUsage().get(id) || {};
  const days = Array.from({ length: 21 }, (_, i) => addDays(at, i - 3));
  const st = t => MECH.status(id, t, at);
  const row = (t, s) => s ? `<tr class="lv-${s.lv}"><td><b>${t}</b></td><td>${s.last ? plDate(s.last) : '—'}</td><td>${esc(s.parts.join(' · '))}</td><td>${s.due ? plDate(s.due) : '—'}</td></tr>` : '';
  const cyc = MECH.cycle(f); const cy = t => cyc[t] ? [cyc[t].km ? kmI0(cyc[t].km) + ' km' + (cyc[t].kmTol ? ' +' + cyc[t].kmTol + '%' : '') + (cyc[t].twardy ? ' (twardo)' : '') : '', cyc[t].dni ? cyc[t].dni + ' dni' + (cyc[t].tolH ? ' ±' + cyc[t].tolH + ' h' : cyc[t].tolDni ? ' ±' + cyc[t].tolDni + ' d' : '') : ''].filter(Boolean).join(' / ') : '—';
  const body = h('div', { class: 'vcard-m' });
  body.innerHTML = `<div class="vm-pic">${vehPic(id, 560)}</div>
    <div class="vm-grid"><div><small>Seria / cykl</small><b>${esc(f.ser)} · ${esc(f.cyk)}</b></div><div><small>Właściciel</small><b>${esc(f.owner)}</b></div>
    <div><small>Licznik dziś</small><b>${MECH.counter(id, at) != null ? kmI0(MECH.counter(id, at)) + ' km' : '—'}</b></div><div><small>Ostatni P2/P3</small><b>${f.p2Data ? plDate(f.p2Data) + ' (' + esc(f.p2Typ || '') + ')' : '—'}</b></div>
    <div><small>Świadectwo do</small><b>${f.swiad ? plDate(f.swiad) : '—'}</b></div><div><small>Lokalizacja dziś</small><b>${esc(MECH.availLabel[MECH.avail(id, at)])}</b></div></div>
    ${isCoachVeh(f) ? '<h4>🚲 Wagon rowerowy 120A – dane</h4>' + wag120Html([id]) : ''}
    <h4>Przeglądy</h4><table class="tbl"><tr><th>typ</th><th>ostatni</th><th>stan</th><th>prognoza terminu</th></tr>${row('P1 · ' + cy('P1'), st('P1'))}${row('P2 · ' + cy('P2'), st('P2'))}${row('PH · ' + cy('PH'), st('PH'))}</table>
    <h4>Plan użycia (Praca EZT + SA) i dostępność – klik w dzień: Gdynia → Chojnice → wyłączony</h4>
    <div class="vm-days">${days.map(d => { const u = U[d]; const a = MECH.avail(id, d); return `<div class="vd av-${a}${d === at ? ' today' : ''}${isCday(d) ? ' cd' : ''}" data-d="${d}" title="${plDate(d)} · ${MECH.availLabel[a]}${u ? '\n' + esc([...u.obiegi].join(', ')) + ' · ' + kmI0(u.km) + ' km' : ''}"><small>${DOW_S[dow(d)]} ${+d.slice(8)}</small><b>${u ? esc([...u.obiegi].join(' ')) : a === 'GD' ? '·' : a}</b><i>${u ? kmI0(u.km) : ''}</i></div>`; }).join('')}</div>`;
  const alias = h('input', { class: 'inp', value: f.alias || '', placeholder: 'np. 24, 385B' });
  const uw = h('input', { class: 'inp', value: f.uw || '', style: 'flex:1' });
  const lic = h('input', { class: 'inp', type: 'number', value: f.lic ?? '', style: 'width:120px' });
  const licD = h('input', { class: 'inp', type: 'date', value: f.licData || at });
  body.append(h('h4', {}, 'Dane'), h('div', { class: 'vm-form' }, h('label', {}, 'Oznaczenia w Pracy EZT + SA ', alias), h('label', {}, 'Licznik ', lic, ' z dnia ', licD), h('label', { style: 'flex:1' }, 'Uwagi ', uw)));
  body.querySelectorAll('.vd').forEach(x => x.onclick = () => { const d = x.dataset.d; const a = MECH.avail(id, d); const nx = a === 'GD' ? (isElecVeh(id) ? 'X' : 'CH') : a === 'CH' ? 'X' : null; stUndo(`${id}: dostępność ${plDate(d)}`, () => MECH.setAvailDay(id, d, nx)); vehicleCard(id); });
  modal(`${id}`, body, [h('button', { class: 'btn', onclick: () => { if (!stUndo(`${id}: P1 wykonany ${plDate(at)}`, () => MECH.zerowka(id, addDays(at, 1)))) return; toast(`${id}: P1 wykonany ${plDate(at)}`, 'ok'); vehicleCard(id); } }, 'P1 wykonany dziś'),
    h('button', { class: 'btn', onclick: () => { cycleBase(id, at); vehicleCard(id); } }, 'Zmień lokalizację (B)'),
    h('button', { class: 'btn pri', onclick: () => { f = MECH.veh(id) || f; if (!stUndo('Dane pojazdu ' + id, () => { f.alias = alias.value.trim(); f.uw = uw.value; if (lic.value !== '') { f.lic = +lic.value; f.licData = licD.value; } }) && typeof LIVE !== 'undefined' && LIVE.mode === 'view') return; closeModal(); toast('Zapisano ' + id, 'ok'); if (VR[S.view]) VR[S.view](); else if (S.view === 'grid') renderSheet(); } }, 'Zapisz')], { w: '920px', cls: 'm3d' });
}

/* ---------------------- WYKRES DNIA (Gantt) ---------------------- */
VR.gantt = function () {
  const el = $('#v-gantt'); el.innerHTML = ''; const d = viewDate(GV);
  el.append(h('div', { class: 'vhead' }, h('h2', { html: icon('gantt', 20) + ' Wykres dnia' }), dayNav(GV, VR.gantt), h('div', { style: 'flex:1' }), h('span', { class: 'muted' }, '←/→ dzień · ↑/↓ pociąg · Enter = do arkusza')));
  const T = dayTrains(d); const obs = []; const seen = new Map();
  for (const t of T) { const k = t.p.id + '|' + t.ob.id; if (!seen.has(k)) { seen.set(k, obs.length); obs.push({ p: t.p, ob: t.ob, list: [] }); } obs[seen.get(k)].list.push(t); }
  const t0 = 120, t1 = 27 * 60, LW = 150, W = 1500, RH = 46, px = m => LW + (m - t0) / (t1 - t0) * (W - LW - 10);
  let svg = `<svg width="${W}" height="${obs.length * RH + 40}" viewBox="0 0 ${W} ${obs.length * RH + 40}" class="gsvg">`;
  for (let hh = 2; hh <= 27; hh++) { const x = px(hh * 60); svg += `<line x1="${x}" y1="24" x2="${x}" y2="${obs.length * RH + 30}" class="gl${hh % 6 ? '' : ' gl6'}"/><text x="${x}" y="16" class="gh">${pad(hh % 24)}:00</text>`; }
  const sel = []; let idx = 0;
  obs.forEach((o, i) => {
    const y = 30 + i * RH; const inf = obiegDayInfo(o.p, o.ob, d);
    svg += `<rect x="0" y="${y - 2}" width="${W}" height="${RH - 2}" class="grow ${i % 2 ? 'b' : ''}"/><text x="10" y="${y + 17}" class="gob">${esc(o.ob.id)}</text><text x="10" y="${y + 34}" class="gveh">${esc(inf.veh.join('+') || 'brak pojazdu')}</text>`;
    for (const t of o.list) {
      const x0 = px(t.sp[0]), x1 = Math.max(px(t.sp[1]), x0 + 3); const rz = (t.r.rodz || '').toUpperCase(); const k = /MAN/.test(rz) || /manewr/i.test(t.r.nr || '') ? 'man' : /^PW|^PS/.test(rz) ? 'pw' : 'pas';
      svg += `<g class="bar ${k}" data-i="${idx}"><title>${esc(t.r.nr)} ${esc(t.r.od)} ${esc(t.r.odj)} → ${esc(t.r.do)} ${esc(t.r.prz)}\n${esc(crewLabel(t.r))}\npojazd: ${esc(t.veh || '—')}</title><rect x="${x0}" y="${y + 2}" width="${x1 - x0}" height="22" rx="4"/>${x1 - x0 > 34 ? `<text x="${x0 + 4}" y="${y + 17}">${esc(t.r.nr)}</text>` : ''}${x1 - x0 > 60 && t.r.sl ? `<text x="${x0 + 4}" y="${y + 38}" class="gcrew">sł.${esc(t.r.sl)} ${esc((t.r.m1 || '').split(' ')[0])}</text>` : ''}</g>`;
      sel.push(t); idx++;
    }
  });
  if (d === (MECH.nowMin() < 120 ? addDays(MECH.nowIso(), -1) : MECH.nowIso())) { const x = px(MECH.nowMin() < 120 ? MECH.nowMin() + 1440 : MECH.nowMin()); svg += `<line x1="${x}" y1="20" x2="${x}" y2="${obs.length * RH + 30}" class="gnow"/>`; }
  svg += '</svg>';
  const box = h('div', { class: 'gantt3d', tabindex: '0', 'data-focus': 1, html: svg }); el.append(box);
  const info = h('div', { class: 'ginfo' }); el.append(info);
  GV.i = Math.max(0, Math.min(GV.i || 0, sel.length - 1));
  const paint = () => { box.querySelectorAll('.bar').forEach(b => b.classList.toggle('sel', +b.dataset.i === GV.i)); const t = sel[GV.i]; if (!t) return; const b = box.querySelector(`.bar[data-i="${GV.i}"]`); b && b.scrollIntoView({ block: 'nearest', inline: 'nearest' }); info.innerHTML = `<b>${esc(t.ob.id)} · ${esc(t.r.rodz)} ${esc(t.r.nr)}</b> ${esc(t.r.od)} ${esc(t.r.odj)} → ${esc(t.r.do)} ${esc(t.r.prz)} · ${Math.round(t.r.km || 0)} km · <span class="sl">${esc(crewLabel(t.r))}</span> · pojazd <b>${esc(t.veh || '—')}</b>`; };
  box.onclick = ev => { const b = ev.target.closest('.bar'); if (b) { GV.i = +b.dataset.i; paint(); } };
  box.ondblclick = ev => { const b = ev.target.closest('.bar'); if (b) { const t = sel[+b.dataset.i]; S.cur = t.p.id; showView('grid'); openTab('p:' + t.p.id); setTimeout(() => gotoRowUid(t.r.uid, d), 300); } };
  box.onkeydown = ev => {
    if (ev.key === 'ArrowLeft' || ev.key === 'ArrowRight') { ev.preventDefault(); GV.date = addDays(d, ev.key === 'ArrowLeft' ? -1 : 1); VR.gantt(); return; }
    if (ev.key === 'ArrowDown' || ev.key === 'ArrowUp') { ev.preventDefault(); GV.i = Math.max(0, Math.min(sel.length - 1, GV.i + (ev.key === 'ArrowDown' ? 1 : -1))); paint(); }
    if (ev.key === 'Enter' && sel[GV.i]) { const t = sel[GV.i]; S.cur = t.p.id; showView('grid'); openTab('p:' + t.p.id); setTimeout(() => gotoRowUid(t.r.uid, d), 300); }
  };
  paint(); setTimeout(() => box.focus(), 50);
};

/* ---------------------- DYSPOZYCJA DNIA ---------------------- */
VR.dysp = function () {
  const el = $('#v-dysp'); el.innerHTML = ''; const d = viewDate(DV);
  el.append(h('div', { class: 'vhead' }, h('h2', { html: icon('calendar', 20) + ' Dyspozycja dnia' }), dayNav(DV, VR.dysp), h('div', { style: 'flex:1' }), h('button', { class: 'btn', onclick: printView }, '🖶 Drukuj (Ctrl+P)')));
  const box = h('div', { class: 'dysp-list', tabindex: '0', 'data-focus': 1 }); el.append(box);
  for (const p of pracaFor(d)) for (const ob of p.obiegi) {
    const inf = obiegDayInfo(p, ob, d); if (!inf.rows.length) continue;
    const sl = [...new Map(inf.rows.filter(r => r.sl).map(r => [r.sl, r])).values()];
    const veh = inf.veh.map(t => { const id = resolveVeh2(t); const w = id ? MECH.worst(id, d) : 'unk'; const p1 = id && MECH.status(id, 'P1', d); return `<span class="vchip lv-${w}" title="${esc(id || t)}${p1 ? '\nP1: ' + esc(p1.parts.join(' · ')) : ''}">${esc(t)}</span>`; }).join('') || '<span class="vchip lv-err">brak pojazdu</span>';
    const c = h('div', { class: 'dcard', 'data-tilt': 1 });
    c.innerHTML = `<div class="dc-h"><b>${esc(ob.id)}</b><span>${inf.first ? tfmt(inf.first.s) : ''} – ${inf.last ? tfmt(inf.last.e) : ''}</span><span>${kmI0(inf.km)} km</span></div>
      <div class="dc-v">${veh}${[...inf.tags].map(t => `<span class="tagc">${esc(t)}</span>`).join('')}</div>
      <div class="dc-s">${sl.map(r => `<div><b>sł. ${esc(r.sl)}</b> ${esc([r.m1, r.m2].filter(x => x && x !== 'X').join(' / ') || '— brak maszynisty —')}</div>`).join('') || '<div class="err">brak służby</div>'}</div>
      <div class="dc-r">${esc(inf.first ? inf.first.r.od : '')} → ${esc(inf.last ? inf.last.r.do : '')}</div>`;
    c.ondblclick = () => { S.cur = p.id; showView('grid'); openTab('p:' + p.id); setTimeout(() => gotoRowUid(ob.rows[0].uid, d), 300); };
    box.append(c);
  }
  if (!box.children.length) box.append(h('div', { class: 'empty' }, 'Brak Pracy EZT + SA na ten dzień.'));
  FX.stagger(box.children);
  box.onkeydown = ev => { if (ev.key === 'ArrowLeft' || ev.key === 'ArrowRight') { DV.date = addDays(d, ev.key === 'ArrowLeft' ? -1 : 1); VR.dysp(); } };
  setTimeout(() => box.focus(), 50);
};
VIEW_PRINT.dysp = pr => { pr.innerHTML = `<h1>Dyspozycja dnia ${plDate(viewDate(DV))}</h1>` + $('#v-dysp .dysp-list').innerHTML; };

/* ---------------------- DRUŻYNY ---------------------- */
const DRV = {};
VR.druzyny = function () {
  const el = $('#v-druzyny'); el.innerHTML = ''; const d = viewDate(DRV);
  el.append(h('div', { class: 'vhead' }, h('h2', { html: icon('users', 20) + ' Drużyny trakcyjne' }), dayNav(DRV, VR.druzyny), h('div', { style: 'flex:1' }), h('span', { class: 'muted' }, 'Zmiana maszynisty w służbie zmienia go we wszystkich pociągach tej służby')));
  const box = h('div', { class: 'slist' }); el.append(box);
  for (const p of pracaFor(d)) {
    const L = sluzby(p).map(s => ({ ...s, rows: s.rows.filter(x => runsOn(x.r, d)) })).filter(s => s.rows.length);
    for (const s of L) {
      const over = s.praca > S.settings.maxPraca;
      const c = h('div', { class: 'scard' + (over ? ' over' : ''), 'data-tilt': 1 });
      const inp = h('input', { class: 'inp', value: s.m1, list: 'drvlist', onchange: e => setCrew(p, s.id, e.target.value) });
      c.append(h('div', { class: 'sc-h' }, h('b', {}, 'sł. ' + s.id), h('span', {}, `${tfmt(s.start)}–${tfmt(s.end)}`), h('span', { class: over ? 'err' : '' }, `${Math.floor(s.praca / 60)} h ${pad(s.praca % 60)} min`)),
        h('label', {}, 'Maszynista: ', inp),
        h('div', { class: 'sc-t', html: s.rows.map(x => `<span title="${esc(x.r.od)} ${esc(x.r.odj)} → ${esc(x.r.do)} ${esc(x.r.prz)}">${esc(x.r.nr)}</span>`).join('') }),
        h('div', { class: 'muted' }, `${s.obiegi.join(', ')} · ${kmI0(s.km)} km · najdł. przerwa ${s.przerwa} min`));
      box.append(c);
    }
  }
  el.append(h('datalist', { id: 'drvlist', html: (S.drivers || []).map(n => `<option value="${esc(n)}">`).join('') }));
  FX.stagger(box.children, { step: 12 });
};
function setCrew(p, sl, name) {
  const prev = S.cur; S.cur = p.id;
  const ch = []; for (const ob of p.obiegi) for (const r of ob.rows) if (r.sl === sl && r.m1 !== name) ch.push({ u: r.uid, f: 'm1', v: name });
  const n = applyChanges(ch, `sł. ${sl}: ${name}`); S.cur = prev;
  if (name && !(S.drivers || []).includes(name)) S.drivers.push(name);
  toast(`Sł. ${sl}: ${name} – zmieniono ${n} pociągów`, 'ok');
}

/* ---------------------- MAPA 3D ---------------------- */
const MV = { ctl: null, speed: 60 };
VR.mapa = function () {
  const el = $('#v-mapa');
  if (!el.dataset.init) {
    el.dataset.init = 1; el.innerHTML = '';
    const bar = h('div', { class: 'vhead' }, h('h2', { html: icon('cube', 20) + ' Mapa 3D – ruch wg Pracy EZT + SA' }),
      h('button', { class: 'btn sm', onclick: () => { MECH.goLive(); try { const n = new Date(), p2 = x => String(x).padStart(2, '0'); const t = $('#mvt'), dd = $('#mvd'); if (t) t.value = p2(n.getHours()) + ':' + p2(n.getMinutes()); if (dd) dd.value = todayIso(); } catch (e) { } toast('Czas rzeczywisty'); } }, '● teraz'),
      h('input', { type: 'date', class: 'inp', id: 'mvd', value: viewDate(GV) }), h('input', { type: 'time', class: 'inp', id: 'mvt', value: (() => { const n = new Date(); return String(n.getHours()).padStart(2, '0') + ':' + String(n.getMinutes()).padStart(2, '0'); })() }),
      h('button', { class: 'btn sm pri', onclick: () => { MECH.setSim($('#mvd').value, tmin($('#mvt').value), MV.speed); toast('Odtwarzanie dnia ×' + MV.speed); } }, '▶ odtwórz'),
      h('select', { class: 'inp', onchange: e => { MV.speed = +e.target.value; MECH.clock.speed = MV.speed; }, html: [1, 10, 60, 300, 900].map(x => `<option ${x === 60 ? 'selected' : ''} value="${x}">×${x}</option>`).join('') }),
      h('button', { class: 'btn sm', title: 'Przybliż (też kółko myszy albo klawisz +)', onclick: () => MV.ctl && MV.ctl.zoomBy(0.55) }, '🔍＋ Przybliż'), h('button', { class: 'btn sm', title: 'Oddal (też kółko myszy albo klawisz −)', onclick: () => MV.ctl && MV.ctl.zoomBy(1.8) }, '🔍－ Oddal'),
      h('button', { class: 'btn sm', onclick: () => MV.ctl && MV.ctl.setView('map') }, 'Sieć'), h('button', { class: 'btn sm', onclick: () => { if (MV.ctl) { MV.ctl.setView('depot'); } } }, 'Zaplecze'),
      h('div', { style: 'flex:1' }), h('span', { class: 'muted adv', style: 'font-size:12px;margin-right:10px' }, 'przeciągnij = przesuń · prawy przycisk = obróć · kółko = przybliż · dwuklik w pociąg = śledź'), h('span', { class: 'muted ssimple', style: 'font-size:15px;margin-right:10px' }, '👉 Kliknij ▶ odtwórz – pociągi ruszą wg Pracy. Kółko myszy = przybliż, przeciągnij = przesuń.'), h('span', { class: 'clock', id: 'mvclock' }, '--:--'));
    const host = h('div', { class: 'm3host' }); const side = h('div', { class: 'm3side', id: 'm3side' });
    el.append(bar, h('div', { class: 'm3wrap' }, host, side));
    if (window.GFX3D && window.THREE) {
      try { MV._depK = null; MV.ctl = GFX3D.mount(host, { onPick: t => t && t.id && focusMapTrain(t.id) }); } catch (e) { host.append(h('div', { class: 'empty' }, '3D niedostępne w tej przeglądarce')); }
    }
    let last = 0; const loop = t => { if (S.view === 'mapa' && t - last > 1000) { last = t; mapTick(); } requestAnimationFrame(loop); }; requestAnimationFrame(loop);
  }
  mapTick();
};
/* przygotowanie mapy 3D w tle – gdy dyspozytor nic nie robi (wejście na zakładkę od razu, bez czekania) */
let _lastInput = Date.now();
['keydown', 'mousedown', 'wheel', 'touchstart'].forEach(ev => addEventListener(ev, () => { _lastInput = Date.now(); }, { capture: true, passive: true }));
function mapPrewarm() {
  const el = $('#v-mapa'); if (!el || el.dataset.init || !window.GFX3D || !window.THREE) return;
  if (navigator.deviceMemory && navigator.deviceMemory < 4) return; // słaby komputer – mapa dopiero na żądanie
  if (Date.now() - _lastInput < 4000 || document.hidden) { setTimeout(mapPrewarm, 5000); return; }
  const go = () => { if (el.dataset.init) return; if (Date.now() - _lastInput < 4000) { setTimeout(mapPrewarm, 5000); return; }
    try { VR.mapa(); if (MV.ctl && MV.ctl.warm) MV.ctl.warm(); } catch (e) { console.warn('mapa 3D w tle', e); } };
  window.requestIdleCallback ? requestIdleCallback(go, { timeout: 4000 }) : setTimeout(go, 0);
}
setTimeout(mapPrewarm, 8000);
function mapTick() {
  MECH.tick(); const d0 = MECH.nowIso(), m = MECH.nowMin();
  // 00:00–01:59 należy do doby obiegowej poprzedniego dnia (kursy nocne)
  const d = m < 120 ? addDays(d0, -1) : d0;
  const L = []; const mm = m < 120 ? m + 1440 : m;
  for (const p of pracaFor(d)) { const E = effSchedule(p, d); for (const ob of p.obiegi) for (const r of ob.rows) {
    if (r.strike) continue;
    const e = E.get(r.uid); if (!e) continue;
    // pociąg widoczny od planowego odjazdu (czeka na stacji, jeśli opóźniony) do rzeczywistego przyjazdu
    if (mm < Math.min(e.sp[0], e.dep) || mm > e.arr) continue;
    const v = getCell(p, r.uid, d); const ids = vehTokens(v).map(resolveVeh2).filter(Boolean); const id = ids[0];
    const rev = obRev(p, ob, d)[r.uid] || 0;
    let cons = ids.length ? ids.slice() : !r.seria ? [] : /^[A-Z0-9]+$/i.test(r.seria) ? Array.from({ length: Math.max(1, Math.min(4, parseInt(r.ile) || 1)) }, () => r.seria) : [r.seria]; // „SA136-016+017” – skład już podany w planie
    if (typeof mapConsist === 'function') cons = mapConsist(cons, rev); // agK: kolejność składu dla renderera – wagon 120A na końcu składu zawsze z tyłu (oblot na stacji końcowej)
    const kind = /MAN/i.test(r.rodz) || /manewr/i.test(r.nr || '') ? 'man' : /^PW|^PS/i.test(r.rodz) ? 'srv' : 'pas';
    const mv = mm < e.dep ? { frac: 0, stopped: true, at: r.od } : moveAlong(r.od, r.do, mm - e.dep, e.arr - e.dep, kind === 'pas');
    L.push({ id: r.uid, label: r.nr, from: r.od, to: r.do, frac: mv.frac, stopped: mv.stopped, atStation: mv.at || '', delay: e.delay, driver: crewLabel(r), kind, series: cons.join('+') || id || r.seria, veh: id || v, ob: ob.id, r, v, dep: e.dep, arr: e.arr, rev });
  } }
  MV.list = L;
  if (MV.ctl) { try { MV.ctl.setClock(m); MV.ctl.update(L); { const dl = depotList(d0, L); const dk = JSON.stringify(dl); if (MV._depK !== dk) { MV._depK = dk; MV.ctl.setDepot(dl); } } } catch (e) { console.warn(e); } }
  if (MV.ctl && typeof wxTick === 'function') { try { wxTick(d0, m); } catch (e) { console.warn('pogoda', e); } }
  const ck = $('#mvclock'); if (ck) ck.textContent = `${plDate(d0)} ${tfmt(Math.floor(m))}`;
  const side = $('#m3side');
  if (side) {
    const key = L.map(t => t.id + ':' + t.delay + ':' + (t.stopped ? t.atStation : '')).join('|');
    if (side.dataset.key !== key) {
      side.dataset.key = key;
      side.innerHTML = `<h4>W ruchu: ${L.length} <small class="muted">· klik = pokaż, ⏱ = opóźnienie</small></h4>` + L.map(t => `<div class="m3t${t.delay > 0 ? ' late' : ''}" data-id="${t.id}"><b>${esc(t.label)}</b> <span>${esc(t.ob)}</span>${t.delay > 0 ? ` <em class="dl">+${t.delay}'</em>` : t.delay < 0 ? ` <em class="dl early">${t.delay}'</em>` : ''}<button class="btn sm dlb" data-dl="${t.id}" title="Wpisz opóźnienie">⏱</button><br><small>${esc(t.from)} ${tfmt(t.dep % 1440)} → ${esc(t.to)} ${tfmt(t.arr % 1440)}</small>${t.stopped ? `<br><small class="st">postój: ${esc(t.atStation)}</small>` : ''}<br><small class="sl">${esc(crewLabel(t.r))} · ${esc(t.v || '—')}</small></div>`).join('');
      side.querySelectorAll('.m3t').forEach(x => x.onclick = ev => { if (ev.target.closest('.dlb')) return; focusMapTrain(x.dataset.id); });
      side.querySelectorAll('.dlb').forEach(b => b.onclick = () => askDelay(b.dataset.dl, d));
    }
  }
}
/* ---------- opóźnienia: rzeczywisty przebieg dnia ----------
   S.delays[data][uid] = opóźnienie odjazdu [min] wpisane przez dyspozytora.
   Opóźnienie przechodzi na kolejne kursy obiegu, jeśli nie wystarczy czasu na zmianę czoła (min. S.settings.minTurn). */
function effSchedule(p, d) {
  const key = p.id + '|' + d + '|' + JSON.stringify((S.delays || {})[d] || {}) + '|' + (S.settings.minTurn || 3) + '|' + (S._t || 0) + '|' + (MECH._rev || 0);
  if (effSchedule._k === key) return effSchedule._v;
  const D = (S.delays || {})[d] || {}; const minT = +(S.settings.minTurn || 3); const out = new Map();
  for (const ob of p.obiegi) {
    const rs = ob.rows.filter(r => runsOn(r, d)).map(r => ({ r, sp: rowSpan(r, d) })).filter(x => x.sp).sort((a, b) => a.sp[0] - b.sp[0]);
    let prev = null;
    for (const x of rs) {
      let dep = x.sp[0] + (+D[x.r.uid] || 0);
      if (prev && prev.sp[1] <= x.sp[0]) { const turn = Math.min(minT, x.sp[0] - prev.sp[1]); dep = Math.max(dep, prev.arr + turn); }
      const arr = x.sp[1] + (dep - x.sp[0]);
      const e = { sp: x.sp, dep, arr, delay: Math.round(dep - x.sp[0]), own: +D[x.r.uid] || 0 };
      out.set(x.r.uid, e); prev = e;
    }
  }
  effSchedule._k = key; effSchedule._v = out; return out;
}
/* ruch po trasie: jazda proporcjonalna do odległości + krótki postój na każdej stacji pośredniej */
function moveAlong(from, to, t, dur, stops) {
  const N = window.GFX && GFX.NET; if (!N || dur <= 0) return { frac: dur > 0 ? Math.min(1, t / dur) : 0 };
  const ids = N.path(from, to); if (!ids || ids.length < 2) return { frac: Math.min(1, t / dur) };
  const segL = []; for (let i = 1; i < ids.length; i++) { const a = N.byId[ids[i - 1]], b = N.byId[ids[i]]; segL.push(Math.hypot(b.x - a.x, b.y - a.y)); }
  const tot = segL.reduce((a, b) => a + b, 0) || 1; const stopAt = i => !N.byId[ids[i]].pass; const k = stops ? ids.slice(1, -1).filter(id => !N.byId[id].pass).length : 0;
  const dw = k ? Math.min(0.75, (dur * 0.25) / k) : 0; const run = dur - dw * k;
  let tt = t, done = 0;
  for (let i = 0; i < segL.length; i++) {
    const ts = run * segL[i] / tot;
    if (tt <= ts) return { frac: (done + segL[i] * (ts ? tt / ts : 1)) / tot };
    tt -= ts; done += segL[i];
    if (i < segL.length - 1 && k && stopAt(i + 1)) { if (tt <= dw) return { frac: done / tot, stopped: true, at: N.byId[ids[i + 1]].name }; tt -= dw; }
  }
  return { frac: 1 };
}
async function askDelay(uid, d) {
  let row = null; for (const p of S.prace) for (const ob of p.obiegi) for (const r of ob.rows) if (r.uid === uid) row = r;
  const cur = ((S.delays || {})[d] || {})[uid] || 0;
  const v = await uiPrompt(`Opóźnienie pociągu ${row ? row.nr : ''} (${plDate(d)}) w minutach.\nPrzejdzie na kolejne kursy obiegu. 0 = zgodnie z rozkładem.`, cur);
  if (v == null) return; const n = Math.round(parseFloat(String(v).replace(',', '.')) || 0);
  const day = ((S.delays ||= {})[d] ||= {}); if (n) day[uid] = n; else delete day[uid];
  save(); logChange(`Opóźnienie ${row ? row.nr : uid} ${plDate(d)}: ${n} min`); toast(n ? `${row ? row.nr : ''}: +${n} min – przeniesione na kolejne kursy obiegu` : `${row ? row.nr : ''}: zgodnie z rozkładem`, n ? 'warn' : 'ok');
  if ($('#m3side')) $('#m3side').dataset.key = ''; mapTick();
}
function depotList(d, L) {
  const busy = new Set(L.flatMap(t => String(t.series || "").split("+"))); const out = []; let tr = 1; // agL: skład wielokrotny „A+B” – oba pojazdy zajęte
  for (const f of S.fleet) { const a = MECH.avail(f.id, d); if (a !== 'GD' || busy.has(f.id)) continue; const w = MECH.worst(f.id, d); out.push({ track: (tr++ % 8) + 1, series: f.id, number: f.id, status: w === 'err' ? 'repair' : w === 'warn' ? 'p1' : 'ok' }); }
  return out;
}
function focusMapTrain(id) { if (MV.ctl) MV.ctl.focusTrain(id); const t = (MV.list || []).find(x => x.id === id); if (t) toast(`${t.label} · ${t.ob} · ${crewLabel(t.r)} · ${t.v || 'brak pojazdu'}`); }

/* ---------------------- ROZKŁAD / IMPORT ---------------------- */
VR.rozklad = function () {
  const el = $('#v-rozklad'); el.innerHTML = '';
  el.append(h('div', { class: 'vhead' }, h('h2', { html: icon('route', 20) + ' Rozkład jazdy / import planu obiegów' })));
  genView(el); if (typeof mapxView === 'function') mapxView(el);
  const c = h('div', { class: 'rz' });
  c.innerHTML = `<div class="dcard" data-tilt="1"><h3>Arkusze Pracy EZT + SA</h3>${S.prace.map(p => `<div class="prow"><b>${esc(p.name)}</b> <span class="muted">${plDate(p.from)}–${plDate(p.to)} · ${esc(CAL_LABEL[p.cal])} · ${p.obiegi.length} obiegów · ${esc(p.source || '')}</span></div>`).join('')}</div>`;
  el.append(c);
};

/* ---------------------- USTAWIENIA ---------------------- */
VR.ust = function () {
  const el = $('#v-ust'); el.innerHTML = ''; const st = S.settings;
  el.append(h('div', { class: 'vhead' }, h('h2', { html: icon('settings', 20) + ' Ustawienia' }), h('span', { class: 'muted ssimple' }, '👉 Tu zwykle nic nie trzeba zmieniać. Raz w tygodniu kliknij „💾 Zapisz kopię do pliku”. Więcej ustawień: wyłącz tryb prosty.')));
  const f = (lbl, key, type = 'text', extra = {}, cls = '') => h('label', { class: 'ufield' + cls }, h('span', {}, lbl), h('input', { class: 'inp', type, value: st[key] ?? '', ...extra, onchange: e => { st[key] = type === 'number' ? +e.target.value : e.target.value; save(); toast('Zapisano', 'ok'); if (key === 'dyspozytor') renderDyspName(); } }));
  const box = h('div', { class: 'ust' });
  box.append(h('div', { class: 'dcard' }, h('h3', {}, 'Ogólne'), f('Dyspozytor', 'dyspozytor'), f('Jednostka', 'jednostka'), f('Przygotowanie do pracy [min]', 'przyg', 'number', {}, ' adv'), f('Zdanie pracy [min]', 'zdanie', 'number', {}, ' adv'), f('Maks. czas pracy [min]', 'maxPraca', 'number', {}, ' adv'), f('Min. nawrót [min]', 'minNawrot', 'number', {}, ' adv')),
    h('div', { class: 'dcard adv' }, h('h3', {}, 'Wygląd'),
      h('label', { class: 'ufield' }, h('span', {}, 'Przejście między widokami'), h('select', { class: 'inp', onchange: e => { st.fx = e.target.value; save(); }, html: ['cube', 'flip', 'depth', 'slide'].map(x => `<option ${st.fx === x ? 'selected' : ''}>${x}</option>`).join('') })),
      h('label', { class: 'ufield' }, h('span', {}, 'Wiersz Σ km od P1 na końcu obiegu'), h('input', { type: 'checkbox', checked: st.sumRows !== false, onchange: e => { st.sumRows = e.target.checked; save(); } })),
      h('label', { class: 'ufield' }, h('span', {}, 'Logo (PNG/SVG)'), h('input', { type: 'file', accept: 'image/*', onchange: e => { const fl = e.target.files[0]; e.target.value = ''; if (!fl) return; if (!/^image\/(png|jpeg|gif|svg\+xml|webp)$/.test(fl.type)) { toast('Logo: wybierz plik PNG, JPG, GIF, SVG lub WEBP', 'err'); return; } if (fl.size > 300 * 1024) { toast('Logo za duże (maks. 300 KB) – zmniejsz obrazek', 'err'); return; } const r = new FileReader(); r.onload = () => { st.logo = r.result; save(); toast('Logo zapisane – odśwież', 'ok'); }; r.readAsDataURL(fl); } }))),
    h('div', { class: 'dcard' }, h('h3', {}, 'Dyspozytorzy – kolory'),
      ...dyspList().map(n => h('label', { class: 'ufield' }, h('span', { html: dyspSpan(n) }), h('input', { type: 'color', value: dyspColor(n), onchange: e => { (st.dyspCol ||= {})[n.toUpperCase()] = e.target.value; save(); $('#dyspName').style.background = dyspColor(st.dyspozytor); toast('Kolor zapisany', 'ok'); } }))),
      h('label', { class: 'ufield' }, h('span', {}, 'Dodaj dyspozytora'), h('input', { class: 'inp', placeholder: 'NAZWISKO + Enter', onkeydown: e => { if (e.key === 'Enter' && e.target.value.trim()) { (st.dyspozytorzy ||= []).push(e.target.value.trim().toUpperCase()); save(); toast('Dodano', 'ok'); showView('ust'); } } }))),
    slColorCard(),
    plkCard(),
    h('div', { class: 'dcard' }, h('h3', {}, 'Dane'),
      h('button', { class: 'btn', onclick: backupSave, title: 'Kopie zapasowe – cała praca w jednym pliku' }, '💾 Zapisz kopię do pliku'), ' ',
      h('button', { class: 'btn', onclick: () => showBackups() }, 'Kopie automatyczne / przywróć'), ' ',
      h('button', { class: 'btn', onclick: () => showLive() }, '● Praca na żywo'), ' ',
      h('label', { class: 'btn', title: 'Wczytaj kopię zapasową (JSON) z pliku' }, '📂 Wczytaj kopię z pliku', h('input', { type: 'file', accept: '.json', style: 'display:none', onchange: e => { const r = new FileReader(); r.onload = async () => { let x; try { x = JSON.parse(r.result); } catch (er) { } if (!okBackup(x)) { toast('To nie jest kopia Pracy EZT + SA', 'err'); return; } if (!(await liveReplaceOk())) return; try { await snapPut('r', 'stan sprzed wczytania kopii z pliku'); } catch (e) { } try { applyLoadedState(x); save(true); toast('Wczytano kopię zapasową', 'ok'); } catch (er) { toast('Nie udało się wczytać kopii: ' + (er && er.message || er), 'err'); } }; const fl = e.target.files[0]; e.target.value = ''; if (fl) r.readAsText(fl); } })), ' ',
      h('button', { class: 'btn adv', onclick: async () => { if (await uiConfirm('Przywrócić stan początkowy? Wszystkie wpisy zostaną usunięte.\n(Obecny stan trafi do Kopii zapasowych.)') && await liveReplaceOk()) { try { await snapPut('r', 'stan sprzed resetu danych'); } catch (e) { } applyLoadedState(bootstrapState()); save(true); toast('Przywrócono stan początkowy', 'ok'); } } }, 'Reset danych')),
    h('div', { class: 'dcard' }, h('h3', {}, 'Cykle przeglądowe'), h('div', { html: `<table class="tbl"><tr><th>cykl</th><th>P1</th><th>P2</th><th>PH</th></tr>${Object.entries(CYKLE).map(([k, c]) => `<tr><td><b>${esc(k)}</b></td>${['P1', 'P2', 'PH'].map(t => `<td>${c[t] ? [c[t].km ? kmI0(c[t].km) + ' km' + (c[t].kmTol ? ' +' + c[t].kmTol + '%' : '') + (c[t].twardy ? ' twardo' : '') : '', c[t].dni ? (c[t].dniTxt || c[t].dni + ' dni') + (c[t].tolH ? ' ±' + c[t].tolH + 'h' : '') : ''].filter(Boolean).join(' / ') : '—'}</td>`).join('')}</tr>`).join('')}</table>` })));
  el.append(box);
};

/* Opóźnienia PKP PLK (API Otwarte Dane) – klucz trzymany TYLKO w tej przeglądarce:
   nie trafia do stanu programu, pracy na żywo, kopii zapasowych ani eksportu */
const PLK_KEY = 'pracaSA.plk';
const plkCfg = () => { try { return JSON.parse(localStorage.getItem(PLK_KEY) || '{}'); } catch (e) { return {}; } };
const plkCfgSet = c => { try { localStorage.setItem(PLK_KEY, JSON.stringify(c)); } catch (e) { } };
function plkCard() {
  const c = plkCfg();
  const inp = h('input', { class: 'inp', type: 'text', autocomplete: 'off', spellcheck: 'false', 'data-lpignore': 'true', 'data-1p-ignore': 'true', 'data-form-type': 'other', style: '-webkit-text-security:disc;text-security:disc', /* Łatka 10.10: zwykłe pole (zakryte kropkami) – przeglądarka nie pyta „Zapisać hasło?” przy pracy w arkuszach */ placeholder: c.key ? '•••••••• (zapisany)' : 'wklej klucz z maila od PKP PLK' });
  const st = h('div', { class: 'muted', style: 'margin-top:6px' }, c.key ? '✓ Klucz zapisany na tym komputerze (' + fmtWhen(c.t || Date.now()) + ').' : 'Brak klucza.');
  return h('div', { class: 'dcard' }, h('h3', {}, 'Opóźnienia PKP PLK'),
    h('p', { class: 'muted', style: 'margin:0 0 8px' }, 'Klucz do „API Otwarte Dane” PKP PLK (darmowy – formularz na stronie PLK). Klucz zostaje wyłącznie w tej przeglądarce: nie jest wysyłany w pracy na żywo, nie trafia do kopii ani eksportu. Nie wklejaj go nigdzie indziej.'),
    h('label', { class: 'ufield' }, h('span', {}, 'Klucz API'), inp),
    h('div', { style: 'display:flex;gap:6px;margin-top:6px' },
      h('button', { class: 'btn sm pri', onclick: () => { const v = inp.value.trim(); if (!v) { toast('Wklej klucz'); return; } plkCfgSet({ ...plkCfg(), key: v, t: Date.now() }); inp.value = ''; st.textContent = '✓ Klucz zapisany na tym komputerze. Połączenie z PLK zostanie włączone w najbliższej aktualizacji programu.'; toast('Klucz PKP PLK zapisany na tym komputerze', 'ok'); } }, 'Zapisz klucz'),
      h('button', { class: 'btn sm', onclick: async () => { if (!(await uiConfirm('Usunąć klucz PKP PLK z tego komputera?'))) return; const x = plkCfg(); delete x.key; plkCfgSet(x); st.textContent = 'Brak klucza.'; toast('Klucz usunięty'); } }, 'Usuń klucz')),
    st);
}

/* Generator kolorów służb – każda służba (także nowa) ma unikalny wyraźny kolor; maszynista ma kolor swojej służby */
function allSluzby() {
  const set = new Set(); for (const p of S.prace) for (const ob of p.obiegi) for (const r of ob.rows) slParts(r.sl).forEach(x => set.add(x));
  return [...set].sort((a, b) => (parseInt(a) || 1e9) - (parseInt(b) || 1e9) || a.localeCompare(b, 'pl'));
}
function slColorCard() {
  const st = S.settings; const L = allSluzby(); L.forEach(slColor);
  const crewOf = sl => { for (const p of S.prace) { const c = crewOfSl(p, sl); if (c) return [c.m1, c.m2].filter(x => x && x !== 'X').join(' / '); } return ''; };
  const grid = h('div', { class: 'slcgrid' });
  for (const sl of L) grid.append(h('label', { class: 'slc1' }, h('input', { type: 'color', value: slColor(sl), onchange: e => { (st.slCol ||= {})[sl] = e.target.value; _slCol.clear(); save(); renderAll(); } }), h('b', { style: `color:${slColor(sl)}` }, sl), h('span', { class: 'muted', title: 'Obecnie w tej służbie – kolor nazwiska zawsze wg służby w danym wierszu' }, crewOf(sl))));
  return h('div', { class: 'dcard' }, h('h3', {}, `Służby – kolory (${L.length})`),
    h('p', { class: 'muted adv', style: 'margin:0 0 8px' }, 'Każda nowa służba automatycznie dostaje własny, wyraźny kolor (generator dobiera barwę najbardziej różną od już użytych). Nazwisko maszynisty ma kolor służby, którą w danym wierszu wykonuje (dziś 41 – kolor 41, jutro 53 – kolor 53); kolor nie jest przypisany do osoby. Kliknij próbkę, aby zmienić ręcznie.'),
    grid,
    h('div', { style: 'margin-top:8px;display:flex;gap:6px' },
      h('button', { class: 'btn sm', onclick: async () => { if (!(await uiConfirm('Wygenerować kolory wszystkich służb od nowa? Ręczne zmiany kolorów zostaną usunięte.'))) return; st.slIdx = {}; st.slCol = {}; _slCol.clear(); _slGen.length = 0; save(); renderAll(); toast('Kolory służb wygenerowane od nowa', 'ok'); } }, '🎨 Generuj kolory od nowa')));
}

/* ---------- GOTOWOŚĆ NA DZIEŃ (domyślnie jutro): wszystko, co trzeba załatwić przed wyjazdem ---------- */
function readyDlg(d0) {
  for (const x of $$('.readyov')) x.remove();
  let d = d0 || addDays(todayIso(), 1);
  const box = h('div', { class: 'uidlg readydlg', tabindex: '-1' }); const ov = h('div', { class: 'uiov readyov' }, box); const close = () => ov.remove();
  ov.addEventListener('keydown', e => { e.stopPropagation(); if (e.key === 'Escape') close(); if (e.key === 'ArrowLeft' && e.altKey) { e.preventDefault(); d = addDays(d, -1); draw(); } if (e.key === 'ArrowRight' && e.altKey) { e.preventDefault(); d = addDays(d, 1); draw(); } });
  ov.addEventListener('mousedown', e => { if (e.target === ov) close(); });
  const draw = () => {
    const prace = S.prace.filter(p => pracaDates(p).includes(d));
    let nRun = 0, nVeh = 0, nCrew = 0; const groups = new Map(); const push = (cat, lv, txt, go) => { if (!groups.has(cat)) groups.set(cat, []); groups.get(cat).push({ lv, txt, go }); };
    for (const p of prace) {
      for (const ob of p.obiegi) for (const r of ob.rows) { if (!runsOn(r, d) || r.strike) continue; nRun++; const v = getCell(p, r.uid, d); if (v && v !== 'X') nVeh++; if (r.sl && (r.m1 || r.m2)) nCrew++; }
      let v; try { v = validate(p); } catch (e) { continue; }
      const seen = new Set();
      for (const i of v.issues) { if (i.d !== d || i.lv === 'info') continue; const key = i.cat + i.txt; if (seen.has(key)) continue; seen.add(key); push(i.cat, i.lv, `${p.name.replace(/ \d{4}/, '')} · ${i.txt}`, i.u ? () => { close(); openTab('p:' + p.id); setTimeout(() => gotoRowUid(i.u, d), 60); } : null); }
    }
    // pojazdy: przeglądy wypadające tego dnia (po zjeździe)
    const goPk = () => { close(); const all = typeof sheetTabsAll === 'function' ? sheetTabsAll() : sheetTabs(); const k = all.find(t => /PK\+PH/.test(t.t) && t.key.includes(d.slice(0, 7))) || sheetTabs().find(t => /PK\+PH/.test(t.t)); if (k) openTab(k.key); };
    for (const f of S.fleet) { const F = MECH.forecast(f.id); for (const x of F.by[d] || []) push('Przeglądy do wykonania (prognoza)', x.k === 'late' ? 'err' : 'warn', `${f.id}: ${x.txt}`, goPk); }
    const pct = (a, b) => b ? Math.round(a / b * 100) : 100;
    const all = [...groups.values()].flat(); const errs = all.filter(x => x.lv === 'err').length, warns = all.filter(x => x.lv === 'warn').length;
    box.innerHTML = ''; setTimeout(() => { if (ov.isConnected && !ov.contains(document.activeElement)) box.focus({ preventScroll: true }); }, 0);
    box.append(
      h('div', { class: 'rdh' }, h('button', { class: 'btn sm', title: 'Poprzedni dzień (Alt+←)', onclick: () => { d = addDays(d, -1); draw(); } }, '◀'),
        h('b', {}, `Gotowość na ${DOW[dow(d)].toLowerCase()} ${plDate(d)}${d === addDays(todayIso(), 1) ? ' (jutro)' : d === todayIso() ? ' (dziś)' : ''}`),
        h('button', { class: 'btn sm', title: 'Następny dzień (Alt+→)', onclick: () => { d = addDays(d, 1); draw(); } }, '▶')),
      prace.length ? h('div', { class: 'rdtiles' },
        h('div', { class: 'rdt ' + (errs ? 'err' : warns ? 'warn' : 'ok') }, h('b', {}, errs ? '✖ ' + errs : warns ? '⚠ ' + warns : '✔'), h('span', {}, errs ? 'błędy do usunięcia' : warns ? 'uwagi do sprawdzenia' : 'wszystko gotowe')),
        h('div', { class: 'rdt' }, h('b', {}, String(nRun)), h('span', {}, 'kursów')),
        h('div', { class: 'rdt ' + (pct(nVeh, nRun) < 100 ? 'warn' : 'ok') }, h('b', {}, pct(nVeh, nRun) + '%'), h('span', {}, `z taborem (${nVeh}/${nRun})`)),
        h('div', { class: 'rdt ' + (pct(nCrew, nRun) < 100 ? 'warn' : 'ok') }, h('b', {}, pct(nCrew, nRun) + '%'), h('span', {}, `z drużyną (${nCrew}/${nRun})`))) : h('div', { class: 'uimsg' }, 'Brak Pracy na ten dzień – utwórz miesiąc albo zaimportuj plan.'),
      h('div', { class: 'rdlist' }, ...[...groups.entries()].sort((a, b) => (b[1].some(x => x.lv === 'err') - a[1].some(x => x.lv === 'err'))).map(([cat, L]) => {
        const det = h('details', {}, h('summary', {}, h('span', { class: 'chip ' + (L.some(x => x.lv === 'err') ? 'err' : 'warn') }, String(L.length)), ' ' + cat),
          ...L.slice(0, 200).map(x => h('div', { class: 'rdi ' + x.lv + (x.go ? ' go' : ''), onclick: x.go || null, title: x.go ? 'Kliknij – przejdź' : '' }, x.txt)));
        det.open = L.length <= 12 || L.some(x => x.lv === 'err'); return det; })),
      h('div', { class: 'uibtn' }, h('button', { class: 'btn', onclick: () => readyPrint(d, box) }, 'Drukuj'), h('button', { class: 'btn pri', onclick: close }, 'Zamknij')));
  };
  document.body.append(ov); draw(); setTimeout(() => { const b = box.querySelector('.btn.pri'); if (b) b.focus(); }, 0);
}
function readyPrint(d, box) {
  const w = open('', '_blank'); if (!w) { toast('Przeglądarka zablokowała okno wydruku', 'warn'); return; }
  const html = box.innerHTML.replace(/<details(?![^>]*open)/g, '<details open');
  w.document.write(`<!doctype html><meta charset="utf-8"><title>Gotowość ${plDate(d)}</title><style>body{font:13px "Segoe UI",sans-serif;margin:18px}details{margin:6px 0}summary{font-weight:700}.rdi{padding:2px 0 2px 10px;border-left:3px solid #f59e0b;margin:2px 0}.rdi.err{border-color:#dc2626}.rdtiles{display:flex;gap:16px;margin:8px 0}.rdt b{font-size:18px;margin-right:4px}button{display:none}</style>${html}`);
  w.document.close(); w.focus(); setTimeout(() => w.print(), 300);
}

/* ---------- WYDRUK (Ctrl+P): arkusz Pracy / PALIWO / PK+PH jako tabela, inne widoki – kopia widoku ---------- */
/* tekst komórki do wydruku: bez znaczków ▾, podpowiedzi i przycisków; <br> w nagłówkach = nowa linia (nie „DZIEŃMIESIĄCA”) */
function prnCellText(c) {
  const k = c.cloneNode(true); k.querySelectorAll('.ddb,button,select,input,.fuhint,.fuhint2,.sshint,.xlfh,.fillh').forEach(e => e.remove());
  k.querySelectorAll('br').forEach(b => b.replaceWith('\n'));
  return (k.textContent || '').replace(/[ \t]+/g, ' ').replace(/ *\n */g, '\n').trim();
}
function prnTable(t) {
  const out = document.createElement('table'); const sheet = !t.closest('#gridwrap');
  const HL = ['insel', 'cur', 'colhl', 'rowhl', 'colhov', 'rowhov', 'xlfp', 'srch', 'hit']; const saved = [];
  if (sheet) for (const el of t.querySelectorAll('td,th,tr')) { const cl = HL.filter(x => el.classList.contains(x)); if (cl.length) { saved.push([el, cl]); el.classList.remove(...cl); } }
  try {
  for (const tr of t.querySelectorAll('tr')) {
    if (tr.style.display === 'none' || tr.classList.contains('newrow')) continue;
    const o = document.createElement('tr'); if (tr.classList.contains('xpgbr') && out.rows.length > 1) o.style.breakBefore = 'page';
    for (const cl of ['dyspchg', 'first']) if (tr.classList.contains(cl)) o.classList.add(cl); // kreska zmiany dyspozytora / nowego dnia (PALIWO) – także na kartce
    for (const c of tr.children) {
      if (c.classList.contains('fmtmgc')) continue;
      const n = document.createElement(c.tagName === 'TH' ? 'th' : 'td');
      if (c.colSpan > 1) n.colSpan = c.colSpan; if (c.rowSpan > 1) n.rowSpan = c.rowSpan;
      { const tx = (c.innerText || c.textContent || '').trim(); if (c._agm && typeof agmRtHtml === 'function' && c._agm.T === tx) n.innerHTML = agmRtHtml(c, tx); else { n.textContent = sheet ? prnCellText(c) : tx; if (sheet && /\n/.test(n.textContent)) n.style.whiteSpace = 'pre-line'; } }
      if (sheet && c.tagName === 'TD') { const cs = getComputedStyle(c); let st = ''; const bg = cs.backgroundColor; if (bg && bg !== 'rgba(0, 0, 0, 0)' && !/^rgb\(255, 255, 255\)$/.test(bg)) st += `background:${bg};`; if (cs.color && cs.color !== 'rgb(0, 0, 0)') st += `color:${cs.color};`; if (+cs.fontWeight >= 600) st += 'font-weight:700;'; if (cs.fontStyle === 'italic') st += 'font-style:italic;'; if (/underline/.test(cs.textDecorationLine)) st += 'text-decoration:underline;'; if (st) n.style.cssText += st + '-webkit-print-color-adjust:exact;print-color-adjust:exact;'; } // ręczne formatowanie (kolory, pogrubienia) – jak na ekranie
      if (/\boz-/.test(tr.className)) { const bg = getComputedStyle(c).backgroundColor; if (bg && bg !== 'rgba(0, 0, 0, 0)') n.style.cssText = `background:${bg};-webkit-print-color-adjust:exact;print-color-adjust:exact;font-weight:700`; } // kolory grup w Oznaczeniach
      o.append(n);
    }
    out.append(o);
  }
  } finally { for (const [el, cl] of saved) el.classList.add(...cl); }
  return out;
}
VIEW_PRINT.grid = pr => {
  const k = curTabKey(), isP = k.startsWith('p:');
  const t = isP ? $('#gridwrap table.gmain') : (SimpleSheet.active && SimpleSheet.active.wrap && SimpleSheet.active.wrap.querySelector('table.ss'));
  const title = isP ? (curPraca() || {}).name : (SimpleSheet.active ? ((typeof xlTitleOf === 'function' && xlTitleOf(SimpleSheet.active)) || SimpleSheet.active.cfg.name) : '');
  const hd = document.createElement('h1'); hd.textContent = (title || '') + ' · wydruk ' + plDate(todayIso());
  pr.append(hd); if (t) pr.append(prnTable(t)); else pr.append(document.createTextNode('Brak danych do wydruku'));
};
VIEW_PRINT._any = pr => {
  const v = $('#v-' + S.view); if (!v) return;
  const c = v.cloneNode(true); c.removeAttribute('id'); c.className = 'prnview';
  const src = v.querySelectorAll('canvas'), dst = c.querySelectorAll('canvas');
  dst.forEach((cv, i) => { try { const im = document.createElement('img'); im.src = src[i].toDataURL('image/png'); im.style.maxWidth = '100%'; cv.replaceWith(im); } catch (e) { cv.remove(); } });
  pr.append(c);
};
/* karta pojazdu: widok 3D (obracany model w barwach serii) albo zdjęcie */
function vm3d(body, id) {
  const pic = body.querySelector('.vm-pic'); if (!pic || !window.GFX3D || !GFX3D.showcase) return;
  const photo = pic.innerHTML;
  const sw = h('div', { class: 'vm-sw' });
  const b3 = h('button', { class: 'btn sm on', title: 'Model 3D – przeciągnij myszą, żeby obrócić; kółko = przybliż' }, '🧊 3D'), bp = h('button', { class: 'btn sm', title: 'Zdjęcie pojazdu' }, '📷 Zdjęcie');
  sw.append(b3, bp); pic.before(sw);
  let ctl = null;
  const show3d = () => { pic.innerHTML = ''; pic.classList.add('vm3d'); try { ctl = GFX3D.showcase(pic, id); } catch (e) { ctl = null; } if (!ctl) { showPh(); b3.disabled = true; return; } const hint = h('div', { class: 'vm3dhint' }, 'przeciągnij = obróć · kółko = przybliż'); pic.append(hint); b3.classList.add('on'); bp.classList.remove('on'); S.settings.vm3d = 1; };
  const showPh = () => { if (ctl) { ctl.dispose(); ctl = null; } pic.classList.remove('vm3d'); pic.innerHTML = photo; bp.classList.add('on'); b3.classList.remove('on'); S.settings.vm3d = 0; };
  b3.onclick = show3d; bp.onclick = showPh;
  if (S.settings.vm3d !== 0) requestAnimationFrame(show3d); else showPh();
}
vehicleCard = (f => function (id) { const r = f.apply(this, arguments); try { const b = [...document.querySelectorAll('.vcard-m')].pop(); if (b && !b.querySelector('.vm-sw')) vm3d(b, id); } catch (e) { } return r; })(vehicleCard);
/* zmiana kabiny: w obiegu, gdy kolejny kurs rusza w przeciwną stronę niż przyjechał poprzedni (zawrócenie na stacji),
   skład jedzie dalej drugą kabiną – kolejność jednostek odwraca się (czoło = dawny koniec). Wynik: uid -> 0/1 */
const _obRevC = new Map();
function obRev(p, ob, d) {
  const ctl = MV && MV.ctl; const k = p.id + '|' + ob.id + '|' + d + '|' + ob.rows.length + '|' + (S._t || 0);
  if (_obRevC.size > 400) _obRevC.clear();
  if (_obRevC.has(k)) return _obRevC.get(k);
  const out = {}; let rev = 0, prevEnd = null, prevTo = null;
  for (const r of ob.rows) {
    if (r.strike || !runsOn(r, d)) continue;
    let st = null, en = null;
    try { if (ctl && ctl.pathDir) { st = ctl.pathDir(r.od, r.do, false); en = ctl.pathDir(r.od, r.do, true); } } catch (e) { }
    if (prevEnd && st) { if (prevEnd[0] * st[0] + prevEnd[1] * st[1] < -0.2) rev ^= 1; }
    out[r.uid] = rev;
    prevEnd = en; // kurs bez trasy na mapie przerywa porównanie (nie porównujemy ze starszym kursem)
  }
  if (ctl && ctl.pathDir) _obRevC.set(k, out);
  return out;
}
/* mapa 3D: prawdziwe pojazdy – wycięte zdjęcie danej jednostki (gdy brak – innej jednostki tej serii) */
(function () {
  const C = {};
  const photo = (num, key) => {
    if (typeof PHOTOS === 'undefined' || !PHOTOS) return null;
    const B = typeof PHOTOS_MD !== 'undefined' && PHOTOS_MD ? PHOTOS_MD : {};
    if (num && (B[num] || PHOTOS[num])) return B[num] || PHOTOS[num];
    if (!(key in C)) { const k = Object.keys(PHOTOS).filter(x => x.startsWith(key + '-')).sort()[0]; C[key] = k ? (B[k] || PHOTOS[k]) : null; }
    return C[key];
  };
  if (window.GFX3D) window.GFX3D.photo = photo; else window.addEventListener('load', () => { if (window.GFX3D) window.GFX3D.photo = photo; });
})();
