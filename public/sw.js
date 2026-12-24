// Service worker minimal : met en cache les fichiers de l'appli pour qu'elle s'ouvre sans réseau.
// Les données passent par Firestore, qui a son propre cache hors ligne.
const CACHE = 'courses-v1';
const ATTENTE = 3000; // réseau trop lent (fond du magasin) : on ouvre la dernière version gardée
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (e) => {
  // Les applis budget et home partagent la même adresse : on ne touche qu'à nos propres caches.
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k.startsWith('courses-') && k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== location.origin) return;
  const accueil = new URL('./', self.registration.scope).href;
  const gardee = () => caches.open(CACHE).then((c) => c.match(e.request).then((r) => r || (e.request.mode === 'navigate' ? c.match(accueil) : undefined)));
  const reseau = () => fetch(e.request).then((r) => {
    if (r.ok) { const c = r.clone(); e.waitUntil(caches.open(CACHE).then((cache) => cache.put(e.request, c))); }
    return r;
  });
  // Fichiers compilés : leur nom change à chaque version, la copie gardée est donc toujours bonne.
  if (url.pathname.includes('/assets/')) {
    e.respondWith(gardee().then((r) => r || reseau()));
    return;
  }
  const direct = reseau();
  e.waitUntil(direct.catch(() => {}));
  e.respondWith(new Promise((ok, ko) => {
    const minuteur = setTimeout(() => gardee().then((r) => r && ok(r)), ATTENTE);
    direct.then((r) => { clearTimeout(minuteur); ok(r); }, (err) => { clearTimeout(minuteur); gardee().then((r) => (r ? ok(r) : ko(err))); });
  }));
});
