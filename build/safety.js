'use strict';
/* ======================================================================
   BEZPIECZEŃSTWO DANYCH
   A) automatyczne kopie zapasowe w przeglądarce (IndexedDB): co godzinę, ostatnie 24 + po jednej z każdego dnia (30 dni)
      + zapasowa kopia bieżącego stanu (gdy zapis główny zginie, np. przy braku miejsca)
   B) niezatwierdzony wpis w komórce – zapamiętywany na bieżąco, po ponownym uruchomieniu propozycja wpisania
   C) przypomnienie o kopii do pliku (raz na dobę, gdy były zmiany)
   ====================================================================== */
const SAFE = { db: null, lastSnap: 0, lastLatest: 0, latestT: null, HOUR: 3600e3, KEEP_H: 24, KEEP_D: 30 };
const DRAFT_KEY = 'pracaSA.draft', FILEBK_KEY = 'pracaSA.fileBk', SNAPT_KEY = 'pracaSA.snapT';

function safeDb() {
  if (SAFE.db) return SAFE.db;
  SAFE.db = new Promise((res, rej) => {
    try {
      const rq = indexedDB.open('pracaSA.kopie', 1);
      rq.onupgradeneeded = () => { const d = rq.result; if (!d.objectStoreNames.contains('snap')) d.createObjectStore('snap', { keyPath: 't' }); if (!d.objectStoreNames.contains('kv')) d.createObjectStore('kv'); };
      rq.onsuccess = () => res(rq.result); rq.onerror = () => rej(rq.error);
    } catch (e) { rej(e); }
  });
  SAFE.db.catch(() => { SAFE.db = null; });
  return SAFE.db;
}
async function safeTx(store, mode, fn) {
  const d = await safeDb();
  return new Promise((res, rej) => { const tx = d.transaction(store, mode); const st = tx.objectStore(store); let out; const r = fn(st); if (r) r.onsuccess = () => { out = r.result; }; tx.oncomplete = () => res(out); tx.onerror = () => rej(tx.error); tx.onabort = () => rej(tx.error); });
}
const snapAll = () => safeTx('snap', 'readonly', st => st.getAll()).then(a => (a || []).sort((x, y) => y.t - x.t));
const okBackup = x => !!(x && x.v === 1 && Array.isArray(x.prace) && x.prace.length && x.settings && typeof x.settings === 'object');
async function liveReplaceOk() { return !(typeof LIVE !== 'undefined' && LIVE.mode === 'edit') || await uiConfirm('UWAGA: praca na żywo jest włączona.\nTa operacja zastąpi dane na serwerze u WSZYSTKICH dyspozytorów i podglądów.\nKontynuować?'); }
function snapNote() { try { const u = typeof undoStack !== 'undefined' && undoStack[undoStack.length - 1]; return u && u.label ? 'ostatnia zmiana: ' + String(u.label).slice(0, 80) : 'kopia co godzinę'; } catch (e) { return ''; } }
async function snapPut(kind, note, state) {
  if (typeof LIVE !== 'undefined' && LIVE.mode === 'view') return;
  const json = JSON.stringify(state || S); const t = Date.now();
  await safeTx('snap', 'readwrite', st => st.put({ t, kind, note: note || '', size: json.length, json }));
  SAFE.lastSnap = t; try { localStorage.setItem(SNAPT_KEY, String(t)); } catch (e) { }
  await snapPrune();
}
/* zostaw: 24 najnowsze godzinowe, z dni wcześniejszych po jednej (najnowszej) z dnia – do 30 dni; ręczne/przed przywróceniem – 20 najnowszych */
async function snapPrune() {
  const all = await snapAll(); const keep = new Set(); const days = new Set();
  const auto = all.filter(s => s.kind === 'h'), manual = all.filter(s => s.kind !== 'h');
  auto.slice(0, SAFE.KEEP_H).forEach(s => keep.add(s.t));
  for (const s of auto) { const d = new Date(s.t).toDateString(); if (!days.has(d)) { days.add(d); if (days.size <= SAFE.KEEP_D) keep.add(s.t); } }
  manual.slice(0, 20).forEach(s => keep.add(s.t));
  const del = all.filter(s => !keep.has(s.t));
  if (del.length) await safeTx('snap', 'readwrite', st => { del.forEach(s => st.delete(s.t)); });
}
/* wywoływane po każdym zapisie (core.js save) */
function safeAfterSave() {
  if (typeof LIVE !== 'undefined' && LIVE.mode === 'view') return;
  if (!SAFE.lastSnap) SAFE.lastSnap = +(localStorage.getItem(SNAPT_KEY) || 0);
  if (Date.now() - SAFE.lastSnap > SAFE.HOUR) { SAFE.lastSnap = Date.now(); snapPut('h', snapNote()).catch(e => console.warn('kopia', e)); }
  clearTimeout(SAFE.latestT);
  SAFE.latestT = setTimeout(() => { safeTx('kv', 'readwrite', st => st.put({ t: Date.now(), json: JSON.stringify(S) }, 'latest')).catch(e => console.warn('kopia bieżąca', e)); }, 3000);
}
/* przy starcie: zapis główny pusty/uszkodzony, a jest kopia bieżąca → przywróć */
async function safeBootCheck() {
  if (typeof LIVE !== 'undefined' && LIVE.mode === 'view') return;
  let L = null; try { L = await safeTx('kv', 'readonly', st => st.get('latest')); } catch (e) { return; }
  if (!L || !L.json) return;
  try { const x = JSON.parse(L.json); if (x.v !== 1) return;
    // zapis główny się nie zmieścił (pełna pamięć przeglądarki), a kopia bieżąca jest nowsza – przywróć ją
    // porównuj z tym, co faktycznie leży w pamięci przeglądarki (S._t zmienia się już przy pierwszym zapisie po starcie, nawet nieudanym)
    const lsT = BOOT_LS_T != null ? BOOT_LS_T : (S._t || 0);
    if (!((x._t || 0) > lsT + 500) && !(S._fresh && BOOT_LS_T == null)) return; /* tylko gdy kopia nowsza albo zapis główny nieczytelny */ applyLoadedState(x); save(true); toast('Odtworzono dane z kopii zapasowej przeglądarki (' + fmtWhen(L.t) + ')', 'ok'); } catch (e) { console.warn(e); }
}
const fmtWhen = t => new Date(t).toLocaleString('pl-PL', { timeZone: 'Europe/Warsaw', weekday: 'short', day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' });

/* okno „Kopie zapasowe” */
async function showBackups() {
  let list = []; try { list = await snapAll(); } catch (e) { toast('Kopie w przeglądarce niedostępne: ' + (e && e.message || e), 'err'); }
  const KIND = { h: 'automatyczna', m: 'ręczna', r: 'przed przywróceniem', l: 'przed pracą na żywo', imp: 'przed wczytaniem rozkładu' };
  const close = () => ov.remove();
  const rows = list.length ? list.map(s => h('tr', {},
    h('td', {}, fmtWhen(s.t)), h('td', {}, KIND[s.kind] || s.kind), h('td', {}, s.note || ''), h('td', { style: 'text-align:right' }, Math.round(s.size / 1024) + ' KB'),
    h('td', {}, h('button', { class: 'btn sm', onclick: async () => {
      if (!(await uiConfirm('Przywrócić dane z ' + fmtWhen(s.t) + '?\nObecny stan zostanie najpierw zapisany jako kopia „przed przywróceniem”, więc można to cofnąć.'))) return;
      if (!(await liveReplaceOk())) return;
      try { await snapPut('r', 'stan sprzed przywrócenia ' + fmtWhen(s.t)); const x = JSON.parse(s.json); if (!okBackup(x)) throw new Error('uszkodzona kopia'); applyLoadedState(x); save(true); close(); toast('Przywrócono kopię z ' + fmtWhen(s.t), 'ok'); }
      catch (e) { toast('Nie udało się przywrócić: ' + (e && e.message || e), 'err'); }
    } }, 'Przywróć')))) : [h('tr', {}, h('td', { colspan: 5, class: 'muted' }, 'Brak kopii – pierwsza powstanie automatycznie przy najbliższej zmianie.'))];
  const box = h('div', { class: 'uidlg bkdlg', tabindex: '-1' },
    h('h3', {}, 'Kopie zapasowe'),
    h('div', { class: 'uimsg' }, 'Program zapisuje każdą zmianę od razu. Dodatkowo co godzinę robi kopię w tej przeglądarce (24 ostatnie + po jednej z każdego dnia przez 30 dni). Kopia w pliku chroni także przed awarią komputera.'),
    h('div', { class: 'bklist' }, h('table', { class: 'tbl' }, h('tr', {}, h('th', {}, 'kiedy'), h('th', {}, 'rodzaj'), h('th', {}, 'opis'), h('th', {}, 'rozmiar'), h('th', {}, '')), ...rows)),
    h('div', { class: 'uibtn' },
      h('button', { class: 'btn', onclick: async () => { try { await snapPut('m', 'zrobiona ręcznie'); close(); showBackups(); toast('Zrobiono kopię', 'ok'); } catch (e) { toast('Błąd kopii: ' + (e && e.message || e), 'err'); } } }, 'Zrób kopię teraz'),
      h('button', { class: 'btn', onclick: () => { backupSave(); } }, 'Zapisz kopię do pliku'),
      h('label', { class: 'btn' }, 'Wczytaj kopię z pliku', h('input', { type: 'file', accept: '.json', style: 'display:none', onchange: e => { const r = new FileReader(); r.onload = async () => { let x; try { x = JSON.parse(r.result); } catch (er) { } try { if (!okBackup(x)) throw 0; if (!(await liveReplaceOk())) return; await snapPut('r', 'stan sprzed wczytania pliku').catch(() => { }); applyLoadedState(x); save(true); close(); toast('Wczytano kopię z pliku', 'ok'); } catch (er) { toast(er && er.message ? 'Nie wczytano: ' + er.message : 'To nie jest kopia Pracy EZT + SA', 'err'); } }; r.readAsText(e.target.files[0]); } })),
      h('button', { class: 'btn pri', onclick: close }, 'Zamknij')));
  const ov = h('div', { class: 'uiov' }, box);
  ov.addEventListener('keydown', e => { e.stopPropagation(); if (e.key === 'Escape') close(); });
  ov.addEventListener('mousedown', e => { if (e.target === ov) close(); });
  document.body.append(ov); box.querySelector('.btn.pri').focus();
}

/* ---------- B: niezatwierdzony wpis ---------- */
function draftWrite() {
  const e = G.ed; if (!e || !e.inp) return;
  const v = e.inp.value;
  try {
    if (v.trim() === String(e.orig || '').trim()) { localStorage.removeItem(DRAFT_KEY); if (typeof durKV === 'function') durKV(DRAFT_KEY, null); return; }
    const dj = JSON.stringify({ t: Date.now(), p: curPraca().id, u: e.row.r.uid, f: e.col.date ? 'd:' + e.col.date : e.col.k, k: e.col.k || '', date: e.col.date || '', nr: e.row.r.nr || '', ob: e.row.ob ? e.row.ob.id : '', v, orig: e.orig || '' }); if (typeof durKV === 'function') durKV(DRAFT_KEY, dj); localStorage.setItem(DRAFT_KEY, dj);
  } catch (er) { }
}
function draftClear() { try { localStorage.removeItem(DRAFT_KEY); } catch (e) { } if (typeof durKV === 'function') durKV(DRAFT_KEY, null); }
document.addEventListener('input', e => { if (e.target && e.target.classList && e.target.classList.contains('editor') && typeof G !== 'undefined' && G.ed && G.ed.inp === e.target) draftWrite(); }, true);
async function draftBootCheck() {
  let d = null; try { d = JSON.parse(localStorage.getItem(DRAFT_KEY) || 'null'); } catch (e) { }
  if (!d) return;
  if (typeof LIVE !== 'undefined' && LIVE.mode === 'view') return;
  const p = S.prace.find(x => x.id === d.p); if (!p) { draftClear(); return; }
  let v = String(d.v || '').trim(); if (d.date) v = v.toUpperCase().replace(/\s*\+\s*/g, '+'); if (d.k === 'm1' || d.k === 'm2') v = v.toUpperCase();
  const cur = d.date ? getCell(p, d.u, d.date) : ((findRow(p, d.u) || {}).r || {})[d.k];
  if (String(cur ?? '') === v) { draftClear(); return; }
  const gdzie = `${p.name}, obieg ${d.ob}${d.nr ? ', poc. ' + d.nr : ''}${d.date ? ', ' + plDate(d.date) : ', kolumna ' + d.k}`;
  const ok = await uiConfirm(`Przy ostatnim zamknięciu programu (${fmtWhen(d.t)}) wpisywałeś i nie zatwierdziłeś:\n„${d.v}”\n(${gdzie})\n\nWpisać to teraz?`);
  draftClear(); if (!ok) return;
  if (curTabKey() !== 'p:' + p.id) openTab('p:' + p.id);
  applyChanges([{ u: d.u, f: d.f, v: d.k === 'km' ? (parseFloat(v.replace(',', '.')) || 0) : v }], 'przywrócony niezatwierdzony wpis');
  if (typeof gotoRowUid === 'function') try { gotoRowUid(d.u); } catch (e) { }
  toast('Wpisano: ' + v, 'ok');
}

/* ---------- C: przypomnienie o kopii do pliku ---------- */
function fileBkMark() { try { localStorage.setItem(FILEBK_KEY, JSON.stringify({ t: Date.now(), e: S._e || 0 })); } catch (e) { } }
function fileBkCheck() {
  return; /* Łatka 10.10: bez przypomnień o kopii – program sam robi kopie w tle (Zapisano … → lista kopii); kopia do pliku tylko ręcznie */
  if (typeof LIVE !== 'undefined' && LIVE.mode === 'view') return;
  if ($('#bkNote')) return;
  let f = null; try { f = JSON.parse(localStorage.getItem(FILEBK_KEY) || 'null'); } catch (e) { }
  if (!f) { f = { t: Date.now(), e: S._e || 0 }; try { localStorage.setItem(FILEBK_KEY, JSON.stringify(f)); } catch (e) { } return; }
  if (f.snooze && Date.now() < f.snooze) return;
  if (Date.now() - f.t < 20 * 3600e3) return;   // ostatnia kopia do pliku młodsza niż 20 h
  if (!S._e || S._e <= (f.e || 0)) return;        // od tamtej pory nic nie zmieniono
  const close = () => n.remove();
  const n = h('div', { id: 'bkNote', class: 'bknote' },
    h('b', {}, '💾 Kopia do pliku'), h('span', {}, `Ostatnia kopia na dysk: ${fmtWhen(f.t)}. Zapisz kopię – chroni przed awarią komputera.`),
    h('button', { class: 'btn sm pri', onclick: () => { backupSave(); close(); } }, 'Zapisz kopię'),
    h('button', { class: 'btn sm', onclick: () => { f.snooze = Date.now() + 4 * 3600e3; try { localStorage.setItem(FILEBK_KEY, JSON.stringify(f)); } catch (e) { } close(); } }, 'Za 4 godziny'),
    h('button', { class: 'btn sm', title: 'Zamknij (wróci jutro)', onclick: () => { f.snooze = Date.now() + 24 * 3600e3; try { localStorage.setItem(FILEBK_KEY, JSON.stringify(f)); } catch (e) { } close(); } }, '✕')); /* 10.74: ✕ na każdym pasku komunikatu. Nie usuwać. */
  document.body.append(n);
}

/* ---------- praca bez internetu ---------- */
function netInit() {
  // zapamiętanie programu w przeglądarce (GitHub Pages / localhost; nie w okienku claude.ai)
  try {
    const okHost = location.protocol === 'https:' || /^(localhost|127\.0\.0\.1)$/.test(location.hostname);
    if ('serviceWorker' in navigator && okHost && window.top === window && !/claude(usercontent)?\.(ai|com)$/.test(location.hostname))
      // program już działa z zapamiętanej kopii → sprawdzenie nowej wersji dopiero po 30 s i tylko z internetem (mniej zapisów rejestracji w chwili startu – odporniej na nagłe wyłączenie)
      if (navigator.serviceWorker.controller) setTimeout(() => { if (navigator.onLine !== false) navigator.serviceWorker.register('sw.js').catch(() => { }); }, 30e3);
      else navigator.serviceWorker.register('sw.js').catch(() => { });
  } catch (e) { }
  if (!$('#offBadge')) document.body.append(h('div', { id: 'offBadge' }, '● BEZ INTERNETU – zapis na tym komputerze'));
  const off = () => {
    if (document.body.classList.contains('offline')) return;
    document.body.classList.add('offline');
    toast('Brak internetu – pracujesz dalej normalnie. Zmiany zapisują się na tym komputerze' + (typeof LIVE !== 'undefined' && LIVE.mode === 'edit' ? ' i wyślą się na żywo, gdy wróci sieć.' : '.'), 'warn');
  };
  const on = () => {
    if (!document.body.classList.contains('offline')) return;
    document.body.classList.remove('offline');
    toast('Internet wrócił' + (typeof LIVE !== 'undefined' && LIVE.mode !== 'off' ? ' – wysyłam i pobieram zmiany na żywo' : ''), 'ok');
    try { if (typeof LIVE !== 'undefined' && LIVE.mode !== 'off') { LIVE.retry = 0; if (LIVE.mode === 'edit' && !LIVE.got && !LIVE.es) { liveRetryStart(); return; } if (!LIVE.es || LIVE.es.readyState === 2) liveListen(); if (LIVE.mode === 'edit' && LIVE.got) liveFlush(); } } catch (e) { console.warn(e); }
  };
  addEventListener('offline', off); addEventListener('online', on);
  if (navigator.onLine === false) setTimeout(off, 1500);
}
function safeInit() {
  netInit();
  safeBootCheck().catch(() => { }).then(() => setTimeout(() => draftBootCheck().catch(e => console.warn(e)), 600));
  setTimeout(fileBkCheck, 60e3); setInterval(fileBkCheck, 30 * 60e3);
  // pierwsza kopia przy starcie, jeśli dawno nie było
  setTimeout(() => { if (!SAFE.lastSnap) SAFE.lastSnap = +(localStorage.getItem(SNAPT_KEY) || 0); if (!S._fresh && Date.now() - SAFE.lastSnap > SAFE.HOUR) { SAFE.lastSnap = Date.now(); snapPut('h', snapNote()).catch(e => console.warn(e)); } }, 5000);
}

/* ---------- AKTUALIZACJE: ten sam link, nowa wersja programu ----------
   Co 10 min (i po powrocie do karty) program sprawdza, czy na serwerze jest nowsza wersja.
   Podgląd na żywo odświeża się sam; edytor dostaje pasek „Odśwież” (dane są zapisane, nic nie ginie). */
const APP_VER = (document.querySelector('meta[name="app-ver"]') || {}).content || '';
let UPD_SHOWN = false, UPD_T = 0;
async function updCheck() {
  if (UPD_SHOWN || !APP_VER || !/^https?:$/.test(location.protocol) || /claude/.test(location.hostname) || !navigator.onLine) return;
  try {
    UPD_T = Date.now();
    const r = await fetch(new URL('ver.txt', location.href).pathname + '?v=' + Date.now(), { cache: 'no-store' }); if (!r.ok) return;
    const v = (await r.text()).trim();
    if (/^[0-9a-f]{6,40}$/.test(v) && v !== APP_VER) { UPD_V = v; const k = APP_VER + '>' + v; let seen = ''; try { seen = sessionStorage.getItem('updSeen') || ''; } catch (e) { } if (seen === k && document.querySelector('.updbar')) return; try { sessionStorage.setItem('updSeen', k); } catch (e) { } updFound(); } /* 10.71: pasek wraca, jeśli go nie ma (dawniej raz na sesję – kolega mógł go nie zobaczyć) */
  } catch (e) { }
}
/* 10.53 (20.12.2026) ODŚWIEŻ ZA PIERWSZYM KLIKNIĘCIEM – NIE USUWAĆ.
   Przyczyna klikania 5–6 razy: zwykłe location.reload() brało stronę spod adresu bez parametru – serwer (GitHub/CDN) przez kilka minut po wydaniu
   oddaje jeszcze STARĄ wersję, a przy wolnym internecie po 8 s pokazywała się stara kopia z pamięci. Teraz: (1) pobieramy nową wersję pod adresem
   ?v=<wersja> (omija starą kopię serwera), sprawdzamy, że to ona, (2) wkładamy ją do pamięci programu (offline), (3) otwieramy adres ?v=<wersja>.
   Gdyby mimo to wczytała się stara – program sam ponawia (maks. 3 razy). Dane: save() przed przeładowaniem, nic nie ginie. */
let UPD_V = '', UPD_BUSY = false;
async function updFetch(v, onPct) {
  const base = new URL('index.html', location.href).pathname.replace(/[^/]*$/, '');
  const r = await fetch(base + 'index.html?v=' + v + '&t=' + Date.now(), { cache: 'no-store' }); if (!r.ok) throw new Error('http ' + r.status);
  let buf;
  if (r.body && r.body.getReader) { const cl = +(r.headers.get('content-length') || 0), enc = r.headers.get('content-encoding'); const est = (!enc && cl) ? cl : Math.max(cl, document.documentElement.outerHTML.length);
    const rd = r.body.getReader(), parts = []; let got = 0; for (;;) { const { done, value } = await rd.read(); if (done) break; parts.push(value); got += value.length; onPct && onPct(Math.min(99, got / est * 100)); }
    buf = new Uint8Array(got); let o = 0; for (const c of parts) { buf.set(c, o); o += c.length; } }
  else buf = new Uint8Array(await r.arrayBuffer());
  const txt = new TextDecoder().decode(buf);
  if (!txt.includes('name="app-ver" content="' + v + '"') || !/<\/html>\s*$/i.test(txt)) throw new Error('niepełna');
  try { if (window.caches) { const c = await caches.open('dyspozytor-v3'); await c.put(base + 'index.html', new Response(buf, { headers: { 'content-type': 'text/html; charset=utf-8' } })); } } catch (e) { }
  return txt;
}
function updGo(v) { try { save(); } catch (e) { } try { localStorage.setItem('updWant', JSON.stringify({ v, n: 0, t: Date.now() })); } catch (e) { }
  const u = new URL(location.href); u.searchParams.set('v', v); const hk = /^#podglad=/i.test(u.hash) ? u.hash : ''; /* 10.71: podgląd zostaje podglądem także po łatce (ten sam link) */ u.hash = ''; location.replace(u.pathname + u.search + hk); }
function updReload() {
  if (UPD_BUSY) return; const v = UPD_V;
  if (!v || !/^https?:$/.test(location.protocol)) { try { save(); } catch (e) { } location.reload(); return; }
  /* 10.54: „Odśwież teraz” = czerwony ekran startowy z paskiem „Pobieranie nowej łatki… X%” i „Instaluję… Wczytywanie…” (jak w Dziewiątce), potem nowa wersja.
     Bez ekranu (stara przeglądarka / błąd) – pobieranie na dolnym pasku jak w 10.53. Nie usuwać. */
  if (typeof twSplash === 'function' && typeof titleUpd === 'function' && !document.querySelector('.twload')) { UPD_BUSY = true; try { save(); } catch (e) { }
    const ov = twSplash('Jest nowa łatka – pobieram…'); document.body.append(ov);
    titleUpd(ov, true).then(r => { if (r === 'reload') return; setTimeout(() => { ov.classList.add('out'); setTimeout(() => ov.remove(), 260); UPD_BUSY = false; if (r === 'fail') toast('Nie udało się pobrać nowej wersji (internet?) – kliknij „Odśwież teraz” jeszcze raz za chwilę. Program działa dalej.', 'warn'); else updGo(v); }, r === 'fail' ? 1800 : 0); }, () => { ov.remove(); UPD_BUSY = false; updGo(v); });
    return; }
  UPD_BUSY = true; const bar = document.querySelector('.updbar'), btn = bar && bar.querySelector('.btn.pri'), sp = bar && bar.querySelector('span');
  if (btn) { btn.disabled = true; btn.textContent = 'Pobieram…'; }
  updFetch(v, p => { if (sp) sp.textContent = '🔄 Pobieram nową wersję… ' + Math.floor(p) + '%'; })
    .then(() => { if (sp) sp.textContent = '🔄 Pobrano – wczytuję nową wersję…'; updGo(v); })
    .catch(() => { UPD_BUSY = false; if (btn) { btn.disabled = false; btn.textContent = 'Odśwież teraz'; } if (sp) sp.textContent = '🔄 Jest nowa wersja programu.'; toast('Nie udało się pobrać nowej wersji (internet?) – kliknij jeszcze raz za chwilę. Program działa dalej.', 'warn'); });
}
/* po wczytaniu: usuń ?v= z adresu; gdy mimo wszystko wczytała się stara wersja – ponów sam (maks. 3 razy) */
(function () { try {
  const u = new URL(location.href); if (u.searchParams.has('v')) { u.searchParams.delete('v'); history.replaceState(history.state, '', u.pathname + u.search + u.hash); }
  const w = JSON.parse(localStorage.getItem('updWant') || 'null'); if (!w) return;
  if (w.v === APP_VER || Date.now() - w.t > 3600e3 || w.n >= 3) { localStorage.removeItem('updWant'); return; }
  w.n++; localStorage.setItem('updWant', JSON.stringify(w)); setTimeout(() => { updFetch(w.v).then(() => updGo2(w)).catch(() => { }); }, 300);
  function updGo2(w) { const u2 = new URL(location.href); u2.searchParams.set('v', w.v + '-' + w.n); location.replace(u2.pathname + u2.search); }
} catch (e) { } })();
function updFound() {
  UPD_SHOWN = true;
  const busy = () => (typeof G !== 'undefined' && G.ed) || (typeof SimpleSheet !== 'undefined' && SimpleSheet.active && SimpleSheet.active.ed) || $('.uiov,.modal-bg');
  if (typeof LIVE !== 'undefined' && LIVE.mode === 'view') { // podgląd: tylko ogląda – odśwież sam
    toast('Nowa wersja programu – odświeżam…', 'ok'); setTimeout(updReload, 4000); return;
  }
  const bar = h('div', { class: 'updbar' }, h('span', {}, '🔄 Jest nowa wersja programu.'),
    h('button', { class: 'btn sm pri', onclick: e => { /* 10.55 (21.12.2026, dyspozytor: „Odśwież teraz nie działa”): wpis w komórce zatwierdzamy sam (jak Enter) i odświeżamy;
      blokuje tylko otwarte okienko – wtedy WYRAŹNY napis na pasku (dawniej mały dymek, łatwy do przeoczenia). Nie usuwać. */
      try { if (typeof G !== 'undefined' && G.ed && typeof commitEdit === 'function') commitEdit(0); } catch (x) { }
      try { if (typeof SimpleSheet !== 'undefined' && SimpleSheet.active && SimpleSheet.active.ed) SimpleSheet.active.commit(); } catch (x) { }
      if (busy()) { const sp = e.target.closest('.updbar') && e.target.closest('.updbar').querySelector('span'); if (sp) sp.textContent = '⚠ Zamknij otwarte okienko (✕ albo Esc) i kliknij „Odśwież teraz” jeszcze raz.'; toast('Zamknij otwarte okienko (✕ albo Esc) – potem „Odśwież teraz”', 'warn'); return; }
      updReload(); } }, 'Odśwież teraz'),
    h('button', { class: 'btn sm', title: 'Przypomnę za 15 minut', onclick: () => { bar.remove(); setTimeout(() => { UPD_SHOWN = false; updCheck(); }, 900e3); } }, 'Później'),
    h('button', { class: 'btn sm', title: 'Zamknij (przypomnę za 15 minut)', onclick: () => { bar.remove(); setTimeout(() => { UPD_SHOWN = false; updCheck(); }, 900e3); } }, '✕')); /* 10.74: ✕ jak „Później”. Nie usuwać. */
  document.body.append(bar);
}
/* 10.71 MECHANIZM ŁATEK OD RAZU (dyspozytor 23.12.2026: „kolega miał starą łatkę, powiadomienie ma przychodzić od razu”):
   sprawdzanie co 1 min (plik ver.txt to kilkadziesiąt bajtów), po starcie po 5 s, po powrocie do okna / włączeniu telefonu / powrocie internetu – od razu.
   Pasek „Jest nowa wersja” wraca, dopóki nie odświeżysz („Później” = za 15 min). Podgląd odświeża się sam. Nie usuwać. */
setTimeout(updCheck, 5e3); setInterval(updCheck, 60e3);
const updSoon = () => { if (Date.now() - UPD_T > 15e3) updCheck(); };
document.addEventListener('visibilitychange', () => { if (!document.hidden) updSoon(); });
addEventListener('focus', updSoon); addEventListener('online', () => setTimeout(updCheck, 1500)); addEventListener('pageshow', updSoon);
