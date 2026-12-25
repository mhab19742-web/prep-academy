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

  function unitMap(g, t, s) {
    try { return (window.UNITS && window.UNITS[g + '|' + (t === 't2' ? 't2' : 't1') + '|' + s]) || {}; } catch (e) { return {}; }
  }
  function unitOrder(lessons, map) {
    var seen = {}, out = [];
    lessons.forEach(function (l) {
      var u = map[l.id];
      if (u && !seen[u]) { seen[u] = 1; out.push(u); }
    });
    return out;
  }

  function render(mount, headerFn, g, t, s, unitIdx) {
    var sb = subjectOf(g, t, s);
    var head = headerFn ? headerFn('ملخص المادة', 'صفحة واحدة · جاهزة للطباعة', '#/' + g + '/' + (t || 't1') + '/' + s) : '';
    if (!sb) {
      mount.innerHTML = head + '<div class="wrap"><div class="empty">المحتوى بيتجهز حالًا.</div></div>';
      return;
    }
    var lessons = (sb.lessons || []).map(function (l0) {
      return (window.ADMIN && window.ADMIN.apply) ? window.ADMIN.apply(g, s, l0) : l0;
    });
    var umap = unitMap(g, t, s);
    var uorder = unitOrder(lessons, umap);
    var isUnit = (unitIdx !== undefined && unitIdx !== null && unitIdx !== '' && uorder.length > 0);
    var unitName = isUnit ? uorder[+unitIdx] : '';
    if (isUnit) lessons = lessons.filter(function (l) { return umap[l.id] === unitName; });
    var shown = isUnit ? 5 : 2;
    var blocks = lessons.map(function (l, i) {
      var keys = (l.keys || []).slice(0, 2).map(function (k) { return '<li>' + esc(cut(k, 95)) + '</li>'; }).join('');
      var gist = (isUnit && l.explain && l.explain[0]) ? ('<div class="osum-gist">' + esc(cut(l.explain[0], 150)) + '</div>') : '';
      return '<div class="osum-item"><div class="osum-h"><span class="osum-n">' + (i + 1) + '</span>' + esc(l.title) + '</div>' +
        gist + (keys ? '<ul>' + keys + '</ul>' : '') + '</div>';
    }).join('');

    var chips = '';
    if (!isUnit && uorder.length) {
      chips = '<div class="osum-units"><div class="meta" style="margin-bottom:8px">ملخص لكل وحدة على ورقة لوحدها:</div><div style="display:flex;gap:8px;flex-wrap:wrap">' +
        uorder.map(function (u, i) {
          return '<a class="ltool" href="#/sum/' + g + '/' + (t || 't1') + '/' + s + '/u/' + i + '">' + esc(u) + '</a>';
        }).join('') + '</div></div>';
    }
    var body = '<div class="wrap">' + chips +
      '<div class="osum-tools"><button class="ltool printbtn" id="osumprint" type="button">🖨 اطبع الملخص / احفظ PDF</button>' +
      '<a class="btn ghost" href="' + (isUnit ? ('#/sum/' + g + '/' + (t || 't1') + '/' + s) : ('#/' + g + '/' + (t || 't1') + '/' + s)) + '">' + (isUnit ? 'ملخص المادة كله' : 'رجوع للمادة') + '</a></div>' +
      '<div class="osum">' +
      '<div class="osum-top">الجمهورية العربية المصرية — وزارة التربية والتعليم</div>' +
      '<div class="osum-title">' + (isUnit ? ('ملخص ' + esc(unitName) + ' — ' + esc(sb.name)) : ('ملخص ' + esc(sb.name) + ' — ' + esc(GRADES[g] || ''))) + ' · ' + esc(TERMS[t] || TERMS.t1) + '</div>' +
      '<div class="osum-row"><span>اسم الطالب: ....................................</span><span>التاريخ: ....../....../..........</span></div>' +
      '<div class="osum-count">' + lessons.length + ' درس · أهم ' + shown + ' نقطة لكل درس' + (isUnit ? '' : (' · ' + (uorder.length === 2 ? 'وحدتين' : uorder.length + ' وحدات'))) + '</div>' +
      '<div class="osum-grid">' + blocks + '</div>' +
      '<div class="osum-foot">' + (isUnit ? ('ملخص وحدة واحدة (' + esc(unitName) + ') — ' + lessons.length + ' درس. ') : '') + 'ملخص سريع للمراجعة — التفاصيل الكاملة والكويزات في التطبيق.</div>' +
      '</div></div>';
    mount.innerHTML = head + body;

    var pb = mount.querySelector('#osumprint');
    if (pb) pb.onclick = function () {
      try { window.print(); } catch (e) {}
    };
  }

  window.SUM = { render: render };
})();
