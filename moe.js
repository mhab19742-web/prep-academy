/* نماذج وزارة التربية والتعليم الاسترشادية (الترم الأول) — moe.js
   الصور محفوظة في الريبو كنص base64: moe/<id>-p<k>.b64 (صفحة لكل ملف). */
(function () {
  function esc(s) { return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }

  var MODELS = [
    { id: 'g1-m1', g: 'g1', n: 1, lang: 'ar', pages: 3 },
    { id: 'g1-m2', g: 'g1', n: 2, lang: 'ar', pages: 3 },
    { id: 'g1-m3', g: 'g1', n: 3, lang: 'ar', pages: 3 },
    { id: 'g1-en-m1', g: 'g1', n: 1, lang: 'en', pages: 1 },
    { id: 'g1-en-m2', g: 'g1', n: 2, lang: 'en', pages: 1 },
    { id: 'g1-en-m3', g: 'g1', n: 3, lang: 'en', pages: 1 },
    { id: 'g2-m1', g: 'g2', n: 1, lang: 'ar', pages: 3 },
    { id: 'g2-m2', g: 'g2', n: 2, lang: 'ar', pages: 3 },
    { id: 'g2-m3', g: 'g2', n: 3, lang: 'ar', pages: 3 },
    { id: 'g2-en-m1', g: 'g2', n: 1, lang: 'en', pages: 2 },
    { id: 'g2-en-m2', g: 'g2', n: 2, lang: 'en', pages: 2 },
    { id: 'g2-en-m3', g: 'g2', n: 3, lang: 'en', pages: 2 }
  ];
  var GRADES = { g1: 'الصف الأول الإعدادي', g2: 'الصف الثاني الإعدادي', g3: 'الصف الثالث الإعدادي' };
  var ARNUM = ['', 'الأول', 'الثاني', 'الثالث'];

  function label(m) {
    return 'نموذج استرشادي ' + ARNUM[m.n] + (m.lang === 'en' ? ' — علوم ورياضيات لغات' : '');
  }

  function find(id) {
    for (var i = 0; i < MODELS.length; i++) if (MODELS[i].id === id) return MODELS[i];
    return null;
  }

  function b64ToUrl(b64, cb) {
    try {
      var raw = atob(String(b64).replace(/\s+/g, ''));
      var u = new Uint8Array(raw.length);
      for (var i = 0; i < raw.length; i++) u[i] = raw.charCodeAt(i);
      cb(URL.createObjectURL(new Blob([u], { type: 'image/jpeg' })));
    } catch (e) { cb(null); }
  }

  function loadPage(id, k, cb) {
    fetch('moe/' + id + '-p-' + k + '.b64', { cache: 'force-cache' }).then(function (r) {
      if (!r.ok) throw new Error('no-page');
      return r.text();
    }).then(function (t) { b64ToUrl(t, cb); }).catch(function () { cb(null); });
  }

  function renderList(mount, header) {
    var mine = (window.MYGRADE && window.MYGRADE.get) ? window.MYGRADE.get() : 'g2';
    var order = ['g1', 'g2', 'g3'];
    if (order.indexOf(mine) > -1) { order.splice(order.indexOf(mine), 1); order.unshift(mine); }
    var h = '<div class="wrap"><span class="pill">وزارة التربية والتعليم</span>' +
      '<h1 class="page">نماذج الوزارة الاسترشادية</h1>' +
      '<div class="note">دي النماذج الرسمية اللي الوزارة نشرتها على موقعها (moe.gov.eg) للترم الأول، زي ما هي بالحرف — من غير إجابات نموذجية، لأن الوزارة ناشرتها كده. الورقة بتفتح زي ما هي وبتتطبع.</div>';
    order.forEach(function (g) {
      var items = MODELS.filter(function (m) { return m.g === g; });
      if (!items.length) return;
      h += '<h2 class="sec">' + esc(GRADES[g]) + (g === mine ? ' (صفك)' : '') + '</h2>';
      items.forEach(function (m) {
        h += '<a class="moecard" href="#/moe/' + m.id + '">' +
          '<span class="moenum">' + ARNUM[m.n] + '</span>' +
          '<span class="moetxt"><b>' + esc(label(m)) + '</b>' +
          '<small>نموذج استرشادي — وزارة التربية والتعليم · الترم الأول · ' + m.pages + ' صفحة</small></span>' +
          '<span class="moechev">‹</span></a>';
      });
    });
    h += '</div>';
    mount.innerHTML = header('نماذج الوزارة', 'نماذج الوزارة الاسترشادية', '#/') + h;
  }

  function renderPaper(mount, header, id) {
    var m = find(id);
    if (!m) {
      mount.innerHTML = header('نماذج الوزارة', '', '#/moe') + '<div class="wrap"><div class="empty">النموذج مش موجود.</div></div>';
      return;
    }
    var h = '<div class="wrap"><span class="pill">' + esc(GRADES[m.g]) + ' · الترم الأول</span>' +
      '<h1 class="page">' + esc(label(m)) + '</h1>' +
      '<div class="note">نموذج استرشادي — وزارة التربية والتعليم · من غير إجابة نموذجية (زي ما الوزارة نشرته).</div>' +
      '<div class="lbtns"><button class="btn" id="moeprint">اطبع النموذج</button>' +
      '<a class="btn ghost" href="#/moe">كل النماذج</a></div>' +
      '<div class="moepages">';
    for (var k = 1; k <= m.pages; k++) {
      h += '<div class="moepage" data-k="' + k + '"><div class="moeload">جاري تحميل الصفحة ' + k + '…</div></div>';
    }
    h += '</div></div>';
    mount.innerHTML = header('نماذج الوزارة', label(m), '#/moe') + h;

    var pr = mount.querySelector('#moeprint');
    if (pr) pr.onclick = function () { window.print(); };

    Array.prototype.forEach.call(mount.querySelectorAll('.moepage'), function (box) {
      var k = +box.getAttribute('data-k');
      loadPage(m.id, k, function (url) {
        if (!url) { box.innerHTML = '<div class="moeload">الصفحة دي مش موجودة.</div>'; return; }
        box.innerHTML = '<img src="' + url + '" alt="' + esc(label(m) + ' — صفحة ' + k) + '">';
      });
    });
  }

  function render(mount, header, p) {
    if (p && p[1]) renderPaper(mount, header, p[1]);
    else renderList(mount, header);
  }

  window.MOE = { render: render, list: MODELS };
})();
