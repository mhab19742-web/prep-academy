/* الشرح الكامل — أولى إعدادي · اللغة العربية · الترم الثاني — محمّل متزامن */
window.EXPLAIN = window.EXPLAIN || {};
(function () {
  var files = ['explain-g1-ar-t2.js', 'explain-g1-ar-t2b.js'];
  for (var i = 0; i < files.length; i++) {
    try {
      var x = new XMLHttpRequest();
      x.open('GET', files[i], false);
      x.send(null);
      if (x.status >= 200 && x.status < 300) { (0, eval)(x.responseText); }
    } catch (e) {}
  }
})();
