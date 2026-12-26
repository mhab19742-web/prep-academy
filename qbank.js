/* بنك أسئلة موسّع — بيولّد أسئلة إضافية لكل درس من محتواه نفسه
   (أهم النقط + الشرح)، بنفس موضوع الدرس، عشان الكويز يبقى تدريب حقيقي
   و«درّبني على الغلطات» يلاقي أسئلة كفاية على نفس الموضوع.
   التوليد ثابت (seeded) فالأسئلة مش بتتغير كل مرة، ومفيش أي بيانات زيادة بتتحمّل. */
(function () {
  var CACHE = {};
  var MAX_DEF = 5, MAX_REV = 5, MAX_RECALL = 3, MAX_CLOZE = 2, MAX_TOTAL = 14;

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
  function esc(s) { return String(s); }

  /* كل التعريفات والنقط في المادة — عشان الاختيارات الغلط تبقى من نفس المجال */
  function subjectFacts(g, s, t) {
    var key = 'f|' + g + '|' + s + '|' + t;
    if (CACHE[key]) return CACHE[key];
    var facts = { defs: [], terms: [], lines: [] };
    try {
      var d = window.DATA && window.DATA[g];
      var m = (t === 't2') ? (d && d.t2) : (d && d.subjects);
      var sb = m && m[s];
      (sb && sb.lessons || []).forEach(function (l0) {
        var l = (window.ADMIN && window.ADMIN.apply) ? window.ADMIN.apply(g, s, l0) : l0;
        (l.keys || []).forEach(function (k) {
          var kk = clean(k);
          if (kk.length < 12) return;
          var h = head(kk);
          if (h) { facts.defs.push({ term: h.front, def: kk }); facts.terms.push(h.front); }
        });
        (l.explain || []).forEach(function (p) {
          sentences(p).forEach(function (sn) {
            var h2 = pickTerm(sn, facts);
            if (h2) facts.terms.push(h2);
            if (sn.length >= 50 && sn.length <= 170) facts.lines.push(sn);
          });
        });
      });
    } catch (e) {}
    facts.terms = uniq(facts.terms).filter(function (x) { return x && x.length >= 3 && x.length <= 40; });
    CACHE[key] = facts;
    return facts;
  }

  function uniq(a) {
    var seen = {}, out = [];
    a.forEach(function (x) { var k = clean(x); if (k && !seen[k]) { seen[k] = 1; out.push(k); } });
    return out;
  }
  function sentences(text) {
    return clean(text).split(/[.؟!؛]\s+/).map(function (x) { return x.trim(); }).filter(function (x) { return x.length >= 40 && x.length <= 220; });
  }
  function head(text) {
    var t = clean(text);
    var m = t.match(/^([^:،—–-]{3,40})\s*[:،—–-]\s*(.{8,})$/);
    if (m) return { front: m[1].trim(), back: m[2].trim() };
    return null;
  }
  /* بندوّر على مصطلح جوه الجملة (من نقط الدرس) عشان نعمله فراغ */
  function pickTerm(sentence, facts) {
    var found = null;
    (facts.terms || []).forEach(function (t) {
      if (found) return;
      if (t && t.length >= 4 && sentence.indexOf(t) >= 0 && sentence.length > t.length + 25) found = t;
    });
    return found;
  }

  function similar(list, answer, seed, n) {
    var r = rng(seed);
    var cand = list.filter(function (x) { return clean(x) !== clean(answer) && clean(x).length >= 8; });
    /* الأقرب في الطول الأول، وبعدين خلط */
    cand.sort(function (a, b) { return Math.abs(a.length - answer.length) - Math.abs(b.length - answer.length); });
    var near = cand.slice(0, Math.max(n * 3, 8));
    var out = shuffle(near, seed).slice(0, n);
    return out;
  }

  function buildOptions(correct, distractors, seed) {
    var opts = [correct].concat(distractors);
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

    var pairs = (l.keys || []).map(function (k) {
      var kk = clean(k);
      var h = head(kk);
      return h ? { front: h.front, def: kk, tail: h.back } : null;
    }).filter(Boolean);

    /* ١) إيه المقصود بـ «كذا»؟ (المصطلح ← التعريف) */
    shuffle(pairs, seed).slice(0, MAX_DEF).forEach(function (p, i) {
      var q = 'إيه المقصود بـ «' + p.front + '»؟';
      if (seenQ[q]) return;
      seenQ[q] = 1;
      var distract = similar(facts.defs.map(function (d) { return d.def; }), p.def, seed + i + 1, 3);
      if (distract.length < 3) return;
      var built = buildOptions(p.def, distract, seed + i + 7);
      out.push({ q: q, o: built.o, a: built.a, why: 'من أهم نقط درس «' + l.title + '».', topic: l.title, gen: 1 });
    });

    /* ٢) العكس: إيه المصطلح اللي معناه كذا؟ */
    shuffle(pairs, seed + 21).slice(0, MAX_REV).forEach(function (p, i) {
      if (!p.tail || p.tail.length < 10) return;
      var q = 'إيه المصطلح اللي معناه: «' + p.tail + '»؟';
      if (seenQ[q]) return;
      seenQ[q] = 1;
      var distract = similar(facts.terms, p.front, seed + i + 31, 3);
      if (distract.length < 3) return;
      var built = buildOptions(p.front, distract, seed + i + 41);
      out.push({ q: q, o: built.o, a: built.a, why: 'ده تعريف «' + p.front + '» في درس «' + l.title + '».', topic: l.title, gen: 1 });
    });

    /* ٣) أي جملة دي من الدرس؟ (اختبار استرجاع من الشرح) */
    var ownLines = [];
    (l.explain || []).forEach(function (p) { sentences(p).forEach(function (sn) { if (sn.length >= 50 && sn.length <= 170) ownLines.push(sn); }); });
    shuffle(ownLines, seed + 51).slice(0, MAX_RECALL).forEach(function (line) {
      var q = 'أي جملة دي من درس «' + l.title + '»؟';
      if (seenQ[q]) return;
      var others = similar(facts.lines, line, seed + hash(line), 3);
      if (others.length < 3) return;
      seenQ[q] = 1;
      var built = buildOptions(line, others, seed + hash(line) + 3);
      out.push({ q: q, o: built.o, a: built.a, why: 'الجملة دي من شرح الدرس، والباقي من دروس تانية في نفس المادة.', topic: l.title, gen: 1 });
    });

    /* ٤) إكمال من الشرح — بس لو المصطلح من الدرس وبيظهر مرة واحدة */
    var ownTerms = uniq(pairs.map(function (p) { return p.front; })).filter(function (x) { return x.length >= 6 && x.length <= 30; });
    var clozes = [];
    (l.explain || []).forEach(function (p) { sentences(p).forEach(function (sn) { clozes.push(sn); }); });
    shuffle(clozes, seed + 3).slice(0, 20).forEach(function (sn) {
      if (out.filter(function (q) { return /^كمّل/.test(q.q); }).length >= MAX_CLOZE) return;
      var hit = null;
      ownTerms.forEach(function (tm) {
        if (hit) return;
        var first = sn.indexOf(tm);
        if (first >= 0 && sn.indexOf(tm, first + 1) < 0) hit = tm;
      });
      if (!hit) return;
      var blanked = sn.replace(hit, 'ــــــــ');
      var q2 = 'كمّل: ' + blanked;
      if (seenQ[q2] || q2.length > 260) return;
      seenQ[q2] = 1;
      var distract2 = similar(facts.terms, hit, seed + hash(q2), 3);
      if (distract2.length < 3) return;
      var built2 = buildOptions(hit, distract2, seed + hash(q2) + 5);
      out.push({ q: q2, o: built2.o, a: built2.a, why: 'الجملة دي من شرح درس «' + l.title + '».', topic: l.title, gen: 1 });
    });

    return out;
  }

  /* الدرس كامل: الأسئلة المكتوبة + المولّدة */
  function extend(g, s, l, t) {
    if (!l) return [];
    var term = t || (window.CUR_TERM || 't1');
    var authored = (l.quiz || []).slice();
    var gen = forLesson(g, s, l, term);
    var seen = {};
    authored.forEach(function (q) { seen[clean(q.q)] = 1; });
    gen = gen.filter(function (q) { return !seen[clean(q.q)]; });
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
