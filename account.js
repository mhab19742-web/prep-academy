/* حساب بكود — مزامنة تقدم الطالب بين الأجهزة.
   من غير إيميل ولا باسورد ولا استرجاع: الكود هو المفتاح والسر في نفس الوقت.
   البيانات بتتخزن على KV بتاع الـworker، ونسخة محلية دايمة على الجهاز (بتشتغل أوفلاين). */
(function () {
  var LKEY = 'mzakra-prep-acc-v1';
  var API = (window.JOKER_PROXY || '').replace(/\/+$/, '');
  var HDR = { 'Content-Type': 'application/json', 'x-joker-client': 'prep-academy-2026' };
  var busy = false;
  var timer = null;

  function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'); }
  function getAcc() {
    try { return JSON.parse(localStorage.getItem(LKEY) || 'null') || null; } catch (e) { return null; }
  }
  function setAcc(a) {
    try { if (a) localStorage.setItem(LKEY, JSON.stringify(a)); else localStorage.removeItem(LKEY); } catch (e) {}
  }
  function pack() {
    try { return window.SYNC ? window.SYNC.pack() : { v: 1, r: [], d: [], y: [] }; } catch (e) { return { v: 1, r: [], d: [], y: [] }; }
  }
  function mergeInto(obj) {
    try { return window.SYNC ? window.SYNC.merge(obj) : { results: 0, done: 0, total: 0 }; } catch (e) { return { results: 0, done: 0, total: 0 }; }
  }
  function fmt(ts) {
    if (!ts) return 'لسه';
    try {
      var d = new Date(ts);
      var h = d.getHours(), m = String(d.getMinutes()).padStart(2, '0');
      var ap = h < 12 ? 'ص' : 'م'; h = h % 12; if (!h) h = 12;
      return d.getDate() + '/' + (d.getMonth() + 1) + ' · ' + h + ':' + m + ' ' + ap;
    } catch (e) { return 'لسه'; }
  }

  function post(path, body) {
    if (!API) return Promise.reject(new Error('no_api'));
    return fetch(API + path, { method: 'POST', headers: HDR, body: JSON.stringify(body) })
      .then(function (r) { return r.json().then(function (d) { d.__status = r.status; return d; }); });
  }

  /* مزامنة: بنبعت اللي عندنا والـworker بيرجّع الدمج — بنضيف الجديد بس، مش بنمسح حاجة */
  function syncNow(silent) {
    var acc = getAcc();
    if (!acc || !acc.code || busy) return Promise.resolve(null);
    busy = true;
    return post('/acc/sync', { code: acc.code, pack: pack() })
      .then(function (d) {
        busy = false;
        if (d && d.pack) {
          var res = mergeInto(d.pack);
          acc.last = Date.now();
          setAcc(acc);
          return { ok: true, added: res, at: acc.last };
        }
        return { ok: false, error: (d && d.error) || 'bad_response' };
      })
      .catch(function (e) {
        busy = false;
        return { ok: false, error: 'offline' };
      });
  }

  /* بعد كل نتيجة جديدة: مزامنة مؤجّلة (batched) — مش طلب لكل سؤال */
  function later(ms) {
    if (!getAcc()) return;
    if (timer) clearTimeout(timer);
    timer = setTimeout(function () { timer = null; syncNow(true); }, ms || 20000);
  }

  function hookRecord() {
    try {
      if (!window.PROG || !window.PROG.record || window.PROG.__accHooked) return;
      var orig = window.PROG.record;
      window.PROG.record = function (rec) {
        var out = orig.apply(this, arguments);
        later(20000);
        return out;
      };
      window.PROG.__accHooked = true;
    } catch (e) {}
  }

  function render(mount, headerFn) {
    var head = headerFn ? headerFn('حسابي', 'كود واحد · تقدمك على كل أجهزتك', '#/me') : '';
    var acc = getAcc();
    var p = pack();
    var stats = 'على الجهاز ده: ' + p.r.length + ' نتيجة · ' + p.d.length + ' درس متعلّم · ' + p.y.length + ' يوم نشاط';
    var body;

    if (!acc || !acc.code) {
      body = '<div class="wrap"><h1 class="page">حسابي</h1>' +
        '<p class="sub">من غير إيميل ولا باسورد — كود طويل بس. الكود بيفتح تقدمك على أي جهاز، ولو ضاع مفيش استرجاع (مفيش إيميل نرجّع منه). التقدم لسه محفوظ على الجهاز ده حتى لو مش عامل حساب.</p>' +
        '<div class="grid two">' +
        '<div class="card"><h3 style="font-size:17px;margin-bottom:8px">١) حساب جديد</h3>' +
        '<div class="meta">' + esc(stats) + '</div>' +
        '<button class="btn" id="accnew" style="margin-top:12px">اعمل حساب بكود</button>' +
        '<div class="note" id="accnewnote" hidden></div></div>' +
        '<div class="card"><h3 style="font-size:17px;margin-bottom:8px">٢) عندك كود؟</h3>' +
        '<div class="meta">اكتب الكود اللي جبته من جهازك التاني، وتقدمك هيتجمّع هنا.</div>' +
        '<input id="accin" class="essay" style="margin-top:12px;font-size:15px;letter-spacing:1px" placeholder="XXXX-XXXX-XX" autocomplete="off" />' +
        '<button class="btn" id="accjoin" style="margin-top:12px">ادخل بالكود</button>' +
        '<div class="note" id="accjoinnote" hidden></div></div>' +
        '</div>' +
        '<div class="note">الدمج بيضيف الجديد بس. مفيش استرجاع لو الكود ضاع، ومفيش مزامنة أوتوماتيك في الخلفية والتطبيق مقفول — المزامنة بتحصل والتطبيق مفتوح.</div>' +
        '<div style="display:flex;gap:10px;flex-wrap:wrap;margin-top:14px"><a class="btn ghost" href="#/sync">نقل التقدم بكود مؤقت</a><a class="btn ghost" href="#/me">سجلي</a></div></div>';
    } else {
      body = '<div class="wrap"><h1 class="page">حسابي</h1>' +
        '<p class="sub">تقدمك مربوط بالكود ده. افتح التطبيق على أي جهاز، اكتب الكود، وهتلاقي كل حاجة.</p>' +
        '<div class="card"><h3 style="font-size:17px;margin-bottom:8px">الكود بتاعك</h3>' +
        '<div style="font-size:24px;font-weight:800;letter-spacing:2px;direction:ltr;text-align:center;padding:12px;background:#0b0b0d;border:1px solid #3f3f46;border-radius:12px" id="accshow">' + esc(acc.code) + '</div>' +
        '<div style="display:flex;gap:10px;flex-wrap:wrap;margin-top:12px">' +
        '<button class="ltool" id="acccopy">📋 انسخ الكود</button>' +
        '<button class="btn" id="accsync">زامن دلوقتي</button>' +
        '<button class="ltool" id="accout">اطلع من الحساب</button></div>' +
        '<div class="note" id="accsyncnote" hidden></div></div>' +
        '<div class="grid two" style="margin-top:12px">' +
        '<div class="card"><div class="meta">' + esc(stats) + '</div></div>' +
        '<div class="card"><div class="meta">آخر مزامنة: ' + esc(fmt(acc.last)) + '</div></div></div>' +
        '<div class="note">الكود ده هو المفتاح — أي حد معاه الكود يقدر يشوف ويعدّل تقدمك. متبعتهوش لحد. لو ضاع، التقدم اللي على الجهاز ده بيفضل موجود، لكن مش هيتزامن تاني.</div>' +
        '<div style="display:flex;gap:10px;flex-wrap:wrap;margin-top:14px"><a class="btn ghost" href="#/me">سجلي</a><a class="btn ghost" href="#/">الرئيسية</a></div></div>';
    }
    mount.innerHTML = head + body;

    function note(id, txt, ok) {
      var n = mount.querySelector('#' + id);
      if (!n) return;
      n.hidden = false;
      n.textContent = txt;
      n.style.color = ok ? '#4ade80' : '';
    }

    var nw = mount.querySelector('#accnew');
    if (nw) nw.onclick = function () {
      nw.disabled = true;
      post('/acc/new', {}).then(function (d) {
        nw.disabled = false;
        if (!d || !d.code) { note('accnewnote', 'مش قادر أعمل حساب دلوقتي — جرّب تاني بعد شوية.', false); return; }
        setAcc({ code: d.code, last: 0 });
        syncNow(true).then(function () { render(mount, headerFn); });
      }).catch(function () {
        nw.disabled = false;
        note('accnewnote', 'مفيش اتصال بالإنترنت دلوقتي — جرّب لما النت يرجع.', false);
      });
    };

    var jn = mount.querySelector('#accjoin');
    if (jn) jn.onclick = function () {
      var v = (mount.querySelector('#accin').value || '').trim().toUpperCase().replace(/[^A-Z0-9]/g, '');
      if (v.length < 8) { note('accjoinnote', 'الكود قصير — انسخه كله زي ما هو.', false); return; }
      var pretty = v.length === 10 ? v.slice(0, 4) + '-' + v.slice(4, 8) + '-' + v.slice(8) : v;
      jn.disabled = true;
      post('/acc/get', { code: pretty }).then(function (d) {
        jn.disabled = false;
        if (!d || d.error) { note('accjoinnote', 'الكود مش موجود. راجع الحروف والأرقام (الكود مفيهوش 0 ولا 1 ولا O ولا I).', false); return; }
        setAcc({ code: pretty, last: 0 });
        syncNow(true).then(function (r) {
          if (r && r.ok) { render(mount, headerFn); }
          else { note('accjoinnote', 'الكود اتحفظ على الجهاز، بس المزامنة فشلت — جرّب «زامن دلوقتي» بعدين.', false); render(mount, headerFn); }
        });
      }).catch(function () {
        jn.disabled = false;
        note('accjoinnote', 'مفيش اتصال بالإنترنت دلوقتي — جرّب لما النت يرجع.', false);
      });
    };

    var cp = mount.querySelector('#acccopy');
    if (cp) cp.onclick = function () {
      var el = mount.querySelector('#accshow');
      try {
        var r = document.createRange(); r.selectNodeContents(el);
        var s = window.getSelection(); s.removeAllRanges(); s.addRange(r);
        document.execCommand('copy');
        note('accsyncnote', 'اتنسخ ✅', true);
      } catch (e) { note('accsyncnote', 'انسخه بإيدك: ' + acc.code, false); }
    };

    var sy = mount.querySelector('#accsync');
    if (sy) sy.onclick = function () {
      sy.disabled = true;
      note('accsyncnote', 'بزامن…', true);
      syncNow(false).then(function (r) {
        sy.disabled = false;
        if (r && r.ok) {
          note('accsyncnote', 'تم ✅ اتضاف ' + r.added.results + ' نتيجة و' + r.added.done + ' درس من الأجهزة التانية.', true);
          var m = mount.querySelector('.card .meta');
          if (m) m.textContent = 'على الجهاز ده: ' + pack().r.length + ' نتيجة';
        } else {
          note('accsyncnote', r && r.error === 'not_found' ? 'الكود مش موجود على السيرفر.' : 'المزامنة فشلت — النت فصل؟ التقدم محفوظ على الجهاز وهيتزامن لما يرجع.', false);
        }
      });
    };

    var out = mount.querySelector('#accout');
    if (out) out.onclick = function () {
      setAcc(null);
      render(mount, headerFn);
    };
  }

  /* مزامنة أول ما التطبيق يفتح (مرة واحدة في كل تحميل) */
  function boot() {
    hookRecord();
    if (getAcc()) setTimeout(function () { syncNow(true); }, 3000);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();

  window.ACC = { render: render, syncNow: syncNow, get: getAcc, later: later };
})();
