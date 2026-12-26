/* سجلي — حفظ نتايج الامتحانات والكويزات والإحصائيات على الجهاز */
(function () {
  var KEY = 'mzakra-prep-progress-v1';
  var DONE_KEY = 'mzakra-prep-v1';
  var GRADES = { g1: 'الصف الأول الإعدادي', g2: 'الصف الثاني الإعدادي', g3: 'الصف الثالث الإعدادي' };
  var SUBJ = { ar: 'اللغة العربية', en: 'English', st: 'الدراسات الاجتماعية', sc: 'العلوم', ma: 'الرياضيات', full: 'امتحان شامل', drill: 'تدريب على أخطائك' };
  var TERM = { t1: 'الترم الأول', t2: 'الترم الثاني' };
  var KIND = { exam: 'امتحان', quiz: 'كويز', study: 'مذاكرة', drill: 'تدريب' };

  function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'); }
  function load() {
    var d = {};
    try { d = JSON.parse(localStorage.getItem(KEY) || '{}') || {}; } catch (e) { d = {}; }
    if (!Array.isArray(d.results)) d.results = [];
    if (!d.days || typeof d.days !== 'object') d.days = {};
    return d;
  }
  function save(d) { try { localStorage.setItem(KEY, JSON.stringify(d)); } catch (e) {} }
  function dayKey(ts) {
    var x = new Date(ts);
    return x.getFullYear() + '-' + String(x.getMonth() + 1).padStart(2, '0') + '-' + String(x.getDate()).padStart(2, '0');
  }
  function touch(ts) {
    var d = load(); d.days[dayKey(ts || Date.now())] = 1; save(d);
  }
  function record(rec) {
    var d = load();
    var r = { ts: Date.now(), kind: 'exam' };
    for (var k in rec) if (rec.hasOwnProperty(k)) r[k] = rec[k];
    if (!r.ts) r.ts = Date.now();
    d.results.push(r);
    if (d.results.length > 500) d.results = d.results.slice(-500);
    d.days[dayKey(r.ts)] = 1;
    save(d);
    return r;
  }
  function best(g, s, t, pid) {
    var d = load(), b = null;
    d.results.forEach(function (r) {
      if (r.kind !== 'exam' || r.pid !== pid || r.g !== g || r.s !== s || r.t !== t) return;
      if (!b || r.score > b.score) b = r;
    });
    return b;
  }
  function doneMap() {
    try { return (JSON.parse(localStorage.getItem(DONE_KEY) || '{}') || {}).done || {}; } catch (e) { return {}; }
  }
  function subjOf(g, s, t) {
    var d = window.DATA && window.DATA[g];
    if (!d) return null;
    if (t === 't2') { var m = d.t2 || {}; return m[s] || null; }
    return d.subjects ? d.subjects[s] || null : null;
  }
  function lessonsTotal(g, s, t) {
    var sb = subjOf(g, s, t);
    return sb && sb.lessons ? sb.lessons.length : 0;
  }
  function lessonsDone(g, s, t) {
    var dm = doneMap(), n = 0;
    var sb = subjOf(g, s, t);
    if (!sb || !sb.lessons) return 0;
    sb.lessons.forEach(function (l) { if (dm[g + '/' + s + '/' + l.id]) n++; });
    return n;
  }
  function pct(score, total) { return total ? Math.round(score / total * 100) : 0; }
  function fmtDate(ts) {
    try {
      return new Date(ts).toLocaleDateString('ar-EG', { day: 'numeric', month: 'long', year: 'numeric' });
    } catch (e) { return new Date(ts).toLocaleDateString(); }
  }
  function fmtClock(sec) {
    sec = Math.max(0, Math.round(sec || 0));
    var m = Math.floor(sec / 60), s2 = sec % 60;
    return m + ' د ' + (s2 < 10 ? '0' : '') + s2 + ' ث';
  }
  function stats() {
    var d = load();
    var exams = d.results.filter(function (r) { return r.kind === 'exam'; });
    var quizzes = d.results.filter(function (r) { return r.kind === 'quiz'; });
    var graded = d.results.filter(function (r) { return r.total > 0; });
    var sum = 0, bestPct = null;
    graded.forEach(function (r) { var p = pct(r.score, r.total); sum += p; if (bestPct === null || p > bestPct.p) bestPct = { p: p, r: r }; });
    var avg = graded.length ? Math.round(sum / graded.length) : null;
    var dm = doneMap(), studied = Object.keys(dm).length;
    // سلسلة الأيام
    var days = d.days || {};
    var streak = 0, cur = new Date();
    for (var i = 0; i < 400; i++) {
      var k = dayKey(cur.getTime());
      if (days[k]) { streak++; cur.setDate(cur.getDate() - 1); }
      else if (i === 0) { cur.setDate(cur.getDate() - 1); }
      else break;
    }
    return { results: d.results, exams: exams, quizzes: quizzes, graded: graded, avg: avg, best: bestPct, studied: studied, streak: streak };
  }

  /* ===== تحليل الغلطات: موضوعات ضعيفة + أسئلة غلطها ===== */
  function weakList() {
    var d = load();
    var by = {};
    d.results.forEach(function (r) {
      (r.wrong || []).forEach(function (w) {
        var k = [r.g, r.s, r.t, w.topic || ''].join('|');
        if (!by[k]) by[k] = { g: r.g, s: r.s, t: r.t, topic: w.topic || '', wrong: 0, low: 0, texts: [] };
        by[k].wrong++;
        if (w.q) by[k].texts.push(String(w.q));
      });
      if (r.total && r.s && r.s !== 'full' && r.s !== 'drill' && r.s !== 'sync') {
        var p = r.score / r.total;
        if (p < 0.6) {
          var k2 = [r.g, r.s, r.t, ''].join('|');
          if (!by[k2]) by[k2] = { g: r.g, s: r.s, t: r.t, topic: '', wrong: 0, low: 0, texts: [] };
          by[k2].low++;
        }
      }
    });
    return Object.keys(by).map(function (k) { return by[k]; })
      .filter(function (w) { return (w.wrong + w.low) > 0; })
      .sort(function (a, b) { return (b.wrong * 2 + b.low) - (a.wrong * 2 + a.low); });
  }

  /* ===== صفحة سجلي ===== */
  var lastHeadFn = null;
  function myGradeNow() { try { return (window.MYGRADE && window.MYGRADE.get) ? window.MYGRADE.get() : 'g2'; } catch (e) { return 'g2'; } }

  function renderHistory(mount, headerFn) {
    if (headerFn) lastHeadFn = headerFn;
    var scope = mount.getAttribute('data-scope') || 'mine';
    var more = mount.getAttribute('data-more') === '1';
    var mine = myGradeNow();
    var head_ = headerFn ? headerFn('سجلي', 'نتايجك وتقدمك · محفوظة على جهازك', '#/') : pageHead();
    var st = stats();
    var d = load();
    var head = '<div class="wrap"><h1 class="page">سجلي</h1>' +
      '<p class="sub">كل امتحان وكويز حليته محفوظ على الجهاز — من غير حساب ومن غير سيرفر.</p>';

    if (!st.results.length && !st.studied) {
      mount.innerHTML = head_ + head +
        '<div class="empty">لسه مفيش حاجة محفوظة. حل امتحان أو كويز، أو علّم درس كمذاكرة، وهتلاقي هنا درجاتك وتقدمك.<br><br>' +
        'لو كنت بتحل قبل كده ومش لاقي حاجة، يبقى المتصفح مسح التخزين — مفيش داتا قديمة ممكن نرجّعها، وده الوضع الحقيقي مش عطل.</div>' +
        '<div style="display:flex;gap:10px;flex-wrap:wrap;margin-top:14px">' +
        '<a class="btn" href="#/g2/t2">ابدأ من المواد</a>' +
        '<a class="btn ghost" href="#/sync">↔️ عندك تقدم على جهاز تاني؟</a>' +
        '<a class="btn ghost" href="#/challenge">تحدي صاحبك</a></div></div>';
      return;
    }

    var statCard = function (label, value, meta) {
      return '<div class="card"><div class="meta">' + esc(label) + '</div>' +
        '<h3 style="font-size:26px;margin:6px 0">' + value + '</h3>' +
        '<div class="meta">' + esc(meta || '') + '</div></div>';
    };
    var GRN = { g1: 'الصف الأول الإعدادي', g2: 'الصف الثاني الإعدادي', g3: 'الصف الثالث الإعدادي' };
    var scopeBar = '<div class="card" style="margin-bottom:12px"><label style="display:flex;gap:10px;align-items:center;flex-wrap:wrap;font-weight:700">الصف' +
      '<select id="ph-scope" class="essay" style="max-width:260px">' +
      '<option value="mine"' + (scope !== 'all' ? ' selected' : '') + '>' + GRN[mine] + ' (صفّي)</option>' +
      '<option value="all"' + (scope === 'all' ? ' selected' : '') + '>كل الصفوف</option></select>' +
      '<span class="meta">الافتراضي صفّك — اختار «كل الصفوف» لو عايز تشوف كل حاجة.</span></label></div>';
    var body = head + scopeBar +
      '<div class="grid two">' +
      statCard('متوسط الدرجات', st.avg === null ? '—' : st.avg + '%', st.graded.length + ' نتيجة محفوظة') +
      statCard('أحسن نتيجة', st.best ? st.best.p + '%' : '—', st.best ? (st.best.r.title || '') : 'لسه مفيش') +
      statCard('امتحانات حليتها', String(st.exams.length), st.quizzes.length + ' كويز كمان') +
      statCard('دروس اتذاكرت', String(st.studied), 'معلّمة في كل الصفوف') +
      '</div>' +
      '<div class="grid two">' +
      statCard('سلسلة الأيام', st.streak + (st.streak === 1 ? ' يوم' : ' أيام'), 'أيام ورا بعض فيها نشاط') +
      statCard('إجمالي النتايج', String(st.results.length), 'امتحان + كويز') +
      '</div>';

    /* أحسن نتيجة لكل مادة + شريط تقدم */
    var rows = '';
    var gradeList = (scope === 'all') ? ['g1', 'g2', 'g3'] : [mine];
    gradeList.forEach(function (g) {
      ['t1', 't2'].forEach(function (t) {
        ['ar', 'en', 'st', 'sc', 'ma'].forEach(function (s) {
          var tot = lessonsTotal(g, s, t);
          if (!tot) return;
          var dn = lessonsDone(g, s, t);
          var bestHere = null, n = 0;
          d.results.forEach(function (r) {
            if (r.g !== g || r.s !== s || r.t !== t || !r.total) return;
            n++;
            var p = pct(r.score, r.total);
            if (!bestHere || p > bestHere) bestHere = p;
          });
          if (!dn && !n) return;
          var pctDone = Math.round(dn / tot * 100);
          rows += '<div class="card" style="margin-bottom:10px">' +
            '<div style="display:flex;justify-content:space-between;gap:10px;flex-wrap:wrap;align-items:center">' +
            '<b style="font-size:16px">' + esc(SUBJ[s] || s) + ' · ' + esc(GRADES[g] || g) + ' · ' + esc(TERM[t] || t) + '</b>' +
            '<span class="badge">' + (bestHere === null ? 'أحسن نتيجة: —' : 'أحسن نتيجة: ' + bestHere + '%') + '</span></div>' +
            '<div style="margin-top:10px;background:#1d1d22;border-radius:99px;height:12px;overflow:hidden" dir="ltr">' +
            '<div style="height:100%;width:' + pctDone + '%;background:linear-gradient(90deg,#b91c1c,#ef4444)"></div></div>' +
            '<div class="meta" style="margin-top:8px">' + dn + ' من ' + tot + ' درس اتذاكر (' + pctDone + '%) · ' + n + ' نتيجة</div>' +
            '</div>';
        });
      });
    });
    if (rows) body += '<h2 class="sec">📊 تقدمك لكل مادة</h2>' + rows;

    /* قائمة النتايج */
    body += '<h2 class="sec">📋 كل النتايج (الأحدث الأول)</h2>';
    var list = d.results.slice().filter(function (r) { return scope === 'all' || !r.g || r.g === mine; }).sort(function (a, b) { return b.ts - a.ts; });
    var totalShown = list.length;
    if (!more) list = list.slice(0, 20);
    body += '<div class="grid">';
    list.forEach(function (r) {
      var p = r.total ? pct(r.score, r.total) : null;
      var color = p === null ? '#a1a1aa' : p >= 85 ? '#22c55e' : p >= 50 ? '#eab308' : '#ef4444';
      body += '<div class="card"><div style="display:flex;justify-content:space-between;gap:10px;flex-wrap:wrap;align-items:center">' +
        '<div><div class="meta">' + esc(KIND[r.kind] || 'نتيجة') + ' · ' + esc(SUBJ[r.s] || '') + ' · ' + esc(GRADES[r.g] || '') + ' · ' + esc(TERM[r.t] || '') + '</div>' +
        '<h3 style="font-size:16.5px;margin:6px 0">' + esc(r.title || '') + '</h3>' +
        '<div class="meta">' + esc(fmtDate(r.ts)) + (r.kind === 'exam' && r.used ? ' · الوقت: ' + esc(fmtClock(r.used)) : '') + '</div></div>' +
        '<div style="text-align:center;min-width:92px">' +
        '<div dir="ltr" style="font-size:24px;font-weight:800;color:' + color + '">' + (r.score) + ' / ' + (r.total) + '</div>' +
        '<div class="meta">' + (p === null ? '' : p + '%') + '</div></div></div></div>';
    });
    body += '</div>';
    if (!more && totalShown > 20) {
      body += '<button class="btn ghost" id="ph-more" style="margin-top:12px">شوف كل النتايج (' + totalShown + ')</button>';
    }
    body +=
      '<div class="note">الترتيب مع طلبة تانيين مش ممكن من غير سيرفر وحسابات — التطبيق بيشتغل على جهازك لوحده، فالأرقام اللي فوق كلها لك انت بس على الجهاز ده.</div>' +
      '<div style="display:flex;gap:10px;flex-wrap:wrap;margin-top:14px">' +
      '<a class="btn" href="#/g2/t2">حل امتحان جديد</a>' +
      '<a class="btn" href="#/drill">🎯 درّبني على اللي بغلط فيه</a>' +
      '<a class="btn ghost" href="#/plan">📅 خطة مذاكرة</a>' +
      '<a class="btn ghost" href="#/report">📄 تقرير ولي الأمر</a>' +
      '<a class="btn ghost" href="#/sync">↔️ انقل تقدمك لجهاز تاني</a>' +
      '<a class="btn ghost" href="#/remind">⏰ تذكير المذاكرة</a>' +
      '<a class="btn ghost" href="#/">الرئيسية</a></div></div>';
    mount.innerHTML = head_ + body;
    var sc = mount.querySelector('#ph-scope');
    if (sc) sc.onchange = function () { mount.setAttribute('data-scope', this.value); renderHistory(mount, lastHeadFn); };
    var mo = mount.querySelector('#ph-more');
    if (mo) mo.onclick = function () { mount.setAttribute('data-more', '1'); renderHistory(mount, lastHeadFn); };
  }

  function pageHead() {
    return '<div class="topbar"><a class="back" href="#/">→ رجوع</a><div class="tb-title"><b>سجلي</b><span>نتايجك وتقدمك</span></div></div>';
  }

  window.PROG = { record: record, best: best, touch: touch, stats: stats, renderHistory: renderHistory, lessonsDone: lessonsDone, lessonsTotal: lessonsTotal, weakList: weakList };
})();
