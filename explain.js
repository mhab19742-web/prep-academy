/* فهرس الشروح الكاملة — ملف شرح واحد لكل مادة-ترم، بيتحمّل عند الطلب مش مع فتح التطبيق. */
window.EXPLAIN = window.EXPLAIN || {};
window.EXPLAIN_FILES = {
  'g2|t1|ma': {
    file: 'explain-g2-ma-t1.js',
    ids: ['ma1', 'ma2', 'ma3', 'ma4', 'ma5', 'ma6', 'ma7', 'ma8', 'ma9', 'ma10', 'ma11', 'ma12', 'ma13', 'ma14', 'ma15', 'ma16']
  },
  'g2|t1|sc': {
    file: 'explain-g2-sc-t1.js',
    ids: ['sc1', 'sc2', 'sc3', 'sc4', 'sc5', 'sc6', 'sc7', 'sc8', 'sc9', 'sc10', 'sc11']
  },
  'g2|t1|st': {
    file: 'explain-g2-st-t1.js',
    ids: ['st1', 'st2', 'st3', 'st4', 'st5', 'st6', 'st7', 'st8', 'st9', 'st10', 'st11']
  },
  'g2|t1|en': {
    file: 'explain-g2-en-t1.js',
    ids: ['en1', 'en2', 'en3', 'en4', 'en5', 'en6', 'en7', 'en8', 'en9', 'en10', 'en11', 'en12']
  },
  'g2|t1|ar': {
    file: 'explain-g2-ar-t1.js',
    ids: ['ar1', 'ar2', 'ar3', 'ar4', 'ar5', 'ar6', 'ar7', 'ar8', 'ar9', 'ar10', 'ar11', 'ar12', 'ar13', 'ar14', 'ar15']
  },
  'g2|t2|ar': {
    file: 'explain-g2-ar-t2.js',
    ids: ['t2ar1', 't2ar2', 't2ar3', 't2ar4', 't2ar5', 't2ar6', 't2ar7', 't2ar8', 't2ar9', 't2ar10', 't2ar11', 't2ar12', 't2ar13']
  },
  'g2|t2|en': {
    file: 'explain-g2-en-t2.js',
    ids: ['t2en1', 't2en2', 't2en3', 't2en4', 't2en5', 't2en6', 't2en7', 't2en8', 't2en9', 't2en10', 't2en11', 't2en12']
  },
  'g2|t2|st': {
    file: 'explain-g2-st-t2.js',
    ids: ['t2st1', 't2st2', 't2st3', 't2st4', 't2st5', 't2st6', 't2st7', 't2st8', 't2st9', 't2st10', 't2st11']
  },
  'g1|t1|ar': {
    file: 'explain-g1-ar-t1a.js',
    ids: ['ar1', 'ar2', 'ar3', 'ar4', 'ar5', 'ar6', 'ar7', 'ar8', 'ar9', 'ar10', 'ar11', 'ar12', 'ar13', 'ar14', 'ar15', 'ar16', 'ar17', 'ar18', 'ar19']
  },
  'g1|t2|ma': {
    file: 'explain-g1-ma-t2.js',
    ids: ['t2ma1', 't2ma2', 't2ma3', 't2ma4', 't2ma5', 't2ma6', 't2ma7', 't2ma8', 't2ma9', 't2ma10', 't2ma11', 't2ma12', 't2ma13', 't2ma14']
  },
  'g1|t2|sc': {
    file: 'explain-g1-sc-t2.js',
    ids: ['t2sc1', 't2sc2', 't2sc3', 't2sc4', 't2sc5', 't2sc6', 't2sc7', 't2sc8', 't2sc9']
  },
  'g1|t2|st': {
    file: 'explain-g1-st-t2.js',
    ids: ['t2st1', 't2st2', 't2st3', 't2st4', 't2st5', 't2st6', 't2st7', 't2st8', 't2st9', 't2st10', 't2st11']
  },
  'g1|t2|en': {
    file: 'explain-g1-en-t2.js',
    ids: ['t2en1', 't2en2', 't2en3', 't2en4', 't2en5', 't2en6', 't2en7', 't2en8', 't2en9', 't2en10', 't2en11', 't2en12']
  },
  'g1|t2|ar': {
    file: 'explain-g1-ar-t2a.js',
    ids: ['t2ar1', 't2ar2', 't2ar3', 't2ar4', 't2ar5', 't2ar6', 't2ar7', 't2ar8', 't2ar9', 't2ar10', 't2ar11', 't2ar12', 't2ar13', 't2ar14', 't2ar15', 't2ar16', 't2ar17']
  },
  'g1|t1|en': {
    file: 'explain-g1-en-t1a.js',
    ids: ['en1', 'en2', 'en3', 'en4', 'en5', 'en6', 'en7', 'en8', 'en9', 'en10', 'en11', 'en12']
  },
  'g1|t1|ma': {
    file: 'explain-g1-ma-t1a.js',
    ids: ['ma1', 'ma2', 'ma3', 'ma4', 'ma5', 'ma6', 'ma7', 'ma8', 'ma9', 'ma10', 'ma11', 'ma12', 'ma13', 'ma14', 'ma15', 'ma16']
  },
  'g1|t1|sc': {
    file: 'explain-g1-sc-t1a.js',
    ids: ['sc1', 'sc2', 'sc3', 'sc4', 'sc5', 'sc6', 'sc7', 'sc8', 'sc9', 'sc10', 'sc11', 'sc12']
  },
  'g1|t1|st': {
    file: 'explain-g1-st-t1a.js',
    ids: ['st1', 'st2', 'st3', 'st4', 'st5', 'st6', 'st7', 'st8', 'st9', 'st10', 'st11']
  },
  'g2|t2|sc': {
    file: 'explain-g2-sc-t2.js',
    ids: ['t2sc1', 't2sc2', 't2sc3', 't2sc4', 't2sc5', 't2sc6', 't2sc7', 't2sc8', 't2sc9']
  },
  'g2|t2|ma': {
    file: 'explain-g2-ma-t2.js',
    ids: ['t2ma1', 't2ma2', 't2ma3', 't2ma4', 't2ma5', 't2ma6', 't2ma7', 't2ma8', 't2ma9', 't2ma10', 't2ma11', 't2ma12', 't2ma13', 't2ma14', 't2ma15']
  },
  'g3|t1|ar': {
    file: 'explain-g3-ar-t1.js',
    ids: ['ar1', 'ar2', 'ar3', 'ar4', 'ar5', 'ar6', 'ar7', 'ar8', 'ar9', 'ar10', 'ar11', 'ar12', 'ar13',
      'ar14', 'ar15', 'ar16', 'ar17', 'ar18', 'ar19', 'ar20', 'ar21', 'ar22', 'ar23', 'ar24', 'ar25', 'ar26']
  },
  'g3|t1|en': {
    file: 'explain-g3-en-t1.js',
    ids: ['en1', 'en2', 'en3', 'en4', 'en5', 'en6', 'en7', 'en8', 'en9', 'en10', 'en11', 'en12']
  },
  'g3|t1|st': {
    file: 'explain-g3-st-t1.js',
    ids: ['st1', 'st2', 'st3', 'st4', 'st5', 'st6', 'st7', 'st8', 'st9', 'st10', 'st11', 'st12']
  },
  'g3|t1|sc': {
    file: 'explain-g3-sc-t1.js',
    ids: ['sc1', 'sc2', 'sc3', 'sc4', 'sc5', 'sc6', 'sc7', 'sc8', 'sc9']
  },
  'g3|t1|ma': {
    file: 'explain-g3-ma-t1.js',
    ids: ['ma1', 'ma2', 'ma3', 'ma4', 'ma5', 'ma6', 'ma7', 'ma8', 'ma9', 'ma10', 'ma11']
  },
  'g3|t2|ar': {
    file: 'explain-g3-ar-t2.js',
    ids: ['t2ar1', 't2ar2', 't2ar3', 't2ar4', 't2ar5', 't2ar6', 't2ar7', 't2ar8', 't2ar9', 't2ar10', 't2ar11', 't2ar12']
  },
  'g3|t2|en': {
    file: 'explain-g3-en-t2.js',
    ids: ['t2en1', 't2en2', 't2en3', 't2en4', 't2en5', 't2en6', 't2en7', 't2en8', 't2en9', 't2en10', 't2en11', 't2en12']
  },
  'g3|t2|st': {
    file: 'explain-g3-st-t2.js',
    ids: ['t2st1', 't2st2', 't2st3', 't2st4', 't2st5', 't2st6', 't2st7', 't2st8', 't2st9', 't2st10', 't2st11', 't2st12', 't2st13']
  },
  'g3|t2|sc': {
    file: 'explain-g3-sc-t2.js',
    ids: ['t2sc1', 't2sc2', 't2sc3', 't2sc4', 't2sc5', 't2sc6', 't2sc7']
  },
  'g3|t2|ma': {
    file: 'explain-g3-ma-t2.js',
    ids: ['t2ma1', 't2ma2', 't2ma3', 't2ma4', 't2ma5', 't2ma6', 't2ma7', 't2ma8', 't2ma9', 't2ma10', 't2ma11', 't2ma12', 't2ma13', 't2ma14', 't2ma15', 't2ma16', 't2ma17', 't2ma18', 't2ma19', 't2ma20']
  }
};
