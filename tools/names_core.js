/* Elecmetric weekday names in 11 languages (Day of the Week Calculator, localised names). Index 0 = Sunday ... 6 = Saturday. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.ElecNames = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  var L = {
    en: { name: 'English', rtl: false, full: ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'], short: ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'] },
    hi: { name: 'हिन्दी (Hindi)', rtl: false, full: ['रविवार', 'सोमवार', 'मंगलवार', 'बुधवार', 'गुरुवार', 'शुक्रवार', 'शनिवार'], short: ['रवि', 'सोम', 'मंगल', 'बुध', 'गुरु', 'शुक्र', 'शनि'] },
    es: { name: 'Español (Spanish)', rtl: false, full: ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'], short: ['dom', 'lun', 'mar', 'mié', 'jue', 'vie', 'sáb'] },
    fr: { name: 'Français (French)', rtl: false, full: ['dimanche', 'lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi'], short: ['dim', 'lun', 'mar', 'mer', 'jeu', 'ven', 'sam'] },
    de: { name: 'Deutsch (German)', rtl: false, full: ['Sonntag', 'Montag', 'Dienstag', 'Mittwoch', 'Donnerstag', 'Freitag', 'Samstag'], short: ['So', 'Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa'] },
    pt: { name: 'Português (Portuguese)', rtl: false, full: ['domingo', 'segunda-feira', 'terça-feira', 'quarta-feira', 'quinta-feira', 'sexta-feira', 'sábado'], short: ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb'] },
    it: { name: 'Italiano (Italian)', rtl: false, full: ['domenica', 'lunedì', 'martedì', 'mercoledì', 'giovedì', 'venerdì', 'sabato'], short: ['dom', 'lun', 'mar', 'mer', 'gio', 'ven', 'sab'] },
    ru: { name: 'Русский (Russian)', rtl: false, full: ['воскресенье', 'понедельник', 'вторник', 'среда', 'четверг', 'пятница', 'суббота'], short: ['вс', 'пн', 'вт', 'ср', 'чт', 'пт', 'сб'] },
    ja: { name: '日本語 (Japanese)', rtl: false, full: ['日曜日', '月曜日', '火曜日', '水曜日', '木曜日', '金曜日', '土曜日'], short: ['日', '月', '火', '水', '木', '金', '土'] },
    zh: { name: '中文 (Chinese)', rtl: false, full: ['星期日', '星期一', '星期二', '星期三', '星期四', '星期五', '星期六'], short: ['日', '一', '二', '三', '四', '五', '六'] },
    ar: { name: 'العربية (Arabic)', rtl: true, full: ['الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'], short: ['أحد', 'اثنين', 'ثلاثاء', 'أربعاء', 'خميس', 'جمعة', 'سبت'] }
  };
  var CODES = ['en', 'hi', 'es', 'fr', 'de', 'pt', 'it', 'ru', 'ja', 'zh', 'ar'];
  function lang(c) { return L[c] || L.en; }
  function get(c, wd, short) { var l = lang(c); return (short ? l.short : l.full)[((wd % 7) + 7) % 7]; }
  return { codes: CODES, langs: L, lang: lang, get: get };
});
