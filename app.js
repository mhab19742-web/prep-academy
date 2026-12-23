(function () {
  var DATA = window.DATA || {};
  var SUBJECTS = ['ar', 'en', 'st', 'sc', 'ma'];
  var GRADE_TITLES = { g1: 'الصف الأول الإعدادي', g2: 'الصف الثاني الإعدادي', g3: 'الصف الثالث الإعدادي' };
  var app = document.getElementById('app');
  var STORE_KEY = 'mzakra-prep-v1';
  var state = {};
  try { state = JSON.parse(localStorage.getItem(STORE_KEY) || '{}'); } catch (e) { state = {}; }
  if (!state.done) state.done = {};

  function save() { try { localStorage.setItem(STORE_KEY, JSON.stringify(state)); } catch (e) {} }
  function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'); }
  function grade(g) { return DATA[g] || null; }
  function subj(g, s) { var d = grade(g); return d && d.subjects ? d.subjects[s] : null; }
  function lessonsCount(g) {
    var d = grade(g); if (!d || !d.subjects) return 0; var n = 0;
    SUBJECTS.forEach(function (s) { if (d.subjects[s]) n += d.subjects[s].lessons.length; });
    return n;
  }
  function doneCount(g) {
    var d = grade(g); if (!d || !d.subjects) return 0; var n = 0;
    SUBJECTS.forEach(function (s) {
      if (!d.subjects[s]) return;
      d.subjects[s].lessons.forEach(function (l) { if (state.done[g + '/' + s + '/' + l.id]) n++; });
    });
    return n;
  }

  function header(title, sub, backHref) {
    return '<header class="top"><div class="inner">' +
      (backHref ? '<button class="back" onclick="location.hash=\'' + backHref + '\'">→ رجوع</button>' : '') +
      '<div><div class="brand"><span class="logo">📕</span><span class="brand-name">' + esc(title) + '</span></div>' +
      (sub ? '<div class="tag">' + esc(sub) + '</div>' : '') +
      '</div></div></header>';
  }

  function renderHome() {
    var cards = ['g1', 'g2', 'g3'].map(function (g) {
      var total = lessonsCount(g), done = doneCount(g);
      var meta = total ? (total + ' درس · ' + done + ' تمت مذاكرتها') : 'بيتجهز حالًا';
      return '<a class="card grade" href="#/' + g + '"><div class="row">' +
        '<div class="ico">' + (g === 'g1' ? '١' : g === 'g2' ? '٢' : '٣') + '</div>' +
        '<div><h3>' + GRADE_TITLES[g] + '</h3><div class="meta">' + meta + '</div></div>' +
        '<span class="chev">‹</span></div></a>';
    }).join('');
    app.innerHTML = header('مهاب الجوكࢪ الاكبࢪ', 'مذاكرة إعدادي · شرح وملخصات وامتحانات · ٣ صفوف × ٥ مواد') +
      '<div class="wrap"><h1 class="page">اختار صفّك</h1>' +
      '<p class="sub">كل مادة فيها شرح مبسّط، أهم النقط، كويز سريع، وامتحان نموذجي بالإجابات.</p>' +
      '<div class="grid">' + cards + '</div>' +
      '<div class="note">التطبيق شغّال من غير نت بعد أول فتحة، وتقدر تثبّته على الموبايل من قائمة المتصفح.</div>' +
      '</div>';
  }

  function renderGrade(g) {
    var d = grade(g);
    if (!d) { app.innerHTML = header(GRADE_TITLES[g], '', '#/') + '<div class="wrap"><div class="empty">المحتوى بيتجهز حالًا. جرّب تفتح تاني بعد شوية.</div></div>'; return; }
    var cards = SUBJECTS.filter(function (s) { return d.subjects && d.subjects[s]; }).map(function (s) {
      var sb = d.subjects[s];
      var done = sb.lessons.filter(function (l) { return state.done[g + '/' + s + '/' + l.id]; }).length;
      return '<a class="card" href="#/' + g + '/' + s + '"><div class="row">' +
        '<div class="ico" style="background:' + (sb.tint || '#ecfdf5') + ';color:' + (sb.color || '#0f766e') + '">' + sb.icon + '</div>' +
        '<div><h3>' + esc(sb.name) + '</h3><div class="meta">' + sb.lessons.length + ' دروس + امتحان نموذجي</div></div>' +
        '<span class="chev">‹</span></div>' +
        '<div style="margin-top:10px"><span class="badge' + (done ? '' : ' gray') + '">' + (done ? done + '/' + sb.lessons.length + ' مذاكرة' : 'لسه ما بدأتش') + '</span></div>' +
        '</a>';
    }).join('');
    app.innerHTML = header(GRADE_TITLES[g], 'اختار المادة', '#/') +
      '<div class="wrap"><h1 class="page">المواد</h1><div class="grid two">' + cards + '</div></div>';
  }

  function renderSubject(g, s) {
    var sb = subj(g, s);
    if (!sb) { app.innerHTML = header('المادة', '', '#/' + g) + '<div class="wrap"><div class="empty">المحتوى بيتجهز حالًا.</div></div>'; return; }
    var list = sb.lessons.map(function (l, i) {
      var isDone = !!state.done[g + '/' + s + '/' + l.id];
      return '<a class="card' + (isDone ? ' done' : '') + '" href="#/' + g + '/' + s + '/' + l.id + '"><div class="row">' +
        '<div class="lesson-num">' + (i + 1) + '</div>' +
        '<div><h3 style="font-size:16.5px">' + esc(l.title) + '</h3>' +
        '<div class="meta">' + (l.quiz ? l.quiz.length : 0) + ' أسئلة كويز' + (isDone ? ' · ✅ تمت' : '') + '</div></div>' +
        '<span class="chev">‹</span></div></a>';
    }).join('');
    var examCard = sb.exam ? '<h2 class="sec">📝 الامتحان النموذجي</h2><a class="card" href="#/' + g + '/' + s + '/exam"><div class="row">' +
      '<div class="ico" style="background:#fff7ed;color:#b45309">📝</div>' +
      '<div><h3 style="font-size:16.5px">' + esc(sb.exam.title) + '</h3>' +
      '<div class="meta">' + sb.exam.questions.length + ' أسئلة · بالإجابات النموذجية</div></div>' +
      '<span class="chev">‹</span></div></a>' : '';
    app.innerHTML = header(sb.name, GRADE_TITLES[g], '#/' + g) +
      '<div class="wrap"><h1 class="page">' + esc(sb.name) + '</h1>' +
      '<p class="sub">' + (sb.intro ? esc(sb.intro) : 'الدروس مرتبة زي المنهج. ذاكر الدرس، راجع أهم النقط، وجرّب الكويز.') + '</p>' +
      '<div class="grid">' + list + '</div>' + examCard + '</div>';
  }

  function renderLesson(g, s, id) {
    var sb = subj(g, s); var l = null;
    if (sb) sb.lessons.forEach(function (x) { if (x.id === id) l = x; });
    if (!l) { app.innerHTML = header('الدرس', '', '#/' + g + '/' + s) + '<div class="wrap"><div class="empty">الدرس مش موجود.</div></div>'; return; }
    var body = '<div class="wrap"><span class="pill">' + esc(sb.name) + ' · ' + esc(GRADE_TITLES[g]) + '</span>' +
      '<h1 class="page">' + esc(l.title) + '</h1>' +
      '<div class="explain">' + l.explain.map(function (p) { return '<p>' + esc(p) + '</p>'; }).join('') + '</div>' +
      '<div class="keys"><h4>أهم النقط</h4><ul>' + l.keys.map(function (k) { return '<li>' + esc(k) + '</li>'; }).join('') + '</ul></div>';
    if (l.quiz && l.quiz.length) {
      body += '<h2 class="sec">✍️ كويز سريع</h2>';
      l.quiz.forEach(function (q, qi) {
        body += '<div class="q" data-q="' + qi + '"><div class="qt">' + (qi + 1) + ') ' + esc(q.q) + '</div>';
        q.o.forEach(function (o, oi) {
          body += '<button class="opt" data-q="' + qi + '" data-o="' + oi + '">' + esc(o) + '</button>';
        });
        body += '<div class="why" hidden></div></div>';
      });
      body += '<div class="score" hidden></div>';
    }
    body += '<button class="btn' + (state.done[g + '/' + s + '/' + l.id] ? ' ghost' : '') + '" id="markdone">' +
      (state.done[g + '/' + s + '/' + l.id] ? '✅ الدرس متسجل كمذاكرة (دوس للإلغاء)' : 'علّم الدرس كمذاكرة') + '</button>' +
      '<div class="note">ذاكر الدرس كويس قبل الكويز. تقدر ترجع لأي درس في أي وقت.</div></div>';
    app.innerHTML = header(sb.name, l.title, '#/' + g + '/' + s) + body;

    var answers = {}, total = l.quiz ? l.quiz.length : 0;
    Array.prototype.forEach.call(app.querySelectorAll('.opt'), function (btn) {
      btn.addEventListener('click', function () {
        var qi = +btn.dataset.q, oi = +btn.dataset.o, q = l.quiz[qi];
        if (answers[qi] !== undefined) return;
        answers[qi] = oi === q.a;
        var box = app.querySelector('.q[data-q="' + qi + '"]');
        Array.prototype.forEach.call(box.querySelectorAll('.opt'), function (b) {
          b.disabled = true;
          if (+b.dataset.o === q.a) b.classList.add('correct');
          else if (+b.dataset.o === oi) b.classList.add('wrong');
        });
        var why = box.querySelector('.why');
        why.hidden = false;
        why.innerHTML = '<b>' + (answers[qi] ? 'إجابة صح ✅' : 'إجابة غلط ❌') + '</b> ' + esc(q.why || '');
        if (Object.keys(answers).length === total) {
          var right = Object.keys(answers).filter(function (k) { return answers[k]; }).length;
          var sc = app.querySelector('.score');
          sc.hidden = false;
          sc.textContent = 'نتيجتك: ' + right + ' من ' + total + (right === total ? ' — ممتاز! 🎉' : ' — راجع الدرس تاني وجرّب.');
        }
      });
    });
    var md = document.getElementById('markdone');
    if (md) md.addEventListener('click', function () {
      var k = g + '/' + s + '/' + l.id;
      if (state.done[k]) delete state.done[k]; else state.done[k] = 1;
      save(); renderLesson(g, s, id);
    });
  }

  function renderExam(g, s) {
    var sb = subj(g, s);
    if (!sb || !sb.exam) { app.innerHTML = header('امتحان', '', '#/' + g + '/' + s) + '<div class="wrap"><div class="empty">الامتحان بيتجهز حالًا.</div></div>'; return; }
    var ex = sb.exam;
    var body = '<div class="wrap"><div class="examhead"><h3>' + esc(ex.title) + '</h3>' +
      '<div class="meta">' + esc(sb.name) + ' · ' + esc(GRADE_TITLES[g]) + (ex.marks ? ' · ' + esc(ex.marks) : '') + '</div></div>';
    ex.questions.forEach(function (q, qi) {
      body += '<div class="q" data-q="' + qi + '"><div class="qt">' + (qi + 1) + ') ' + esc(q.q) + '</div>';
      if (q.o) {
        q.o.forEach(function (o, oi) { body += '<button class="opt" data-q="' + qi + '" data-o="' + oi + '">' + esc(o) + '</button>'; });
        body += '<div class="why" hidden></div>';
      } else {
        body += '<button class="reveal" data-rev="' + qi + '">اعرض الإجابة النموذجية</button>' +
          '<div class="answer" hidden>' + esc(q.ans) + '</div>';
      }
      body += '</div>';
    });
    body += '<div class="note">حاول تحل الأول لوحدك في ورقة، وبعدين افتح الإجابات وصحّح لنفسك.</div></div>';
    app.innerHTML = header('امتحان نموذجي', sb.name, '#/' + g + '/' + s) + body;

    Array.prototype.forEach.call(app.querySelectorAll('.opt'), function (btn) {
      btn.addEventListener('click', function () {
        var qi = +btn.dataset.q, oi = +btn.dataset.o, q = ex.questions[qi];
        var box = app.querySelector('.q[data-q="' + qi + '"]');
        if (box.dataset.answered) return;
        box.dataset.answered = '1';
        Array.prototype.forEach.call(box.querySelectorAll('.opt'), function (b) {
          b.disabled = true;
          if (+b.dataset.o === q.a) b.classList.add('correct');
          else if (+b.dataset.o === oi) b.classList.add('wrong');
        });
        var why = box.querySelector('.why');
        why.hidden = false;
        why.innerHTML = '<b>' + (oi === q.a ? 'صح ✅' : 'غلط ❌') + '</b> ' + esc(q.why || '');
      });
    });
    Array.prototype.forEach.call(app.querySelectorAll('.reveal'), function (btn) {
      btn.addEventListener('click', function () {
        var box = app.querySelector('.q[data-q="' + btn.dataset.rev + '"]');
        var ans = box.querySelector('.answer');
        ans.hidden = !ans.hidden;
        btn.textContent = ans.hidden ? 'اعرض الإجابة النموذجية' : 'اخفي الإجابة';
      });
    });
  }

  function route() {
    var h = (location.hash || '#/').replace(/^#\/?/, '');
    var p = h ? h.split('/') : [];
    window.scrollTo(0, 0);
    if (p.length === 0 || !p[0]) return renderHome();
    if (!GRADE_TITLES[p[0]]) return renderHome();
    if (p.length === 1) return renderGrade(p[0]);
    if (p.length === 2) return renderSubject(p[0], p[1]);
    if (p[2] === 'exam') return renderExam(p[0], p[1]);
    return renderLesson(p[0], p[1], p[2]);
  }

  window.addEventListener('hashchange', route);
  route();

  var deferred = null;
  window.addEventListener('beforeinstallprompt', function (e) {
    e.preventDefault(); deferred = e;
    if (document.querySelector('.install')) return;
    var d = document.createElement('div');
    d.className = 'install';
    d.innerHTML = '<span>ثبّت «مهاب الجوكࢪ الاكبࢪ» على شاشتك الرئيسية عشان تفتحه بسرعة.</span><button id="inst">تثبيت</button><button class="x" id="instx">✕</button>';
    document.body.appendChild(d);
    document.getElementById('inst').onclick = function () { d.remove(); deferred.prompt(); };
    document.getElementById('instx').onclick = function () { d.remove(); };
  });

  if ('serviceWorker' in navigator) {
    window.addEventListener('load', function () {
      navigator.serviceWorker.register('sw.js').catch(function () {});
    });
  }
})();
