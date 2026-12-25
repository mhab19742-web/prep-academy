/* اسأل الجوكر — المرحلة ٢: محرك بحث محلي من محتوى التطبيق نفسه (مفيش أي نداء شبكة) */
(function () {
  'use strict';

  var GRADE_NAME = { g1: 'أولى إعدادي', g2: 'تانية إعدادي', g3: 'تالتة إعدادي' };
  var SUBJ_NAME = { ar: 'اللغة العربية', en: 'English', st: 'الدراسات الاجتماعية', sc: 'العلوم', ma: 'الرياضيات' };

  var STOP = ('ايه إيه هو هي هم هما من في على عن إلى الي اللي و او أو ثم يعني مش مش عايز عاوز ازاي إزاي ليه ليش كام هل كان كانت يكون تكون '
    + 'the a an is are of to in on and or what how why who which').split(/\s+/);

  var TASHKEEL = /[\u064B-\u0652\u0670\u0640\u06D6-\u06ED]/g;
  function norm(s) {
    return String(s || '')
      .replace(TASHKEEL, '')
      .replace(/[\u0623\u0625\u0622\u0671]/g, '\u0627')
      .replace(/\u0649/g, '\u064A')
      .replace(/\u0629/g, '\u0647')
      .replace(/[\u0624]/g, '\u0648')
      .replace(/[\u0626]/g, '\u064A')
      .replace(/[\u0660-\u0669]/g, function (d) { return String.fromCharCode(d.charCodeAt(0) - 1632 + 48); })
      .toLowerCase();
  }
  function words(s) {
    return norm(s).replace(/[^\u0621-\u064A0-9a-z\s]/g, ' ').split(/\s+/).filter(function (w) {
      return w.length >= 2 && STOP.indexOf(w) < 0;
    });
  }

  /* ====== قراءة الصور (OCR) في المتصفح — tesseract.js بالعربي ====== */
  var TESS_SRC = 'https://cdn.jsdelivr.net/npm/tesseract.js@5.1.1/dist/tesseract.min.js';
  var tessLoading = null;
  function loadTess() {
    if (window.Tesseract) return Promise.resolve(window.Tesseract);
    if (tessLoading) return tessLoading;
    tessLoading = new Promise(function (resolve, reject) {
      var sc = document.createElement('script');
      sc.src = TESS_SRC;
      sc.onload = function () { window.Tesseract ? resolve(window.Tesseract) : reject(new Error('no Tesseract')); };
      sc.onerror = function () { reject(new Error('script failed')); };
      document.head.appendChild(sc);
    });
    return tessLoading;
  }
  function ocrImage(file, onProgress) {
    return loadTess().then(function (T) {
      return T.recognize(file, 'ara', {
        logger: function (m) {
          if (onProgress && m && m.status === 'recognizing text') onProgress(Math.round((m.progress || 0) * 100));
        }
      });
    }).then(function (res) {
      return ((res && res.data && res.data.text) || '').replace(/\s+/g, ' ').trim();
    });
  }

  var INDEX = null;  var INDEX = null;

  function addDoc(list, doc) { if (doc.text && doc.text.trim().length > 20) list.push(doc); }

  function buildIndex() {
    if (INDEX) return INDEX;
    INDEX = [];
    var DATA = window.DATA || {};
    Object.keys(DATA).forEach(function (g) {
      var gr = DATA[g]; if (!gr || !gr.subjects) return;
      Object.keys(gr.subjects).forEach(function (s) {
        var sb = gr.subjects[s]; if (!sb || !sb.lessons) return;
        (sb.lessons || []).forEach(function (l) {
          var parts = [l.title].concat(l.explain || []).concat(l.keys || []);
          (l.quiz || []).forEach(function (q) {
            parts.push(q.q);
            (q.o || []).forEach(function (o) { parts.push(o); });
            if (q.why) parts.push(q.why);
          });
          addDoc(INDEX, {
            g: g, s: s, kind: 'lesson', id: l.id,
            title: l.title,
            href: '#/' + g + '/' + s + '/' + l.id,
            label: GRADE_NAME[g] + ' · ' + SUBJ_NAME[s],
            text: parts.join(' \n '),
            excerpt: (l.explain && l.explain[0]) || ''
          });
        });
        (sb.exams || []).forEach(function (p) {
          var parts = [p.title];
          (p.sections || []).forEach(function (sec) {
            if (sec.passage) parts.push(sec.passage);
            (sec.items || []).forEach(function (it) {
              if (it.q) parts.push(it.q);
              (it.o || []).forEach(function (o) { parts.push(o); });
              if (it.ans) parts.push(it.ans);
              if (it.why) parts.push(it.why);
            });
          });
          addDoc(INDEX, {
            g: g, s: s, kind: 'exam', id: p.id,
            title: p.title,
            href: '#/' + g + '/' + s + '/exam/' + p.id,
            label: GRADE_NAME[g] + ' · ' + SUBJ_NAME[s] + ' · ورقة امتحان',
            text: parts.join(' \n '),
            excerpt: ''
          });
        });
      });
    });
    INDEX.forEach(function (d) {
      d.ntitle = norm(d.title);
      d.nbody = norm(d.text);
    });
    return INDEX;
  }

  function search(q) {
    var idx = buildIndex();
    var toks = words(q);
    if (!toks.length) return [];
    var scored = [];
    idx.forEach(function (d) {
      var score = 0, hits = 0;
      toks.forEach(function (t) {
        var inTitle = d.ntitle.indexOf(t) >= 0;
        var inBody = d.nbody.indexOf(t) >= 0;
        if (!inTitle && !inBody) return;
        hits++;
        score += inTitle ? 12 : 1;
        if (inBody) {
          var n = d.nbody.split(t).length - 1;
          score += Math.min(n, 6) * 0.6;
        }
      });
      if (!hits) return;
      if (d.kind === 'lesson') score += 2;
      scored.push({ d: d, score: score + hits * 2 });
    });
    scored.sort(function (a, b) { return b.score - a.score; });
    var best = scored.length ? scored[0].score : 0;
    if (!scored.length || best < 7) return [];
    var lessons = scored.filter(function (x) { return x.d.kind === 'lesson' && x.score >= best * 0.45; });
    var pick = lessons.length ? lessons : scored;
    return pick.slice(0, 3).map(function (x) { return x.d; });
  }

  function snippet(d, q) {
    var toks = words(q);
    var src = String(d.excerpt || d.text || '');
    var plain = src.replace(/\s*\n\s*/g, ' ');
    var low = norm(plain);
    var at = -1;
    toks.forEach(function (t) {
      var i = low.indexOf(t);
      if (i >= 0 && (at < 0 || i < at)) at = i;
    });
    if (at < 0) return plain.slice(0, 220);
    var start = Math.max(0, at - 60);
    var out = plain.slice(start, start + 260);
    return (start > 0 ? '…' : '') + out + (plain.length > start + 260 ? '…' : '');
  }

  /* ======= نقطة التوصيل الوحيدة: askJoker(payload) ======= */
  /* ====== الموديل (Pollinations — من غير مفتاح) ====== */
  var SYSTEM = 'انت مساعد ودود اسمه «الجوكر»، بتتكلم مصري بسيط، وبتساعد طالب في الإعدادي. '
    + 'جاوب على أي سؤال ييجي: دراسي أو عام أو كلام عادي. '
    + 'لو حد سلّم عليك أو قال «عامل إيه» رد عليه رد إنساني طبيعي وسأله هو عامل إيه أو ساعده في اللي محتاجه. '
    + 'لو السؤال دراسي اشرح ببساطة وبمثال، ولو الحل على خطوات رقّمها. '
    + 'فقرات قصيرة، من غير حشو، ومتألّفش معلومة.';

  function proxyUrl() {
    var u = (window.JOKER_PROXY || '').trim();
    if (!u) return '';
    return u.replace(/\/+$/, '') + '/chat';
  }
  /* السلسلة: موديل بمفتاح المستخدم (عن طريق الـworker) -> موديل مجاني -> بحث محلي -> «مش قادر دلوقتي» */
  var PROVIDERS = [];
  (function () {
    var u = proxyUrl();
    if (u) {
      PROVIDERS.push({
        name: 'worker', url: u, timeout: 12000, parse: 'text',
        headers: { 'x-joker-client': 'prep-academy-2026' },
        build: function (q) { return { text: q }; }
      });
    }
  })();
  PROVIDERS.push(
    {
      name: 'ovh',
      url: 'https://oai.endpoints.kepler.ai.cloud.ovh.net/v1/chat/completions',
      build: function (q) {
        return { model: 'Meta-Llama-3_3-70B-Instruct', max_tokens: 900, messages: [{ role: 'system', content: SYSTEM }, { role: 'user', content: q }] };
      }
    }
  );

  /* الموديل ساعات بيكتب المعادلات بصيغة LaTeX — بنشيل العلامات تسيب المعادلة مفهومة */
  function tidyMath(t) {
    return String(t || '')
      .replace(/\\\[([\s\S]*?)\\\]/g, '$1')
      .replace(/\\\(([\s\S]*?)\\\)/g, '$1')
      .replace(/\$\$([\s\S]*?)\$\$/g, '$1')
      .replace(/\\text\{([^{}]*)\}/g, '$1')
      .replace(/\\mathrm\{([^{}]*)\}/g, '$1')
      .replace(/\\frac\{([^{}]*)\}\{([^{}]*)\}/g, '$1/$2')
      .replace(/\\Delta/g, 'Δ').replace(/\\times/g, '×').replace(/\\div/g, '÷')
      .replace(/\\cdot/g, '·').replace(/\\approx/g, '≈')
      .replace(/\\le/g, '≤').replace(/\\ge/g, '≥').replace(/\\%/g, '%')
      .replace(/\\([A-Za-z]+)/g, '$1')
      .replace(/[ \t]{2,}/g, ' ');
  }

  function hasArabic(t) { return /[\u0600-\u06FF]/.test(String(t || '')); }
  /* رد مش عربي أو فيه رموز بايظة = فشل، نكمّل على اللي بعده */
  function usable(txt, q) {
    if (!txt) return false;
    if (/\uFFFD/.test(txt)) return false;
    if (hasArabic(q) && !hasArabic(txt)) return false;
    return true;
  }

  function callProvider(p, q, timeoutMs) {
    var ctl = new AbortController();
    var timer = setTimeout(function () { ctl.abort(); }, timeoutMs);
    var hdrs = { 'Content-Type': 'application/json' };
    if (p.headers) for (var hk in p.headers) if (p.headers.hasOwnProperty(hk)) hdrs[hk] = p.headers[hk];
    return fetch(p.url, {
      method: 'POST',
      headers: hdrs,
      signal: ctl.signal,
      body: JSON.stringify(p.build(q))
    }).then(function (r) {
      clearTimeout(timer);
      if (!r.ok) {
        return r.json().catch(function () { return {}; }).then(function (d) {
          var e = new Error(p.name + ' HTTP ' + r.status);
          e.status = r.status;
          e.code = (d && d.error) || '';
          throw e;
        });
      }
      return r.json();
    }).then(function (d) {
      var txt = p.parse === 'text'
        ? (d && d.text)
        : (d && d.choices && d.choices[0] && d.choices[0].message && d.choices[0].message.content);
      txt = (txt || '').trim();
      if (!txt) throw new Error(p.name + ' empty');
      if (!usable(txt, q)) throw new Error(p.name + ' unusable');
      return txt;
    });
  }

  function askModel(q, i) {
    i = i || 0;
    if (i >= PROVIDERS.length) return Promise.reject(new Error('all failed'));
    return callProvider(PROVIDERS[i], q, PROVIDERS[i].timeout || 8500).catch(function (e) {
      if (e && e.code === 'visitor_cap') throw e;   /* كاب الزائر: منلفّش على موديل تاني */
      if (i + 1 < PROVIDERS.length) return askModel(q, i + 1);
      throw e;
    });
  }

  window.askJoker = function askJoker(payload) {
    return new Promise(function (resolve) {
      var kind = (payload && payload.kind) || 'text';
      if (kind === 'image') return resolve({ text: 'ابعت الصورة وأنا هقرا اللي فيها.' });
      if (kind === 'file') return resolve({ text: 'مش بفتح الملفات — صوّر الورقة وابعتها صورة، أو اكتب سؤالك.' });
      var q = (payload && payload.text) || '';
      if (!q.trim()) return resolve({ text: 'اكتب سؤالك الأول.' });

      askModel(q).then(function (txt) {
        resolve({ text: tidyMath(txt) });
      }).catch(function (e) {
        if (e && e.code === 'visitor_cap') {
          resolve({
            text: 'وصلت لحد الأسئلة المجانية بتاعتك النهاردة 🙏 جرّب تاني بكرة، أو دوّر على الدرس في التطبيق دلوقتي — البحث في الدروس شغال عادي ومش بياخد من حصتك.',
            searchFor: q
          });
          return;
        }
        resolve({
          text: 'مش قادر أوصل للموديل دلوقتي. جرّب تاني بعد شوية.',
          searchFor: q
        });
      });
    });
  };

  function localAnswer(q, prefix) {
    var found = search(q);
    if (!found.length) {
      return { text: 'مفيش درس فيه الكلام ده، جرّب تسأل بكلمة تانية.' };
    }
    var lines = [];
    if (prefix) lines.push(prefix);
    found.forEach(function (d, i) {
      lines.push((i === 0 ? 'لقيت الدرس ده: ' : 'وكمان: ') + d.title + ' — ' + d.label);
      var sn = snippet(d, q);
      if (sn) lines.push(sn);
    });
    return { text: lines.join('\n'), link: found[0].href, linkText: 'افتح الدرس: ' + found[0].title };
  }
  /* ======================================================= */

  var messages = [];
  var speakOn = true;
  var root = null;
  var recog = null;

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
      var u = new SpeechSynthesisUtterance(String(text).replace(/#\/[^\s]+/g, ''));
      u.lang = 'ar-EG';
      var vs = window.speechSynthesis.getVoices() || [];
      for (var i = 0; i < vs.length; i++) {
        if (/^ar/i.test(vs[i].lang)) { u.voice = vs[i]; break; }
      }
      u.rate = 0.98;
      window.speechSynthesis.speak(u);
    } catch (e) {}
  }
  function stopSpeak() { try { window.speechSynthesis.cancel(); } catch (e) {} }

  function md(t) {
    return String(t)
      .replace(/\*\*(.+?)\*\*/g, '$1')
      .replace(/__(.+?)__/g, '$1')
      .replace(/`([^`]+)`/g, '$1')
      .replace(/^#{1,6}\s*/gm, '')
      .replace(/\*+/g, '');
  }
  function bubble(m) {
    var row = el('div', 'jk-row ' + (m.role === 'me' ? 'me' : 'joker'));
    var b = el('div', 'jk-bub');
    if (m.kind === 'image' && m.url) {
      var img = el('img', 'jk-img');
      img.src = m.url; img.alt = m.name || 'صورة';
      b.appendChild(img);
    } else if (m.kind === 'voice') {
      b.appendChild(el('div', 'jk-file', '🎤 ' + esc(m.text || 'تسجيل صوتي')));
    } else if (m.kind === 'file') {
      b.appendChild(el('div', 'jk-file', '📎 ' + esc(m.name || 'ملف')));
    }
    if (m.text && m.kind !== 'voice') {
      md(String(m.text)).split('\n').forEach(function (line) {
        if (line.trim()) b.appendChild(el('p', null, esc(line)));
      });
    }
    if (m.link) {
      var a = el('a', 'jk-link', esc(m.linkText || 'افتح الدرس'));
      a.href = m.link;
      b.appendChild(a);
    }
    if (m.searchFor) {
      var sb2 = el('button', 'jk-link jk-searchbtn', 'أو دوّر في الدروس');
      sb2.onclick = function () { runLessonSearch(m.searchFor); };
      b.appendChild(sb2);
    }
    row.appendChild(b);
    if (m.role !== 'me' && m.text) {
      var sp = el('button', 'jk-speak', '🔊');
      sp.title = 'اسمع الرد';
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
      list.appendChild(el('div', 'jk-empty', 'ابعت رسالتك — بالكتابة أو بالصوت أو بصورة — وأنا هرد عليك 👇'));
    }
    messages.forEach(function (m) { list.appendChild(bubble(m)); });
    list.scrollTop = list.scrollHeight;
  }

  function add(m) { messages.push(m); paint(); }

  function send(payload) {
    add({ role: 'me', kind: payload.kind, text: payload.text || '', name: payload.name, url: payload.url });
    var thinking = el('div', 'jk-row joker');
    thinking.appendChild(el('div', 'jk-bub jk-typing', 'بفكر…'));
    var list = root.querySelector('.jk-list');
    list.appendChild(thinking);
    list.scrollTop = list.scrollHeight;
    window.askJoker(payload).then(function (res) {
      thinking.remove();
      var text = (res && res.text) || 'حصلت مشكلة، جرّب تاني.';
      add({ role: 'joker', kind: 'text', text: text, link: res.link, linkText: res.linkText });
      if (!res.noSpeak) speak(text);
    }).catch(function () {
      thinking.remove();
      add({ role: 'joker', kind: 'text', text: 'حصلت مشكلة، جرّب تاني.' });
    });
  }

  function send(payload) {
    if (payload.kind === 'image' && payload.file) return sendImage(payload);
    add({ role: 'me', kind: payload.kind, text: payload.text || '', name: payload.name, url: payload.url });
    askText(payload.text || '');
  }

  function sendImage(payload) {
    add({ role: 'me', kind: 'image', name: payload.name, url: payload.url });
    var list = root.querySelector('.jk-list');
    var thinking = el('div', 'jk-row joker');
    var bub = el('div', 'jk-bub jk-typing', 'بقرا اللي في الصورة… 0%');
    thinking.appendChild(bub);
    list.appendChild(thinking);
    list.scrollTop = list.scrollHeight;
    ocrImage(payload.file, function (p) { bub.textContent = 'بقرا اللي في الصورة… ' + p + '%'; })
      .then(function (txt) {
        thinking.remove();
        var letters = txt.replace(/[^\u0621-\u064A0-9a-zA-Z]/g, '').length;
        if (!txt || letters < 4) {
          add({ role: 'joker', kind: 'text', text: 'الصورة مش واضحة ومقدرتش أقرا فيها كلام. صوّرها أقرب وبإضاءة أحسن، أو اكتب السؤال.' });
          return;
        }
        add({ role: 'joker', kind: 'text', text: (txt.length >= 12 ? 'قرأت من الصورة: ' : 'الصورة مش واضحة أوي، وده اللي قدرت أقراه: ') + txt });
        askText(txt);
      })
      .catch(function () {
        thinking.remove();
        add({ role: 'joker', kind: 'text', text: 'مقدرتش أشغّل قارئ الصور — يمكن النت قطع أول مرة. جرّب تاني أو اكتب سؤالك.' });
      });
  }

  function askText(q) {
    if (!q || !q.trim()) { add({ role: 'joker', kind: 'text', text: 'اكتب سؤالك الأول وأنا أدوّر عليه في الدروس.' }); return; }
    var list = root.querySelector('.jk-list');
    var thinking = el('div', 'jk-row joker');
    thinking.appendChild(el('div', 'jk-bub jk-typing', 'بفكر…'));
    list.appendChild(thinking);
    list.scrollTop = list.scrollHeight;
    window.askJoker({ kind: 'text', text: q }).then(function (res) {
      thinking.remove();
      var text = (res && res.text) || 'حصلت مشكلة، جرّب تاني.';
      add({ role: 'joker', kind: 'text', text: text, link: res.link, linkText: res.linkText, searchFor: res.searchFor });
      if (!res.searchFor) speak(text);
    }).catch(function () {
      thinking.remove();
      add({ role: 'joker', kind: 'text', text: 'حصلت مشكلة، جرّب تاني.' });
    });
  }

  function runLessonSearch(q) {
    var res = localAnswer(q);
    add({ role: 'joker', kind: 'text', text: res.text, link: res.link, linkText: res.linkText });
  }

  function micStart(btn, status) {
    var ta = root.querySelector('#jk-text');
    var SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SR) {
      status.textContent = 'المتصفح ده مش بيدعم الإدخال بالصوت — اكتب سؤالك عادي.';
      return;
    }
    if (recog) { try { recog.stop(); } catch (e) {} recog = null; btn.classList.remove('rec'); btn.textContent = '🎤'; return; }
    recog = new SR();
    recog.lang = 'ar-EG';
    recog.interimResults = true;
    recog.continuous = false;
    recog.onstart = function () { btn.classList.add('rec'); btn.textContent = '⏹'; status.textContent = 'بتسمعك… اتكلم'; };
    recog.onresult = function (e) {
      var txt = '';
      for (var i = 0; i < e.results.length; i++) txt += e.results[i][0].transcript;
      ta.value = txt;
      if (e.results[e.results.length - 1].isFinal) status.textContent = '';
    };
    recog.onerror = function (ev) {
      status.textContent = ev && ev.error === 'not-allowed'
        ? 'محتاج إذن المايك من المتصفح عشان تسأل بالصوت.'
        : 'مش سمعت كويس — جرّب تاني أو اكتب سؤالك.';
      btn.classList.remove('rec'); btn.textContent = '🎤'; recog = null;
    };
    recog.onend = function () {
      btn.classList.remove('rec'); btn.textContent = '🎤'; recog = null;
      var v = ta.value.trim();
      if (v) { ta.value = ''; send({ kind: 'text', text: v }); }
    };
    try { recog.start(); } catch (e) { status.textContent = 'مش قادر أفتح المايك — اكتب سؤالك عادي.'; }
  }

  window.renderAskJoker = function (mount) {
    root = mount;
    stopSpeak();
    root.innerHTML =
      '<header class="top"><div class="inner"><div>' +
      '<div class="brand"><span class="logo">🤖</span><span class="brand-name">اسأل الجوكر</span></div>' +
      '<div class="tag">اكتب أو قول أي حاجة · الجوكر بيرد عليك بصوت عربي</div>' +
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
      '<textarea id="jk-text" rows="1" placeholder="اكتب سؤالك… أو دوس 🎤 وقوله"></textarea>' +
      '<div class="jk-tools">' +
      '<button class="jk-tool" id="jk-img" title="صورة">📷</button>' +
      '<button class="jk-tool" id="jk-file" title="ملف">📎</button>' +
      '<button class="jk-tool" id="jk-rec" title="اسأل بالصوت">🎤</button>' +
      '<button class="jk-send" id="jk-send">إرسال</button>' +
      '</div>' +
      '<input type="file" id="jk-img-in" accept="image/*" capture="environment" hidden>' +
      '<input type="file" id="jk-file-in" hidden>' +
      '</div>' +
      '<div class="jk-ai-note">سؤالك بيتبعت لموديل خارجي عشان يترد عليه، ولو حطيت صورة فالنص اللي فيها بيتبعت كمان.</div>' +
      '<div class="note">الجوكر بيرد بالموديل من غير أي مفتاح. لو الموديل وقع أو الطلبات كتير هيقولك وتقدر تدوّر في الدروس بنفسك. الصور بتتقرا في المتصفح الأول، وأول صورة بتنزّل قارئ النص العربي مرة واحدة.</div>' +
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
      send({ kind: 'image', name: f.name, url: URL.createObjectURL(f), file: f });
      e.target.value = '';
    };
    root.querySelector('#jk-file-in').onchange = function (e) {
      var f = e.target.files && e.target.files[0];
      if (!f) return;
      send({ kind: 'file', name: f.name });
      e.target.value = '';
    };
    var recBtn = root.querySelector('#jk-rec');
    recBtn.onclick = function () { micStart(recBtn, status); };
    root.querySelector('#jk-stop').onclick = stopSpeak;
    root.querySelector('#jk-clear').onclick = function () { messages = []; stopSpeak(); paint(); };
    root.querySelector('#jk-sound').onchange = function (e) { speakOn = e.target.checked; if (!speakOn) stopSpeak(); };
    buildIndex();
    paint();
  };
})();
