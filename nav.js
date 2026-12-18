/* Elecmetric site navigation: behaviour. Hand written; shared by every page (loaded deferred after nav-data.js).
   The header and footer are already in the page as plain links (built by tools/build_nav.js), so the site works without this file.
   This file adds: the mega menus (drawn from window.EM_NAV), the phone drawer, the search dialog, display settings (theme, digit grouping),
   the active-section marker, back to top, and the file:// folder-link fix. No dependencies. */
(function () {
  'use strict';
  var D = document, W = window, H = D.getElementById('em-hd');
  if (!H || !W.EM_NAV) return;
  var N = W.EM_NAV, BASE = H.getAttribute('data-base') || '', PREFS = (H.getAttribute('data-prefs') || 'theme').split(' ');
  var FILE = location.protocol === 'file:', HOVER = W.matchMedia && W.matchMedia('(hover: hover) and (min-width: 901px)'), PHONE = W.matchMedia ? W.matchMedia('(max-width: 900px)') : { matches: false };
  var TK = 'elecmetric-theme', GK = 'elecmetric-grouping';

  function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
  function url(h) { return /^(https?:|mailto:|#|\/)/.test(h) ? h : (BASE + h).replace(/^((?:\.\.\/)*)\.\/#/, '$1#'); }
  function $(s, r) { return (r || D).querySelector(s); }
  function $$(s, r) { return [].slice.call((r || D).querySelectorAll(s)); }
  function ls(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function lsSet(k, v) { try { if (v) localStorage.setItem(k, v); else localStorage.removeItem(k); } catch (e) {} }
  function el(tag, cls, html) { var e = D.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; }
  var CHEV = '<svg class="em-i" viewBox="0 0 12 12" width="12" height="12" aria-hidden="true" focusable="false"><path d="m2.5 4.5 3.5 3.5 3.5-3.5" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  var SEARCH = '<svg class="em-i" viewBox="0 0 20 20" width="18" height="18" aria-hidden="true" focusable="false"><circle cx="8.5" cy="8.5" r="5.5" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M12.6 12.6 17 17" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>';

  /* ---------- measure the bar, mark the current section ---------- */
  function measure() { var b = $('.em-bar', H); if (b) D.documentElement.style.setProperty('--em-h', b.offsetHeight + 'px'); }
  measure(); W.addEventListener('resize', measure);
  (function () {
    var seg = '';
    try { var root = new URL(BASE || './', location.href).pathname, p = location.pathname; seg = (p.indexOf(root) === 0 ? p.slice(root.length) : p).replace(/^\/+/, '').split('/')[0]; } catch (e) {}
    if (!seg) return;
    $$('.em-item', H).forEach(function (it) {
      if ((it.getAttribute('data-match') || '').split(' ').indexOf(seg) >= 0) { it.setAttribute('data-active', ''); var a = $('.em-link', it); if (a) a.setAttribute('aria-current', 'true'); }
    });
  })();

  /* ---------- link lists ---------- */
  function li(it) {
    return '<li class="em-li"><a href="' + esc(url(it[0])) + '">' + esc(it[1]) + (it[3] === 'soon' ? '<span class="em-soon">Soon</span>' : '') + (it[2] ? '<small class="em-note">' + esc(it[2]) + '</small>' : '') + '</a></li>';
  }
  function columns(m) {
    return '<div class="em-cols" style="--em-n:' + m.cols.length + '">' + m.cols.map(function (c) {
      return '<div><p class="em-ch">' + esc(c.t) + '</p><ul>' + c.i.map(li).join('') + (c.more ? '<li class="em-li em-more"><a href="' + esc(url(c.more[0])) + '">' + esc(c.more[1]) + ' &rarr;</a></li>' : '') + '</ul></div>';
    }).join('') + '</div>';
  }
  function explorer() {
    var tabs = [['hubs', 'Engineering hubs', N.hubs.length + ' hubs'], ['subjects', 'Subject areas', N.subjects.length + ' areas'], ['popular', 'Popular & workflows', 'Quick start']];
    var rail = '<div class="em-rail" role="tablist" aria-label="Browse calculators by" aria-orientation="vertical">' + tabs.map(function (t, i) {
      return '<button type="button" class="em-tab" role="tab" id="em-t-' + t[0] + '" aria-controls="em-pane-' + t[0] + '" aria-selected="' + (i === 0) + '" tabindex="' + (i === 0 ? 0 : -1) + '" data-tab="' + t[0] + '">' + esc(t[1]) + '<small>' + esc(t[2]) + '</small></button>';
    }).join('') + '</div>';
    var hubs = '<div class="em-pane" id="em-pane-hubs" role="tabpanel" aria-labelledby="em-t-hubs"><div class="em-list">' + N.hubs.map(function (h, i) {
      return '<a class="em-row" href="' + esc(url('calculators/' + h.s + '/')) + '" data-hub="' + i + '">' + esc(h.n) + '<span class="em-n">' + h.c + '</span></a>';
    }).join('') + '</div></div>';
    var subs = '<div class="em-pane" id="em-pane-subjects" role="tabpanel" aria-labelledby="em-t-subjects" hidden><div class="em-list">' + N.subjects.map(function (s, i) {
      return '<a class="em-row' + (s.l ? '' : ' em-planned') + '" href="' + esc(url('categories/' + s.s + '/')) + '" data-sub="' + i + '">' + esc(s.n) + (s.l ? '<span class="em-n">' + s.t + '</span>' : '<span class="em-soon">Soon</span>') + '</a>';
    }).join('') + '</div></div>';
    var pop = '<div class="em-pane" id="em-pane-popular" role="tabpanel" aria-labelledby="em-t-popular" hidden><div class="em-list"><p class="em-gh">Popular calculators</p>' + N.popular.map(function (p) {
      return '<a class="em-row" href="' + esc(url(p[0])) + '">' + esc(p[1]) + '</a>';
    }).join('') + '<p class="em-gh">Workflows and everyday tools</p>' + N.workflows.map(function (p) {
      return '<a class="em-row" href="' + esc(url(p[0])) + '"><span>' + esc(p[1]) + (p[2] ? '<small>' + esc(p[2]) + '</small>' : '') + '</span></a>';
    }).join('') + '</div></div>';
    var foot = '<div class="em-foot"><a href="' + esc(url(N.all[0])) + '">Browse all tools with filters &rarr;</a><a href="' + esc(url('categories/')) + '">All subject areas &rarr;</a><a href="' + esc(url('calculators/')) + '">Calculator hubs overview &rarr;</a></div>';
    return '<div class="em-ex" data-tab="hubs">' + rail + '<div>' + hubs + subs + pop + '</div><div class="em-detail" aria-live="polite"></div></div>' + foot;
  }
  function detailHub(i, box) {
    var h = N.hubs[i]; if (!h) return;
    box.innerHTML = '<h3>' + esc(h.n) + '</h3><p>' + esc(h.d) + '</p>' + (h.st.length ? '<p class="em-start-h">Start here</p><ul class="em-start">' + h.st.map(function (s) { return '<li><a href="' + esc(url(s.h)) + '">' + esc(s.n) + (s.d ? '<small>' + esc(s.d) + '</small>' : '') + '</a></li>'; }).join('') + '</ul>' : '') +
      '<a class="em-go" href="' + esc(url('calculators/' + h.s + '/')) + '">Open ' + esc(h.n) + ' (' + h.c + ') &rarr;</a>';
  }
  function detailSub(i, box) {
    var s = N.subjects[i]; if (!s) return;
    box.innerHTML = '<h3>' + esc(s.n) + '</h3><p>' + (s.l ? s.t + ' tools you can use now' + (s.p ? ', and ' + s.p + ' planned.' : '.') : (s.p ? s.p + ' upcoming tools are planned. None is live yet.' : 'Planned. None is live yet.')) + '</p>' +
      '<a class="em-go" href="' + esc(url('categories/' + s.s + '/')) + '">Open ' + esc(s.n) + ' &rarr;</a>';
  }

  /* ---------- panels ---------- */
  var panels = $('#em-panels', H), built = {}, openId = null, tOpen = 0, tClose = 0;
  function menu(id) { return N.menus.filter(function (m) { return m.id === id; })[0]; }
  function ensure(id) {
    if (built[id]) return built[id];
    var m = menu(id); if (!m) return null;
    var p = el('div', 'em-panel', '<div class="em-panel-in">' + (m.k === 'explorer' ? explorer() : columns(m)) + '</div>');
    p.id = 'em-p-' + id; p.hidden = true; p.setAttribute('role', 'group'); p.setAttribute('aria-label', m.l);
    panels.appendChild(p); built[id] = p;
    if (m.k === 'explorer') wireExplorer(p);
    return p;
  }
  function wireExplorer(p) {
    var ex = $('.em-ex', p), box = $('.em-detail', p), tabs = $$('.em-tab', p);
    function pick(t) {
      tabs.forEach(function (b) { var on = b.getAttribute('data-tab') === t; b.setAttribute('aria-selected', on); b.tabIndex = on ? 0 : -1; });
      $$('.em-pane', p).forEach(function (x) { x.hidden = x.id !== 'em-pane-' + t; });
      ex.setAttribute('data-tab', t);
      if (t === 'hubs') detailHub(0, box); else if (t === 'subjects') detailSub(0, box); else box.innerHTML = '';
      $$('.em-row', p).forEach(function (r) { r.removeAttribute('data-on'); });
      var first = $('.em-pane:not([hidden]) .em-row[data-hub], .em-pane:not([hidden]) .em-row[data-sub]', p); if (first) first.setAttribute('data-on', '');
    }
    tabs.forEach(function (b, i) {
      b.addEventListener('click', function () { pick(b.getAttribute('data-tab')); });
      b.addEventListener('mouseenter', function () { if (HOVER && HOVER.matches) pick(b.getAttribute('data-tab')); });
      b.addEventListener('keydown', function (e) {
        var k = e.key, n = tabs.length, j = k === 'ArrowDown' || k === 'ArrowRight' ? (i + 1) % n : k === 'ArrowUp' || k === 'ArrowLeft' ? (i + n - 1) % n : k === 'Home' ? 0 : k === 'End' ? n - 1 : -1;
        if (j < 0) return; e.preventDefault(); tabs[j].focus(); pick(tabs[j].getAttribute('data-tab'));
      });
    });
    function onRow(e) {
      var r = e.target.closest && e.target.closest('.em-row[data-hub], .em-row[data-sub]'); if (!r) return;
      $$('.em-row[data-on]', p).forEach(function (x) { x.removeAttribute('data-on'); }); r.setAttribute('data-on', '');
      if (r.hasAttribute('data-hub')) detailHub(+r.getAttribute('data-hub'), box); else detailSub(+r.getAttribute('data-sub'), box);
    }
    p.addEventListener('mouseover', onRow); p.addEventListener('focusin', onRow);
    pick('hubs');
  }
  function setOpen(id, on) {
    var it = $('.em-item[data-menu="' + id + '"]', H), c = it && $('.em-caret', it);
    if (it) { if (on) it.setAttribute('data-open', ''); else it.removeAttribute('data-open'); }
    if (c) c.setAttribute('aria-expanded', on ? 'true' : 'false');
  }
  function openMenu(id) {
    if (PHONE.matches) return;
    var p = ensure(id); if (!p) return;
    closePop();
    if (openId && openId !== id) { built[openId].hidden = true; setOpen(openId, false); }
    p.hidden = false; setOpen(id, true); openId = id;
  }
  function closeMenu(focusBack) {
    clearTimeout(tOpen); clearTimeout(tClose);
    if (!openId) return;
    var id = openId; built[id].hidden = true; setOpen(id, false); openId = null;
    if (focusBack) { var c = $('.em-item[data-menu="' + id + '"] .em-caret', H); if (c) c.focus(); }
  }
  $$('.em-item', H).forEach(function (it) {
    var id = it.getAttribute('data-menu'), c = $('.em-caret', it);
    c.addEventListener('click', function (e) { e.stopPropagation(); if (openId === id) closeMenu(); else openMenu(id); });
    c.addEventListener('keydown', function (e) {
      var items = $$('.em-caret', H), i = items.indexOf(c);
      if (e.key === 'ArrowDown') { e.preventDefault(); openMenu(id); var f = $('.em-tab[aria-selected="true"], a', built[id]); if (f) f.focus(); }
      else if (e.key === 'ArrowRight' && items[i + 1]) { e.preventDefault(); items[i + 1].focus(); }
      else if (e.key === 'ArrowLeft' && items[i - 1]) { e.preventDefault(); items[i - 1].focus(); }
    });
    it.addEventListener('mouseenter', function () { if (!(HOVER && HOVER.matches)) return; clearTimeout(tClose); clearTimeout(tOpen); tOpen = setTimeout(function () { openMenu(id); }, openId ? 40 : 110); });
  });
  H.addEventListener('mouseleave', function () { if (!(HOVER && HOVER.matches)) return; clearTimeout(tOpen); tClose = setTimeout(closeMenu, 260); });
  H.addEventListener('mouseenter', function () { clearTimeout(tClose); });
  H.addEventListener('focusout', function (e) { var to = e.relatedTarget; if (to && !H.contains(to)) { closeMenu(); closePop(); } });
  D.addEventListener('click', function (e) { if (!H.contains(e.target)) { closeMenu(); closePop(); } });

  /* ---------- display settings (theme, digit grouping) ---------- */
  function themeVal() { var t = ls(TK); return t === 'dark' || t === 'light' ? t : 'auto'; }
  function digitsVal() { var g = ls(GK); return g === 'intl' || g === 'indian' ? g : 'auto'; }
  function applyTheme(v) { var r = D.documentElement; if (v === 'auto') r.removeAttribute('data-theme'); else r.setAttribute('data-theme', v); lsSet(TK, v === 'auto' ? null : v); }
  function applyDigits(v) {
    lsSet(GK, v === 'auto' ? null : v);
    try { var E = W.Engine || W.Elecmetric; if (E && E.setGrouping) E.setGrouping(v === 'auto' ? E.detectGrouping(navigator.language) : v); } catch (e) {}
    try { W.dispatchEvent(new CustomEvent('em:digits', { detail: { value: v } })); } catch (e) {}
  }
  function seg(kind, label, opts, cur) {
    return '<p class="em-pop-h" id="em-l-' + kind + '-' + uid + '">' + label + '</p><div class="em-seg" role="radiogroup" aria-labelledby="em-l-' + kind + '-' + uid + '">' + opts.map(function (o) {
      return '<button type="button" role="radio" aria-checked="' + (o[0] === cur) + '" data-pref="' + kind + '" data-v="' + o[0] + '">' + o[1] + '</button>';
    }).join('') + '</div>';
  }
  var uid = 0;
  function prefsHtml() {
    uid++;
    var h = seg('theme', 'Theme', [['auto', 'Auto'], ['light', 'Light'], ['dark', 'Dark']], themeVal());
    if (PREFS.indexOf('digits') >= 0) h += seg('digits', 'Digit grouping', [['auto', 'Auto'], ['intl', '1,234,567'], ['indian', '12,34,567']], digitsVal());
    return h + '<p class="em-pop-n">Auto follows your device.</p>';
  }
  function syncPrefs() { $$('[data-pref]').forEach(function (b) { var cur = b.getAttribute('data-pref') === 'theme' ? themeVal() : digitsVal(); b.setAttribute('aria-checked', b.getAttribute('data-v') === cur); }); }
  D.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('[data-pref]'); if (!b) return;
    var v = b.getAttribute('data-v'); if (b.getAttribute('data-pref') === 'theme') applyTheme(v); else applyDigits(v); syncPrefs();
  });
  var pop = $('#em-disp', H), popB = $('.em-disp-b', H);
  function openPop() { closeMenu(); if (!pop.firstChild) pop.innerHTML = prefsHtml(); pop.hidden = false; popB.setAttribute('aria-expanded', 'true'); var f = $('button[aria-checked="true"]', pop); if (f) f.focus(); }
  function closePop(focusBack) { if (!pop || pop.hidden) return; pop.hidden = true; popB.setAttribute('aria-expanded', 'false'); if (focusBack) popB.focus(); }
  popB.addEventListener('click', function (e) { e.stopPropagation(); if (pop.hidden) openPop(); else closePop(); });

  /* ---------- phone drawer ---------- */
  var drawer = $('#em-drawer', H), burger = $('.em-burger', H), dBuilt = false;
  function buildDrawer() {
    var h = '<button type="button" class="em-d-search" data-act="search">' + SEARCH + '<span>Search calculators</span></button>';
    N.menus.forEach(function (m, i) {
      var body = '';
      if (m.k === 'explorer') {
        body += '<p class="em-ch">Engineering hubs</p>' + N.hubs.map(function (x) { return '<a href="' + esc(url('calculators/' + x.s + '/')) + '">' + esc(x.n) + '<span class="em-n">' + x.c + '</span></a>'; }).join('');
        body += '<p class="em-ch">Popular</p>' + N.popular.map(function (x) { return '<a href="' + esc(url(x[0])) + '">' + esc(x[1]) + '</a>'; }).join('');
        body += '<p class="em-ch">More</p><a href="' + esc(url(N.all[0])) + '">All tools with filters</a><a href="' + esc(url('categories/')) + '">All subject areas</a>' + N.workflows.slice(0, 2).map(function (x) { return '<a href="' + esc(url(x[0])) + '">' + esc(x[1]) + '</a>'; }).join('');
      } else {
        m.cols.forEach(function (c) {
          body += '<p class="em-ch">' + esc(c.t) + '</p>' + c.i.map(function (x) { return '<a href="' + esc(url(x[0])) + '">' + esc(x[1]) + (x[3] === 'soon' ? '<span class="em-soon">Soon</span>' : '') + '</a>'; }).join('');
          if (c.more) body += '<a href="' + esc(url(c.more[0])) + '">' + esc(c.more[1]) + ' &rarr;</a>';
        });
      }
      h += '<div class="em-acc"><button type="button" class="em-acc-b" aria-expanded="false" aria-controls="em-ap-' + i + '">' + esc(m.l) + CHEV + '</button><div class="em-acc-p" id="em-ap-' + i + '" hidden>' + body + '</div></div>';
    });
    h += '<div class="em-d-foot"><div>' + prefsHtml() + '</div><a class="em-cta" href="' + esc(url(N.cta[0])) + '">' + esc(N.cta[1]) + '</a></div>';
    drawer.innerHTML = h; dBuilt = true;
  }
  function openDrawer() {
    closeMenu(); closePop();
    if (!dBuilt) buildDrawer();
    drawer.hidden = false; D.documentElement.classList.add('em-lock'); burger.setAttribute('aria-expanded', 'true'); burger.setAttribute('aria-label', 'Close menu');
  }
  function closeDrawer(focusBack) {
    if (drawer.hidden) return;
    drawer.hidden = true; D.documentElement.classList.remove('em-lock'); burger.setAttribute('aria-expanded', 'false'); burger.setAttribute('aria-label', 'Open menu');
    if (focusBack) burger.focus();
  }
  burger.addEventListener('click', function () { if (drawer.hidden) openDrawer(); else closeDrawer(); });
  drawer.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('.em-acc-b');
    if (b) { var on = b.getAttribute('aria-expanded') !== 'true', p = D.getElementById(b.getAttribute('aria-controls')); b.setAttribute('aria-expanded', on); p.hidden = !on; return; }
    if (e.target.closest && e.target.closest('[data-act="search"]')) { closeDrawer(); openSearch(); return; }
    var a = e.target.closest && e.target.closest('a[href]'); if (a) closeDrawer();
  });
  if (PHONE.addEventListener) PHONE.addEventListener('change', function () { if (!PHONE.matches) closeDrawer(); }); else if (PHONE.addListener) PHONE.addListener(function () { if (!PHONE.matches) closeDrawer(); });

  /* ---------- search dialog ---------- */
  var dlg = null, input, list, foot, rows = [], sel = -1, last = null, INDEX = null, loading = false;
  function loadIndex(cb) {
    if (W.LL_SEARCH) return cb();
    if (loading) return; loading = true;
    var s = D.createElement('script'); s.src = BASE + 'search-index.js'; s.onload = cb; s.onerror = function () { loading = false; cb(); }; D.head.appendChild(s);
  }
  function prep() {
    if (INDEX) return INDEX;
    INDEX = (W.LL_SEARCH || []).map(function (r) { return { t: r[0], tl: String(r[0]).toLowerCase(), u: r[1], c: r[2], y: r[3], k: String(r[5] || '').toLowerCase() }; });
    return INDEX;
  }
  var TW = { Calculator: 3, Converter: 2, Estimator: 2, 'Design / sizing tool': 2, 'Analysis / solver': 2, Checker: 1, Simulator: 1, Reference: 0 };
  function find(q) {
    var toks = q.toLowerCase().trim().split(/\s+/).filter(Boolean), out = [];
    if (!toks.length) return out;
    var full = toks.join(' ');
    prep().forEach(function (e) {
      var s = 0, hay = e.tl + ' ' + e.k;
      for (var i = 0; i < toks.length; i++) {
        var t = toks[i]; if (hay.indexOf(t) < 0) return;
        var p = e.tl.indexOf(t); s += p === 0 ? 8 : p > 0 && e.tl.charAt(p - 1) === ' ' ? 6 : p > 0 ? 4 : 1;
      }
      if (e.tl === full) s += 50; else if (e.tl.indexOf(full) === 0) s += 20; else if (e.tl.indexOf(full) > 0) s += 8;
      if (/^\d/.test(e.tl) && !/\d/.test(full)) s -= 14; /* "10 amps to kW" style variants rank below the general page */
      s += TW[e.y] || 0; out.push([s, e]);
    });
    out.sort(function (a, b) { return b[0] - a[0] || a[1].t.length - b[1].t.length; });
    return out.slice(0, 12).map(function (x) { return x[1]; });
  }
  function mark(text, toks) {
    var s = esc(text);
    toks.forEach(function (t) { if (t.length > 1) s = s.replace(new RegExp('(' + t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + ')(?![^<]*>)', 'ig'), '<mark>$1</mark>'); });
    return s;
  }
  function rUrl(u) { return /^https?:/.test(u) ? u : BASE + String(u).replace(/^\//, ''); }
  function render(q) {
    var toks = q.toLowerCase().trim().split(/\s+/).filter(Boolean), h = '';
    sel = -1;
    if (!toks.length) {
      h = '<p class="em-res-h">Popular calculators</p><ul id="em-lb" role="listbox" aria-label="Suggestions">' + N.popular.map(function (p, i) { return '<li class="em-r" role="option" id="em-o-' + i + '" aria-selected="false"><a href="' + esc(url(p[0])) + '">' + esc(p[1]) + '</a></li>'; }).join('') +
        '</ul><p class="em-res-h">Engineering hubs</p><ul role="presentation">' + N.hubs.slice(0, 13).map(function (x, i) { return '<li class="em-r" role="option" id="em-o-h' + i + '" aria-selected="false"><a href="' + esc(url('calculators/' + x.s + '/')) + '">' + esc(x.n) + '<span class="em-r-c">' + x.c + '</span></a></li>'; }).join('') + '</ul>';
    } else {
      var res = INDEX || (W.LL_SEARCH ? prep() : null) ? find(q) : null;
      if (res === null) h = '<p class="em-empty">Loading the search index&hellip;</p>';
      else if (!res.length) h = '<p class="em-empty">No calculator or page matches &ldquo;' + esc(q) + '&rdquo;. Try fewer words, or <a href="' + esc(url(N.all[0]) + '?q=' + encodeURIComponent(q)) + '">search All tools</a>.</p>';
      else h = '<ul id="em-lb" role="listbox" aria-label="Results">' + res.map(function (e, i) {
        return '<li class="em-r" role="option" id="em-o-' + i + '" aria-selected="false"><a href="' + esc(rUrl(e.u)) + '"><span>' + mark(e.t, toks) + '<small>' + esc(e.c) + '</small></span><span class="em-r-c">' + esc(e.y) + '</span></a></li>';
      }).join('') + '</ul>';
    }
    list.innerHTML = h; rows = $$('.em-r', list);
    foot.innerHTML = '<span><kbd>&uarr;</kbd> <kbd>&darr;</kbd> to move &middot; <kbd>Enter</kbd> to open &middot; <kbd>Esc</kbd> to close</span><a href="' + esc(url(N.all[0]) + (toks.length ? '?q=' + encodeURIComponent(q) : '')) + '">' + (toks.length ? 'See all results in All tools' : 'Browse all tools') + ' &rarr;</a>';
    input.setAttribute('aria-expanded', rows.length ? 'true' : 'false'); input.removeAttribute('aria-activedescendant');
  }
  function select(i) {
    if (!rows.length) return;
    sel = (i + rows.length) % rows.length;
    rows.forEach(function (r, j) { r.setAttribute('aria-selected', j === sel ? 'true' : 'false'); });
    input.setAttribute('aria-activedescendant', rows[sel].id); rows[sel].scrollIntoView({ block: 'nearest' });
  }
  function go(href) { if (FILE && /\/$/.test(href.split(/[?#]/)[0])) href = href.replace(/^([^?#]*)/, '$1index.html'); location.href = href; }
  function buildDialog() {
    dlg = D.createElement('dialog'); dlg.className = 'em-pal'; dlg.setAttribute('aria-label', 'Search Elecmetric');
    dlg.innerHTML = '<div class="em-pal-in"><div class="em-pal-top">' + SEARCH + '<input class="em-pal-input" type="search" role="combobox" aria-expanded="false" aria-controls="em-lb" aria-autocomplete="list" placeholder="Search calculators, converters and articles" aria-label="Search calculators, converters and articles" autocomplete="off" spellcheck="false" enterkeyhint="search"><button type="button" class="em-pal-x">Esc</button></div><div class="em-res"></div><div class="em-pal-foot"></div></div>';
    D.body.appendChild(dlg);
    input = $('.em-pal-input', dlg); list = $('.em-res', dlg); foot = $('.em-pal-foot', dlg);
    input.addEventListener('input', function () { render(input.value); });
    input.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') { e.preventDefault(); closeSearch(); }
      else if (e.key === 'ArrowDown') { e.preventDefault(); select(sel + 1); }
      else if (e.key === 'ArrowUp') { e.preventDefault(); select(sel < 0 ? rows.length - 1 : sel - 1); }
      else if (e.key === 'Enter') {
        e.preventDefault(); var a = sel >= 0 && rows[sel] ? $('a', rows[sel]) : rows[0] && input.value.trim() ? $('a', rows[0]) : null;
        if (a) go(a.getAttribute('href')); else if (input.value.trim()) go(url(N.all[0]) + '?q=' + encodeURIComponent(input.value.trim()));
      }
    });
    $('.em-pal-x', dlg).addEventListener('click', closeSearch);
    dlg.addEventListener('click', function (e) { if (e.target === dlg) closeSearch(); });
    dlg.addEventListener('close', function () { if (last && last.focus) { try { last.focus(); } catch (e) {} } });
  }
  function openSearch() {
    closeMenu(); closePop(); closeDrawer();
    if (!dlg) buildDialog();
    last = D.activeElement; render('');
    if (dlg.showModal) { if (!dlg.open) dlg.showModal(); } else dlg.setAttribute('open', '');
    input.value = ''; input.focus();
    loadIndex(function () { prep(); if (dlg.open) render(input.value); });
  }
  function closeSearch() { if (!dlg) return; if (dlg.close) dlg.close(); else dlg.removeAttribute('open'); }
  $$('.em-search').forEach(function (b) { b.addEventListener('click', openSearch); });
  W.EmNav = { openSearch: openSearch, closeAll: function () { closeMenu(); closePop(); closeDrawer(); } };

  /* ---------- keyboard ---------- */
  D.addEventListener('keydown', function (e) {
    var t = e.target, typing = t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName));
    if ((e.key === 'k' || e.key === 'K') && (e.metaKey || e.ctrlKey) && !e.altKey) { e.preventDefault(); openSearch(); return; }
    if (e.key === '/' && !typing && !e.metaKey && !e.ctrlKey && !e.altKey) {
      if (D.getElementById('q') && $('.finder')) return; /* the home page uses "/" for its own finder */
      e.preventDefault(); openSearch(); return;
    }
    if (e.key === 'Escape') {
      if (dlg && dlg.open) return; /* the dialog handles its own Esc */
      if (!drawer.hidden) { closeDrawer(true); return; }
      if (pop && !pop.hidden) { closePop(true); return; }
      if (openId) closeMenu(true);
    }
  });

  /* ---------- back to top ---------- */
  (function () {
    var b = D.getElementById('em-top'); if (!b) return;
    var t = 0;
    function u() { t = 0; var on = (W.pageYOffset || D.documentElement.scrollTop) > 400, bar = D.getElementById('bar'), h = bar && bar.offsetHeight ? bar.offsetHeight : 0; b.classList.toggle('on', on); b.tabIndex = on ? 0 : -1; b.style.bottom = h ? 'calc(' + (h + 16) + 'px + env(safe-area-inset-bottom,0px))' : ''; }
    function q() { if (!t) t = W.requestAnimationFrame(u); }
    W.addEventListener('scroll', q, { passive: true }); W.addEventListener('resize', q);
    b.addEventListener('click', function () { var r = W.matchMedia && W.matchMedia('(prefers-reduced-motion: reduce)').matches; W.scrollTo({ top: 0, behavior: r ? 'auto' : 'smooth' }); });
    u();
  })();

  /* ---------- My Tools: pin the calculators you use most (kept in this browser only) ----------
     Pinnable pages carry data-pin-u / data-pin-n on the header (tools/build_nav.js, from the All Tools catalogue). A star under the page title
     and a star on every All Tools card pin or unpin; pinned tools show in a bar under the header on every page. Stored as a short list of
     { u: address from the site root, n: name } under one key, never sent anywhere. */
  (function () {
    var MK = 'elecmetric-mytools', IK = 'elecmetric-mytools-imported', MAX = 12, bar = null, live = null, ok = true;
    var STAR = '\u2606', STARON = '\u2605';
    function good(o) { return o && typeof o.u === 'string' && typeof o.n === 'string' && o.n.length > 0 && o.n.length <= 100 && /^[A-Za-z0-9][A-Za-z0-9_\-.\/]*$/.test(o.u) && o.u.indexOf('..') < 0; }
    function get() { try { var a = JSON.parse(ls(MK) || '[]'); return Array.isArray(a) ? a.filter(good).slice(0, MAX) : []; } catch (e) { return []; } }
    function put(a) {
      var v = a.length ? JSON.stringify(a) : ''; lsSet(MK, v);
      ok = (ls(MK) || '') === v; return ok;
    }
    function idx(a, u) { for (var i = 0; i < a.length; i++) if (a[i].u === u) return i; return -1; }
    function say(t) { if (!live) return; live.textContent = ''; setTimeout(function () { live.textContent = t; }, 30); }
    var here = H.getAttribute('data-pin-u') || '', hereN = H.getAttribute('data-pin-n') || '';
    var seg = ''; try { var root = new URL(BASE || './', location.href).pathname, p = location.pathname; seg = (p.indexOf(root) === 0 ? p.slice(root.length) : p).replace(/^\/+/, ''); } catch (e) {}
    var showEmpty = seg === '' || seg === 'index.html' || /^calculators\/all-tools\/?(index\.html)?$/.test(seg);

    function toggle(u, n) {
      var a = get(), i = idx(a, u);
      if (i >= 0) { a.splice(i, 1); put(a); say(n + ' removed from My Tools.'); }
      else if (a.length >= MAX) { say('My Tools is full (' + MAX + '). Remove a tool first.'); return; }
      else { a.push({ u: u, n: n }); if (!put(a)) { say('Your browser would not save this, so My Tools cannot keep ' + n + '.'); render(); return; } say(n + ' pinned to My Tools.'); }
      render();
    }
    function paintButtons() {
      var a = get();
      $$('.em-pin[data-pin-url]').forEach(function (b) {
        var u = b.getAttribute('data-pin-url'), n = b.getAttribute('data-pin-name') || u, on = idx(a, u) >= 0, small = b.className.indexOf('em-pin-sm') >= 0;
        b.setAttribute('aria-pressed', on ? 'true' : 'false');
        b.setAttribute('aria-label', (on ? 'Unpin ' : 'Pin ') + n + (on ? ' from My Tools' : ' to My Tools'));
        b.title = on ? 'Remove from My Tools' : 'Pin to My Tools';
        var i = $('.em-pin-i', b); if (i) i.textContent = on ? STARON : STAR;
        var t = $('.em-pin-t', b); if (t && !small) t.textContent = on ? 'Pinned to My Tools' : 'Pin to My Tools';
      });
    }
    function render() {
      var a = get();
      if (!bar) {
        bar = el('div', 'em-mt'); bar.id = 'em-mt'; bar.setAttribute('role', 'region'); bar.setAttribute('aria-label', 'My Tools');
        H.parentNode.insertBefore(bar, H.nextSibling);
        bar.addEventListener('click', function (e) {
          var x = e.target.closest && e.target.closest('.em-mt-x'); if (!x) return;
          e.preventDefault(); var u = x.getAttribute('data-u'), n = x.getAttribute('data-n'), list = get(), i = idx(list, u);
          if (i >= 0) { list.splice(i, 1); put(list); say(n + ' removed from My Tools.'); render(); var nx = $('.em-mt-x', bar); if (nx) nx.focus(); }
        });
      }
      if (!a.length && !showEmpty) { bar.hidden = true; paintButtons(); return; }
      bar.hidden = false;
      var items = a.map(function (o) {
        var cur = o.u === here ? ' aria-current="page"' : '';
        return '<li class="em-mt-i"><a href="' + esc(url(o.u)) + '"' + cur + '>' + esc(o.n) + '</a><button type="button" class="em-mt-x" data-u="' + esc(o.u) + '" data-n="' + esc(o.n) + '" aria-label="Remove ' + esc(o.n) + ' from My Tools"><span aria-hidden="true">\u00d7</span></button></li>';
      }).join('');
      bar.innerHTML = '<div class="em-mt-w"><p class="em-mt-l"><span class="em-mt-s" aria-hidden="true">' + STARON + '</span>My Tools</p>' +
        (a.length ? '<ul class="em-mt-list">' + items + '</ul>' : '<p class="em-mt-empty">No pinned tools yet. Use the star on a calculator to keep it here.</p>') +
        '<span class="em-mt-live" role="status" aria-live="polite"></span></div>';
      live = $('.em-mt-live', bar);
      paintButtons();
    }

    /* the star under the page title of a pinnable page */
    if (here) {
      var h1 = $('main h1') || $('h1');
      if (h1 && h1.parentNode) {
        var row = el('div', 'em-pin-row', '<button type="button" class="em-pin" data-pin-url="' + esc(here) + '" data-pin-name="' + esc(hereN) + '" aria-pressed="false"><span class="em-pin-i" aria-hidden="true">' + STAR + '</span><span class="em-pin-t">Pin to My Tools</span></button>');
        h1.parentNode.insertBefore(row, h1.nextSibling);
      }
    }
    D.addEventListener('click', function (e) {
      var b = e.target.closest && e.target.closest('.em-pin[data-pin-url]'); if (!b) return;
      e.preventDefault(); e.stopPropagation(); toggle(b.getAttribute('data-pin-url'), b.getAttribute('data-pin-name') || b.getAttribute('data-pin-url'));
    });
    /* other tabs, and cards the All Tools page draws again after a filter or page change */
    W.addEventListener('storage', function (e) { if (e.key === MK || e.key === null) render(); });
    var tl = $('#tlist'); if (tl && W.MutationObserver) new MutationObserver(paintButtons).observe(tl, { childList: true });
    D.documentElement.classList.add('em-pins');

    /* one-time: carry over the favourites kept by the home page calculators (elecmetric-fav, calculator ids) */
    (function () {
      if (ls(IK) || get().length) { if (!ls(IK)) lsSet(IK, '1'); return; }
      var legacy; try { legacy = JSON.parse(ls('elecmetric-fav') || '[]'); } catch (e) { legacy = []; }
      if (!Array.isArray(legacy) || !legacy.length) { lsSet(IK, '1'); return; }
      loadIndex(function () {
        var rows = W.LL_SEARCH || [], a = [];
        legacy.slice(0, MAX).forEach(function (id) {
          if (!/^[a-z0-9-]+$/i.test(String(id))) return;
          var u = 'calculators/' + id + '/';
          for (var i = 0; i < rows.length; i++) if (rows[i][1] === '/' + u) { a.push({ u: u, n: String(rows[i][0]).slice(0, 100) }); break; }
        });
        if (a.length) put(a);
        lsSet(IK, '1'); render();
      });
    })();
    render();
  })();

  /* ---------- opened from disk (file://): a link to a folder shows a directory listing, so open its index.html instead ---------- */
  if (FILE) D.addEventListener('click', function (e) {
    if (e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey) return;
    var a = e.target.closest && e.target.closest('a[href]'); if (!a || a.target) return;
    var m = /^([^?#]*)(.*)$/.exec(a.getAttribute('href'));
    if (!m[1] || /^[a-z][a-z0-9+.-]*:/i.test(m[1]) || !/[/]$/.test(m[1])) return;
    e.preventDefault(); location.href = m[1] + 'index.html' + m[2];
  });
})();
