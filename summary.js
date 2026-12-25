/* ملخص المادة في صفحة واحدة — كل درس وعنوانه وأهم نقط فيه، جاهز للطباعة على ورقة A4. */
(function () {
  var TERMS = { t1: 'الترم الأول', t2: 'الترم الثاني' };
  var GRADES = { g1: 'الصف الأول الإعدادي', g2: 'الصف الثاني الإعدادي', g3: 'الصف الثالث الإعدادي' };

  function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
  function cut(s, n) {
    var t = String(s || '').replace(/\s+/g, ' ').trim();
    return t.length > n ? t.slice(0, n - 1) + '…' : t;
  }

  function subjectOf(g, t, s) {
    var d = window.DATA && window.DATA[g];
    if (!d) return null;
    if (t === 't2') return (d.t2 && d.t2[s]) || null;
    return (d.subjects && d.subjects[s]) || null;
  }

  function render(mount, headerFn, g, t, s) {
    var sb = subjectOf(g, t, s);
    var head = headerFn ? headerFn('ملخص المادة', 'صفحة واحدة · جاهزة للطباعة', '#/' + g + '/' + (t || 't1') + '/' + s) : '';
    if (!sb) {
      mount.innerHTML = head + '<div class="wrap"><div class="empty">المحتوى بيتجهز حالًا.</div></div>';
      return;
    }
    var lessons = (sb.lessons || []).map(function (l0) {
      return (window.ADMIN && window.ADMIN.apply) ? window.ADMIN.apply(g, s, l0) : l0;
    });
    var blocks = lessons.map(function (l, i) {
      var keys = (l.keys || []).slice(0, 3).map(function (k) { return '<li>' + esc(cut(k, 110)) + '</li>'; }).join('');
      return '<div class="osum-item"><div class="osum-h"><span class="osum-n">' + (i + 1) + '</span>' + esc(l.title) + '</div>' +
        (keys ? '<ul>' + keys + '</ul>' : '') + '</div>';
    }).join('');

    var body = '<div class="wrap">' +
      '<div class="osum-tools"><button class="ltool printbtn" id="osumprint" type="button">🖨 اطبع الملخص / احفظ PDF</button>' +
      '<a class="btn ghost" href="#/' + g + '/' + (t || 't1') + '/' + s + '">رجوع للمادة</a></div>' +
      '<div class="osum">' +
      '<div class="osum-top">الجمهورية العربية المصرية — وزارة التربية والتعليم</div>' +
      '<div class="osum-title">ملخص ' + esc(sb.name) + ' — ' + esc(GRADES[g] || '') + ' · ' + esc(TERMS[t] || TERMS.t1) + '</div>' +
      '<div class="osum-row"><span>اسم الطالب: ....................................</span><span>التاريخ: ....../....../..........</span></div>' +
      '<div class="osum-count">' + lessons.length + ' درس · ' + lessons.reduce(function (n, l) { return n + (l.keys ? l.keys.length : 0); }, 0) + ' نقطة أساسية</div>' +
      '<div class="osum-grid">' + blocks + '</div>' +
      '<div class="osum-foot">ملخص سريع للمراجعة — التفاصيل الكاملة والكويزات في التطبيق.</div>' +
      '</div></div>';
    mount.innerHTML = head + body;

    var pb = mount.querySelector('#osumprint');
    if (pb) pb.onclick = function () {
      try { window.print(); } catch (e) {}
    };
  }

  window.SUM = { render: render };
})();
