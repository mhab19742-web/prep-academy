/* كروت المراجعة السريعة (فلاش كاردز) — من محتوى الدروس نفسه:
   تعريفات «أهم النقط» وأسئلة الكويز. اللي مش عارفه بيرجع آخر الدور. */
(function () {
  var KEY = 'mzakra-prep-cards-v1';
  var GRADES = { g1: 'الصف الأول الإعدادي', g2: 'الصف الثاني الإعدادي', g3: 'الصف الثالث الإعدادي' };
  var sess = null;

  function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
  function store() {
    try { return JSON.parse(localStorage.getItem(KEY) || '{}') || {}; } catch (e) { return {}; }
  }
  function save(st) { try { localStorage.setItem(KEY, JSON.stringify(st)); } catch (e) {} }
  function bump(id, ok) {
    var st = store();
    var r = st[id] || { k: 0, u: 0 };
    if (ok) r.k++; else r.u++;
    r.t = Date.now();
    st[id] = r;
    save(st);
  }
  function score(id) {
    var st = store(); var r = st[id];
    if (!r) return 1;              /* جديد = أولوية عالية */
    if (r.u > r.k) return 0;       /* غلط قبل كده = أول */
    return 2;                      /* عارفه = آخر */
  }

  function head(text) {
    var t = String(text || '').trim();
    var m = t.match(/^([^:،—–-]{3,45})\s*[:،—–-]\s*(.+)$/);
    if (m) return { front: m[1].trim(), back: t };
    var c = t.indexOf('،');
    if (c > 6 && c < 45) return { front: t.slice(0, c).trim(), back: t };
    return null;
  }

  /* بنجهّز الكروت من كل دروس المادة (أو كل المواد لو s فاضي) */
  function buildDeck(g, s) {
    var out = [];
    var grades = g ? [g] : ['g1', 'g2', 'g3'];
    grades.forEach(function (gg) {
      var d = window.DATA && window.DATA[gg];
      if (!d) return;
      Object.keys(d.subjects || {}).forEach(function (ss) {
        if (s && ss !== s) return;
        var sb = d.subjects[ss];
        (sb.lessons || []).forEach(function (l0) {
          var l = (window.ADMIN && window.ADMIN.apply) ? window.ADMIN.apply(gg, ss, l0) : l0;
          var base = { g: gg, s: ss, lesson: l.id, ltitle: l.title, sname: sb.name };
          (l.keys || []).forEach(function (k, i) {
            var h = head(k);
            if (!h) return;
            out.push({ id: gg + '|' + ss + '|' + l.id + '|k' + i, type: 'key',
              front: h.front, back: h.back, ctx: l.title, g: gg, s: ss, lesson: l.id });
          });
          var quizList = (window.QBANK && window.QBANK.extend) ? (function () { try { return window.QBANK.extend(gg, ss, l, 't1'); } catch (e) { return l.quiz || []; } })() : (l.quiz || []);
          quizList.forEach(function (q, i) {
            if (!q || !q.o || !q.o.length) return;
            var ans = q.o[q.a];
            if (!ans) return;
            out.push({ id: gg + '|' + ss + '|' + l.id + '|q' + i, type: 'quiz',
              front: String(q.q || ''), back: String(ans) + (q.why ? ' — ' + String(q.why) : ''), ctx: l.title, g: gg, s: ss, lesson: l.id });
          });
        });
      });
    });
    return out;
  }

  function shuffle(a) {
    for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)); var t = a[i]; a[i] = a[j]; a[j] = t; }
    return a;
  }

  function pick(deck, n) {
    var buckets = [[], [], []];
    deck.forEach(function (c) { buckets[score(c.id)].push(c); });
    var out = shuffle(buckets[0]).concat(shuffle(buckets[1])).concat(shuffle(buckets[2]));
    return out.slice(0, n);
  }

  function start(g, s, n) {
    var deck = buildDeck(g, s);
    if (!deck.length) return null;
    var cards = pick(deck, n || 15);
    sess = { cards: cards, i: 0, flipped: false, known: 0, unknown: [], total: cards.length, g: g, s: s, round: 1, requeued: 0 };
    return sess;
  }

  function render(mount, headerFn) {
    var mode = mount.getAttribute('data-cards') || '';
    var head = headerFn ? headerFn('كروت المراجعة', 'مراجعة سريعة قبل الامتحان', '#/me') : '';

    if (mode === 'run' && sess) return renderRun(mount, head, headerFn);
    if (mode === 'done' && sess) return renderDone(mount, head, headerFn);

    /* شاشة الاختيار */
    var g = mount.getAttribute('data-g') || 'g2';
    var s = mount.getAttribute('data-s') || 'ar';
    var d = window.DATA && window.DATA[g];
    var subs = d ? Object.keys(d.subjects) : [];
    var total = buildDeck(g, s).length;
    var st = store();
    var knownCount = Object.keys(st).filter(function (k) { return st[k].k > st[k].u; }).length;

    var body = '<div class="wrap"><h1 class="page">كروت المراجعة</h1>' +
      '<p class="sub">بطاقات صغيرة فيها التعريفات وأسئلة الكويز من دروسك. اقلب البطاقة، قول «أعرفها» أو «مش عارفها» — واللي مش عارفه بيرجعلك تاني في نفس الجلسة.</p>' +
      '<div class="card"><div style="display:flex;gap:10px;flex-wrap:wrap;align-items:center">' +
      '<select id="cdg" class="essay" style="max-width:190px">' +
      ['g1', 'g2', 'g3'].map(function (x) { return '<option value="' + x + '"' + (x === g ? ' selected' : '') + '>' + GRADES[x] + '</option>'; }).join('') +
      '</select><select id="cds" class="essay" style="max-width:200px">' +
      subs.map(function (k) { return '<option value="' + k + '"' + (k === s ? ' selected' : '') + '>' + esc(d.subjects[k].name) + '</option>'; }).join('') +
      '</select><span class="badge">' + total + ' بطاقة</span></div>' +
      '<div style="display:flex;gap:10px;flex-wrap:wrap;margin-top:14px">' +
      '<button class="btn" id="cdstart">ابدأ ١٥ بطاقة</button>' +
      '<button class="btn ghost" id="cdstart30">جلسة طويلة (٣٠)</button></div>' +
      '<div class="note" style="margin-top:10px">' + (knownCount ? ('عارف ' + knownCount + ' بطاقة لحد دلوقتي — البطاقات اللي مش عارفها بتيجي الأول.') : ('اختار المادة وابدأ — البطاقات بتتكوّن من دروس المادة دي.') ) + '</div></div>' +
      '<div class="note">البطاقات دي بتتكوّن من الشرح وأهم النقط والكويزات اللي في التطبيق — من غير أي حاجة جديدة من بره.</div>' +
      '<div style="display:flex;gap:10px;flex-wrap:wrap;margin-top:14px"><a class="btn ghost" href="#/me">سجلي</a><a class="btn ghost" href="#/">الرئيسية</a></div></div>';
    mount.innerHTML = head + body;

    mount.querySelector('#cdg').onchange = function () {
      mount.setAttribute('data-g', this.value);
      mount.setAttribute('data-s', '');
      mount.setAttribute('data-cards', '');
      render(mount, headerFn);
    };
    var selS = mount.querySelector('#cds');
    if (selS) selS.onchange = function () {
      mount.setAttribute('data-s', this.value);
      mount.setAttribute('data-cards', '');
      render(mount, headerFn);
    };
    mount.querySelector('#cdstart').onclick = function () {
      if (!start(g, s, 15)) { return; }
      mount.setAttribute('data-cards', 'run');
      render(mount, headerFn);
    };
    mount.querySelector('#cdstart30').onclick = function () {
      if (!start(g, s, 30)) { return; }
      mount.setAttribute('data-cards', 'run');
      render(mount, headerFn);
    };
  }

  function renderRun(mount, head, headerFn) {
    if (sess.i >= sess.cards.length) {
      mount.setAttribute('data-cards', 'done');
      return renderDone(mount, head, headerFn);
    }
    var c = sess.cards[sess.i];
    var totalLeft = sess.cards.length - sess.i;
    var body = '<div class="wrap"><h1 class="page">كروت المراجعة</h1>' +
      '<div style="display:flex;gap:10px;align-items:center;justify-content:space-between;flex-wrap:wrap">' +
      '<span class="badge">' + (sess.i + 1) + ' من ' + sess.cards.length + '</span>' +
      '<span class="meta">' + esc(c.ctx) + '</span></div>' +
      '<div id="cdcard" style="margin-top:16px;background:#141417;border:1px solid #3f3f46;border-radius:18px;padding:26px 18px;min-height:190px;display:flex;align-items:center;justify-content:center;text-align:center;cursor:pointer">' +
      '<div style="font-size:' + (sess.flipped ? '19px' : '22px') + ';font-weight:800;line-height:1.7">' + esc(sess.flipped ? c.back : c.front) + '</div></div>' +
      '<div class="note" style="text-align:center;margin-top:8px">' + (sess.flipped ? 'دوس «أعرفها» أو «مش عارفها»' : 'دوس على البطاقة عشان تشوف الإجابة') + '</div>' +
      (sess.flipped
        ? '<div style="display:flex;gap:10px;margin-top:14px"><button class="btn" id="cdknow" style="flex:1">أعرفها ✅</button><button class="btn ghost" id="cdno" style="flex:1">مش عارفها 🔁</button></div>'
        : '<button class="btn" id="cdflip" style="margin-top:14px;width:100%">اقلب البطاقة</button>') +
      '<div class="note" style="margin-top:14px">البطاقات اللي بتقول «مش عارفها» بترجع آخر الدور لحد ما تعرفها.</div>' +
      '<button class="btn ghost" id="cdclose" style="margin-top:12px">اقفل الجلسة</button></div>';
    mount.innerHTML = head + body;

    function next(ok) {
      if (ok) { bump(c.id, true); sess.known++; }
      else {
        bump(c.id, false);
        /* نرجّعها آخر الدور مرة واحدة كمان (أو مرتين لو لسه مش عارفها) */
        c.req = (c.req || 0) + 1;
        if (c.req <= 2) sess.cards.push(c);
      }
      sess.flipped = false;
      sess.i++;
      render(mount, headerFn);
    }
    var card = mount.querySelector('#cdcard');
    if (card) card.onclick = function () { sess.flipped = !sess.flipped; render(mount, headerFn); };
    var fl = mount.querySelector('#cdflip');
    if (fl) fl.onclick = function () { sess.flipped = true; render(mount, headerFn); };
    var k = mount.querySelector('#cdknow');
    if (k) k.onclick = function () { next(true); };
    var n = mount.querySelector('#cdno');
    if (n) n.onclick = function () { next(false); };
    var cl = mount.querySelector('#cdclose');
    if (cl) cl.onclick = function () { sess = null; mount.setAttribute('data-cards', ''); render(mount, headerFn); };
  }

  function renderDone(mount, head, headerFn) {
    var pct = sess.total ? Math.round(sess.known / sess.total * 100) : 0;
    var body = '<div class="wrap"><h1 class="page">خلصت الجلسة</h1>' +
      '<div class="card" style="text-align:center"><div style="font-size:44px;font-weight:800;color:#4ade80">' + pct + '%</div>' +
      '<div class="meta" style="margin-top:6px">عرفت ' + sess.known + ' من ' + sess.total + ' بطاقة من أول مرة</div></div>' +
      '<div style="display:flex;gap:10px;flex-wrap:wrap;margin-top:14px">' +
      '<button class="btn" id="cdagain">جلسة تانية</button>' +
      '<button class="btn ghost" id="cdback">اختار مادة تانية</button>' +
      '<a class="btn ghost" href="#/drill">درّبني على الغلطات</a></div>' +
      '<div class="note">اللي قلت عليه «مش عارفها» هيرجعلك في أول الجلسة الجاية.</div></div>';
    mount.innerHTML = head + body;
    var bk = mount.querySelector('#cdback');
    if (bk) bk.onclick = function () { sess = null; mount.setAttribute('data-cards', ''); render(mount, headerFn); };
    var ag = mount.querySelector('#cdagain');
    if (ag) ag.onclick = function () {
      if (!start(sess.g, sess.s, sess.total)) return;
      mount.setAttribute('data-cards', 'run');
      render(mount, headerFn);
    };
  }

  window.CARDS = { render: render, buildDeck: buildDeck };
})();
