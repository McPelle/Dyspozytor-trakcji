/* 10.71 MECHANIZM (dyspozytor 23.12.2026): EWIDENCJA NAPRAW z arkusza Google – SAMA SIĘ ODŚWIEŻA.
   Przycisk „🔗 Z Google” w zakładce EWIDENCJA NAPRAW → dyspozytor wkleja link arkusza mistrzów (w PROGRAMIE, nigdy w czacie).
   Link zapisany TYLKO na tym urządzeniu (localStorage 'pracaSA.ewGLink') – nie idzie do chmury, kopii ani plików.
   Co 60 s (i po powrocie do okna) program pobiera arkusz jako Excel i wczytuje go tą samą drogą co „📥 Wczytaj plik ewidencji”
   (ewImport) – tylko gdy arkusz się ZMIENIŁ. Arkusz pusty / bez miesięcy / wymaga logowania → NIC nie jest zmieniane ani kasowane.
   W PODGLĄDZIE nie działa (podgląd tylko ogląda). Nie usuwać. */
const EWG_KEY = 'pracaSA.ewGLink', EWG_EVERY = 60000;
const EWG = { last: '', at: 0, st: '', busy: false, t: null };
function ewgLink() { try { return localStorage.getItem(EWG_KEY) || ''; } catch (e) { return ''; } }
function ewgId(u) { const m = String(u || '').match(/\/spreadsheets\/d\/([A-Za-z0-9_-]{20,})/); return m ? m[1] : ''; }
function ewgUrl(u) { const id = ewgId(u); return id ? `https://docs.google.com/spreadsheets/d/${id}/export?format=xlsx` : ''; }
function ewgHash(buf) { const a = new Uint8Array(buf); let h = 2166136261 >>> 0; for (let i = 0; i < a.length; i++) { h ^= a[i]; h = Math.imul(h, 16777619) >>> 0; } return a.length + ':' + h; }
function ewgBtnTxt() { if (!ewgLink()) return '🔗 Z Google'; if (EWG.st === 'login') return '🔗 Google: wymaga logowania'; if (EWG.st === 'err') return '🔗 Google: brak połączenia'; return EWG.at ? '🔗 Google ✓ ' + new Date(EWG.at).toTimeString().slice(0, 5) : '🔗 Google…'; }
function ewgPaint() { document.querySelectorAll('[data-act="xt-ewg"]').forEach(b => { b.textContent = ewgBtnTxt(); b.classList.toggle('pri', !!ewgLink() && EWG.st === 'ok'); }); }
async function ewgPull(manual) {
  const u = ewgUrl(ewgLink()); if (!u || EWG.busy) return;
  if (typeof LIVE !== 'undefined' && LIVE.mode === 'view') return;
  if (!manual && typeof navigator !== 'undefined' && navigator.onLine === false) return;
  EWG.busy = true;
  try {
    const r = await fetch(u, { cache: 'no-store', credentials: 'omit', redirect: 'follow' });
    const ct = (r.headers.get('content-type') || '').toLowerCase(); const buf = await r.arrayBuffer(); const b = new Uint8Array(buf.slice(0, 2));
    if (!r.ok || /text\/html/.test(ct) || !(b[0] === 0x50 && b[1] === 0x4b)) { EWG.st = 'login'; if (manual) toast('Arkusz Google nie otwiera się bez logowania. W Google: Udostępnij → „Każdy, kto ma link” → Przeglądający.', 'warn'); return; }
    const hs = ewgHash(buf); EWG.at = Date.now(); EWG.st = 'ok';
    if (hs === EWG.last && !manual) return;
    const res = await ewImport({ arrayBuffer: async () => buf }, { yes: true, noOpen: true, auto: true });
    if (res) EWG.last = hs; else if (manual) toast('Arkusz Google nie ma zakładek ewidencji (nagłówek „Lp.” i miesiąc) – nic nie zmieniono', 'warn');
  } catch (e) { EWG.st = 'err'; if (manual) toast('Nie udało się pobrać arkusza Google (brak internetu albo arkusz niedostępny) – nic nie zmieniono', 'warn'); }
  finally { EWG.busy = false; ewgPaint(); }
}
function ewgStart() { clearInterval(EWG.t); EWG.t = null; if (!ewgLink()) return; EWG.t = setInterval(() => { if (document.visibilityState !== 'hidden') ewgPull(false); }, EWG_EVERY); setTimeout(() => ewgPull(false), 3000); }
async function ewgSetup() {
  if (typeof LIVE !== 'undefined' && LIVE.mode === 'view') { liveRoWarn(); return; }
  const cur = ewgLink();
  const v = await uiPrompt(cur ? 'Arkusz Google podłączony – odświeża się sam co minutę.\nWklej nowy link albo usuń tekst i kliknij OK, żeby odłączyć:' : 'Wklej link do arkusza ewidencji mistrzów w Google (docs.google.com/spreadsheets/…).\nArkusz musi być udostępniony: „Każdy, kto ma link”. Link zostaje tylko na tym urządzeniu.', cur);
  if (v == null) return;
  const s = String(v).trim();
  if (!s) { try { localStorage.removeItem(EWG_KEY); } catch (e) { } EWG.st = ''; EWG.at = 0; EWG.last = ''; ewgStart(); ewgPaint(); toast('Odłączono arkusz Google. Wczytana ewidencja zostaje.', 'ok'); return; }
  if (!ewgId(s)) { toast('To nie jest link do arkusza Google (powinien zawierać docs.google.com/spreadsheets/d/…)', 'warn'); return; }
  try { localStorage.setItem(EWG_KEY, s); } catch (e) { }
  EWG.last = ''; EWG.st = ''; ewgStart(); await ewgPull(true); if (EWG.st === 'ok') toast('Arkusz Google podłączony – ewidencja odświeża się sama co minutę', 'ok');
}
(function () {
  const _b = xtBtns; xtBtns = function (k) { const h = _b.apply(this, arguments); if (k !== 'n') return h;
    return h.replace('📥 Wczytaj plik ewidencji</button>', `📥 Wczytaj plik ewidencji</button>\n      <button class="btn sm cykbtn${ewgLink() && EWG.st === 'ok' ? ' pri' : ''}" data-act="xt-ewg" title="Arkusz ewidencji mistrzów w Google – podłącz raz, potem odświeża się sam co minutę (link zostaje tylko na tym urządzeniu)">${esc(ewgBtnTxt())}</button>`); };
  document.addEventListener('mousedown', e => { const b = e.target.closest && e.target.closest('[data-act="xt-ewg"]'); if (!b) return; e.preventDefault(); e.stopImmediatePropagation(); ewgSetup(); }, true);
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible' && ewgLink() && Date.now() - EWG.at > 20000) ewgPull(false); });
  window.addEventListener('online', () => { if (ewgLink()) ewgPull(false); });
  setTimeout(ewgStart, 4000);
})();
/* 10.71 MECHANIZM (szybkość powiększania): gdy w trakcie powiększania przyjdzie inne rysowanie (zmiana zakładki, dane na żywo),
   nowa czcionka jest wpisywana PRZED nim – pomiary szerokości zawsze przy właściwej czcionce, wynik 1:1. Nie usuwać. */
(function () { const oR = renderSheet; renderSheet = function () {
  if (typeof setGfs === 'function' && setGfs._t && setGfs._c !== false) { setGfs._g0 = null; const c = setGfs._c; setGfs._c = null; if (c) { c.style.transform = ''; c.style.transformOrigin = ''; } setGfs._c = false; applyGfs(); } /* zaplanowane przerysowanie po powiększeniu i tak przyjdzie – jak w 10.70 */
  return oR.apply(this, arguments); }; })();
/* 10.71 MECHANIZM (dyspozytor 23.12.2026): na górze „łatka 10.71 · wydana 23.12.2026 21:05” – DATA I GODZINA WYDANIA (nie zbudowania).
   Godzina wydania jest w pliku wydanie.txt (zapisywany przy wydaniu, obok ver.txt) – program przetestowany zostaje bajt w bajt ten sam.
   Zapamiętana na urządzeniu (bez internetu też widać). Nie usuwać. */
(function () {
  const K = 'pracaSA.wydanie', V = (document.querySelector('meta[name="app-ver"]') || {}).content || '';
  const show = t => { document.querySelectorAll('.appver').forEach(el => { if (!el.dataset.b) el.dataset.b = el.textContent; el.textContent = el.dataset.b + (t ? ' · wydana ' + t : ''); }); };
  try { const o = JSON.parse(localStorage.getItem(K) || 'null'); if (o && o.v === V && o.t) show(o.t); } catch (e) { }
  if (!/^https?:$/.test(location.protocol) || /claude/.test(location.hostname)) return;
  setTimeout(async () => { try { const r = await fetch(new URL('wydanie.txt', location.href).pathname + '?t=' + Date.now(), { cache: 'no-store' }); if (!r.ok) return; const o = JSON.parse(await r.text()); if (o && o.v === V && /^\d\d\.\d\d\.\d{4} \d\d:\d\d$/.test(o.t)) { show(o.t); try { localStorage.setItem(K, JSON.stringify(o)); } catch (e) { } } } catch (e) { } }, 1500);
})();
