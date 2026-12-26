const CACHE = 'mzakra-prep-v130';
const ASSETS = ['./', './index.html', './gov.js', './app.js', './challenge.js', './progress.js', './search.js', './sync.js', './plan.js', './report.js', './account.js', './admin.js', './qbank.js', './cards.js', './units.js', './summary.js', './remind.js', './ai.js', './config.js', './explain.js', './explain-g3ar2.js', './explain-g3ar3.js', './styles.css', './manifest.webmanifest',
  './ex1ar.js', './g1en.js', './ex1en2.js', './g2sc.js', './g1sc.js', './ex1sc.js', './ex1sc2.js', './ex2sc.js', './g3sc.js', './g3sc2.js', './ex3sc2.js', './g1a.js', './g1ar.js', './g1ma.js', './g1st.js', './ex1st.js', './g1b.js', './g2a.js', './g2ar.js', './g2ar2.js', './g2ar3.js', './g3ma.js', './g3en.js', './g3ar.js', './g2en.js', './g2st.js', './g2ma.js', './ex2ar2.js', './g2b.js', './g3a.js', './g3b.js', './g3c.js', './ex3ar.js', './ex3en.js', './ex3st.js', './g3st.js', './ex3st2.js', './ex3sc.js', './ex3ma.js',
  './t2ar1.js', './t2ar2.js', './t2ar3.js', './t2ms1ma.js', './t2ms1sc.js', './t2ms2.js', './t2ms2sc.js', './t2ms3ma.js', './t2ms3mb.js', './t2ms3sc.js', './t2ls1st.js', './t2ls2st.js', './t2ls3st.js', './t2ls1en.js', './t2ls2en.js', './t2ls3en.js', './icon-red-512.png'];
self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE)
    .then(c => Promise.all(ASSETS.map(u => c.add(new Request(u, {cache: 'no-cache'})).catch(() => {}))))
    .then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});
// network first (with revalidation) so content updates show up, cache as offline fallback
self.addEventListener('message', e => {
  if (e.data && e.data.type === 'SKIP_WAITING') self.skipWaiting();
});
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  const sameOrigin = new URL(e.request.url).origin === self.location.origin;
  if (!sameOrigin) return;
  e.respondWith(
    fetch(new Request(e.request, {cache: 'no-cache'}))
      .then(res => {
        if (res && res.ok) {
          const copy = res.clone();
          caches.open(CACHE).then(c => c.put(e.request, copy)).catch(() => {});
        }
        return res;
      })
      .catch(() => caches.match(e.request, {ignoreSearch: true})
        .then(hit => {
          if (hit) return hit;
          if (e.request.mode === 'navigate') return caches.match('./index.html');
          return new Response('', { status: 504, statusText: 'offline' });
        }))
  );
});
