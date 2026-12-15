/* Dyspozytor Trakcji PRS Gdynia – praca bez internetu.
   Program: najpierw sieć (zawsze najnowsza wersja), bez sieci – ostatnia zapamiętana kopia.
   Zdjęcia: z pamięci, w tle odświeżane. Baza na żywo, pogoda i inne usługi – bez zmian (zawsze sieć). */
const CACHE = 'dyspozytor-v3', IMG = 'dyspozytor-img-v2', IMG_MAX = 300;
const PAGE = './index.html';

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.add(PAGE)).catch(() => { }));
  self.skipWaiting();
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('dyspozytor-') && k !== CACHE && k !== IMG).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});

function pageFromNetwork(req) {
  return fetch(req, { cache: 'no-cache' }).then(res => {
    if (res && res.ok && !res.redirected && /text\/html/.test(res.headers.get('content-type') || '')) { const cp = res.clone(); caches.open(CACHE).then(c => c.put(PAGE, cp)).catch(() => { }); }
    return res;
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
      pageFromNetwork(req).then(res => { clearTimeout(t); if (done) return; if (res && res.ok && !res.redirected) { done = true; resolve(res); return; } caches.match(PAGE).then(c => { if (!done) { done = true; resolve(c || res); } }); }) // błąd serwera / strona logowania Wi-Fi → zapamiętana kopia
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
