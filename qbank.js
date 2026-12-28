/* بنك أسئلة موسّع — بيولّد أسئلة إضافية لكل درس من محتواه نفسه
   (أهم النقط + الشرح)، بنفس موضوع الدرس، عشان الكويز يبقى تدريب حقيقي
   و«درّبني على الغلطات» يلاقي أسئلة كفاية على نفس الموضوع.
   التوليد ثابت (seeded) فالأسئلة مش بتتغير كل مرة، ومفيش أي بيانات زيادة بتتحمّل.

   قاعدة الجودة: السؤال المولّد ميتقبلش غير لو
   - ٤ اختيارات مختلفة،
   - الإجابة الصح مش أطول أو أقصر اختيار بشكل يفضحها،
   - الاختيارات كلها من نفس نوع الإجابة (تعريف ↔ تعريف، مصطلح ↔ مصطلح). */
(function () {
  var CACHE = {};
  var MAX_DEF = 2, MAX_REV = 1, MAX_CLOZE = 2, MAX_TOTAL = 8;
  var MAX_TERM = 26, MAX_DEF_TEXT = 140;

  function hash(str) {
    var h = 2166136261;
    for (var i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = (h * 16777619) >>> 0; }
    return h >>> 0;
  }
  function rng(seed) {
    var x = seed || 1;
    return function () { x = (x * 1103515245 + 12345) & 0x7fffffff; return x / 0x7fffffff; };
  }
  function shuffle(arr, seed) {
    var a = arr.slice(), r = rng(seed);
    for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(r() * (i + 1)); var t = a[i]; a[i] = a[j]; a[j] = t; }
    return a;
  }
  function clean(s) { return String(s || '').replace(/\s+/g, ' ').trim(); }
  function norm(s) { return clean(s).replace(/[«»"'’‘\u0640]/g, '').replace(/[.،؛:!؟]/g, '').toLowerCase(); }
  function words(s) { return clean(s).split(/\s+/).filter(Boolean).length; }

  /* كل التعريفات والمصطلحات في المادة — عشان الاختيارات الغلط تبقى من نفس المجال */
  function subjectFacts(g, s, t) {
    var key = 'f|' + g + '|' + s + '|' + t;
    if (CACHE[key]) return CACHE[key];
    var facts = { defs: [], terms: [], byUnit: {} };
    try {
      var d = window.DATA && window.DATA[g];
      var m = (t === 't2') ? (d && d.t2) : (d && d.subjects);
      var sb = m && m[s];
      var units = (window.UNITS && window.UNITS[g + '|' + t + '|' + s]) || {};
      (sb && sb.lessons || []).forEach(function (l0) {
        var l = (window.ADMIN && window.ADMIN.apply) ? window.ADMIN.apply(g, s, l0) : l0;
        var un = units[l0.id] || '';
        (l.keys || []).forEach(function (k) {
          var h = head(k);
          if (!h) return;
          facts.defs.push({ term: h.front, def: h.def, unit: un });
          facts.terms.push(h.front);
          if (un) { (facts.byUnit[un] = facts.byUnit[un] || []).push(h); }
        });
      });
    } catch (e) {}
    var seen = {};
    facts.defs = facts.defs.filter(function (x) {
      var k = norm(x.term);
      if (!k || seen[k]) return false;
      seen[k] = 1;
      return true;
    });
    facts.terms = facts.defs.map(function (x) { return x.term; });
    CACHE[key] = facts;
    return facts;
  }

  /* كلمة مربوطة بضمير («اختراعه»، «عناصرها»، «فائدته») مش مصطلح — بنرفضها */
  function isTerm(front) {
    var f = clean(front);
    if (!f) return false;
    if (/[،,]/.test(f)) return false;
    if (words(f) > 2) return false;
    var last = f.split(/\s+/).pop();
    if (/(ه|ها|هم|هما|هن|ي|نا|ك|كم)$/.test(last) && last.length <= 12) return false;
    if (/^(اختبار|ملخص|سؤال|أسئلة|الدرس|الفكرة|الهدف|مثال|أمثلة|نشاط|تدريب|مراجعة|واجب|تقييم)\b/.test(f)) return false;
    if (words(f) === 1 && /^(هذا|هذه|ذلك|تلك|هؤلاء|أهم|أول|ثاني|ثالث)$/.test(f)) return false;
    if (/^(خصائص|مميزات|الحل|الأسباب|النتائج|أنواع|عناصر|خطوات|مفهوم|تعريف|أهمية|فوائد|أهداف|ملاحظات|أمثلة|مثال|نوع|القيم|الأفكار|الصور|العاطفة|الأسلوب)$/.test(f)) return false;
    if (/\d/.test(f)) return false;
    return true;
  }

  /* مصطلح : تعريف — بنقبل النقط اللي شكلها «مصطلح: شرح» بس.
     مش بنقسم على الفاصلة العادية (،) لأنها بتخلي جملة كاملة تتحوّل «مصطلح». */
  function head(text) {
    var t = clean(text);
    var m = t.match(/^([^:：—–]{3,40})\s*[:：—–]\s*(.{15,})$/);
    if (!m) return null;
    var front = clean(m[1]), def = clean(m[2]);
    if (front.length > MAX_TERM || words(front) > 3) return null;
    if (def.length < 15) return null;
    if (/^(هو|هي|وهو|وهي|أي|إن|أن)\b/.test(front)) return null;
    if (!isTerm(front)) return null;
    return { front: front, def: def };
  }

  function sentences(text) {
    return clean(text).split(/[.؟!؛]\s+/).map(function (x) { return x.trim(); }).filter(function (x) { return x.length >= 50 && x.length <= 200; });
  }

  /* اختيارات غلط قريبة في الطول من الإجابة الصح، ومن نفس النوع */
  function similar(pool, answer, seed, n) {
    var a = clean(answer);
    var seen = {}; seen[norm(a)] = 1;
    var cand = pool.filter(function (x) {
      var c = clean(x);
      if (!c || c.length > MAX_DEF_TEXT) return false;
      if (seen[norm(c)]) return false;
      if (c.indexOf(a) >= 0 || a.indexOf(c) >= 0) return false;   // واحد جوه التاني = اختيارين متساويين
      var ratio = c.length / a.length;
      return ratio >= 0.55 && ratio <= 1.8;
    });
    var r = rng(seed);
    cand.sort(function (x, y) { return Math.abs(x.length - a.length) - Math.abs(y.length - a.length); });
    var near = cand.slice(0, Math.max(n * 4, 10));
    var out = [];
    shuffle(near, seed).forEach(function (c) {
      if (out.length >= n) return;
      var k = norm(c);
      if (seen[k]) return;
      seen[k] = 1;
      out.push(clean(c));
    });
    return out;
  }

  /* الإجابة الصح ما تبانش من طولها */
  function lengthOk(correct, others) {
    var lens = others.map(function (x) { return clean(x).length; });
    if (!lens.length) return false;
    var mx = Math.max.apply(null, lens), mn = Math.min.apply(null, lens);
    var c = clean(correct).length;
    if (c > mx * 1.45) return false;
    if (c < mn * 0.6) return false;
    return true;
  }

  function buildOptions(correct, distractors, seed) {
    if (distractors.length < 3) return null;
    if (!lengthOk(correct, distractors)) return null;
    var opts = [correct].concat(distractors.slice(0, 3));
    var seen = {}, bad = false;
    opts.forEach(function (o) { var k = norm(o); if (seen[k]) bad = true; seen[k] = 1; });
    if (bad) return null;
    var r = rng(seed);
    for (var i = opts.length - 1; i > 0; i--) { var j = Math.floor(r() * (i + 1)); var t = opts[i]; opts[i] = opts[j]; opts[j] = t; }
    var a = opts.indexOf(correct);
    return { o: opts, a: a < 0 ? 0 : a };
  }

  /* أسئلة إضافية لدرس واحد */
  function forLesson(g, s, l, t) {
    if (!l) return [];
    var term = t || 't1';
    var seed = hash(g + '|' + s + '|' + term + '|' + (l.id || l.title || ''));
    var facts = subjectFacts(g, s, term);
    var out = [];
    var seenQ = {};

    var pairs = (l.keys || []).map(function (k) { return head(k); }).filter(Boolean);
    var ownDefs = pairs.map(function (p) { return p.def; });
    var ownTerms = pairs.map(function (p) { return p.front; });
    var units = (window.UNITS && window.UNITS[g + '|' + term + '|' + s]) || {};
    var myUnit = units[l.id] || '';
    var unitDefs = (myUnit && facts.byUnit[myUnit] ? facts.byUnit[myUnit] : []).map(function (x) { return x.def; });
    var unitTerms = (myUnit && facts.byUnit[myUnit] ? facts.byUnit[myUnit] : []).map(function (x) { return x.term; });
    /* الاختيارات الغلط من نفس الدرس أو نفس الوحدة بس — مفيش خلط مواد ومواضيع */
    var defsPool = ownDefs.concat(unitDefs.filter(function (d) { return ownDefs.indexOf(d) < 0; }));
    var termPool = ownTerms.concat(unitTerms.filter(function (x) { return ownTerms.indexOf(x) < 0; }))
      .filter(function (x) { return clean(x).length <= 24 && words(x) <= 4; });
    var clozePool = ownTerms.filter(function (x) { return clean(x).length <= 24 && words(x) <= 4; });

    /* ١) إيه المقصود بـ «مصطلح»؟ (المصطلح ← التعريف) */
    shuffle(pairs, seed).slice(0, MAX_DEF).forEach(function (p, i) {
      var q = 'إيه المقصود بـ «' + p.front + '»؟';
      if (seenQ[q]) return;
      var distract = similar(ownDefs, p.def, seed + i + 1, 3);
      var built = buildOptions(p.def, distract, seed + i + 7);
      if (!built) return;
      seenQ[q] = 1;
      out.push({ q: q, o: built.o, a: built.a, why: 'ده تعريف «' + p.front + '» من أهم نقط درس «' + l.title + '».', topic: l.title, gen: 1 });
    });

    /* ٢) إيه المصطلح اللي معناه كذا؟ (التعريف ← المصطلح) */
    shuffle(pairs, seed + 21).slice(0, MAX_REV).forEach(function (p, i) {
      if (!p.def || p.def.length < 20) return;
      var q = 'إيه المصطلح اللي معناه: «' + p.def + '»؟';
      if (seenQ[q] || q.length > 240) return;
      var distract = similar(ownTerms, p.front, seed + i + 31, 3);
      var built = buildOptions(p.front, distract, seed + i + 41);
      if (!built) return;
      seenQ[q] = 1;
      out.push({ q: q, o: built.o, a: built.a, why: 'ده تعريف «' + p.front + '» في درس «' + l.title + '».', topic: l.title, gen: 1 });
    });

    /* ٣) إكمال من الشرح — بس لو المصطلح من الدرس وبيظهر مرة واحدة */
    var clozeTerms = ownTerms.filter(function (x) { return x.length >= 6 && x.length <= 24; });
    if (clozeTerms.length >= 1) {
      var clozes = [];
      (l.explain || []).forEach(function (p) { sentences(p).forEach(function (sn) { clozes.push(sn); }); });
      shuffle(clozes, seed + 3).forEach(function (sn) {
        if (out.filter(function (q) { return /^كمّل/.test(q.q); }).length >= MAX_CLOZE) return;
        var hit = null;
        clozeTerms.forEach(function (tm) {
          if (hit) return;
          var first = sn.indexOf(tm);
          if (first >= 0 && sn.indexOf(tm, first + 1) < 0) hit = tm;
        });
        if (!hit) return;
        var blanked = sn.replace(hit, 'ــــــــ');
        var q2 = 'كمّل: ' + blanked;
        if (seenQ[q2] || q2.length > 220) return;
        var distract2 = similar(clozePool, hit, seed + hash(q2), 3);
        var built2 = buildOptions(hit, distract2, seed + hash(q2) + 5);
        if (!built2) return;
        seenQ[q2] = 1;
        out.push({ q: q2, o: built2.o, a: built2.a, why: 'الجملة دي من شرح درس «' + l.title + '».', topic: l.title, gen: 1 });
      });
    }

    return out;
  }

  /* الدرس كامل: الأسئلة المكتوبة + المولّدة */
  function extend(g, s, l, t) {
    if (!l) return [];
    var term = t || (window.CUR_TERM || 't1');
    var authored = (l.quiz || []).slice();
    var gen = forLesson(g, s, l, term);
    var seen = {};
    authored.forEach(function (q) { seen[norm(q.q)] = 1; });
    gen = gen.filter(function (q) { return !seen[norm(q.q)]; });
    return authored.concat(gen).slice(0, MAX_TOTAL);
  }

  /* أسئلة على موضوع (عنوان درس) — للتدريب على الغلطات */
  function forTopic(g, s, topic, t) {
    var term = t || 't1';
    var d = window.DATA && window.DATA[g];
    var m = (term === 't2') ? (d && d.t2) : (d && d.subjects);
    var sb = m && m[s];
    if (!sb) return [];
    var want = clean(topic).slice(0, 18);
    var found = null;
    (sb.lessons || []).forEach(function (l) {
      if (found) return;
      if (clean(l.title).indexOf(want) >= 0 || want.indexOf(clean(l.title).slice(0, 18)) >= 0) found = l;
    });
    if (!found) return [];
    var lx = (window.ADMIN && window.ADMIN.apply) ? window.ADMIN.apply(g, s, found) : found;
    return extend(g, s, lx, term).map(function (q) {
      return { q: q.q, o: q.o, a: q.a, why: q.why };
    });
  }

  window.QBANK = { extend: extend, forLesson: forLesson, forTopic: forTopic };
})();
