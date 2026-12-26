/* أوراق على نمط امتحانات المحافظات — بتتبني من بنك الأسئلة الموجود في التطبيق نفسه.
   تنبيه ثابت: دي أوراق تدريب على الشكل والمواصفات، مش امتحانات محافظات حقيقية ولا أوراق رسمية. */
(function () {
  'use strict';
  var CACHE = {};

  function key(g, s) { return g + '|' + (window.T ? '' : '') + s + '|' + (window.CURTERM || ''); }

  function build(g, s, sb, termKey) {
    var src = (sb && sb.exams) || [];
    if (!src.length) return [];
    var k = g + '|' + s + '|' + termKey;
    if (CACHE[k]) return CACHE[k];

    var order = [], pool = {};
    src.forEach(function (p) {
      (p.sections || []).forEach(function (sec) {
        if (!pool[sec.name]) { pool[sec.name] = { marks: sec.marks, items: [] }; order.push(sec.name); }
        (sec.items || []).forEach(function (it) { pool[sec.name].items.push(it); });
      });
    });
    var shape = {};
    (src[0].sections || []).forEach(function (sec) { shape[sec.name] = (sec.items || []).length; });

    var out = [];
    for (var n = 0; n < 2; n++) {
      var sections = order.map(function (name) {
        var p = pool[name];
        var want = Math.min(shape[name] || p.items.length, p.items.length);
        var items = [];
        for (var i = 0; i < want; i++) items.push(p.items[(n * 3 + i) % p.items.length]);
        return { name: name, marks: p.marks, items: items };
      }).filter(function (sec) { return sec.items.length; });
      if (!sections.length) continue;
      var head = {};
      var h0 = src[0].header || {};
      Object.keys(h0).forEach(function (kk) { head[kk] = h0[kk]; });
      out.push({
        id: 'gov' + (n + 1),
        gov: true,
        title: 'على نمط امتحانات المحافظات — ورقة ' + (n === 0 ? '١' : '٢'),
        header: head,
        sections: sections,
      });
    }
    CACHE[k] = out;
    return out;
  }

  window.GOV = {
    NOTE: 'ورقة تدريب من إعداد التطبيق على شكل ومواصفات امتحانات المحافظات — مش امتحان محافظة حقيقي ولا ورقة رسمية.',
    papers: function (g, s, sb, termKey) { return build(g, s, sb, termKey || 't1'); },
    find: function (g, s, pid, sb, termKey) {
      var list = build(g, s, sb, termKey || 't1');
      for (var i = 0; i < list.length; i++) if (list[i].id === pid) return list[i];
      return null;
    },
  };
})();
