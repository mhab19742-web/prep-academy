/* لوحة الأدمن (مرحلة أ) — تعديل عنوان الدرس وشرحه وأهم النقط، والتعديلات بتتخزن في KV
   فوق المحتوى الأصلي، وبتتطبّق على كل الأجهزة. من غير الأدمن كود مفيش تعديل. */
(function () {
  var CKEY = 'mzakra-prep-content-v1';
  var AKEY = 'mzakra-prep-adminkey-v1';
  var API = (window.JOKER_PROXY || '').replace(/\/+$/, '');
  var HDR = { 'Content-Type': 'application/json', 'x-joker-client': 'prep-academy-2026' };
  var mem = null;

  function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
  function loadLocal() {
    try { return JSON.parse(localStorage.getItem(CKEY) || '{}') || {}; } catch (e) { return {}; }
  }
  function saveLocal(o) {
    mem = o || {};
    try { localStorage.setItem(CKEY, JSON.stringify(mem)); } catch (e) {}
  }
  function getCode() { try { return localStorage.getItem(AKEY) || ''; } catch (e) { return ''; } }
  function setCode(c) { try { if (c) localStorage.setItem(AKEY, c); else localStorage.removeItem(AKEY); } catch (e) {} }

  function post(path, body) {
    if (!API) return Promise.reject(new Error('no_api'));
    return fetch(API + path, { method: 'POST', headers: HDR, body: JSON.stringify(body) })
      .then(function (r) { return r.json().then(function (d) { d.__status = r.status; return d; }); });
  }

  /* بنجيب التعديلات من السيرفر، ولو النت فصل بنشتغل بآخر نسخة محفوظة على الجهاز */
  function refresh() {
    if (!API) return Promise.resolve(null);
    return fetch(API + '/content?t=' + Date.now(), { headers: HDR })
      .then(function (r) { return r.json(); })
      .then(function (d) {
        if (d && d.overrides && typeof d.overrides === 'object') { saveLocal(d.overrides); return d; }
        return null;
      })
      .catch(function () { return null; });
  }

  function apply(g, s, lesson) {
    if (!lesson) return lesson;
    var o = mem || (mem = loadLocal());
    var ov = o[g + '|' + s + '|' + lesson.id];
    if (!ov) return lesson;
    var out = {};
    for (var k in lesson) if (lesson.hasOwnProperty(k)) out[k] = lesson[k];
    if (ov.title) out.title = ov.title;
    if (ov.explain && ov.explain.length) out.explain = ov.explain;
    if (ov.keys && ov.keys.length) out.keys = ov.keys;
    return out;
  }

  function list() { return mem || (mem = loadLocal()); }

  function saveAll(code, ov) {
    return post('/admin/save', { code: code, overrides: ov });
  }

  function download(ov) {
    try {
      var blob = new Blob([JSON.stringify({ app: 'prep-academy', v: 1, at: new Date().toISOString(), overrides: ov }, null, 2)], { type: 'application/json' });
      var a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = 'prep-academy-content-' + new Date().toISOString().slice(0, 10) + '.json';
      document.body.appendChild(a);
      a.click();
      setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 1500);
      return true;
    } catch (e) { return false; }
  }

  function render(mount, headerFn) {
    var head = headerFn ? headerFn('لوحة الأدمن', 'تعديل الدروس والأسئلة', '#/me') : '';
    var code = getCode();
    var ov = list();
    var body;

    if (!code) {
      body = '<div class="wrap"><h1 class="page">لوحة الأدمن</h1>' +
        '<p class="sub">الصفحة دي لصاحب التطبيق بس. اكتب كود الأدمن مرة واحدة، وهيفضل محفوظ على الجهاز ده.</p>' +
        '<div class="card"><h3 style="font-size:17px;margin-bottom:8px">كود الأدمن</h3>' +
        '<input id="admcode" class="essay" style="margin-top:8px;font-size:15px;letter-spacing:1px;direction:ltr" placeholder="XXXX-XXXX-XXXX-XXXX" autocomplete="off" />' +
        '<button class="btn" id="admgo" style="margin-top:12px">ادخل</button>' +
        '<div class="note" id="admnote" hidden></div></div></div>';
      mount.innerHTML = head + body;
      var go = mount.querySelector('#admgo');
      if (go) go.onclick = function () {
        var v = (mount.querySelector('#admcode').value || '').trim();
        var n = mount.querySelector('#admnote');
        if (!v) { n.hidden = false; n.textContent = 'اكتب الكود الأول.'; return; }
        go.disabled = true;
        post('/admin/verify', { code: v }).then(function (d) {
          go.disabled = false;
          if (d && d.ok) { setCode(v); refresh().then(function () { render(mount, headerFn); }); }
          else {
            n.hidden = false;
            n.textContent = d && d.error === 'admin_not_set' ? 'كود الأدمن لسه ما اتعيّنش على السيرفر.' : 'الكود غلط.';
          }
        }).catch(function () {
          go.disabled = false;
          n.hidden = false;
          n.textContent = 'مفيش اتصال بالإنترنت دلوقتي.';
        });
      };
      return;
    }

    /* شاشة اللوحة */
    var tab = mount.getAttribute('data-tab') || 'lessons';
    var g = mount.getAttribute('data-g') || 'g2';
    var s = mount.getAttribute('data-s') || 'ar';
    var editing = mount.getAttribute('data-edit') || '';
    var paperId = mount.getAttribute('data-paper') || '';
    if (tab === 'papers') { renderPapers(mount, headerFn, head, code, ov, g, mount.getAttribute('data-s') || 'ar', paperId); return; }
    var grades = [['g1', 'الصف الأول'], ['g2', 'الصف الثاني'], ['g3', 'الصف الثالث']];
    var subjNames = { ar: 'العربي', en: 'English', st: 'الدراسات', sc: 'العلوم', ma: 'الرياضيات' };
    var edited = Object.keys(ov).length;

    function gradeOptions() {
      return grades.map(function (x) { return '<option value="' + x[0] + '"' + (x[0] === g ? ' selected' : '') + '>' + x[1] + '</option>'; }).join('');
    }
    function subjOptions() {
      var d = window.DATA && window.DATA[g];
      var subs = d ? Object.keys(d.subjects) : ['ar'];
      return subs.map(function (k) { return '<option value="' + k + '"' + (k === s ? ' selected' : '') + '>' + esc((d.subjects[k].name || subjNames[k] || k)) + '</option>'; }).join('');
    }

    if (editing) {
      var sb = window.DATA && window.DATA[g] && window.DATA[g].subjects[s];
      var lesson = null;
      if (sb) sb.lessons.forEach(function (x) { if (x.id === editing) lesson = x; });
      var cur = lesson ? apply(g, s, lesson) : null;
      if (!cur) {
        mount.innerHTML = head + '<div class="wrap"><div class="empty">الدرس مش موجود.</div><a class="btn ghost" href="#/admin">رجوع للوحة</a></div>';
        return;
      }
      var isEdited = !!ov[g + '|' + s + '|' + editing];
      body = '<div class="wrap"><h1 class="page">تعديل: ' + esc(cur.title) + '</h1>' +
        '<div class="note">التعديل بيظهر لكل الطلبة بعد الحفظ. اللي بتسيبه فاضي بيرجع للأصل.</div>' +
        '<div class="card" style="margin-top:12px"><label class="meta">العنوان</label>' +
        '<input id="admtitle" class="essay" style="margin-top:6px" value="' + esc(cur.title) + '" />' +
        '<label class="meta" style="display:block;margin-top:12px">الشرح (فقرة فقرة — سيب سطر فاضي بين كل فقرة)</label>' +
        '<textarea id="admexplain" class="essay" rows="12" style="margin-top:6px;line-height:1.9">' + esc((cur.explain || []).join('\n\n')) + '</textarea>' +
        '<label class="meta" style="display:block;margin-top:12px">أهم النقط (نقطة في كل سطر)</label>' +
        '<textarea id="admkeys" class="essay" rows="7" style="margin-top:6px;line-height:1.9">' + esc((cur.keys || []).join('\n')) + '</textarea>' +
        '<div style="display:flex;gap:10px;flex-wrap:wrap;margin-top:14px">' +
        '<button class="btn" id="admsave">حفظ ونشر</button>' +
        (isEdited ? '<button class="ltool" id="admreset">امسح تعديلي (رجّع الأصل)</button>' : '') +
        '<a class="btn ghost" href="#/admin">رجوع</a></div>' +
        '<div class="note" id="admstatus" hidden></div></div>' +
        '<div class="note">ده تعديل على الشرح والنقط بس في المرحلة دي. الأسئلة والكويزات لسه من المحتوى الأصلي.</div></div>';
      mount.innerHTML = head + body;

      var st = mount.querySelector('#admstatus');
      function status(txt, ok) { st.hidden = false; st.textContent = txt; st.style.color = ok ? '#4ade80' : ''; }

      var saveBtn = mount.querySelector('#admsave');
      saveBtn.onclick = function () {
        var t = (mount.querySelector('#admtitle').value || '').trim();
        var ex = (mount.querySelector('#admexplain').value || '').split(/\n\s*\n/).map(function (x) { return x.trim(); }).filter(Boolean);
        var ks = (mount.querySelector('#admkeys').value || '').split('\n').map(function (x) { return x.trim(); }).filter(Boolean);
        if (!t) { status('العنوان ما ينفعش يبقى فاضي.', false); return; }
        var all = list();
        var key = g + '|' + s + '|' + editing;
        var rec = {};
        if (lesson && t !== lesson.title) rec.title = t;
        if (ex.length) rec.explain = ex;
        if (ks.length) rec.keys = ks;
        if (Object.keys(rec).length) all[key] = rec; else delete all[key];
        saveBtn.disabled = true;
        status('بيحفظ…', true);
        saveAll(code, all).then(function (d) {
          saveBtn.disabled = false;
          if (d && d.ok) { saveLocal(all); status('اتحفظ واتنشر ✅ — افتح الدرس كطالب عادي عشان تشوفه.', true); }
          else if (d && d.error === 'forbidden') { status('كود الأدمن اترفض — اقفل اللوحة وادخل تاني.', false); }
          else { status('الحفظ فشل — النت؟ التعديل لسه على الجهاز بس.', false); }
        }).catch(function () {
          saveBtn.disabled = false;
          status('مفيش اتصال — التعديل ما اتحفظش على السيرفر.', false);
        });
      };

      var resetBtn = mount.querySelector('#admreset');
      if (resetBtn) resetBtn.onclick = function () {
        var all = list();
        delete all[g + '|' + s + '|' + editing];
        resetBtn.disabled = true;
        saveAll(code, all).then(function (d) {
          if (d && d.ok) { saveLocal(all); status('اتمسح — الدرس رجع للأصل ✅', true); }
          else { resetBtn.disabled = false; status('المسح فشل — جرّب تاني.', false); }
        }).catch(function () { resetBtn.disabled = false; status('مفيش اتصال.', false); });
      };
      return;
    }

    var sb2 = window.DATA && window.DATA[g] && window.DATA[g].subjects[s];
    var rows = '';
    if (sb2) {
      rows = sb2.lessons.map(function (l) {
        var isEd = !!ov[g + '|' + s + '|' + l.id];
        return '<div class="row" style="align-items:center;gap:10px;padding:10px 0;border-bottom:1px solid #26262b">' +
          '<div style="flex:1"><div style="font-weight:700">' + esc(apply(g, s, l).title) + '</div>' +
          '<div class="meta">' + (isEd ? '✏️ معدّل منك' : 'أصلي') + '</div></div>' +
          '<button class="ltool" data-edit="' + esc(l.id) + '">عدّل</button></div>';
      }).join('');
    } else rows = '<div class="empty">مفيش محتوى للصف/المادة دي.</div>';

    body = '<div class="wrap"><h1 class="page">لوحة الأدمن</h1>' +
      '<p class="sub">اختار الصف والمادة، بعدين الدرس اللي عايز تعدّله. التعديلات بتتخزن على السيرفر وبتظهر لكل الأجهزة.</p>' +
      '<div style="display:flex;gap:8px;margin-bottom:12px"><button class="ltool" style="border-color:#b91c1c;color:#fca5a5">📚 الدروس</button>' +
      '<button class="ltool" id="tabpapers">📝 أسئلة وأوراق الامتحان</button></div>' +
      '<div class="card"><div style="display:flex;gap:10px;flex-wrap:wrap;align-items:center">' +
      '<select id="admg" class="essay" style="max-width:180px">' + gradeOptions() + '</select>' +
      '<select id="adms" class="essay" style="max-width:220px">' + subjOptions() + '</select>' +
      '<span class="badge">' + edited + ' درس معدّل</span></div>' +
      '<div style="display:flex;gap:10px;flex-wrap:wrap;margin-top:12px">' +
      '<button class="ltool" id="admbackup">⬇️ نزّل نسخة JSON</button>' +
      '<label class="ltool" style="cursor:pointer">⬆️ استورد نسخة<input id="admfile" type="file" accept="application/json,.json" hidden /></label>' +
      '<button class="ltool" id="admrefresh">🔄 حدّث من السيرفر</button>' +
      '<button class="ltool" id="admlock">اقفل اللوحة</button></div>' +
      '<div class="note" id="admstatus2" hidden></div></div>' +
      '<div class="card" style="margin-top:12px">' + rows + '</div>' +
      '<div class="note">النسخة الاحتياطية (JSON) فيها كل تعديلاتك — نزّلها من وقت للتاني. الاستيراد بيستبدل التعديلات كلها باللي في الملف.</div></div>';
    mount.innerHTML = head + body;

    var st2 = mount.querySelector('#admstatus2');
    function status2(txt, ok) { st2.hidden = false; st2.textContent = txt; st2.style.color = ok ? '#4ade80' : ''; }

    var tp = mount.querySelector('#tabpapers');
    if (tp) tp.onclick = function () { mount.setAttribute('data-tab', 'papers'); mount.setAttribute('data-paper', ''); render(mount, headerFn); };
    mount.querySelector('#admg').onchange = function () {
      mount.setAttribute('data-g', this.value); mount.setAttribute('data-edit', '');
      render(mount, headerFn);
    };
    mount.querySelector('#adms').onchange = function () {
      mount.setAttribute('data-s', this.value); mount.setAttribute('data-edit', '');
      render(mount, headerFn);
    };
    Array.prototype.forEach.call(mount.querySelectorAll('[data-edit]'), function (b) {
      b.onclick = function () {
        mount.setAttribute('data-g', g); mount.setAttribute('data-s', s);
        mount.setAttribute('data-edit', b.getAttribute('data-edit'));
        render(mount, headerFn);
      };
    });
    mount.querySelector('#admbackup').onclick = function () {
      if (download(list())) status2('النسخة اتنزلت ✅', true);
      else status2('المتصفح منع التنزيل — جرّب من متصفح تاني.', false);
    };
    var file = mount.querySelector('#admfile');
    file.onchange = function () {
      var f = file.files && file.files[0];
      if (!f) return;
      var fr = new FileReader();
      fr.onload = function () {
        var data;
        try { data = JSON.parse(String(fr.result)); } catch (e) { status2('الملف مش JSON مظبوط.', false); return; }
        var ovv = data && data.overrides ? data.overrides : data;
        if (!ovv || typeof ovv !== 'object') { status2('الملف مفيهوش تعديلات.', false); return; }
        saveAll(code, ovv).then(function (d) {
          if (d && d.ok) { saveLocal(ovv); status2('الاستيراد تم ✅ — ' + Object.keys(ovv).length + ' درس معدّل.', true); render(mount, headerFn); }
          else status2('الاستيراد فشل — الكود أو النت.', false);
        }).catch(function () { status2('مفيش اتصال.', false); });
      };
      fr.readAsText(f);
    };
    mount.querySelector('#admrefresh').onclick = function () {
      refresh().then(function () { render(mount, headerFn); });
    };
    mount.querySelector('#admlock').onclick = function () { setCode(''); render(mount, headerFn); };
  }

  /* ===== المرحلة ب: أسئلة وأوراق الامتحان ===== */
  function paperKey(g, s, pid) { return 'p:' + g + '|' + s + '|' + pid; }

  function applyPaper(g, s, p) {
    if (!p) return p;
    var all = mem || (mem = loadLocal());
    var ov = all[paperKey(g, s, p.id)];
    if (!ov) return p;
    var out = {};
    for (var k in p) if (p.hasOwnProperty(k)) out[k] = p[k];
    if (ov.title) out.title = ov.title;
    out.sections = (p.sections || []).map(function (sec, si) {
      var items = (sec.items || []).map(function (it, ii) {
        var q = ov.items && ov.items[si + '-' + ii];
        if (!q) return it;
        var n = {};
        for (var kk in it) if (it.hasOwnProperty(kk)) n[kk] = it[kk];
        if (q.q) n.q = q.q;
        if (q.o) n.o = q.o;
        if (typeof q.a === 'number') n.a = q.a;
        if (q.why !== undefined) n.why = q.why;
        return n;
      });
      return { name: sec.name, marks: sec.marks, passage: sec.passage, items: items };
    });
    return out;
  }

  function papersOf(g, s) {
    var d = window.DATA && window.DATA[g];
    if (!d) return [];
    var sb = d.subjects && d.subjects[s];
    return (sb && sb.exams) ? sb.exams : [];
  }

  function renderPapers(mount, headerFn, head, code, ov, g, s, paperId) {
    var grades = [['g1', 'الصف الأول'], ['g2', 'الصف الثاني'], ['g3', 'الصف الثالث']];
    var d = window.DATA && window.DATA[g];
    var subs = d && d.subjects ? Object.keys(d.subjects) : [];
    var tabs = '<div style="display:flex;gap:8px;margin-bottom:12px"><button class="ltool" id="tablessons">📚 الدروس</button>' +
      '<button class="ltool" style="border-color:#b91c1c;color:#fca5a5">📝 أسئلة وأوراق الامتحان</button></div>';

    if (paperId) {
      var papers = papersOf(g, s);
      var p0 = null;
      papers.forEach(function (x) { if (x.id === paperId) p0 = x; });
      if (!p0) {
        mount.innerHTML = head + '<div class="wrap">' + tabs + '<div class="empty">الورقة مش موجودة.</div></div>';
        wireTabs(mount, headerFn);
        return;
      }
      var p = applyPaper(g, s, p0);
      var rows = '';
      (p.sections || []).forEach(function (sec, si) {
        rows += '<div class="card" style="margin:10px 0"><div style="font-weight:800;margin-bottom:8px">' + esc(sec.name || '') + (sec.marks ? ' · ' + esc(sec.marks) : '') + '</div>';
        (sec.items || []).forEach(function (it, ii) {
          var k = si + '-' + ii;
          rows += '<div class="pitem" data-k="' + k + '" style="border-top:1px solid #26262b;padding:10px 0">' +
            '<div class="meta">سؤال ' + (si + 1) + '.' + (ii + 1) + '</div>' +
            '<textarea class="essay pq" rows="2" style="margin-top:6px">' + esc(it.q || '') + '</textarea>';
          if (it.o && it.o.length) {
            it.o.forEach(function (o, oi) {
              rows += '<div style="display:flex;gap:8px;align-items:center;margin-top:6px">' +
                '<input type="radio" name="ans-' + k + '" class="pa" data-o="' + oi + '"' + (it.a === oi ? ' checked' : '') + ' />' +
                '<input class="essay po" data-o="' + oi + '" style="flex:1" value="' + esc(o) + '" />' +
                '<span class="meta" style="min-width:28px">' + (oi === 0 ? 'أ' : oi === 1 ? 'ب' : oi === 2 ? 'ج' : 'د') + '</span></div>';
            });
          }
          rows += '<input class="essay pw" style="margin-top:6px" placeholder="سبب الإجابة (اختياري)" value="' + esc(it.why || '') + '" />' +
            '</div>';
        });
        rows += '</div>';
      });

      mount.innerHTML = head + '<div class="wrap">' + tabs +
        '<div style="display:flex;gap:10px;align-items:center;flex-wrap:wrap;margin-bottom:10px">' +
        '<a class="ltool" href="#/admin" id="pback">→ رجوع لأوراق الامتحان</a>' +
        '<button class="btn" id="psave">حفظ ونشر</button>' +
        (ov[paperKey(g, s, paperId)] ? '<button class="ltool" id="preset">امسح تعديلي (رجّع الأصل)</button>' : '') +
        '<span class="badge">' + esc(g.toUpperCase()) + ' · ' + esc(s) + '</span></div>' +
        '<div class="card"><label class="meta">عنوان الورقة</label>' +
        '<input id="ptitle" class="essay" style="margin-top:6px" value="' + esc(p.title || '') + '" /></div>' +
        rows +
        '<div class="note" id="pstatus" hidden></div></div>';

      wireTabs(mount, headerFn);
      var back = mount.querySelector('#pback');
      if (back) back.onclick = function (e) { e.preventDefault(); mount.setAttribute('data-paper', ''); render(mount, headerFn); };

      var st = mount.querySelector('#pstatus');
      function status(txt, ok) { st.hidden = false; st.textContent = txt; st.style.color = ok ? '#4ade80' : ''; }

      var save = mount.querySelector('#psave');
      save.onclick = function () {
        var items = {};
        Array.prototype.forEach.call(mount.querySelectorAll('.pitem'), function (box) {
          var k = box.getAttribute('data-k');
          var q = (box.querySelector('.pq').value || '').trim();
          var opts = Array.prototype.map.call(box.querySelectorAll('.po'), function (i2) { return (i2.value || '').trim(); });
          var radio = box.querySelector('.pa:checked');
          var why = (box.querySelector('.pw').value || '').trim();
          var rec = {};
          if (q) rec.q = q;
          if (opts.length) { rec.o = opts; rec.a = radio ? +radio.getAttribute('data-o') : 0; }
          rec.why = why;
          items[k] = rec;
        });
        var all = list();
        var rec2 = { title: (mount.querySelector('#ptitle').value || '').trim(), items: items };
        all[paperKey(g, s, paperId)] = rec2;
        save.disabled = true;
        status('بيحفظ…', true);
        saveAll(code, all).then(function (r) {
          save.disabled = false;
          if (r && r.ok) { saveLocal(all); status('اتحفظ واتنشر ✅ — افتح الورقة كطالب عادي عشان تشوفها.', true); }
          else if (r && r.error === 'forbidden') status('كود الأدمن اترفض — اقفل اللوحة وادخل تاني.', false);
          else status('الحفظ فشل — النت؟', false);
        }).catch(function () { save.disabled = false; status('مفيش اتصال.', false); });
      };

      var reset = mount.querySelector('#preset');
      if (reset) reset.onclick = function () {
        var all = list();
        delete all[paperKey(g, s, paperId)];
        reset.disabled = true;
        saveAll(code, all).then(function (r) {
          if (r && r.ok) { saveLocal(all); status('اتمسح — الورقة رجعت للأصل ✅', true); }
          else { reset.disabled = false; status('المسح فشل.', false); }
        }).catch(function () { reset.disabled = false; status('مفيش اتصال.', false); });
      };
      return;
    }

    var papers2 = papersOf(g, s);
    var list2 = papers2.length ? papers2.map(function (pp) {
      var edited = !!ov[paperKey(g, s, pp.id)];
      return '<div class="row" style="align-items:center;gap:10px;padding:10px 0;border-bottom:1px solid #26262b">' +
        '<div style="flex:1"><div style="font-weight:700">' + esc(pp.title || pp.id) + '</div>' +
        '<div class="meta">' + (edited ? '✏️ معدّل منك' : 'أصلي') + ' · ' + ((pp.sections || []).length) + ' أقسام</div></div>' +
        '<button class="ltool" data-paper-open="' + esc(pp.id) + '">عدّل</button></div>';
    }).join('') : '<div class="empty">مفيش أوراق امتحان للمادة دي.</div>';

    mount.innerHTML = head + '<div class="wrap">' + tabs +
      '<p class="sub">اختار الصف والمادة، بعدين الورقة. تقدر تعدّل نص السؤال والاختيارات والإجابة الصح وسببها — والتعديل بيظهر لكل الطلبة بعد الحفظ.</p>' +
      '<div class="card"><div style="display:flex;gap:10px;flex-wrap:wrap;align-items:center">' +
      '<select id="pg" class="essay" style="max-width:180px">' + grades.map(function (x) { return '<option value="' + x[0] + '"' + (x[0] === g ? ' selected' : '') + '>' + x[1] + '</option>'; }).join('') + '</select>' +
      '<select id="ps" class="essay" style="max-width:200px">' + subs.map(function (k) { return '<option value="' + k + '"' + (k === s ? ' selected' : '') + '>' + esc((d.subjects[k].name || k)) + '</option>'; }).join('') + '</select></div></div>' +
      '<div class="card" style="margin-top:12px">' + list2 + '</div></div>';

    wireTabs(mount, headerFn);
    mount.querySelector('#pg').onchange = function () { mount.setAttribute('data-g', this.value); mount.setAttribute('data-s', ''); render(mount, headerFn); };
    var ps2 = mount.querySelector('#ps');
    if (ps2) ps2.onchange = function () { mount.setAttribute('data-s', this.value); render(mount, headerFn); };
    Array.prototype.forEach.call(mount.querySelectorAll('[data-paper-open]'), function (b) {
      b.onclick = function () { mount.setAttribute('data-paper', b.getAttribute('data-paper-open')); render(mount, headerFn); };
    });
  }

  function wireTabs(mount, headerFn) {
    var tl = mount.querySelector('#tablessons');
    if (tl) tl.onclick = function () { mount.setAttribute('data-tab', 'lessons'); mount.setAttribute('data-paper', ''); render(mount, headerFn); };
  }

  function boot() {
    mem = loadLocal();
    refresh();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();

  window.ADMIN = { render: render, apply: apply, applyPaper: applyPaper, refresh: refresh, get: list };
})();
