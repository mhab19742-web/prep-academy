/* وضع تدريب الاستماع: يسمّع نص الدرس والكتابة مخفية، وبعدها أسئلة فهم — listen.js */
(function () {
  function esc(s) { return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }

  function subjectOf(g, t, s) {
    var d = window.DATA && window.DATA[g];
    if (!d) return null;
    var m = (t === 't2') ? d.t2 : d.subjects;
    return m && m[s] ? m[s] : null;
  }

  var st = { on: false, i: 0, rate: 0.95, done: false, utt: null, playing: false };

  function stop() {
    st.on = false; st.playing = false; st.i = 0;
    try { window.speechSynthesis.cancel(); } catch (e) {}
  }

  function speakAll(sentences, onDone) {
    if (!('speechSynthesis' in window)) { onDone(false); return; }
    st.on = true; st.playing = true; st.i = 0;
    try { window.speechSynthesis.cancel(); } catch (e) {}
    function next() {
      if (!st.on) return;
      if (st.i >= sentences.length) { st.playing = false; onDone(true); return; }
      var u = new SpeechSynthesisUtterance(sentences[st.i]);
      u.lang = 'ar-EG'; u.rate = st.rate;
      var vs = window.speechSynthesis.getVoices() || [];
      var arv = null;
      for (var k = 0; k < vs.length; k++) { if (/^ar/i.test(vs[k].lang || '')) { arv = vs[k]; break; } }
      if (arv) u.voice = arv;
      u.onend = function () { st.i++; next(); };
      u.onerror = function () { st.playing = false; onDone(false); };
      st.utt = u;
      try { window.speechSynthesis.speak(u); } catch (e) { onDone(false); }
    }
    next();
  }

  function render(mount, header, g, t, s, id) {
    var sb = subjectOf(g, t, s);
    var l = null;
    if (sb) (sb.lessons || []).forEach(function (x) { if (x.id === id) l = x; });
    var back = '#/' + g + '/' + t + '/' + s + '/' + (id || '');
    if (!l) {
      mount.innerHTML = header('تدريب استماع', '', '#/' + g + '/' + t + '/' + s) + '<div class="wrap"><div class="empty">الدرس مش موجود.</div></div>';
      return;
    }
    var passage = (l.explain || []).join(' ');
    var sents = passage.split(/(?<=[.؟!])\s+/).filter(function (x) { return x.trim().length > 2; });
    if (sents.length < 2) sents = [passage];
    var qs = (window.LISTENBANK && window.LISTENBANK[g + '|' + t + '|' + s + '|' + id]) || [];

    var body = '<div class="wrap">' +
      '<span class="pill">' + esc(sb ? sb.name : '') + ' · تدريب استماع</span>' +
      '<h1 class="page">🎧 ' + esc(l.title.replace(/^نص استماع:\s*/, '')) + '</h1>' +
      '<div class="lcard">' +
      '<p class="lnote">هتسمع النص مرة أو أكتر، والكتابة مخفية. بعد ما تخلص سماع، جاوب أسئلة الفهم اللي تحت.</p>' +
      '<div class="lbtns">' +
      '<button class="btn" id="lplay">▶️ اسمع النص</button>' +
      '<button class="btn ghost" id="lpause" hidden>⏸ وقف مؤقت</button>' +
      '<button class="btn ghost" id="lagain">🔁 من الأول</button>' +
      '<button class="btn ghost" id="lslow">🐢 بطيء</button>' +
      '</div>' +
      '<div class="lnote" id="lstate">لسه ما سمعتش.</div>' +
      '</div>' +
      '<div class="ltext" id="ltext"><div class="lcover">النص مخفي لحد ما تسمع<div class="lcover-btns"><button class="btn ghost small" id="lshow">اعرض النص</button></div></div>' +
      '<div class="lbody" id="lbody" hidden>' + sents.map(function (x) { return '<p>' + esc(x) + '</p>'; }).join('') + '</div></div>' +
      '<div id="lqs"></div>' +
      '</div>';

    mount.innerHTML = header(sb ? sb.name : 'استماع', 'تدريب استماع', '#/' + g + '/' + t + '/' + s) + body;

    var stateEl = mount.querySelector('#lstate');
    var qsEl = mount.querySelector('#lqs');
    var played = false;

    function showQs() {
      if (!qs.length || qsEl.getAttribute('data-done')) return;
      qsEl.setAttribute('data-done', '1');
      var h = '<h2 class="sec">❓ أسئلة الفهم</h2>';
      qs.forEach(function (q, qi) {
        h += '<div class="q" data-q="' + qi + '"><div class="qt">' + (qi + 1) + ') ' + esc(q.q) + '</div>';
        q.o.forEach(function (o, oi) { h += '<button class="opt" data-q="' + qi + '" data-o="' + oi + '">' + esc(o) + '</button>'; });
        h += '<div class="why" hidden></div></div>';
      });
      h += '<div class="score" hidden></div>';
      qsEl.innerHTML = h;
      var right = 0, answered = 0;
      Array.prototype.forEach.call(qsEl.querySelectorAll('.opt'), function (btn) {
        btn.addEventListener('click', function () {
          var qi = +btn.dataset.q, oi = +btn.dataset.o, q = qs[qi];
          var box = qsEl.querySelector('.q[data-q="' + qi + '"]');
          if (box.getAttribute('data-ans')) return;
          box.setAttribute('data-ans', '1');
          answered++;
          var ok = oi === q.a;
          if (ok) right++;
          Array.prototype.forEach.call(box.querySelectorAll('.opt'), function (b) {
            b.disabled = true;
            if (+b.dataset.o === q.a) b.classList.add('correct');
            else if (+b.dataset.o === oi) b.classList.add('wrong');
          });
          var why = box.querySelector('.why');
          why.hidden = false;
          why.innerHTML = (ok ? '✅ صح. ' : '❌ غلط. ') + esc(q.why);
          if (answered === qs.length) {
            var sc = qsEl.querySelector('.score');
            sc.hidden = false;
            sc.textContent = 'نتيجتك في الفهم: ' + right + ' من ' + qs.length;
          }
        });
      });
    }

    function hasArabicVoice() {
      try {
        var vs = window.speechSynthesis.getVoices() || [];
        for (var i = 0; i < vs.length; i++) { if (/^ar/i.test(vs[i].lang || '')) return true; }
      } catch (e) {}
      return false;
    }

    function start(rate) {
      st.rate = rate || st.rate;
      stateEl.textContent = hasArabicVoice()
        ? 'بيسمّع…'
        : 'جهازك مش لاقي صوت عربي. نزّل صوت عربي من إعدادات الجهاز (أو استخدم «اعرض النص»)، ولسه هحاول أشغّل الصوت.';
      var pb = mount.querySelector('#lpause'); if (pb) pb.hidden = false;
      speakAll(sents, function (ok) {
        played = true;
        stateEl.textContent = ok ? 'خلص النص. جاوب أسئلة الفهم تحت.' : 'الصوت مش متاح على الجهاز ده — تقدر تعرض النص وتقرأه.';
        var pb2 = mount.querySelector('#lpause'); if (pb2) pb2.hidden = true;
        showQs();
      });
    }

    mount.querySelector('#lplay').onclick = function () { start(st.rate); };
    mount.querySelector('#lagain').onclick = function () { stop(); start(st.rate); };
    mount.querySelector('#lslow').onclick = function () { stop(); start(0.7); stateEl.textContent = 'بيسمّع ببطء…'; };
    mount.querySelector('#lpause').onclick = function () {
      try {
        if (window.speechSynthesis.paused) { window.speechSynthesis.resume(); this.textContent = '⏸ وقف مؤقت'; }
        else { window.speechSynthesis.pause(); this.textContent = '▶️ كمّل'; }
      } catch (e) {}
    };
    mount.querySelector('#lshow').onclick = function () {
      var body2 = mount.querySelector('#lbody'), cov = mount.querySelector('.lcover');
      if (body2) body2.hidden = false;
      if (cov) cov.hidden = true;
      if (!played) { stateEl.textContent = 'عرضت النص قبل ما تسمع — الأفضل تسمع الأول وتحاول تجاوب.'; showQs(); }
    };
    if (qs.length) showQs();
    window.addEventListener('hashchange', function once() { stop(); window.removeEventListener('hashchange', once); });
  }

  window.LISTENX = { render: render, stop: stop };
})();
