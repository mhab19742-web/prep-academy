/* تذكير المذاكرة — شغال جوّه التطبيق من غير سيرفر ومن غير حساب.
   بتختار وقت، ولما تفتح التطبيق بعد الوقت ده وانت لسه مذاكرتش النهاردة،
   بيطلعلك شريط تذكير (ولو الإشعارات مسموحة، إشعار كمان والتطبيق مفتوح). */
(function () {
  var KEY = 'mzakra-prep-remind-v1';
  var PKEY = 'mzakra-prep-progress-v1';

  function load() {
    var o = {};
    try { o = JSON.parse(localStorage.getItem(KEY) || '{}') || {}; } catch (e) { o = {}; }
    if (typeof o.on !== 'boolean') o.on = false;
    if (!o.time) o.time = '17:00';
    return o;
  }
  function save(o) { try { localStorage.setItem(KEY, JSON.stringify(o)); } catch (e) {} }
  function dayKey(d) {
    d = d || new Date();
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  }
  function studiedToday() {
    try {
      var p = JSON.parse(localStorage.getItem(PKEY) || '{}') || {};
      return !!(p.days && p.days[dayKey()]);
    } catch (e) { return false; }
  }
  function minutesOf(hhmm) {
    var a = String(hhmm || '17:00').split(':');
    return (parseInt(a[0], 10) || 0) * 60 + (parseInt(a[1], 10) || 0);
  }

  function banner(trial) {
    var old = document.querySelector('.remindbar');
    if (old) old.remove();
    var b = document.createElement('div');
    b.className = 'remindbar';
    b.style.cssText = 'position:fixed;bottom:0;left:0;right:0;z-index:98;background:#1c1917;border-top:2px solid #b91c1c;' +
      'color:#f4f4f5;padding:12px 14px;display:flex;gap:10px;align-items:center;flex-wrap:wrap;font-size:14.5px;box-shadow:0 -6px 20px rgba(0,0,0,.5)';
    b.innerHTML = '<span style="flex:1;min-width:180px">⏰ وقت المذاكرة — لسه مذاكرتش النهاردة. عشر دقايق بس وتبدأ.</span>' +
      '<a href="#/g2/t1" id="remindgo" style="background:#b91c1c;color:#fff;text-decoration:none;font-weight:700;padding:9px 16px;border-radius:10px">يلا نذاكر</a>' +
      '<button id="remindx" style="background:transparent;border:1px solid #3f3f46;color:#a1a1aa;border-radius:10px;padding:9px 12px;font-family:inherit;cursor:pointer">✕</button>';
    document.body.appendChild(b);
    var x = document.getElementById('remindx');
    if (x) x.onclick = function () { b.remove(); };
    var go = document.getElementById('remindgo');
    if (go) go.onclick = function () { b.remove(); };
    if (!trial) setTimeout(function () { if (b.parentNode) b.remove(); }, 20000);
  }

  function notify() {
    try {
      if (!('Notification' in window) || Notification.permission !== 'granted') return;
      new Notification('وقت المذاكرة ⏰', { body: 'لسه مذاكرتش النهاردة — افتح التطبيق وخد عشر دقايق.', icon: 'icon-red-192.png', tag: 'mzakra-remind' });
    } catch (e) {}
  }

  /* بتتنادى مع كل تنقّل — رخيصة ومحمية بـ lastFired */
  function check() {
    var s = load();
    if (!s.on) return;
    if (studiedToday()) return;
    if (s.lastFired === dayKey()) return;
    var now = new Date();
    if (now.getHours() * 60 + now.getMinutes() < minutesOf(s.time)) return;
    s.lastFired = dayKey();
    save(s);
    banner(false);
    notify();
  }

  function render(mount, headerFn) {
    var s = load();
    var head = headerFn ? headerFn('تذكير المذاكرة', 'إعداد بسيط · على الجهاز ده', '#/me') : '';
    var body = '<div class="wrap"><h1 class="page">⏰ تذكير المذاكرة</h1>' +
      '<p class="sub">اختار وقت تحب التطبيق يفكّرك فيه. لو فتحت التطبيق بعد الوقت ده وانت لسه مذاكرتش النهاردة، هيطلعلك تذكير — ولو الإشعارات مسموحة هيجيلك إشعار كمان والتطبيق مفتوح.</p>' +
      '<div class="card"><div style="display:flex;gap:14px;align-items:center;flex-wrap:wrap">' +
      '<label style="display:flex;gap:8px;align-items:center;font-weight:700">التذكير شغال' +
      '<input type="checkbox" id="rmon" ' + (s.on ? 'checked' : '') + ' style="width:22px;height:22px"></label>' +
      '<label style="display:flex;gap:8px;align-items:center;font-weight:700">الوقت' +
      '<input type="time" id="rmtime" value="' + s.time + '" style="background:#141417;color:#f4f4f5;border:1px solid #2a2a30;border-radius:10px;padding:8px 10px;font-family:inherit"></label>' +
      '<button class="btn" id="rmsave" style="width:auto;padding:10px 18px">احفظ</button>' +
      '<button class="ltool" id="rmtest">جرّب التذكير دلوقتي</button>' +
      '</div><div class="note" id="rmnote" hidden></div></div>' +
      '<div class="note">الحقيقة اللي لازم تعرفها: التطبيق من غير سيرفر، فمفيش إشعار بيوصل والتطبيق مقفول. التذكير بيظهر أول ما تفتح التطبيق بعد الوقت اللي اختارته. لو عايز إشعار بيوصل والتطبيق مقفول، ده محتاج سيرفر إشعارات.</div>' +
      '<div style="display:flex;gap:10px;flex-wrap:wrap;margin-top:14px">' +
      '<a class="btn ghost" href="#/me">سجلي</a><a class="btn ghost" href="#/">الرئيسية</a></div></div>';
    mount.innerHTML = head + body;

    function note(t) { var n = mount.querySelector('#rmnote'); n.hidden = false; n.textContent = t; }
    var sv = mount.querySelector('#rmsave');
    if (sv) sv.onclick = function () {
      var o = load();
      o.on = !!mount.querySelector('#rmon').checked;
      o.time = mount.querySelector('#rmtime').value || '17:00';
      o.lastFired = null;
      save(o);
      note(o.on ? 'اتحفظ ✅ التذكير هيجيلك الساعة ' + o.time + '.' : 'التذكير متوقف.');
      if (o.on) {
        try {
          if ('Notification' in window && Notification.permission === 'default') {
            Notification.requestPermission().then(function (p) {
              note(p === 'granted' ? 'اتحفظ ✅ والإشعارات مسموحة — هيجيلك إشعار كمان والتطبيق مفتوح.' : 'اتحفظ ✅ (الإشعارات مش مسموحة — التذكير هيظهر جوّه التطبيق بس).');
            }).catch(function () {});
          }
        } catch (e) {}
      }
    };
    var ts = mount.querySelector('#rmtest');
    if (ts) ts.onclick = function () { banner(true); note('ده شكل التذكير — بيقفل لوحده بعد شوية أو لما تدوس ✕.'); };
  }

  window.REMIND = { check: check, render: render, load: load };
})();
