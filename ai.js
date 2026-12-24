/* اسأل الجوكر — المرحلة ١ (الواجهة بس)
   نقطة التوصيل الوحيدة بالمحرّك هي window.askJoker(payload) تحت.
   المرحلة ٢: بدّل جسم الدالة بنداء Cloudflare Worker، ومحتاجه تغيّر أي حاجة تانية. */
(function () {
  'use strict';

  var DEMO = 'أهلًا بيك يا بطل 👋 أنا الجوكر. المرحلة الأولى دي لسه واجهة بس، يعني بشوف سؤالك وباين عندي نوعه (نص / صورة / ملف / فويس) وبقولك جاهز. أول ما نوصّل المحرّك في المرحلة التانية هجاوبك بالشرح الكامل وأقراه بصوتي.';

  /* ======= نقطة التوصيل الوحيدة — المرحلة ٢ تتغيّر هنا وبس ======= */
  window.askJoker = function askJoker(payload) {
    return new Promise(function (resolve) {
      var kind = payload && payload.kind ? payload.kind : 'text';
      var line = kind === 'voice' ? 'وصلني فويسك 🎤'
        : kind === 'image' ? 'وصلتني الصورة 📷'
        : kind === 'file' ? 'وصلني الملف 📎'
        : 'سؤالك وصل';
      setTimeout(function () {
        resolve({ text: line + '\n' + DEMO, demo: true });
      }, 450);
    });
  };
  /* =============================================================== */

  var messages = [];        // في الذاكرة بس — مفيش داتابيز
  var recording = null;
  var chunks = [];
  var speakOn = true;
  var root = null;

  function el(tag, cls, html) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (html != null) e.innerHTML = html;
    return e;
  }
  function esc(s) {
    return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  }

  function speak(text) {
    if (!speakOn || !('speechSynthesis' in window)) return;
    try {
      window.speechSynthesis.cancel();
      var u = new SpeechSynthesisUtterance(text);
      u.lang = 'ar-EG';
      var vs = window.speechSynthesis.getVoices() || [];
      for (var i = 0; i < vs.length; i++) {
        if (/^ar/i.test(vs[i].lang)) { u.voice = vs[i]; break; }
      }
      u.rate = 0.98;
      u.pitch = 1;
      window.speechSynthesis.speak(u);
    } catch (e) {}
  }
  function stopSpeak() {
    try { window.speechSynthesis.cancel(); } catch (e) {}
  }

  function bubble(m) {
    var row = el('div', 'jk-row ' + (m.role === 'me' ? 'me' : 'joker'));
    var b = el('div', 'jk-bub');
    if (m.kind === 'image' && m.url) {
      var img = el('img', 'jk-img');
      img.src = m.url;
      img.alt = m.name || 'صورة';
      b.appendChild(img);
    } else if (m.kind === 'voice') {
      b.appendChild(el('div', 'jk-file', '🎤 تسجيل صوتي' + (m.dur ? ' · ' + m.dur + ' ث' : '')));
    } else if (m.kind === 'file') {
      b.appendChild(el('div', 'jk-file', '📎 ' + esc(m.name || 'ملف')));
    }
    if (m.text) {
      String(m.text).split('\n').forEach(function (line) {
        b.appendChild(el('p', null, esc(line)));
      });
    }
    row.appendChild(b);
    if (m.role !== 'me' && m.text) {
      var sp = el('button', 'jk-speak', '🔊');
      sp.title = 'اقرا الرد';
      sp.onclick = function () { speakOn = true; speak(m.text); };
      row.appendChild(sp);
    }
    return row;
  }

  function paint() {
    var list = root.querySelector('.jk-list');
    if (!list) return;
    list.innerHTML = '';
    if (!messages.length) {
      list.appendChild(el('div', 'jk-empty', 'ابعت سؤالك أو صورتك أو الملزمة اللي مش فاهمها، وأنا هشرحلك 👇'));
    }
    messages.forEach(function (m) { list.appendChild(bubble(m)); });
    list.scrollTop = list.scrollHeight;
  }

  function add(m) {
    messages.push(m);
    paint();
  }

  function send(payload) {
    add({ role: 'me', kind: payload.kind, text: payload.text || '', name: payload.name, url: payload.url, dur: payload.dur });
    var thinking = el('div', 'jk-row joker');
    thinking.appendChild(el('div', 'jk-bub jk-typing', 'الجوكر بيكتب…'));
    var list = root.querySelector('.jk-list');
    list.appendChild(thinking);
    list.scrollTop = list.scrollHeight;
    window.askJoker(payload).then(function (res) {
      thinking.remove();
      var text = (res && res.text) || 'حصلت مشكلة، جرّب تاني.';
      add({ role: 'joker', kind: 'text', text: text });
      speak(text);
    }).catch(function () {
      thinking.remove();
      add({ role: 'joker', kind: 'text', text: 'النت فصل أو حصلت مشكلة. جرّب تاني.' });
    });
  }

  function startRec(btn, status) {
    if (!navigator.mediaDevices || !window.MediaRecorder) {
      status.textContent = 'التسجيل مش مدعوم في المتصفح ده.';
      return;
    }
    navigator.mediaDevices.getUserMedia({ audio: true }).then(function (stream) {
      chunks = [];
      recording = new MediaRecorder(stream);
      var t0 = Date.now();
      recording.ondataavailable = function (e) { if (e.data && e.data.size) chunks.push(e.data); };
      recording.onstop = function () {
        var secs = Math.max(1, Math.round((Date.now() - t0) / 1000));
        stream.getTracks().forEach(function (t) { t.stop(); });
        var url = chunks.length ? URL.createObjectURL(new Blob(chunks, { type: recording.mimeType || 'audio/webm' })) : null;
        btn.classList.remove('rec');
        btn.textContent = '🎤';
        status.textContent = '';
        send({ kind: 'voice', text: '', url: url, dur: secs });
      };
      recording.start();
      btn.classList.add('rec');
      btn.textContent = '⏹';
      status.textContent = 'بسجّل… دوس ⏹ لما تخلص';
    }).catch(function () {
      status.textContent = 'محتاج إذن المايك من المتصفح عشان تسجّل.';
    });
  }

  window.renderAskJoker = function (mount) {
    root = mount;
    stopSpeak();
    root.innerHTML =
      '<header class="top"><div class="inner"><div>' +
      '<div class="brand"><span class="logo">🤖</span><span class="brand-name">اسأل الجوكر</span></div>' +
      '<div class="tag">صورة أو ملف أو فويس · والرد مكتوب وبيتقرا بصوت عربي</div>' +
      '</div></div></header>' +
      '<div class="wrap jk-wrap">' +
      '<div class="jk-bar">' +
      '<label class="jk-toggle"><input type="checkbox" id="jk-sound" checked> صوت الرد</label>' +
      '<button class="jk-stop" id="jk-stop">⏹ إيقاف الصوت</button>' +
      '<button class="jk-clear" id="jk-clear">🗑 مسح الشات</button>' +
      '</div>' +
      '<div class="jk-list"></div>' +
      '<div class="jk-status" id="jk-status"></div>' +
      '<div class="jk-composer">' +
      '<textarea id="jk-text" rows="1" placeholder="اكتب سؤالك…"></textarea>' +
      '<div class="jk-tools">' +
      '<button class="jk-tool" id="jk-img" title="صورة">📷</button>' +
      '<button class="jk-tool" id="jk-file" title="ملف">📎</button>' +
      '<button class="jk-tool" id="jk-rec" title="تسجيل فويس">🎤</button>' +
      '<button class="jk-send" id="jk-send">إرسال</button>' +
      '</div>' +
      '<input type="file" id="jk-img-in" accept="image/*" capture="environment" hidden>' +
      '<input type="file" id="jk-file-in" hidden>' +
      '</div>' +
      '<div class="note">المرحلة ١: الواجهة شغالة بالكامل، والردود تجريبية لأن المحرّك لسه مش موصّل. الرسائل بتتبقى في الصفحة بس ومبتتحفظش.</div>' +
      '</div>';

    var ta = root.querySelector('#jk-text');
    var status = root.querySelector('#jk-status');

    root.querySelector('#jk-send').onclick = function () {
      var v = ta.value.trim();
      if (!v) return;
      ta.value = '';
      send({ kind: 'text', text: v });
    };
    ta.addEventListener('keydown', function (e) {
      if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); root.querySelector('#jk-send').click(); }
    });
    root.querySelector('#jk-img').onclick = function () { root.querySelector('#jk-img-in').click(); };
    root.querySelector('#jk-file').onclick = function () { root.querySelector('#jk-file-in').click(); };
    root.querySelector('#jk-img-in').onchange = function (e) {
      var f = e.target.files && e.target.files[0];
      if (!f) return;
      send({ kind: 'image', text: '', name: f.name, url: URL.createObjectURL(f) });
      e.target.value = '';
    };
    root.querySelector('#jk-file-in').onchange = function (e) {
      var f = e.target.files && e.target.files[0];
      if (!f) return;
      send({ kind: 'file', text: '', name: f.name });
      e.target.value = '';
    };
    var recBtn = root.querySelector('#jk-rec');
    recBtn.onclick = function () {
      if (recording && recording.state === 'recording') { recording.stop(); return; }
      startRec(recBtn, status);
    };
    root.querySelector('#jk-stop').onclick = stopSpeak;
    root.querySelector('#jk-clear').onclick = function () { messages = []; stopSpeak(); paint(); };
    root.querySelector('#jk-sound').onchange = function (e) {
      speakOn = e.target.checked;
      if (!speakOn) stopSpeak();
    };
    if ('speechSynthesis' in window) {
      window.speechSynthesis.onvoiceschanged = function () {};
    }
    paint();
  };
})();
