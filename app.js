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
  function mt(s) { return esc(s); }
  var AR_DIGITS = /[\u0660-\u0669]/g;
  function toAscii(x) { return String(x).replace(AR_DIGITS, function (d) { return String.fromCharCode(d.charCodeAt(0) - 1632 + 48); }); }
  /* أي مقطع من غير حروف عربية فيه رقم وعملية رياضية = تعبير رياضي، بنعزله LTR */
  /* المقطع الرياضي قد يحتوي حروفًا عربية مفردة (س، ص، أ) كمتغيرات، فلا نقطعه عندها */
  function wrapMath(t) {
    function piece(seg) {
      if (!/[0-9]/.test(seg)) return seg;
      var hasOp = /[=+×÷√^<>\/]/.test(seg);
      var bareRoot = /√/.test(seg) && seg.trim().length <= 10;
      if (!hasOp && !bareRoot) return seg;
      if (!seg.trim()) return seg;
      var pm = seg.match(/^([\s:\u060C\u061B]*)([\s\S]*?)([\s:\u060C\u061B]*)$/);
      var pre = pm ? pm[1] : '', core = pm ? pm[2] : seg, post = pm ? pm[3] : '';
      if (!/[0-9]/.test(core)) return seg;
      var tail = core.match(/[.!?]+$/);
      if (tail) { post = tail[0] + post; core = core.slice(0, -tail[0].length); }
      if (!core.trim()) return seg;
      var body = (window.MATHX && window.MATHX.typeset) ? window.MATHX.typeset(core) : esc(core);
      return pre + '<bdi class="mth" dir="ltr">' + body + '</bdi>' + post;
    }
    var out = '', buf = '';
    function isAr(ch) { if (!ch) return false; var c = ch.charCodeAt(0); return c >= 0x621 && c <= 0x64A; }
    function flush() { if (buf) { out += piece(buf); buf = ''; } }
    for (var i = 0; i < t.length; i++) {
      var ch = t[i];
      if (!isAr(ch)) { buf += ch; continue; }
      var prev = i > 0 ? t[i - 1] : '', next = i + 1 < t.length ? t[i + 1] : '';
      var standalone = (!prev || /\s/.test(prev)) && (!next || /\s/.test(next));
      if (isAr(next) || isAr(prev) || standalone) { flush(); out += ch; }
      else { buf += ch; }
    }
    flush();
    return out || t;
  }
  function enBlocks(t) {
    var out = '', buf = '';
    function flush() { if (buf.trim()) { out += '<p>' + buf + '</p>'; buf = ''; } }
    var chunks = t.match(/[^.!?]+[.!?]*/g) || [t];
    chunks.forEach(function (c) {
      var label = '', ci = c.indexOf(':');
      if (ci > 0 && ci < 40) {
        var pre = c.slice(0, ci + 1), post = c.slice(ci + 1);
        var preAr = (pre.match(/[\u0600-\u06FF]/g) || []).length;
        var postLat = (post.match(/[A-Za-z]/g) || []).length;
        if (preAr >= 3 && postLat >= 8) { label = pre; c = post; }
      }
      var lat = (c.match(/[A-Za-z]/g) || []).length;
      var ar = (c.match(/[\u0600-\u06FF]/g) || []).length;
      if (lat >= 12 && ar === 0) { buf += label; flush(); out += '<div class="enl" dir="ltr">' + c.trim() + '</div>'; }
      else { buf += label + c; }
    });
    flush();
    return out || '<p></p>';
  }
  function mathBlocks(t) {
    var out = '', buf = '', run = '';
    var toks = [], re = /[\u0621-\u064A\u064B-\u0652]+/g, last = 0, m;
    while ((m = re.exec(t))) {
      if (m.index > last) toks.push({ ar: false, s: t.slice(last, m.index) });
      toks.push({ ar: true, s: m[0] });
      last = m.index + m[0].length;
    }
    if (last < t.length) toks.push({ ar: false, s: t.slice(last) });
    function isMathTok(i) {
      var tk = toks[i];
      if (!tk.ar) return true;
      if (tk.s.length > 2) return false;
      var pv = toks[i - 1], nx = toks[i + 1];
      var ctx = ((pv && !pv.ar) ? pv.s : '') + ' ' + ((nx && !nx.ar) ? nx.s : '');
      return /[=+\u2212\u00d7\u00f7\u221a0-9]/.test(ctx);
    }
    function flushBuf() { if (buf.trim()) out += '<p>' + buf.trim() + '</p>'; buf = ''; }
    function flushRun() {
      var raw = run; run = '';
      var r = raw.trim();
      if (!r) { buf += raw; return; }
      var d = (r.match(/[0-9]/g) || []).length;
      var o = (r.match(/[=+\u2212\u00d7\u00f7\u221a]/g) || []).length;
      if (o >= 1 && (d >= 2 || /[\u00b2\u00b3=\u221a]/.test(r)) && r.length >= 5) {
        flushBuf();
        var inner = r.replace(/[\u0621-\u064A\u064B-\u0652]+/g, '<span dir="rtl" style="unicode-bidi:isolate">$&</span>');
        out += '<div class="mthline" dir="ltr">' + inner + '</div>';
      } else { buf += raw; }
    }
    for (var i = 0; i < toks.length; i++) {
      if (isMathTok(i)) run += toks[i].s;
      else { flushRun(); buf += toks[i].s; }
    }
    flushRun(); flushBuf();
    return out || '<p></p>';
  }
  function blk(x, sb) {
    var t = esc(x);
    if (sb === 'en') return enBlocks(t);
    if (sb === 'ma' || sb === 'sc') return '<p>' + wrapMath(toAscii(t)) + '</p>';
    return '<p>' + t + '</p>';
  }
  function wrapLatin(t) {
    return String(t).replace(/([A-Za-z][A-Za-z0-9''\-\.]{1,}(?:\s+[A-Za-z][A-Za-z0-9''\-\.]{1,})*)/g, '<bdi dir="ltr">$1</bdi>');
  }
  /* تنفيذ دالة على النص اللي بره الوسوم بس — عشان ما نكسرش HTML اتزرع قبلها */
  function outsideTags(html, fn) {
    return String(html).split(/(<[^>]*>)/).map(function (p) { return p.charAt(0) === '<' ? p : fn(p); }).join('');
  }
  function txt(x, sb) {
    var t = esc(x);
    if (!sb) return wrapLatin(t);
    if (sb === 'ma' || sb === 'sc') return outsideTags(wrapMath(toAscii(t)), wrapLatin);
    if (sb === 'en') return t;
    return wrapLatin(t);
  }
  function para(x, sb) {
    var t = esc(x);
    if (sb === 'ma' || sb === 'sc') return '<p>' + wrapMath(toAscii(t)) + '</p>';
    if (sb === 'en') return enBlocks(t);
    return '<p>' + t + '</p>';
  }
  var CUR_TERM = 't1';
  function T() { return CUR_TERM === 't2' ? '/t2' : '/t1'; }
  function termLabel(t) { return t === 't2' ? 'الترم الثاني' : 'الترم الأول'; }
  function rawGrade(g) { return DATA[g] || null; }
  function grade(g) {
    var d = DATA[g] || null;
    if (!d) return null;
    if (CUR_TERM === 't2') return { name: d.name, subjects: d.t2 || {} };
    return d;
  }
  function termCounts(g, t) {
    var d = rawGrade(g); if (!d) return { lessons: 0, exams: 0 };
    var m = t === 't2' ? (d.t2 || {}) : (d.subjects || {}); var n = 0, ex = 0;
    SUBJECTS.forEach(function (s) { if (m[s]) { n += m[s].lessons.length; ex += (m[s].exams ? m[s].exams.length : (m[s].exam ? 1 : 0)); } });
    return { lessons: n, exams: ex };
  }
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


  var SUBJ_TITLES = { ar: 'اللغة العربية', en: 'English', st: 'الدراسات الاجتماعية', sc: 'العلوم', ma: 'الرياضيات' };
  function gradeWord(g) { return g === 'g1' ? 'أولى' : g === 'g2' ? 'تانية' : 'تالتة'; }
  function decorate() {
    var bar = document.createElement('div');
    bar.className = 'devbar';
    bar.innerHTML = '<span class="devline">تطوير الجوكࢪ الاكبࢪ</span>';
    app.insertBefore(bar, app.firstChild);
    var f = document.createElement('footer');
    f.className = 'foot';
    f.innerHTML = '<div class="foot-name">مهاب الجوكࢪ الاكبࢪ</div>' +
      '<div class="foot-ver" style="color:#71717a;font-size:12px;margin-top:6px">الإصدار ' + VERSION + '</div>' +
      '<p class="foot-line">خش اتكلم مع جوكر</p>' +
      '<a class="foot-link" href="https://t.me/MOHAB_EL_JOKER" target="_blank" rel="noopener">@MOHAB_EL_JOKER</a>';
    app.appendChild(f);
  }
  function termStrip(g) {
    var c2 = termCounts(g, 't2');
    return '<div class="gstrip">' +
      '<a class="gpill' + (CUR_TERM === 't1' ? ' on' : '') + '" href="#/' + g + '/t1">الترم الأول</a>' +
      (c2.lessons
        ? '<a class="gpill' + (CUR_TERM === 't2' ? ' on' : '') + '" href="#/' + g + '/t2">الترم الثاني</a>'
        : '<span class="gpill off">الترم الثاني قريب</span>') +
      '</div>';
  }
  function renderTermPicker(g) {
    var c1 = termCounts(g, 't1'), c2 = termCounts(g, 't2');
    function card(t, c, ok) {
      var tag = ok ? 'a' : 'div';
      var attr = ok ? ' href="#/' + g + '/' + t + '"' : '';
      return '<' + tag + ' class="card grade"' + attr + '><div class="row">' +
        '<div class="ico">' + (t === 't2' ? '٢' : '١') + '</div>' +
        '<div><h3>' + termLabel(t) + '</h3><div class="meta">' +
        (ok ? c.lessons + ' درس · ' + c.exams + ' ورقة امتحان' : 'بيتجهّز حالًا') + '</div></div>' +
        (ok ? '<span class="chev">‹</span>' : '') + '</div></' + tag + '>';
    }
    app.innerHTML = header(GRADE_TITLES[g], 'اختار الترم', '#/') +
      '<div class="wrap"><h1 class="page">اختار الترم</h1>' +
      '<p class="sub">الترم الأول كامل زي ما هو. الترم التاني بينزل مادة مادة، واللي لسه بيتجهّز مش هيفتح.</p>' +
      '<div class="grid two">' + card('t1', c1, c1.lessons > 0) + card('t2', c2, c2.lessons > 0) + '</div>' +
      '<h2 class="sec">🏁 امتحان شامل</h2>' +
      '<p class="sub">٤ أسئلة من كل مادة — ٢٠ سؤال في ٣٠ دقيقة، بنفس المؤقت والدرجة والمراجعة، ونتيجته بتتحفظ في سجلي.</p>' +
      '<div class="grid two">' +
      (c1.lessons ? '<a class="card grade" href="#/' + g + '/t1/full"><div class="row">' +
        '<div class="ico" style="background:#1a1a24;color:#a78bfa">🏁</div>' +
        '<div><h3>امتحان شامل — الترم الأول</h3><div class="meta">كل المواد · ٢٠ سؤال · ٣٠ دقيقة</div></div>' +
        '<span class="chev">‹</span></div></a>' : '') +
      (c2.lessons ? '<a class="card grade" href="#/' + g + '/t2/full"><div class="row">' +
        '<div class="ico" style="background:#1a1a24;color:#a78bfa">🏁</div>' +
        '<div><h3>امتحان شامل — الترم الثاني</h3><div class="meta">كل المواد · ٢٠ سؤال · ٣٠ دقيقة</div></div>' +
        '<span class="chev">‹</span></div></a>' : '') +
      '</div></div>';
  }

  function gradeStrip(g, s) {
    var items = ['g1', 'g2', 'g3'].map(function (x) {
      var sb = subj(x, s);
      var label = gradeWord(x) + ' إعدادي';
      if (!sb) return '<span class="gpill off">' + label + '</span>';
      return '<a class="gpill' + (x === g ? ' on' : '') + '" href="#/' + x + T() + '/' + s + '">' + label + '</a>';
    }).join('');
    return '<div class="gstrip">' + items + '</div>';
  }
  function subjGroups() {
    return SUBJECTS.map(function (s) {
      var cards = ['g1', 'g2', 'g3'].map(function (g) {
        var sb = subj(g, s);
        if (!sb) return '';
        var ex = sb.exams ? sb.exams.length : (sb.exam ? 1 : 0);
        return '<a class="card mini" href="#/' + g + '/' + s + '"><div class="mg">' + gradeWord(g) + ' إعدادي</div>' +
          '<div class="meta">' + sb.lessons.length + ' درس · ' + (ex ? ex + ' ورق امتحان' : 'امتحان') + '</div></a>';
      }).join('');
      var first = subj('g1', s) || subj('g2', s) || subj('g3', s) || {};
      return '<div class="subjgroup"><h3 class="subjh">' + (first.icon || '📘') + ' ' + SUBJ_TITLES[s] + '</h3>' +
        '<div class="three">' + cards + '</div></div>';
    }).join('');
  }

  function renderHome() {
    var cards = ['g1', 'g2', 'g3'].map(function (g) {
      var total = lessonsCount(g), done = doneCount(g);
      var c2 = termCounts(g, 't2');
      var meta = total ? (total + ' درس · ' + done + ' تمت مذاكرتها' + (c2.lessons ? ' · الترم التاني: ' + c2.lessons + ' درس' : '')) : 'بيتجهز حالًا';
      return '<a class="card grade" href="#/' + g + '"><div class="row">' +
        '<div class="ico">' + (g === 'g1' ? '١' : g === 'g2' ? '٢' : '٣') + '</div>' +
        '<div><h3>' + GRADE_TITLES[g] + '</h3><div class="meta">' + meta + '</div></div>' +
        '<span class="chev">‹</span></div></a>';
    }).join('');
    app.innerHTML = header('مهاب الجوكࢪ الاكبࢪ', 'مذاكرة إعدادي · شرح وملخصات وامتحانات · ٣ صفوف × ٥ مواد') +
      '<div class="wrap">' +
      '<div style="display:flex;gap:10px;margin-bottom:6px">' +
      '<input id="home-q" type="search" autocomplete="off" placeholder="🔍 دوّر على درس أو كلمة أو ورقة امتحان…" style="flex:1;padding:13px 16px;border-radius:14px;background:#141417;color:#f4f4f5;border:1px solid #2a2a30;font-size:15.5px">' +
      '<button class="btn" id="home-go" style="width:auto;padding:0 18px">ابحث</button></div>' +
      '<h1 class="page">اختار صفّك</h1>' +
      '<p class="sub">كل مادة فيها شرح مبسّط، أهم النقط، كويز سريع، وامتحان نموذجي بالإجابات.</p>' +
      '<div class="grid">' + cards + '</div>' +
      '<h2 class="sec">📚 المواد بالصفوف التلاتة</h2>' +
      '<p class="sub">نفس المادة في الصفوف التلاتة جنب بعض: على الشاشة الكبيرة في صف واحد، وعلى الموبايل تحت بعض.</p>' +
      subjGroups() +
      '<h2 class="sec">📈 سجلي</h2>' +
      '<p class="sub">درجاتك في كل امتحان وكويز، أحسن نتيجة، وشريط تقدمك في كل مادة — كلها محفوظة على جهازك.</p>' +
      '<div class="grid"><a class="card grade" href="#/me"><div class="row">' +
      '<div class="ico">📈</div><div><h3>سجلي</h3>' +
      '<div class="meta">نتايج · متوسط · أحسن نتيجة · سلسلة أيام</div></div>' +
      '<span class="chev">‹</span></div></a></div>' +
      '<h2 class="sec">📄 نماذج الوزارة</h2>' +
      '<p class="sub">النماذج الاسترشادية الرسمية اللي وزارة التربية والتعليم نشرتها للترم الأول — تفتح زي ما هي وبتتطبع.</p>' +
      '<div class="grid"><a class="card grade" href="#/moe"><div class="row">' +
      '<div class="ico" style="background:#14202a;color:#7dd3fc">📄</div>' +
      '<div><h3>نماذج الوزارة الاسترشادية</h3>' +
      '<div class="meta">الصف الأول والتاني الإعدادي · الترم الأول · عربي ولغات</div></div>' +
      '<span class="chev">‹</span></div></a></div>' +
      '<h2 class="sec">📄 تقرير ولي الأمر</h2>' +
      '<p class="sub">مستواك في كل مادة، الدروس اللي خلصتها، والموضوعات اللي محتاجة مراجعة — جاهز للنسخ أو الطباعة.</p>' +
      '<div class="grid"><a class="card grade" href="#/report"><div class="row">' +
      '<div class="ico" style="background:#1c1a24;color:#c084fc">📄</div>' +
      '<div><h3>تقرير ولي الأمر</h3>' +
      '<div class="meta">مستوى كل مادة · نقاط القوة والضعف · انسخه أو اطبعه PDF</div></div>' +
      '<span class="chev">‹</span></div></a></div>' +
      '<h2 class="sec">📅 خطة مذاكرة</h2>' +
      '<p class="sub">قولّي الامتحان إمتى وكم درس في اليوم، وأنا أقسّم المنهج اللي فاضل على الأيام — درس درس بالاسم.</p>' +
      '<div class="grid"><a class="card grade" href="#/plan"><div class="row">' +
      '<div class="ico" style="background:#131a24;color:#60a5fa">📅</div>' +
      '<div><h3>خطة مذاكرة لحد الامتحان</h3>' +
      '<div class="meta">خطة يومية من الدروس الناقصة · ورقة امتحان كل شوية</div></div>' +
      '<span class="chev">‹</span></div></a></div>' +
      '<h2 class="sec">🎯 درّبني على اللي بغلط فيه</h2>' +
      '<p class="sub">بنجمع الأسئلة اللي غلطت فيها في الامتحانات والكويزات، ونجهّزلك أسئلة جديدة من نفس الدروس والموضوعات.</p>' +
      '<div class="grid"><a class="card grade" href="#/drill"><div class="row">' +
      '<div class="ico" style="background:#1a2418;color:#4ade80">🎯</div>' +
      '<div><h3>درّبني على اللي بغلط فيه</h3>' +
      '<div class="meta">أسئلة جديدة من موضوعات أخطائك · نتيجتها بتتحفظ في سجلي</div></div>' +
      '<span class="chev">‹</span></div></a></div>' +
      '<h2 class="sec">🃏 كروت المراجعة</h2>' +
      '<p class="sub">مراجعة سريعة قبل الامتحان: بطاقات للتعريفات وأسئلة الكويز، واللي مش عارفه بيرجعلك تاني.</p>' +
      '<div class="grid"><a class="card grade" href="#/cards"><div class="row">' +
      '<div class="ico" style="background:#1a1a24;color:#a5b4fc">🃏</div>' +
      '<div><h3>كروت المراجعة</h3>' +
      '<div class="meta">أعرفها / مش عارفها · من دروسك</div></div>' +
      '<span class="chev">‹</span></div></a></div>' +
      '<h2 class="sec">🔑 حسابي على كل الأجهزة</h2>' +
      '<p class="sub">كود واحد بس — تفتح بيه تقدمك على الموبايل والتابلت والكمبيوتر. من غير إيميل ولا باسورد.</p>' +
      '<div class="grid"><a class="card grade" href="#/account"><div class="row">' +
      '<div class="ico" style="background:#241a1a;color:#fca5a5">🔑</div>' +
      '<div><h3>حسابي</h3>' +
      '<div class="meta">كود للحساب · مزامنة تقدمك · من غير إيميل</div></div>' +
      '<span class="chev">‹</span></div></a></div>' +
      '<h2 class="sec">⚔️ تحدي صاحبك</h2>' +
      '<p class="sub">اختار مادة، جاوب ١٠ أسئلة، وابعت اللينك لصاحبك — واللي يكسب ياخد شهادة.</p>' +
      '<div class="grid"><a class="card grade" href="#/challenge"><div class="row">' +
      '<div class="ico">⚔️</div><div><h3>تحدي صاحبك</h3>' +
      '<div class="meta">١٠ أسئلة · نتيجتكم جنب بعض · شهادة لكل واحد</div></div>' +
      '<span class="chev">‹</span></div></a></div>' +
      '<h2 class="sec">🤖 اسأل الجوكر</h2>' +
      '<p class="sub">ابعت صورة أو ملف أو تسجيل فويس، والرد يرجعلك مكتوب وبيتقرا بصوت عربي.</p>' +
      '<div class="grid"><a class="card grade" href="#/ai"><div class="row">' +
      '<div class="ico">🤖</div><div><h3>اسأل الجوكر</h3>' +
      '<div class="meta">📷 صورة · 📎 ملف · 🎤 فويس · 🔊 رد بصوت عربي</div></div>' +
      '<span class="chev">‹</span></div></a></div>' +
      '<div class="note">التطبيق شغّال من غير نت بعد أول فتحة، وتقدر تثبّته على الموبايل من قائمة المتصفح.</div>' +
      '</div>';
    var hq = app.querySelector('#home-q'), hb = app.querySelector('#home-go');
    var goSearch = function () {
      var v = (hq.value || '').trim();
      if (v) location.hash = '#/search/' + encodeURIComponent(v);
    };
    if (hq) {
      hq.onkeydown = function (e) { if (e.key === 'Enter') { e.preventDefault(); goSearch(); } };
      hq.oninput = function () { if (!hq.value.trim()) return; };
    }
    if (hb) hb.onclick = goSearch;
  }

  function renderGrade(g) {
    var d = grade(g);
    if (!d) { app.innerHTML = header(GRADE_TITLES[g], '', '#/') + '<div class="wrap"><div class="empty">المحتوى بيتجهز حالًا. جرّب تفتح تاني بعد شوية.</div></div>'; return; }
    var cards = SUBJECTS.filter(function (s) { return d.subjects && d.subjects[s]; }).map(function (s) {
      var sb = d.subjects[s];
      var done = sb.lessons.filter(function (l) { return state.done[g + '/' + s + '/' + l.id]; }).length;
      return '<a class="card" href="#/' + g + T() + '/' + s + '"><div class="row">' +
        '<div class="ico">' + sb.icon + '</div>' +
        '<div><h3>' + esc(sb.name) + '</h3><div class="meta">' + sb.lessons.length + ' دروس + امتحان نموذجي</div></div>' +
        '<span class="chev">‹</span></div>' +
        '<div style="margin-top:10px"><span class="badge' + (done ? '' : ' gray') + '">' + (done ? done + '/' + sb.lessons.length + ' مذاكرة' : 'لسه ما بدأتش') + '</span></div>' +
        '</a>';
    }).join('');
    app.innerHTML = header(GRADE_TITLES[g], 'اختار المادة · ' + termLabel(CUR_TERM), '#/' + g) +
      '<div class="wrap"><h1 class="page">المواد</h1>' + termStrip(g) +
      (cards ? '<div class="grid two">' + cards + '</div>'
        : '<div class="empty">محتوى ' + termLabel(CUR_TERM) + ' بيتجهّز حالًا. ارجع على الترم الأول دلوقتي.</div>') +
      '<h2 class="sec">🏁 امتحان شامل</h2>' +
      '<p class="sub">٤ أسئلة من كل مادة — ٢٠ سؤال في ٣٠ دقيقة، بنفس المؤقت والدرجة والمراجعة.</p>' +
      '<a class="card grade" href="#/' + g + T() + '/full"><div class="row">' +
      '<div class="ico" style="background:#1a1a24;color:#a78bfa">🏁</div>' +
      '<div><h3>امتحان شامل في كل المواد</h3><div class="meta">' + termLabel(CUR_TERM) + ' · ٢٠ سؤال · ٣٠ دقيقة</div></div>' +
      '<span class="chev">‹</span></div></a></div>';
  }

  function renderSubject(g, s) {
    var sb = subj(g, s);
    if (!sb) { app.innerHTML = header('المادة', '', '#/' + g) + '<div class="wrap"><div class="empty">المحتوى بيتجهز حالًا.</div></div>'; return; }
    var umap = {};
    try { umap = (window.UNITS && window.UNITS[g + '|' + (CUR_TERM === 't2' ? 't2' : 't1') + '|' + s]) || {}; } catch (e) {}
    var lastUnit = null;
    var list = sb.lessons.map(function (l0, i) {
      var l = (window.ADMIN && window.ADMIN.apply) ? window.ADMIN.apply(g, s, l0) : l0;
      var u = umap[l0.id] || '';
      var uh = (u && u !== lastUnit) ? ('<div class="unitrow">' + esc(u) + '</div>') : '';
      if (u) lastUnit = u;
      var isDone = !!state.done[g + '/' + s + '/' + l.id];
      return uh + '<a class="card' + (isDone ? ' done' : '') + '" href="#/' + g + T() + '/' + s + '/' + l.id + '"><div class="row">' +
        '<div class="lesson-num">' + (i + 1) + '</div>' +
        '<div><h3 style="font-size:16.5px">' + esc(l.title) + '</h3>' +
        '<div class="meta">' + (l.quiz ? l.quiz.length : 0) + ' أسئلة كويز' + (isDone ? ' · ✅ تمت' : '') +
        (hasExplain(g, (CUR_TERM === 't2' ? 't2' : 't1'), s, l.id) ? ' · 📖 شرح كامل' : '') + '</div></div>' +
        '<span class="chev">‹</span></div></a>';
    }).join('');
    var examCard = '';
    if (sb.exams && sb.exams.length) {
      examCard = '<h2 class="sec">📝 الامتحانات النموذجية</h2><a class="card" href="#/' + g + T() + '/' + s + '/exam"><div class="row">' +
        '<div class="ico" style="background:#241a1a;color:#f87171">📝</div>' +
        '<div><h3 style="font-size:16.5px">' + sb.exams.length + ' أوراق امتحان كاملة</h3>' +
        '<div class="meta">بنفس شكل ورقة الوزارة · بالإجابة النموذجية</div></div>' +
        '<span class="chev">‹</span></div></a>';
    } else if (sb.exam) {
      examCard = '<h2 class="sec">📝 الامتحان النموذجي</h2><a class="card" href="#/' + g + T() + '/' + s + '/exam"><div class="row">' +
        '<div class="ico" style="background:#2a2113;color:#fbbf24">📝</div>' +
        '<div><h3 style="font-size:16.5px">' + esc(sb.exam.title) + '</h3>' +
        '<div class="meta">' + sb.exam.questions.length + ' أسئلة · بالإجابات النموذجية</div></div>' +
        '<span class="chev">‹</span></div></a>';
    }
    examCard += '<h2 class="sec">⚔️ تحدي صاحبك</h2><a class="card" href="#/challenge"><div class="row">' +
      '<div class="ico" style="background:#241a1a;color:#f87171">⚔️</div>' +
      '<div><h3 style="font-size:16.5px">تحدَّ صاحبك في ' + esc(sb.name) + '</h3>' +
      '<div class="meta">١٠ أسئلة من المادة دي · اللينك فيه كل حاجة</div></div>' +
      '<span class="chev">‹</span></div></a>';
    app.innerHTML = header(sb.name, GRADE_TITLES[g] + ' · ' + termLabel(CUR_TERM), '#/' + g + T()) +
      '<div class="wrap"><h1 class="page">' + esc(sb.name) + '</h1>' +
      termStrip(g) + gradeStrip(g, s) +
      '<p class="sub">' + (sb.intro ? esc(sb.intro) : 'الدروس مرتبة زي المنهج. ذاكر الدرس، راجع أهم النقط، وجرّب الكويز.') + '</p>' +
      '<div class="card" style="margin:0 0 14px;border-color:#3f3f46"><div class="row" style="align-items:center;gap:10px">' +
      '<div class="ico" style="background:#1a2418;color:#86efac">📄</div>' +
      '<div style="flex:1"><h3 style="font-size:17px">ملخص المادة في صفحة</h3>' +
      '<div class="meta">كل درس وأهم ٣ نقط فيه · ورقة واحدة تتطبع</div></div>' +
      '<a class="btn ghost" href="#/sum/' + g + T() + '/' + s + '">افتح</a></div></div>' +
      '<div class="grid">' + list + '</div>' + examCard + '</div>';
  }

  /* ===== قارئ الدرس: صوت عربي جملة جملة مع تظليل ===== */
  var reader = { units: [], i: 0, on: false, paused: false };

  function stopReader() {
    reader.on = false; reader.paused = false; reader.i = 0;
    try { window.speechSynthesis.cancel(); } catch (e) {}
    Array.prototype.forEach.call(app.querySelectorAll('.sent.reading, .reading'), function (e) { e.classList.remove('reading'); });
    var pb = app.querySelector('#pausebtn'); if (pb) { pb.hidden = true; pb.textContent = '⏸ وقف مؤقت'; }
    var rb = app.querySelector('#readbtn'); if (rb) rb.textContent = '🔊 اسمع الدرس';
  }

  function buildUnits() {
    var els = [].slice.call(app.querySelectorAll('.explain p, .keys li'));
    var units = [];
    els.forEach(function (el) {
      if (!el.children.length) {
        var txt = el.textContent;
        var parts = txt.match(/[^.!؟\n]+[.!؟]*/g) || [txt];
        el.innerHTML = parts.map(function (x) { return '<span class="sent">' + esc(x) + '</span>'; }).join('');
        [].slice.call(el.querySelectorAll('.sent')).forEach(function (sp) {
          var t = sp.textContent.trim();
          if (t.length > 1) units.push({ el: sp, text: t });
        });
      } else {
        var t2 = el.textContent.trim();
        if (t2.length > 1) units.push({ el: el, text: t2 });
      }
    });
    return units;
  }

  function pickArabicVoice() {
    var vs = (window.speechSynthesis && window.speechSynthesis.getVoices()) || [];
    for (var i = 0; i < vs.length; i++) { if (/^ar/i.test(vs[i].lang)) return vs[i]; }
    return null;
  }

  function speakUnit() {
    if (!reader.on) return;
    if (reader.i >= reader.units.length) { stopReader(); return; }
    var u = reader.units[reader.i];
    Array.prototype.forEach.call(app.querySelectorAll('.reading'), function (e) { e.classList.remove('reading'); });
    u.el.classList.add('reading');
    try { u.el.scrollIntoView({ block: 'center', behavior: 'smooth' }); } catch (e) { u.el.scrollIntoView(); }
    var utt = new SpeechSynthesisUtterance(u.text);
    utt.lang = 'ar-EG';
    var v = pickArabicVoice();
    if (v) utt.voice = v;
    utt.rate = 0.98;
    utt.onend = function () { if (!reader.on) return; reader.i++; setTimeout(speakUnit, 60); };
    utt.onerror = function () { if (!reader.on) return; reader.i++; setTimeout(speakUnit, 60); };
    try { window.speechSynthesis.speak(utt); } catch (e) { stopReader(); }
  }

  function wireReader() {
    var btn = app.querySelector('#readbtn');
    var pb = app.querySelector('#pausebtn');
    var note = app.querySelector('#readnote');
    if (!btn) return;
    if (!('speechSynthesis' in window)) {
      btn.disabled = true;
      btn.textContent = '🔇 الصوت مش مدعوم هنا';
      return;
    }
    btn.onclick = function () {
      if (reader.on) { stopReader(); return; }
      var v = pickArabicVoice();
      if (!v) {
        note.hidden = false;
        note.textContent = 'مفيش صوت عربي على الجهاز ده — لو سمعت نطق غريب جرّب تنزّل صوت عربي من إعدادات الجهاز.';
      } else { note.hidden = true; }
      reader.units = buildUnits();
      if (!reader.units.length) return;
      reader.i = 0; reader.on = true; reader.paused = false;
      btn.textContent = '⏹ وقف القراية';
      pb.hidden = false; pb.textContent = '⏸ وقف مؤقت';
      speakUnit();
    };
    pb.onclick = function () {
      if (!reader.on) return;
      if (reader.paused) {
        try { window.speechSynthesis.resume(); } catch (e) {}
        reader.paused = false; pb.textContent = '⏸ وقف مؤقت';
      } else {
        try { window.speechSynthesis.pause(); } catch (e) {}
        reader.paused = true; pb.textContent = '▶️ كمّل';
      }
    };
  }

  /* خلط الاختيارات: الإجابة بتفضل مربوطة بنصها مش برقمها.
     الترتيب ثابت لكل سؤال (مبني على نص السؤال)، ومستقل عن ترتيب الملف الأصلي. */
  function qHash(str) {
    var h = 2166136261, t = String(str || '');
    for (var i = 0; i < t.length; i++) { h ^= t.charCodeAt(i); h = (h * 16777619) >>> 0; }
    return h >>> 0;
  }
  function arDigits(str) {
    return String(str == null ? '' : str).replace(/[0-9]/g, function (d) { return '٠١٢٣٤٥٦٧٨٩'[+d]; });
  }
  var OLET = ['أ', 'ب', 'ج', 'د', 'هـ'];
  function olabel(i) { return '<span class="olab">' + (OLET[i] || (i + 1)) + ')</span> '; }
  function shuffleQuestion(q) {
    if (!q || !q.o || q.o.length < 2 || typeof q.a !== 'number') return q;
    var correct = q.o[q.a];
    if (correct === undefined) return q;
    var base = q.o.slice().sort(function (x, y) {
      var hx = qHash(x), hy = qHash(y);
      return hx === hy ? 0 : (hx < hy ? -1 : 1);
    });
    var seed = qHash(String(q.q || '') + '|' + q.o.length) || 1;
    var r = (function (x) { return function () { x = (x * 1103515245 + 12345) & 0x7fffffff; return x / 0x7fffffff; }; })(seed);
    for (var i = base.length - 1; i > 0; i--) { var j = Math.floor(r() * (i + 1)); var t = base[i]; base[i] = base[j]; base[j] = t; }
    var ni = base.indexOf(correct);
    if (ni < 0) return q;
    var out = {};
    for (var k in q) if (q.hasOwnProperty(k)) out[k] = q[k];
    out.o = base; out.a = ni;
    return out;
  }
  function shufflePaper(p) {
    if (!p || !p.sections) return p;
    var out = {};
    for (var k in p) if (p.hasOwnProperty(k)) out[k] = p[k];
    out.sections = p.sections.map(function (sec) {
      var s2 = {};
      for (var k2 in sec) if (sec.hasOwnProperty(k2)) s2[k2] = sec[k2];
      s2.items = (sec.items || []).map(shuffleQuestion);
      return s2;
    });
    return out;
  }
  window.__shuffleQ = shuffleQuestion;

  /* مثال محلول + شكل توضيحي لدروس الرياضيات (من maext.js) */
  function maExtras(g, s, id) {
    var pack = window.MAEXT && window.MAEXT[g + '|' + CUR_TERM + '|' + s];
    var ext = pack && pack[id];
    if (!ext || !window.MATHX) return '';
    var h = '';
    if (ext.formulas && ext.formulas.length) {
      h += '<div class="formulas"><h4>القوانين المهمة</h4><ul>' + ext.formulas.map(function (fo) {
        return '<li><span class="flbl">' + esc(fo.l) + '</span><bdi class="mth fval" dir="ltr">' + window.MATHX.typeset(fo.f) + '</bdi></li>';
      }).join('') + '</ul></div>';
    }
    if (ext.fig) {
      var sv = window.MATHX.fig(ext.fig);
      if (sv) h += '<div class="figbox">' + sv + '</div>';
    }
    if (ext.ex) {
      h += '<div class="example"><h4>مثال محلول خطوة بخطوة</h4>' +
        '<div class="exq">' + window.MATHX.typeset(ext.ex.q) + '</div>' +
        '<ol class="exsteps">' + (ext.ex.steps || []).map(function (x) { return '<li>' + window.MATHX.typeset(x) + '</li>'; }).join('') + '</ol>' +
        '<div class="exans">الإجابة: ' + window.MATHX.typeset(ext.ex.ans) + '</div></div>';
    }
    return h;
  }

  /* ===== الشرح الكامل: ملف شرح لكل مادة-ترم، بيتحمّل عند الطلب ===== */
  function explainInfo(g, term, s) {
    var m = window.EXPLAIN_FILES || {};
    return m[g + '|' + term + '|' + s] || null;
  }
  function hasExplain(g, term, s, id) {
    var info = explainInfo(g, term, s);
    if (!info) return false;
    if (info.ids && info.ids.indexOf(id) >= 0) return true;
    return !!(window.EXPLAIN && window.EXPLAIN[g + '|' + term + '|' + s + '|' + id]);
  }
  var xloadState = {};
  function loadExplainFile(file, cb) {
    var st = xloadState[file];
    if (st === 'done') { cb(true); return; }
    if (st === 'failed') { xloadState[file] = null; }
    if (xloadState[file] && xloadState[file].push) { xloadState[file].push(cb); return; }
    var q = xloadState[file] = [cb];
    var sc = document.createElement('script');
    sc.src = file + '?v=' + VERSION;
    sc.async = true;
    sc.onload = function () {
      xloadState[file] = 'done';
      q.splice(0).forEach(function (f) { try { f(true); } catch (e) {} });
    };
    sc.onerror = function () {
      xloadState[file] = 'failed';
      q.splice(0).forEach(function (f) { try { f(false); } catch (e) {} });
    };
    document.head.appendChild(sc);
  }

  /* ===== صفحة الشرح الكامل للدرس ===== */
  function renderExplain(g, term, s, id) {
    var key = g + '|' + term + '|' + s + '|' + id;
    var X = (window.EXPLAIN || {})[key] || null;
    var sb = subj(g, s);
    var l = null;
    if (sb) { (sb.lessons || []).forEach(function (x) { if (x.id === id) l = x; }); }
    var ttl = X ? X.title : (l ? l.title : 'الشرح الكامل');
    var backHref = '#/' + g + '/' + term + '/' + s + '/' + id;
    if (!X) {
      var info = explainInfo(g, term, s);
      if (info && info.file) {
        app.innerHTML = header('الشرح الكامل', ttl, backHref) +
          '<div class="wrap"><h1 class="page">الشرح الكامل</h1>' +
          '<div class="empty">بنحمّل الشرح الكامل… لحظة واحدة.</div></div>';
        loadExplainFile(info.file, function (ok) {
          if (ok) { renderExplain(g, term, s, id); return; }
          app.innerHTML = header('الشرح الكامل', ttl, backHref) +
            '<div class="wrap"><h1 class="page">الشرح الكامل</h1>' +
            '<div class="empty">مش قادر أحمّل الشرح دلوقتي. اتأكد من الإنترنت وجرّب تاني — وبعد أول فتح بيشتغل أوفلاين.</div></div>';
        });
        return;
      }
      app.innerHTML = header('الشرح الكامل', ttl, backHref) +
        '<div class="wrap"><h1 class="page">الشرح الكامل</h1>' +
        '<div class="empty">الشرح الكامل للدرس ده لسه بيتجهز.</div></div>';
      return;
    }
    var out = header('الشرح الكامل', ttl, backHref) + '<div class="wrap xbody">' +
      '<span class="pill">' + esc(sb ? sb.name : 'اللغة العربية') + ' · ' + esc(GRADE_TITLES[g] || '') + ' · ' + esc(termLabel(term)) + '</span>' +
      '<h1 class="page">' + esc(X.title) + '</h1>' +
      '<p class="sub">' + esc(X.meta || '') + '</p>';
    if (X.sections && X.sections.length) {
      out += '<div class="xtoc">' + X.sections.map(function (sec, i) {
        return '<a href="#xs' + i + '" data-xjump="xs' + i + '">' + esc(sec.h) + '</a>';
      }).join('') + '</div>';
    }
    out += '<div class="xintro">' + (X.intro || []).map(function (p) { return para(p, s); }).join('') + '</div>';
    (X.sections || []).forEach(function (sec, i) {
      out += '<section class="xsec" id="xs' + i + '"><h2>' + esc(sec.h) + '</h2>' +
        (sec.ps || []).map(function (p) { return para(p, s); }).join('') + '</section>';
    });
    if (X.terms && X.terms.length) {
      out += '<section class="xsec"><h2>مصطلحات الدرس</h2><div class="xterms">' + X.terms.map(function (t) {
        return '<div class="xterm"><b>' + txt(t.t, s) + ':</b> ' + txt(t.d, s) + '</div>';
      }).join('') + '</div></section>';
    }
    if (X.examples && X.examples.length) {
      out += '<section class="xsec"><h2>أمثلة مشروحة</h2>' + X.examples.map(function (ex) {
        return '<div class="xex"><h3>' + esc(ex.h) + '</h3>' +
          (ex.ps || []).map(function (p) { return para(p, s); }).join('') +
          (ex.steps && ex.steps.length ? '<ol class="xsteps">' + ex.steps.map(function (st) { return '<li>' + txt(st, s) + '</li>'; }).join('') + '</ol>' : '') +
          (ex.note ? '<div class="xnote">' + txt(ex.note, s) + '</div>' : '') + '</div>';
      }).join('') + '</section>';
    }
    if (X.mistakes && X.mistakes.length) {
      out += '<section class="xsec"><h2>أخطاء شائعة</h2><ul class="xmis">' + X.mistakes.map(function (m) {
        return '<li>' + txt(m, s) + '</li>';
      }).join('') + '</ul></section>';
    }
    if (X.summary && X.summary.length) {
      out += '<section class="xsec"><h2>خلاصة الدرس</h2><ul class="xsum">' + X.summary.map(function (m) {
        return '<li>' + txt(m, s) + '</li>';
      }).join('') + '</ul></section>';
    }
    if (X.practice && X.practice.length) {
      out += '<section class="xsec" id="xprac"><h2>تدريب قصير</h2>' + X.practice.map(function (q, qi) {
        return '<div class="xq" data-q="' + qi + '"><div class="qt">' + (qi + 1) + ') ' + txt(q.q, s) + '</div>' +
          q.o.map(function (o, oi) {
            return '<button class="opt" data-xq="' + qi + '" data-xo="' + oi + '">' + txt(o, s) + '</button>';
          }).join('') +
          '<div class="why" hidden></div></div>';
      }).join('') + '<div class="xscore" hidden></div></section>';
    }
    out += '<a class="btn" href="' + backHref + '">→ ارجع لصفحة الدرس والكويز</a>' +
      '<div class="note">الشرح الكامل ده نسخة أولى على درس واحد بأسلوب الكتاب المدرسي. لو الأسلوب عجبك، ينزل على باقي الدروس.</div></div>';
    app.innerHTML = out;
    Array.prototype.forEach.call(app.querySelectorAll('[data-xjump]'), function (a) {
      a.addEventListener('click', function (ev) {
        ev.preventDefault();
        var el = document.getElementById(a.getAttribute('data-xjump'));
        if (el && el.scrollIntoView) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
      });
    });
    var xans = {}, xtotal = X.practice ? X.practice.length : 0;
    Array.prototype.forEach.call(app.querySelectorAll('.opt[data-xq]'), function (btn) {
      btn.addEventListener('click', function () {
        var qi = +btn.dataset.xq, oi = +btn.dataset.xo, q = X.practice[qi];
        if (!q || xans[qi] !== undefined) return;
        xans[qi] = (oi === q.a);
        var box = app.querySelector('.xq[data-q="' + qi + '"]');
        Array.prototype.forEach.call(box.querySelectorAll('.opt'), function (b) {
          b.disabled = true;
          if (+b.dataset.xo === q.a) b.classList.add('correct');
          else if (+b.dataset.xo === oi) b.classList.add('wrong');
        });
        var why = box.querySelector('.why');
        why.hidden = false;
        why.innerHTML = '<b>' + (xans[qi] ? 'إجابة صح ✅' : 'إجابة غلط ❌') + '</b> ' + txt(q.why || '', s);
        if (Object.keys(xans).length === xtotal) {
          var right = Object.keys(xans).filter(function (k) { return xans[k]; }).length;
          var sc = app.querySelector('.xscore');
          if (sc) {
            sc.hidden = false;
            sc.textContent = 'نتيجتك في التدريب: ' + right + ' من ' + xtotal + (right === xtotal ? ' — ممتاز! 🎉' : ' — راجع الشرح فوق وجرّب تاني.');
          }
        }
      });
    });
  }

  function renderLesson(g, s, id) {
    var sb = subj(g, s); var l = null;
    if (sb) sb.lessons.forEach(function (x) { if (x.id === id) l = x; });
    if (!l) { app.innerHTML = header('الدرس', '', '#/' + g + T() + '/' + s) + '<div class="wrap"><div class="empty">الدرس مش موجود.</div></div>'; return; }
    if (window.ADMIN && window.ADMIN.apply) { try { l = window.ADMIN.apply(g, s, l); } catch (e) {} }
    if (window.QBANK && window.QBANK.extend) { try { l = Object.assign({}, l, { quiz: window.QBANK.extend(g, s, l, CUR_TERM) }); } catch (e) {} }
    try { l = Object.assign({}, l, { quiz: (l.quiz || []).map(shuffleQuestion) }); } catch (e) {}
    var ytQuery = l.title + ' ' + gradeWord(g) + ' إعدادي ' + SUBJ_TITLES[s];
    var ytHref = 'https://www.youtube.com/results?search_query=' + encodeURIComponent(ytQuery);
    var body = '<div class="wrap"><span class="pill">' + esc(sb.name) + ' · ' + esc(GRADE_TITLES[g]) + ' · ' + esc(termLabel(CUR_TERM)) + '</span>' +
      '<h1 class="page">' + esc(l.title) + '</h1>' +
      '<div class="ltools">' +
      (hasExplain(g, CUR_TERM, s, l.id)
        ? '<a class="ltool xfull" href="#/x/' + g + '/' + CUR_TERM + '/' + s + '/' + l.id + '">📖 الشرح الكامل</a>' : '') +
      '<button class="ltool" id="readbtn">🔊 اسمع الدرس</button>' +
      '<button class="ltool ghost2" id="pausebtn" hidden>⏸ وقف مؤقت</button>' +
      '<a class="ltool ghost2" href="' + ytHref + '" target="_blank" rel="noopener">🎬 شوف شرح بالفيديو</a>' +
      (/استماع/.test(l.title) ? '<a class="ltool" href="#/listen/' + g + '/' + CUR_TERM + '/' + s + '/' + l.id + '">🎧 تدريب استماع</a>' : '') +
      '</div>' +
      '<div class="lread-note" id="readnote" hidden></div>' +
      '<div class="explain">' + l.explain.map(function (p) { return blk(p, s); }).join('') + '</div>' +
      maExtras(g, s, l.id) +
      '<div class="keys"><h4>أهم النقط</h4><ul>' + l.keys.map(function (k) { return '<li>' + txt(k, s) + '</li>'; }).join('') + '</ul></div>';
    if (l.quiz && l.quiz.length) {
      body += '<h2 class="sec">✍️ كويز سريع</h2>';
      l.quiz.forEach(function (q, qi) {
        body += '<div class="q" data-q="' + qi + '"><div class="qt">' + (qi + 1) + ') ' + txt(q.q, s) + '</div>';
        q.o.forEach(function (o, oi) {
          body += '<button class="opt" data-q="' + qi + '" data-o="' + oi + '">' + txt(o, s) + '</button>';
        });
        body += '<div class="why" hidden></div></div>';
      });
      body += '<div class="score" hidden></div>';
    }
    body += '<button class="btn' + (state.done[g + '/' + s + '/' + l.id] ? ' ghost' : '') + '" id="markdone">' +
      (state.done[g + '/' + s + '/' + l.id] ? '✅ الدرس متسجل كمذاكرة (دوس للإلغاء)' : 'علّم الدرس كمذاكرة') + '</button>' +
      '<div class="note">ذاكر الدرس كويس قبل الكويز. تقدر ترجع لأي درس في أي وقت.</div></div>';
    app.innerHTML = header(sb.name, l.title, '#/' + g + T() + '/' + s) + body;
    wireReader();

    var answers = {}, quizSaved = false, total = l.quiz ? l.quiz.length : 0;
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
        why.innerHTML = '<b>' + (answers[qi] ? 'إجابة صح ✅' : 'إجابة غلط ❌') + '</b> ' + txt(q.why || '', s);
        if (Object.keys(answers).length === total) {
          var right = Object.keys(answers).filter(function (k) { return answers[k]; }).length;
          var sc = app.querySelector('.score');
          sc.hidden = false;
          sc.textContent = 'نتيجتك: ' + right + ' من ' + total + (right === total ? ' — ممتاز! 🎉' : ' — راجع الدرس تاني وجرّب.');
          if (!quizSaved && total > 0 && (right / total) >= 0.6) {
            /* عدّى الكويز (٦٠٪ أو أكتر) = الدرس اتذاكر */
            var dk = g + '/' + s + '/' + l.id;
            if (!state.done[dk]) {
              state.done[dk] = 1;
              try { save(); } catch (e) {}
              if (window.PROG) { try { window.PROG.touch(); } catch (e) {} }
              var md = app.querySelector('#markdone');
              if (md) { md.className = 'btn ghost'; md.textContent = '✅ الدرس متسجل كمذاكرة (دوس للإلغاء)'; }
            }
          }
          if (!quizSaved && window.PROG) {
            quizSaved = true;
            var wrongQ = [];
            Object.keys(answers).forEach(function (k) {
              if (!answers[k]) { var qq = l.quiz[+k]; if (qq && qq.q) wrongQ.push({ q: String(qq.q).slice(0, 300), topic: l.title }); }
            });
            try { window.PROG.record({ kind: 'quiz', g: g, s: s, t: CUR_TERM, title: l.title, score: right, total: total, wrong: wrongQ }); } catch (e) {}
          }
        }
      });
    });
    var md = document.getElementById('markdone');
    if (md) md.addEventListener('click', function () {
      var k = g + '/' + s + '/' + l.id;
      if (state.done[k]) delete state.done[k];
      else { state.done[k] = 1; if (window.PROG) { try { window.PROG.touch(); } catch (e) {} } }
      save(); renderLesson(g, s, id);
    });
  }

  function renderExamList(g, s) {
    var sb = subj(g, s);
    if (!sb || !sb.exams || !sb.exams.length) return renderExam(g, s);
    var list = sb.exams.map(function (p0, i) {
      var p = (window.ADMIN && window.ADMIN.applyPaper) ? (function () { try { return window.ADMIN.applyPaper(g, s, p0); } catch (e) { return p0; } })() : p0;
      var mins = (p.header && (p.header["الزمن"] || p.header["Time"])) || '';
      var marks = (p.header && (p.header["الدرجة الكلية"] || p.header["Total"])) || '';
      return '<a class="card" href="#/' + g + T() + '/' + s + '/exam/' + p.id + '"><div class="row">' +
        '<div class="lesson-num">' + (i + 1) + '</div>' +
        '<div><h3 style="font-size:16.5px">' + esc(p.title) + '</h3>' +
        '<div class="meta">' + esc([marks, mins].filter(Boolean).join(' · ')) + '</div></div>' +
        '<span class="chev">‹</span></div></a>';
    }).join('');
    var govList = '';
    if (window.GOV) {
      var gv = window.GOV.papers(g, s, sb, CUR_TERM);
      if (gv.length) {
        govList = '<h2 class="sec">على نمط امتحانات المحافظات</h2>' +
          '<p class="sub">' + esc(window.GOV.NOTE) + '</p>' +
          '<div class="grid">' + gv.map(function (p, i) {
            var mins = (p.header && (p.header['الزمن'] || p.header['Time'])) || '';
            var marks = (p.header && (p.header['الدرجة الكلية'] || p.header['Total'])) || '';
            return '<a class="card" href="#/' + g + T() + '/' + s + '/exam/' + p.id + '"><div class="row">' +
              '<div class="lesson-num">' + (i + 1) + '</div>' +
              '<div><h3 style="font-size:16.5px">' + esc(p.title) + '</h3>' +
              '<div class="meta">' + esc([marks, mins].filter(Boolean).join(' · ')) + '</div></div>' +
              '<span class="chev">‹</span></div></a>';
          }).join('') + '</div>';
      }
    }
    app.innerHTML = header('امتحانات ' + sb.name, GRADE_TITLES[g], '#/' + g + T() + '/' + s) +
      '<div class="wrap"><h1 class="page">أوراق الامتحان</h1>' + gradeStrip(g, s) +
      '<p class="sub">كل ورقة بنفس ترتيب ورقة الوزارة: بيانات الورقة، ثم الأسئلة بالدرجات، وفي الآخر الإجابة النموذجية.</p>' +
      '<div class="card" style="margin:0 0 14px;border-color:#b91c1c"><div class="row" style="align-items:center;gap:10px">' +
      '<div class="ico" style="background:#241a1a;color:#fca5a5">🎓</div>' +
      '<div style="flex:1"><h3 style="font-size:17px">امتحان رسمي زي الوزارة</h3>' +
      '<div class="meta">ورقة بيضاء بشكل ورقة الوزارة · وقتها الكامل · تسليم أوتوماتيك لما الوقت يخلص</div></div>' +
      '<button class="btn" id="mostart">ابدأ</button></div></div>' +
      '<div class="grid">' + list + '</div>' + govList + '</div>';
    var mb = app.querySelector('#mostart');
    if (mb) mb.onclick = function () { startAttempt(g, s, sb.exams[0].id, 'ministry'); };
  }

  /* ===== أوضاع ورقة الامتحان: تدريب / امتحان ===== */
  var VERSION = 'v171';
  var paperView = 'train';
  var freshPaperEntry = false;
  var examState = { pid: null, answers: {}, texts: {}, left: 0, timer: null, submitted: false, total: 0, mcqTotal: 0, used: 0 };

  function newExamState(pk, p) {
    return {
      pid: pk, answers: {}, texts: {},
      left: durMin(p && p.header && p.header['الزمن']) * 60,
      timer: null, submitted: false, total: 0, mcqTotal: 0, used: 0
    };
  }
  /* بداية محاولة جديدة على نفس الورقة */
  function startAttempt(g, s, pid, view) {
    var sb = subj(g, s), p = null;
    if (s === 'full') p = buildFullPaper(g);
    else if (s === 'drill') p = buildDrillPaper();
    else if (sb && sb.exams) sb.exams.forEach(function (x) { if (x.id === pid) p = x; });
    clearExamTimer();
    paperView = (view === 'ministry') ? 'ministry' : 'exam';
    examState = newExamState((CUR_TERM === 't2' ? 't2' : 't1') + ':' + pid, p);
    renderPaper(g, s, pid);
  }

  function toNum(x) {
    var t = String(x || '').replace(/[\u0660-\u0669]/g, function (d) { return String.fromCharCode(d.charCodeAt(0) - 1632 + 48); });
    var m = t.match(/\d+/);
    return m ? +m[0] : 0;
  }
  function durMin(x) {
    var t = String(x || ''), m = toNum(t);
    if (/ساع/.test(t)) { m = /ساعتان|ساعتين/.test(t) ? 120 : 60; if (/نصف/.test(t)) m += 30; return m; }
    if (/دقيق/.test(t)) return m || 60;
    return m || 60;
  }
  function perItem(sec) { var mk = toNum(sec.marks); return sec.items.length ? mk / sec.items.length : 0; }
  function fmtClock(sec) {
    var m = Math.floor(sec / 60), r = sec % 60;
    return (m < 10 ? '0' : '') + m + ':' + (r < 10 ? '0' : '') + r;
  }
  function clearExamTimer() { if (examState.timer) { clearInterval(examState.timer); examState.timer = null; } }

  function seededShuffle(arr, seed) {
    var a = arr.slice(), x = seed || 1;
    function rnd() { x = (x * 1103515245 + 12345) & 0x7fffffff; return x / 0x7fffffff; }
    for (var i = a.length - 1; i > 0; i--) {
      var j = Math.floor(rnd() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t;
    }
    return a;
  }
  /* امتحان شامل: ٤ أسئلة من كل مادة في الصف والترم الحاليين */
  function buildFullPaper(g) {
    var d = grade(g);
    var subs = (d && d.subjects) ? d.subjects : {};
    var today = new Date();
    var seed = g.charCodeAt(1) * 7919 + (CUR_TERM === 't2' ? 104729 : 0) +
      today.getFullYear() * 373 + (today.getMonth() + 1) * 31 + today.getDate();
    var sections = [], used = {};
    SUBJECTS.forEach(function (s) {
      var sb = subs[s];
      if (!sb) return;
      var pool = [];
      (sb.exams || []).forEach(function (p) {
        (p.sections || []).forEach(function (sec) {
          (sec.items || []).forEach(function (it) {
            if (!it.o || typeof it.a !== 'number') return;
            var q = String(it.q || '');
            if (!q || used[q]) return;
            pool.push({ it: it, q: q });
          });
        });
      });
      if (!pool.length) return;
      var picked = seededShuffle(pool, seed + s.charCodeAt(0) * 17 + s.charCodeAt(1) * 3).slice(0, 4);
      picked.forEach(function (x) { used[x.q] = 1; });
      if (!picked.length) return;
      sections.push({
        name: (sb.icon ? sb.icon + ' ' : '') + (sb.name || SUBJ_TITLES[s]),
        marks: '٤ درجات',
        items: picked.map(function (x) { return { q: x.it.q, o: x.it.o, a: x.it.a, why: x.it.why }; })
      });
    });
    var n = sections.reduce(function (k, sec) { return k + sec.items.length; }, 0);
    return {
      id: 'full',
      title: 'امتحان شامل — ' + GRADE_TITLES[g],
      header: {
        'المادة': 'كل المواد (' + sections.length + ' مواد)',
        'الصف': GRADE_TITLES[g],
        'الترم': termLabel(CUR_TERM),
        'عدد الأسئلة': n + ' سؤال اختيار من متعدد',
        'الدرجة الكلية': '٢٠ درجة',
        'الزمن': '٣٠ دقيقة'
      },
      sections: sections
    };
  }

  function gradeLabel(g) { return GRADE_TITLES[g] || 'كل الصفوف'; }

  /* تدريب على اللي بيغلط فيه: أسئلة جديدة من نفس الموضوعات */
  function buildDrillPaper() {
    var weak = (window.PROG && window.PROG.weakList) ? window.PROG.weakList() : [];
    if (!weak.length) return null;
    var seen = {}, usedQ = {};
    weak.forEach(function (w) { (w.texts || []).forEach(function (t) { usedQ[String(t).trim()] = 1; }); });
    var groups = {};
    weak.forEach(function (w) {
      var gk = w.g + '|' + w.s + '|' + w.t;
      if (!groups[gk]) groups[gk] = { g: w.g, s: w.s, t: w.t, topics: [], score: 0, texts: [] };
      if (w.topic) groups[gk].topics.push(String(w.topic));
      groups[gk].score += (w.wrong * 2 + w.low);
      groups[gk].texts = groups[gk].texts.concat(w.texts || []);
    });
    var grouped = Object.keys(groups).map(function (k) { return groups[k]; })
      .sort(function (a, b) { return b.score - a.score; });
    var sections = [], count = 0;
    grouped.forEach(function (w) {
      if (count >= 10) return;
      var d = rawGrade(w.g);
      if (!d) return;
      var m = (w.t === 't2') ? (d.t2 || {}) : (d.subjects || {});
      var sb = m[w.s];
      if (!sb || !sb.exams) return;
      var pool = [];
      sb.exams.forEach(function (p0) {
        var p = p0;
        if (window.ADMIN && window.ADMIN.applyPaper) { try { p = window.ADMIN.applyPaper(w.g, w.s, p0); } catch (e) {} }
        (p.sections || []).forEach(function (sec) {
          var same = w.topics.some(function (tp) { return tp && String(sec.name || '').indexOf(String(tp).slice(0, 10)) >= 0; });
          (sec.items || []).forEach(function (it) {
            if (!it.o || typeof it.a !== 'number') return;
            var q = String(it.q || '').trim();
            if (!q || usedQ[q] || seen[q]) return;
            pool.push({ it: it, q: q, same: same });
          });
        });
      });
      if (window.QBANK && window.QBANK.forTopic) {
        w.topics.forEach(function (tp) {
          if (!tp) return;
          var gen = [];
          try { gen = window.QBANK.forTopic(w.g, w.s, tp, w.t) || []; } catch (e) { gen = []; }
          gen.forEach(function (q) {
            var qq = String(q && q.q || '').trim();
            if (!qq || usedQ[qq] || seen[qq]) return;
            if (!q.o || typeof q.a !== 'number') return;
            pool.push({ it: { q: qq, o: q.o, a: q.a, why: q.why }, q: qq, same: true });
          });
        });
      }
      if (!pool.length) return;
      pool.sort(function (a, b) { return (b.same ? 1 : 0) - (a.same ? 1 : 0); });
      var want = Math.min(10 - count, Math.max(3, Math.ceil(10 / Math.max(1, grouped.length))));
      var picked = pool.slice(0, want);
      picked.forEach(function (x) { seen[x.q] = 1; });
      if (!picked.length) return;
      count += picked.length;
      sections.push({
        name: (sb.icon ? sb.icon + ' ' : '') + (sb.name || SUBJ_TITLES[w.s]) + ' · ' + gradeLabel(w.g),
        marks: picked.length + ' درجات',
        items: picked.map(function (x) { return { q: x.it.q, o: x.it.o, a: x.it.a, why: x.it.why }; })
      });
    });
    if (!sections.length) return null;
    return {
      id: 'drill',
      title: 'تدريب على اللي بغلط فيه',
      header: {
        'المادة': 'الموضوعات اللي غلطت فيها',
        'عدد الأسئلة': count + ' سؤال اختيار من متعدد',
        'الدرجة الكلية': count + ' درجة',
        'الزمن': '١٥ دقيقة'
      },
      sections: sections
    };
  }

  /* ورقة إجابة (بابل شيت) — بتظهر في الطباعة بس */
  function bubbleSheet(p) {
    var rows = '';
    var n = 0;
    (p.sections || []).forEach(function (sec, si) {
      (sec.items || []).forEach(function (it, ii) {
        if (!it.o) return;
        n++;
        var cells = '';
        for (var i = 0; i < it.o.length; i++) cells += '<span class="bub"><b>' + (OLET[i] || (i + 1)) + '</b></span>';
        rows += '<div class="brow"><span class="bnum">' + (si + 1) + '.' + (ii + 1) + '</span>' + cells + '</div>';
      });
    });
    if (!n) return '';
    return '<div class="bubblesheet"><h3>ورقة الإجابة — ظلّل الدايرة الصح</h3>' +
      '<div class="bgrid">' + rows + '</div>' +
      '<div class="bnote">اسم الطالب: ............................................ رقم الجلوس: ................</div></div>';
  }

  function renderPaper(g, s, pid) {
    var sb = subj(g, s), p = null;
    if (s === 'full') { sb = { name: 'امتحان شامل', icon: '🏁' }; p = buildFullPaper(g); }
    else if (s === 'drill') {
      p = buildDrillPaper();
      if (!p) {
        app.innerHTML = header('تدريب على أخطائك', '', '#/me') +
          '<div class="wrap"><div class="empty">لسه مفيش غلطات متسجلة. حل ورقة امتحان أو كويز درس الأول — وبعدها هجهّزلك تدريب على نفس الموضوعات اللي غلطت فيها.</div>' +
          '<div style="display:flex;gap:10px;flex-wrap:wrap;margin-top:14px"><a class="btn" href="#/' + myGrade() + '/t1">حل امتحان</a><a class="btn ghost" href="#/">الرئيسية</a></div></div>';
        decorate();
        return;
      }
      sb = { name: 'تدريب على أخطائك', icon: '🎯' };
    }
    else if (sb && sb.exams) sb.exams.forEach(function (x) { if (x.id === pid) p = x; });
    if (!p && window.GOV && sb) p = window.GOV.find(g, s, pid, sb, CUR_TERM);
    if (p && window.ADMIN && window.ADMIN.applyPaper) { try { p = window.ADMIN.applyPaper(g, s, p); } catch (e) {} }
    if (p) { try { p = shufflePaper(p); } catch (e) {} }
    var backHref = (s === 'full') ? '#/' + g + T() : (s === 'drill') ? '#/me' : '#/' + g + T() + '/' + s + '/exam';
    if (!p) { app.innerHTML = header('امتحان', '', backHref) + '<div class="wrap"><div class="empty">الورقة مش موجودة.</div></div>'; return; }
    clearExamTimer();
    var pk = (CUR_TERM === 't2' ? 't2' : 't1') + ':' + pid;
    if (freshPaperEntry) {
      freshPaperEntry = false;
      examState = newExamState(pk, p);
    } else if (examState.pid !== pk) {
      examState = newExamState(pk, p);
    }
    if (paperView === 'exam' && examState.submitted) { renderExamResult(g, s, p); return; }

    var head = p.header || {};
    var rows = Object.keys(head).map(function (k) {
      return '<tr><th>' + esc(k) + '</th><td>' + esc(head[k]) + '</td></tr>';
    }).join('');
    var modes = '<div class="modes">' +
      '<button class="mode' + (paperView === 'train' ? ' on' : '') + '" data-mode="train">تدريب</button>' +
      '<button class="mode' + (paperView === 'exam' ? ' on' : '') + '" data-mode="exam">امتحان</button>' +
      '<button class="mode' + (paperView === 'ministry' ? ' on' : '') + '" data-mode="ministry">رسمي زي الوزارة</button>' +
      '<button class="ltool printbtn" id="printpaper" type="button">اطبع الورقة / احفظ PDF</button>' +
      '</div>';
    var isMo = (paperView === 'ministry');
    var body = '<div class="wrap">';
    if (isMo) {
      body += '<div class="mo-tools">' + modes + '</div>' +
        '<div class="mofficial">' +
        '<div class="mo-ministry">الجمهورية العربية المصرية<br>وزارة التربية والتعليم</div>' +
        '<div class="mo-row"><span>الإدارة التعليمية: ............................</span><span>المدرسة: ............................</span></div>' +
        '<div class="mo-row"><span>اسم الطالب: ............................</span><span>رقم الجلوس: ................</span></div>' +
        '<div class="mo-title">' + esc(p.title) + '</div>' +
        '<table class="mo-table">' + rows + '</table>' +
        '<div class="mo-instr">تعليمات: اكتب اسمك ورقم الجلوس الأول. عدد الأسئلة والدرجات مكتوبين مع كل سؤال. الوقت المحدد ' +
        esc(String((p.header && (p.header['الزمن'] || p.header['Time'])) || '')) +
        ' — والورقة بتتسلّم لوحدها لما الوقت يخلص. راجع إجاباتك قبل التسليم.</div>' +
        '<div class="mo-timer"><span class="timer" id="extimer">⏱ ' + fmtClock(examState.left) + '</span></div>';
    } else {
      if (p.gov && window.GOV) body += '<div class="govnote">' + esc(window.GOV.NOTE) + '</div>';
      body += '<div class="printhead">' + esc(p.title) + ' · ' + esc(sb.name) + ' · ' + esc(GRADE_TITLES[g]) + ' · ' + esc(termLabel(CUR_TERM)) + '</div>' +
        '<div class="paperhead"><div class="paper-title">' + esc(p.title) + '</div>' +
        '<table class="paper-table">' + rows + '</table>' + modes + '</div>';
    }

    if (paperView === 'exam' || isMo) {
      if (!isMo) {
        body += '<div class="exambar"><span class="timer" id="extimer">⏱ ' + fmtClock(examState.left) + '</span></div>' +
          '<div class="note">في وضع الامتحان مفيش إجابات بتظهر. جاوب وخلّص وبعدين سلّم الورقة تشوف درجتك والمراجعة.</div>';
      }
      p.sections.forEach(function (sec, si) {
        body += '<div class="section"><div class="section-head"><span>' + esc(sec.name) + '</span>' +
          (sec.marks ? '<span class="badge">' + esc(arDigits(sec.marks)) + '</span>' : '') + '</div>';
        if (sec.passage) body += '<div class="passage">' + esc(sec.passage) + '</div>';
        sec.items.forEach(function (it, ii) {
          var k = si + '-' + ii;
          body += '<div class="q" data-q="' + k + '"><div class="qt">' + (si + 1) + '.' + (ii + 1) + ') ' + txt(it.q, s) + '</div>';
          if (it.o) {
            it.o.forEach(function (o, oi) {
              body += '<button class="opt xopt' + (examState.answers[k] === oi ? ' picked' : '') + '" data-q="' + k + '" data-o="' + oi + '">' + olabel(oi) + txt(o, s) + '</button>';
            });
          } else {
            body += '<textarea class="essay" data-k="' + k + '" rows="3" placeholder="اكتب إجابتك هنا…">' + esc(examState.texts[k] || '') + '</textarea>';
          }
          body += '</div>';
        });
        body += '</div>';
      });
      if (isMo) body += '<div class="mo-end">انتهت الأسئلة — بالتوفيق والنجاح</div></div>';
      body += bubbleSheet(p);
      body += '<div class="submitzone"><button class="btn" id="exsubmit" disabled>سلّم الورقة</button>' +
        '<div class="note" id="subnote">لازم تجاوب سؤال واحد على الأقل قبل التسليم — والتسليم محتاج تأكيد.</div></div>';
      body += '</div>';
      app.innerHTML = header(p.title, sb.name + ' · ' + gradeLabel(g), backHref) + body;
      wireModes(g, s, pid);
      wireExam(g, s, p);
      return;
    }

    var answers = [];
    p.sections.forEach(function (sec, si) {
      body += '<div class="section"><div class="section-head"><span>' + esc(sec.name) + '</span>' +
        (sec.marks ? '<span class="badge">' + esc(arDigits(sec.marks)) + '</span>' : '') + '</div>';
      if (sec.passage) body += '<div class="passage">' + esc(sec.passage) + '</div>';
      sec.items.forEach(function (it, ii) {
        var n = (si + 1) + '.' + (ii + 1);
        body += '<div class="q" data-q="' + si + '-' + ii + '"><div class="qt">' + n + ') ' + txt(it.q, s) + '</div>';
        if (it.o) {
          it.o.forEach(function (o, oi) { body += '<button class="opt" data-q="' + si + '-' + ii + '" data-o="' + oi + '">' + olabel(oi) + txt(o, s) + '</button>'; });
          body += '<div class="why" hidden></div>';
          answers.push({ n: n, a: it.o[it.a], why: it.why });
        } else {
          body += '<button class="reveal" data-rev="' + si + '-' + ii + '">اعرض الإجابة النموذجية</button>' +
            '<div class="answer" hidden>' + blk(it.ans, s) + '</div>';
          answers.push({ n: n, a: it.ans });
        }
        body += '</div>';
      });
      body += '</div>';
    });
    body += '<div class="modelans"><h3>الإجابة النموذجية</h3>' +
      answers.map(function (x) { return '<div class="ansrow"><b>' + esc(x.n) + '</b> ' + blk(x.a, s) + (x.why ? ' — ' + txt(x.why, s) : '') + '</div>'; }).join('') +
      '</div><div class="note">حل الورقة كاملة في وقتها الأول، وبعدين راجع بالإجابة النموذجية.</div>' + bubbleSheet(p) + '</div>';
    app.innerHTML = header(p.title, sb.name + ' · ' + gradeLabel(g), backHref) + body;
    wireModes(g, s, pid);

    Array.prototype.forEach.call(app.querySelectorAll('.opt'), function (btn) {
      btn.addEventListener('click', function () {
        var key = btn.dataset.q, oi = +btn.dataset.o;
        var parts = key.split('-'), si = +parts[0], ii = +parts[1];
        var it = p.sections[si].items[ii];
        var box = app.querySelector('.q[data-q="' + key + '"]');
        if (box.dataset.answered) return;
        box.dataset.answered = '1';
        Array.prototype.forEach.call(box.querySelectorAll('.opt'), function (b) {
          b.disabled = true;
          if (+b.dataset.o === it.a) b.classList.add('correct');
          else if (+b.dataset.o === oi) b.classList.add('wrong');
        });
        var why = box.querySelector('.why');
        why.hidden = false;
        why.innerHTML = '<b>' + (oi === it.a ? 'صح ✅' : 'غلط ❌') + '</b> ' + txt(it.why || '', s);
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

  function wireModes(g, s, pid) {
    var pb = app.querySelector('#printpaper');
    if (pb) pb.onclick = function () { printPaper(); };
    Array.prototype.forEach.call(app.querySelectorAll('.mode'), function (b) {
      b.onclick = function () {
        var want = b.dataset.mode;
        if (want === paperView && !examState.submitted) return;
        if (want === 'exam') { startAttempt(g, s, pid); return; }
        if (want === 'ministry') { startAttempt(g, s, pid, 'ministry'); return; }
        paperView = 'train';
        examState.submitted = false;
        clearExamTimer();
        renderPaper(g, s, pid);
      };
    });
  }

  function wireExam(g, s, p) {
    Array.prototype.forEach.call(app.querySelectorAll('.xopt'), function (btn) {
      btn.onclick = function () {
        var k = btn.dataset.q, oi = +btn.dataset.o;
        examState.answers[k] = oi;
        var box = app.querySelector('.q[data-q="' + k + '"]');
        Array.prototype.forEach.call(box.querySelectorAll('.xopt'), function (b) { b.classList.remove('picked'); });
        btn.classList.add('picked');
      };
    });
    Array.prototype.forEach.call(app.querySelectorAll('.essay'), function (ta) {
      ta.oninput = function () { examState.texts[ta.dataset.k] = ta.value; };
    });
    var sub = app.querySelector('#exsubmit');
    var confirmStage = false;
    function answeredCount() {
      var n = Object.keys(examState.answers || {}).length;
      Object.keys(examState.texts || {}).forEach(function (k) { if (String(examState.texts[k] || '').trim()) n++; });
      return n;
    }
    function refreshSub() {
      if (!sub) return;
      var n = answeredCount();
      sub.disabled = n === 0;
      sub.textContent = n === 0 ? 'سلّم الورقة (جاوب الأول)' : (confirmStage ? 'متأكد؟ دوس تاني للتسليم ✅' : 'سلّم الورقة');
    }
    if (sub) {
      sub.onclick = function () {
        if (answeredCount() === 0) return;
        if (!confirmStage) {
          confirmStage = true;
          refreshSub();
          setTimeout(function () { if (!examState.submitted) { confirmStage = false; refreshSub(); } }, 9000);
          return;
        }
        submitExam(g, s, p);
      };
      refreshSub();
    }
    Array.prototype.forEach.call(app.querySelectorAll('.xopt'), function (b) {
      var prev = b.onclick;
      b.onclick = function (ev) { if (prev) prev.call(b, ev); refreshSub(); };
    });
    Array.prototype.forEach.call(app.querySelectorAll('.essay'), function (ta) {
      var prevIn = ta.oninput;
      ta.oninput = function (ev) { if (prevIn) prevIn.call(ta, ev); refreshSub(); };
    });
    var el = app.querySelector('#extimer');
    examState.timer = setInterval(function () {
      examState.left--;
      if (el) el.textContent = '⏱ ' + fmtClock(Math.max(0, examState.left));
      if (examState.left <= 0) { clearExamTimer(); submitExam(g, s, p); }
    }, 1000);
  }

  /* امتحان ناجح (٥٠٪ أو أكتر) = وحدات الدروس اللي أسئلته جاية منها بتتحسب متذاكرة */
  function markUnitsStudied(g, s, p, total, mcqTotal) {
    if (!mcqTotal || (total / mcqTotal) < 0.5) return 0;
    var sb = subj(g, s);
    if (!sb) return 0;
    var umap = {};
    try { umap = (window.UNITS && window.UNITS[g + '|' + (CUR_TERM === 't2' ? 't2' : 't1') + '|' + s]) || {}; } catch (e) {}
    if (!Object.keys(umap).length) return 0;
    function words(t) {
      return String(t || '').replace(/[^\u0621-\u064Aa-zA-Z0-9 ]/g, ' ').split(/\s+/).filter(function (w) { return w.length > 3; });
    }
    var lessons = (sb.lessons || []).map(function (l) {
      var set = {};
      words((l.keys || []).join(' ') + ' ' + (l.explain || []).join(' ') + ' ' + l.title).forEach(function (w) { set[w] = 1; });
      return { id: l.id, set: set };
    });
    var units = {};
    (p.sections || []).forEach(function (sec) {
      (sec.items || []).forEach(function (it) {
        if (!it.o) return;
        var qw = words(it.q);
        if (!qw.length) return;
        var best = null;
        lessons.forEach(function (L) {
          var hit = 0;
          qw.forEach(function (w) { if (L.set[w]) hit++; });
          var sc = hit / qw.length;
          if (!best || sc > best.sc) best = { id: L.id, sc: sc };
        });
        if (best && best.sc >= 0.5 && umap[best.id]) units[umap[best.id]] = 1;
      });
    });
    var names = Object.keys(units);
    if (!names.length) return 0;
    var n = 0;
    (sb.lessons || []).forEach(function (l) {
      if (!units[umap[l.id]]) return;
      var k = g + '/' + s + '/' + l.id;
      if (!state.done[k]) { state.done[k] = 1; n++; }
    });
    if (n) {
      try { save(); } catch (e) {}
      if (window.PROG) { try { window.PROG.touch(); } catch (e) {} }
    }
    return n;
  }

  function submitExam(g, s, p) {
    clearExamTimer();
    var total = 0, mcqTotal = 0;
    p.sections.forEach(function (sec, si) {
      var pi = perItem(sec);
      sec.items.forEach(function (it, ii) {
        if (!it.o) return;
        mcqTotal += pi;
        var k = si + '-' + ii;
        if (examState.answers[k] === it.a) total += pi;
      });
    });
    examState.total = total;
    examState.mcqTotal = mcqTotal;
    /* بنسجّل الأسئلة الغلط بالتفصيل عشان «درّبني على اللي بغلط فيه» */
    var wrongList = [];
    p.sections.forEach(function (sec, si) {
      sec.items.forEach(function (it, ii) {
        if (!it.o) return;
        if (examState.answers[si + '-' + ii] === it.a) return;
        wrongList.push({ q: String(it.q || '').slice(0, 300), topic: String(sec.name || '') });
      });
    });
    examState.wrongList = wrongList.slice(0, 60);
    examState.used = durMin(p.header && p.header['الزمن']) * 60 - Math.max(0, examState.left);
    examState.submitted = true;
    examState.prevBest = null;
    if (window.PROG) {
      try {
        examState.prevBest = window.PROG.best(g, s, CUR_TERM, p.id);
        window.PROG.record({ kind: (s === 'drill') ? 'drill' : 'exam', g: g, s: s, t: CUR_TERM, pid: p.id, title: p.title, score: examState.total, total: examState.mcqTotal, used: examState.used, wrong: examState.wrongList || [] });
      } catch (e) {}
    }
    try { markUnitsStudied(g, s, p, examState.total, examState.mcqTotal); } catch (e) {}
    renderExamResult(g, s, p);
  }

  function renderExamResult(g, s, p) {
    var sb = (s === 'full') ? { name: 'امتحان شامل' } : (s === 'drill') ? { name: 'تدريب على أخطائك' } : subj(g, s);
    var head = p.header || {};
    var rows = Object.keys(head).map(function (k) {
      return '<tr><th>' + esc(k) + '</th><td>' + esc(head[k]) + '</td></tr>';
    }).join('');
    var pct = examState.mcqTotal ? Math.round(examState.total / examState.mcqTotal * 100) : 0;
    var verdict = pct >= 85 ? 'ممتاز 🎉' : pct >= 70 ? 'كويس جدًا 👏' : pct >= 50 ? 'محتاج مراجعة 📚' : 'ذاكر الورقة تاني 💪';
    var body = '<div class="wrap">' +
      '<div class="paperhead"><div class="paper-title">' + esc(p.title) + '</div>' +
      '<table class="paper-table">' + rows + '</table>' +
      '<div class="modes"><button class="mode on" data-mode="exam" id="restart">🔁 ابدأ الامتحان من جديد</button></div></div>' +
      '<div class="result"><div class="rbig">' + esc(String(Math.round(examState.total))) + ' من ' + esc(String(Math.round(examState.mcqTotal))) + '</div>' +
      '<div class="rsub">درجة أسئلة الاختيار من متعدد · ' + pct + '% · ' + verdict + '</div>' +
      '<div class="rsub">الوقت اللي خدته: ' + fmtClock(examState.used) + '</div>' +
      '<div class="rsub">' + (examState.prevBest
        ? 'أحسن نتيجة ليك قبل كده في نفس الورقة: <b>' + esc(String(Math.round(examState.prevBest.score))) + ' من ' + esc(String(Math.round(examState.prevBest.total))) + '</b>'
        : 'أول مرة تحل الورقة دي — دي نتيجتك الأولى فيها.') + '</div>' +
      '<div class="rnote">الأسئلة المقالية: تقدر تطلب تصحيح تلقائي <b>تقديري</b> (مش درجة رسمية)، والإجابة النموذجية موجودة تحت دايمًا للمقارنة.</div>' +
      '<div class="rbtns"><button class="mode on" id="again">حل تاني</button>' +
      '<button class="mode" id="totrain">رجّع لوضع التدريب</button>' +
      '<button class="mode" id="aigrade">🤖 صحّح إجاباتي المقالية</button></div></div>';

    body += '<h2 class="sec">📋 مراجعة الورقة</h2>';
    p.sections.forEach(function (sec, si) {
      body += '<div class="section"><div class="section-head"><span>' + esc(sec.name) + '</span>' +
        (sec.marks ? '<span class="badge">' + esc(arDigits(sec.marks)) + '</span>' : '') + '</div>';
      sec.items.forEach(function (it, ii) {
        var k = si + '-' + ii;
        var mine = examState.answers[k];
        var ok = it.o ? (mine === it.a) : null;
        body += '<div class="q rev' + (ok === true ? ' ok' : ok === false ? ' no' : '') + '">' +
          '<div class="qt">' + (si + 1) + '.' + (ii + 1) + ') ' + txt(it.q, s) + '</div>';
        if (it.o) {
          body += '<div class="ansline"><b>إجابتك:</b> ' + (mine === undefined ? 'مش جاوبت' : txt(it.o[mine], s)) +
            (ok === true ? ' ✅' : ok === false ? ' ❌' : '') + '</div>';
          if (ok === false) body += '<div class="ansline"><b>الصح:</b> ' + txt(it.o[it.a], s) + '</div>';
          if (it.why) body += '<div class="ansline whyline"><b>السبب:</b> ' + txt(it.why, s) + '</div>';
        } else {
          var t = (examState.texts[k] || '').trim();
          body += '<div class="ansline"><b>إجابتك:</b> ' + (t ? esc(t) : 'مش جاوبت') + '</div>';
          body += '<div class="ansline"><b>الإجابة النموذجية:</b></div><div class="answer shown">' + blk(it.ans, s) + '</div>';
          body += '<div class="aigrade" data-k="' + k + '"></div>';
        }
        body += '</div>';
      });
      body += '</div>';
    });
    body += '</div>';
    app.innerHTML = header(p.title, sb.name + ' · ' + gradeLabel(g), (s === 'full') ? '#/' + g + T() : (s === 'drill') ? '#/me' : '#/' + g + T() + '/' + s + '/exam') + body;
    var ag = app.querySelector('#again');
    if (ag) ag.onclick = function () { startAttempt(g, s, p.id); };
    var rs = app.querySelector('#restart');
    if (rs) rs.onclick = function () { startAttempt(g, s, p.id); };
    var tt = app.querySelector('#totrain');
    if (tt) tt.onclick = function () { paperView = 'train'; examState.submitted = false; renderPaper(g, s, p.id); };
    wireEssayAI(g, s, p);
  }

  /* ====== تصحيح الأسئلة المقالية بالمساعد (تقديري، وبيرجع للإجابة النموذجية لو الخدمة مش متاحة) ====== */
  function plainText(x, sb) {
    var d = document.createElement('div');
    d.innerHTML = txt(x, sb) || '';
    return String(d.textContent || '').replace(/\s+/g, ' ').trim();
  }
  function wireEssayAI(g, s, p) {
    var btn = app.querySelector('#aigrade');
    if (!btn) return;
    var items = [], map = {};
    p.sections.forEach(function (sec, si) {
      sec.items.forEach(function (it, ii) {
        if (it.o) return;
        var k = si + '-' + ii;
        var a = String((examState.texts || {})[k] || '').trim();
        if (!a) return;
        map[items.length] = k;
        items.push({
          q: plainText(it.q, s), model: plainText(it.ans, s),
          answer: a.slice(0, 1200), max: it.m || 5,
        });
      });
    });
    if (!items.length) { btn.hidden = true; return; }
    var u = String(window.JOKER_PROXY || '').replace(/\/+$/, '');
    function fail(msg) {
      btn.disabled = true;
      btn.textContent = msg || 'التصحيح التلقائي مش متاح دلوقتي — قارن بإجابتك النموذجية تحت';
    }
    var MAX_ITEMS = 9;
    var todo = items.slice(0, MAX_ITEMS);
    btn.onclick = function () {
      btn.disabled = true;
      if (!u) { fail(); return; }
      var chunks = [];
      for (var i = 0; i < todo.length; i += 3) chunks.push(todo.slice(i, i + 3));
      var ci = 0;
      function step() {
        if (ci >= chunks.length) { btn.textContent = '✅ اتصحّح — التقييم تقديري'; return; }
        var part = chunks[ci];
        btn.textContent = 'بنصحّح… (' + (ci + 1) + '/' + chunks.length + ')';
        var base = ci * 3;
        fetch(u + '/grade', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'x-joker-client': 'prep-academy-2026' },
          body: JSON.stringify({ items: part, grade: g, subject: s }),
        }).then(function (r) { return r.json(); }).then(function (d) {
          if (!d || !Array.isArray(d.results) || !d.results.length) throw new Error('no');
          d.results.forEach(function (res) {
            var k = map[base + res.i];
            var box = k && app.querySelector('.aigrade[data-k="' + k + '"]');
            if (!box) return;
            var max = res.max || 5;
            var sc = Math.max(0, Math.min(max, Number(res.score) || 0));
            box.innerHTML = '<div class="aig"><div class="aigh">تقييم تلقائي تقديري: <b>' + arDigits(String(sc)) + ' من ' + arDigits(String(max)) + '</b></div>' +
              '<div class="aigf">' + esc(res.feedback || '') + '</div></div>';
          });
          ci++;
          step();
        }).catch(function () {
          if (ci === 0) { fail(); return; }
          btn.textContent = 'اتصحّح جزء — الباقي قارن بيه بالإجابة النموذجية';
        });
      }
      step();
    };
  }

  function renderExam(g, s) {
    var sb = subj(g, s);
    if (!sb || !sb.exam) { app.innerHTML = header('امتحان', '', '#/' + g + T() + '/' + s) + '<div class="wrap"><div class="empty">الامتحان بيتجهز حالًا.</div></div>'; return; }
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
          '<div class="answer" hidden>' + txt(q.ans, s) + '</div>';
      }
      body += '</div>';
    });
    body += '<div class="note">حاول تحل الأول لوحدك في ورقة، وبعدين افتح الإجابات وصحّح لنفسك.</div></div>';
    app.innerHTML = header('امتحان نموذجي', sb.name, '#/' + g + T() + '/' + s) + body;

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

  function printPaper() {
    /* المؤقت بيفضل شغال عادي — الطباعة مش بتوقف الامتحان */
    try { window.print(); } catch (e) {}
  }

  function crash(e) {
    try { console.error(e); } catch (x) {}
    app.innerHTML = header('حصل خطأ', 'الصفحة دي مش راضية تفتح', '#/') +
      '<div class="wrap"><div class="empty">حصل خطأ غير متوقع في الصفحة دي.<br><br>' +
      '<button class="btn" id="crashreload">حدّث التطبيق</button> <a class="btn ghost" href="#/">الرئيسية</a></div></div>';
    decorate();
    var b = document.getElementById('crashreload');
    if (b) b.onclick = function () { location.reload(); };
  }

  function route() {
    try { routeNow(); } catch (e) { crash(e); }
  }
  /* صفّ الطالب: بيتحفظ أول ما يفتح أي صفحة صف، وبتبني عليه الافتراضيات */
  var MYG_KEY = 'mzakra-prep-mygrade-v1';
  function myGrade() {
    try { var v = localStorage.getItem(MYG_KEY); return (v === 'g1' || v === 'g2' || v === 'g3') ? v : 'g2'; } catch (e) { return 'g2'; }
  }
  function setMyGrade(g) {
    if (g !== 'g1' && g !== 'g2' && g !== 'g3') return;
    try { localStorage.setItem(MYG_KEY, g); } catch (e) {}
  }
  window.MYGRADE = { get: myGrade, set: setMyGrade };

  function routeNow() {
    var h = (location.hash || '#/').replace(/^#\/?/, '');
    var p = h ? h.split('/') : [];
    window.scrollTo(0, 0);
    try { if (reader.on) stopReader(); else window.speechSynthesis.cancel(); } catch (e) {}
    if (h === 'ai' && window.renderAskJoker) { window.renderAskJoker(app); decorate(); return; }
    if (window.renderChallenge && (p[0] === 'challenge' || p[0] === 'c')) { window.renderChallenge(app, p); decorate(); return; }
    if (window.PROG && p[0] === 'me') { window.PROG.renderHistory(app, header); decorate(); return; }
    if (window.REMIND && p[0] === 'remind') { window.REMIND.render(app, header); decorate(); return; }
    if (p[0] === 'report' && window.REPORT) { window.REPORT.render(app, header); decorate(); return; }
    if (p[0] === 'plan' && window.PLAN) { window.PLAN.render(app, header); decorate(); return; }
    if (p[0] === 'drill') { freshPaperEntry = true; renderPaper('all', 'drill', 'drill'); decorate(); if (window.REMIND) { try { window.REMIND.check(); } catch (e) {} } return; }
    if (window.SYNC && p[0] === 'sync') { window.SYNC.render(app, header); decorate(); return; }
    if (window.ACC && p[0] === 'account') { window.ACC.render(app, header); decorate(); return; }
    if (p[0] === 'sum' && window.SUM) { var sg = p[1] || 'g2', stm = (p[2] === 't2' ? 't2' : 't1'), ssb = p[3] || 'ar'; var sunit = (p[4] === 'u') ? p[5] : undefined; CUR_TERM = stm; window.SUM.render(app, header, sg, stm, ssb, sunit); decorate(); return; }
    if (window.MOE && p[0] === 'moe') { window.MOE.render(app, header, p); decorate(); return; }
    if (window.LISTENX && p[0] === 'listen') { window.LISTENX.render(app, header, p[1] || 'g2', p[2] === 't2' ? 't2' : 't1', p[3] || 'ar', p[4]); decorate(); return; }
    if (window.CARDS && p[0] === 'cards') { try { app.removeAttribute('data-cards'); if (!app.getAttribute('data-g')) app.setAttribute('data-g', 'g2'); if (app.getAttribute('data-s') === null) app.setAttribute('data-s', 'ar'); } catch (e) {} window.CARDS.render(app, header); decorate(); return; }
    if (window.ADMIN && p[0] === 'admin') { try { app.removeAttribute('data-edit'); app.removeAttribute('data-paper'); app.setAttribute('data-tab', 'lessons'); if (!app.getAttribute('data-g')) app.setAttribute('data-g', 'g2'); } catch (e) {} window.ADMIN.render(app, header); decorate(); return; }
    if (window.SEARCH && p[0] === 'search') {
      var qq = '';
      try { qq = decodeURIComponent(p.slice(1).join('/') || ''); } catch (e) { qq = ''; }
      window.SEARCH.render(app, header, qq); decorate(); return;
    }
    if (p[0] === 'x' && GRADE_TITLES[p[1]] && p[3] && p[4]) {
      var xt = (p[2] === 't2') ? 't2' : 't1';
      CUR_TERM = xt;
      renderExplain(p[1], xt, p[3], p[4]);
      decorate();
      if (window.REMIND) { try { window.REMIND.check(); } catch (e) {} }
      return;
    }
    var g = null, term = 't1', rest = [];
    if (p[0] === 'g1' || p[0] === 'g2' || p[0] === 'g3') setMyGrade(p[0]);
    if (p[0] && GRADE_TITLES[p[0]]) {
      g = p[0];
      if (p[1] === 't1' || p[1] === 't2') { term = p[1]; rest = p.slice(2); }
      else { rest = p.slice(1); }
    }
    CUR_TERM = term;
    var explicitTerm = (p[1] === 't1' || p[1] === 't2');
    if (!g) renderHome();
    else if (!rest.length && !explicitTerm) renderTermPicker(g);
    else if (!rest.length) renderGrade(g);
    else if (rest.length === 1 && rest[0] === 'full') { freshPaperEntry = true; renderPaper(g, 'full', 'full'); }
    else if (rest.length === 1) renderSubject(g, rest[0]);
    else if (rest[1] === 'exam' && rest[2]) { freshPaperEntry = true; renderPaper(g, rest[0], rest[2]); }
    else if (rest[1] === 'exam') renderExamList(g, rest[0]);
    else renderLesson(g, rest[0], rest[1]);
    decorate();
    if (window.REMIND) { try { window.REMIND.check(); } catch (e) {} }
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

  window.addEventListener('error', function () {
    try {
      if (document.querySelector('.crashbar')) return;
      var b = document.createElement('div');
      b.className = 'crashbar';
      b.style.cssText = 'position:fixed;bottom:0;left:0;right:0;background:#7f1d1d;color:#fff;padding:10px 14px;font-size:14px;text-align:center;z-index:99';
      b.innerHTML = 'حصل خطأ غير متوقع — <button id="crashreload2" style="background:#fff;color:#7f1d1d;border:0;border-radius:8px;padding:6px 12px;font-family:inherit;font-weight:700">حدّث التطبيق</button>';
      document.body.appendChild(b);
      document.getElementById('crashreload2').onclick = function () { location.reload(); };
    } catch (e) {}
  });

  /* تحديث النسخة: منعيدش تحميل الصفحة لوحدنا أبدًا — بنعرض شريط هادي والطالب يدوس */
  var updateAsked = false;
  function showUpdateBar() {
    try {
      if (document.querySelector('.updatebar')) return;
      var b = document.createElement('div');
      b.className = 'updatebar';
      b.style.cssText = 'position:fixed;bottom:0;left:0;right:0;z-index:99;background:#141417;border-top:2px solid #b91c1c;color:#f4f4f5;' +
        'padding:10px 14px;display:flex;gap:10px;align-items:center;justify-content:center;flex-wrap:wrap;font-size:14px;box-shadow:0 -6px 18px rgba(0,0,0,.45)';
      b.innerHTML = '<span>فيه تحديث جديد للتطبيق</span>' +
        '<button id="updgo" style="background:#b91c1c;color:#fff;border:0;border-radius:10px;padding:8px 16px;font-family:inherit;font-weight:700;cursor:pointer">حدّث دلوقتي</button>' +
        '<button id="updx" style="background:transparent;border:1px solid #3f3f46;color:#a1a1aa;border-radius:10px;padding:8px 12px;font-family:inherit;cursor:pointer">بعدين</button>';
      document.body.appendChild(b);
      var go = document.getElementById('updgo');
      if (go) go.onclick = function () { updateAsked = true; try { location.reload(); } catch (e) {} };
      var x = document.getElementById('updx');
      if (x) x.onclick = function () { b.remove(); };
    } catch (e) {}
  }

  if ('serviceWorker' in navigator) {
    window.addEventListener('load', function () {
      function servedVersion(cb) {
        try {
          fetch('app.js?vcheck=' + Date.now(), { cache: 'no-store' }).then(function (r) { return r.text(); }).then(function (t) {
            var m = String(t).match(/VERSION\s*=\s*'([^']+)'/);
            cb(m ? m[1] : null);
          }).catch(function () { cb(null); });
        } catch (e) { cb(null); }
      }
      navigator.serviceWorker.addEventListener('controllerchange', function () {
        if (updateAsked) return;
        /* نسخة جديدة خدت السيطرة — بنسأل الطالب بس لو النسخة اللي على السيرفر مختلفة فعلاً */
        servedVersion(function (v) {
          if (v && v !== VERSION) showUpdateBar();
        });
      });
      navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' }).then(function (reg) {
        try { reg.update(); } catch (e) {}
        if (reg.waiting && navigator.serviceWorker.controller) {
          servedVersion(function (v) { if (v && v !== VERSION) showUpdateBar(); });
        }
        reg.addEventListener('updatefound', function () {
          var w = reg.installing;
          if (!w) return;
          w.addEventListener('statechange', function () {
            if (w.state === 'installed' && navigator.serviceWorker.controller) {
              try { w.postMessage({ type: 'SKIP_WAITING' }); } catch (e) {}
              showUpdateBar();
            }
          });
        });
      }).catch(function () {});
    });
  }
})();
