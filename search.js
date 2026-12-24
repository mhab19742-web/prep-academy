/* بحث شامل — دروس وامتحانات في كل الصفوف والمواد والترمين، شغال أوفلاين */
(function () {
  var GRADES = { g1: 'الصف الأول الإعدادي', g2: 'الصف الثاني الإعدادي', g3: 'الصف الثالث الإعدادي' };
  var SUBJ = { ar: 'اللغة العربية', en: 'English', st: 'الدراسات الاجتماعية', sc: 'العلوم', ma: 'الرياضيات' };
  var TERM = { t1: 'الترم الأول', t2: 'الترم الثاني' };
  var AR_D = /[\u0660-\u0669]/g;
  var DIAC = /[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED\u0640]/;

  function asciiDigits(s) {
    return String(s).replace(AR_D, function (d) { return String.fromCharCode(d.charCodeAt(0) - 1632 + 48); });
  }
  /* تطبيع الحروف العربية مع خريطة ترجع للعنوان الأصلي */
  function normMap(text) {
    var src = asciiDigits(String(text)).toLowerCase();
    var out = '', map = [];
    for (var i = 0; i < src.length; i++) {
      var ch = src[i];
      if (DIAC.test(ch)) continue;
      if (ch === 'أ' || ch === 'إ' || ch === 'آ' || ch === 'ٱ') ch = 'ا';
      else if (ch === 'ى' || ch === 'ئ') ch = 'ي';
      else if (ch === 'ة') ch = 'ه';
      else if (ch === 'ؤ') ch = 'و';
      else if (ch === 'ك') ch = 'ك';
      out += ch;
      map.push(i);
    }
    map.push(src.length);
    return { n: out, map: map };
  }
  function norm(text) { return normMap(text).n; }
  function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'); }

  function words(q) {
    return norm(q).split(/[^0-9a-z\u0600-\u06FF]+/).filter(function (w) { return w.length > 0; });
  }
  function stripAl(w) {
    if (w.length > 3 && w.indexOf('ال') === 0) return w.slice(2);
    return w;
  }

  var IDX = null;
  function buildIndex() {
    if (IDX) return IDX;
    var out = [];
    var D = window.DATA || {};
    Object.keys(GRADES).forEach(function (g) {
      var d = D[g];
      if (!d) return;
      var bags = [
        { t: 't1', subs: d.subjects || {} },
        { t: 't2', subs: d.t2 || {} }
      ];
      bags.forEach(function (bag) {
        Object.keys(bag.subs).forEach(function (s) {
          var sb = bag.subs[s];
          if (!sb) return;
          (sb.lessons || []).forEach(function (l) {
            var body = []
              .concat((l.explain || []).map(function (p) { return typeof p === 'string' ? p : (p && p.t ? p.t : ''); }))
              .concat(l.keys || [])
              .concat((l.quiz || []).map(function (q) { return typeof q.q === 'string' ? q.q : (q.q && q.q.t ? q.q.t : ''); }))
              .join(' \n ');
            out.push({
              type: 'lesson', g: g, s: s, t: bag.t, id: l.id, title: l.title || '',
              body: body, nt: norm(l.title || ''), nb: norm(body),
              url: '#/' + g + '/' + bag.t + '/' + s + '/' + l.id
            });
          });
          (sb.exams || []).forEach(function (p) {
            var body = [];
            if (p.header) Object.keys(p.header).forEach(function (k) { body.push(k + ' ' + p.header[k]); });
            (p.sections || []).forEach(function (sec) {
              body.push(sec.name || '');
              (sec.items || []).forEach(function (it) {
                if (it.q) body.push(typeof it.q === 'string' ? it.q : (it.q.t || ''));
                (it.o || []).forEach(function (o) { body.push(typeof o === 'string' ? o : (o.t || '')); });
                if (it.why) body.push(typeof it.why === 'string' ? it.why : '');
              });
            });
            out.push({
              type: 'paper', g: g, s: s, t: bag.t, id: p.id, title: p.title || '',
              body: body.join(' \n '), nt: norm(p.title || ''), nb: norm(body.join(' \n ')),
              url: '#/' + g + '/' + bag.t + '/' + s + '/exam/' + p.id
            });
          });
        });
      });
    });
    IDX = out;
    return IDX;
  }

  function highlight(raw, ws) {
    var m = normMap(raw), ranges = [];
    ws.forEach(function (w) {
      var from = 0, p;
      while ((p = m.n.indexOf(w, from)) >= 0) {
        ranges.push([m.map[p], m.map[p + w.length]]);
        from = p + w.length;
        if (ranges.length > 40) break;
      }
    });
    if (!ranges.length) return esc(raw);
    ranges.sort(function (a, b) { return a[0] - b[0]; });
    var merged = [];
    ranges.forEach(function (r) {
      var last = merged[merged.length - 1];
      if (last && r[0] <= last[1]) last[1] = Math.max(last[1], r[1]);
      else merged.push([r[0], r[1]]);
    });
    var html = '', pos = 0;
    merged.forEach(function (r) {
      html += esc(raw.slice(pos, r[0])) + '<mark>' + esc(raw.slice(r[0], r[1])) + '</mark>';
      pos = r[1];
    });
    html += esc(raw.slice(pos));
    return html;
  }

  function snippet(e, ws) {
    var m = normMap(e.body), pos = -1;
    for (var i = 0; i < ws.length; i++) {
      var p = m.n.indexOf(ws[i]);
      if (p >= 0) { pos = p; break; }
    }
    if (pos < 0) return esc(e.body.slice(0, 140).replace(/\s+/g, ' ').trim()) + '…';
    var a = Math.max(0, pos - 60), b = Math.min(m.n.length, pos + 110);
    var s0 = m.map[a], s1 = m.map[b];
    var raw = e.body.slice(s0, s1).replace(/\s+/g, ' ').trim();
    return (s0 > 0 ? '… ' : '') + highlight(raw, ws) + (s1 < e.body.length ? ' …' : '');
  }

  function search(q) {
    var ws = words(q);
    if (!ws.length) return { items: [], ws: ws };
    var idx = buildIndex();
    var strict = [], loose = [];
    idx.forEach(function (e) {
      var titleHit = ws.every(function (w) { return e.nt.indexOf(w) >= 0; });
      if (titleHit) { strict.push({ e: e, score: 100 + ws.length * 5 }); return; }
      var bodyHit = ws.every(function (w) { return e.nb.indexOf(w) >= 0; });
      if (bodyHit) { strict.push({ e: e, score: 50 }); return; }
      var alt = ws.map(stripAl);
      if (alt.join('') !== ws.join('') && alt.every(function (w) { return e.nt.indexOf(w) >= 0 || e.nb.indexOf(w) >= 0; })) {
        loose.push({ e: e, score: 20 });
      }
    });
    var all = strict.concat(loose);
    all.sort(function (x, y) {
      if (y.score !== x.score) return y.score - x.score;
      return (x.e.type === 'lesson' ? 0 : 1) - (y.e.type === 'lesson' ? 0 : 1);
    });
    var partial = [];
    if (!all.length && ws.length) {
      idx.forEach(function (e) {
        var hit = 0;
        ws.forEach(function (w) { if (e.nt.indexOf(w) >= 0 || e.nb.indexOf(w) >= 0) hit++; });
        if (hit) partial.push({ e: e, score: hit * 10 + (e.nt.indexOf(ws[0]) >= 0 ? 5 : 0) });
      });
      partial.sort(function (x, y) { return y.score - x.score; });
      partial = partial.slice(0, 12);
    }
    return { items: all, ws: ws, loose: loose.length && !strict.length, partial: partial };
  }

  function suggestions(q) {
    var ws = words(q);
    if (!ws.length) return [];
    var idx = buildIndex(), seen = {}, out = [];
    var key = ws.map(stripAl);
    idx.forEach(function (e) {
      if (out.length >= 6) return;
      var t = e.nt;
      var near = key.some(function (w) {
        var head = w.slice(0, Math.max(3, Math.min(5, w.length)));
        return head.length >= 3 && t.indexOf(head) >= 0;
      });
      if (near && !seen[e.title + e.g + e.s]) {
        seen[e.title + e.g + e.s] = 1;
        out.push(e);
      }
    });
    return out;
  }

  function label(e) {
    return (e.type === 'lesson' ? 'درس' : 'ورقة امتحان') + ' · ' + (SUBJ[e.s] || '') + ' · ' + (GRADES[e.g] || '') + ' · ' + (TERM[e.t] || '');
  }

  function card(e, ws) {
    return '<a class="card sr" href="' + e.url + '">' +
      '<div style="display:flex;justify-content:space-between;gap:10px;align-items:flex-start">' +
      '<div><div class="meta"><span class="badge' + (e.type === 'paper' ? '' : ' gray') + '">' + (e.type === 'lesson' ? '📖 درس' : '📝 ورقة امتحان') + '</span> ' + esc(label(e).split(' · ').slice(1).join(' · ')) + '</div>' +
      '<h3 style="font-size:17px;margin:6px 0">' + highlight(e.title, ws) + '</h3></div>' +
      '<span class="chev">‹</span></div>' +
      '<div class="meta" style="margin-top:8px;line-height:1.9">' + snippet(e, ws) + '</div></a>';
  }

  function renderSearch(mount, headerFn, q) {
    var head = headerFn ? headerFn('بحث', 'كل الدروس والامتحانات · كل الصفوف والترمين', '#/') : '';
    mount.innerHTML = head +
      '<div class="wrap"><h1 class="page">دوّر على أي حاجة</h1>' +
      '<p class="sub">اكتب اسم درس أو كلمة من الشرح أو عنوان ورقة امتحان — البحث بيلاقي بأي طريقة كتابة للهمزة والتاء المربوطة والياء.</p>' +
      '<input id="sr-q" type="search" autocomplete="off" placeholder="مثال: الهمزة، الفاعل، أسطوانة، امتحان…" style="width:100%;padding:14px 16px;border-radius:14px;background:#141417;color:#f4f4f5;border:1px solid #2a2a30;font-size:16px;margin-top:8px">' +
      '<div id="sr-out"></div></div>';

    var input = mount.querySelector('#sr-q');
    var out = mount.querySelector('#sr-out');
    input.value = q || '';

    function draw() {
      var qq = input.value.trim();
      if (qq.length < 2) {
        out.innerHTML = '<div class="note" style="margin-top:16px">اكتب حرفين على الأقل. البحث بيشتغل من غير نت لأنه بيدوّر في المحتوى اللي على جهازك.</div>';
        return;
      }
      var res = search(qq);
      var items = res.items;
      if (!items.length) {
        var sug = res.partial.length ? res.partial.map(function (x) { return x.e; }) : suggestions(qq);
        out.innerHTML = '<div class="empty" style="margin-top:16px"><b>مفيش نتايج</b> لـ «' + esc(qq) + '».<br>' +
          (res.loose ? 'جرّب تشيل «ال» من أول الكلمة.<br>' : '') +
          'قرّب الكلمة أو جرّب كلمة تانية من الدرس.</div>' +
          (sug.length
            ? '<h2 class="sec">أقرب حاجة موجودة</h2>' + sug.map(function (e) { return card(e, res.ws); }).join('')
            : '<div class="note">جرّب كلمة من العنوان زي: <a href="#/search/' + encodeURIComponent('الهمزة') + '">الهمزة</a> · <a href="#/search/' + encodeURIComponent('الطاقة') + '">الطاقة</a> · <a href="#/search/' + encodeURIComponent('المعادلة') + '">المعادلة</a></div>');
        return;
      }
      var lessons = items.filter(function (x) { return x.e.type === 'lesson'; });
      var papers = items.filter(function (x) { return x.e.type === 'paper'; });
      var html = '<div class="note" style="margin-top:14px">' + items.length + ' نتيجة' +
        (res.loose ? ' — مفيش تطابق حرفي، دي أقرب نتايج بعد تجاهل «ال».' : '') + '</div>';
      if (lessons.length) {
        html += '<h2 class="sec">📖 دروس (' + lessons.length + ')</h2>' +
          lessons.slice(0, 30).map(function (x) { return card(x.e, res.ws); }).join('');
      }
      if (papers.length) {
        html += '<h2 class="sec">📝 أوراق امتحان (' + papers.length + ')</h2>' +
          papers.slice(0, 30).map(function (x) { return card(x.e, res.ws); }).join('');
      }
      out.innerHTML = html;
    }

    input.addEventListener('input', function () {
      draw();
      var h = '#/search' + (input.value.trim() ? '/' + encodeURIComponent(input.value.trim()) : '');
      if (location.hash !== h) history.replaceState(null, '', h);
    });
    draw();
    try { input.focus(); } catch (e) {}
  }

  window.SEARCH = { render: renderSearch, norm: norm, build: buildIndex };
})();
