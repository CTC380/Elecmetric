/* Elecmetric share.js v1.1.0: "Share This Calculator" button for calculator and converter pages.
   - Builds a link that carries the numbers, units and options now on the page, e.g. /calculators/ohms-law/?V=230&V_u=V&R=46&R_u=%CE%A9
   - One button, "Share This Calculator", under the page title. It opens a menu: the device share sheet (where there is one), Copy link, WhatsApp, Telegram, X, Facebook, LinkedIn and Email. The link is the clean calculator address; a tick box adds the values now on the page.
   - The main calculator pages (the ones with #try-form) already read ?name=value for their numbers from the address themselves; this script writes the link and adds the selectors they skip (result units).
     On every other page this script puts all the values back: it fills each input from the address, fires input and change, and presses Calculate when the page has one.
   - Loaded (deferred) on every page by tools/build_nav.js; it does nothing on a page with no calculator inputs. Add <meta name="em-share" content="off"> to a page to switch it off.
   - Pure link logic is in EmShareCore (tested in Node by tests/share_test.js); the rest is page glue. No network requests, no storage, no cookies. */
(function (root) {
  'use strict';
  var MAX_URL = 1800, MAX_VALUE = 200, FLASH_MS = 2000;

  /* ---------- pure core: no DOM, no window ---------- */
  /* fields: [{key, value, def}] with string values (a checkbox is '1' or '0'; a radio group is the checked value). */
  function pick(fields, changedOnly) {
    var out = [];
    fields.forEach(function (f) {
      var v = String(f.value == null ? '' : f.value), d = String(f.def == null ? '' : f.def);
      if (v.length > MAX_VALUE) return;
      if (changedOnly ? v !== d : (v !== '' || d !== '')) out.push([f.key, v]); /* an emptied field with a non-empty default must be sent, or the link would bring the default back */
    });
    return out;
  }
  function withQuery(base, pairs) {
    if (!pairs.length) return base;
    var qs = pairs.map(function (p) { return encodeURIComponent(p[0]) + '=' + encodeURIComponent(p[1]); }).join('&');
    return base + '?' + qs;
  }
  /* mode: 'all' (every field), 'changed' (only fields that differ from the page default, used when 'all' is too long) or 'plain' (nothing fits: the bare page link). */
  function buildLink(base, fields) {
    var all = withQuery(base, pick(fields, false));
    if (all.length <= MAX_URL) return { url: all, mode: 'all' };
    var chg = withQuery(base, pick(fields, true));
    if (chg.length <= MAX_URL) return { url: chg, mode: 'changed' };
    return { url: base, mode: 'plain' };
  }
  /* Which address parameters belong to which field: returns [[field, value], ...] in field order. Unknown keys are ignored. */
  function readParams(search, fields) {
    var map = {}, out = [];
    String(search || '').replace(/^\?/, '').split('&').forEach(function (kv) {
      if (!kv) return;
      var i = kv.indexOf('='), k, v;
      try { k = decodeURIComponent((i < 0 ? kv : kv.slice(0, i)).replace(/\+/g, ' ')); v = i < 0 ? '' : decodeURIComponent(kv.slice(i + 1).replace(/\+/g, ' ')); } catch (e) { return; }
      if (v.length <= MAX_VALUE && !Object.prototype.hasOwnProperty.call(map, k)) map[k] = v;
    });
    fields.forEach(function (f) { if (Object.prototype.hasOwnProperty.call(map, f.key)) out.push([f, map[f.key]]); });
    return out;
  }
  /* Same key used twice on a page (repeated rows): the second becomes key~2, the third key~3. */
  function uniqueKeys(keys) {
    var seen = {};
    return keys.map(function (k) { seen[k] = (seen[k] || 0) + 1; return seen[k] === 1 ? k : k + '~' + seen[k]; });
  }
  var core = { MAX_URL: MAX_URL, MAX_VALUE: MAX_VALUE, pick: pick, buildLink: buildLink, readParams: readParams, uniqueKeys: uniqueKeys };
  root.EmShareCore = core;
  if (typeof module !== 'undefined' && module.exports) module.exports = core;
  if (typeof document === 'undefined') return;

  /* ---------- page glue ---------- */
  var doc = document, SKIP_TYPES = /^(hidden|file|password|button|submit|reset|image|search|color|range)$/;
  var state = { fields: [], scope: null, bar: null, btn: null, msg: null, resultEl: null, restored: false };

  function q(sel, r) { return (r || doc).querySelector(sel); }
  function qa(sel, r) { return [].slice.call((r || doc).querySelectorAll(sel)); }

  function collect(scope) {
    var els = qa('input,select,textarea', scope).filter(function (e) {
      if (e.disabled || SKIP_TYPES.test(e.type || '') || e.type === 'select-multiple') return false;
      if (e.hasAttribute('data-for') || e.getAttribute('aria-hidden') === 'true' || e.hasAttribute('data-noshare')) return false;
      if (e.closest('.fb,.em-share,[data-noshare]')) return false;
      if (/search|filter/i.test((e.placeholder || '') + ' ' + (e.getAttribute('aria-label') || '') + ' ' + (e.id || ''))) return false;
      return !!(e.name || e.id);
    });
    var fields = [], radios = {};
    els.forEach(function (e) {
      if (e.type === 'radio') {
        var g = radios[e.name];
        if (!g) { g = radios[e.name] = { base: e.name, els: [], kind: 'radio' }; fields.push(g); }
        g.els.push(e); return;
      }
      fields.push({ base: e.name || e.id, els: [e], kind: e.type === 'checkbox' ? 'check' : (e.tagName === 'SELECT' ? 'select' : 'text') });
    });
    uniqueKeys(fields.map(function (f) { return f.base; })).forEach(function (k, i) { fields[i].key = k; });
    return fields;
  }
  function valueOf(f) {
    var e = f.els[0];
    if (f.kind === 'check') return e.checked ? '1' : '0';
    if (f.kind === 'radio') { var c = f.els.filter(function (r) { return r.checked; })[0]; return c ? c.value : ''; }
    return e.value;
  }
  function defOf(f) {
    var e = f.els[0];
    if (f.kind === 'check') return e.defaultChecked ? '1' : '0';
    if (f.kind === 'radio') { var c = f.els.filter(function (r) { return r.defaultChecked; })[0]; return c ? c.value : ''; }
    if (f.kind === 'select') { var o = [].slice.call(e.options).filter(function (x) { return x.defaultSelected; })[0] || e.options[0]; return o ? o.value : ''; }
    return e.defaultValue;
  }
  function fire(e) { ['input', 'change'].forEach(function (t) { e.dispatchEvent(new Event(t, { bubbles: true })); }); }
  function setValue(f, v) {
    var e = f.els[0];
    if (f.kind === 'check') { e.checked = v === '1'; fire(e); return true; }
    if (f.kind === 'radio') { var r = f.els.filter(function (x) { return x.value === v; })[0]; if (!r) return false; r.checked = true; fire(r); return true; }
    if (f.kind === 'select') { var ok = [].slice.call(e.options).some(function (o) { return o.value === v; }); if (!ok) return false; e.value = v; fire(e); return true; }
    e.value = v; fire(e); return true;
  }

  function baseUrl() { return location.origin + location.pathname; }
  function snapshot() {
    return state.fields.map(function (f) { return { key: f.key, value: valueOf(f), def: defOf(f) }; });
  }
  function currentLink() { return buildLink(baseUrl(), snapshot()); }

  function resultText() {
    var el = state.resultEl, t = '';
    if (!el) return '';
    var bigs = qa('.big', el).filter(function (b) { return !b.closest('.em-share'); });
    if (bigs.length) { /* the main pages draw each result as "value<small>label</small>": send "label: value" */
      t = bigs.map(function (b) {
        var sm = q('small', b), lab = sm ? sm.textContent.trim() : '', val = (b.textContent || '').replace(sm ? sm.textContent : '', '').replace(/\s+/g, ' ').trim();
        return lab ? lab + ': ' + val : val;
      }).join(' \u00B7 ');
    } else {
      var c = el.cloneNode(true);
      qa('.em-share,.tact,script,style,svg,table', c).forEach(function (n) { n.remove(); });
      t = (c.textContent || '').replace(/\s+/g, ' ').trim();
    }
    return t.length > 160 ? t.slice(0, 157) + '...' : t;
  }
  function pageTitle() { return doc.title.replace(/\s*\|\s*Elecmetric\s*$/, ''); }

  /* ---------- "Share This Calculator" button and menu ---------- */
  function copy(url) {
    if (root.navigator && navigator.clipboard && navigator.clipboard.writeText) {
      return navigator.clipboard.writeText(url).then(function () { return true; }, function () { return legacyCopy(url); });
    }
    return Promise.resolve(legacyCopy(url));
  }
  function legacyCopy(url) {
    try {
      var ta = doc.createElement('textarea'); ta.value = url; ta.setAttribute('readonly', ''); ta.style.cssText = 'position:fixed;top:0;left:0;opacity:0';
      doc.body.appendChild(ta); ta.select(); var ok = doc.execCommand && doc.execCommand('copy'); ta.remove(); return !!ok;
    } catch (e) { return false; }
  }
  function say(text) { if (state.msg) state.msg.textContent = text; }
  function showManual(url) {
    var box = q('.em-share-url', state.bar);
    if (!box) { box = doc.createElement('input'); box.type = 'text'; box.readOnly = true; box.className = 'em-share-url'; box.setAttribute('aria-label', 'Link to copy'); state.panel.appendChild(box); }
    box.value = url; box.focus(); box.select();
  }
  /* The link being shared: the clean calculator address, or (when ticked) the address that carries the numbers now on the page. */
  function shareUrl() {
    var withValues = state.chk && state.chk.checked;
    return withValues ? currentLink().url : baseUrl();
  }
  function shareText() {
    var title = pageTitle(), txt = state.chk && state.chk.checked ? resultText() : '';
    return txt ? title + ': ' + txt : title + ' (free calculator on Elecmetric)';
  }
  function targets(url, text) {
    var u = encodeURIComponent(url), t = encodeURIComponent(text);
    return [
      ['WhatsApp', 'https://wa.me/?text=' + encodeURIComponent(text + '\n' + url)],
      ['Telegram', 'https://t.me/share/url?url=' + u + '&text=' + t],
      ['X', 'https://twitter.com/intent/tweet?url=' + u + '&text=' + t],
      ['Facebook', 'https://www.facebook.com/sharer/sharer.php?u=' + u],
      ['LinkedIn', 'https://www.linkedin.com/sharing/share-offsite/?url=' + u],
      ['Email', 'mailto:?subject=' + encodeURIComponent(pageTitle()) + '&body=' + encodeURIComponent(text + '\n\n' + url)]
    ];
  }
  function refreshLinks() {
    var url = shareUrl(), list = targets(url, shareText());
    qa('a.em-sc-t', state.panel).forEach(function (a, i) { a.href = list[i][1]; });
  }
  function openMenu(open) {
    if (open) refreshLinks();
    state.panel.hidden = !open;
    state.btn.setAttribute('aria-expanded', open ? 'true' : 'false');
    if (open) { var f = q('.em-sc-n,.em-sc-c', state.panel); if (f) f.focus(); }
  }
  function nativeShare() {
    navigator.share({ title: pageTitle(), text: shareText(), url: shareUrl() }).then(function () { openMenu(false); }, function (err) {
      if (err && err.name === 'AbortError') return; /* closed the share sheet: nothing to do */
      doCopy();
    });
  }
  function doCopy() {
    var url = shareUrl();
    copy(url).then(function (ok) {
      if (ok) { say('Link copied'); var c = q('.em-sc-c', state.panel); if (c) { c.textContent = '\u2713 Copied!'; clearTimeout(doCopy.t); doCopy.t = setTimeout(function () { c.textContent = 'Copy link'; say(''); }, FLASH_MS); } }
      else showManual(url);
    });
  }

  var CSS = '.em-sc{position:relative;display:flex;flex-wrap:wrap;gap:8px 10px;align-items:center;margin:4px 0 14px}' +
    '.em-sc-btn{display:inline-flex;align-items:center;gap:8px;min-height:44px;padding:8px 16px;border:1px solid var(--gold,#B34A00);border-radius:10px;background:var(--surface,#fff);color:var(--ink,#0A2347);font:600 14px var(--body,system-ui,sans-serif);cursor:pointer;box-shadow:var(--sh-0,none)}' +
    '.em-sc-btn:hover,.em-sc-btn[aria-expanded=true]{background:var(--gold-fill,#FFEFDC)}' +
    '.em-sc-btn svg{flex:none}' +
    '.em-sc-p{position:absolute;z-index:50;top:100%;left:0;margin-top:6px;width:min(340px,calc(100vw - 32px));padding:12px;border:1px solid var(--line,#D3DFEF);border-radius:12px;background:var(--surface,#fff);color:var(--ink,#0A2347);box-shadow:var(--sh-2,0 8px 24px rgba(4,35,80,.2))}' +
    '.em-sc-p[hidden]{display:none}' +
    '.em-sc-g{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}' +
    '.em-sc-p button,.em-sc-p a.em-sc-t{display:flex;align-items:center;justify-content:center;min-height:44px;padding:8px 10px;border:1px solid var(--line,#D3DFEF);border-radius:10px;background:var(--field,#F4F8FE);color:var(--ink,#0A2347);font:600 14px var(--body,system-ui,sans-serif);text-decoration:none;cursor:pointer}' +
    '.em-sc-p button:hover,.em-sc-p a.em-sc-t:hover{border-color:var(--gold,#B34A00);background:var(--gold-fill,#FFEFDC)}' +
    '.em-sc-opt{display:flex;align-items:center;gap:8px;margin:0 0 10px;font:13px var(--body,system-ui,sans-serif);color:var(--muted,#4B5F86)}' +
    '.em-sc-opt input{width:18px;height:18px;margin:0}' +
    '.em-sc button:focus-visible,.em-sc a:focus-visible,.em-sc input:focus-visible{outline:2px solid var(--cyan,#0062DE);outline-offset:2px}' +
    '.em-sc-msg{font-size:13px;color:var(--muted,#4B5F86)}' +
    '.em-share-url{grid-column:1/-1;margin-top:8px;width:100%;min-height:44px;padding:8px 10px;border:1px solid var(--line,#D3DFEF);border-radius:10px;background:var(--field,#F4F8FE);color:var(--ink,#0A2347);font:13px var(--mono,monospace)}' +
    '@media print{.em-sc{display:none}}';

  function build(hasFields) {
    var st = doc.createElement('style'); st.textContent = CSS; doc.head.appendChild(st);
    var bar = doc.createElement('div'); bar.className = 'em-sc em-share'; bar.setAttribute('role', 'group'); bar.setAttribute('aria-label', 'Share this calculator');
    var b = doc.createElement('button'); b.type = 'button'; b.className = 'em-sc-btn';
    b.setAttribute('aria-haspopup', 'true'); b.setAttribute('aria-expanded', 'false'); b.setAttribute('aria-controls', 'em-sc-panel');
    b.innerHTML = '<svg viewBox="0 0 20 20" width="18" height="18" aria-hidden="true" focusable="false"><circle cx="15" cy="4.5" r="2.3" fill="none" stroke="currentColor" stroke-width="1.7"/><circle cx="5" cy="10" r="2.3" fill="none" stroke="currentColor" stroke-width="1.7"/><circle cx="15" cy="15.5" r="2.3" fill="none" stroke="currentColor" stroke-width="1.7"/><path d="M7 8.9l6-3.3M7 11.1l6 3.3" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/></svg><span>Share This Calculator</span>';
    var p = doc.createElement('div'); p.className = 'em-sc-p'; p.id = 'em-sc-panel'; p.hidden = true;
    p.setAttribute('role', 'group'); p.setAttribute('aria-label', 'Share options');
    var m = doc.createElement('span'); m.className = 'em-sc-msg'; m.setAttribute('role', 'status'); m.setAttribute('aria-live', 'polite');
    state.bar = bar; state.btn = b; state.panel = p; state.msg = m;
    if (hasFields) {
      var lab = doc.createElement('label'); lab.className = 'em-sc-opt';
      var chk = doc.createElement('input'); chk.type = 'checkbox'; chk.setAttribute('data-noshare', '');
      lab.appendChild(chk); lab.appendChild(doc.createTextNode('Include the values I entered'));
      chk.addEventListener('change', refreshLinks); state.chk = chk;
      p.appendChild(lab);
    }
    var grid = doc.createElement('div'); grid.className = 'em-sc-g';
    if (root.navigator && navigator.share) {
      var n = doc.createElement('button'); n.type = 'button'; n.className = 'em-sc-n'; n.textContent = 'Share\u2026'; n.addEventListener('click', nativeShare); grid.appendChild(n);
    }
    var c = doc.createElement('button'); c.type = 'button'; c.className = 'em-sc-c'; c.textContent = 'Copy link'; c.addEventListener('click', doCopy); grid.appendChild(c);
    targets(baseUrl(), pageTitle()).forEach(function (t) {
      var a = doc.createElement('a'); a.className = 'em-sc-t'; a.href = t[1]; a.textContent = t[0];
      if (t[0] !== 'Email') { a.target = '_blank'; a.rel = 'noopener noreferrer'; a.setAttribute('aria-label', 'Share on ' + t[0] + (t[0] === 'Email' ? '' : ', opens in a new tab')); }
      else a.setAttribute('aria-label', 'Share by email');
      a.addEventListener('click', function () { refreshLinks(); setTimeout(function () { openMenu(false); }, 0); });
      grid.appendChild(a);
    });
    p.appendChild(grid);
    b.addEventListener('click', function () { openMenu(p.hidden); });
    doc.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !p.hidden) { openMenu(false); b.focus(); } });
    doc.addEventListener('click', function (e) { if (!p.hidden && !bar.contains(e.target)) openMenu(false); });
    bar.appendChild(b); bar.appendChild(m); bar.appendChild(p);
  }

  /* Where the result is (used only to put a short result into the shared text). */
  var RES_SEL = '#out,#res,#result,#results,[id$="-out"],[id="try-out"]';
  function findResult(main) {
    var hit = q('#try-out', main); if (hit) return hit;
    var c = qa(RES_SEL, main).filter(function (e) { return !e.closest('.fb,form'); })[0];
    if (c) return c;
    var live = qa('[aria-live]', main).filter(function (e) { return !/(^|-)(msg|note|err|q)$/.test(e.id || '') && !e.closest('.fb,.em-share'); });
    return live[0] || null;
  }
  /* The button sits at the top of the page, under the title block, so it is in the same place on every calculator. */
  function place(main) {
    var anchor = q('.calc-vb', main) || q('p.lede', main) || q('h1', main);
    if (anchor && anchor.parentNode) { anchor.parentNode.insertBefore(state.bar, anchor.nextSibling); return true; }
    main.insertBefore(state.bar, main.firstChild); return true;
  }

  function restore() {
    if (state.restored || !location.search) return;
    state.restored = true;
    var pairs = readParams(location.search, state.fields), n = 0;
    /* the main pages already put numbers back themselves (with their own checks); this adds what they skip, such as the result-unit selector */
    if (state.native) pairs = pairs.filter(function (p) { return p[0].kind !== 'text'; });
    /* selectors, ticks and radios first, then the typed values: a unit selector can convert the number beside it when it changes, and the typed value must win */
    pairs.filter(function (p) { return p[0].kind !== 'text'; }).concat(pairs.filter(function (p) { return p[0].kind === 'text'; })).forEach(function (p) { if (setValue(p[0], p[1])) n++; });
    if (!n) return;
    var calc = qa('main button,main input[type=button]', state.scope).filter(function (b) { return !b.disabled && /^\s*(calculate|solve|compute|convert|run|find|get)\b/i.test(b.textContent || b.value || ''); })[0];
    if (calc) calc.click();
    if (state.msg) state.msg.textContent = 'Values loaded from a shared link';
  }

  function init() {
    if (state.bar) return;
    var meta = q('meta[name="em-share"]'); if (meta && /^off$/i.test(meta.content)) return;
    if (!/\/(calculators|pages|converters)\/[^/]+/.test(location.pathname) || /\/all-tools\//.test(location.pathname)) return; /* calculator and converter pages only: not the home app, articles or hubs */
    var main = q('main'); if (!main) return;
    var form = q('#try-form', main);
    state.scope = main; state.native = !!form;
    state.fields = collect(form || main);
    state.resultEl = findResult(main);
    /* a calculator: it has a try-form, or inputs together with a result area; hub, index and article pages have neither */
    var isCalc = !!form || (state.fields.length && (state.resultEl || qa('input[inputmode],input[type=number],input[type=date],select', main).length));
    if (!isCalc) return;
    build(state.fields.length > 0); place(main);
    if (state.fields.length) restore();
  }
  /* After the page's own scripts have run (the pages set themselves up on DOMContentLoaded and some after load). */
  if (doc.readyState === 'complete') setTimeout(init, 0); else root.addEventListener('load', function () { setTimeout(init, 0); });
  root.EmShare = { link: function () { return currentLink().url; }, text: resultText };
})(typeof window !== 'undefined' ? window : globalThis);
