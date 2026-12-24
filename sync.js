/* نقل التقدم بين الأجهزة — كود/لينك، من غير حساب ومن غير سيرفر.
   بياخد نتايج الامتحانات والكويزات + الدروس المتعلّمة + أيام النشاط،
   بيضغطهم في كود واحد، والجهاز التاني بيلزقه فيدمج من غير ما يضيّع حاجة. */
(function () {
  var PKEY = 'mzakra-prep-progress-v1';
  var DKEY = 'mzakra-prep-v1';
  var MAX_RESULTS = 150;

  function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'); }
  function load(k, def) {
    try { var v = JSON.parse(localStorage.getItem(k) || 'null'); return v || def; } catch (e) { return def; }
  }
  function b64e(str) {
    return btoa(unescape(encodeURIComponent(str))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  }
  function b64d(str) {
    var s = String(str).replace(/-/g, '+').replace(/_/g, '/').replace(/\s+/g, '');
    while (s.length % 4) s += '=';
    return decodeURIComponent(escape(atob(s)));
  }

  function pack() {
    var p = load(PKEY, { results: [], days: {} });
    var d = load(DKEY, { done: {} });
    var results = (p.results || []).slice(-MAX_RESULTS).map(function (r) {
      return [r.ts || 0, r.kind || 'exam', r.g || '', r.s || '', r.t || '', r.pid || '',
        Math.round(r.score || 0), Math.round(r.total || 0), r.title || '', Math.round(r.used || 0)];
    });
    return { v: 1, r: results, d: Object.keys(d.done || {}), y: Object.keys(p.days || {}) };
  }

  function encode() { return 'MZK1.' + b64e(JSON.stringify(pack())); }

  function decode(code) {
    var raw = String(code || '').trim();
    var m = raw.match(/MZK1\.([A-Za-z0-9\-_]+)/);
    if (!m) {
      // ممكن المستخدم لزق اللينك كله
      var q = raw.split('#/sync/')[1];
      if (q) m = ['', q];
    }
    if (!m) return null;
    var obj;
    try { obj = JSON.parse(b64d(m[1])); } catch (e) { return null; }
    if (!obj || !obj.r) return null;
    return obj;
  }

  function merge(obj) {
    var p = load(PKEY, { results: [], days: {} });
    var d = load(DKEY, { done: {} });
    if (!Array.isArray(p.results)) p.results = [];
    if (!p.days || typeof p.days !== 'object') p.days = {};
    if (!d.done || typeof d.done !== 'object') d.done = {};
    var seen = {}, added = 0;
    p.results.forEach(function (r) { seen[(r.ts || 0) + '|' + (r.kind || '') + '|' + (r.pid || '') + '|' + (r.title || '')] = 1; });
    (obj.r || []).forEach(function (a) {
      if (!Array.isArray(a)) return;
      var r = { ts: a[0] || 0, kind: a[1] || 'exam', g: a[2] || '', s: a[3] || '', t: a[4] || '',
        pid: a[5] || '', score: a[6] || 0, total: a[7] || 0, title: a[8] || '', used: a[9] || 0 };
      var k = r.ts + '|' + r.kind + '|' + r.pid + '|' + r.title;
      if (seen[k]) return;
      seen[k] = 1;
      p.results.push(r);
      added++;
    });
    p.results.sort(function (x, y) { return (x.ts || 0) - (y.ts || 0); });
    if (p.results.length > 500) p.results = p.results.slice(-500);
    (obj.y || []).forEach(function (day) { if (day) p.days[day] = 1; });
    var doneAdded = 0;
    (obj.d || []).forEach(function (key) { if (key && !d.done[key]) { d.done[key] = 1; doneAdded++; } });
    try { localStorage.setItem(PKEY, JSON.stringify(p)); } catch (e) {}
    try { localStorage.setItem(DKEY, JSON.stringify(d)); } catch (e) {}
    return { results: added, done: doneAdded, total: p.results.length };
  }

  function render(mount, headerFn) {
    var head = headerFn ? headerFn('نقل التقدم', 'من جهاز لجهاز · من غير حساب', '#/me') : '';
    var code = '';
    var stats = null;
    try { stats = window.PROG ? window.PROG.stats() : null; } catch (e) {}
    var p = pack();
    var body = '<div class="wrap"><h1 class="page">نقل التقدم</h1>' +
      '<p class="sub">درجاتك ودروسك محفوظة على الجهاز ده بس. لو عندك موبايل تاني أو تابلت، اعمل كود من هنا والزقه هناك — كل حاجة تتنقل من غير حساب ولا سيرفر.</p>' +
      '<div class="grid two">' +
      '<div class="card"><h3 style="font-size:17px;margin-bottom:8px">١) من الجهاز ده</h3>' +
      '<div class="meta">' + (p.r.length) + ' نتيجة · ' + (p.d.length) + ' درس متعلّم · ' + (p.y.length) + ' يوم نشاط</div>' +
      '<button class="btn" id="mkcode" style="margin-top:12px">اعمل كود النقل</button>' +
      '<textarea id="codeout" class="essay" rows="4" readonly style="margin-top:12px;font-size:12px" placeholder="الكود هيظهر هنا"></textarea>' +
      '<button class="ltool" id="copycode" style="margin-top:8px">📋 انسخ الكود</button>' +
      '<div class="note" id="mknote" hidden></div></div>' +
      '<div class="card"><h3 style="font-size:17px;margin-bottom:8px">٢) على الجهاز التاني</h3>' +
      '<div class="meta">الصق الكود أو اللينك اللي جبته من الجهاز الأول.</div>' +
      '<textarea id="codein" class="essay" rows="4" style="margin-top:12px;font-size:12px" placeholder="MZK1.…"></textarea>' +
      '<button class="btn" id="docode" style="margin-top:12px">انقل التقدم للجهاز ده</button>' +
      '<div class="note" id="innote" hidden></div></div>' +
      '</div>' +
      '<div class="note">الدمج بيضيف الجديد بس — مش بيمسح أي نتيجة موجودة على الجهاز ده. آخر ١٥٠ نتيجة بتتنقل في الكود عشان يفضل صغير.</div>' +
      '<div style="display:flex;gap:10px;flex-wrap:wrap;margin-top:14px">' +
      '<a class="btn ghost" href="#/me">سجلي</a><a class="btn ghost" href="#/">الرئيسية</a></div></div>';
    mount.innerHTML = head + body;

    var mk = mount.querySelector('#mkcode');
    if (mk) mk.onclick = function () {
      var c = encode();
      mount.querySelector('#codeout').value = c;
      var n = mount.querySelector('#mknote');
      n.hidden = false;
      n.textContent = 'الكود جاهز (' + c.length + ' حرف). انسخه وابعته لنفسك أو الصقه على الجهاز التاني.';
    };
    var cp = mount.querySelector('#copycode');
    if (cp) cp.onclick = function () {
      var ta = mount.querySelector('#codeout');
      if (!ta.value) { ta.value = encode(); }
      ta.select();
      try { document.execCommand('copy'); } catch (e) {}
      var n = mount.querySelector('#mknote');
      n.hidden = false;
      n.textContent = 'اتنسخ ✅';
    };
    var dc = mount.querySelector('#docode');
    if (dc) dc.onclick = function () {
      var val = mount.querySelector('#codein').value;
      var obj = decode(val);
      var n = mount.querySelector('#innote');
      n.hidden = false;
      if (!obj) { n.textContent = 'الكود مش مظبوط أو ناقص — انسخه كله من الجهاز التاني من غير مسافات زيادة.'; return; }
      var res = merge(obj);
      n.textContent = 'تم ✅ اتضاف ' + res.results + ' نتيجة و' + res.done + ' درس، وإجمالي نتايجك بقى ' + res.total + '. افتح «سجلي» تشوفهم.';
    };
  }

  window.SYNC = { encode: encode, decode: decode, merge: merge, pack: pack, render: render };
})();
