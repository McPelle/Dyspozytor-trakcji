'use strict';
/* ======================================================================
   PRACA NA ŻYWO – wiele komputerów widzi to samo w kilka sekund
   Serwer: Firebase Realtime Database (darmowy), przez REST + strumień zdarzeń (bez dodatkowych bibliotek).
   Dane: rooms/<pokój>/parts/<część> = { json, t, by, c }  (core + jedna część na każdą Pracę)
   Reguły bazy (wkleja właściciel):  rooms/$room: .read = true, .write = auth != null
   → bez kont i logowania: link EDYCJI (dyspozytorzy trakcji) i link PODGLĄDU (tylko oglądanie).
   Reguły bazy: rooms/$room: .read = true, .write = true (pokój to długi losowy kod – nie da się go zgadnąć).
   Link podglądu:  …/#podglad=<pokój>@<adres bazy>
   Link edytora:   …/#edycja=<pokój>@<adres bazy>~<klucz Web API>~<sekret edycji>
   ZABEZPIECZENIE (od 12.2026): komputer loguje się anonimowo w Firebase (w tle, bez kont), a do zapisu
   musi być wpisany w editors/<pokój>/<uid> – wpis jest możliwy tylko ze znajomością sekretu z linku EDYCJI.
   Reguły: plik firebase-rules.json (wkleja właściciel bazy). Bez nowych reguł wszystko działa jak dawniej.
   ====================================================================== */
const LIVE_KEY = 'pracaSA.live';
/* baza PRS Gdynia */
const LIVE_DEF = { db: 'https://dyspozytor-trakcji-default-rtdb.europe-west1.firebasedatabase.app', key: 'AIzaSyDeOX96hTOtlPMCeJM1i7vKWu3q2wjV898' };
const LIVE = {
  mode: 'off', db: '', room: '', key: '', sec: '', regOk: '', authOff: false, authP: null,
  es: null, remote: {}, last: {}, got: false, t: null, busy: false, again: false, applyT: null, lastRemoteT: 0, lastBy: '',
  cid: Math.random().toString(36).slice(2, 10), roWarnT: 0, retry: 0,
};
const liveCfgGet = () => { try { return JSON.parse(localStorage.getItem(LIVE_KEY) || '{}'); } catch (e) { return {}; } };
const liveCfgSet = c => { try { localStorage.setItem(LIVE_KEY, JSON.stringify(c)); } catch (e) { } };
const liveNormDb = u => { u = String(u || '').trim().replace(/\/+$/, ''); if (u && !/^https?:\/\//.test(u)) u = 'https://' + u; return u; };
const liveRoomNew = () => { const a = new Uint8Array(18); crypto.getRandomValues(a); return [...a].map(x => 'abcdefghijkmnpqrstuvwxyz23456789'[x % 32]).join(''); };
const liveBase = () => location.href.split('#')[0];
const liveViewLink = () => `${liveBase()}#podglad=${LIVE.room}@${encodeURIComponent(LIVE.db)}`;
const liveEditLink = () => `${liveBase()}#edycja=${LIVE.room}@${encodeURIComponent(LIVE.db)}~${encodeURIComponent(LIVE.key)}${LIVE.sec ? '~' + encodeURIComponent(LIVE.sec) : ''}`;
/* adres w bazie (obsługuje też adres z ?ns=… – emulator) + opcjonalny token */
const liveUrl = (path, tok) => { const [b, q] = String(LIVE.db).split('?'); const qs = [q, tok ? 'auth=' + encodeURIComponent(tok) : ''].filter(Boolean).join('&'); return `${b}/${path}.json${qs ? '?' + qs : ''}`; };
const livePartsUrl = tok => liveUrl(`rooms/${LIVE.room}/parts`, tok);
const liveSecNew = () => { const a = new Uint8Array(24); crypto.getRandomValues(a); return [...a].map(x => 'abcdefghijkmnpqrstuvwxyz23456789'[x % 32]).join(''); };

function liveInd(txt, cls, title) {
  let el = $('#liveInd');
  if (!el) { const ref = $('.top .live'); if (!ref) return; el = h('span', { id: 'liveInd', class: 'liveind', onclick: showLive }); ref.after(el); }
  el.textContent = txt; el.className = 'liveind ' + (cls || ''); el.title = title || 'Praca na żywo – kliknij, aby ustawić / skopiować link';
}

/* ---------- logowanie anonimowe (w tle) + rejestracja edytora sekretem ---------- */
const LIVE_AUTH_KEY = 'pracaSA.live.auth';
const liveIdt = () => (typeof window !== 'undefined' && window.LIVE_IDT) || { it: 'https://identitytoolkit.googleapis.com', st: 'https://securetoken.googleapis.com' };
const liveAuthGet = () => { try { const a = JSON.parse(localStorage.getItem(LIVE_AUTH_KEY) || 'null'); return a && a.key === LIVE.key ? a : null; } catch (e) { return null; } };
/* token z pamięci (bez czekania) – '' gdy brak lub wygasł */
function liveTokenNow() { const a = liveAuthGet(); return a && a.exp > Date.now() + 60e3 ? a.tok : ''; }
async function liveAuth(force) {
  if (LIVE.authOff || !LIVE.key) return '';
  const a0 = liveAuthGet(); if (a0 && !force && a0.exp > Date.now() + 120e3) return a0.tok;
  if (LIVE.authP) return LIVE.authP;
  LIVE.authP = (async () => {
    const I = liveIdt(); let r = null;
    try {
      if (a0 && a0.ref) r = await fetch(`${I.st}/v1/token?key=${encodeURIComponent(LIVE.key)}`, { method: 'POST', signal: AbortSignal.timeout(8000), headers: { 'content-type': 'application/x-www-form-urlencoded' }, body: 'grant_type=refresh_token&refresh_token=' + encodeURIComponent(a0.ref) });
      if (r && !r.ok && r.status !== 400) return ''; // chwilowy błąd serwera – nie zakładaj nowego konta (utrata właściciela)
      if (!r || !r.ok) r = await fetch(`${I.it}/v1/accounts:signUp?key=${encodeURIComponent(LIVE.key)}`, { method: 'POST', signal: AbortSignal.timeout(8000), headers: { 'content-type': 'application/json' }, body: JSON.stringify({ returnSecureToken: true }) });
      if (!r.ok) { const tx = await r.text().catch(() => ''); if (r.status === 403 || /ADMIN_ONLY_OPERATION|OPERATION_NOT_ALLOWED|CONFIGURATION_NOT_FOUND/.test(tx)) LIVE.authOff = true; return ''; } // logowanie anonimowe wyłączone w projekcie → tryb bez logowania
      const j = await r.json(); const tok = j.idToken || j.id_token; if (!tok) return '';
      const a = { key: LIVE.key, tok, ref: j.refreshToken || j.refresh_token, uid: j.localId || j.user_id, exp: Date.now() + ((+(j.expiresIn || j.expires_in)) || 3600) * 1000 };
      try { localStorage.setItem(LIVE_AUTH_KEY, JSON.stringify(a)); } catch (e) { }
      return tok;
    } catch (e) { return ''; } // brak sieci – spróbujemy później
    finally { setTimeout(() => { LIVE.authP = null; }, 0); }
  })();
  return LIVE.authP;
}
/* wpis tego komputera jako edytora pokoju (sekret z linku edycji); bezpieczne do wielokrotnego wołania */
const liveFetch = (u, o = {}) => fetch(u, { signal: AbortSignal.timeout(20000), ...o }); // zawieszone połączenie nie blokuje wysyłania
async function liveRegister(force) {
  if (LIVE.mode !== 'edit' || !LIVE.room || !LIVE.sec) return false;
  const tok = await liveAuth(force); const a = liveAuthGet(); if (!tok || !a || !a.uid) return false;
  const tag = LIVE.room + '|' + a.uid + '|' + LIVE.sec; if (LIVE.regOk === tag && !force) return true;
  try {
    // sekret pokoju: ustawia go pierwszy edytor (później reguły nie pozwalają go zmienić ani odczytać)
    // sekret zakłada tylko pierwszy edytor nowego pokoju (pokój bez właściciela); później zmienia go wyłącznie „Unieważnij stare linki”
    let hasOwner = true; try { const o0 = await liveFetch(liveUrl(`owners/${LIVE.room}`, tok)); hasOwner = o0.ok ? (await o0.json()) != null : true; } catch (e) { }
    if (!hasOwner) await liveFetch(liveUrl(`secrets/${LIVE.room}`, tok), { method: 'PUT', body: JSON.stringify(LIVE.sec) }).catch(() => { });
    const r = await liveFetch(liveUrl('', tok), { method: 'PATCH', body: JSON.stringify({ [`claims/${LIVE.room}/${a.uid}`]: LIVE.sec, [`editors/${LIVE.room}/${a.uid}`]: true }) });
    if (r.ok) { LIVE.regOk = tag;
      try { const o = await liveFetch(liveUrl(`owners/${LIVE.room}`, tok)); let ov = o.ok ? await o.json() : undefined; if (ov == null && o.ok) { const w = await liveFetch(liveUrl(`owners/${LIVE.room}`, tok), { method: 'PUT', body: JSON.stringify(a.uid) }); if (w.ok) ov = a.uid; } LIVE.owner = ov === a.uid; } catch (e) { }
      return true; }
  } catch (e) { }
  return false;
}
function liveSaveCfg() { liveCfgSet({ mode: LIVE.mode === 'edit' ? 'edit' : 'off', db: LIVE.db, room: LIVE.room, key: LIVE.key, sec: LIVE.sec }); }

/* ---------- części stanu ---------- */
/* dane dzielone na małe części – przy zmianie jednej komórki leci tylko jej obieg (kilka KB), a nie cały arkusz */
const fbk = x => String(x).replace(/[.#$\[\]\/~]/g, '_');
function liveSetOut(s) { const o = { ...(s || {}) }; for (const k of LIVE_KEEP_SET) delete o[k]; return o; }
function liveParts() {
  const parts = {};
  for (const k in S) { if (k === 'prace' || k === 'rawPlans' || k[0] === '_' || S[k] === undefined || LIVE_KEEP.includes(k)) continue; parts['c~' + fbk(k)] = JSON.stringify(k === 'log' ? (S.log || []).slice(0, 120) : k === 'settings' ? liveSetOut(S.settings) : S[k]); }
  parts['c~praceIds'] = JSON.stringify(S.prace.map(p => p.id));
  for (const p of S.prace) {
    const pk = fbk(p.id); const inOb = new Set(); const head = {};
    for (const k in p) if (k !== 'obiegi' && k !== 'cells') head[k] = p[k];
    head.obN = p.obiegi.length; head.obIds = p.obiegi.map(o => String(o.id));
    const usedK = new Set(); for (const ob of p.obiegi) { if (!ob.k || usedK.has(ob.k)) { let k = 'k' + (ob.rows[0] ? ob.rows[0].uid : uid()); if (usedK.has(k)) k = 'k' + uid(); ob.k = k; } usedK.add(ob.k); } // stały klucz obiegu (nie zmienia się przy wstawianiu/usuwaniu innych)
    p.obiegi.forEach((ob, i) => { const cells = {}; for (const r of ob.rows) { inOb.add(r.uid); if (p.cells && p.cells[r.uid]) cells[r.uid] = p.cells[r.uid]; } parts['o~' + pk + '~' + fbk(ob.k)] = JSON.stringify({ ob, cells }); });
    const rest = {}; for (const u in (p.cells || {})) if (!inOb.has(u)) rest[u] = p.cells[u];
    head.cells = rest; parts['p~' + pk] = JSON.stringify(head);
  }
  return parts;
}
/* złóż stan z części (M: klucz → json); null, gdy czegoś brakuje */
let LIVE_USED_TMP = null;
function liveBuild(M) { LIVE_USED_TMP = new Set(); try { const b = liveBuild_(M); if (b && typeof LIVE !== 'undefined') LIVE.used = LIVE_USED_TMP; return b; } catch (e) { console.warn('live build', e); return null; } }
const liveUse = k => { if (LIVE_USED_TMP) LIVE_USED_TMP.add(k); };
function liveObCells(o, cells, seen) { const ob = o.ob; ob.rows = (ob.rows || []).filter(r => r && !seen.has(r.uid)); for (const r of ob.rows) { seen.add(r.uid); if (o.cells && o.cells[r.uid]) cells[r.uid] = o.cells[r.uid]; } return ob; }
function liveBuild_(M) {
  if (!M['c~praceIds']) return null;
  const core = {}; for (const k in M) if (k.startsWith('c~') && k !== 'c~praceIds') { try { core[k.slice(2)] = JSON.parse(M[k]); } catch (e) { return null; } liveUse(k); } liveUse('c~praceIds');
  const ids = JSON.parse(M['c~praceIds']); const prace = [];
  for (const id of ids) {
    const pk = fbk(id); if (!M['p~' + pk]) return null;
    const head = JSON.parse(M['p~' + pk]); liveUse('p~' + pk); const obiegi = []; const cells = { ...(head.cells || {}) }; const seen = new Set();
    if (Array.isArray(head.obIds)) { // kolejność wg numerów obiegów; brakująca / przesunięta część nie blokuje całej synchronizacji
      const by = new Map(); for (const k in M) { if (!k.startsWith('o~' + pk + '~') || !M[k]) continue; const sfx = k.slice(pk.length + 3); let o; try { o = JSON.parse(M[k]); } catch (e) { continue; } if (!o || !o.ob) continue; const id = String(o.ob.id); const good = !!(o.ob.k && fbk(o.ob.k) === sfx); const L = by.get(id) || []; L.push({ good, o, k }); by.set(id, L); }
      for (const id of new Set(head.obIds.map(String))) { const L = by.get(id); if (!L) continue; const G = L.filter(x => x.good); for (const x of (G.length ? G : L.slice(0, 1))) { obiegi.push(liveObCells(x.o, cells, seen)); liveUse(x.k); } }
    } else for (let i = 0; i < (head.obN || 0); i++) { const x = M['o~' + pk + '~' + i]; if (!x) continue; const o = JSON.parse(x); if (!o || !o.ob) continue; obiegi.push(liveObCells(o, cells, seen)); liveUse('o~' + pk + '~' + i); }
    const P = {}; for (const k in head) if (k !== 'obN' && k !== 'obIds' && k !== 'cells') P[k] = head[k]; P.obiegi = obiegi; P.cells = cells; prace.push(P);
  }
  return { ...core, prace };
}
const liveIsNew = R => !!(R && R['c~praceIds']);

/* ---------- wysyłanie (edytor) ---------- */
function liveSave() {
  if (LIVE.mode !== 'edit' || !LIVE.got) return;
  clearTimeout(LIVE.t); LIVE.t = setTimeout(liveFlush, 600);
}
async function liveFlush() {
  if (LIVE.mode !== 'edit' || !LIVE.got) return;
  if (LIVE.pend) { LIVE.pend0 = LIVE.pend0 || Date.now(); if (Date.now() - LIVE.pend0 < 15e3) { clearTimeout(LIVE.t); LIVE.t = setTimeout(liveFlush, 500); return; } } // najpierw scal zmiany innych dyspozytorów (po 15 s wysyłam części bez cudzych zmian)
  if (LIVE.busy) { LIVE.again = true; return; }
  LIVE.busy = true;
  try {
    const parts = liveParts(), body = {}, now = Date.now(), by = S.settings.dyspozytor || '';
    const waitK = k => LIVE.pend && LIVE.remote[k] && LIVE.remote[k].json != null && LIVE.remote[k].json !== LIVE.last[k]; // część z niescaloną cudzą zmianą – poczekaj
    for (const [k, json] of Object.entries(parts)) if (LIVE.last[k] !== json && !waitK(k)) body[k] = { json, t: now, by, c: LIVE.cid };
    for (const k of Object.keys(LIVE.last)) if (!(k in parts) && !LIVE.pend && ((LIVE.used && LIVE.used.has(k)) || (LIVE.mineK && LIVE.mineK.has(k)))) body[k] = null;
    for (const k of Object.keys(LIVE.remote || {})) if (!(k in parts) && !/^[cpo]~/.test(k)) body[k] = null; // stary format – sprzątanie
    const keys = Object.keys(body);
    if (keys.length) {
      liveInd('● NA ŻYWO · wysyłam…', 'wait'); const rem0 = { ...LIVE.remote };
      let r = await liveFetch(livePartsUrl(liveTokenNow()), { method: 'PATCH', body: JSON.stringify(body) });
      if (r.status === 401 && LIVE.sec) { await liveRegister(true); r = await liveFetch(livePartsUrl(liveTokenNow()), { method: 'PATCH', body: JSON.stringify(body) }); } // token wygasł / komputer niezarejestrowany – zaloguj, zarejestruj i ponów
      if (!r.ok) { const tx = await r.text().catch(() => ''); throw new Error(r.status === 401 || /Permission denied/i.test(tx) ? (LIVE.sec ? 'serwer nie pozwala na zapis – otwórz aktualny link EDYCJI od dyspozytora (sekret mógł się zmienić) albo sprawdź, czy w Firebase włączone jest logowanie anonimowe' : 'serwer nie pozwala na zapis – ten komputer nie ma sekretu edycji: otwórz aktualny link EDYCJI') : 'HTTP ' + r.status); }
      for (const k of keys) { if (body[k]) { LIVE.last[k] = body[k].json; (LIVE.mineK ||= new Set()).add(k); const ex = LIVE.remote[k]; if (ex === rem0[k] || (ex && ex.c === LIVE.cid)) LIVE.remote[k] = body[k]; } else { delete LIVE.last[k]; delete LIVE.remote[k]; } }
      liveSyncStore();
    }
    LIVE.retry = 0;
    liveInd('● NA ŻYWO · wysłano ' + new Date().toLocaleTimeString('pl-PL', { timeZone: 'Europe/Warsaw', hour: '2-digit', minute: '2-digit', second: '2-digit' }), 'ok');
  } catch (e) {
    console.warn('live save', e);
    const d = Math.min(60e3, 3000 * Math.pow(2, LIVE.retry++));
    liveInd('● NA ŻYWO · nie wysłano – ponowię', 'warn', String(e && e.message || e));
    clearTimeout(LIVE.t); LIVE.t = setTimeout(liveFlush, d);
  } finally {
    LIVE.busy = false;
    if (LIVE.again) { LIVE.again = false; setTimeout(liveFlush, 200); }
  }
}

/* ---------- odbieranie (wszyscy) ---------- */
function liveListen() {
  liveStop(true);
  const es = new EventSource(livePartsUrl());
  LIVE.es = es;
  const onData = (ev, patch) => {
    let m; try { m = JSON.parse(ev.data); } catch (e) { return; }
    if (!m) return;
    const path = (m.path || '/').replace(/^\/+/, ''), data = m.data;
    if (!path) { if (patch) Object.assign(LIVE.remote, data || {}); else LIVE.remote = data || {}; for (const k in LIVE.remote) if (LIVE.remote[k] == null) delete LIVE.remote[k]; }
    else {
      const [k, f] = path.split('/');
      if (!f) { if (data == null) delete LIVE.remote[k]; else LIVE.remote[k] = patch ? { ...(LIVE.remote[k] || {}), ...data } : data; }
      else { LIVE.remote[k] = { ...(LIVE.remote[k] || {}), [f]: data }; }
    }
    const isMine = v => v && typeof v === 'object' && v.c === LIVE.cid;
    const own = data && typeof data === 'object' && !Array.isArray(data) && (path ? (path.includes('/') ? false : isMine(data)) : Object.keys(data).length > 0 && Object.values(data).every(isMine));
    if (LIVE.mode === 'edit' && !own) LIVE.pend = true; liveScheduleApply();
  };
  es.addEventListener('put', e => onData(e, false));
  es.addEventListener('patch', e => onData(e, true));
  es.addEventListener('cancel', () => { liveOverlay(false); liveInd('● NA ŻYWO · brak dostępu do danych', 'warn', 'Serwer odmówił odczytu – sprawdź reguły bazy'); });
  es.onopen = () => { if (LIVE.mode === 'view') liveInd('● PODGLĄD NA ŻYWO · połączono', 'ok'); else if (LIVE.mode === 'edit') liveInd('● NA ŻYWO · połączono', 'ok'); };
  es.onerror = () => { if (LIVE.es === es && es.readyState === 2) setTimeout(() => { if (LIVE.es === es && LIVE.mode !== 'off') liveListen(); }, 5000);
    if (LIVE.es === es) liveInd(LIVE.mode === 'view' ? '● PODGLĄD · brak połączenia – łączę ponownie…' : '● NA ŻYWO · brak połączenia – łączę ponownie…', 'warn'); };
}
function liveStop(keepMode) {
  if (LIVE.es) { try { LIVE.es.close(); } catch (e) { } LIVE.es = null; }
  clearTimeout(LIVE.t); clearTimeout(LIVE.applyT);
  if (!keepMode) { LIVE.mode = 'off'; LIVE.got = false; LIVE.remote = {}; LIVE.last = {}; LIVE.resumeH = null; LIVE.pend = false; LIVE.pend0 = 0; LIVE.used = null; LIVE.mineK = null; }
}
function liveScheduleApply() { clearTimeout(LIVE.applyT); LIVE.applyT = setTimeout(liveApply, 150); }

/* scal dane z serwera ze stanem lokalnym – zachowaj własny widok (arkusz, miesiąc, czcionka, kto przy dyżurze) */
var LIVE_KEEP = ['view', 'tab', 'cur', 'ssW'], LIVE_KEEP_SET = ['gfs', 'colW', 'dyspozytor', 'planLock', 'wxTown', 'wxOff', 'fx', 'fmtHide', 'zwin', 'pkAll', 'syColl', 'ukryte', 'ssHid', 'qat', 'qatX', 'qatBelow', 'dyspAsk'];
/* skrót treści części (do porównania po ponownym uruchomieniu – bez trzymania kopii danych) */
const liveHash = s => { let h1 = 0x811c9dc5; s = String(s); for (let i = 0; i < s.length; i++) { h1 ^= s.charCodeAt(i); h1 = Math.imul(h1, 16777619); } return (h1 >>> 0).toString(36) + ':' + s.length; };
const liveSyncKey = () => 'pracasa_live_sync_' + LIVE.room;
function liveSyncStore() { if (LIVE.mode !== 'edit' || !LIVE.room) return; const o = {}; for (const k in LIVE.last) if (LIVE.last[k] && LIVE.last[k] !== '\u0000') o[k] = liveHash(LIVE.last[k]); const oj = JSON.stringify(o); try { localStorage.setItem(liveSyncKey(), oj); } catch (e) { } if (typeof durKV === 'function') { DUR_SYNC = { k: liveSyncKey(), v: oj }; try { durSave(S._t, JSON.stringify(S)); } catch (e) { } const L = {}; for (const k in LIVE.last) if (LIVE.last[k] && LIVE.last[k] !== '\u0000') L[k] = LIVE.last[k]; durKV('LBASE', { room: LIVE.room, last: L }); } }
/* scalenie komórek obiegu: moje zmiany względem ostatniej synchronizacji nakładane na wersję z serwera */
function liveMergeObRows(b, m, t) {
  const js = x => JSON.stringify(x); if (js(m) === js(b)) return t; if (!t || js(t) === js(b) || js(t) === js(m)) return m; if (!m) return m; const nob = !b; if (nob) b = { rows: [] };
  const strip = o => { const x = { ...o }; delete x.rows; return x; };
  const head = JSON.parse(liveMergeObj(js(strip(b)), js(strip(m)), js(strip(t))));
  const R = (o, u) => (o.rows || []).find(r => r.uid === u);
  const bu = new Set((b.rows || []).map(r => r.uid)), mu = new Set((m.rows || []).map(r => r.uid));
  const rows = (t.rows || []).filter(r => !(bu.has(r.uid) && !mu.has(r.uid))).map(r => { const br = R(b, r.uid), mr = R(m, r.uid); return br && mr ? JSON.parse(liveMergeObj(js(br), js(mr), js(r))) : mr && nob ? JSON.parse(liveMergeObj('{}', js(mr), js(r))) : (mr && !br ? mr : r); });
  const have = new Set(rows.map(r => r.uid)); (m.rows || []).forEach((r, i) => { if (bu.has(r.uid) || have.has(r.uid)) return; const prev = i > 0 ? m.rows[i - 1].uid : null; const at = prev ? rows.findIndex(x => x.uid === prev) + 1 : 0; rows.splice(at > 0 ? at : (prev ? rows.length : 0), 0, r); have.add(r.uid); });
  return { ...head, rows };
}
function liveMergeOb(base, mine, theirs) {
  try {
    const B = JSON.parse(base), M = JSON.parse(mine), T = JSON.parse(theirs);
    const out = { ob: liveMergeObRows(B.ob, M.ob, T.ob), cells: JSON.parse(JSON.stringify(T.cells || {})) };
    const us = new Set([...Object.keys(B.cells || {}), ...Object.keys(M.cells || {})]);
    for (const u of us) { const b = (B.cells || {})[u] || {}, m = (M.cells || {})[u] || {}; for (const d of new Set([...Object.keys(b), ...Object.keys(m)])) if ((b[d] || '') !== (m[d] || '')) { out.cells[u] = out.cells[u] || {}; if (m[d]) out.cells[u][d] = m[d]; else delete out.cells[u][d]; } }
    if (out.ob && Array.isArray(out.ob.rows)) { const keep = new Set(out.ob.rows.map(r => r.uid)); for (const u of Object.keys(out.cells)) if (!keep.has(u)) delete out.cells[u]; }
    return JSON.stringify(out);
  } catch (e) { return mine; }
}
/* scalenie list (tankowania po id, lista arkuszy): moje dodania/zmiany/usunięcia względem bazy nakładane na wersję z serwera */
/* scalanie obiektów po kluczach: moje zmiany + cudze zmiany innych kluczy (rekurencyjnie) */
function liveMergeObj(base, mine, theirs) {
  try {
    const B = JSON.parse(base), M = JSON.parse(mine), T = JSON.parse(theirs); const js = x => JSON.stringify(x);
    const isO = x => x && typeof x === 'object' && !Array.isArray(x);
    const prim = a => Array.isArray(a) && a.every(x => x == null || typeof x !== 'object');
    const mgArr = (b, m, t) => { const B = new Set(b || []), Mm = new Set(m); const out = t.filter(x => !(B.has(x) && !Mm.has(x))); m.forEach((x, i) => { if (out.includes(x)) return; const prev = i > 0 ? m[i - 1] : undefined; const at = prev !== undefined ? out.indexOf(prev) + 1 : 0; out.splice(at > 0 ? at : (prev !== undefined ? out.length : 0), 0, x); }); return out; };
    const mg = (b, m, t) => { if (js(m) === js(b)) return t; if (js(t) === js(b) || js(t) === js(m)) return m; if (prim(m) && prim(t) && (b === undefined || prim(b))) return mgArr(b, m, t); if (b === undefined && isO(m) && isO(t)) b = {}; if (!isO(b) || !isO(m) || !isO(t)) return m; const o = {}; for (const k of new Set([...Object.keys(b), ...Object.keys(m), ...Object.keys(t)])) { const v = mg(b[k], m[k], t[k]); if (v !== undefined) o[k] = v; } return o; };
    if (!isO(B) || !isO(M) || !isO(T)) return mine; return JSON.stringify(mg(B, M, T));
  } catch (e) { return mine; }
}
function liveMergeArr(base, mine, theirs) {
  try {
    const B = JSON.parse(base), M = JSON.parse(mine), T = JSON.parse(theirs); if (!Array.isArray(B) || !Array.isArray(M) || !Array.isArray(T)) return mine;
    const key = x => x && typeof x === 'object' ? x.id : x; const js = x => JSON.stringify(x);
    const bm = new Map(B.map(x => [key(x), js(x)])), mm = new Map(M.map(x => [key(x), x]));
    const out = T.filter(x => { const k = key(x); return !(bm.has(k) && !mm.has(k)); }); // usunięte przeze mnie
    const om = new Map(out.map((x, i) => [key(x), i]));
    for (const x of M) { const k = key(x); if (bm.get(k) === js(x)) continue; if (om.has(k)) out[om.get(k)] = x; else { out.push(x); om.set(k, out.length - 1); } }
    return JSON.stringify(out);
  } catch (e) { return mine; }
}
function liveApply() {
  const ae = document.activeElement;
  if ((typeof G !== 'undefined' && G.ed) || (typeof SimpleSheet !== 'undefined' && SimpleSheet.active && SimpleSheet.active.ed) || (ae && /^(INPUT|TEXTAREA|SELECT)$/.test(ae.tagName) && !ae.closest('.liveov,#search,.uiov') && !(LIVE.defer0 && Date.now() - LIVE.defer0 > 15e3 && ae.tagName !== 'TEXTAREA' && !ae.closest('#gridwrap,#sheethost')))) { LIVE.defer0 = LIVE.defer0 || Date.now(); LIVE.applyT = setTimeout(liveApply, 400); return; }
  LIVE.defer0 = 0;  // nie przeszkadzaj w trakcie wpisywania
  LIVE.pend = false; LIVE.pend0 = 0;
  const R = LIVE.remote; const first = !LIVE.got;
  if (!liveIsNew(R)) {
    if (first) {
      LIVE.got = true;
      if (LIVE.mode === 'edit') { liveInd('● NA ŻYWO · wysyłam pierwszy raz…', 'wait'); liveFlush(); }
      else { liveInd('● PODGLĄD · na serwerze nie ma jeszcze danych', 'warn'); liveOverlay(false); }
    }
    return;
  }
  // edytor: moje niewysłane zmiany wygrywają (zaraz pójdą na serwer)
  let RH = LIVE.resumeH; // po ponownym uruchomieniu: skróty stanu z ostatniej synchronizacji
  if (!RH && first && LIVE.mode === 'edit' && LIVE.resumeTry) { const st = Math.max(0, ...Object.values(R).map(x => (x && x.t) || 0)); if ((S._e || 0) > st) RH = {}; } // brak zapisu synchronizacji, a moje dane nowsze niż serwer – nie nadpisuj, scal
  const mine = (LIVE.mode === 'edit' && (!first || RH)) ? liveParts() : null;
  const dirty = k => !!(mine && mine[k] !== undefined && (RH ? liveHash(mine[k]) !== RH[k] : mine[k] !== LIVE.last[k]));
  const M = {}; const changed = []; let anyDirty = false;
  for (const k in R) { const j = R[k] && R[k].json; if (j == null) continue; if (dirty(k)) { const canM = !RH && LIVE.last[k] && LIVE.last[k] !== '\u0000' && j !== LIVE.last[k]; const isArr = k === 'c~fuel' || k === 'c~praceIds' || k === 'c~fleet' || k === 'c~drivers';
    const resM = RH && (!RH[k] || liveHash(j) !== RH[k]); // obie strony zmieniły – bazy brak: suma zmian, nic nie usuwamy
    const LB = (typeof DUR_LBASE !== 'undefined' && DUR_LBASE && DUR_LBASE.room === LIVE.room && DUR_LBASE.last) ? DUR_LBASE.last[k] : null; const lbOk = resM && LB && RH[k] && liveHash(LB) === RH[k];
    const base = canM ? LIVE.last[k] : lbOk ? LB : resM ? (k.startsWith('o~') ? '{"ob":null,"cells":{}}' : isArr ? '[]' : '{}') : null;
    M[k] = base == null ? mine[k] : k.startsWith('o~') ? liveMergeOb(base, mine[k], j) : isArr ? liveMergeArr(base, mine[k], j) : (k.startsWith('c~') || k.startsWith('p~')) ? liveMergeObj(base, mine[k], j) : mine[k]; anyDirty = true; if (M[k] !== mine[k]) changed.push(k); continue; } M[k] = j; if (j !== LIVE.last[k]) changed.push(k); }
  if (mine) for (const k in mine) if (!(k in M) && dirty(k)) { M[k] = mine[k]; anyDirty = true; }
  const gone = Object.keys(RH || LIVE.last).filter(k => !(k in R) && !(mine && dirty(k)));
  if (RH && first) for (const k in mine) if (!(k in M) && !dirty(k) && !(k in R)) { /* część usunięta przez innych, gdy byłem wyłączony */ }
  if (!changed.length && !gone.length && !first) { if (LIVE.mode === 'edit' && anyDirty) liveSave(); return; }
  const built = liveBuild(M); if (!built) return; // czekaj na komplet
  LIVE.resumeH = null; LIVE.resumeTry = false;
  const prace = built.prace;
  const keep = {}; for (const k of LIVE_KEEP) keep[k] = S[k];
  const keepSet = {}; for (const k of LIVE_KEEP_SET) keepSet[k] = S.settings && S.settings[k];
  const ns = built;
  for (const k of LIVE_KEEP) ns[k] = keep[k];
  ns.settings = { ...defaultSettings(), ...(ns.settings || {}) }; if (LIVE.mode === 'view') { const lb = Object.values(R).filter(x => x && x.by).sort((a, b) => (b.t || 0) - (a.t || 0))[0]; if (lb) keepSet.dyspozytor = lb.by; }
  for (const k of LIVE_KEEP_SET) { if (keepSet[k] === undefined) delete ns.settings[k]; else ns.settings[k] = keepSet[k]; } // ustawienia osobiste zawsze lokalne (także gdy u mnie nieustawione)
  for (const k of ['_e', '_t']) if (S[k] !== undefined) ns[k] = S[k];
  // otwarty arkusz mógł zniknąć
  const valid = k => !k || (k.startsWith('p:') ? prace.some(p => 'p:' + p.id === k) : true);
  if (!prace.some(p => p.id === ns.cur)) ns.cur = prace[0] && prace[0].id;
  if (!valid(ns.tab)) ns.tab = null;
  // zapamiętaj, co już mamy (nie odsyłaj z powrotem)
  for (const k in R) if (R[k] && R[k].json != null) LIVE.last[k] = R[k].json; // baza = to, co jest na serwerze (moje scalone zmiany i tak pójdą)
  for (const k of gone) delete LIVE.last[k];
  const cKey = '';
  const fa = document.activeElement, fKeep = fa && fa !== document.body && !fa.closest('#gridwrap,#sheethost') ? fa : null; const fSel = fKeep && 'selectionStart' in fKeep ? (() => { try { return [fKeep.selectionStart, fKeep.selectionEnd]; } catch (e) { return null; } })() : null;
  const wrap = $('#gridwrap'); const sc = wrap ? [wrap.scrollLeft, wrap.scrollTop] : null; const sel = (typeof G !== 'undefined' && G.sel) ? { ...G.sel } : null;
  LIVE.applying = true;
  try {
    S = prepState(ns); if (typeof DATA_REV !== 'undefined') DATA_REV++;
    if (!first && LIVE.mode === 'edit' && changed.length) { const f = o => !o.snap; undoStack.splice(0, undoStack.length, ...undoStack.filter(f)); redoStack.splice(0, redoStack.length, ...redoStack.filter(f)); } // cofanie „całego arkusza” nie może nadpisać cudzych zmian
    try { MECH.invalidate(); } catch (e) { }
    renderAll();
    try { showView(S.view || 'grid'); } catch (e) { }
    if (sel && G.cols && G.cols[sel.c] && G.cols[sel.c] !== undefined) { try { G.sel.c = sel.c; G.sel.ac = Math.min(sel.ac, G.cols.length - 1); paintSel && paintSel(); } catch (e) { } }
    if (sc && wrap) { wrap.scrollLeft = sc[0]; wrap.scrollTop = sc[1]; }
    if (fKeep && fKeep.isConnected && document.activeElement !== fKeep) { fKeep.focus({ preventScroll: true }); if (fSel) try { fKeep.setSelectionRange(fSel[0], fSel[1]); } catch (e) { } }
  } catch (e) { console.warn('live apply', e); }
  finally { LIVE.applying = false; }
  LIVE.got = true;
  if (LIVE.mode === 'edit' && anyDirty) liveSave();
  const src = Object.entries(R).filter(([k]) => changed.includes(k)).sort((a, b) => (b[1].t || 0) - (a[1].t || 0))[0];
  if (src) { LIVE.lastRemoteT = src[1].t || 0; LIVE.lastBy = src[1].by || ''; }
  const when = LIVE.lastRemoteT ? new Date(LIVE.lastRemoteT).toLocaleTimeString('pl-PL', { timeZone: 'Europe/Warsaw', hour: '2-digit', minute: '2-digit', second: '2-digit' }) : '';
  if (LIVE.mode === 'view') { liveInd(`● PODGLĄD NA ŻYWO · zmiana ${when}${LIVE.lastBy ? ' · ' + LIVE.lastBy : ''}`, 'ok'); liveOverlay(false); }
  else {
    if (!first && src && src[1].c !== LIVE.cid) toast(`Zmiana od ${LIVE.lastBy || 'innego dyspozytora'} (${when})`, 'ok');
    liveInd('● NA ŻYWO · zsynchronizowano ' + when, 'ok');
    let okLS = false; try { localStorage.setItem(LS_KEY, JSON.stringify(S)); okLS = true; } catch (e) { }
    if (okLS) liveSyncStore(); else { try { localStorage.removeItem(liveSyncKey()); } catch (e) { } toast('Pamięć przeglądarki jest pełna – zapis na tym komputerze nie powiódł się (dane są na serwerze). Zrób kopię do pliku.', 'warn'); }
  }
}

/* ---------- tryb podglądu: tylko do odczytu ---------- */
function liveRoWarn() { if (Date.now() - LIVE.roWarnT > 2500) { LIVE.roWarnT = Date.now(); toast('Podgląd na żywo – tylko do odczytu. Zmiany wprowadza dyspozytor.', 'warn'); } }
const liveRoBlock = e => {
  if (LIVE.mode !== 'view') return;
  const t = e.target; if (t && t.closest && t.closest('.uiov,.palette,.modal-bg,.modal,#search,.liveov')) return;
  if (e.type === 'keydown') {
    const k = e.key; const mod = e.ctrlKey || e.metaKey;
    const edit = (!mod && !e.altKey && k.length === 1) || ['Delete', 'Backspace', 'Enter', 'F2'].includes(k) || (mod && /^[vxzyhdbiu0]$/i.test(k)) || (mod && e.altKey && k.length === 1) || (e.altKey && /^[pkn]$/i.test(k)) || k === 'NumpadSubtract';
    if (!edit) return;
  }
  e.preventDefault(); e.stopImmediatePropagation(); liveRoWarn();
};
['keydown', 'paste', 'cut', 'drop', 'dblclick'].forEach(ev => window.addEventListener(ev, liveRoBlock, true));
function liveOverlay(on, msg) {
  let o = $('#liveOv');
  if (!on) { if (o) o.remove(); return; }
  if (!o) { o = h('div', { id: 'liveOv', class: 'liveov' }); document.body.append(o); }
  o.innerHTML = ''; o.append(h('div', { class: 'livebox' }, h('div', { class: 'spin' }), h('div', {}, msg || 'Łączę z pracą na żywo…')));
}

/* ---------- start ---------- */
function liveParseHash() {
  const m = /#(podglad|edycja)=([a-z0-9]{8,64})@([^~&]+)(?:~([^~&]+))?(?:~([^~&]+))?/i.exec(location.hash || '');
  if (!m) return null;
  try { return { kind: m[1].toLowerCase(), room: m[2], db: liveNormDb(decodeURIComponent(m[3])), key: m[4] ? decodeURIComponent(m[4]) : '', sec: m[5] ? decodeURIComponent(m[5]) : '' }; }
  catch (e) { setTimeout(() => toast('Link pracy na żywo jest uszkodzony (niepełny / źle skopiowany) – poproś o niego ponownie. Otwarto Twoje dane z tego komputera.', 'err'), 800); return null; }
}
function liveInit() {
  let hsh = liveParseHash(); const cfg = liveCfgGet();
  /* 10.62 MECHANIZM (22.12.2026, dyspozytor): komputer dyspozytora (praca na żywo w trybie EDYCJI albo ta sama praca co w linku) NIGDY nie otwiera się
     w „PODGLĄD – tylko do odczytu” – nawet gdy ikonka aplikacji / przeglądarka zapamiętała link podglądu. Wtedy znikała wstążka i nie dało się formatować.
     Link podglądu działa normalnie na innych urządzeniach (bez edycji tej pracy). Nie usuwać. */
  /* 10.69 MECHANIZM (23.12.2026, dyspozytor – koleżanka bez podglądu): blokada TYLKO gdy ten komputer edytuje na żywo (tryb EDYCJI). Urządzenie, które kiedyś edytowało, a ma edycję wyłączoną, otwiera podgląd normalnie – jak w 10.61. Nie zmieniać. */
  if (hsh && hsh.kind === 'podglad' && cfg.mode === 'edit' && cfg.db && cfg.room) {
    try { history.replaceState(null, '', liveBase()); } catch (e) { }
    try { if (/^#podglad=/i.test(localStorage.getItem('pracaSA.viewLink') || '')) localStorage.removeItem('pracaSA.viewLink'); } catch (e) { }
    hsh = null;
  }
  if (hsh && hsh.kind === 'podglad') {
    Object.assign(LIVE, { mode: 'view', db: hsh.db, room: hsh.room });
    document.body.classList.add('liveview');
    liveInd('● PODGLĄD NA ŻYWO · łączę…', 'wait'); liveOverlay(true, 'Łączę z pracą na żywo…');
    liveListen(); return;
  }
  if (hsh && hsh.kind === 'edycja' && !hsh.key) { history.replaceState(null, '', liveBase() + '#podglad=' + hsh.room + '@' + encodeURIComponent(hsh.db)); return liveInit(); } // link bez klucza = tylko podgląd
  if (hsh && hsh.kind === 'edycja') {
    history.replaceState(null, '', liveBase());
    Object.assign(LIVE, { db: hsh.db, room: hsh.room, key: hsh.key || cfg.key || '', sec: hsh.sec || (cfg.room === hsh.room ? cfg.sec || '' : '') });
    liveInd('● NA ŻYWO · dołącz', 'warn');
    setTimeout(() => showLive({ join: true }), 500); return;
  }
  if (cfg.mode === 'edit' && cfg.db && cfg.room) {
    Object.assign(LIVE, { mode: 'edit', db: cfg.db, room: cfg.room, key: cfg.key, sec: cfg.sec || '' });
    LIVE.got = false; liveInd('● NA ŻYWO · łączę…', 'wait');
    // najpierw pobierz stan serwera: jeśli inny dyspozytor zmienił coś, gdy byłem wyłączony – scal
    liveRetryStart();
    return;
  }
  liveInd('○ na żywo: wył.', 'off', 'Praca na żywo jest wyłączona – kliknij, aby udostępnić pracę innym komputerom');
}

function liveRetryStart() {
  if (LIVE.mode !== 'edit' || LIVE.got || LIVE.starting) return; LIVE.starting = true;
  liveStartEdit(false).catch(e => { liveInd('● NA ŻYWO · brak połączenia – ponowię (' + (e && e.message || e) + ')', 'warn'); clearTimeout(LIVE.rsT); LIVE.rsT = setTimeout(liveRetryStart, 20000); }).finally(() => { LIVE.starting = false; });
}
/* start edytora: strategy 'mine' = wyślij moje dane (nadpisz serwer), 'server' = wczytaj z serwera, false = scal wg czasu */
async function liveStartEdit(strategy) {
  const r = await liveFetch(livePartsUrl()); if (!r.ok) throw new Error('nie mogę odczytać bazy (HTTP ' + r.status + ')');
  const R = (await r.json()) || {};
  const has = liveIsNew(R);
  LIVE.mode = 'edit'; LIVE.remote = R; LIVE.last = {};
  if (!LIVE.sec) { // brak sekretu: nowy pokój → nowy sekret; istniejący pokój → potrzebny aktualny link edycji
    if (has) toast('Ten komputer nie ma sekretu edycji tej pracy – jeśli zapis zostanie odrzucony, otwórz aktualny link EDYCJI od dyspozytora', 'warn');
    LIVE.sec = liveSecNew();
  }
  const regOk = await liveRegister().catch(() => false);
  // pokój założony przed nowymi regułami (dane są, właściciela brak) – zapisu nie da się odblokować → przeniesienie do nowego pokoju
  if (!regOk && has && !LIVE.authOff) {
    let legacy = false; try { const tok = await liveAuth(); const au = liveAuthGet(); if (tok && au && au.uid) { const o = await liveFetch(liveUrl(`owners/${LIVE.room}`, tok)); legacy = o.ok && (await o.json()) == null; } } catch (e) { }
    if (legacy && await uiConfirm('Ta praca na żywo została założona przed nowymi zabezpieczeniami bazy – nie da się już w niej zapisywać.\n\nPrzenieść ją do NOWEGO pokoju? Najpierw wczytam dane z serwera, potem wyślę je do nowego pokoju. Po przeniesieniu roześlij innym NOWE linki (edycji i podglądu).')) {
      if (strategy !== 'mine') { try { await snapPut('l', 'stan sprzed przeniesienia pracy na żywo'); } catch (e) { } LIVE.got = false; LIVE.last = {}; try { document.activeElement && document.activeElement.blur(); } catch (e) { } liveApply(); if (LIVE.applyT) { clearTimeout(LIVE.applyT); LIVE.applyT = null; }
        if (!LIVE.got) { toast('Nie udało się wczytać danych z serwera – przeniesienie przerwane, spróbuj ponownie', 'err'); liveStop(); return; } }
      LIVE.room = liveRoomNew(); LIVE.sec = liveSecNew(); LIVE.regOk = null; LIVE.remote = {}; LIVE.last = {}; LIVE.got = true;
      await liveRegister().catch(() => { }); liveSaveCfg(); await liveFlush(); liveListen();
      toast('Przeniesiono do nowego pokoju – roześlij nowe linki (Praca na żywo → Kopiuj link)', 'ok'); return;
    }
  }
  if (has && strategy === 'mine') { const B = liveBuild(Object.fromEntries(Object.entries(R).map(([k, v]) => [k, v && v.json]))); if (B) try { await snapPut('r', 'praca z serwera przed zastąpieniem', { ...B, v: 1 }); } catch (e) { } }
  if (!has || strategy === 'mine') {
    // serwer pusty albo chcę nadpisać – wszystko jako „do wysłania”
    LIVE.got = true; if (strategy === 'mine') { LIVE.used = new Set(Object.keys(R || {})); for (const k of Object.keys(R)) LIVE.last[k] = R[k] && R[k].json; } // klucze do usunięcia, jeśli moich prac brak
    for (const k of Object.keys(LIVE.last)) LIVE.last[k] = '\u0000'; // wymuś wysłanie wszystkiego
    liveSaveCfg(); await liveFlush(); liveListen(); return;
  }
  LIVE.resumeTry = strategy === false;
  if (strategy === false) {
    // ponowne uruchomienie: moje lokalne zmiany nowsze niż serwer → wyślij, inaczej → wczytaj
    let H = null; try { H = JSON.parse(localStorage.getItem(liveSyncKey()) || 'null'); } catch (e) { }
    if (H && Object.keys(H).some(k => /^o~[^~]+~\d+$/.test(k))) H = null; // skróty ze starej wersji (numery części) – wczytaj z serwera
    if (H && Object.keys(H).length) { try { await snapPut('l', 'stan sprzed ponownego połączenia z pracą na żywo'); } catch (e) { } LIVE.resumeH = H; LIVE.got = false; liveSaveCfg(); liveApply(); liveListen(); return; }
  }
  try { await snapPut('l', 'stan sprzed wczytania pracy na żywo'); } catch (e) { }
  LIVE.got = false; liveSaveCfg(); liveApply(); liveListen();
}

/* unieważnienie starych linków edycji (tylko właściciel pokoju – komputer, który pierwszy włączył pracę na żywo) */
async function liveRevoke() {
  if (!LIVE.owner) { toast('Unieważnić linki może tylko komputer, który założył pracę na żywo', 'warn'); return false; }
  if (!(await uiConfirm('Unieważnić WSZYSTKIE dotychczasowe linki edycji?\nInne komputery stracą możliwość zmian, dopóki nie dostaną nowego linku edycji.\nLink podglądu się nie zmienia.'))) return false;
  const tok = await liveAuth(); const a = liveAuthGet(); if (!tok || !a) { toast('Brak logowania do serwera – spróbuj ponownie', 'err'); return false; }
  const ns = liveSecNew();
  const r1 = await liveFetch(liveUrl(`secrets/${LIVE.room}`, tok), { method: 'PUT', body: JSON.stringify(ns) });
  if (!r1.ok) { toast('Serwer nie pozwolił zmienić sekretu (HTTP ' + r1.status + ') – sprawdź, czy wklejone są aktualne reguły bazy', 'err'); return false; }
  let rd = await liveFetch(liveUrl(`editors/${LIVE.room}`, tok), { method: 'DELETE' }).catch(() => null);
  if (!rd || !rd.ok) { const t2 = await liveAuth(true); rd = await liveFetch(liveUrl(`editors/${LIVE.room}`, t2), { method: 'DELETE' }).catch(() => null); }
  if (!rd || !rd.ok) { LIVE.sec = ns; liveSaveCfg(); toast('Sekret zmieniony, ale serwer nie usunął listy edytorów – stare linki mogą nadal działać. Spróbuj ponownie.', 'err'); return false; }
  LIVE.sec = ns; LIVE.regOk = null; liveSaveCfg(); const ok = await liveRegister(true);
  toast(ok ? 'Stare linki edycji unieważnione – wyślij nowy link edycji' : 'Sekret zmieniony, ale rejestracja tego komputera nie powiodła się – odśwież stronę', ok ? 'ok' : 'warn');
  return ok;
}
/* ---------- okno ustawień ---------- */
function showLive(opt = {}) {
  if ($('.liveov')) return;
  const cfg = liveCfgGet(); const close = () => ov.remove();
  const box = h('div', { class: 'uidlg livedlg', tabindex: '-1' }); const ov = h('div', { class: 'uiov liveov' }, box);
  ov.addEventListener('keydown', e => { e.stopPropagation(); if (e.key === 'Escape') close(); });
  ov.addEventListener('mousedown', e => { if (e.target === ov) close(); });
  const copy = (txt, what) => { (navigator.clipboard ? navigator.clipboard.writeText(txt) : Promise.reject()).then(() => toast('Skopiowano ' + what, 'ok'), () => { uiPrompt('Skopiuj ' + what + ' (Ctrl+C):', txt); }); };
  const linkRow = (lbl, txt, what, note) => h('div', { class: 'lvlink' }, h('b', {}, lbl), h('input', { class: 'inp', readonly: true, value: txt, onfocus: e => e.target.select() }), h('button', { class: 'btn sm pri', onclick: () => copy(txt, what) }, 'Kopiuj'), note ? h('small', { class: 'muted' }, note) : '');
  box.append(h('h3', {}, '● Praca na żywo'));
  if (LIVE.mode === 'view') {
    box.append(h('div', { class: 'uimsg' }, 'Oglądasz pracę dyspozytora na żywo. Wszystko odświeża się samo w ciągu kilku sekund. Ten widok jest tylko do odczytu.'),
      linkRow('Link podglądu', liveViewLink(), 'link podglądu'),
      h('div', { class: 'uibtn' }, h('button', { class: 'btn pri', onclick: close }, 'Zamknij')));
  } else if (LIVE.mode === 'edit' && !opt.join) {
    box.append(h('div', { class: 'uimsg' }, 'Praca na żywo jest włączona. Każda zmiana trafia na serwer po ok. 1 s i od razu widzą ją wszyscy, którzy mają link. Bez kont i logowania – wystarczy link.'),
      linkRow('Link PODGLĄDU (dla innych dyspozytorów – tylko oglądanie)', liveViewLink(), 'link podglądu', 'Wyślij go np. dyspozytorowi drużyn konduktorskich. Kto ma ten link, widzi całą pracę – nie wysyłaj go poza firmę.'),
      linkRow('Link EDYCJI (dla dyspozytorów trakcji – mogą zmieniać)', liveEditLink(), 'link edycji', 'Kto otworzy ten link, pracuje na tej samej pracy co Ty i może ją zmieniać.'),
      h('div', { class: 'uibtn' },
        LIVE.owner ? h('button', { class: 'btn', title: 'Np. gdy link edycji trafił do niewłaściwej osoby. Potem wyślij nowy link edycji.', onclick: async () => { if (await liveRevoke()) { close(); showLive(); } } }, 'Unieważnij stare linki edycji') : '',
        h('button', { class: 'btn', onclick: async () => { if (!(await uiConfirm('Wyłączyć pracę na żywo na tym komputerze?\nDane zostają w programie, inni przestaną widzieć Twoje nowe zmiany.'))) return; liveStop(); liveCfgSet({ db: LIVE.db, key: LIVE.key, room: LIVE.room, sec: LIVE.sec }); liveInd('○ na żywo: wył.', 'off'); close(); } }, 'Wyłącz'),
        h('button', { class: 'btn pri', onclick: close }, 'Zamknij')));
  } else {
    const fDb = h('input', { class: 'inp', placeholder: 'https://…firebasedatabase.app', value: LIVE.db || cfg.db || LIVE_DEF.db });
    const fKey = h('input', { class: 'inp', placeholder: 'AIza…', value: LIVE.key || cfg.key || LIVE_DEF.key });
    const isDef = fDb.value === LIVE_DEF.db && fKey.value === LIVE_DEF.key;
    const msg = h('div', { class: 'lverr' });
    const joining = !!opt.join || !!(LIVE.room && cfg.room !== LIVE.room);
    const go = async strategy => {
      msg.textContent = 'Łączę…';
      try {
        LIVE.db = liveNormDb(fDb.value); LIVE.key = fKey.value.trim();
        if (!/^https?:\/\/[^/]+$/.test(LIVE.db)) throw new Error('podaj adres bazy (Realtime Database), np. https://dyspozytor-xxxx-default-rtdb.europe-west1.firebasedatabase.app');
        if (!LIVE.key) throw new Error('podaj klucz Web API');
        if (!LIVE.room) LIVE.room = cfg.room || liveRoomNew();
        if (!LIVE.sec && cfg.room === LIVE.room) LIVE.sec = cfg.sec || '';
        if (strategy == null) {
          const r = await liveFetch(livePartsUrl()); const R = r.ok ? await r.json() : null;
          if (liveIsNew(R)) {
            close();
            const srv0 = await uiChoice(`Na serwerze jest już praca (ostatnia zmiana ${fmtWhen(Math.max(...Object.values(R).map(x => (x && x.t) || 0)))}).\n\nWCZYTAJ – pracujesz na pracy z serwera (zalecane; Twój obecny stan trafi do kopii zapasowej).\nZASTĄP – Twoja praca zastąpi pracę na serwerze u WSZYSTKICH (kopia serwera zostanie zapisana).`, [{ t: 'Anuluj', v: null }, { t: 'Zastąp serwer moją pracą', v: 'mine', danger: true }, { t: 'Wczytaj z serwera', v: 'server', pri: true }]);
            if (!srv0) { toast('Anulowano – nic nie zmieniono'); return; }
            if (srv0 === 'mine' && !(await uiConfirm('Na pewno ZASTĄPIĆ pracę na serwerze swoją?\nInni dyspozytorzy stracą to, co jest teraz na serwerze (kopia zostanie zapisana w Kopiach zapasowych tego komputera).'))) { toast('Anulowano – nic nie zmieniono'); return; }
            await liveStartEdit(srv0); toast('Praca na żywo włączona', 'ok'); setTimeout(() => showLive(), 600); return;
          }
        }
        await liveStartEdit(strategy || 'mine'); close(); toast('Praca na żywo włączona', 'ok'); setTimeout(() => showLive(), 600);
      } catch (e) { msg.textContent = 'Nie udało się: ' + (e && e.message || e); if (!msg.isConnected) toast('Praca na żywo – nie udało się: ' + (e && e.message || e), 'err'); }
    };
    box.append(
      h('div', { class: 'uimsg' }, joining ? 'Dołączasz do pracy na żywo innego dyspozytora trakcji. Bez logowania – kliknij „Dołącz”.' : 'Udostępnij swoją pracę innym komputerom na żywo. Bez kont i logowania – kliknij „Włącz”, a program da Ci link edycji i link podglądu.'),
      h('details', { class: 'lvadv', open: !isDef }, h('summary', {}, 'Serwer (ustawiony – zwykle nie trzeba zmieniać)'), h('label', { class: 'ufield' }, h('span', {}, 'Adres bazy'), fDb), h('label', { class: 'ufield' }, h('span', {}, 'Klucz Web API'), fKey)),
      msg,
      h('div', { class: 'uibtn' }, h('button', { class: 'btn', onclick: close }, 'Anuluj'), h('button', { class: 'btn pri', onclick: () => go(null) }, joining ? 'Dołącz' : 'Włącz pracę na żywo')));
  }
  document.body.append(ov);
  setTimeout(() => { const b = box.querySelector('.uibtn .btn.pri'); if (b) b.focus(); }, 0);
}
