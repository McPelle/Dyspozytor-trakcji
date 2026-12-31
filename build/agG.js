/* =====================================================================================
   agG – Sytuacja / Liczniki / PK+PH / Paliwo:
   1) EZT i hybrydy zawsze w Sytuacji i Licznikach; położenie z lokalizacji w PK+PH (auto, wpis ręczny i Praca mają pierwszeństwo)
   2) nowy pojazd – jeden mechanizm (Sytuacja, Liczniki, Tabor, PK+PH) → S.fleet i wszędzie (PK+PH, Paliwo, Praca…)
   3) tytuł i nagłówki kolumn formatowane ze wstążki jak komórki (S.fmt: s|<arkusz>|_T|t, s|<arkusz>|_H|<kolumna>)
   4) PK+PH: miniony dzień (od 00:01) jasnozielony – tylko pojazdy w Gdyni; zawsze, także przy ręcznym kolorze (10.76)
   5) kolumny automatyczne (Paliwo: służba, jm, Σ służba, obieg; PK+PH: CYKL PRZEGLĄDÓW) – wpis ręczny ma pierwszeństwo, Delete przywraca automat
   6) Praca → Sytuacja: przypadki brzegowe
   ===================================================================================== */

/* ---------- 2) typy pojazdów i nowy pojazd ---------- */
const VEH_TYP_LBL = { EZT: 'EZT – elektryczny zespół trakcyjny (np. EN57)', SZT: 'SZT – spalinowy autobus szynowy (np. SA136)', HYB: 'hybryda (np. 36WEhb)', WAG: 'wagon (np. rowerowy 120A)' };
const VEH_TYP_CYK = { EZT: 'EN57', SZT: 'SA137', HYB: '36WEhb', WAG: '120A' }; /* cykl domyślny dla typu, gdy seria nie ma własnego cyklu */
function vehTypGuess(ser) {
  const s = String(ser || '').toUpperCase().replace(/-\d+$/, '');
  if (/^1\d\dA\b|^1\d\dA$/.test(s)) return 'WAG';
  if (/^\d{2}WEHB/.test(s)) return 'HYB';
  if (/^(EN|ED|ER|EW)\d{2}|^\d{2}WE/.test(s)) return 'EZT';
  if (/^S[ANR]\d{2}/.test(s)) return 'SZT';
  return null;
}
let _vtxF = null, _vtxK = '', _vtxM = new Map();
/* typ pojazdu zapisany w taborze (f.typ) – po numerze albo serii; używane przez isElecVeh / isFuelVeh dla nowych serii */
function vehTypX(x) {
  if (typeof S === 'undefined' || !S || !Array.isArray(S.fleet)) return null;
  const F = S.fleet, k = F.length + '|' + F.map(f => f.typ ? f.id + f.typ : '').join('');
  if (_vtxF !== F || _vtxK !== k) { _vtxF = F; _vtxK = k; _vtxM = new Map(); for (const f of F) if (f && f.typ) { _vtxM.set(String(f.id).toUpperCase(), f.typ); _vtxM.set(String(f.id).replace(/-\d+$/, '').toUpperCase(), f.typ); } }
  return _vtxM.size ? _vtxM.get(String(x || '').toUpperCase()) || null : null;
}
function vehCykFor(ser, typ) {
  if (CYKLE[ser]) return ser;
  const u = String(ser).toUpperCase(); const k = Object.keys(CYKLE).filter(x => !/-/.test(x) && u.startsWith(x.toUpperCase())).sort((a, b) => b.length - a.length)[0];
  return k || VEH_TYP_CYK[typ] || ser;
}
/* dopisanie pojazdu do taboru (bez cofania – wywoływać w vehUndoable) */
/* nowy pojazd na swoim miejscu: w swojej serii wg numeru (EN57-1990 → na końcu EN57, przed EN57AP); nowa seria → na końcu swojej grupy (EZT / hybrydy / SA); kolejność ta sama w PK+PH, Sytuacji, Licznikach, Taborze */
function vehInsertSorted(nf) {
  const F = S.fleet, num = id => { const m = String(id).match(/-(\d+)$/); return m ? +m[1] : 0; }, sr = id => String(id).replace(/-\d+$/, '').toUpperCase(), grp = id => typeof pkGrpN === 'function' ? pkGrpN({ id, ser: '' }) : 0, coach = f => typeof isCoachVeh === 'function' && isCoachVeh(f);
  const s0 = sr(nf.id), n0 = num(nf.id); let at = -1;
  const same = F.map((f, i) => [f, i]).filter(([f]) => sr(f.id) === s0);
  if (same.length) { const nx = same.find(([f]) => num(f.id) > n0); at = nx ? nx[1] : same[same.length - 1][1] + 1; }
  else if (!coach(nf)) { const g = grp(nf.id); let last = -1; F.forEach((f, i) => { if (!coach(f) && grp(f.id) === g) last = i; }); at = last >= 0 ? last + 1 : -1; }
  if (at < 0 || at > F.length) F.push(nf); else F.splice(at, 0, nf);
}
function vehFleetAdd(id, typ, od) {
  if (S.fleet.some(f => f.id.toLowerCase() === id.toLowerCase())) return false;
  const ser = vSeries(id) || sytuSer(id); typ = typ || vehTypGuess(ser) || null;
  vehInsertSorted({ id, cyk: vehCykFor(ser, typ), ser, ...(typ ? { typ } : {}), owner: 'POLREGIO', p1: [], ph: [], uw: '', alias: '', baza: 'GD', stan: 'OK', added: 1, ...(od ? { od } : {}) });
  S.fleetDel = (S.fleetDel || []).filter(x => x !== id);
  try { _vtC.clear(); } catch (e) { }
  return true;
}
/* cofanie dla zmian taboru razem z sytuacją i licznikami (jedno Ctrl+Z) */
function vehUndoable(label, fn, after) {
  if (typeof LIVE !== 'undefined' && LIVE.mode === 'view') { liveRoWarn(); return false; }
  const snap = () => JSON.stringify({ f: S.fleet, del: S.fleetDel || [], s: S.sytu || {}, l: S.lk || {} });
  const reset = () => { _pkRF = null; _syRC = _lkRC = null; try { _vtC.clear(); } catch (e) { } MECH.invalidate(); };
  const redraw = () => { if (S.view === 'grid') renderSheet(); else if (VR[S.view]) VR[S.view](); };
  const before = snap(); fn(); const aft = snap(); if (before === aft) return false;
  const put = js => { const o = JSON.parse(js); S.fleet = o.f; S.fleetDel = o.del; S.sytu = o.s; S.lk = o.l; reset(); save(); redraw(); };
  reset(); undoStack.push({ label, custom: true, snap: true, undo: () => put(before), redo: () => put(aft), view: S.view }); redoStack.length = 0; save(); logChange(label);
  if (after) after(); else redraw(); return true;
}
/* okno: seria, numer i typ – gdy nie da się ich odczytać z wpisu */
function vehFormDlg(ser, nr, typ, head) {
  return new Promise(res => {
    if (document.querySelector('.uiov')) { res(null); return; }
    const prevFocus = document.activeElement;
    const iS = h('input', { class: 'inp', value: ser || '', placeholder: 'np. SA134, EN57, 36WEhb' });
    const iN = h('input', { class: 'inp', value: nr || '', placeholder: 'np. 012 albo 1234', inputmode: 'numeric' });
    const iT = h('select', { class: 'inp' }, h('option', { value: '' }, '– wybierz typ –'), ...Object.entries(VEH_TYP_LBL).map(([v, t]) => h('option', { value: v }, t)));
    iT.value = typ || '';
    const msg = h('div', { class: 'small muted' }, '');
    const close = v => { ov.remove(); res(v); try { prevFocus && prevFocus.focus({ preventScroll: true }); } catch (e) { } };
    const upd = () => { const g = vehTypGuess(iS.value); if (g && !iT._user) iT.value = g; };
    iS.addEventListener('input', upd); iT.addEventListener('change', () => { iT._user = 1; });
    const ok = h('button', { class: 'btn pri', onclick: () => {
      const s = iS.value.replace(/\s+/g, '').replace(/-+$/, ''), n = iN.value.replace(/\D/g, '');
      { const fo = n && typeof vehFindOwn === 'function' ? vehFindOwn(s + '-' + n) : null; if (fo) { close({ id: fo.id, typ: fo.typ || iT.value || vehTypGuess(fo.ser || fo.id), own: true }); return; } } /* Łatka 10.10: „133” + „029” = SA133-029 z taboru */
      if (!/[A-Za-z]/.test(s) || s.length > 20 || /[|:]/.test(s)) { msg.textContent = 'Wpisz serię (litery i cyfry), np. SA134 (pojazdu „' + s + '-' + n + '” nie ma w taborze)'; iS.focus(); return; }
      if (!n) { msg.textContent = 'Wpisz numer pojazdu (cyfry), np. 012'; iN.focus(); return; }
      if (!iT.value) { msg.textContent = 'Wybierz typ pojazdu'; iT.focus(); return; }
      close({ id: syNormVeh(s + '-' + n), typ: iT.value });
    } }, 'OK');
    const no = h('button', { class: 'btn', onclick: () => close(null) }, 'Anuluj');
    const box = h('div', { class: 'uidlg vehnew', tabindex: '-1' }, h('div', { class: 'uimsg' }, head || 'Nowy pojazd – podaj serię, numer i typ'),
      h('label', { class: 'ufield' }, h('span', {}, 'Seria'), iS), h('label', { class: 'ufield' }, h('span', {}, 'Numer'), iN), h('label', { class: 'ufield' }, h('span', {}, 'Typ'), iT), msg,
      h('div', { class: 'small muted' }, 'Pojazd trafi do taboru: PK+PH, Sytuacja, Liczniki, Paliwo (spalinowe), Tabor i rozpoznawanie numerów w Pracy. Cykl przeglądów – wg serii, a gdy seria nowa – domyślny dla typu.'),
      h('div', { class: 'uibtn' }, no, ok));
    const ov = h('div', { class: 'uiov' }, box);
    ov.addEventListener('keydown', e => { e.stopPropagation(); if (e.key === 'Escape') { e.preventDefault(); close(null); } else if (e.key === 'Enter' && e.target.tagName !== 'BUTTON' && e.target.tagName !== 'SELECT') { e.preventDefault(); ok.click(); } });
    document.body.append(ov); upd(); setTimeout(() => (!iS.value ? iS : !iN.value ? iN : !iT.value ? iT : ok).focus(), 0);
  });
}
/* pojazd z taboru po skrócie: seria bez liter (133 = SA133), numer bez zer (29 = 029), dowolne odstępy i kreski */
function vehFindOwn(t) { const r = vehFindOwn0(t); if (r) return r; const c = String(t || '').toLowerCase().replace(/[^a-z0-9]/g, ''); if (c.length < 4) return null; /* Łatka 10.12: zapis bez kresek, np. „sa133029”, „133029” */
  const h2 = (S.fleet || []).filter(f => { const fc = f.id.toLowerCase().replace(/[^a-z0-9]/g, ''); return fc === c || (/^\d+$/.test(c) && fc.replace(/^[a-z]+/, '') === c); }); return h2.length === 1 ? h2[0] : null; }
function vehFindOwn0(t) {
  const tk = String(t || '').trim().match(/[A-Za-z]+|\d+/g) || []; /* Łatka 10.12: „SA-133-029”, „SA 133-029”, „133-029”, „sa133 29” – każdy zapis */
  if (tk.length < 2 || !/^\d{1,5}$/.test(tk[tk.length - 1])) return null; const s = tk.slice(0, -1).join('').toLowerCase(), n = +tk[tk.length - 1];
  const hit = (S.fleet || []).filter(f => { const fs = sytuSer(f.id).toLowerCase().replace(/[^a-z0-9]/g, ''), fn = f.id.replace(/^.*-/, ''); if (!/^\d+$/.test(fn) || +fn !== n) return false; return fs === s || (fs.endsWith(s) && /^[a-z]+$/.test(fs.slice(0, fs.length - s.length))); });
  return hit.length === 1 ? hit[0] : null;
}
/* jedno pytanie o nowy pojazd dla Sytuacji, Liczników, Taboru i PK+PH: { id, typ, own } albo null */
async function vehAsk(msg, allowEmpty) {
  const v = await uiDialog(msg, true, ''); if (v == null) return null; const t = String(v).trim(); if (!t) return allowEmpty ? { empty: true } : null;
  { const fo = vehFindOwn(t); if (fo) return { id: fo.id, typ: fo.typ || vehTypGuess(fo.ser || fo.id), own: true }; } /* Łatka 10.10: „133-029”, „133 29”, „sa133-29” → SA133-029 z taboru */
  const id = syNormVeh(t); const ok = !!id && /[A-Za-z]/.test(id) && /-\d+$/.test(id) && !/[|:]/.test(id) && id.length <= 30;
  if (ok) { const own = S.fleet.find(f => f.id.toLowerCase() === id.toLowerCase()); if (own) return { id: own.id, typ: own.typ || vehTypGuess(own.ser || own.id), own: true }; }
  const ser = ok ? sytuSer(id) : t.replace(/[\s-]*\d+\s*$/, '').trim(), nr = ok ? id.replace(/^.*-/, '') : ((t.match(/\d+\s*$/) || [''])[0].trim());
  const typ = vehTypGuess(ser);
  if (ok && typ) return { id, typ };
  const r = await vehFormDlg(ser, nr, typ, ok ? `Nowa seria ${ser} – wybierz typ pojazdu` : 'Nie da się odczytać serii i numeru – uzupełnij'); if (!r) return null;
  const own = S.fleet.find(f => f.id.toLowerCase() === r.id.toLowerCase()); return own ? { id: own.id, typ: own.typ || r.typ, own: true } : r;
}
const vehAddedToast = id => `Dodano ${id} do taboru – jest w PK+PH, Sytuacji, Licznikach, Taborze${isFuelVeh(id) ? ', Paliwie' : ''} i w Pracy (Ctrl+Z cofa)`;
/* Sytuacja: „＋ Dodaj wiersz” */
syAddRow = (orig => function (day, ri) {
  if (typeof LIVE !== 'undefined' && LIVE.mode === 'view') { liveRoWarn(); return; }
  const sh = VR._sytuSheet; const r = sh && sh.rows[ri != null ? ri : sh.sel.r];
  const hz = r && (r.hala || (r.lbl && String(r.grp).startsWith('H') ? String(r.grp).slice(1) : null));
  if (hz) return orig.apply(this, arguments);
  return vehAsk('Dodaj pojazd do sytuacji taborowej (np. jednostka z innego zakładu albo nowa seria).\nWpisz serię i numer, np. SA134-012, EN57-1234, 36WEhb-010.\nPojazd trafi do taboru (PK+PH, Liczniki, Paliwo, Praca) i zostaje w kolejnych dniach. Usuwanie wiersza: Ctrl+Delete.\n\nZostaw PUSTE i kliknij OK = pusty wiersz, który wypełnisz sam.', true).then(res => {
    if (!res) return; if (res.empty) return syAddFree(day, ri); const id = res.id, lc = id.toLowerCase();
    const hidId = [...syDayHid(S.sytu[day])].find(x => x.toLowerCase() === lc);
    if (hidId) { sytuUndoable(`Sytuacja: przywrócono ${hidId}`, () => { const D = S.sytu[day]; D._hid = D._hid.filter(x => x !== hidId); if (!D._hid.length) delete D._hid; }); toast(`Przywrócono wiersz ${hidId}`, 'ok'); return; }
    const sel = () => { const s = VR._sytuSheet; if (s) { const i = s.rows.findIndex(x => x.id === id); if (i >= 0) s.setSel(i, 3); } };
    const vis = sytuRows(day).find(x => !x.lbl && !x.hala && x.id.toLowerCase() === lc); if (vis) { toast(`${vis.id} już jest w tej sytuacji (Lp ${vis.lp})`, 'warn'); sel(); return; }
    const f = S.fleet.find(x => x.id === id);
    if (f) {
      if (true) { /* Łatka 10.12: pojazd z taboru, którego nie widać w tej sytuacji (Chojnice, stare ustawienia…) – dodaj zawsze */ sytuUndoable(`Sytuacja: dodano ${id}`, () => { const D = S.sytu[day] = S.sytu[day] || {}; D._x = [...(Array.isArray(D._x) ? D._x : []), id]; }); sel(); toast(`Dodano ${id} do tej sytuacji – zostaje w kolejnych dniach (Ctrl+Z cofa)`, 'ok'); return; }
      if (f.od && day < f.od) { vehUndoable(`Sytuacja: ${id} od ${sytuLabel(day)}`, () => { MECH.veh(id).od = day; }, () => { renderSheet(); sel(); }); toast(`${id} jest w sytuacji od ${sytuLabel(day)} (Ctrl+Z cofa)`, 'ok'); return; }
      toast(`${id} już jest w tej sytuacji (grupa może być zwinięta)`, 'warn'); return;
    }
    if (syDayX(day).some(x => x.toLowerCase() === lc)) { toast(`${id} już jest w tej sytuacji`, 'warn'); return; }
    vehUndoable(`Nowy pojazd ${id} (Sytuacja)`, () => vehFleetAdd(id, res.typ, day), () => { renderSheet(); sel(); });
    toast(vehAddedToast(id), 'ok');
  });
})(syAddRow);
/* Liczniki: „＋ Dodaj wiersz” */
lkAddRow = (orig => function (d) {
  if (typeof LIVE !== 'undefined' && LIVE.mode === 'view') { liveRoWarn(); return; }
  return vehAsk('Dodaj pojazd do LICZNIKÓW (np. jednostka z innego zakładu albo nowa seria).\nWpisz serię i numer, np. SA134-012. Pojazd trafi do taboru (PK+PH, Sytuacja, Paliwo, Praca). Usuwanie wiersza: Ctrl+Delete.').then(res => {
    if (!res) return; const id = res.id, lc = id.toLowerCase(); const L0 = S.lk[d] || {};
    const hidId = [...syDayHid(L0)].find(x => x.toLowerCase() === lc);
    if (hidId) { sytuUndoable(`Liczniki: przywrócono ${hidId}`, () => { const L = S.lk[d]; L._hid = L._hid.filter(x => x !== hidId); if (!L._hid.length) delete L._hid; }); return; }
    const sel = () => { const s = VR._lkSheet; if (s) { const i = s.rows.findIndex(x => x.id === id); if (i >= 0) s.setSel(i, 2); } };
    if (lkRows(d).some(x => !x.lbl && x.id.toLowerCase() === lc) || (L0._x || []).some(x => x.toLowerCase() === lc)) { toast(`${id} już jest w tych licznikach`, 'warn'); sel(); return; }
    const f = S.fleet.find(x => x.id === id), od = addDays(d, -1);
    if (f) { if (f.od && od < f.od) { vehUndoable(`Liczniki: ${id} od ${lkLabel(d)}`, () => { MECH.veh(id).od = od; }, () => { renderSheet(); sel(); }); return; } toast(`${id} jest w taborze, ale w Chojnicach – w Licznikach Gdyni go nie ma`, 'warn'); return; }
    vehUndoable(`Nowy pojazd ${id} (Liczniki)`, () => vehFleetAdd(id, res.typ, od), () => { renderSheet(); sel(); });
    toast(vehAddedToast(id), 'ok');
  });
})(lkAddRow);
/* Tabor / PK+PH: „Wstaw pojazd do taboru…” */
fleetAddVeh = (orig => function () {
  return vehAsk('Nowy pojazd w taborze (pojawi się w PK+PH, Sytuacji, Licznikach, Paliwie, Taborze i w Pracy).\nWpisz serię i numer, np. SA134-012, EN57-1234, 36WEhb-010.').then(res => {
    if (!res) return; if (res.own) { toast(`${res.id} już jest w taborze`, 'warn'); return; }
    vehUndoable(`Tabor: dodano ${res.id}`, () => vehFleetAdd(res.id, res.typ, todayIso()), () => { if (S.view === 'grid') { renderSheet(); const s = SimpleSheet.active; if (s) { const i = s.rows.findIndex(x => x.id === res.id); if (i >= 0) s.setSel(i, 0); } } else if (VR[S.view]) VR[S.view](); });
    toast(vehAddedToast(res.id), 'ok');
  });
})(fleetAddVeh);
/* usunięcie z taboru: znika wszędzie (także wiersze dopisane w Sytuacji / Licznikach); wpisy w Pracy i PK+PH zostają */
fleetDelVeh = (orig => function (id) {
  if (!id || !S.fleet.some(f => f.id === id)) return;
  uiConfirm(`Usunąć ${id} z taboru? Zniknie z PK+PH, Sytuacji, Liczników, Paliwa i Taboru (wpisy w Pracy zostają). Ctrl+Z cofa.`).then(ok => { if (!ok) return;
    vehUndoable(`Tabor: usunięto ${id}`, () => {
      S.fleet = S.fleet.filter(f => f.id !== id); S.fleetDel = [...new Set([...(S.fleetDel || []), id])];
      for (const B of [S.sytu || {}, S.lk || {}]) for (const o of Object.values(B)) if (o && typeof o === 'object') for (const k of ['_x', '_hid']) if (Array.isArray(o[k]) && o[k].includes(id)) { o[k] = o[k].filter(x => x !== id); if (!o[k].length) delete o[k]; }
    });
    toast(`Usunięto ${id} z taboru (Ctrl+Z cofa)`, 'ok'); });
})(fleetDelVeh);
/* Tabor (widok kart): przycisk „＋ Nowy pojazd” */
if (typeof VR !== 'undefined' && VR.tabor) VR.tabor = (orig => function () {
  const r = orig.apply(this, arguments);
  try { const hd = document.querySelector('#v-tabor .vhead'); if (hd && !hd.querySelector('.vehaddb')) { const b = h('button', { class: 'btn sm vehaddb', title: 'Dodaj nowy pojazd do taboru – trafi do PK+PH, Sytuacji, Liczników, Paliwa i Pracy (Ctrl+Z cofa)', onclick: () => fleetAddVeh() }, '＋ Nowy pojazd'); const q = hd.querySelector('#tvq'); if (q) q.before(b); else hd.append(b); } } catch (e) { }
  return r;
})(VR.tabor);
/* Praca: numery nowych serii (np. ED72-001, SN84-003) rozpoznawane w komórkach – reszta wpisu jak dotąd */
let _vxF = null, _vxK = '', _vxR = null;
function vehExtraSer(orig) {
  const F = S && S.fleet; if (!F) return null; const k = F.map(f => f.id).join(',');
  if (_vxF === F && _vxK === k) return _vxR; _vxF = F; _vxK = k; _vxR = null;
  const sers = new Map(); for (const f of F) { let t = []; try { t = orig(f.id); } catch (e) { } if (!t.some(x => String(x).toUpperCase() === f.id.toUpperCase())) { const s = f.id.replace(/-\d+$/, ''); if (/[A-Za-z]/.test(s)) sers.set(s.toUpperCase(), s); } }
  if (!sers.size) return null; const esc2 = x => x.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); const alt = [...sers.keys()].sort((a, b) => b.length - a.length).map(esc2).join('|');
  return (_vxR = { re: new RegExp('(^|[^A-Z0-9])(' + alt + ')\\s*-?\\s*\\d', 'i'), re1: new RegExp('^\\s*(' + alt + ')\\s*-?\\s*(\\d{1,4})(?!\\d)', 'i') });
}
vehTokens_ = (orig => function (v) {
  let ex = null; try { ex = vehExtraSer(orig); } catch (e) { }
  const s = String(v || '').toUpperCase(); if (!ex || !ex.re.test(s)) return orig(v);
  const out = []; let buf = []; const flush = () => { if (buf.length) { out.push(...orig(buf.join('+'))); buf = []; } };
  for (const p of s.split('+')) { const m = p.match(ex.re1); if (m) { flush(); const f = S.fleet.find(x => x.id.toUpperCase().startsWith(m[1] + '-') && +x.id.replace(/^.*-/, '') === +m[2]); out.push(f ? f.id.toUpperCase() : m[1] + '-' + m[2]); } else buf.push(p); }
  flush(); return out;
})(vehTokens_);

/* ---------- 1) położenie z lokalizacji w PK+PH ---------- */
/* inna lokalizacja niż Gdynia (np. Bydgoszcz, Emilianów) – nazwa wielkimi literami; Chojnice tylko dla EZT i hybryd (autobusy SA z Chojnic nie są w sytuacji Gdyni) */
function syLocPol(day, id) {
  if (!day || !id) return null; const f = MECH.veh(id); if (!f) return null;
  const a = MECH.avail(id, day); if (!a || /^(GD|X|UTK|NAPR)$/.test(a)) return null;
  if (a === 'CH' && sytuGrp(f) >= 2 && !(typeof syKeepAt === 'function' && syKeepAt(id, day) === 1)) return null; /* 10.84: autobus „praca w Chojnicach” – położenie CHOJNICE */
  const nm = a === 'CH' ? 'CHOJNICE' : String((S.locNames || {})[a] || a).toUpperCase();
  return { v: sytuSt(nm), src: `PK+PH: lokalizacja ${MECH.availLabel[a] || a} (${plDate(day)})` };
}
sytuAuto = (orig => function (day, id) {
  const a = orig(day, id); if (a && a.pol) return a; /* pojazd jeździ – Praca ma pierwszeństwo */
  const L = syLocPol(day, id); if (!L) return a;
  return a ? { ...a, pol: L.v, src: [...(a.src || []), L.src], _loc: 1 } : { pr: '', pol: L.v, src: [L.src], _loc: 1 };
})(sytuAuto);
const syPolIsLoc = (day, r) => { if (!day || !r || r.lbl || r.hala) return false; const a = sytuAuto(day, r.id); return !!(a && a._loc && sytuSrc(day, r, 'pol') === 'auto'); };
/* „＋ Nowy dzień”: położenie wzięte z lokalizacji PK+PH nie przechodzi jako wpis ręczny (po powrocie do Gdyni nie zostaje „BYDGOSZCZ”) */
sytuCopyExact = (orig => function (prev, day) {
  const D = orig.apply(this, arguments);
  try { for (const f of S.fleet) { const r = { id: f.id, f }; if (!syPolIsLoc(prev, r)) continue; const o = D[f.id]; if (!o || !o.pol) continue; const L = sytuAuto(prev, f.id); if (o.pol !== L.pol) continue; delete o.pol; if (o._s) { delete o._s.pol; if (!Object.keys(o._s).length) delete o._s; } if (!Object.keys(o).length) delete D[f.id]; } } catch (e) { }
  return D;
})(sytuCopyExact);
sytuHint = (orig => function (day, r, k, prev) {
  if (k === 'pol' && prev && r && !r.lbl && !r.hala && syPolIsLoc(prev, r)) return orig.call(this, day, r, k, null);
  return orig.apply(this, arguments);
})(sytuHint);
/* Liczniki: położenie z lokalizacji PK+PH także wtedy, gdy na tę noc nie ma Sytuacji */
lkSyPol = (orig => function (d, r) {
  const v = orig.apply(this, arguments); if (v || !r || r.lbl) return v;
  const L = syLocPol((S.lk[d] && S.lk[d].od) || addDays(d, -1), r.id); return L ? L.v : ''; /* ta sama noc co Sytuacja (dzień „od”) */
})(lkSyPol);

/* ---------- 6) Praca → Sytuacja: przypadki brzegowe ---------- */
/* zjazd na koniec dnia: w Pracy często są dwa kursy zjazdowe (do GP i do Cisowej) – gdy pojazd jest w obu, miejsce noclegu jest nieznane
   (dotąd brany był przypadkowo ostatni wg godziny). Wtedy położenie z Pracy nie jest podawane – wpisz je; numer wyjazdowy dobierze się sam. */
function syZjAmb(A) { let i = (A || []).length; while (i > 0 && /^P/i.test(A[i - 1].r.rodz || '')) i--; const st = stDep; const tail = (A || []).slice(i).filter(x => !st(x.r.od)); return new Set(tail.map(x => st(x.r.do)).filter(Boolean)).size > 1; } /* tylko kursy równoległe (np. z Gdyni Gł.), nie przestawienie Cisowa→Postojowa */
sytuAuto = (orig => function (day, id) {
  const a = orig(day, id); if (!a || !a.pol) return a;
  const o = (fleetUsage().get(id) || {})[day]; if (!o) return a;
  const A = o.rows.filter(x => x.r && !x.r.strike).slice().sort((p, q) => syMin(p.r.odj) - syMin(q.r.odj)); if (!syZjAmb(A)) return a;
  return { ...a, pol: '', src: [...(a.src || []), `${plDate(day)}: zjazd do GP albo do Cisowej – w Pracy pojazd jest w obu kursach zjazdowych; wpisz położenie`] };
})(sytuAuto);
/* import z Excela – bez zmian: plik z programu zna wpisy ręczne (__man) i tylko je zostawia twarde; plik obcy: numery i stacje miękkie (Praca wygrywa), opisy (USTERKA…) ręczne – sprawdza test p6 */

/* ---------- 3) formatowanie tytułu i nagłówków kolumn ze wstążki ---------- */
const ssShKey = sh => sh.cfg.fmtName || sh.cfg.name;
const ssHK = (sh, k) => `s|${ssShKey(sh)}|_H|${k}`;
const ssTK = sh => `s|${ssShKey(sh)}|_T|t`;
const ssFmtCss = f => fmtCss(f) + (f && f.fc ? `-webkit-text-fill-color:${String(f.fc).replace(/[^#\w]/g, '')}!important;` : '');
function ssTitleEl(sh) { return (sh._ttl && sh._ttl.isConnected && sh._ttl.querySelector('th.title')) || (sh.wrap && sh.wrap.querySelector('thead th.title')) || null; }
function ssHdrPaint(sh) {
  if (!sh || !sh.wrap) return; const F = S.fmt || {}; const hs = sh._hs;
  for (const th of sh.wrap.querySelectorAll('thead tr.h2s th[data-hc]')) {
    const ci = +th.dataset.hc, c = sh.cols[ci]; if (!c) continue; const f = F[ssHK(sh, c.k)];
    if (th._agG != null) { th.style.cssText = th._agG; th.classList.remove('fmt', 'fmtc', 'fmtbg', 'fmtb', 'fmti', 'fmtu', 'fmtfs', 'fmtff', 'ssfmt'); } else th._agG = th.style.cssText;
    if (f) { th.style.cssText = th._agG + ssFmtCss(f); th.classList.add('ssfmt', ...fmtCls(f).trim().split(/\s+/).filter(x => /^fmt(c|bg|b|i|u|fs|ff)?$/.test(x))); }
    th.classList.toggle('sshsel', !!(hs && hs.t === 'h' && ci >= Math.min(hs.c0, hs.c1) && ci <= Math.max(hs.c0, hs.c1)));
  }
  const tt = ssTitleEl(sh); if (!tt) return; const f = F[ssTK(sh)];
  const tx = [...tt.querySelectorAll('.sytt,.sym,.lkfull,.lkshort')]; const tgt = tx.length ? tx : [tt.querySelector('.sstt') || tt];
  for (const el of new Set([tt, ...tgt])) { if (el._agG != null) el.style.cssText = el._agG; else el._agG = el.style.cssText; }
  if (f) { const bg = f.bg && /^#[0-9a-f]{3,8}$/i.test(f.bg) ? `background:${f.bg}!important;background-color:${f.bg}!important;` : ''; if (bg) tt.style.cssText = tt._agG + bg; const g = { ...f }; delete g.bg; delete g.bd; delete g.al; const css = ssFmtCss(g); for (const el of tgt) el.style.cssText = el._agG + css + (el === tt ? bg : ''); }
  tt.classList.toggle('sshsel', !!(hs && hs.t === 't'));
}
(function () {
  const P = SimpleSheet.prototype; const _r = P.render, _ss = P.setSel, _k = P.key;
  P.render = function () { const res = _r.apply(this, arguments); try { ssHdrPaint(this); } catch (e) { } return res; };
  P.setSel = function () { if (this._hs) { this._hs = null; try { ssHdrPaint(this); } catch (e) { } } return _ss.apply(this, arguments); };
  P.key = function (e) {
    if (!this.ed && !uiModalOpen()) {
      const hs = this._hs, k = e.key;
      if (!hs && k === 'ArrowUp' && !e.shiftKey && !e.ctrlKey && !e.altKey && this.sel.r === 0 && this.sel.ar === 0) { e.preventDefault(); this._hs = { t: 'h', c0: this.sel.c, c1: this.sel.c }; ssHdrPaint(this); if (window.fmtSync) fmtSync(); return; }
      if (hs && k === 'ArrowUp' && hs.t === 'h' && !e.shiftKey && ssTitleEl(this)) { e.preventDefault(); this._hs = { t: 't' }; ssHdrPaint(this); if (window.fmtSync) fmtSync(); return; }
      if (hs && k === 'ArrowDown' && !e.shiftKey) { e.preventDefault(); if (hs.t === 't') { this._hs = { t: 'h', c0: this.sel.c, c1: this.sel.c }; ssHdrPaint(this); } else { this._hs = null; this.setSel(0, Math.min(hs.c0, hs.c1)); } if (window.fmtSync) fmtSync(); return; }
      if (hs && hs.t === 'h' && (k === 'ArrowLeft' || k === 'ArrowRight') && !e.ctrlKey) { e.preventDefault(); const n = this.cols.length - 1, d = k === 'ArrowLeft' ? -1 : 1; if (e.shiftKey) hs.c1 = Math.max(0, Math.min(n, hs.c1 + d)); else hs.c0 = hs.c1 = Math.max(0, Math.min(n, hs.c1 + d)); ssHdrPaint(this); if (window.fmtSync) fmtSync(); return; }
      if (hs && (k === 'Escape' || /^(Arrow|Page|Home|End|Tab|Enter|F2)/.test(k) || (k.length === 1 && !e.ctrlKey && !e.metaKey && !e.altKey) || ((e.ctrlKey || e.metaKey) && /^[a ]$/i.test(k)))) { this._hs = null; ssHdrPaint(this); if (k === 'Escape') { e.preventDefault(); if (window.fmtSync) fmtSync(); return; } }
    }
    return _k.apply(this, arguments);
  };
})();
/* klik w nagłówek kolumny – kolumna zaznaczona jak dotąd, a wstążka formatuje nagłówek; klik w tytuł – formatuje tytuł */
document.addEventListener('click', e => {
  const sh = SimpleSheet.active; if (!sh || !sh.wrap || !sh.wrap.isConnected || !e.target.closest) return;
  if (e.target.closest('button,input,select,a,.sytg,.ddb,.xfb')) return;
  const th = e.target.closest('#sheethost thead tr.h2s th[data-hc]');
  if (th && sh.wrap.contains(th)) { if (sh.wrap.classList.contains('ssrs')) return; const c = +th.dataset.hc; sh._hs = e.shiftKey && sh._hs && sh._hs.t === 'h' ? { t: 'h', c0: sh._hs.c0, c1: c } : { t: 'h', c0: c, c1: c }; ssHdrPaint(sh); if (window.fmtSync) fmtSync(); return; }
  const tt = e.target.closest('#sheethost th.title'); if (tt && tt === ssTitleEl(sh)) { sh._hs = { t: 't' }; ssHdrPaint(sh); if (window.fmtSync) fmtSync(); try { sh.wrap.focus({ preventScroll: true }); } catch (er) { } }
});
fmtTarget = (orig => function () {
  const t = orig.apply(this, arguments); const sh = typeof fmtSheetOn === 'function' && fmtSheetOn();
  if (!t || !sh || !sh._hs) return t; const hs = sh._hs;
  let keys; if (hs.t === 't') keys = [ssTK(sh)]; else { keys = []; for (let c = Math.min(hs.c0, hs.c1); c <= Math.max(hs.c0, hs.c1); c++) if (sh.cols[c]) keys.push(ssHK(sh, sh.cols[c].k)); }
  return { pos: keys.map((k, i) => [-1, i]), keys, cur: keys[0] || null, refresh: () => { try { if (sh.wrap && sh.wrap.isConnected) sh.render(); else renderSheet(); } catch (e) { } } };
})(fmtTarget);
fmtSize = (orig => function (step) {
  const sh = typeof fmtSheetOn === 'function' && fmtSheetOn(); if (!sh || !sh._hs || fmtCurrent().fs) return orig.apply(this, arguments);
  const el = sh._hs.t === 't' ? (ssTitleEl(sh) && (ssTitleEl(sh).querySelector('.sytt,.lkfull,.sstt') || ssTitleEl(sh))) : sh.wrap.querySelector(`thead tr.h2s th[data-hc="${sh._hs.c1}"]`);
  const g = parseFloat(getComputedStyle(document.body).getPropertyValue('--gfs')) || 1; const base = el ? Math.round(parseFloat(getComputedStyle(el).fontSize) / g) : 14;
  let i = FMT_SIZES.findIndex(s => s >= base); if (i < 0) i = FMT_SIZES.length - 1;
  if (step > 0) i = FMT_SIZES[i] > base ? i : Math.min(FMT_SIZES.length - 1, i + 1); else i = Math.max(0, (FMT_SIZES[i] >= base ? i - 1 : i));
  fmtSet('fs', FMT_SIZES[i], 'rozmiar ' + FMT_SIZES[i]);
})(fmtSize);
fmtToggle = (orig => function (prop, label) {
  const sh = typeof fmtSheetOn === 'function' && fmtSheetOn(); if (!sh || !sh._hs || prop !== 'b' || fmtCurrent().b != null) return orig.apply(this, arguments);
  const tt = ssTitleEl(sh); const el = sh._hs.t === 't' ? (tt && (tt.querySelector('.sytt,.lkfull,.sstt') || tt)) : sh.wrap.querySelector(`thead tr.h2s th[data-hc="${sh._hs.c1}"]`);
  const on = !(el && +getComputedStyle(el).fontWeight >= 600); fmtApply(label + (on ? ' ✓' : ' ✗'), f => { f.b = on ? 1 : 0; return f; });
})(fmtToggle);
/* Excel: tytuł i nagłówki wg formatowania */
const ssArgb = c => { let x = String(c || '').replace('#', ''); if (/^[0-9a-f]{3}$/i.test(x)) x = x.split('').map(a => a + a).join(''); return /^[0-9a-f]{6}$/i.test(x) ? 'FF' + x.toUpperCase() : null; };
xlSheetFromView = (orig => function (wb, sh) {
  const ws = orig.apply(this, arguments); if (!ws || !sh) return ws;
  try {
    const F = S.fmt || {}, f = F[ssTK(sh)], N = sh.cols.length;
    if (f) { const c = ws.getCell(1, 1); const fx = (fo, red) => { const o = { ...(fo || {}) }; if (f.fc && !red && ssArgb(f.fc)) o.color = { argb: ssArgb(f.fc) }; if (f.b != null) o.bold = !!f.b; if (f.i) o.italic = true; if (f.u) o.underline = true; if (+f.fs > 0) o.size = +f.fs; if (f.ff) o.name = String(f.ff); return o; };
      if (c.value && c.value.richText) c.value = { richText: c.value.richText.map(r => ({ ...r, font: fx(r.font, r.font && r.font.color && r.font.color.argb === 'FFD4001A') })) };
      c.font = fx(c.font, false); if (ssArgb(f.bg)) for (let i = 1; i <= N; i++) ws.getCell(1, i).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: ssArgb(f.bg) } };
      if (+f.fs > 0) ws.getRow(1).height = Math.max(30, Math.round(+f.fs * 1.6)); }
    sh.cols.forEach((col, i) => { const hf = F[ssHK(sh, col.k)]; if (!hf) return; const c = ws.getCell(2, i + 1); const o = { ...(c.font || {}) }; if (hf.b != null) o.bold = !!hf.b; if (hf.fc && ssArgb(hf.fc)) o.color = { argb: ssArgb(hf.fc) }; if (+hf.fs > 0) o.size = +hf.fs; if (hf.i) o.italic = true; c.font = o; if (ssArgb(hf.bg)) c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: ssArgb(hf.bg) } }; });
  } catch (e) { console.warn('agG xl', e); }
  return ws;
})(xlSheetFromView);
/* wydruk Sytuacji / Liczników / tabel: tytuł wg formatowania */
ssPrintSnapshot = (orig => function (sheet) {
  let html = orig.apply(this, arguments); try { const f = html && sheet && (S.fmt || {})[ssTK(sheet)]; if (f) { let z = ''; const ok = v => /^#[0-9a-f]{3,8}$/i.test(String(v || ''));
    if (ok(f.fc)) z += `color:${f.fc}!important;`; if (ok(f.bg)) z += `background:${f.bg}!important;`; if (f.b != null) z += `font-weight:${f.b ? 800 : 400}!important;`; if (f.i) z += 'font-style:italic;'; if (f.u || f.s) z += `text-decoration:${f.u ? 'underline ' : ''}${f.s ? 'line-through' : ''};`; if (+f.fs > 0) z += `font-size:${(+f.fs * 13 / 22).toFixed(1)}pt!important;`; if (f.ff) z += `font-family:'${String(f.ff).replace(/["'<>;{}\\&]/g, '')}',sans-serif!important;`;
    if (z) html = html.replace('<h1>', `<h1 style="${z}">`); } } catch (e) { } return html;
})(ssPrintSnapshot);
/* wydruk zwykłych arkuszy (PK+PH, Paliwo…): kolory komórek z formatowania, minione dni PK+PH i nagłówki */
prnTable = (orig => function (t) {
  const out = orig.apply(this, arguments);
  try { const src = [...t.querySelectorAll('tr')].filter(tr => !(tr.style.display === 'none' || tr.classList.contains('newrow')));
    src.forEach((tr, i) => { const o = out.rows[i]; if (!o) return; const cs = [...tr.children].filter(c => !c.classList.contains('fmtmgc'));
      cs.forEach((c, j) => { const n = o.cells[j]; if (!n || !(c.classList.contains('pkpast') || c.classList.contains('fmt') || c.classList.contains('ssfmt'))) return; const g = getComputedStyle(c);
        n.style.cssText += `background:${g.backgroundColor};color:${g.color};font-weight:${g.fontWeight};-webkit-print-color-adjust:exact;print-color-adjust:exact`; }); }); } catch (e) { }
  return out;
})(prnTable);

/* ---------- 4) PK+PH: miniony dzień jasnozielony (od 00:01), tylko pojazdy w Gdyni ---------- */
const pkPastCut = () => plIso(new Date(Date.now() - 60000)); /* dzień uznany za miniony od 00:01 */
function pkPastOn(r, c, m) {
  if (!r || r.lbl || !c || !c.date || !r.id || !MECH.veh(r.id)) return false;
  if (c.date >= pkPastCut()) return false;
  if (MECH.avail(r.id, c.date) !== 'GD') return false; /* Chojnice, inna lokalizacja, naprawa, wyłączony – bez zieleni */
  const v = String(((S.pkph || {})[m] || {})[r.id] ? (S.pkph[m][r.id][+c.date.slice(8)] || '') : '').toUpperCase();
  return !/NAPR|^\s*(X|CH|N)\s*$/.test(v);
}
{ let _pkDay = null; setInterval(() => { try { const d = pkPastCut(); if (_pkDay === null) { _pkDay = d; return; } if (d !== _pkDay) { _pkDay = d; if (S.view === 'grid' && /^k:/.test(curTabKey())) { const sh = SimpleSheet.active; if (sh && !sh.ed) sh.render(); } } } catch (e) { } }, 15000); }

/* ---------- 5) kolumny automatyczne – wpis ręczny ma pierwszeństwo (jeden mechanizm dla arkuszy) ---------- */
const SS_OV = [
  { on: cfg => /^Paliwo /.test(cfg.name || ''), col: (r, c) => ['sl', 'jm', 'dsum', 'ob'].includes(c.k) },
  { on: cfg => /^PK\+PH \d{4}-\d\d$/.test(cfg.fmtName || ''), col: (r, c) => !!c.cy },
];
const ssOvStore = cfg => { S.settings = S.settings || {}; const A = S.settings.ssOv = S.settings.ssOv || {}; const k = cfg.fmtName || cfg.name; return A[k] = A[k] || {}; };
const ssOvRid = r => r && (r.id ?? r.uid);
function ssOvGet(cfg, r, c) { const A = (S.settings && S.settings.ssOv || {})[cfg.fmtName || cfg.name]; const o = A && A[ssOvRid(r)]; return o && c.k in o ? o[c.k] : undefined; }
function ssOvSet(cfg, r, c, v) { const A = ssOvStore(cfg), id = ssOvRid(r); if (v == null) { if (A[id]) { delete A[id][c.k]; if (!Object.keys(A[id]).length) delete A[id]; } } else { A[id] = A[id] || {}; A[id][c.k] = String(v); } const all = S.settings.ssOv; const k = cfg.fmtName || cfg.name; if (!Object.keys(all[k]).length) delete all[k]; if (!Object.keys(all).length) delete S.settings.ssOv; }
/* 10.13: ręcznie wpisana służba tankowania (do pliku Excel) */
function fuelSlOv(f) { const A = (S.settings && S.settings.ssOv) || {}; for (const k in A) if (/^Paliwo /.test(k) && A[k][f.id] && 'sl' in A[k][f.id]) return slFmt(A[k][f.id].sl); return null; } /* 10.27: „12 / 13” */
function ssOvPatch(cfg) {
  if (!cfg || cfg._agG) return; cfg._agG = 1;
  const spec = SS_OV.find(x => { try { return x.on(cfg); } catch (e) { return false; } });
  const isPk = /^PK\+PH \d{4}-\d\d$/.test(cfg.fmtName || ''), m = isPk ? cfg.fmtName.slice(6) : '';
  if (!spec && !isPk) return;
  const ov = (r, c) => !!(spec && r && c && !r._new && !r._sum && !r.lbl && ssOvRid(r) != null && spec.col(r, c));
  const ro0 = cfg.readonly, cell0 = cfg.cell, old0 = cfg.oldVal, set0 = cfg.setVal;
  if (spec) {
    cfg.readonly = (r, c) => ov(r, c) ? false : !!(ro0 && ro0(r, c));
    cfg.oldVal = (r, c) => ov(r, c) ? '\u0001OV' + JSON.stringify(ssOvGet(cfg, r, c) ?? null) : old0 ? old0(r, c) : null;
    cfg.setVal = (r, c, v) => { if (!ov(r, c)) return set0(r, c, v); const s = typeof v === 'string' ? v : String(v ?? ''); if (s.startsWith('\u0001OV')) { const x = JSON.parse(s.slice(3)); ssOvSet(cfg, r, c, x); return; } let t = s.replace(/\s+/g, ' ').trim(); if (c.k === 'sl') t = slFmt(t); ssOvSet(cfg, r, c, t); }; /* 10.26: Delete = pusta komórka (Ctrl+Z przywraca) */
  }
  cfg.cell = (r, c, ri) => {
    if (ov(r, c)) { const o = ssOvGet(cfg, r, c); if (o === '') return { text: '', raw: '', cls: 'ssov', title: 'Wyczyszczone (Delete) – Ctrl+Z przywraca, możesz też wpisać wartość' }; if (o != null) return c.k === 'sl' && typeof slSpanAll === 'function' ? { html: slSpanAll(o), raw: o, cls: 'ssov', title: 'Służba wpisana ręcznie – kolor jak w Pracy; Delete czyści, Ctrl+Z przywraca' } : { text: o, raw: o, cls: 'ssov', title: 'Wpis ręczny zamiast wartości automatycznej – Delete czyści, Ctrl+Z przywraca' }; } /* 10.13: ręczna służba w kolorze służby */
    let x = cell0(r, c, ri); if (isPk && pkPastOn(r, c, m)) { x = { ...(x || {}) }; x.cls = (x.cls || '') + ' pkpast'; } return x;
  };
}
(function () { const P = SimpleSheet.prototype, _b = P.build; P.build = function () { try { ssOvPatch(this.cfg); } catch (e) { console.warn('agG ov', e); } return _b.apply(this, arguments); }; })();

/* ---------- style ---------- */
(function () {
  const st = document.createElement('style'); st.id = 'agGcss';
  st.textContent = `#sheethost .grid.ss tbody td.pkpast:not(.fmtbg){background:#e2efda!important;background-color:#e2efda!important} /* 10.44: odkreślony (miniony) dzień = ten sam jasny zielony co ręcznie zaznaczone dni (#e2efda) – w całym PK+PH, każdy miesiąc i rok */
#sheethost thead th.sshsel,#sheethost th.title.sshsel{outline:3px solid #217346!important;outline-offset:-3px}
#sheethost .grid.ss td.ssov{font-style:normal}
.uidlg.vehnew select.inp{min-width:260px}`;
  document.head.append(st);
})();

/* ---------- samouczek ---------- */
try {
  const at = () => { const i = TUT.findIndex(t => t.g === 'Nowości'); return i < 0 ? TUT.length : i; };
  TUT.splice(at(), 0,
    { g: 'Nowości', t: 'Nowy pojazd – jeden sposób w całym programie', ic: '🚆', kw: 'nowy pojazd dodaj wiersz tabor seria numer typ ezt szt wagon hybryda sytuacja liczniki pk+ph paliwo praca',
      s: ['Kliknij <b>＋ Dodaj wiersz</b> w Sytuacji albo w Licznikach, albo <b>＋ Nowy pojazd</b> w widoku Tabor (w PK+PH: prawy przycisk → Wstaw pojazd do taboru).', 'Wpisz serię i numer, np. <b>SA134-012</b>. Gdy seria jest nowa albo program nie umie odczytać wpisu – pokaże okienko: Seria, Numer i Typ (EZT, spalinowy, hybryda, wagon).', 'Pojazd od razu jest w PK+PH, Sytuacji, Licznikach, Paliwie (spalinowe), Taborze i w Pracy. Cykl przeglądów – wg serii, a dla nowej serii domyślny dla typu.', 'Usunięcie z taboru (PK+PH: Ctrl+Delete na pojeździe) usuwa go wszędzie. Ctrl+Z cofa.'] },
    { g: 'Nowości', t: 'Położenie z PK+PH (Bydgoszcz, Emilianów…)', ic: '📍', kw: 'położenie lokalizacja pk+ph bydgoszcz emilianów inna lokalizacja sytuacja liczniki ezt hybryda',
      s: ['Gdy w PK+PH ustawisz pojazdowi inną lokalizację (kliknij kolumnę Lokalizacja → Inna…), w Sytuacji i w Licznikach w polu <b>Położenie</b> pojawi się ta miejscowość – sama.', 'Wpis ręczny i pociąg z Pracy mają pierwszeństwo. Zespoły elektryczne (EZT) i hybrydy są w Sytuacji i Licznikach zawsze.'] },
    { g: 'Nowości', t: 'Kolor i czcionka tytułu oraz nagłówków kolumn', ic: '🎨', kw: 'nagłówek tytuł kolor tło pogrubienie rozmiar czcionka wstążka sytuacja pk+ph paliwo',
      s: ['Kliknij nagłówek kolumny (np. <b>Położenie</b>) albo tytuł arkusza – dostaje zieloną ramkę.', 'Wybierz na wstążce kolor czcionki, tło, pogrubienie albo rozmiar – zmieni się tylko nagłówek (tytuł). Strzałka ↑ z pierwszego wiersza też przechodzi na nagłówek.', 'Formatowanie jest w wydruku i w Excelu. Ctrl+Z cofa.'] },
    { g: 'Nowości', t: 'PK+PH: miniony dzień na zielono', ic: '🟩', kw: 'pk+ph miniony dzień zielony północ kolor gdynia',
      s: ['Po północy (o 00:01) kolumna minionego dnia w PK+PH robi się jasnozielona – tylko pojazdy w Gdyni (nie Chojnice, naprawa, wyłączone).', 'Zawsze – nawet gdy kratka ma kolor wpisany ręcznie (biały, niebieski, każdy). Zielone dni są też na wydruku i w Excelu.'] },
    { g: 'Nowości', t: 'Szare pola automatyczne też można wpisać', ic: '✏', kw: 'paliwo służba suma obieg cykl przeglądów szare pole automatyczne wpis ręczny delete',
      s: ['W Paliwie (Służba, L, Σ służba, Obieg) i w PK+PH (CYKL PRZEGLĄDÓW) możesz wpisać własną wartość – ma pierwszeństwo przed wyliczoną.', 'Delete przywraca wartość automatyczną. Ctrl+Z cofa.'] });
} catch (e) { }

/* 10.76 MECHANIZM (dyspozytor 27.12.2026: „ktoś odznaczył 26 dzień w ciągu dnia… ja to odznaczyłem z powrotem na biały… jest 27 i nie wskoczył dzień 26 w PK+PH na zielono…
   niezależnie, czy ktoś zaznaczy ręcznie na zielono, a ja potem oznaczę na biało – program o 00:01 musi je odznaczyć na zielono”):
   + „nawet na niebiesko… ma być zawsze zielona, niezależnie co my tu sobie uzupełnimy”): miniony dzień (pojazd w Gdyni) jest ZAWSZE jasnozielony,
   bez względu na ręczny kolor kratki (biały, zielony, niebieski, każdy). Dane i formatowanie nie są zmieniane – tylko wyświetlanie (ekran, wydruk, PDF, Excel z ekranu). Nie usuwać. */
function pkPastOverride(bg) { return true; /* 10.76: każdy kolor – decyzja dyspozytora */ }
function pkPastOverrideOld(bg) { const m = /^#?([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(String(bg || '').trim()); if (!m) return /^(white|transparent|none)$/i.test(String(bg || '').trim()) || !String(bg || '').trim();
  let x = m[1]; if (x.length === 3) x = x.split('').map(c => c + c).join(''); const r = parseInt(x.slice(0, 2), 16), g = parseInt(x.slice(2, 4), 16), b = parseInt(x.slice(4, 6), 16);
  if (r >= 0xf0 && g >= 0xf0 && b >= 0xf0) return true; /* biały / prawie biały */
  return g > r + 8 && g > b + 8; /* zielony (każdy odcień) */ }
function pkPastPaint(sh) { try { if (!sh || !sh.wrap || !/^PK\+PH \d{4}-\d\d$/.test((sh.cfg && sh.cfg.fmtName) || '')) return;
  for (const td of sh.wrap.querySelectorAll('tbody td.pkpast.fmtbg')) { const r = +td.dataset.r, c = +td.dataset.c; const row = sh.rows[r], col = sh.cols[c]; if (!row || !col) continue;
    let f = null; try { f = S.fmt && S.fmt[sh.fmtKey(row, col)]; } catch (e) { } if (!f || !pkPastOverride(f.bg)) continue;
    td.style.setProperty('background', '#e2efda', 'important'); td.style.setProperty('background-color', '#e2efda', 'important'); td.dataset.pkpw = 1; } } catch (e) { } }
(function () { const P = SimpleSheet.prototype; for (const k of ['render', 'paint']) { const o = P[k]; if (typeof o !== 'function') continue; P[k] = function () { const r = o.apply(this, arguments); pkPastPaint(this); return r; }; } })();

/* 10.76 MECHANIZM (dyspozytor 27.12.2026: „jak wciśnie nowy dzień, to z automatu ta sytuacja z 31… na 1 stycznia… wyląduje w styczniu i wraz z tym
   automatycznie powinna być nowa zakładka z licznikami… za każdym razem musi być jako niezawodny mechanizm”): „＋ Nowy dzień” w Sytuacji, który tworzy
   1. dzień miesiąca (31/01, 30/01, 28/01 …), od razu zakłada też LICZNIKI tego przełomu (np. 31.12-01.01) – gdy ich jeszcze nie ma. Istniejących liczników
   nie rusza. Po wszystkim otwarta zostaje nowa Sytuacja. Nie usuwać. */
(function () { const o = sytuNew; sytuNew = function () { const before = new Set(Object.keys(S.sytu || {}).filter(k => S.sytu[k] && !S.sytu[k]._auto)); const r = o.apply(this, arguments);
  try { const nd = Object.keys(S.sytu || {}).filter(k => /^\d{4}-\d\d-01$/.test(k) && S.sytu[k] && !S.sytu[k]._auto && !before.has(k));
    for (const d of nd) if (!(S.lk && S.lk[d])) { lkNew(d); if (S.lk && S.lk[d]) toast(`Nowy miesiąc: SYTUACJA ${sytuLabel(d)} + LICZNIKI ${lkLabel(d)} gotowe`, 'ok'); openTab('y:' + d); } } catch (e) { console.warn('10.76 lk', e); }
  return r; }; })();
