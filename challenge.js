/* تحدي صاحبك — كل حاجة جوه اللينك، مفيش سيرفر */
(function () {
  var SUBJ = { ar: 'اللغة العربية', en: 'English', st: 'الدراسات الاجتماعية', sc: 'العلوم', ma: 'الرياضيات' };
  var GRADES = { g1: 'الصف الأول الإعدادي', g2: 'الصف الثاني الإعدادي', g3: 'الصف الثالث الإعدادي' };
  var TERM = { t1: 'الترم الأول', t2: 'الترم الثاني' };
  var QN = 10;

  function esc(s) { return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
  function subj(g, s, t) {
    var d = window.DATA && window.DATA[g]; if (!d) return null;
    var map = t === 't2' ? d.t2 : d.subjects;
    return map && map[s] ? map[s] : null;
  }
  function pool(g, s, t) {
    var sb = subj(g, s, t); if (!sb) return [];
    var out = [];
    (sb.lessons || []).forEach(function (l, li) {
      (l.quiz || []).forEach(function (q, qi) {
        if (q && q.q && q.o && q.o.length) out.push({ li: li, qi: qi, q: q.q, o: q.o, a: q.a, why: q.why || '', lesson: l.title });
      });
    });
    return out;
  }
  function b36(n) { return n.toString(36); }
  function refOf(it) { var l = b36(it.li); while (l.length < 2) l = '0' + l; return l + it.qi; }
  function parseRef(r) { return { li: parseInt(r.slice(0, 2), 36), qi: parseInt(r.slice(2), 10) }; }
  function maskHex(bits) {
    var v = 0; bits.forEach(function (b, i) { if (b) v |= (1 << i); });
    var h = v.toString(16); while (h.length < 3) h = '0' + h; return h;
  }
  function maskBits(h) { var v = parseInt(h, 16) || 0; var a = []; for (var i = 0; i < QN; i++) a.push(!!(v & (1 << i))); return a; }

  function resolve(g, s, t, refs) {
    var all = pool(g, s, t), map = {};
    all.forEach(function (it) { map[refOf(it)] = it; });
    var out = [];
    for (var i = 0; i < refs.length; i++) {
      var it = map[refs[i]];
      if (!it) return null;
      out.push(it);
    }
    return out;
  }

  function pick(g, s, t) {
    var all = pool(g, s, t).slice();
    for (var i = all.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)); var tmp = all[i]; all[i] = all[j]; all[j] = tmp; }
    return all.slice(0, QN);
  }

  function header(mount, title, sub, back) {
    return '<header class="top"><div class="inner">' +
      (back ? '<button class="back" onclick="location.hash=\'' + back + '\'">→ رجوع</button>' : '') +
      '<div><div class="brand"><span class="logo">⚔️</span><span class="brand-name">' + esc(title) + '</span></div>' +
      (sub ? '<div class="tag">' + esc(sub) + '</div>' : '') + '</div></div></header>';
  }

  /* ===== شاشة اختيار التحدي ===== */
  function renderPicker(mount) {
    var g = (window.MYGRADE ? window.MYGRADE.get() : 'g2'), s = 'ar', t = 't1';
    function avail(g2, s2, t2) { var sb = subj(g2, s2, t2); return sb && pool(g2, s2, t2).length >= QN; }
    function subjectsOf(g2, t2) { return Object.keys(SUBJ).filter(function (k) { return avail(g2, k, t2); }); }

    function draw() {
      var subs = subjectsOf(g, t);
      if (subs.indexOf(s) < 0) s = subs[0] || 'ar';
      var subOpts = subs.length ? subs.map(function (k) { return '<option value="' + k + '"' + (k === s ? ' selected' : '') + '>' + esc(SUBJ[k]) + '</option>'; }).join('') : '<option>مفيش محتوى</option>';
      mount.innerHTML = header('تحدي صاحبك', 'اختار الصف والمادة والترم', '#/') +
        '<div class="wrap"><h1 class="page">تحدي صاحبك</h1>' +
        '<p class="sub">اختار مادة، اكتب اسمك، وجاوب ١٠ أسئلة. بعدها هيطلعلك لينك تبعته لصاحبك يلعب نفس الأسئلة، وفي الآخر تشوفوا نتيجتكم جنب بعض.</p>' +
        '<div class="grid two">' +
        '<label class="card"><div class="meta">الصف</div><select id="ch-g" style="width:100%;margin-top:8px;padding:10px;border-radius:10px;background:#141417;color:#f4f4f5;border:1px solid #2a2a30">' +
        Object.keys(GRADES).map(function (k) { return '<option value="' + k + '"' + (k === g ? ' selected' : '') + '>' + esc(GRADES[k]) + '</option>'; }).join('') + '</select></label>' +
        '<label class="card"><div class="meta">المادة</div><select id="ch-s" style="width:100%;margin-top:8px;padding:10px;border-radius:10px;background:#141417;color:#f4f4f5;border:1px solid #2a2a30">' + subOpts + '</select></label>' +
        '<label class="card"><div class="meta">الترم</div><select id="ch-t" style="width:100%;margin-top:8px;padding:10px;border-radius:10px;background:#141417;color:#f4f4f5;border:1px solid #2a2a30">' +
        '<option value="t1"' + (t === 't1' ? ' selected' : '') + '>الترم الأول</option><option value="t2"' + (t === 't2' ? ' selected' : '') + '>الترم الثاني</option></select></label>' +
        '<label class="card"><div class="meta">اسمك (اللي هيظهر لصاحبك)</div>' +
        '<input id="ch-n" maxlength="18" placeholder="اكتب اسمك…" style="width:100%;margin-top:8px;padding:10px;border-radius:10px;background:#141417;color:#f4f4f5;border:1px solid #2a2a30"></label>' +
        '</div>' +
        '<div id="ch-err" class="note" hidden></div>' +
        '<button class="btn" id="ch-go">ابدأ التحدي ⚔️</button>' +
        '<div class="note">التحدي كله بيشتغل على الجهاز ومن غير حساب: الأسئلة والنتيجة بيتحفظوا جوه اللينك نفسه.</div>' +
        '</div>';
      mount.querySelector('#ch-g').onchange = function () { g = this.value; draw(); };
      mount.querySelector('#ch-t').onchange = function () { t = this.value; draw(); };
      mount.querySelector('#ch-s').onchange = function () { s = this.value; };
      mount.querySelector('#ch-go').onclick = function () {
        var n = (mount.querySelector('#ch-n').value || '').trim();
        var err = mount.querySelector('#ch-err');
        if (n.length < 2) { err.hidden = false; err.textContent = 'اكتب اسمك الأول (حرفين على الأقل) عشان صاحبك يعرف مين اللي تحداه.'; return; }
        if (!avail(g, s, t)) { err.hidden = false; err.textContent = 'المادة دي لسه ملهاش أسئلة كفاية في الترم ده.'; return; }
        startPlay(mount, { g: g, s: s, t: t, nick: n, mode: 'create' });
      };
    }
    draw();
  }

  /* ===== شاشة اللعب ===== */
  function startPlay(mount, ctx) {
    var items = ctx.items || pick(ctx.g, ctx.s, ctx.t);
    var answers = {};
    // ترتيب عشوائي للاختيارات لكل سؤال (عشان الإجابة الصح ما تكونش دايمًا أول اختيار)
    var orders = items.map(function (it) {
      var idx = it.o.map(function (_, k) { return k; });
      for (var i = idx.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)); var tmp = idx[i]; idx[i] = idx[j]; idx[j] = tmp; }
      return idx;
    });
    function draw() {
      var answered = Object.keys(answers).length;
      var body = '<div class="wrap"><span class="pill">' + esc(SUBJ[ctx.s]) + ' · ' + esc(GRADES[ctx.g]) + ' · ' + esc(TERM[ctx.t]) + '</span>';
      if (ctx.mode === 'friend') {
        body += '<div class="note" style="border-color:#b91c1c;margin:10px 0"><b>' + esc(ctx.nick) + '</b> تحدّاك في ' + esc(SUBJ[ctx.s]) + ' — جاوب نفس الـ ١٠ أسئلة وشوف مين كسب.</div>';
      }
      body += '<h1 class="page">' + (ctx.mode === 'create' ? 'جاوب الـ ١٠ أسئلة' : 'دورك في التحدي') + '</h1>' +
        '<div class="note" id="ch-prog">جاوبت ' + answered + ' من ' + items.length + ' — الإجابات مش هتظهر غير في الآخر.</div>';
      items.forEach(function (it, i) {
        body += '<div class="q" data-i="' + i + '"><div class="qt">' + (i + 1) + ') ' + esc(it.q) + '</div>';
        orders[i].forEach(function (oi) {
          body += '<button class="opt xopt' + (answers[i] === oi ? ' picked' : '') + '" data-i="' + i + '" data-o="' + oi + '">' + esc(it.o[oi]) + '</button>';
        });
        body += '</div>';
      });
      body += '<button class="btn" id="ch-sub">خلّصت — شوف النتيجة</button></div>';
      mount.innerHTML = header('تحدي صاحبك', SUBJ[ctx.s] + ' · ' + TERM[ctx.t], '#/challenge') + body;
      mount.querySelectorAll('.xopt').forEach(function (b) {
        b.onclick = function () {
          var i = +b.dataset.i, oi = +b.dataset.o;
          answers[i] = oi;
          var box = mount.querySelector('.q[data-i="' + i + '"]');
          box.querySelectorAll('.xopt').forEach(function (x) { x.classList.remove('picked'); });
          b.classList.add('picked');
          mount.querySelector('#ch-prog').textContent = 'جاوبت ' + Object.keys(answers).length + ' من ' + items.length + ' — الإجابات مش هتظهر غير في الآخر.';
        };
      });
      mount.querySelector('#ch-sub').onclick = function () {
        var bits = items.map(function (it, i) { return answers[i] === it.a; });
        var score = bits.filter(Boolean).length;
        var payload = { g: ctx.g, s: ctx.s, t: ctx.t, nick: (ctx.mode === 'friend' ? (ctx.myNick || ctx.nick) : ctx.nick), score: score, mask: maskHex(bits), refs: items.map(refOf).join('') };
        if (ctx.mode === 'create') renderShare(mount, payload, items, bits);
        else renderCompare(mount, payload, { nick: ctx.nick, score: ctx.score, mask: ctx.mask }, items, bits);
      };
    }
    draw();
  }

  function linkFor(p) {
    return location.origin + location.pathname + '#/c/' + [p.g, p.s, p.t, encodeURIComponent(p.nick), p.score, p.mask, p.refs].join('/');
  }

  /* ===== شاشة صاحب التحدي: اللينك + شهادة ===== */
  function renderShare(mount, p, items, bits) {
    var link = linkFor(p);
    mount.innerHTML = header('تحدي صاحبك', 'التحدي جاهز', '#/challenge') +
      '<div class="wrap"><h1 class="page">نتيجتك: ' + p.score + ' من ' + QN + '</h1>' +
      '<p class="sub">ابعت اللينك ده لصاحبك. لما يلعب نفس الـ ١٠ أسئلة، هيشوف نتيجتكم جنب بعض.</p>' +
      '<div class="note" style="word-break:break-all;direction:ltr;text-align:left;font-size:12px" id="ch-link">' + esc(link) + '</div>' +
      '<div style="display:flex;gap:10px;flex-wrap:wrap;margin-top:12px">' +
      '<button class="btn" id="ch-copy">انسخ اللينك 📋</button>' +
      '<a class="btn ghost" id="ch-share" href="#" hidden>شارك</a>' +
      '<button class="btn ghost" id="ch-cert">نزّل شهادة 🏅</button>' +
      '<button class="btn ghost" onclick="location.hash=\'#/challenge\'">تحدي تاني</button></div>' +
      '<div id="ch-msg" class="note" hidden></div>' +
      '<div style="margin-top:18px"><canvas id="ch-cv" width="900" height="560" style="width:100%;max-width:560px;border-radius:14px;border:1px solid #2a2a30"></canvas></div></div>';
    drawCert(mount.querySelector('#ch-cv'), p.nick, SUBJ[p.s] + ' · ' + TERM[p.t], p.score, QN);
    var msg = mount.querySelector('#ch-msg');
    mount.querySelector('#ch-copy').onclick = function () {
      navigator.clipboard.writeText(link).then(function () { msg.hidden = false; msg.textContent = 'اتنسخ ✅ ابعته لصاحبك على واتساب أو أي مكان.'; },
        function () { msg.hidden = false; msg.textContent = 'مقدرتش أنسخ تلقائيًا — دوس مطوّل على اللينك وانسخه.'; });
    };
    if (navigator.share) {
      var sh = mount.querySelector('#ch-share'); sh.hidden = false;
      sh.onclick = function (e) { e.preventDefault(); navigator.share({ title: 'تحدي صاحبك', text: 'تحديتك في ' + SUBJ[p.s] + ' — العب وشوف مين يكسب', url: link }).catch(function () {}); };
    }
    mount.querySelector('#ch-cert').onclick = function () { downloadCanvas(mount.querySelector('#ch-cv'), 'challenge-' + p.nick + '.png'); };
  }

  /* ===== شاشة المقارنة ===== */
  function renderCompare(mount, me, them, items, myBits) {
    var theirBits = maskBits(them.mask);
    var win = me.score > them.score ? 'me' : me.score < them.score ? 'them' : 'draw';
    var line = win === 'me' ? 'كسبت التحدي! 🏆' : win === 'them' ? esc(them.nick) + ' كسب التحدي 💪' : 'تعادل 🤝';
    var list = function (bits) { var a = bits.map(function (b, i) { return b ? (i + 1) : null; }).filter(function (x) { return x; }); return a.length ? a.join('، ') : '—'; };
    var themList = list(theirBits), myList = list(myBits);
    var body = '<div class="wrap"><h1 class="page">' + line + '</h1>' +
      '<p class="sub">' + esc(SUBJ[me.s]) + ' · ' + esc(GRADES[me.g]) + ' · ' + esc(TERM[me.t]) + '</p>' +
      '<div class="grid two">' +
      '<div class="card"><div class="meta">' + esc(them.nick) + '</div><h3 style="font-size:26px;margin:6px 0">' + them.score + ' من ' + QN + '</h3>' +
      '<div class="meta">اللي جاوبه صح: ' + themList + '</div></div>' +
      '<div class="card"><div class="meta">' + esc(me.nick) + ' (إنت)</div><h3 style="font-size:26px;margin:6px 0">' + me.score + ' من ' + QN + '</h3>' +
      '<div class="meta">اللي جاوبته صح: ' + myList + '</div></div>' +
      '</div>' +
      '<h2 class="sec">📋 المراجعة — الإجابات الغلط والصح</h2>';
    items.forEach(function (it, i) {
      var mineOk = myBits[i], theirOk = theirBits[i];
      body += '<div class="q rev' + (mineOk && theirOk ? ' ok' : (!mineOk || !theirOk) ? ' no' : '') + '">' +
        '<div class="qt">' + (i + 1) + ') ' + esc(it.q) + '</div>' +
        '<div class="ansline"><b>' + esc(them.nick) + ':</b> ' + (theirOk ? 'صح ✅' : 'غلط ❌') + '</div>' +
        '<div class="ansline"><b>' + esc(me.nick) + ':</b> ' + (mineOk ? 'صح ✅' : 'غلط ❌') + '</div>' +
        ((!mineOk || !theirOk) ? '<div class="ansline"><b>الصح:</b> ' + esc(it.o[it.a]) + '</div>' : '') +
        (it.why ? '<div class="ansline whyline"><b>السبب:</b> ' + esc(it.why) + '</div>' : '') +
        '</div>';
    });
    body += '<h2 class="sec">🏅 شهادات</h2><div class="grid two">' +
      '<div><canvas id="cv-a" width="900" height="560" style="width:100%;border-radius:14px;border:1px solid #2a2a30"></canvas>' +
      '<button class="btn ghost" id="dl-a" style="margin-top:8px">نزّل شهادة ' + esc(them.nick) + '</button></div>' +
      '<div><canvas id="cv-b" width="900" height="560" style="width:100%;border-radius:14px;border:1px solid #2a2a30"></canvas>' +
      '<button class="btn ghost" id="dl-b" style="margin-top:8px">نزّل شهادتك</button></div></div>' +
      '<div style="display:flex;gap:10px;flex-wrap:wrap;margin-top:14px">' +
      '<button class="btn" onclick="location.hash=\'#/challenge\'">اعمل تحدي جديد ⚔️</button></div></div>';
    mount.innerHTML = header('تحدي صاحبك', 'النتيجة', '#/challenge') + body;
    var ca = mount.querySelector('#cv-a'), cb = mount.querySelector('#cv-b');
    drawCert(ca, them.nick, SUBJ[me.s] + ' · ' + TERM[me.t], them.score, QN);
    drawCert(cb, me.nick, SUBJ[me.s] + ' · ' + TERM[me.t], me.score, QN);
    mount.querySelector('#dl-a').onclick = function () { downloadCanvas(ca, 'cert-' + them.nick + '.png'); };
    mount.querySelector('#dl-b').onclick = function () { downloadCanvas(cb, 'cert-' + me.nick + '.png'); };
  }

  /* ===== شهادة على canvas ===== */
  function drawCert(cv, nick, subject, score, total) {
    if (!cv) return;
    var x = cv.getContext('2d'), W = cv.width, H = cv.height;
    var grd = x.createLinearGradient(0, 0, W, H);
    grd.addColorStop(0, '#0a0a0b'); grd.addColorStop(1, '#171112');
    x.fillStyle = grd; x.fillRect(0, 0, W, H);
    x.strokeStyle = '#ef4444'; x.lineWidth = 10; x.strokeRect(18, 18, W - 36, H - 36);
    x.strokeStyle = '#7f1d1d'; x.lineWidth = 2; x.strokeRect(36, 36, W - 72, H - 72);
    x.textAlign = 'center'; x.direction = 'rtl';
    x.fillStyle = '#ef4444'; x.font = 'bold 34px Tahoma, Arial';
    x.fillText('مهاب الجوكࢪ الاكبࢪ', W / 2, 108);
    x.fillStyle = '#a1a1aa'; x.font = '22px Tahoma, Arial';
    x.fillText('شهادة تحدي صاحبك', W / 2, 152);
    x.fillStyle = '#f4f4f5'; x.font = 'bold 54px Tahoma, Arial';
    x.fillText(nick || 'طالب', W / 2, 246);
    x.fillStyle = '#d4d4d8'; x.font = '26px Tahoma, Arial';
    x.fillText(subject, W / 2, 296);
    x.direction = 'ltr';
    x.fillStyle = '#ef4444'; x.font = 'bold 76px Tahoma, Arial';
    x.fillText(score + ' / ' + total, W / 2, 400);
    x.fillStyle = '#a1a1aa'; x.font = '22px Tahoma, Arial';
    var d = new Date();
    var dd = String(d.getDate()).padStart(2, '0') + ' / ' + String(d.getMonth() + 1).padStart(2, '0') + ' / ' + d.getFullYear();
    x.fillText(dd, W / 2, 470);
    x.fillStyle = '#71717a'; x.font = '18px Tahoma, Arial';
    x.fillText('@MOHAB_EL_JOKER', W / 2, 512);
    x.direction = 'rtl';
  }
  function downloadCanvas(cv, name) {
    try {
      var a = document.createElement('a');
      a.href = cv.toDataURL('image/png'); a.download = name || 'certificate.png';
      document.body.appendChild(a); a.click(); a.remove();
    } catch (e) {}
  }

  /* ===== موجّه الصفحة ===== */
  window.renderChallenge = function (mount, p) {
    // p = ['challenge'] أو ['c', g, s, t, nick, score, mask, refs]
    if (!p || p[0] === 'challenge' || p[0] === undefined) return renderPicker(mount);
    if (p[0] !== 'c') return renderPicker(mount);
    var g = p[1], s = p[2], t = p[3];
    var nick = '';
    try { nick = decodeURIComponent(p[4] || ''); } catch (e) { nick = ''; }
    var score = parseInt(p[5], 10), mask = p[6] || '', refsStr = p[7] || '';
    var bad = 'اللينك ده مش مظبوط أو ناقص. اطلب من صاحبك يبعته تاني من التطبيق (زرار «انسخ اللينك»).';
    if (!GRADES[g] || !SUBJ[s] || !TERM[t]) return fail(mount, bad);
    if (!nick || nick.length > 18) return fail(mount, bad);
    if (isNaN(score) || score < 0 || score > QN) return fail(mount, bad);
    if (!/^[0-9a-f]{3}$/.test(mask)) return fail(mount, bad);
    if (refsStr.length !== QN * 3) return fail(mount, bad);
    var refs = []; for (var i = 0; i < QN; i++) refs.push(refsStr.slice(i * 3, i * 3 + 3));
    var items = resolve(g, s, t, refs);
    if (!items || items.length !== QN) return fail(mount, 'الأسئلة اللي في اللينك مش موجودة في نسخة التطبيق دي. حدّث الصفحة وجرّب تاني.');
    function intro() {
      mount.innerHTML = header('تحدي صاحبك', SUBJ[s] + ' · ' + TERM[t], '#/challenge') +
        '<div class="wrap"><h1 class="page">' + esc(nick) + ' تحدّاك ⚔️</h1>' +
        '<p class="sub">' + esc(SUBJ[s]) + ' · ' + esc(GRADES[g]) + ' · ' + esc(TERM[t]) + ' — نفس الـ١٠ أسئلة اللي جاوبها. اكتب اسمك وجاوب، وفي الآخر تشوفوا نتيجتكم جنب بعض.</p>' +
        '<label class="card" style="display:block"><div class="meta">اسمك (اللي هيظهر في المقارنة والشهادة)</div>' +
        '<input id="ch-fn" maxlength="18" placeholder="اكتب اسمك…" style="width:100%;margin-top:8px;padding:10px;border-radius:10px;background:#141417;color:#f4f4f5;border:1px solid #2a2a30"></label>' +
        '<div id="ch-ferr" class="note" hidden></div>' +
        '<button class="btn" id="ch-fgo">يلا نلعب ⚔️</button>' +
        '<div class="note">الإجابات الصح مش هتظهر غير لما تخلّص الـ١٠ أسئلة.</div></div>';
      mount.querySelector('#ch-fgo').onclick = function () {
        var n = (mount.querySelector('#ch-fn').value || '').trim();
        var err = mount.querySelector('#ch-ferr');
        if (n.length < 2) { err.hidden = false; err.textContent = 'اكتب اسمك الأول (حرفين على الأقل) عشان تظهر في المقارنة.'; return; }
        startPlay(mount, { g: g, s: s, t: t, nick: nick, myNick: n, score: score, mask: mask, items: items, mode: 'friend' });
      };
    }
    intro();
  };
  function fail(mount, msg) {
    mount.innerHTML = header('تحدي صاحبك', 'اللينك مش مظبوط', '#/challenge') +
      '<div class="wrap"><div class="empty">' + esc(msg) + '</div>' +
      '<button class="btn" onclick="location.hash=\'#/challenge\'">ابدأ تحدي جديد ⚔️</button></div>';
  }
})();
