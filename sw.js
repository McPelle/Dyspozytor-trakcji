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
      if (good) caches.open(CACHE).then(c => c.put(PAGE, mk())).catch(() => { }); return { res: mk(), good }; });
  });
}

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const u = new URL(req.url);
  const scope = new URL(self.registration.scope).pathname;
  const isPage = u.origin === self.location.origin && (u.pathname === scope || u.pathname === scope + 'index.html');
  if (isPage) {
    e.respondWith(new Promise(resolve => {
      let done = false;
      const fallback = () => caches.match(PAGE).then(c => { if (!done && c) { done = true; resolve(c); } });
      // słaba sieć: po 8 s pokaż zapamiętaną kopię (pobieranie leci dalej i odświeży kopię na następny raz)
      const t = setTimeout(fallback, 8000);
      pageFromNetwork(req).then(({ res, good }) => { clearTimeout(t); if (done) return; if (good) { done = true; resolve(res); return; } caches.match(PAGE).then(c => { if (!done) { done = true; resolve(c || res); } }); }) // błąd serwera / strona logowania Wi-Fi / nie program → zapamiętana kopia
        .catch(() => { clearTimeout(t); caches.match(PAGE).then(c => { if (!done) { done = true; resolve(c || Response.error()); } }); });
    }));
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
