/* Dyspozytor Trakcji PRS Gdynia – praca bez internetu.
   Program: najpierw sieć (zawsze najnowsza wersja), bez sieci – ostatnia zapamiętana kopia.
   Zdjęcia: z pamięci, w tle odświeżane. Baza na żywo, pogoda i inne usługi – bez zmian (zawsze sieć). */
const CACHE = 'dyspozytor-v3', IMG = 'dyspozytor-img-v2', IMG_MAX = 300;
const PAGE = './index.html';

// zapamiętaj tylko PRAWDZIWY program (nie stronę logowania Wi-Fi, nie urwany plik, nie stronę błędu)
const appOk = buf => { const n = buf.byteLength; if (n < 100000) return false; const d = new TextDecoder(); const head = d.decode(new Uint8Array(buf, 0, Math.min(n, 4096))), tail = d.decode(new Uint8Array(buf, Math.max(0, n - 2048))); return /name="app-ver"/.test(head) && /<\/html>\s*$/i.test(tail); };
self.addEventListener('install', e => {
  e.waitUntil(pageFromNetwork(new Request(PAGE)).catch(() => { }));
  self.skipWaiting();
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('dyspozytor-') && k !== CACHE && k !== IMG).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});

function pageFromNetwork(req) {
  return fetch(req, { cache: 'no-cache' }).then(res => {
    if (!(res && res.ok && !res.redirected && /text\/html/.test(res.headers.get('content-type') || ''))) return { res, good: false };
    // całość pobrana i sprawdzona, zanim zastąpi zapamiętaną kopię (urwane pobieranie → błąd → zapamiętana kopia)
    return res.arrayBuffer().then(buf => { const good = appOk(buf); const mk = () => new Response(buf.slice(0), { status: 200, headers: { 'content-type': res.headers.get('content-type') || 'text/html; charset=utf-8' } });
      return (good ? caches.open(CACHE).then(c => c.put(PAGE, mk())).catch(() => { }) : Promise.resolve()).then(() => ({ res: mk(), good })); }); /* 10.71: zapis w pamięci przed odpowiedzią (waitUntil czeka do końca) */
  });
}

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const u = new URL(req.url);
  const scope = new URL(self.registration.scope).pathname;
  const isPage = u.origin === self.location.origin && (u.pathname === scope || u.pathname === scope + 'index.html');
  if (isPage) {
    /* 10.53 (20.12.2026) – NIE USUWAĆ: przy otwieraniu / „Odśwież” zawsze NAJNOWSZA wersja za pierwszym razem.
       Najpierw ver.txt (bez pamięci podręcznej). Zapamiętana kopia = najnowsza → od razu z pamięci (szybko).
       Jest nowsza → pobierz stronę pod adresem ?v=<wersja> (serwer nie odda starej kopii) i czekaj na nią do 90 s
       (stara kopia z pamięci tylko gdy brak internetu / błąd). Bez ver.txt (offline) – jak dawniej: sieć, po 8 s pamięć. */
    e.respondWith((async () => {
      const verOf = async r => { try { const b = await r.clone().arrayBuffer(); const m = new TextDecoder().decode(new Uint8Array(b, 0, Math.min(b.byteLength, 4096))).match(/name="app-ver" content="([0-9a-f]+)"/); return m ? m[1] : ''; } catch (er) { return ''; } };
      let v = '';
      try { const ac = new AbortController(); const tm = setTimeout(() => ac.abort(), 10000); const r = await fetch(scope + 'ver.txt?t=' + Date.now(), { cache: 'no-store', signal: ac.signal }); clearTimeout(tm); if (r.ok) { const t = (await r.text()).trim(); if (/^[0-9a-f]{6,40}$/.test(t)) v = t; } } catch (er) { }
      const cached = await caches.match(PAGE);
      if (v && cached && await verOf(cached) === v) return cached;
      if (v) {
        const nreq = new Request(scope + 'index.html?v=' + v);
        /* 10.71 MECHANIZM (dyspozytor 23.12.2026): wolny internet – pobieranie nowej łatki trwa dalej w tle (waitUntil) i zapisuje się w pamięci,
           nawet gdy po 90 s pokazano jeszcze starą kopię; następne otwarcie = nowa łatka. Nie usuwać. */
        const dl = pageFromNetwork(nreq).then(x => x).catch(() => null); try { e.waitUntil(dl.then(x => x && x.res && x.res.arrayBuffer ? null : null)); } catch (er) { }
        const got = await Promise.race([dl, new Promise(r => setTimeout(() => r(null), 90000))]);
        if (got && got.good && await verOf(got.res) === v) return got.res;
        return cached || (got && got.res) || Response.error();
      }
      return await new Promise(resolve => {
        let done = false;
        const fallback = () => caches.match(PAGE).then(c => { if (!done && c) { done = true; resolve(c); } });
        const t = setTimeout(fallback, 8000);
        const dl0 = pageFromNetwork(req); try { e.waitUntil(dl0.catch(() => null)); } catch (er) { }
        dl0.then(({ res, good }) => { clearTimeout(t); if (done) return; if (good) { done = true; resolve(res); return; } caches.match(PAGE).then(c => { if (!done) { done = true; resolve(c || res); } }); })
          .catch(() => { clearTimeout(t); caches.match(PAGE).then(c => { if (!done) { done = true; resolve(c || Response.error()); } }); });
      });
    })());
    return;
  }
  if (req.destination === 'image' && u.origin !== self.location.origin) {
    e.respondWith(caches.open(IMG).then(c => c.match(req).then(hit => {
      const net = fetch(req).then(res => { if (res && res.ok) c.put(req, res.clone()).then(() => c.keys()).then(ks => Promise.all(ks.slice(0, Math.max(0, ks.length - IMG_MAX)).map(k => c.delete(k)))).catch(() => { }); return res; }).catch(() => hit || Response.error());
      return hit || net;
    })));
  }
});
/* agJ: kliknięcie powiadomienia o zmianie (podgląd na żywo) – wróć do otwartego programu albo go otwórz */
self.addEventListener('notificationclick', e => {
  e.notification.close();
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(cs => { const c = cs.find(x => 'focus' in x); return c ? c.focus() : self.clients.openWindow((e.notification.data && e.notification.data.url) || './'); }));
});
