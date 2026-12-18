/* Elecmetric interface language: hand written, shared by every page (loaded deferred before nav.js; the site works in English without it).
   Adds a language picker to the header and swaps interface text (menus, footer, section headings, form labels) for the chosen language.
   Dictionaries are i18n/<code>.js, generated from tools/i18n_source.js. Matching is exact on the English text, so a string with no entry stays English.
   Never touched: code, formulas, results, units, form values, and anything inside [translate="no"] or .notranslate. The choice is stored in localStorage ('elecmetric-lang'); ?lang=xx sets it. */
(function () {
  'use strict';
  var D = document, W = window, KEY = 'elecmetric-lang';
  var LANGS = [['en', 'English', 'ltr'], ['hi', 'हिन्दी', 'ltr'], ['bn', 'বাংলা', 'ltr'], ['ur', 'اردو', 'rtl'], ['ta', 'தமிழ்', 'ltr'], ['te', 'తెలుగు', 'ltr'], ['mr', 'मराठी', 'ltr'], ['gu', 'ગુજરાતી', 'ltr'], ['kn', 'ಕನ್ನಡ', 'ltr'], ['ml', 'മലയാളം', 'ltr'], ['pa', 'ਪੰਜਾਬੀ', 'ltr'], ['es', 'Español', 'ltr'], ['fr', 'Français', 'ltr'], ['de', 'Deutsch', 'ltr'], ['pt', 'Português', 'ltr'], ['ar', 'العربية', 'rtl'], ['zh', '中文', 'ltr'], ['ru', 'Русский', 'ltr'], ['ja', '日本語', 'ltr'], ['id', 'Bahasa Indonesia', 'ltr'], ['tr', 'Türkçe', 'ltr'], ['it', 'Italiano', 'ltr'], ['ko', '한국어', 'ltr'], ['vi', 'Tiếng Việt', 'ltr']];
  /* Google Translate fallback for page body text: used only when the browser's own on-device Translator is missing or cannot start.
     Set to false to keep all translation on the device (the body then stays English where the browser has no Translator). */
  var GOOGLE_FALLBACK = true;
  var DICTS = LANGS.map(function (l) { return l[0]; }).filter(function (c) { return c !== 'en'; });   /* every listed language has i18n/<code>.js (tools/i18n_source.js and tools/i18n_body_source.js) */
  var GMAP = { zh: 'zh-CN' };   /* our code -> Google code where they differ */
  var DICT = {}, cur = 'en', busy = false, timer = 0, sel = null;
  var TEXT = new WeakMap(), ATTR = new WeakMap();   /* node -> original English, so a switch always starts from English */
  var ATTRS = ['aria-label', 'placeholder', 'title', 'alt'];
  var SKIP = /^(SCRIPT|STYLE|CODE|PRE|KBD|SAMP|VAR|SVG|MATH|TEXTAREA|NOSCRIPT|OPTION|SELECT|INPUT)$/i;

  function ls(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function lsSet(k, v) { try { if (v && v !== 'en') localStorage.setItem(k, v); else localStorage.removeItem(k); } catch (e) {} }
  function known(c) { for (var i = 0; i < LANGS.length; i++) if (LANGS[i][0] === c) return LANGS[i]; return null; }
  function base() {
    var s = D.querySelector('script[src$="i18n.js"]'), u = s ? s.getAttribute('src') : 'i18n.js';
    return u.replace(/i18n\.js(\?.*)?$/, '');
  }
  function skipEl(e) { return !e || SKIP.test(e.nodeName) || (e.closest && e.closest('[translate="no"]:not([data-em-nt]),.notranslate,code,pre,svg,math')); }

  function norm(s) { return s.replace(/\s+/g, ' ').trim(); }
  function tr(en, d) { return d && Object.prototype.hasOwnProperty.call(d, en) ? d[en] : null; }

  function nt(node, on) {   /* keep a dictionary-translated label out of Google's second pass; undone when the text goes back to English */
    var p = node.parentNode;
    if (!p || p.nodeType !== 1) return;
    if (on) { if (!p.children.length && !p.hasAttribute('translate')) { p.setAttribute('translate', 'no'); p.setAttribute('data-em-nt', ''); } }
    else if (p.hasAttribute('data-em-nt')) { p.removeAttribute('translate'); p.removeAttribute('data-em-nt'); }
  }
  function text(node, d) {
    var orig = TEXT.has(node) ? TEXT.get(node) : node.nodeValue;
    var core = norm(orig);
    if (!core) return;
    var hit = d ? tr(core, d) : null;
    if (hit == null) { if (TEXT.has(node)) { node.nodeValue = orig; TEXT.delete(node); nt(node, false); } return; }
    TEXT.set(node, orig); nt(node, true);
    var m = /^(\s*)[\s\S]*?(\s*)$/.exec(orig);
    var out = m[1] + hit + m[2];
    if (node.nodeValue !== out) node.nodeValue = out;
  }
  function attrs(e, d) {
    var rec = ATTR.get(e);
    for (var i = 0; i < ATTRS.length; i++) {
      var a = ATTRS[i];
      if (!e.hasAttribute(a)) continue;
      var orig = rec && rec[a] != null ? rec[a] : e.getAttribute(a), hit = d ? tr(norm(orig), d) : null;
      if (hit == null) { if (rec && rec[a] != null) { e.setAttribute(a, orig); delete rec[a]; } continue; }
      if (!rec) { rec = {}; ATTR.set(e, rec); }
      rec[a] = orig;
      if (e.getAttribute(a) !== hit) e.setAttribute(a, hit);
    }
  }
  function walk(root, d) {
    if (!root) return;
    if (root.nodeType === 3) { if (!skipEl(root.parentNode)) text(root, d); return; }
    if (root.nodeType !== 1 || skipEl(root)) return;
    attrs(root, d);
    var w = D.createTreeWalker(root, 5, { acceptNode: function (n) {
      if (n.nodeType === 1) return skipEl(n) ? 2 : 1;       /* 2 = reject the subtree, 1 = accept */
      return 1;
    } });
    var n;
    while ((n = w.nextNode())) { if (n.nodeType === 3) text(n, d); else attrs(n, d); }
  }
  function apply() {
    busy = true;
    var d = cur === 'en' ? null : DICT[cur];
    var info = known(cur) || LANGS[0];
    D.documentElement.setAttribute('lang', cur);
    if (info[2] === 'rtl') D.documentElement.setAttribute('dir', 'rtl'); else D.documentElement.removeAttribute('dir');
    walk(D.body, d);
    MT.token++; MT.queue = []; MT.state = 'idle'; MT.tr = null; MT.code = null;
    if (G.on) { G.on = false; if (G.state === 'ready') gSet(''); }   /* back to the original text before the next language starts */
    status();
    if (cur !== 'en') mtScan(D.body);
    if (sel) { if (sel.value !== cur) sel.value = cur; sel.setAttribute('aria-label', (d && d.Language) || 'Language'); }
    busy = false;
  }


  /* ---------- second pass: on-device machine translation of the remaining body text ----------
     Uses the browser's built-in Translator API (Chrome 138+; the text never leaves the device and no network request is made).
     Where the API or the language model is missing, the text simply stays English. Dictionary entries always win over machine output. */
  var MT = { tr: null, code: null, cache: {}, queue: [], active: 0, token: 0, pending: new WeakMap(), state: 'idle' };
  function mtOK(t) { return t.length >= 4 && (t.match(/[A-Za-z\u00C0-\u024F]/g) || []).length >= 4 && !/^[\d\s.,:;%()\/+\-=×÷·°]*$/.test(t) && !/https?:|@[a-z]/i.test(t); }
  var G = { on: false, state: 'idle', lang: null };
  function gCode(c) { return GMAP[c] || c; }
  function gInit() {
    if (G.state !== 'idle') return;
    G.state = 'loading'; status();
    try { D.cookie = 'googtrans=;expires=Thu, 01 Jan 1970 00:00:00 GMT;path=/'; } catch (e) {}
    var host = D.createElement('div');
    host.id = 'google_translate_element'; host.setAttribute('translate', 'no'); host.className = 'notranslate em-gt-host';
    D.body.appendChild(host);
    W.emGoogleInit = function () {
      try {
        new W.google.translate.TranslateElement({
          pageLanguage: 'en', autoDisplay: false,
          includedLanguages: LANGS.filter(function (l) { return l[0] !== 'en'; }).map(function (l) { return gCode(l[0]); }).join(',')
        }, 'google_translate_element');
      } catch (e) { gFail(); return; }
      G.state = 'ready';
      gSet(G.on ? G.lang : '');
    };
    var sc = D.createElement('script');
    sc.src = 'https://translate.google.com/translate_a/element.js?cb=emGoogleInit';
    sc.async = true; sc.onerror = gFail;
    D.head.appendChild(sc);
  }
  function gFail() { G.state = 'failed'; G.on = false; MT.state = 'error'; status(); badge(); }
  function gSet(code) {   /* drive Google's hidden language list; '' = show the original English */
    var tries = 0;
    (function go() {
      var c = D.querySelector('select.goog-te-combo');
      if (c) {
        var g = code ? gCode(code) : '';
        if (c.value !== g) { c.value = g; c.dispatchEvent(new Event('change')); }
        status(); badge();
        return;
      }
      if (++tries < 100) setTimeout(go, 150); else gFail();
    })();
  }
  function gStart(code) {
    if (!GOOGLE_FALLBACK || G.state === 'failed' || cur !== code) return;
    G.on = true; G.lang = code;
    if (G.state === 'idle') gInit(); else if (G.state === 'ready') gSet(code);
    status(); badge();
  }
  function badge() {   /* visible notice while Google translates the page; also gives a one-click way back to English */
    var b = D.querySelector('.em-gt');
    if (!G.on || G.state === 'failed') { if (b) b.remove(); return; }
    if (b) return;
    b = D.createElement('div'); b.className = 'em-gt'; b.setAttribute('translate', 'no');
    var t = D.createElement('span'); t.textContent = 'Page text translated by Google Translate; technical wording may be imprecise.';
    var x = D.createElement('button'); x.type = 'button'; x.textContent = 'Show English';
    x.addEventListener('click', function () { set('en'); if (sel) sel.value = 'en'; });
    b.appendChild(t); b.appendChild(x); D.body.appendChild(b);
  }
  function mtTranslator(code) {
    if (!W.Translator || !W.Translator.create) return Promise.resolve(null);
    if (MT.tr && MT.code === code) return Promise.resolve(MT.tr);
    var o = { sourceLanguage: 'en', targetLanguage: code };
    try { var av = W.Translator.availability(o); } catch (e) { MT.state = 'error'; return Promise.resolve(null); }
    return av.then(function (a) {
      if (a === 'unavailable') { MT.state = 'unavailable'; return null; }
      if (a !== 'available' && !(navigator.userActivation && navigator.userActivation.isActive)) { MT.state = 'needs-click'; return null; }
      MT.state = 'loading'; status();
      return W.Translator.create(o).then(function (t) { MT.tr = t; MT.code = code; MT.state = 'ready'; status(); return t; });
    }).catch(function () { MT.state = 'error'; status(); return null; });
  }
  function status() {
    if (!sel) return;
    var m = { loading: 'Preparing translation…', 'needs-click': 'Choose the language again to download the translation model', error: 'Machine translation unavailable' }[MT.state];
    if (G.on) m = G.state === 'ready' ? 'Page text translated by Google Translate' : 'Preparing translation…';
    sel.title = cur === 'en' || !m ? '' : m;
  }
  function mtScan(root) {
    if (cur === 'en' || !root || G.on) return;
    if (!W.Translator || !W.Translator.create) { gStart(cur); return; }   /* no on-device translator in this browser */
    var found = [], d = DICT[cur];
    (function collect(r) {
      if (r.nodeType === 3) { if (!skipEl(r.parentNode)) found.push(r); return; }
      if (r.nodeType !== 1 || skipEl(r)) return;
      var w = D.createTreeWalker(r, 4, { acceptNode: function (n) { return skipEl(n.parentNode) ? 2 : 1; } }), n;
      while ((n = w.nextNode())) found.push(n);
    })(root);
    var tok = MT.token;
    found.forEach(function (n) {
      if (TEXT.has(n) || MT.pending.get(n) === tok) return;
      var core = norm(n.nodeValue);
      if (!mtOK(core) || (d && tr(core, d) != null)) return;
      MT.pending.set(n, tok); MT.queue.push([n, n.nodeValue, core, tok]);
    });
    mtPump();
  }
  function mtPump() {
    if (!MT.queue.length) return;
    var code = cur, tok = MT.token;
    mtTranslator(code).then(function (t) {
      if (!t || tok !== MT.token) {
        MT.queue = MT.queue.filter(function (j) { return j[3] !== tok; });
        if (!t && tok === MT.token) gStart(code);   /* on-device translator cannot start (model missing, needs a click, unsupported language) */
        return;
      }
      while (MT.active < 4 && MT.queue.length) {
        (function (job) {
          MT.active++;
          var n = job[0], orig = job[1], core = job[2], hit = MT.cache[code + '\u0001' + core];
          var p = hit != null ? Promise.resolve(hit) : t.translate(core).then(function (o) { MT.cache[code + '\u0001' + core] = o; return o; });
          p.then(function (out) {
            if (job[3] === MT.token && n.nodeValue === orig && out) {
              busy = true;
              var m = /^(\s*)[\s\S]*?(\s*)$/.exec(orig);
              TEXT.set(n, orig); n.nodeValue = m[1] + out + m[2];
              busy = false;
            }
          }).catch(function () {}).then(function () { if (MT.pending.get(n) === job[3]) MT.pending.delete(n); MT.active--; mtPump(); });
        })(MT.queue.shift());
      }
    });
  }

  function load(code, cb) {
    if (code === 'en' || DICT[code] || DICTS.indexOf(code) < 0) return cb();   /* languages without a hand-written dictionary go straight to machine translation */
    var s = D.createElement('script');
    s.src = base() + 'i18n/' + code + '.js';
    s.onload = cb;
    s.onerror = function () { cb(); };   /* a missing dictionary only loses the hand-written menu text; the page text is still machine translated */
    D.head.appendChild(s);
  }
  function set(code) {
    if (!known(code)) code = 'en';
    cur = code; lsSet(KEY, code);
    load(code, apply);
    try { W.dispatchEvent(new CustomEvent('elecmetric:lang', { detail: { lang: code } })); } catch (e) {}
  }

  function picker() {
    var host = D.querySelector('.em-tools');
    if (!host || host.querySelector('.em-lang')) return;
    var wrap = D.createElement('div'); wrap.className = 'em-lang'; wrap.setAttribute('translate', 'no'); wrap.classList.add('notranslate');   /* language names stay in their own language */
    sel = D.createElement('select'); sel.className = 'em-lang-s'; sel.setAttribute('aria-label', 'Language'); sel.setAttribute('translate', 'no'); sel.classList.add('notranslate');
    LANGS.forEach(function (l) { var o = D.createElement('option'); o.value = l[0]; o.textContent = l[1]; o.setAttribute('lang', l[0]); o.setAttribute('translate', 'no'); sel.appendChild(o); });
    sel.value = cur;
    sel.addEventListener('change', function () { set(sel.value); });
    wrap.appendChild(sel);
    var disp = host.querySelector('.em-disp');
    host.insertBefore(wrap, disp || host.firstChild);
  }
  function css() {
    var s = D.createElement('style');
    s.setAttribute('data-em-i18n', '');
    s.textContent = '.em-lang{display:flex;align-items:center}.em-lang-s{font:inherit;font-size:13px;color:inherit;background:transparent;border:1px solid var(--em-line,rgba(128,128,128,.45));border-radius:6px;padding:6px 8px;max-width:9.5em;cursor:pointer}' +
      '.em-lang-s option{color:#111;background:#fff}' +
      '.em-gt-host{position:absolute;left:-9999px;top:0;width:1px;height:1px;overflow:hidden}.goog-te-banner-frame,iframe.skiptranslate,.goog-te-balloon-frame,#goog-gt-tt,.goog-tooltip{display:none!important}body{top:0!important;position:static!important}font.goog-text-highlight,.goog-text-highlight{background:none!important;box-shadow:none!important}' +
      '.em-gt{position:fixed;left:12px;bottom:12px;z-index:2147483000;max-width:min(92vw,420px);display:flex;gap:10px;align-items:center;flex-wrap:wrap;padding:8px 12px;border-radius:8px;font:12px/1.35 system-ui,sans-serif;color:#111;background:#fff;border:1px solid rgba(0,0,0,.25);box-shadow:0 2px 10px rgba(0,0,0,.2)}.em-gt button{font:inherit;font-weight:600;padding:3px 10px;border-radius:6px;border:1px solid #0b3b78;background:#0b3b78;color:#fff;cursor:pointer}' +
      'html[dir=rtl] body{direction:rtl}html[dir=rtl] input,html[dir=rtl] textarea,html[dir=rtl] pre,html[dir=rtl] code,html[dir=rtl] table.num,html[dir=rtl] .formula,html[dir=rtl] .mono{direction:ltr;unicode-bidi:plaintext}';
    D.head.appendChild(s);
  }

  var api = W.EM_I18N = {
    add: function (code, d) { DICT[code] = d; if (code === cur) apply(); },
    set: set, get: function () { return cur; }, languages: function () { return LANGS.map(function (l) { return l[0]; }); },
    t: function (en) { var d = cur === 'en' ? null : DICT[cur], h = d ? tr(norm(en), d) : null; return h == null ? en : h; }
  };

  function start() {
    var q = /[?&]lang=([a-z]{2})\b/.exec(location.search);
    var want = (q && q[1]) || ls(KEY) || 'en';
    cur = known(want) ? want : 'en';
    css(); picker();
    if (q && known(q[1])) lsSet(KEY, cur);
    load(cur, apply);
    /* menus, the search dialog, results and the drawer are drawn after load: translate what gets added */
    new MutationObserver(function (muts) {
      if (busy || cur === 'en') return;
      clearTimeout(timer);
      timer = setTimeout(function () {
        busy = true;
        var d = DICT[cur];
        muts.forEach(function (m) {
          [].forEach.call(m.addedNodes, function (n) { if (d) walk(n, d); mtScan(n); });
          if (d && m.type === 'characterData' && !TEXT.has(m.target)) text(m.target, d);
        });
        busy = false;
      }, 30);
    }).observe(D.body, { childList: true, subtree: true });
  }
  if (D.readyState === 'loading') D.addEventListener('DOMContentLoaded', start); else start();
})();
