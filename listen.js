/* وضع تدريب الاستماع: ملف صوت من الموقع أولًا، ولو مش موجود يرجع لصوت الجهاز — listen.js */
(function () {
  function esc(s) { return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }

  function subjectOf(g, t, s) {
    var d = window.DATA && window.DATA[g];
    if (!d) return null;
    var m = (t === 't2') ? d.t2 : d.subjects;
    return m && m[s] ? m[s] : null;
  }

  var st = { on: false, i: 0, rate: 0.95, audio: null, hasFile: false, url: null };

  function stopAll() {
    st.on = false;
    try { window.speechSynthesis.cancel(); } catch (e) {}
    try { if (st.audio) { st.audio.pause(); st.audio.currentTime = 0; } } catch (e) {}
  }

  /* الصوت محفوظ في الريبو كنص base64 مقسّم أجزاء: audio/<key>.b64.1 و2 و3...
     (حد المحرر ٢٥٦ كيلو للجزء الواحد) — بنجيب الأجزاء لحد ما واحد يرجع 404 ونوصّلهم. */
  function toBlobUrl(b64) {
    var raw = atob(String(b64).replace(/\s+/g, ''));
    var u = new Uint8Array(raw.length);
    for (var i = 0; i < raw.length; i++) u[i] = raw.charCodeAt(i);
    return URL.createObjectURL(new Blob([u], { type: 'audio/mpeg' }));
  }

  function loadAudio(key, cb) {
    var parts = [], idx = 1, guard = 0;
    function finish() {
      if (!parts.length) { cb(null); return; }
      try { cb(toBlobUrl(parts.join(''))); } catch (e) { cb(null); }
    }
    function nextPart() {
      guard++;
      if (guard > 12) { finish(); return; }
      fetch('audio/' + key + '.b64.' + idx, { cache: 'force-cache' }).then(function (r) {
        if (!r.ok) throw new Error('end');
        return r.text();
      }).then(function (t) {
        parts.push(t); idx++; nextPart();
      }).catch(function () { finish(); });
    }
    /* لو فيه ملف واحد كامل (أقل من حد المحرر) بنستخدمه */
    fetch('audio/' + key + '.b64', { cache: 'force-cache' }).then(function (r) {
      if (!r.ok) throw new Error('no-single');
      return r.text();
    }).then(function (t) {
      try { cb(toBlobUrl(t)); } catch (e) { nextPart(); }
    }).catch(function () { nextPart(); });
  }

  function hasArabicVoice() {
    try {
      var vs = window.speechSynthesis.getVoices() || [];
      for (var i = 0; i < vs.length; i++) { if (/^ar/i.test(vs[i].lang || '')) return true; }
    } catch (e) {}
    return false;
  }

  function speakTTS(sentences, rate, onDone) {
    if (!('speechSynthesis' in window)) { onDone(false); return; }
    st.on = true;
    try { window.speechSynthesis.cancel(); } catch (e) {}
    var i = 0;
    function next() {
      if (!st.on) return;
      if (i >= sentences.length) { onDone(true); return; }
      var u = new SpeechSynthesisUtterance(sentences[i]);
      u.lang = 'ar-EG'; u.rate = rate || 0.95;
      var vs = window.speechSynthesis.getVoices() || [], arv = null;
      for (var k = 0; k < vs.length; k++) { if (/^ar/i.test(vs[k].lang || '')) { arv = vs[k]; break; } }
      if (arv) u.voice = arv;
      u.onend = function () { i++; next(); };
      u.onerror = function () { st.on = false; onDone(false); };
      try { window.speechSynthesis.speak(u); } catch (e) { onDone(false); }
    }
    next();
  }

  function render(mount, header, g, t, s, id) {
    var sb = subjectOf(g, t, s);
    var l = null;
    if (sb) (sb.lessons || []).forEach(function (x) { if (x.id === id) l = x; });
    if (!l) {
      mount.innerHTML = header('تدريب استماع', '', '#/' + g + '/' + t + '/' + s) + '<div class="wrap"><div class="empty">الدرس مش موجود.</div></div>';
      return;
    }
    var key = g + '-' + t + '-' + s + '-' + id;
    var passage = (l.explain || []).join(' ');
    var sents = passage.split(/(?<=[.؟!])\s+/).filter(function (x) { return x.trim().length > 2; });
    if (sents.length < 2) sents = [passage];
    var qs = (window.LISTENBANK && window.LISTENBANK[g + '|' + t + '|' + s + '|' + id]) || [];

    var body = '<div class="wrap">' +
      '<span class="pill">' + esc(sb ? sb.name : '') + ' · تدريب استماع</span>' +
      '<h1 class="page">🎧 ' + esc(l.title.replace(/^نص استماع:\s*/, '')) + '</h1>' +
      '<div class="lcard">' +
      '<p class="lnote">هتسمع النص مرة أو أكتر، والكتابة مخفية. بعد ما تخلص سماع، جاوب أسئلة الفهم اللي تحت.</p>' +
      '<audio id="laudio" controls preload="none" hidden style="width:100%;margin:8px 0"></audio>' +
      '<div class="lbtns">' +
      '<button class="btn" id="lplay">▶️ اسمع النص</button>' +
      '<button class="btn ghost" id="lpause" hidden>⏸ وقف مؤقت</button>' +
      '<button class="btn ghost" id="lagain">🔁 من الأول</button>' +
      '<button class="btn ghost" id="lslow">🐢 بطيء</button>' +
      '</div>' +
      '<div class="lnote" id="lstate">بجهّز الصوت…</div>' +
      '</div>' +
      '<div class="ltext"><div class="lcover" id="lcover">النص مخفي لحد ما تسمع<div class="lcover-btns"><button class="btn ghost small" id="lshow">اعرض النص</button></div></div>' +
      '<div class="lbody" id="lbody" hidden>' + sents.map(function (x) { return '<p>' + esc(x) + '</p>'; }).join('') + '</div></div>' +
      '<div id="lqs"></div>' +
      '</div>';

    mount.innerHTML = header(sb ? sb.name : 'استماع', 'تدريب استماع', '#/' + g + '/' + t + '/' + s) + body;

    var stateEl = mount.querySelector('#lstate');
    var qsEl = mount.querySelector('#lqs');
    var audio = mount.querySelector('#laudio');
    var playBtn = mount.querySelector('#lplay');
    var pauseBtn = mount.querySelector('#lpause');
    st.audio = audio;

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

    function finished(ok) {
      stateEl.textContent = ok ? 'خلص النص. جاوب أسئلة الفهم تحت.' : 'الصوت مش متاح — تقدر تعرض النص وتقرأه.';
      pauseBtn.hidden = true;
      showQs();
    }

    function playTTS(rate) {
      if (!hasArabicVoice()) {
        stateEl.textContent = 'مفيش ملف صوت للدرس ده، والجهاز مش لاقي صوت عربي — استخدم «اعرض النص».';
        showQs();
        return;
      }
      stateEl.textContent = 'بيسمّع…';
      pauseBtn.hidden = false;
      speakTTS(sents, rate, finished);
    }

    function play() {
      if (st.hasFile) {
        try {
          audio.play().then(function () {
            stateEl.textContent = 'بيسمّع…';
            pauseBtn.hidden = false;
          }).catch(function () { playTTS(st.rate); });
        } catch (e) { playTTS(st.rate); }
      } else { playTTS(st.rate); }
    }

    playBtn.onclick = play;
    mount.querySelector('#lagain').onclick = function () {
      if (st.hasFile) { try { audio.currentTime = 0; play(); } catch (e) { play(); } }
      else { stopAll(); playTTS(st.rate); }
    };
    mount.querySelector('#lslow').onclick = function () {
      if (st.hasFile) { try { audio.playbackRate = 0.75; audio.currentTime = 0; play(); } catch (e) { play(); } }
      else { stopAll(); playTTS(0.7); }
    };
    pauseBtn.onclick = function () {
      if (st.hasFile) {
        try {
          if (audio.paused) { audio.play(); this.textContent = '⏸ وقف مؤقت'; }
          else { audio.pause(); this.textContent = '▶️ كمّل'; }
        } catch (e) {}
        return;
      }
      try {
        if (window.speechSynthesis.paused) { window.speechSynthesis.resume(); this.textContent = '⏸ وقف مؤقت'; }
        else { window.speechSynthesis.pause(); this.textContent = '▶️ كمّل'; }
      } catch (e) {}
    };
    audio.addEventListener('ended', function () { finished(true); });
    audio.addEventListener('error', function () { st.hasFile = false; audio.hidden = true; stateEl.textContent = 'الملف مش راضي يشتغل — هنجرب صوت الجهاز.'; });
    mount.querySelector('#lshow').onclick = function () {
      var b = mount.querySelector('#lbody'), cov = mount.querySelector('#lcover');
      if (b) b.hidden = false;
      if (cov) cov.hidden = true;
      if (!qsEl.getAttribute('data-done')) { stateEl.textContent = 'عرضت النص قبل ما تسمع — الأفضل تسمع الأول وتحاول تجاوب.'; showQs(); }
    };

    loadAudio(key, function (url) {
      if (url) {
        st.hasFile = true;
        audio.src = url;
        audio.hidden = false;
        stateEl.textContent = 'الصوت جاهز — دوس «اسمع النص».';
      } else {
        stateEl.textContent = 'مفيش ملف صوت للدرس ده — هيشتغل بصوت الجهاز لو متاح.';
      }
    });

    window.addEventListener('hashchange', function once() { stopAll(); window.removeEventListener('hashchange', once); });
  }

  window.LISTENX = { render: render, stop: stopAll };
})();
