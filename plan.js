/* خطة مذاكرة — تحوّل المنهج والوقت الباقي لخطة يومية (دروس + ورقة امتحان).
   كل حاجة على الجهاز: مفيش سيرفر ومفيش حساب. */
(function () {
  var KEY = 'mzakra-prep-plan-v1';
  var DONE_KEY = 'mzakra-prep-v1';
  var GRADES = { g1: 'الصف الأول الإعدادي', g2: 'الصف الثاني الإعدادي', g3: 'الصف الثالث الإعدادي' };
  var SUBJ = { ar: 'اللغة العربية', en: 'English', st: 'الدراسات الاجتماعية', sc: 'العلوم', ma: 'الرياضيات' };
  var TERM = { t1: 'الترم الأول', t2: 'الترم الثاني' };

  function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'); }
  function load() { try { return JSON.parse(localStorage.getItem(KEY) || '{}') || {}; } catch (e) { return {}; } }
  function save(o) { try { localStorage.setItem(KEY, JSON.stringify(o)); } catch (e) {} }
  function doneMap() { try { return (JSON.parse(localStorage.getItem(DONE_KEY) || '{}') || {}).done || {}; } catch (e) { return {}; } }
  function dayKey(d) {
    d = d || new Date();
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  }
  function parseDay(s) {
    var p = String(s || '').split('-');
    return new Date(+p[0], (+p[1] || 1) - 1, +p[2] || 1);
  }
  function daysBetween(a, b) {
    var ms = parseDay(b).getTime() - parseDay(a).getTime();
    return Math.round(ms / 86400000);
  }
  function subjOf(g, t, s) {
    var d = window.DATA && window.DATA[g];
    if (!d) return null;
    var m = (t === 't2') ? (d.t2 || {}) : (d.subjects || {});
    return m[s] || null;
  }
  function arabicNum(n) {
    return String(n).replace(/[0-9]/g, function (d) { return '٠١٢٣٤٥٦٧٨٩'[+d]; });
  }

  /* الأسئلة: كل مادة عندها دروس ناقصة، بنوزّعها round-robin على الأيام */
  function buildPlan(cfg) {
    var done = doneMap();
    var subs = ['ar', 'en', 'st', 'sc', 'ma'];
    var queues = {};
    var totalLeft = 0;
    subs.forEach(function (s) {
      var sb = subjOf(cfg.g, cfg.t, s);
      if (!sb || !sb.lessons) return;
      queues[s] = sb.lessons.filter(function (l) { return !done[cfg.g + '/' + s + '/' + l.id]; });
      totalLeft += queues[s].length;
    });
    var left = subs.filter(function (s) { return queues[s] && queues[s].length; });
    if (!left.length) return { empty: true, totalLeft: 0, days: [] };

    var daysLeft = Math.max(1, daysBetween(dayKey(), cfg.date) + 1);
    var perDay = Math.max(1, Math.min(12, cfg.perDay || 3));
    var days = [];
    var cursor = 0;
    var day = new Date();
    for (var i = 0; i < daysLeft; i++) {
      var dk = dayKey(day);
      var items = [];
      var touched = {};
      for (var k = 0; k < perDay; k++) {
        var picked = null;
        for (var tries = 0; tries < left.length * 2; tries++) {
          var s = left[(cursor + tries) % left.length];
          if (queues[s] && queues[s].length) { picked = s; cursor = (cursor + tries + 1) % left.length; break; }
        }
        if (!picked) break;
        var lesson = queues[picked].shift();
        items.push({ type: 'lesson', g: cfg.g, s: picked, t: cfg.t, id: lesson.id, title: lesson.title });
        touched[picked] = 1;
      }
      /* ورقة امتحان كل ٣ أيام من مادة اتعملت النهاردة */
      if (i % 3 === 2 && items.length) {
        var ps = Object.keys(touched)[0];
        var sb2 = subjOf(cfg.g, cfg.t, ps);
        if (sb2 && sb2.exams && sb2.exams.length) {
          var pi = (i / 3 | 0) % sb2.exams.length;
          items.push({ type: 'paper', g: cfg.g, s: ps, t: cfg.t, id: sb2.exams[pi].id, title: sb2.exams[pi].title });
        }
      }
      days.push({ date: dk, items: items });
      day = new Date(day.getTime() + 86400000);
    }
    var capacity = perDay * daysLeft;
    var neededPerDay = Math.ceil(totalLeft / Math.max(1, daysLeft));
    return { empty: false, totalLeft: totalLeft, perDay: perDay, daysLeft: daysLeft, days: days,
      capacity: capacity, overflow: Math.max(0, totalLeft - capacity), neededPerDay: neededPerDay };
  }

  function itemHref(it) {
    if (it.type === 'paper') return '#/' + it.g + '/' + it.t + '/' + it.s + '/exam/' + it.id;
    return '#/' + it.g + '/' + it.t + '/' + it.s + '/' + it.id;
  }
  function itemRow(it, done) {
    var label = it.type === 'paper' ? '📝 ورقة امتحان' : '📖 درس';
    return '<a class="card" href="' + itemHref(it) + '" style="display:block;margin-bottom:8px">' +
      '<div style="display:flex;justify-content:space-between;gap:10px;align-items:center">' +
      '<div><div class="meta">' + label + ' · ' + esc(SUBJ[it.s] || it.s) + '</div>' +
      '<div style="font-size:15.5px;margin-top:4px">' + esc(it.title) + '</div></div>' +
      '<span class="badge' + (done ? '' : ' gray') + '">' + (done ? '✅ خلصته' : 'افتح') + '</span></div></a>';
  }

  var lastHeader = null;
  function render(mount, headerFn) {
    if (headerFn) lastHeader = headerFn;
    var cfg = load();
    var today = dayKey();
    var head = headerFn ? headerFn('خطة مذاكرة', 'خطة يومية من المنهج والوقت الباقي', '#/') : '';
    if (!cfg.g) { cfg = { g: (window.MYGRADE ? window.MYGRADE.get() : 'g2'), t: 't1', date: '', perDay: 3 }; }

    var plan = null;
    if (cfg.date) {
      var todayK = dayKey();
      var snapOk = cfg.days && cfg.days.length && cfg.days[0].date <= todayK && cfg.days[cfg.days.length - 1].date >= todayK;
      if (snapOk) {
        plan = { empty: false, totalLeft: cfg.totalLeft || 0, perDay: cfg.perDay, daysLeft: cfg.daysLeft || cfg.days.length, days: cfg.days };
      } else {
        plan = buildPlan(cfg);
        if (plan && !plan.empty) {
          cfg.days = plan.days; cfg.totalLeft = plan.totalLeft; cfg.daysLeft = plan.daysLeft;
          save(cfg);
        }
      }
    }
    var body = '<div class="wrap"><h1 class="page">خطة مذاكرة</h1>' +
      '<p class="sub">قولّي امتحانك إمتى وكم درس تقدر تاخد في اليوم، وأنا أقسّم المنهج اللي فاضل عليك على الأيام — درس درس بالاسم، وورقة امتحان كل شوية.</p>' +
      '<div class="card"><div style="display:flex;gap:12px;flex-wrap:wrap;align-items:flex-end">' +
      '<label style="display:flex;flex-direction:column;gap:6px;font-weight:700">الصف' +
      '<select id="pl-g" style="background:#141417;color:#f4f4f5;border:1px solid #2a2a30;border-radius:10px;padding:10px;font-family:inherit">' +
      ['g1', 'g2', 'g3'].map(function (g) { return '<option value="' + g + '"' + (cfg.g === g ? ' selected' : '') + '>' + GRADES[g] + '</option>'; }).join('') +
      '</select></label>' +
      '<label style="display:flex;flex-direction:column;gap:6px;font-weight:700">الترم' +
      '<select id="pl-t" style="background:#141417;color:#f4f4f5;border:1px solid #2a2a30;border-radius:10px;padding:10px;font-family:inherit">' +
      ['t1', 't2'].map(function (t) { return '<option value="' + t + '"' + (cfg.t === t ? ' selected' : '') + '>' + TERM[t] + '</option>'; }).join('') +
      '</select></label>' +
      '<label style="display:flex;flex-direction:column;gap:6px;font-weight:700">الامتحان إمتى؟' +
      '<input type="date" id="pl-date" value="' + (cfg.date || '') + '" style="background:#141417;color:#f4f4f5;border:1px solid #2a2a30;border-radius:10px;padding:9px;font-family:inherit"></label>' +
      '<label style="display:flex;flex-direction:column;gap:6px;font-weight:700">دروس في اليوم' +
      '<input type="number" min="1" max="12" id="pl-per" value="' + (cfg.perDay || 3) + '" style="width:90px;background:#141417;color:#f4f4f5;border:1px solid #2a2a30;border-radius:10px;padding:9px;font-family:inherit"></label>' +
      '<button class="btn" id="pl-make" style="width:auto;padding:11px 20px">اعمل الخطة</button>' +
      '<button class="ltool" id="pl-reset">🔄 أعد حساب الخطة</button>' +
      '</div><div class="note" id="pl-note" hidden></div></div>';

    if (!cfg.date) {
      body += '<div class="empty">اختار تاريخ الامتحان واضغط «اعمل الخطة» — الخطة هتتظبط على الأيام اللي فاضلة والمنهج اللي لسه ما ذاكرتوش.</div></div>';
      mount.innerHTML = head + body;
      wire(mount, cfg);
      return;
    }
    if (plan && plan.empty) {
      body += '<div class="card" style="text-align:center"><h3 style="font-size:20px">🎉 خلصت المنهج كله</h3>' +
        '<div class="meta" style="margin-top:8px">مفيش دروس ناقصة في ' + TERM[cfg.t] + '. راجع بأوراق الامتحان أو جرّب «درّبني على اللي بغلط فيه».</div>' +
        '<div style="display:flex;gap:10px;justify-content:center;flex-wrap:wrap;margin-top:12px">' +
        '<a class="btn" href="#/drill" style="width:auto;padding:11px 18px">🎯 تدريب على الأخطاء</a>' +
        '<a class="btn ghost" href="#/me" style="width:auto;padding:11px 18px">سجلي</a></div></div></div>';
      mount.innerHTML = head + body;
      wire(mount, cfg);
      return;
    }

    var daysLeft = plan.daysLeft;
    var todayPlan = plan.days.filter(function (d) { return d.date === today; })[0] || { items: [] };
    var doneMapNow = doneMap();
    var doneToday = todayPlan.items.filter(function (it) { return it.type === 'lesson' && doneMapNow[it.g + '/' + it.s + '/' + it.id]; }).length;
    var totalItems = 0;
    plan.days.forEach(function (d) { totalItems += d.items.filter(function (x) { return x.type === 'lesson'; }).length; });

    body += '<div class="grid two">' +
      '<div class="card"><div class="meta">باقي على الامتحان</div><h3 style="font-size:26px;margin:6px 0">' + arabicNum(daysLeft) + ' يوم</h3>' +
      '<div class="meta">الامتحان: ' + esc(cfg.date) + ' · ' + esc(GRADES[cfg.g]) + ' · ' + esc(TERM[cfg.t]) + '</div></div>' +
      '<div class="card"><div class="meta">فاضل من المنهج</div><h3 style="font-size:26px;margin:6px 0">' + arabicNum(plan.totalLeft) + ' درس</h3>' +
      '<div class="meta">' + arabicNum(plan.perDay) + ' درس في اليوم · خطة ' + arabicNum(plan.days.length) + ' يوم</div></div>' +
      '</div>';

    if (plan.overflow > 0) {
      var canFit = plan.neededPerDay <= 12;
      body += '<div class="card" style="border-color:#b91c1c;margin-top:12px">' +
        '<h3 style="font-size:17px;color:#fca5a5;margin-bottom:6px">⚠️ الخطة دي مش هتلحق المنهج</h3>' +
        '<div class="meta">فاضل ' + arabicNum(plan.totalLeft) + ' درس، وباقي ' + arabicNum(daysLeft) + ' يوم. بخطة ' + arabicNum(plan.perDay) + ' درس في اليوم هتخلص ' + arabicNum(plan.capacity) + ' درس بس — يعني ' + arabicNum(plan.overflow) + ' درس مش هيتجدولوا خالص.</div>' +
        (canFit
          ? '<button class="btn" id="pl-boost" style="margin-top:12px">وزّعها كلها: ' + arabicNum(plan.neededPerDay) + ' درس في اليوم</button>'
          : '<div class="note" style="margin-top:10px">عشان تلحق كل الدروس محتاج ' + arabicNum(plan.neededPerDay) + ' درس في اليوم، وده أكتر من ١٢. قلّل المدة (اختار مادة واحدة) أو ابدأ بدري.</div>') +
        '</div>';
    }
    body += '<h2 class="sec">📅 خطة النهاردة (' + esc(today) + ')</h2>';
    if (!todayPlan.items.length) {
      body += '<div class="empty">مفيش حاجة متبقية النهاردة — خلصت خطة اليوم 👌</div>';
    } else {
      body += '<p class="sub">' + (doneToday ? 'خلصت ' + arabicNum(doneToday) + ' من ' + arabicNum(todayPlan.items.length) + ' — كمّل الباقي.' : 'ابدأ بأول حاجة وخلّصها، وبعدها اللي بعدها.') + '</p>';
      todayPlan.items.forEach(function (it) {
        var isDone = it.type === 'lesson' && !!doneMapNow[it.g + '/' + it.s + '/' + it.id];
        body += itemRow(it, isDone);
      });
    }

    body += '<h2 class="sec">🗓️ بكرة وبعده</h2>';
    plan.days.filter(function (d) { return d.date > today; }).slice(0, 5).forEach(function (d) {
      var names = d.items.map(function (it) { return (it.type === 'paper' ? '📝 ' : '') + it.title; });
      body += '<div class="card" style="margin-bottom:8px"><div class="meta">' + esc(d.date) + ' · ' + arabicNum(d.items.length) + ' مهمة</div>' +
        '<div style="font-size:15px;margin-top:6px">' + names.map(esc).join(' · ') + '</div></div>';
    });
    if (plan.days.length > 6) body += '<div class="note">وفاضل ' + arabicNum(plan.days.length - 6) + ' يوم كمان بعد دول — الخطة محفوظة على جهازك.</div>';

    body += '<div class="note">الخطة بتتظبط على الدروس اللي لسه معلّمهاش «مذاكرة» في التطبيق. علّم الدرس كمذاكرة من صفحته وهو هيختفي من الخطة.</div>' +
      '<div style="display:flex;gap:10px;flex-wrap:wrap;margin-top:14px">' +
      '<a class="btn" href="#/drill" style="width:auto;padding:11px 18px">🎯 درّبني على غلطاتي</a>' +
      '<a class="btn ghost" href="#/me" style="width:auto;padding:11px 18px">سجلي</a></div></div>';
    mount.innerHTML = head + body;
    wire(mount, cfg);
  }

  function wire(mount, cfg) {
    var boost = mount.querySelector('#pl-boost');
    if (boost) boost.onclick = function () {
      var planNow = buildPlan(cfg);
      var need = Math.min(12, Math.max(1, planNow.neededPerDay || cfg.perDay));
      cfg.perDay = need;
      try { save(cfg); } catch (e) {}
      render(mount, lastHeader);
    };
    var rs = mount.querySelector('#pl-reset');
    if (rs) rs.onclick = function () {
      var cur = load();
      delete cur.days; delete cur.totalLeft; delete cur.daysLeft;
      save(cur);
      render(mount, lastHeader);
    };
    var btn = mount.querySelector('#pl-make');
    if (!btn) return;
    btn.onclick = function () {
      var g = mount.querySelector('#pl-g').value;
      var t = mount.querySelector('#pl-t').value;
      var date = mount.querySelector('#pl-date').value;
      var per = parseInt(mount.querySelector('#pl-per').value, 10) || 3;
      var note = mount.querySelector('#pl-note');
      if (!date) {
        note.hidden = false;
        note.textContent = 'اختار تاريخ الامتحان الأول.';
        return;
      }
      if (daysBetween(dayKey(), date) < 0) {
        note.hidden = false;
        note.textContent = 'التاريخ ده فات — اختار تاريخ في المستقبل.';
        return;
      }
      var next = { g: g, t: t, date: date, perDay: per };
      save(next);
      render(mount, lastHeader);
      var n2 = mount.querySelector('#pl-note');
      if (n2) { n2.hidden = false; n2.textContent = 'الخطة اتعملت ✅'; }
    };
  }

  window.PLAN = { render: render, buildPlan: buildPlan, load: load };
})();
