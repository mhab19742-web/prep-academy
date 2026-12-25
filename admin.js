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
    var head = headerFn ? headerFn('لوحة الأدمن', 'تعديل المحتوى · مرحلة أ', '#/me') : '';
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
    var g = mount.getAttribute('data-g') || 'g2';
    var s = mount.getAttribute('data-s') || 'ar';
    var editing = mount.getAttribute('data-edit') || '';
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

  function boot() {
    mem = loadLocal();
    refresh();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();

  window.ADMIN = { render: render, apply: apply, refresh: refresh, get: list };
})();
