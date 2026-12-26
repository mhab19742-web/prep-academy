/* تقرير ولي الأمر — ملخص مقروء لكل مادة: المستوى، نقاط القوة، الموضوعات الضعيفة، والنشاط.
   كله من السجل المحلي، وممكن يتنسخ كنص أو يتطبع/يتحفظ PDF. */
(function () {
  var PKEY = 'mzakra-prep-progress-v1';
  var DKEY = 'mzakra-prep-v1';
  var NAME_KEY = 'mzakra-prep-student-name';
  var GRADES = { g1: 'الصف الأول الإعدادي', g2: 'الصف الثاني الإعدادي', g3: 'الصف الثالث الإعدادي' };
  var SUBJ = { ar: 'اللغة العربية', en: 'English', st: 'الدراسات الاجتماعية', sc: 'العلوم', ma: 'الرياضيات' };
  var TERM = { t1: 'الترم الأول', t2: 'الترم الثاني' };

  function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'); }
  function load(k, def) { try { return JSON.parse(localStorage.getItem(k) || 'null') || def; } catch (e) { return def; } }
  function doneMap() { return load(DKEY, {}).done || {}; }
  function dayKey(ts) {
    var d = ts ? new Date(ts) : new Date();
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  }
  function fmtDate(ts) {
    try { return new Date(ts).toLocaleDateString('ar-EG', { day: 'numeric', month: 'long' }); } catch (e) { return dayKey(ts); }
  }
  function subjOf(g, t, s) {
    var d = window.DATA && window.DATA[g];
    if (!d) return null;
    var m = (t === 't2') ? (d.t2 || {}) : (d.subjects || {});
    return m[s] || null;
  }
  function level(p) {
    if (p === null) return { label: 'لسه مفيش نتايج', color: '#a1a1aa' };
    if (p >= 85) return { label: 'ممتاز', color: '#22c55e' };
    if (p >= 70) return { label: 'جيد جدًا', color: '#84cc16' };
    if (p >= 50) return { label: 'جيد', color: '#eab308' };
    return { label: 'محتاج دعم', color: '#ef4444' };
  }

  var lastHeader = null;
  function myGrade() { try { return (window.MYGRADE && window.MYGRADE.get) ? window.MYGRADE.get() : 'g2'; } catch (e) { return 'g2'; } }

  function build(scope) {
    var mine = myGrade();
    var onlyMine = (scope !== 'all');
    var d = load(PKEY, { results: [], days: {} });
    var dm = doneMap();
    var results = (d.results || []).slice().filter(function (r) { return !onlyMine || !r.g || r.g === mine; });
    var weak = (window.PROG && window.PROG.weakList) ? window.PROG.weakList() : [];
    var per = {};
    results.forEach(function (r) {
      if (!r.s || r.s === 'full' || r.s === 'drill' || r.s === 'sync') return;
      var k = r.g + '|' + r.s + '|' + r.t;
      per[k] = per[k] || { g: r.g, s: r.s, t: r.t, scores: [], best: null, last: 0, count: 0 };
      if (r.total) {
        var p = Math.round(r.score / r.total * 100);
        per[k].scores.push(p);
        if (per[k].best === null || p > per[k].best) per[k].best = p;
      }
      per[k].count++;
      if ((r.ts || 0) > per[k].last) per[k].last = r.ts || 0;
    });
    Object.keys(per).forEach(function (k) {
      var x = per[k];
      var sum = x.scores.reduce(function (a, b) { return a + b; }, 0);
      x.avg = x.scores.length ? Math.round(sum / x.scores.length) : null;
      var sb = subjOf(x.g, x.t, x.s);
      x.totalLessons = sb && sb.lessons ? sb.lessons.length : 0;
      x.doneLessons = 0;
      if (sb && sb.lessons) sb.lessons.forEach(function (l) { if (dm[x.g + '/' + x.s + '/' + l.id]) x.doneLessons++; });
      x.weakTopics = weak.filter(function (w) { return w.g === x.g && w.s === x.s && w.t === x.t && w.topic; })
        .sort(function (a, b) { return b.wrong - a.wrong; }).slice(0, 3)
        .map(function (w) { return { topic: w.topic, wrong: w.wrong }; });
      x.level = level(x.avg);
    });
    var days = d.days || {};
    var activeDays = Object.keys(days).filter(function (k) {
      return (new Date().getTime() - new Date(k).getTime()) < 14 * 86400000;
    }).length;
    var graded = results.filter(function (r) { return r.total > 0; });
    var sum = 0;
    graded.forEach(function (r) { sum += Math.round(r.score / r.total * 100); });
    return {
      rows: Object.keys(per).map(function (k) { return per[k]; }).sort(function (a, b) { return (b.avg || 0) - (a.avg || 0); }),
      overall: (graded.length && onlyMine) ? Math.round(sum / graded.length) : null,
      mixed: !onlyMine,
      exams: results.filter(function (r) { return r.kind === 'exam'; }).length,
      quizzes: results.filter(function (r) { return r.kind === 'quiz'; }).length,
      drills: results.filter(function (r) { return r.kind === 'drill'; }).length,
      studied: Object.keys(dm).length,
      streak: (function () {
        var n = 0, cur = new Date();
        for (var i = 0; i < 400; i++) {
          var k = dayKey(cur.getTime());
          if (days[k]) { n++; cur.setDate(cur.getDate() - 1); }
          else if (i === 0) { cur.setDate(cur.getDate() - 1); }
          else break;
        }
        return n;
      })(),
      activeDays: activeDays,
      lastActivity: results.length ? Math.max.apply(null, results.map(function (r) { return r.ts || 0; })) : 0
    };
  }

  function asText(name, rep) {
    var L = [];
    L.push('تقرير ولي الأمر — مهاب الجوكر الاكبر');
    if (name) L.push('الطالب: ' + name);
    L.push('التاريخ: ' + fmtDate(Date.now()));
    L.push('');
    L.push('الإجمالي: ' + (rep.overall === null ? 'لسه مفيش نتايج' : rep.overall + '% — ' + level(rep.overall).label));
    L.push('امتحانات: ' + rep.exams + ' · كويزات: ' + rep.quizzes + ' · تدريبات: ' + rep.drills + ' · دروس اتذاكرت: ' + rep.studied);
    L.push('أيام نشاط في آخر أسبوعين: ' + rep.activeDays + ' · سلسلة أيام: ' + rep.streak);
    L.push('');
    rep.rows.forEach(function (x) {
      L.push('— ' + (SUBJ[x.s] || x.s) + ' · ' + (GRADES[x.g] || x.g) + ' · ' + (TERM[x.t] || x.t));
      L.push('   المستوى: ' + x.level.label + (x.avg === null ? '' : ' · متوسط ' + x.avg + '%') + (x.best === null ? '' : ' · أحسن ' + x.best + '%'));
      L.push('   الدروس: ' + x.doneLessons + ' من ' + x.totalLessons + ' · نتايج: ' + x.count + (x.last ? ' · آخر نشاط ' + fmtDate(x.last) : ''));
      if (x.weakTopics.length) L.push('   محتاج مراجعة: ' + x.weakTopics.map(function (w) { return w.topic; }).join(' · '));
    });
    L.push('');
    L.push('التقرير مبني على النتايج المحفوظة في التطبيق على الجهاز ده.');
    return L.join('\n');
  }

  function render(mount, headerFn) {
    var name = '';
    try { name = localStorage.getItem(NAME_KEY) || ''; } catch (e) {}
    var scope = mount.getAttribute('data-scope') || 'mine';
    var rep = build(scope);
    var mineG = myGrade();
    var GR = { g1: 'الصف الأول الإعدادي', g2: 'الصف الثاني الإعدادي', g3: 'الصف الثالث الإعدادي' };
    var scopeBar = '<div class="card" style="margin-bottom:12px"><label style="display:flex;gap:10px;align-items:center;flex-wrap:wrap;font-weight:700">الصف' +
      '<select id="rp-scope" class="essay" style="max-width:260px">' +
      '<option value="mine"' + (scope !== 'all' ? ' selected' : '') + '>' + GR[mineG] + ' (صفّي)</option>' +
      '<option value="all"' + (scope === 'all' ? ' selected' : '') + '>كل الصفوف</option></select>' +
      '<span class="meta">التقرير بيحسب لكل مادة لوحدها — مفيش متوسط بين صفوف مختلفة.</span></label></div>';
    if (headerFn) lastHeader = headerFn;
    var head = headerFn ? headerFn('تقرير ولي الأمر', 'مستوى الطالب في كل مادة', '#/me') : '';
    var body = '<div class="wrap"><div class="printhead">تقرير ولي الأمر — مهاب الجوكر الاكبر' + (name ? ' · ' + esc(name) : '') + ' · ' + fmtDate(Date.now()) + '</div>' +
      '<h1 class="page">تقرير ولي الأمر</h1>' +
      '<p class="sub">ملخص مقروء لمستوى الطالب: المستوى في كل مادة، الدروس اللي خلصها، والموضوعات اللي محتاجة مراجعة — تقدر تنسخه نص أو تطبعه PDF.</p>' +
      '<div class="card"><label style="display:flex;gap:10px;align-items:center;flex-wrap:wrap;font-weight:700">اسم الطالب' +
      '<input id="rp-name" value="' + esc(name) + '" placeholder="اكتب الاسم (اختياري)" style="flex:1;min-width:200px;background:#141417;color:#f4f4f5;border:1px solid #2a2a30;border-radius:10px;padding:10px;font-family:inherit"></label>' +
      '<div style="display:flex;gap:10px;flex-wrap:wrap;margin-top:12px">' +
      '<button class="btn" id="rp-copy" style="width:auto;padding:10px 18px">📋 انسخ التقرير كنص</button>' +
      '<button class="ltool" id="rp-print">🖨 اطبع / احفظ PDF</button>' +
      '<a class="ltool" href="#/drill">🎯 درّبني على الغلطات</a></div>' +
      '<div class="note" id="rp-note" hidden></div></div>' + scopeBar;

    if (!rep.rows.length) {
      body += '<div class="empty">لسه مفيش نتايج محفوظة. أول ما يحل امتحان أو كويز، التقرير هيتكوّن لوحده.</div></div>';
      mount.innerHTML = head + body;
      wire(mount);
      return;
    }

    body += '<div class="grid two">' +
      '<div class="card"><div class="meta">المستوى العام</div>' +
      '<h3 style="font-size:26px;margin:6px 0;color:' + level(rep.overall).color + '">' + (rep.overall === null ? '—' : rep.overall + '%') + '</h3>' +
      '<div class="meta">' + (rep.mixed ? 'مفيش مستوى عام واحد عبر صفوف مختلفة — شوف كل مادة لوحدها تحت' : (level(rep.overall).label + ' · ' + rep.exams + ' امتحان · ' + rep.quizzes + ' كويز · ' + rep.drills + ' تدريب')) + '</div></div>' +
      '<div class="card"><div class="meta">النشاط</div>' +
      '<h3 style="font-size:26px;margin:6px 0">' + rep.activeDays + ' يوم</h3>' +
      '<div class="meta">في آخر أسبوعين · سلسلة ' + rep.streak + ' يوم · ' + rep.studied + ' درس اتذاكر' + (rep.lastActivity ? ' · آخر نشاط ' + fmtDate(rep.lastActivity) : '') + '</div></div>' +
      '</div>';

    body += '<h2 class="sec">📚 التفصيل لكل مادة</h2>';
    rep.rows.forEach(function (x) {
      body += '<div class="card" style="margin-bottom:10px">' +
        '<div style="display:flex;justify-content:space-between;gap:10px;flex-wrap:wrap;align-items:center">' +
        '<b style="font-size:16.5px">' + esc(SUBJ[x.s] || x.s) + ' · ' + esc(GRADES[x.g] || x.g) + ' · ' + esc(TERM[x.t] || x.t) + '</b>' +
        '<span class="badge" style="border-color:' + x.level.color + ';color:' + x.level.color + '">' + x.level.label + (x.avg === null ? '' : ' · ' + x.avg + '%') + '</span></div>' +
        '<div class="meta" style="margin-top:8px">أحسن نتيجة: ' + (x.best === null ? '—' : x.best + '%') + ' · الدروس: ' + x.doneLessons + ' من ' + x.totalLessons + ' · نتايج: ' + x.count + '</div>' +
        (x.weakTopics.length ? '<div class="meta" style="margin-top:6px">⚠️ محتاج مراجعة: ' + x.weakTopics.map(function (w) { return esc(w.topic) + ' (' + w.wrong + ')'; }).join(' · ') + '</div>'
          : '<div class="meta" style="margin-top:6px">✅ مفيش موضوعات ضعيفة مسجّلة</div>') +
        '</div>';
    });
    body += '<div class="note">التقرير مبني على النتايج المحفوظة على الجهاز ده. لو الطالب حل على جهاز تاني، انقل التقدم بكود النقل من «سجلي» الأول عشان التقرير يبقى كامل.</div>' +
      '<div style="display:flex;gap:10px;flex-wrap:wrap;margin-top:14px"><a class="btn ghost" href="#/me">سجلي</a><a class="btn ghost" href="#/">الرئيسية</a></div></div>';
    mount.innerHTML = head + body;
    wire(mount);
  }

  function wire(mount) {
    var sc = mount.querySelector('#rp-scope');
    if (sc) sc.onchange = function () {
      mount.setAttribute('data-scope', this.value);
      render(mount, lastHeader);
    };
    var n = mount.querySelector('#rp-name');
    if (n) n.onchange = function () { try { localStorage.setItem(NAME_KEY, n.value.trim()); } catch (e) {} };
    var c = mount.querySelector('#rp-copy');
    if (c) c.onclick = function () {
      var nm = (mount.querySelector('#rp-name') || {}).value || '';
      var txt = asText(nm.trim(), build(scope));
      var note = mount.querySelector('#rp-note');
      var done = function (ok) {
        if (!note) return;
        note.hidden = false;
        note.textContent = ok ? 'التقرير اتنسخ ✅ الصقه في واتساب أو أي حاجة.' : 'المتصفح منع النسخ — اختار النص من تحت وانسخه بإيدك.';
        if (!ok && n) n.value = nm;
      };
      if (navigator.share) {
        try { navigator.share({ title: 'تقرير ولي الأمر', text: txt }).then(function () { done(true); }).catch(function () {}); return; } catch (e) {}
      }
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(txt).then(function () { done(true); }).catch(function () { fallback(txt, done); });
      } else fallback(txt, done);
    };
    var p = mount.querySelector('#rp-print');
    if (p) p.onclick = function () { try { window.print(); } catch (e) {} };
    function fallback(txt, done) {
      try {
        var ta = document.createElement('textarea');
        ta.value = txt;
        ta.style.cssText = 'position:fixed;opacity:0;top:0;left:0';
        document.body.appendChild(ta);
        ta.select();
        var ok = document.execCommand('copy');
        ta.remove();
        done(!!ok);
      } catch (e) { done(false); }
    }
  }

  window.REPORT = { render: render, build: build, asText: asText };
})();
