/* الشرح الكامل — أولى إعدادي · الرياضيات · الترم الأول — محمّل متزامن */
window.EXPLAIN = window.EXPLAIN || {};
(function () {
  var files = ['explain-g1-ma-t1.js', 'explain-g1-ma-t1b.js'];
  for (var i = 0; i < files.length; i++) {
    try {
      var x = new XMLHttpRequest();
      x.open('GET', files[i], false);
      x.send(null);
      if (x.status >= 200 && x.status < 300) { (0, eval)(x.responseText); }
    } catch (e) {}
  }
})();
