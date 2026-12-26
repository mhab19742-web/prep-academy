/* عارض الرياضيات: كسور وجذور وأسس + أشكال SVG — math.js */
(function () {
  function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
  function frac(n, d) { return '<span class="fr" dir="ltr"><span class="frn">' + n + '</span><span class="frd">' + d + '</span></span>'; }
  function rad(x) { return '<span class="sq" dir="ltr"><span class="sqr">√</span><span class="sqq">' + x + '</span></span>'; }

  var HOLD = [];
  function hold(html) { HOLD.push(html); return '\u0001' + (HOLD.length - 1) + '\u0001'; }

  function typeset(src) {
    HOLD = [];
    var s = esc(String(src == null ? '' : src));
    // سنوات زي 2026/2027 ما تتحولش لكسر
    s = s.replace(/\b(19|20)\d\d\s*\/\s*(19|20)\d\d\b/g, function (m) { return hold('<span class="mth">' + m + '</span>'); });
    // الجذر
    s = s.replace(/√\s*\(([^()]{1,28})\)/g, function (_, x) { return rad(typeset(x)); });
    s = s.replace(/√\s*([0-9]+(?:\.[0-9]+)?|[A-Za-z\u0621-\u064A])/g, function (_, x) { return rad(x); });
    // الكسور
    s = s.replace(/(\([^()\/]{1,28}\)|[0-9]+(?:\.[0-9]+)?|[A-Za-z\u0621-\u064A])\s*\/\s*(\([^()\/]{1,28}\)|[0-9]+(?:\.[0-9]+)?|[A-Za-z\u0621-\u064A])/g,
      function (_, n, d) { return frac(typeset(n), typeset(d)); });
    // الأسس
    s = s.replace(/\^\s*\{([^}]{1,14})\}/g, '<sup>$1</sup>');
    s = s.replace(/\^\s*([0-9A-Za-z]+)/g, '<sup>$1</sup>');
    s = s.replace(/²/g, '<sup>2</sup>').replace(/³/g, '<sup>3</sup>');
    s = s.replace(/(^|[\s(\[,])(-\d+(?:\.\d+)?)/g, function (_, pre, num) { return pre + hold('<bdi dir="ltr">' + num + '</bdi>'); });
    s = s.replace(/\u0001(\d+)\u0001/g, function (_, i) { return HOLD[+i] || ''; });
    return s;
  }

  /* ===== الأشكال ===== */
  function svg(inner, w, h, cls) {
    return '<svg class="figsvg ' + (cls || '') + '" viewBox="0 0 ' + w + ' ' + h + '" width="100%" role="img">' + inner + '</svg>';
  }
  function t(x, y, s, size, anchor, cls) {
    return '<text x="' + x + '" y="' + y + '" font-size="' + (size || 12) + '" text-anchor="' + (anchor || 'middle') +
      '" direction="ltr" class="figtx ' + (cls || '') + '">' + esc(s) + '</text>';
  }
  function line(x1, y1, x2, y2, cls) { return '<line x1="' + x1 + '" y1="' + y1 + '" x2="' + x2 + '" y2="' + y2 + '" class="figln ' + (cls || '') + '"/>'; }

  var FIGS = {
    /* خط الأعداد */
    numline: function (f) {
      var min = f.min, max = f.max, W = 320, y = 90, x0 = 24, x1 = 296;
      var sc = function (v) { return x0 + (v - min) / (max - min) * (x1 - x0); };
      var out = line(x0, y, x1, y, 'ax') + '<polygon points="' + x1 + ',' + y + ' ' + (x1 - 7) + ',' + (y - 4) + ' ' + (x1 - 7) + ',' + (y + 4) + '" class="figar"/>';
      for (var v = Math.ceil(min); v <= max; v++) {
        out += line(sc(v), y - 4, sc(v), y + 4) + t(sc(v), y + 18, String(v), 10);
      }
      (f.pts || []).forEach(function (p, i) {
        var x = sc(p.v);
        var dx = (i % 2 ? 12 : -12), dy = -12 - (i % 3) * 13;
        out += '<circle cx="' + x + '" cy="' + y + '" r="4" class="figdot"/>' + t(x + dx, y + dy, p.l, 11, 'middle', 'figlbl');
      });
      return svg(out, W, 140);
    },
    /* فترة على خط الأعداد */
    interval: function (f) {
      var min = f.min, max = f.max, W = 320, y = 90, x0 = 24, x1 = 296;
      var sc = function (v) { return x0 + (v - min) / (max - min) * (x1 - x0); };
      var a = sc(f.a), b = sc(f.b);
      var out = line(x0, y, x1, y, 'ax') +
        '<rect x="' + a + '" y="' + (y - 7) + '" width="' + (b - a) + '" height="14" class="figbar"/>' +
        '<circle cx="' + a + '" cy="' + y + '" r="5" class="figopen"/>' +
        '<circle cx="' + b + '" cy="' + y + '" r="5" class="figdot"/>';
      for (var v = Math.ceil(min); v <= max; v++) out += line(sc(v), y - 4, sc(v), y + 4) + t(sc(v), y + 18, String(v), 10);
      out += t(a, y - 16, String(f.a), 11) + t(b, y - 16, String(f.b), 11);
      if (f.l) out += t(160, 26, f.l, 13, 'middle', 'figcap');
      return svg(out, W, 140);
    },
    /* مستطيل التحليل (س+أ)(س+ب) */
    rectprod: function (f) {
      var out = '';
      var x = 60, y = 40, w1 = 110, w2 = 90, h1 = 70, h2 = 40;
      out += '<rect x="' + x + '" y="' + y + '" width="' + w1 + '" height="' + h1 + '" class="figcell"/>' +
        '<rect x="' + (x + w1) + '" y="' + y + '" width="' + w2 + '" height="' + h1 + '" class="figcell"/>' +
        '<rect x="' + x + '" y="' + (y + h1) + '" width="' + w1 + '" height="' + h2 + '" class="figcell"/>' +
        '<rect x="' + (x + w1) + '" y="' + (y + h1) + '" width="' + w2 + '" height="' + h2 + '" class="figcell"/>';
      out += t(x + w1 / 2, y + h1 / 2 + 5, f.c1 || 'س²', 14) + t(x + w1 + w2 / 2, y + h1 / 2 + 5, f.c2 || '٢س', 14);
      out += t(x + w1 / 2, y + h1 + h2 / 2 + 5, f.c3 || '٣س', 14) + t(x + w1 + w2 / 2, y + h1 + h2 / 2 + 5, f.c4 || '٦', 14);
      out += t(x + w1 / 2, y - 8, f.top1 || 'س', 12) + t(x + w1 + w2 / 2, y - 8, f.top2 || '٢', 12);
      out += t(x - 14, y + h1 / 2, f.side1 || 'س', 12) + t(x - 14, y + h1 + h2 / 2, f.side2 || '٣', 12);
      return svg(out, 320, 170);
    },
    /* مثلث عام */
    tri: function (f) {
      var v = f.v || [[50, 140], [270, 140], [160, 36]];
      var out = '<polygon points="' + v.map(function (p) { return p.join(','); }).join(' ') + '" class="figpoly"/>';
      (f.labels || ['أ', 'ب', 'ج']).forEach(function (l, i) {
        if (!l) return;
        var p = v[i], dx = p[0] < 160 ? -14 : 14, dy = p[1] > 100 ? 16 : -8;
        out += t(p[0] + dx, p[1] + dy, l, 13, 'middle', 'figlbl');
      });
      (f.sides || []).forEach(function (sd) {
        var p = v[sd.i[0]], q = v[sd.i[1]];
        out += t((p[0] + q[0]) / 2 + (sd.dx || 0), (p[1] + q[1]) / 2 + (sd.dy || 0), sd.l, 11, 'middle');
      });
      if (f.right !== undefined) {
        var rp = v[f.right], a = 14;
        var p1 = v[(f.right + 1) % 3], p2 = v[(f.right + 2) % 3];
        var u1 = [(p1[0] - rp[0]) / Math.hypot(p1[0] - rp[0], p1[1] - rp[1]), (p1[1] - rp[1]) / Math.hypot(p1[0] - rp[0], p1[1] - rp[1])];
        var u2 = [(p2[0] - rp[0]) / Math.hypot(p2[0] - rp[0], p2[1] - rp[1]), (p2[1] - rp[1]) / Math.hypot(p2[0] - rp[0], p2[1] - rp[1])];
        out += '<path d="M' + (rp[0] + u1[0] * a) + ',' + (rp[1] + u1[1] * a) + ' L' + (rp[0] + (u1[0] + u2[0]) * a) + ',' + (rp[1] + (u1[1] + u2[1]) * a) + ' L' + (rp[0] + u2[0] * a) + ',' + (rp[1] + u2[1] * a) + '" class="figmark"/>';
      }
      if (f.medians) {
        v.forEach(function (p, i) {
          var q = v[(i + 1) % 3], r = v[(i + 2) % 3];
          var m = [(q[0] + r[0]) / 2, (q[1] + r[1]) / 2];
          out += line(p[0], p[1], m[0], m[1], 'dash');
        });
        var g = [(v[0][0] + v[1][0] + v[2][0]) / 3, (v[0][1] + v[1][1] + v[2][1]) / 3];
        out += '<circle cx="' + g[0] + '" cy="' + g[1] + '" r="3.5" class="figdot"/>' + t(g[0] + 10, g[1] - 6, f.glabel || 'نقطة التلاقي', 10, 'start');
      }
      if (f.ticks) {
        f.ticks.forEach(function (tk) {
          var p = v[tk[0]], q = v[tk[1]];
          var mx = (p[0] + q[0]) / 2, my = (p[1] + q[1]) / 2;
          out += line(mx - 4, my - 4, mx + 4, my + 4, 'tick') + line(mx - 4, my + 4, mx + 4, my - 4, 'tick');
        });
      }
      if (f.cap) out += t(160, 172, f.cap, 11, 'middle', 'figcap');
      return svg(out, 320, 180);
    },
    /* متوازيان وقاطع */
    parallel: function (f) {
      var out = line(30, 60, 290, 60, 'ax') + line(30, 130, 290, 130, 'ax');
      out += line(70, 25, 240, 165, 'ax');
      out += t(292, 60, 'ل١', 11, 'start') + t(292, 130, 'ل٢', 11, 'start');
      if (f.a1) out += t(104, 52, f.a1, 11) + t(196, 122, f.a1, 11);
      if (f.a2) out += t(120, 88, f.a2, 11) + t(210, 96, f.a2, 11);
      if (f.cap) out += t(160, 178, f.cap, 11, 'middle', 'figcap');
      return svg(out, 320, 190);
    },
    /* مضلع منتظم */
    poly: function (f) {
      var n = f.n || 5, cx = 160, cy = 88, R = 60, pts = [];
      for (var i = 0; i < n; i++) {
        var a = -Math.PI / 2 + i * 2 * Math.PI / n;
        pts.push([cx + R * Math.cos(a), cy + R * Math.sin(a)]);
      }
      var out = '<polygon points="' + pts.map(function (p) { return p[0].toFixed(1) + ',' + p[1].toFixed(1); }).join(' ') + '" class="figpoly"/>';
      pts.forEach(function (p, i) { out += t(p[0] + (p[0] < cx ? -10 : 10), p[1] + (p[1] < cy ? -6 : 14), (f.labels || [])[i] || '', 11); });
      if (f.cap) out += t(160, 172, f.cap, 11, 'middle', 'figcap');
      return svg(out, 320, 180);
    },
    /* منحنى تجميعي */
    ogive: function (f) {
      var xs = f.xs || [], ys = f.ys || [], W = 320, H = 190, x0 = 40, y0 = 150, x1 = 300, y1 = 24;
      var mx = Math.max.apply(null, xs), my = Math.max.apply(null, ys);
      var px = function (v) { return x0 + v / mx * (x1 - x0); }, py = function (v) { return y0 - v / my * (y0 - y1); };
      var out = line(x0, y0, x1, y0, 'ax') + line(x0, y0, x0, y1, 'ax');
      var path = '';
      xs.forEach(function (v, i) {
        var X = px(v), Y = py(ys[i]);
        path += (i ? 'L' : 'M') + X + ',' + Y + ' ';
        out += '<circle cx="' + X + '" cy="' + Y + '" r="3" class="figdot"/>' + t(X, y0 + 15, String(v), 10);
      });
      out += '<path d="' + path + '" class="figln curve"/>';
      if (f.cap) out += t(160, 12, f.cap, 11, 'middle', 'figcap');
      return svg(out, W, H);
    },
    /* أعمدة */
    bars: function (f) {
      var labels = f.labels || [], vals = f.values || [], W = 320, H = 190, x0 = 36, y0 = 150, x1 = 306, y1 = 26;
      var my = Math.max.apply(null, vals) || 1, n = vals.length;
      var bw = (x1 - x0) / n * 0.62;
      var out = line(x0, y0, x1, y0, 'ax') + line(x0, y0, x0, y1, 'ax');
      vals.forEach(function (v, i) {
        var cx = x0 + (x1 - x0) * (i + 0.5) / n, h = v / my * (y0 - y1);
        out += '<rect x="' + (cx - bw / 2) + '" y="' + (y0 - h) + '" width="' + bw + '" height="' + h + '" class="figbar"/>';
        out += t(cx, y0 - h - 5, String(v), 10) + t(cx, y0 + 15, labels[i], 10);
      });
      if (f.cap) out += t(160, 12, f.cap, 11, 'middle', 'figcap');
      return svg(out, W, H);
    }
  };

  function fig(spec) {
    if (!spec || !FIGS[spec.t]) return '';
    try { return FIGS[spec.t](spec); } catch (e) { return ''; }
  }

  window.MATHX = { typeset: typeset, fig: fig };
})();
