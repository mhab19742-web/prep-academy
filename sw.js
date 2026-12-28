const CACHE = 'mzakra-prep-v195';
// كل ملفات التطبيق: الصفحة، الأنماط، كل بيانات الدروس والامتحانات، وكل ملفات الشرح.
// الصوت وصور الوزارة بتتخزن أول مرة تتفتح فيها أونلاين (مش جزء من التثبيت).
const ASSETS = [
  './',
  './index.html',
  './styles.css',
  './manifest.webmanifest',
  './icon-192.png',
  './icon-512.png',
  './icon-red-192.png',
  './icon-red-512.png',
  './account.js',
  './admin.js',
  './ai.js',
  './app.js',
  './cards.js',
  './challenge.js',
  './config.js',
  './ex1ar.js',
  './ex1en2.js',
  './ex1sc.js',
  './ex1sc2.js',
  './ex1st.js',
  './ex2ar2.js',
  './ex2sc.js',
  './ex3ar.js',
  './ex3en.js',
  './ex3ma.js',
  './ex3sc.js',
  './ex3sc2.js',
  './ex3st.js',
  './ex3st2.js',
  './explain-g1-ar-t1.js',
  './explain-g1-ar-t1a.js',
  './explain-g1-ar-t1b.js',
  './explain-g1-ar-t2.js',
  './explain-g1-ar-t2a.js',
  './explain-g1-ar-t2b.js',
  './explain-g1-en-t1.js',
  './explain-g1-en-t1a.js',
  './explain-g1-en-t1b.js',
  './explain-g1-en-t2.js',
  './explain-g1-ma-t1.js',
  './explain-g1-ma-t1a.js',
  './explain-g1-ma-t1b.js',
  './explain-g1-ma-t2.js',
  './explain-g1-sc-t1.js',
  './explain-g1-sc-t1a.js',
  './explain-g1-sc-t1b.js',
  './explain-g1-sc-t2.js',
  './explain-g1-st-t1.js',
  './explain-g1-st-t1a.js',
  './explain-g1-st-t1b.js',
  './explain-g1-st-t2.js',
  './explain-g2-ar-t1.js',
  './explain-g2-ar-t2.js',
  './explain-g2-en-t1.js',
  './explain-g2-en-t2.js',
  './explain-g2-ma-t1.js',
  './explain-g2-ma-t2.js',
  './explain-g2-sc-t1.js',
  './explain-g2-sc-t2.js',
  './explain-g2-st-t1.js',
  './explain-g2-st-t2.js',
  './explain-g3-ar-t1.js',
  './explain-g3-ar-t2.js',
  './explain-g3-en-t1.js',
  './explain-g3-en-t2.js',
  './explain-g3-ma-t1.js',
  './explain-g3-ma-t2.js',
  './explain-g3-sc-t1.js',
  './explain-g3-sc-t2.js',
  './explain-g3-st-t1.js',
  './explain-g3-st-t2.js',
  './explain-g3ar2.js',
  './explain-g3ar3.js',
  './explain.js',
  './g1a.js',
  './g1ar.js',
  './g1b.js',
  './g1en.js',
  './g1ma.js',
  './g1sc.js',
  './g1st.js',
  './g2a.js',
  './g2ar.js',
  './g2ar2.js',
  './g2ar3.js',
  './g2b.js',
  './g2en.js',
  './g2ma.js',
  './g2sc.js',
  './g2st.js',
  './g3a.js',
  './g3ar.js',
  './g3b.js',
  './g3c.js',
  './g3en.js',
  './g3ma.js',
  './g3sc.js',
  './g3sc2.js',
  './g3st.js',
  './gov.js',
  './listen.js',
  './listenbank.js',
  './maext.js',
  './math.js',
  './moe.js',
  './plan.js',
  './progress.js',
  './qbank.js',
  './qextra.js',
  './remind.js',
  './report.js',
  './search.js',
  './summary.js',
  './sync.js',
  './t2ar1.js',
  './t2ar2.js',
  './t2ar3.js',
  './t2ls1en.js',
  './t2ls1st.js',
  './t2ls2en.js',
  './t2ls2st.js',
  './t2ls3en.js',
  './t2ls3st.js',
  './t2ms1ma.js',
  './t2ms1sc.js',
  './t2ms2.js',
  './t2ms2sc.js',
  './t2ms3ma.js',
  './t2ms3mb.js',
  './t2ms3sc.js',
  './units.js'
];

// ملفات الصوت وصور امتحانات الوزارة: بتتنزّل في الخلفية بعد التثبيت،
// عشان التثبيت مايبقاش طويل، ولو النت قطع مايضيّعش التطبيق نفسه.
const EXTRAS = [
  './audio/g1-t1-ar-ar1.b64.1',
  './audio/g1-t1-ar-ar1.b64.2',
  './audio/g1-t1-ar-ar1.b64.3',
  './audio/g1-t1-ar-ar1.b64.4',
  './audio/g1-t1-ar-ar1.b64.5',
  './audio/g1-t2-ar-t2ar1.b64.1',
  './audio/g1-t2-ar-t2ar1.b64.2',
  './audio/g1-t2-ar-t2ar10.b64.1',
  './audio/g1-t2-ar-t2ar10.b64.2',
  './audio/g1-t2-ar-t2ar6.b64.1',
  './audio/g1-t2-ar-t2ar6.b64.2',
  './audio/g2-t1-ar-ar1.b64.1',
  './audio/g2-t1-ar-ar1.b64.2',
  './audio/g2-t1-ar-ar1.b64.3',
  './audio/g2-t1-ar-ar1.b64.4',
  './audio/g2-t1-ar-ar10.b64.1',
  './audio/g2-t1-ar-ar10.b64.2',
  './audio/g2-t1-ar-ar10.b64.3',
  './audio/g2-t1-ar-ar14.b64.1',
  './audio/g2-t1-ar-ar14.b64.2',
  './audio/g2-t1-ar-ar14.b64.3',
  './audio/g2-t2-ar-t2ar1.b64.1',
  './audio/g2-t2-ar-t2ar1.b64.2',
  './audio/g2-t2-ar-t2ar5.b64.1',
  './audio/g3-t1-ar-ar1.b64.1',
  './audio/g3-t1-ar-ar1.b64.2',
  './audio/g3-t1-ar-ar1.b64.3',
  './audio/g3-t1-ar-ar10.b64.1',
  './audio/g3-t1-ar-ar10.b64.2',
  './audio/g3-t1-ar-ar19.b64.1',
  './audio/g3-t1-ar-ar19.b64.2',
  './moe/g1-en-m1-p-1.b64',
  './moe/g1-en-m2-p-1.b64',
  './moe/g1-en-m3-p-1.b64',
  './moe/g1-m1-p-1.b64',
  './moe/g1-m1-p-2.b64',
  './moe/g1-m1-p-3.b64',
  './moe/g1-m2-p-1.b64',
  './moe/g1-m2-p-2.b64',
  './moe/g1-m2-p-3.b64',
  './moe/g1-m3-p-1.b64',
  './moe/g1-m3-p-2.b64',
  './moe/g1-m3-p-3.b64',
  './moe/g2-en-m1-p-1.b64',
  './moe/g2-en-m1-p-2.b64',
  './moe/g2-en-m2-p-1.b64',
  './moe/g2-en-m2-p-2.b64',
  './moe/g2-en-m3-p-1.b64',
  './moe/g2-en-m3-p-2.b64',
  './moe/g2-m1-p-1.b64',
  './moe/g2-m1-p-2.b64',
  './moe/g2-m1-p-3.b64',
  './moe/g2-m2-p-1.b64',
  './moe/g2-m2-p-2.b64',
  './moe/g2-m2-p-3.b64',
  './moe/g2-m3-p-1.b64',
  './moe/g2-m3-p-2.b64',
  './moe/g2-m3-p-3.b64'
];

function warmExtras() {
  return caches.open(CACHE).then(function (c) {
    var i = 0, batch = 8;
    function next() {
      if (i >= EXTRAS.length) return Promise.resolve();
      var slice = EXTRAS.slice(i, i + batch);
      i += batch;
      return Promise.all(slice.map(function (u) {
        return c.match(u, { ignoreSearch: true }).then(function (hit) {
          if (hit) return null;
          return c.add(new Request(u, { cache: 'reload' })).catch(function () {});
        });
      })).then(next);
    }
    return next();
  });
}

function precache() {
  return caches.open(CACHE).then(function (c) {
    var batch = 12, i = 0;
    function next() {
      if (i >= ASSETS.length) return Promise.resolve();
      var slice = ASSETS.slice(i, i + batch);
      i += batch;
      return Promise.all(slice.map(function (u) {
        return c.add(new Request(u, { cache: 'reload' })).catch(function () {});
      })).then(next);
    }
    return next();
  });
}

self.addEventListener('install', function (e) {
  e.waitUntil(precache().then(function () { return self.skipWaiting(); }));
});

self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys()
    .then(function (ks) {
      return Promise.all(ks.filter(function (k) { return k !== CACHE; }).map(function (k) { return caches.delete(k); }));
    })
    .then(function () { return self.clients.claim(); })
    .then(function () { return warmExtras(); }));
});

self.addEventListener('message', function (e) {
  if (e.data && e.data.type === 'SKIP_WAITING') self.skipWaiting();
});

function offlineShell() {
  return new Response(
    '<!doctype html><html lang="ar" dir="rtl"><meta charset="utf-8">' +
    '<meta name="viewport" content="width=device-width,initial-scale=1">' +
    '<title>مذاكرة</title><body style="font-family:system-ui;padding:28px;text-align:center">' +
    '<h2>التطبيق لسه بيتجهّز</h2>' +
    '<p>افتح التطبيق أونلاين مرة واحدة عشان ينزل كله على الموبايل، وبعدها هيشتغل من غير نت.</p>' +
    '<p><button onclick="location.reload()" style="padding:12px 20px;font-size:16px">جرّب تاني</button></p>' +
    '</body></html>',
    { status: 200, headers: { 'Content-Type': 'text/html; charset=utf-8' } });
}

// لو الملف مش في الكاش ومفيش نت: نرجّع حاجة آمنة بدل رسالة الخطأ
function degraded(request) {
  var dest = request.destination;
  if (dest === 'script') return new Response('/* offline: not cached */', { status: 200, headers: { 'Content-Type': 'application/javascript' } });
  if (dest === 'style') return new Response('/* offline */', { status: 200, headers: { 'Content-Type': 'text/css' } });
  if (dest === 'image') return new Response('', { status: 204 });
  if (dest === 'audio') return new Response('', { status: 204 });
  return new Response('', { status: 504, statusText: 'offline' });
}

function fromCache(request) {
  return caches.match(request, { ignoreSearch: true }).then(function (hit) {
    if (hit) return hit;
    return caches.match(new URL(request.url).pathname.replace(/^\//, './'), { ignoreSearch: true }).then(function (h2) {
      return h2 || null;
    });
  });
}

self.addEventListener('fetch', function (e) {
  var req = e.request;
  if (req.method !== 'GET') return;
  var url;
  try { url = new URL(req.url); } catch (err) { return; }
  if (url.origin !== self.location.origin) return;

  // فتح التطبيق: نجرب الشبكة بسرعة، ولو اتأخرت أو فشلت نفتح من الكاش فورًا
  if (req.mode === 'navigate') {
    e.respondWith(new Promise(function (resolve) {
      var done = false;
      function useCache() {
        if (done) return;
        done = true;
        caches.match('./index.html', { ignoreSearch: true }).then(function (hit) {
          if (hit) return resolve(hit);
          return caches.match('./').then(function (h2) { resolve(h2 || offlineShell()); });
        }).catch(function () { resolve(offlineShell()); });
      }
      var timer = setTimeout(useCache, 2500);
      fetch(new Request(req, { cache: 'no-cache' })).then(function (res) {
        if (done) return;
        done = true;
        clearTimeout(timer);
        if (res && res.ok) {
          var copy = res.clone();
          caches.open(CACHE).then(function (c) { c.put('./index.html', copy); }).catch(function () {});
        }
        resolve(res);
      }).catch(function () {
        clearTimeout(timer);
        useCache();
      });
    }));
    return;
  }

  // فحص نسخة التطبيق لازم يروح للشبكة عشان يعرف فيه تحديث ولا لأ
  if (url.search.indexOf('vcheck=') !== -1) {
    e.respondWith(fetch(req).catch(function () {
      return caches.match(req, { ignoreSearch: true }).then(function (hit) { return hit || degraded(req); });
    }));
    return;
  }

  // باقي الملفات: من الكاش فورًا، وتحديث في الخلفية لو فيه نت
  e.respondWith(fromCache(req).then(function (hit) {
    if (hit) {
      fetch(req).then(function (res) {
        if (res && res.ok) {
          var copy = res.clone();
          caches.open(CACHE).then(function (c) { c.put(req, copy); }).catch(function () {});
        }
      }).catch(function () {});
      return hit;
    }
    return fetch(req).then(function (res) {
      if (res && res.ok) {
        var copy = res.clone();
        caches.open(CACHE).then(function (c) { c.put(req, copy); }).catch(function () {});
      }
      return res;
    }).catch(function () { return degraded(req); });
  }));
});
