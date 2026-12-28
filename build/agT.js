/* agT: PODGLĄD – zmiana od dyspozytora jest nie tylko w powiadomieniu, ale też PODKREŚLONA w tabeli:
   pomarańczowa ramka + żółte tło + mała etykieta „było: …” w rogu komórki; po najechaniu: pełny opis „było → jest”.
   Podkreślenie zostaje (także po zamknięciu i ponownym otwarciu programu), dopóki w powiadomieniu nie kliknie się OK (albo ✕)
   – wtedy znika i powiadomienie, i podkreślenie. Jeden mechanizm: TYLKO Prace z obiegami (D, C… – każda Praca, każdy miesiąc i rok).
   Sytuacja taborowa, PK+PH, Liczniki – samo powiadomienie, bez podkreślenia. Tylko w podglądzie (u dyspozytora, który zmienia – nic się nie podkreśla). */
const AGT_KEY = 'pracaSA.agtMarks';
const AGT = { m: null, t: 0 };
function agtLoad() { if (AGT.m) return AGT.m; try { const o = JSON.parse(localStorage.getItem(AGT_KEY) || '[]'); AGT.m = Array.isArray(o) ? o : []; } catch (e) { AGT.m = []; } return AGT.m; }
function agtSave() { try { AGT.m = AGT.m.slice(-400); localStorage.setItem(AGT_KEY, JSON.stringify(AGT.m)); } catch (e) { } }
const agtOn = () => typeof LIVE !== 'undefined' && LIVE.mode === 'view';
const agtCellKey = x => [x.room || '', x.tab, x.uid || x.id || '', x.date || '', x.f || x.k || ''].join('|');
/* nowa paczka zmian → znaczniki dla każdej komórki */
function agtAdd(n) {
  if (!n || !n.items) return; const L = agtLoad(); const by = new Map(L.map(x => [agtCellKey(x), x]));
  const put = o => { const k = agtCellKey(o), old = by.get(k);
    if (old) { old.now = o.now; old.txt = o.txt; old.t = o.t; if (!old.nids.includes(n.id)) old.nids.push(n.id); } // „było” zostaje z pierwszej (nieprzeczytanej) zmiany
    else { o.nids = [n.id]; L.push(o); by.set(k, o); } };
  for (const it of n.items) {
    const tg = it.tg; if (!tg || !tg.tab || !String(tg.tab).startsWith('p:')) continue; // tylko Prace z obiegami
    const base = { room: n.room || '', tab: tg.tab, t: n.t, txt: it.txt };
    if (tg.cells && tg.cells.length) { for (const [u, d] of tg.cells) put({ ...base, uid: u, date: d, was: tg.was ?? '', now: tg.now ?? '' }); continue; }
    if (tg.uid || tg.id) put({ ...base, uid: tg.uid, id: tg.id, date: tg.date, f: tg.f, k: tg.k, was: tg.was ?? '', now: tg.now ?? '', what: tg.what || '' });
  }
  agtSave(); agtPaint(true);
}
/* OK / ✕ w powiadomieniu → usuń znaczniki tej paczki */
function agtDone(nid) {
  const L = agtLoad(); for (const x of L) x.nids = x.nids.filter(i => i !== nid);
  AGT.m = L.filter(x => x.nids.length); agtSave(); agtPaint(true);
}
function agtClearAll() { AGT.m = []; agtSave(); agtPaint(true); }
/* malowanie: tylko widoczna zakładka; komórki przemalowane przez program dostają znacznik z powrotem */
/* MECHANIZM 10.81 (dyspozytor 28.12.2026, zdjęcie IMG_8273, Nie usuwać): PODGLĄD wygląda DOKŁADNIE jak edycja – w komórkach NIE ma żadnych podkreśleń
   (żółte tło, pomarańczowa ramka, „było: …”). Zmiany od dyspozytora pokazują tylko powiadomienia (dzwonek, „było → jest”) – jak dotąd. */
let AGT_CELLS = false;
function agtPaint(force) { if (!AGT_CELLS) { for (const td of document.querySelectorAll('td.agtmark')) { td.classList.remove('agtmark'); td.removeAttribute('data-agtwas'); if (td.dataset.agttitle) { td.title = td.dataset.agtt0 || ''; delete td.dataset.agttitle; delete td.dataset.agtt0; } } return; }
  const now = performance.now(); if (!force && now - AGT.t < 250) return; AGT.t = now;
  const want = new Map();
  if (agtOn() && typeof S !== 'undefined' && S.view === 'grid') {
    const tab = typeof curTabKey === 'function' ? curTabKey() : ''; const room = LIVE.room || '';
    const L = tab.startsWith('p:') ? agtLoad().filter(x => x.tab === tab && (x.room || '') === room) : [];
    if (L.length) {
      if (tab.startsWith('p:')) {
        if (typeof G !== 'undefined' && G.rows && G.tds && G._pid === tab.slice(2)) {
          const ri = new Map(); G.rows.forEach((r, i) => { if (r && r.r && !r.sum) ri.set(r.r.uid, i); });
          for (const x of L) { const r = ri.get(x.uid); if (r == null) continue; let c = x.date ? G.cols.findIndex(cc => cc.date === x.date) : x.f ? G.cols.findIndex(cc => cc.k === x.f) : G.cols.findIndex(cc => cc.k === 'nr'); if (c < 0) continue; const td = G.tds[r] && G.tds[r][c]; if (td) want.set(td, x); }
        }
      } else {
        const s = typeof SimpleSheet !== 'undefined' && SimpleSheet.active;
        if (s && s.rows && s.tds) for (const x of L) {
          const r = s.rows.findIndex(o => o && (o.id === x.id || o.veh === x.id)); if (r < 0) continue;
          let c = x.date ? s.cols.findIndex(cc => cc.date === x.date) : x.k ? s.cols.findIndex(cc => cc.k === x.k) : -1;
          if (c < 0) c = Math.max(0, s.cols.findIndex(cc => cc.k === 'nr' || cc.k === 'veh'));
          const td = s.tds[r] && s.tds[r][c]; if (td) want.set(td, x);
        }
      }
    }
  }
  for (const td of document.querySelectorAll('td.agtmark')) if (!want.has(td)) { td.classList.remove('agtmark'); td.removeAttribute('data-agtwas'); if (td.dataset.agttitle) { td.title = td.dataset.agtt0 || ''; delete td.dataset.agttitle; delete td.dataset.agtt0; } }
  for (const [td, x] of want) {
    const was = String(x.was ?? '').trim(), tag = x.what ? 'zmiana' : 'było: ' + (was ? was.replace(/^„|”$/g, '') : 'puste');
    const tip = `ZMIANA OD DYSPOZYTORA (${new Date(x.t).toLocaleTimeString('pl-PL', { timeZone: 'Europe/Warsaw' })})\n${x.txt}\n\nPodkreślenie zniknie po kliknięciu OK w powiadomieniu.`;
    if (!td.classList.contains('agtmark')) td.classList.add('agtmark');
    if (td.getAttribute('data-agtwas') !== tag) td.setAttribute('data-agtwas', tag);
    if (td.dataset.agttitle !== tip) { if (!td.dataset.agttitle) td.dataset.agtt0 = td.title || ''; td.dataset.agttitle = tip; td.title = tip; }
  }
}
/* podłączenie do powiadomień (agJ) */
if (typeof agjNotify === 'function') agjNotify = (o => function (items) {
  const r = o.apply(this, arguments);
  try { if (agtOn()) { const st = agjStore(); const n = st.list[0]; if (n) agtAdd({ ...n, items }); } } catch (e) { console.warn('agT', e); }
  return r;
})(agjNotify);
if (typeof agjCard === 'function') agjCard = (o => function (n) {
  const r = o.apply(this, arguments);
  try {
    const c = document.querySelector(`.agjcard[data-id="${n.id}"]`);
    if (c && !c._agt) { c._agt = 1; c.addEventListener('click', e => { const b = e.target.closest && e.target.closest('button'); if (b && (b.classList.contains('agjx') || b.textContent === 'OK')) agtDone(n.id); }, true); }
  } catch (e) { console.warn('agT', e); }
  return r;
})(agjCard);
if (typeof agjHist === 'function') agjHist = (o => function () {
  const r = o.apply(this, arguments);
  try { const pn = document.querySelector('.agjhist .agjopt'); const n = agtLoad().filter(x => (x.room || '') === (LIVE.room || '')).length;
    if (pn && n) pn.append(h('button', { class: 'btn sm', title: 'Usuń żółte podkreślenia zmian z tabel', onclick: () => { agtClearAll(); document.querySelector('.agjhist').remove(); } }, `Usuń podkreślenia (${n})`)); } catch (e) { }
  return r;
})(agjHist);
/* po każdym przerysowaniu tabeli – znaczniki z powrotem (lekko: najwyżej co 250 ms, tylko gdy są znaczniki) */
setInterval(() => { try { if (agtLoad().length || document.querySelector('td.agtmark')) agtPaint(); } catch (e) { } }, 300);
document.addEventListener('visibilitychange', () => { if (!document.hidden) try { agtPaint(true); } catch (e) { } });
try {
  document.head.append(h('style', {}, `
td.agtmark{position:relative;background:#fff3b0 !important;box-shadow:inset 0 0 0 3px #ff8f00 !important}
td.agtmark::before{content:attr(data-agtwas);position:absolute;left:2px;top:1px;max-width:calc(100% - 4px);overflow:hidden;white-space:nowrap;text-overflow:ellipsis;font:700 9px/11px "Segoe UI",Arial;color:#8a4b00;background:rgba(255,236,179,.95);border-radius:3px;padding:0 3px;pointer-events:none;z-index:2;text-decoration:line-through;text-decoration-thickness:1px}
@media print{td.agtmark{background:none !important;box-shadow:none !important}td.agtmark::before{display:none}}`));
} catch (e) { }
try {
  const i = TUT.findIndex(t => t.g === 'Nowości');
  TUT.splice(i < 0 ? TUT.length : i, 0,
    { g: 'Nowości', t: 'Podgląd: zmiana od dyspozytora podkreślona w tabeli (było → jest)', ic: '🟧', kw: 'podgląd powiadomienie zmiana podkreślenie było jest żółte pomarańczowe ok dyspozytor zakładowy obieg komórka',
      s: ['Dotyczy <b>podglądu</b> (np. dyspozytor zakładowy ogląda Twoją pracę na żywo).',
        'Gdy dyspozytor coś zmieni, w podglądzie pojawia się powiadomienie z opisem (np. „obieg PKM 1, 16.12: pociąg 50512 – było SA133-018 z GP, jest SA138-005 z Cisowej”).',
        'Dodatkowo zmieniona komórka w tabeli jest <b>podkreślona</b>: pomarańczowa ramka, żółte tło, a w rogu mały przekreślony napis <b>„było: …”</b> – w komórce widać, co jest teraz. Najedź myszą – pełny opis zmiany.',
        'Działa w każdej <b>Pracy z obiegami</b> (D, C) – w grudniu i w każdym kolejnym miesiącu i roku. Podkreślenie zostaje nawet po zamknięciu i otwarciu programu.',
        'W Sytuacji taborowej, PK+PH i Licznikach jest tylko powiadomienie (bez podkreślania w tabeli).',
        'Kliknij <b>OK</b> (albo ✕) w powiadomieniu – znika powiadomienie <b>i</b> podkreślenie w tabeli. Wszystkie naraz: 🔔 → „Usuń podkreślenia”.',
        'Na wydruku podkreśleń nie ma.'] });
} catch (e) { console.warn('agT TUT', e); }
