/* Elecmetric Surface Geometry Engine, Mode 01: Universal 3D Surface Area Calculator.
   One shared engine for the surface-area family (Modes 01 to 08 of the Surface Area CEO decision). This file holds the solid library, the unit handling,
   the surface breakdown (total, lateral, curved, base, internal, external, individual faces), the worked steps and the wireframe meshes.
   Used in the browser as window.SURF (inlined by tools/surfarea_page.js) and in Node by tests/surfarea_test.js and the page builder.
   Rules followed everywhere in this file:
   - every length is converted to ONE working unit (the unit of the first length field) before any square is taken, so a mixed-unit entry cannot go wrong;
   - total, lateral, curved and base areas are separate quantities; a quantity that does not exist for a solid is left out, never shown as a zero;
   - a face that two solids would share is not handled here (that is Mode 05, composite solids); every solid here is a single closed or stated solid;
   - the ellipsoid has no elementary formula: three methods are offered and the exact one (Carlson R_G) is the default. */
(function (root, factory) { if (typeof module === 'object' && module.exports) module.exports = factory(); else root.SURF = factory(); })(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  var PI = Math.PI, SQRT3 = Math.sqrt(3);

  /* ---------- units ---------- */
  var LEN = { mm: 0.001, cm: 0.01, m: 1, km: 1000, 'in': 0.0254, ft: 0.3048, yd: 0.9144 };
  var LEN_NAMES = { mm: 'Millimetres (mm)', cm: 'Centimetres (cm)', m: 'Metres (m)', km: 'Kilometres (km)', 'in': 'Inches (in)', ft: 'Feet (ft)', yd: 'Yards (yd)' };
  var AREA = { mm2: 1e-6, cm2: 1e-4, m2: 1, km2: 1e6, in2: 0.0254 * 0.0254, ft2: 0.3048 * 0.3048, yd2: 0.9144 * 0.9144, acre: 4046.8564224, ha: 10000 };
  var AREA_SYM = { mm2: 'mm\u00b2', cm2: 'cm\u00b2', m2: 'm\u00b2', km2: 'km\u00b2', in2: 'in\u00b2', ft2: 'ft\u00b2', yd2: 'yd\u00b2', acre: 'acres', ha: 'hectares' };
  var AREA_NAMES = { mm2: 'Square millimetres (mm\u00b2)', cm2: 'Square centimetres (cm\u00b2)', m2: 'Square metres (m\u00b2)', km2: 'Square kilometres (km\u00b2)', in2: 'Square inches (in\u00b2)', ft2: 'Square feet (ft\u00b2)', yd2: 'Square yards (yd\u00b2)', acre: 'Acres', ha: 'Hectares' };
  var SQ = { mm: 'mm2', cm: 'cm2', m: 'm2', km: 'km2', 'in': 'in2', ft: 'ft2', yd: 'yd2' };
  var LEN_SYM = { mm: 'mm', cm: 'cm', m: 'm', km: 'km', 'in': 'in', ft: 'ft', yd: 'yd' };

  /* ---------- number helpers ---------- */
  var NUM = /^[+-]?(\d+\.?\d*|\.\d+)([eE][+-]?\d+)?$/;
  function parse(s) {
    if (typeof s === 'number') return isFinite(s) ? s : NaN;
    s = String(s === undefined || s === null ? '' : s).trim();
    return NUM.test(s) ? Number(s) : NaN;
  }
  function fmt(x, sig) { /* plain number for the worked steps: up to 10 significant digits, no trailing zeros */
    if (x === 0) return '0'; var a = Math.abs(x);
    if (a >= 1e15 || a < 1e-6) { var e = x.toExponential((sig || 10) - 1).replace(/\.?0+e/, 'e').replace('e+', '\u00d710^').replace('e-', '\u00d710^-'); return e; }
    var s = Number(x.toPrecision(sig || 10)).toString();
    if (/e/.test(s)) s = x.toFixed(10).replace(/\.?0+$/, '');
    return s;
  }
  function fixed(x, dec) { /* result display: dec places, more places for numbers below 1 so that 4 significant digits always show */
    if (!isFinite(x)) return String(x); var a = Math.abs(x);
    if (a >= 1e15) return x.toExponential(Math.max(dec, 4)).replace('e+', '\u00d710^');
    var d = dec; if (a > 0 && a < 1) d = Math.min(14, Math.max(dec, dec + Math.ceil(-Math.log10(a)))); /* 0.00025 at 4 places would be 0.0003 */
    var s = x.toFixed(d), p = s.split('.'), neg = p[0].charAt(0) === '-', ip = neg ? p[0].slice(1) : p[0];
    ip = ip.replace(/\B(?=(\d{3})+(?!\d))/g, ',');
    return (neg ? '-' : '') + ip + (p[1] ? '.' + p[1] : '');
  }

  /* ---------- Carlson elliptic integrals (for the exact ellipsoid area) ---------- */
  function rf(x, y, z) { /* Carlson R_F, duplication, 5th-order series */
    var xt = x, yt = y, zt = z, A, dx, dy, dz, i, E2, E3, lam, sx, sy, sz, mu;
    for (i = 0; i < 100; i++) {
      sx = Math.sqrt(xt); sy = Math.sqrt(yt); sz = Math.sqrt(zt); lam = sx * (sy + sz) + sy * sz;
      xt = 0.25 * (xt + lam); yt = 0.25 * (yt + lam); zt = 0.25 * (zt + lam);
      mu = (xt + yt + zt) / 3; dx = 1 - xt / mu; dy = 1 - yt / mu; dz = 1 - zt / mu;
      if (Math.max(Math.abs(dx), Math.abs(dy), Math.abs(dz)) < 1e-5) break;
    }
    E2 = dx * dy - dz * dz; E3 = dx * dy * dz;
    return (1 - E2 / 10 + E3 / 14 + E2 * E2 / 24 - 3 * E2 * E3 / 44) / Math.sqrt(mu);
  }
  function rd(x, y, z) { /* Carlson R_D */
    var xt = x, yt = y, zt = z, sum = 0, fac = 1, i, sx, sy, sz, lam, A, dx, dy, dz, ea, eb, ec, ed, ee;
    for (i = 0; i < 100; i++) {
      sx = Math.sqrt(xt); sy = Math.sqrt(yt); sz = Math.sqrt(zt); lam = sx * (sy + sz) + sy * sz;
      sum += fac / (sz * (zt + lam)); fac *= 0.25;
      xt = 0.25 * (xt + lam); yt = 0.25 * (yt + lam); zt = 0.25 * (zt + lam);
      A = (xt + yt + 3 * zt) / 5; dx = (A - xt) / A; dy = (A - yt) / A; dz = (A - zt) / A;
      if (Math.max(Math.abs(dx), Math.abs(dy), Math.abs(dz)) < 1e-5) break;
    }
    ea = dx * dy; eb = dz * dz; ec = ea - eb; ed = ea - 6 * eb; ee = ed + ec + ec;
    return 3 * sum + fac * (1 + ed * (-3 / 14 + 9 / 88 * ed - 9 / 52 * dz * ee) + dz * (ee / 6 + dz * (-9 / 22 * ec + dz * 3 / 26 * ea))) / (A * Math.sqrt(A));
  }
  function ellipsoidExact(a, b, c) { /* S = 4 pi a b c R_G(1/a^2, 1/b^2, 1/c^2); R_G = [z R_F - (x-z)(y-z) R_D / 3 + sqrt(x y / z)] / 2 */
    var s = [a, b, c].sort(function (p, q) { return q - p; }); /* a >= b >= c, so x <= y <= z */
    var x = 1 / (s[0] * s[0]), y = 1 / (s[1] * s[1]), z = 1 / (s[2] * s[2]), g;
    if (x === y && y === z) return 4 * PI * s[0] * s[0];
    g = (z * rf(x, y, z) - (x - z) * (y - z) * rd(x, y, z) / 3 + Math.sqrt(x * y / z)) / 2;
    return 4 * PI * s[0] * s[1] * s[2] * g;
  }
  var GL = (function () { /* Gauss-Legendre nodes on [0,1], 80 points, by Newton iteration */
    var n = 80, xs = [], ws = [], i, j, z, z1, p1, p2, p3, pp;
    for (i = 0; i < (n + 1) >> 1; i++) {
      z = Math.cos(PI * (i + 0.75) / (n + 0.5));
      for (j = 0; j < 100; j++) { p1 = 1; p2 = 0; for (var k = 0; k < n; k++) { p3 = p2; p2 = p1; p1 = ((2 * k + 1) * z * p2 - k * p3) / (k + 1); } pp = n * (z * p1 - p2) / (z * z - 1); z1 = z; z = z1 - p1 / pp; if (Math.abs(z - z1) < 1e-15) break; }
      xs[i] = 0.5 * (1 - z); xs[n - 1 - i] = 0.5 * (1 + z); ws[i] = ws[n - 1 - i] = 1 / ((1 - z * z) * pp * pp);
    }
    return { x: xs, w: ws, n: n };
  })();
  function ellipsoidNumeric(a, b, c) { /* eight identical octants; x = a sin t cos p, y = b sin t sin p, z = c cos t */
    var sum = 0, i, j, t, p, st, ct, sp, cp, f, h = PI / 2;
    for (i = 0; i < GL.n; i++) { t = GL.x[i] * h; st = Math.sin(t); ct = Math.cos(t);
      for (j = 0; j < GL.n; j++) { p = GL.x[j] * h; sp = Math.sin(p); cp = Math.cos(p);
        f = st * Math.sqrt(b * b * c * c * st * st * cp * cp + a * a * c * c * st * st * sp * sp + a * a * b * b * ct * ct); sum += GL.w[i] * GL.w[j] * f; } }
    return 8 * sum * h * h;
  }
  function ellipsoidThomsen(a, b, c) { var p = 1.6075; return 4 * PI * Math.pow((Math.pow(a * b, p) + Math.pow(a * c, p) + Math.pow(b * c, p)) / 3, 1 / p); }

  /* ---------- triangle helpers ---------- */
  function triangleOk(a, b, c) { var s = [a, b, c].sort(function (p, q) { return q - p; }); return s[0] < s[1] + s[2]; }
  function heron(a, b, c) { /* Kahan's stable form */
    var s = [a, b, c].sort(function (p, q) { return q - p; }); a = s[0]; b = s[1]; c = s[2];
    return 0.25 * Math.sqrt((a + (b + c)) * (c - (a - b)) * (c + (a - b)) * (a + (b - c)));
  }
  function cayleyMenger(ab, ac, ad, bc, bd, cd) { /* 288 V^2 = det of the 5x5 Cayley-Menger matrix; returns 288 V^2 */
    var d2 = function (x) { return x * x; };
    var M = [[0, 1, 1, 1, 1], [1, 0, d2(ab), d2(ac), d2(ad)], [1, d2(ab), 0, d2(bc), d2(bd)], [1, d2(ac), d2(bc), 0, d2(cd)], [1, d2(ad), d2(bd), d2(cd), 0]], n = 5, det = 1, i, j, k, p, t, f;
    for (i = 0; i < n; i++) { p = i; for (j = i + 1; j < n; j++) if (Math.abs(M[j][i]) > Math.abs(M[p][i])) p = j; if (M[p][i] === 0) return 0; if (p !== i) { t = M[p]; M[p] = M[i]; M[i] = t; det = -det; } det *= M[i][i]; for (j = i + 1; j < n; j++) { f = M[j][i] / M[i][i]; for (k = i; k < n; k++) M[j][k] -= f * M[i][k]; } }
    return det;
  }

  /* ---------- the solid library ----------
     Every solid: id, name, group, inputs [{k,label,kind:'len'|'int',show?,min?,max?}], options [{k,label,choices:[[value,label]],def}], note, formulas [[what, text]],
     calc(v, o) -> { parts:[{key,label,each,count,expr}], lateral?, curved?, base?, internal?, external?, steps:[...], notes:[...] }.
     `v` holds the dimensions already converted to the working unit; `o` the option values. A part key is one of base, lateral, curved, face, internal, external, end.
     `fx` is fmt() so steps read with the actual numbers. */
  var f = fmt;
  function P(key, label, each, count, expr) { return { key: key, label: label, each: each, count: count || 1, area: each * (count || 1), expr: expr || '' }; }
  var HOPT = { k: 'hmode', label: 'Height given as', choices: [['vertical', 'Vertical height'], ['slant', 'Slant height']], def: 'vertical' };
  var HIN = [{ k: 'h', label: 'Vertical height h', kind: 'len', show: { hmode: ['vertical'] } }, { k: 's', label: 'Slant height s', kind: 'len', show: { hmode: ['slant'] } }];
  var NMIN = 3, NMAX = 200;

  function regPoly(n, a) { var ap = a / (2 * Math.tan(PI / n)); return { ap: ap, area: n * a * ap / 2 }; }

  var SHAPES = [
    { id: 'cube', name: 'Cube', group: 'Boxes and prisms', inputs: [{ k: 'a', label: 'Edge length a', kind: 'len' }],
      note: 'Six equal square faces. The two bases are any opposite pair; the other four are the lateral faces.',
      formulas: [['Total', '6a\u00b2'], ['Lateral', '4a\u00b2'], ['Bases', '2a\u00b2']],
      calc: function (v) { var a = v.a, one = a * a; return { parts: [P('base', 'Base and top (2 faces)', one, 2, 'a\u00b2'), P('lateral', 'Lateral faces (4 faces)', one, 4, 'a\u00b2')], lateral: 4 * one, base: 2 * one,
        steps: ['Each face is a square: a\u00b2 = ' + f(a) + '\u00b2 = ' + f(one), 'Total: 6a\u00b2 = 6 \u00d7 ' + f(one) + ' = ' + f(6 * one), 'Lateral: 4a\u00b2 = 4 \u00d7 ' + f(one) + ' = ' + f(4 * one)] }; } },
    { id: 'rectangular-prism', name: 'Rectangular prism (cuboid)', group: 'Boxes and prisms', inputs: [{ k: 'l', label: 'Length l', kind: 'len' }, { k: 'w', label: 'Width w', kind: 'len' }, { k: 'h', label: 'Height h', kind: 'len' }],
      note: 'The l \u00d7 w faces are the bases and the four faces of height h are the lateral faces.',
      formulas: [['Total', '2(lw + lh + wh)'], ['Lateral', '2h(l + w)'], ['Bases', '2lw']],
      calc: function (v) { var l = v.l, w = v.w, h = v.h, lw = l * w, lh = l * h, wh = w * h; return { parts: [P('base', 'Base and top, l \u00d7 w (2 faces)', lw, 2, 'lw'), P('lateral', 'Front and back, l \u00d7 h (2 faces)', lh, 2, 'lh'), P('lateral', 'Left and right, w \u00d7 h (2 faces)', wh, 2, 'wh')], lateral: 2 * (lh + wh), base: 2 * lw,
        steps: ['lw = ' + f(l) + ' \u00d7 ' + f(w) + ' = ' + f(lw) + ',  lh = ' + f(l) + ' \u00d7 ' + f(h) + ' = ' + f(lh) + ',  wh = ' + f(w) + ' \u00d7 ' + f(h) + ' = ' + f(wh), 'Total: 2(lw + lh + wh) = 2 \u00d7 ' + f(lw + lh + wh) + ' = ' + f(2 * (lw + lh + wh)), 'Lateral: 2h(l + w) = 2 \u00d7 ' + f(h) + ' \u00d7 ' + f(l + w) + ' = ' + f(2 * (lh + wh))] }; } },
    { id: 'triangular-prism', name: 'Triangular prism', group: 'Boxes and prisms', inputs: [{ k: 'a', label: 'Triangle side a', kind: 'len' }, { k: 'b', label: 'Triangle side b', kind: 'len' }, { k: 'c', label: 'Triangle side c', kind: 'len' }, { k: 'L', label: 'Prism length L', kind: 'len' }],
      note: 'The base is any triangle with sides a, b and c (Heron\u2019s formula gives its area). L is the distance between the two triangular ends. A right prism is assumed.',
      formulas: [['Total', '2A + PL'], ['Lateral', 'PL'], ['Bases', '2A'], ['Triangle area', 'A = \u221a(s(s\u2212a)(s\u2212b)(s\u2212c)), s = (a+b+c)/2']],
      check: function (v) { return triangleOk(v.a, v.b, v.c) ? '' : 'The three sides cannot form a triangle: each side must be shorter than the other two added together.'; },
      calc: function (v) { var A = heron(v.a, v.b, v.c), Pm = v.a + v.b + v.c, L = v.L; return { parts: [P('base', 'Two triangular ends', A, 2, 'A'), P('lateral', 'Side a \u00d7 L', v.a * L, 1, 'aL'), P('lateral', 'Side b \u00d7 L', v.b * L, 1, 'bL'), P('lateral', 'Side c \u00d7 L', v.c * L, 1, 'cL')], lateral: Pm * L, base: 2 * A,
        steps: ['Triangle area by Heron: s = ' + f(Pm / 2) + ',  A = ' + f(A), 'Perimeter P = ' + f(v.a) + ' + ' + f(v.b) + ' + ' + f(v.c) + ' = ' + f(Pm), 'Total: 2A + PL = 2 \u00d7 ' + f(A) + ' + ' + f(Pm) + ' \u00d7 ' + f(L) + ' = ' + f(2 * A + Pm * L)] }; } },
    { id: 'pentagonal-prism', name: 'Pentagonal prism (regular)', group: 'Boxes and prisms', n: 5, inputs: [{ k: 'a', label: 'Base edge a', kind: 'len' }, { k: 'h', label: 'Height h', kind: 'len' }],
      note: 'Regular pentagon base, right prism.', formulas: [['Total', '2B + 5ah'], ['Lateral', '5ah'], ['Base area', 'B = (5a\u00b2 / 4) \u00b7 cot(36\u00b0)']], calc: function (v) { return prismN(5, v); } },
    { id: 'hexagonal-prism', name: 'Hexagonal prism (regular)', group: 'Boxes and prisms', n: 6, inputs: [{ k: 'a', label: 'Base edge a', kind: 'len' }, { k: 'h', label: 'Height h', kind: 'len' }],
      note: 'Regular hexagon base, right prism.', formulas: [['Total', '2B + 6ah'], ['Lateral', '6ah'], ['Base area', 'B = (3\u221a3 / 2) a\u00b2']], calc: function (v) { return prismN(6, v); } },
    { id: 'regular-prism', name: 'Regular prism (n-sided base)', group: 'Boxes and prisms', inputs: [{ k: 'n', label: 'Number of base sides n', kind: 'int' }, { k: 'a', label: 'Base edge a', kind: 'len' }, { k: 'h', label: 'Height h', kind: 'len' }],
      note: 'Regular n-gon base, right prism. n is a whole number from 3 to ' + NMAX + '.', formulas: [['Total', '2B + nah'], ['Lateral', 'nah'], ['Base area', 'B = n a\u00b2 / (4 tan(\u03c0/n))']], calc: function (v) { return prismN(v.n, v); } },

    { id: 'sphere', name: 'Sphere', group: 'Round solids', inputs: [{ k: 'r', label: 'Radius r', kind: 'len' }],
      note: 'A sphere has one curved surface and no base or lateral surface.', formulas: [['Total (curved)', '4\u03c0r\u00b2']],
      calc: function (v) { var r = v.r, A = 4 * PI * r * r; return { parts: [P('curved', 'Spherical surface', A, 1, '4\u03c0r\u00b2')], curved: A, pi: 4 * r * r, steps: ['Total: 4\u03c0r\u00b2 = 4\u03c0 \u00d7 ' + f(r) + '\u00b2 = ' + f(A)] }; } },
    { id: 'hemisphere', name: 'Hemisphere', group: 'Round solids', inputs: [{ k: 'r', label: 'Radius r', kind: 'len' }],
      note: 'The total includes the flat circular base. The curved area alone is half the sphere.', formulas: [['Total (with base)', '3\u03c0r\u00b2'], ['Curved', '2\u03c0r\u00b2'], ['Base', '\u03c0r\u00b2']],
      calc: function (v) { var r = v.r, c = 2 * PI * r * r, b = PI * r * r; return { parts: [P('curved', 'Curved (hemispherical) surface', c, 1, '2\u03c0r\u00b2'), P('base', 'Flat circular base', b, 1, '\u03c0r\u00b2')], lateral: c, curved: c, base: b, pi: 3 * r * r,
        steps: ['Curved: 2\u03c0r\u00b2 = 2\u03c0 \u00d7 ' + f(r) + '\u00b2 = ' + f(c), 'Base: \u03c0r\u00b2 = ' + f(b), 'Total: 3\u03c0r\u00b2 = ' + f(c + b)] }; } },
    { id: 'cylinder', name: 'Cylinder (closed)', group: 'Round solids', inputs: [{ k: 'r', label: 'Radius r', kind: 'len' }, { k: 'h', label: 'Height h', kind: 'len' }],
      note: 'Closed cylinder: curved side plus two circular ends. Open and one-end-open tanks are in the open and closed container mode.', formulas: [['Total', '2\u03c0r(r + h)'], ['Curved (lateral)', '2\u03c0rh'], ['Two bases', '2\u03c0r\u00b2']],
      calc: function (v) { var r = v.r, h = v.h, c = 2 * PI * r * h, b = PI * r * r; return { parts: [P('curved', 'Curved side', c, 1, '2\u03c0rh'), P('base', 'Circular base and top (2 faces)', b, 2, '\u03c0r\u00b2')], lateral: c, curved: c, base: 2 * b, pi: 2 * r * (r + h),
        steps: ['Curved side: 2\u03c0rh = 2\u03c0 \u00d7 ' + f(r) + ' \u00d7 ' + f(h) + ' = ' + f(c), 'Each base: \u03c0r\u00b2 = ' + f(b), 'Total: 2\u03c0r(r + h) = ' + f(c + 2 * b)] }; } },
    { id: 'cone', name: 'Cone', group: 'Round solids', options: [HOPT], inputs: [{ k: 'r', label: 'Base radius r', kind: 'len' }].concat(HIN),
      note: 'The lateral area uses the slant height s, not the vertical height.', formulas: [['Slant height', 's = \u221a(r\u00b2 + h\u00b2)'], ['Total', '\u03c0r(r + s)'], ['Lateral', '\u03c0rs'], ['Base', '\u03c0r\u00b2']],
      check: function (v, o) { return o.hmode === 'slant' && !(v.s > v.r) ? 'The slant height must be greater than the base radius.' : ''; },
      calc: function (v, o) { var r = v.r, s, h, st = []; if (o.hmode === 'slant') { s = v.s; h = Math.sqrt(s * s - r * r); st.push('Vertical height: h = \u221a(s\u00b2 \u2212 r\u00b2) = \u221a(' + f(s) + '\u00b2 \u2212 ' + f(r) + '\u00b2) = ' + f(h)); } else { h = v.h; s = Math.sqrt(r * r + h * h); st.push('Slant height: s = \u221a(r\u00b2 + h\u00b2) = \u221a(' + f(r) + '\u00b2 + ' + f(h) + '\u00b2) = ' + f(s)); }
        var lat = PI * r * s, b = PI * r * r; st.push('Lateral: \u03c0rs = \u03c0 \u00d7 ' + f(r) + ' \u00d7 ' + f(s) + ' = ' + f(lat), 'Base: \u03c0r\u00b2 = ' + f(b), 'Total: \u03c0r(r + s) = ' + f(lat + b));
        return { parts: [P('curved', 'Curved (conical) surface', lat, 1, '\u03c0rs'), P('base', 'Circular base', b, 1, '\u03c0r\u00b2')], lateral: lat, curved: lat, base: b, steps: st, derived: [['Slant height s', s], ['Vertical height h', h]] }; } },
    { id: 'conical-frustum', name: 'Conical frustum', group: 'Round solids', options: [HOPT], inputs: [{ k: 'R', label: 'Bottom radius R', kind: 'len' }, { k: 'r', label: 'Top radius r', kind: 'len' }].concat(HIN),
      note: 'A cone with its tip cut off by a plane parallel to the base. The slant height runs along the side.', formulas: [['Slant height', 's = \u221a((R \u2212 r)\u00b2 + h\u00b2)'], ['Total', '\u03c0(R\u00b2 + r\u00b2) + \u03c0(R + r)s'], ['Lateral', '\u03c0(R + r)s'], ['Bases', '\u03c0R\u00b2 and \u03c0r\u00b2']],
      check: function (v, o) { return o.hmode === 'slant' && !(v.s > Math.abs(v.R - v.r)) ? 'The slant height must be greater than the difference between the two radii.' : ''; },
      calc: function (v, o) { var R = v.R, r = v.r, s, h, st = []; if (o.hmode === 'slant') { s = v.s; h = Math.sqrt(s * s - (R - r) * (R - r)); st.push('Vertical height: h = \u221a(s\u00b2 \u2212 (R \u2212 r)\u00b2) = ' + f(h)); } else { h = v.h; s = Math.sqrt((R - r) * (R - r) + h * h); st.push('Slant height: s = \u221a((R \u2212 r)\u00b2 + h\u00b2) = \u221a((' + f(R) + ' \u2212 ' + f(r) + ')\u00b2 + ' + f(h) + '\u00b2) = ' + f(s)); }
        var lat = PI * (R + r) * s, bb = PI * R * R, bt = PI * r * r; st.push('Lateral: \u03c0(R + r)s = \u03c0 \u00d7 ' + f(R + r) + ' \u00d7 ' + f(s) + ' = ' + f(lat), 'Bottom base: \u03c0R\u00b2 = ' + f(bb) + ',  top base: \u03c0r\u00b2 = ' + f(bt), 'Total: ' + f(lat) + ' + ' + f(bb) + ' + ' + f(bt) + ' = ' + f(lat + bb + bt));
        return { parts: [P('curved', 'Curved (frustum) surface', lat, 1, '\u03c0(R + r)s'), P('base', 'Bottom circular base', bb, 1, '\u03c0R\u00b2'), P('base', 'Top circular base', bt, 1, '\u03c0r\u00b2')], lateral: lat, curved: lat, base: bb + bt, steps: st, derived: [['Slant height s', s], ['Vertical height h', h]] }; } },
    { id: 'capsule', name: 'Capsule', group: 'Round solids', inputs: [{ k: 'r', label: 'Radius r', kind: 'len' }, { k: 'h', label: 'Straight cylinder length h', kind: 'len' }],
      note: 'A cylinder of length h with a hemisphere on each end. The length h is the straight part only. There are no flat circular faces inside.', formulas: [['Total', '4\u03c0r\u00b2 + 2\u03c0rh'], ['Two hemispheres', '4\u03c0r\u00b2'], ['Cylinder part', '2\u03c0rh']],
      calc: function (v) { var r = v.r, h = v.h, e = 2 * PI * r * r, c = 2 * PI * r * h; return { parts: [P('curved', 'Hemispherical ends (2)', e, 2, '2\u03c0r\u00b2'), P('curved', 'Cylindrical section', c, 1, '2\u03c0rh')], curved: 2 * e + c, pi: 4 * r * r + 2 * r * h,
        steps: ['Two hemispherical ends: 4\u03c0r\u00b2 = 4\u03c0 \u00d7 ' + f(r) + '\u00b2 = ' + f(2 * e), 'Cylindrical section: 2\u03c0rh = 2\u03c0 \u00d7 ' + f(r) + ' \u00d7 ' + f(h) + ' = ' + f(c), 'Total: ' + f(2 * e) + ' + ' + f(c) + ' = ' + f(2 * e + c)], derived: [['Overall length', h + 2 * r]] }; } },
    { id: 'spherical-cap', name: 'Spherical cap', group: 'Round solids',
      options: [{ k: 'capmode', label: 'Known values', choices: [['Rh', 'Sphere radius R and cap height h'], ['ah', 'Base radius a and cap height h'], ['aR', 'Base radius a and sphere radius R']], def: 'Rh' }, { k: 'capsize', label: 'Cap size', choices: [['minor', 'Smaller cap (up to a hemisphere)'], ['major', 'Larger cap (more than a hemisphere)']], def: 'minor', show: { capmode: ['aR'] } }],
      inputs: [{ k: 'R', label: 'Sphere radius R', kind: 'len', show: { capmode: ['Rh', 'aR'] } }, { k: 'h', label: 'Cap height h', kind: 'len', show: { capmode: ['Rh', 'ah'] } }, { k: 'a', label: 'Base radius a', kind: 'len', show: { capmode: ['ah', 'aR'] } }],
      note: 'The curved area and the flat circular base are separate. The total includes the base. Any two of a, R and h fix the cap.', formulas: [['Curved', '2\u03c0Rh'], ['Base', '\u03c0a\u00b2, a\u00b2 = h(2R \u2212 h)'], ['Total (with base)', '2\u03c0Rh + \u03c0a\u00b2 = \u03c0(a\u00b2 + h\u00b2)'], ['Relation', 'R = (a\u00b2 + h\u00b2) / (2h)']],
      check: function (v, o) { if (o.capmode === 'Rh' && !(v.h < 2 * v.R)) return 'The cap height must be less than the sphere diameter 2R.'; if (o.capmode === 'aR' && !(v.a <= v.R)) return 'The base radius cannot be larger than the sphere radius.'; return ''; },
      calc: function (v, o) { var R, h, a, st = []; if (o.capmode === 'ah') { a = v.a; h = v.h; R = (a * a + h * h) / (2 * h); st.push('Sphere radius: R = (a\u00b2 + h\u00b2) / (2h) = (' + f(a) + '\u00b2 + ' + f(h) + '\u00b2) / (2 \u00d7 ' + f(h) + ') = ' + f(R)); }
        else if (o.capmode === 'aR') { a = v.a; R = v.R; var d = Math.sqrt(Math.max(0, R * R - a * a)); h = o.capsize === 'major' ? R + d : R - d; st.push('Cap height: h = R ' + (o.capsize === 'major' ? '+' : '\u2212') + ' \u221a(R\u00b2 \u2212 a\u00b2) = ' + f(R) + (o.capsize === 'major' ? ' + ' : ' \u2212 ') + f(d) + ' = ' + f(h)); }
        else { R = v.R; h = v.h; a = Math.sqrt(h * (2 * R - h)); st.push('Base radius: a = \u221a(h(2R \u2212 h)) = \u221a(' + f(h) + ' \u00d7 ' + f(2 * R - h) + ') = ' + f(a)); }
        var c = 2 * PI * R * h, b = PI * a * a; st.push('Curved: 2\u03c0Rh = 2\u03c0 \u00d7 ' + f(R) + ' \u00d7 ' + f(h) + ' = ' + f(c), 'Base: \u03c0a\u00b2 = ' + f(b), 'Total: ' + f(c) + ' + ' + f(b) + ' = ' + f(c + b));
        return { parts: [P('curved', 'Curved (spherical) surface', c, 1, '2\u03c0Rh'), P('base', 'Flat circular base', b, 1, '\u03c0a\u00b2')], lateral: c, curved: c, base: b, steps: st, derived: [['Sphere radius R', R], ['Cap height h', h], ['Base radius a', a]], dims: { R: R, h: h, a: a } }; } },
    { id: 'torus', name: 'Torus', group: 'Round solids', inputs: [{ k: 'R', label: 'Major radius R (centre of tube to centre of ring)', kind: 'len' }, { k: 'r', label: 'Minor radius r (tube)', kind: 'len' }],
      note: 'A ring torus needs R greater than r. A torus has one curved surface and no bases.', formulas: [['Total (curved)', '4\u03c0\u00b2Rr']],
      check: function (v) { return v.R > v.r ? '' : 'For a ring torus the major radius R must be greater than the minor radius r.'; },
      calc: function (v) { var A = 4 * PI * PI * v.R * v.r; return { parts: [P('curved', 'Toroidal surface', A, 1, '4\u03c0\u00b2Rr')], curved: A, steps: ['Total: 4\u03c0\u00b2Rr = 4\u03c0\u00b2 \u00d7 ' + f(v.R) + ' \u00d7 ' + f(v.r) + ' = ' + f(A)] }; } },
    { id: 'ellipsoid', name: 'Ellipsoid', group: 'Round solids',
      options: [{ k: 'method', label: 'Method', choices: [['exact', 'Exact (elliptic integral)'], ['numeric', 'Numerical integration'], ['thomsen', 'Knud Thomsen approximation']], def: 'exact' }],
      inputs: [{ k: 'a', label: 'Semi-axis a', kind: 'len' }, { k: 'b', label: 'Semi-axis b', kind: 'len' }, { k: 'c', label: 'Semi-axis c', kind: 'len' }],
      note: 'There is no elementary formula for a general ellipsoid. The exact method uses Carlson\u2019s elliptic integral R_G. The Thomsen formula (p = 1.6075) is an approximation with a relative error of at most about 1.06%.', formulas: [['Exact', 'S = 4\u03c0abc \u00b7 R_G(a\u207b\u00b2, b\u207b\u00b2, c\u207b\u00b2)'], ['Thomsen', 'S \u2248 4\u03c0 ((a\u1d56b\u1d56 + a\u1d56c\u1d56 + b\u1d56c\u1d56) / 3)^(1/p), p = 1.6075'], ['Sphere check', 'a = b = c = r gives 4\u03c0r\u00b2']],
      calc: function (v, o) { var a = v.a, b = v.b, c = v.c, ex = ellipsoidExact(a, b, c), nu = ellipsoidNumeric(a, b, c), th = ellipsoidThomsen(a, b, c), m = o.method || 'exact', A = m === 'numeric' ? nu : m === 'thomsen' ? th : ex, lbl = m === 'numeric' ? 'Numerical integration' : m === 'thomsen' ? 'Thomsen approximation' : 'Exact (Carlson R_G)';
        return { parts: [P('curved', 'Ellipsoidal surface, ' + lbl, A, 1, 'S')], curved: A, approximate: m === 'thomsen', method: m,
          compare: [['Exact (Carlson R_G)', ex, 0], ['Numerical integration', nu, (nu - ex) / ex], ['Thomsen approximation', th, (th - ex) / ex]],
          steps: ['Method: ' + lbl, 'Semi-axes: a = ' + f(a) + ', b = ' + f(b) + ', c = ' + f(c), 'Total: S = ' + f(A) + (m === 'thomsen' ? '  (an approximation; the exact value is ' + f(ex) + ')' : '')], notes: m === 'thomsen' ? ['The Thomsen formula is an approximation. Use the exact method when accuracy matters.'] : [] }; } },

    { id: 'square-pyramid', name: 'Square pyramid', group: 'Pyramids', options: [HOPT], inputs: [{ k: 'a', label: 'Base edge a', kind: 'len' }].concat(HIN),
      note: 'Right pyramid: the apex is directly above the centre of the square base. The lateral area uses the slant height of a triangular face.', formulas: [['Slant height', 's = \u221a(h\u00b2 + (a/2)\u00b2)'], ['Total', 'a\u00b2 + 2as'], ['Lateral', '2as'], ['Base', 'a\u00b2']],
      check: function (v, o) { return o.hmode === 'slant' && !(v.s > v.a / 2) ? 'The slant height must be greater than half the base edge.' : ''; },
      calc: function (v, o) { var a = v.a, s, h, st = []; if (o.hmode === 'slant') { s = v.s; h = Math.sqrt(s * s - a * a / 4); st.push('Vertical height: h = \u221a(s\u00b2 \u2212 (a/2)\u00b2) = ' + f(h)); } else { h = v.h; s = Math.sqrt(h * h + a * a / 4); st.push('Slant height: s = \u221a(h\u00b2 + (a/2)\u00b2) = \u221a(' + f(h) + '\u00b2 + ' + f(a / 2) + '\u00b2) = ' + f(s)); }
        var face = a * s / 2, b = a * a; st.push('Each triangular face: as/2 = ' + f(a) + ' \u00d7 ' + f(s) + ' / 2 = ' + f(face), 'Lateral: 2as = ' + f(4 * face), 'Total: a\u00b2 + 2as = ' + f(b) + ' + ' + f(4 * face) + ' = ' + f(b + 4 * face));
        return { parts: [P('lateral', 'Triangular faces (4)', face, 4, 'as/2'), P('base', 'Square base', b, 1, 'a\u00b2')], lateral: 4 * face, base: b, steps: st, derived: [['Slant height s', s], ['Vertical height h', h]] }; } },
    { id: 'regular-pyramid', name: 'Regular pyramid (n-sided base)', group: 'Pyramids', options: [HOPT], inputs: [{ k: 'n', label: 'Number of base sides n', kind: 'int' }, { k: 'a', label: 'Base edge a', kind: 'len' }].concat(HIN),
      note: 'Right pyramid on a regular n-gon base, n from 3 to ' + NMAX + '. The apex is above the centre of the base. The slant height is measured from the apex to the middle of a base edge.', formulas: [['Apothem', 'p = a / (2 tan(\u03c0/n))'], ['Slant height', 's = \u221a(h\u00b2 + p\u00b2)'], ['Total', 'B + nas/2'], ['Lateral', 'nas/2'], ['Base area', 'B = nap/2']],
      check: function (v, o) { var ap = regPoly(v.n, v.a).ap; return o.hmode === 'slant' && !(v.s > ap) ? 'The slant height must be greater than the base apothem (' + f(ap) + ').' : ''; },
      calc: function (v, o) { var n = v.n, a = v.a, g = regPoly(n, a), s, h, st = ['Base apothem: p = a / (2 tan(\u03c0/n)) = ' + f(g.ap)]; if (o.hmode === 'slant') { s = v.s; h = Math.sqrt(s * s - g.ap * g.ap); st.push('Vertical height: h = \u221a(s\u00b2 \u2212 p\u00b2) = ' + f(h)); } else { h = v.h; s = Math.sqrt(h * h + g.ap * g.ap); st.push('Slant height: s = \u221a(h\u00b2 + p\u00b2) = ' + f(s)); }
        var face = a * s / 2; st.push('Base area: B = nap/2 = ' + f(g.area), 'Lateral: nas/2 = ' + f(n) + ' \u00d7 ' + f(face) + ' = ' + f(n * face), 'Total: ' + f(g.area) + ' + ' + f(n * face) + ' = ' + f(g.area + n * face));
        return { parts: [P('lateral', 'Triangular faces (' + n + ')', face, n, 'as/2'), P('base', 'Regular ' + n + '-gon base', g.area, 1, 'B')], lateral: n * face, base: g.area, steps: st, derived: [['Slant height s', s], ['Vertical height h', h], ['Base apothem p', g.ap]] }; } },
    { id: 'triangular-pyramid', name: 'Triangular pyramid (tetrahedron, six edges)', group: 'Pyramids',
      inputs: [{ k: 'AB', label: 'Edge AB', kind: 'len' }, { k: 'AC', label: 'Edge AC', kind: 'len' }, { k: 'AD', label: 'Edge AD', kind: 'len' }, { k: 'BC', label: 'Edge BC', kind: 'len' }, { k: 'BD', label: 'Edge BD', kind: 'len' }, { k: 'CD', label: 'Edge CD', kind: 'len' }],
      note: 'Any tetrahedron from its six edge lengths. Each of the four faces is a triangle found with Heron\u2019s formula, so the area is the sum of four actual face areas. The six lengths must form a real solid.', formulas: [['Total', 'Sum of the four face areas'], ['Each face', 'A = \u221a(s(s\u2212a)(s\u2212b)(s\u2212c))']],
      check: function (v) { var fs = [['ABC', v.AB, v.AC, v.BC], ['ABD', v.AB, v.AD, v.BD], ['ACD', v.AC, v.AD, v.CD], ['BCD', v.BC, v.BD, v.CD]], i; for (i = 0; i < 4; i++) if (!triangleOk(fs[i][1], fs[i][2], fs[i][3])) return 'Face ' + fs[i][0] + ' is not a triangle: each side must be shorter than the other two added together.'; return cayleyMenger(v.AB, v.AC, v.AD, v.BC, v.BD, v.CD) > 1e-9 * Math.pow(Math.max(v.AB, v.AC, v.AD, v.BC, v.BD, v.CD), 6) ? '' : 'These six edge lengths cannot make a solid tetrahedron (the four points would lie in one plane or cannot be joined).'; },
      calc: function (v) { var fa = [['ABC', heron(v.AB, v.AC, v.BC)], ['ABD', heron(v.AB, v.AD, v.BD)], ['ACD', heron(v.AC, v.AD, v.CD)], ['BCD', heron(v.BC, v.BD, v.CD)]], t = 0; fa.forEach(function (x) { t += x[1]; });
        return { parts: fa.map(function (x) { return P('face', 'Face ' + x[0], x[1], 1, 'Heron'); }), faceTotal: t, steps: fa.map(function (x) { return 'Face ' + x[0] + ' (Heron): ' + f(x[1]); }).concat(['Total: ' + fa.map(function (x) { return f(x[1]); }).join(' + ') + ' = ' + f(t)]),
          derived: [['Volume (for reference)', Math.sqrt(cayleyMenger(v.AB, v.AC, v.AD, v.BC, v.BD, v.CD) / 288), 'vol']] }; } },

    { id: 'regular-tetrahedron', name: 'Regular tetrahedron', group: 'Regular polyhedra', inputs: [{ k: 'a', label: 'Edge length a', kind: 'len' }],
      note: 'Four equilateral triangles. Every face is the same, so there is no base or lateral split.', formulas: [['Total', '\u221a3 a\u00b2'], ['Each face', '(\u221a3/4) a\u00b2']], calc: function (v) { return plat(4, v.a, '\u221a3 a\u00b2'); } },
    { id: 'regular-octahedron', name: 'Regular octahedron', group: 'Regular polyhedra', inputs: [{ k: 'a', label: 'Edge length a', kind: 'len' }],
      note: 'Eight equilateral triangles.', formulas: [['Total', '2\u221a3 a\u00b2'], ['Each face', '(\u221a3/4) a\u00b2']], calc: function (v) { return plat(8, v.a, '2\u221a3 a\u00b2'); } },
    { id: 'regular-icosahedron', name: 'Regular icosahedron', group: 'Regular polyhedra', inputs: [{ k: 'a', label: 'Edge length a', kind: 'len' }],
      note: 'Twenty equilateral triangles.', formulas: [['Total', '5\u221a3 a\u00b2'], ['Each face', '(\u221a3/4) a\u00b2']], calc: function (v) { return plat(20, v.a, '5\u221a3 a\u00b2'); } },
    { id: 'regular-dodecahedron', name: 'Regular dodecahedron', group: 'Regular polyhedra', inputs: [{ k: 'a', label: 'Edge length a', kind: 'len' }],
      note: 'Twelve regular pentagons.', formulas: [['Total', '3\u221a(25 + 10\u221a5) a\u00b2'], ['Each face', '(1/4)\u221a(25 + 10\u221a5) a\u00b2']], calc: function (v) { return plat(12, v.a, '3\u221a(25 + 10\u221a5) a\u00b2'); } },

    { id: 'hollow-cylinder', name: 'Hollow cylinder (pipe or tube)', group: 'Hollow solids', inputs: [{ k: 'R', label: 'Outer radius R', kind: 'len' }, { k: 'r', label: 'Inner radius r', kind: 'len' }, { k: 'L', label: 'Length L', kind: 'len' }],
      note: 'The total is the whole boundary of the wall material: outside, bore and the two ring-shaped ends. Coating only the outside needs the external area alone. The hollow solids mode covers more hollow shapes.', formulas: [['Outer curved', '2\u03c0RL'], ['Inner curved (bore)', '2\u03c0rL'], ['Two ring ends', '2\u03c0(R\u00b2 \u2212 r\u00b2)'], ['Total boundary', '2\u03c0RL + 2\u03c0rL + 2\u03c0(R\u00b2 \u2212 r\u00b2)']],
      check: function (v) { return v.R > v.r ? '' : 'The outer radius R must be greater than the inner radius r.'; },
      calc: function (v) { var R = v.R, r = v.r, L = v.L, o = 2 * PI * R * L, i = 2 * PI * r * L, e = PI * (R * R - r * r); return { parts: [P('external', 'Outer curved surface', o, 1, '2\u03c0RL'), P('internal', 'Inner curved surface (bore)', i, 1, '2\u03c0rL'), P('end', 'Ring-shaped ends (2)', e, 2, '\u03c0(R\u00b2 \u2212 r\u00b2)')], internal: i, external: o, ends: 2 * e, pi: 2 * R * L + 2 * r * L + 2 * (R * R - r * r),
        steps: ['Outer curved: 2\u03c0RL = 2\u03c0 \u00d7 ' + f(R) + ' \u00d7 ' + f(L) + ' = ' + f(o), 'Inner curved: 2\u03c0rL = 2\u03c0 \u00d7 ' + f(r) + ' \u00d7 ' + f(L) + ' = ' + f(i), 'Each ring end: \u03c0(R\u00b2 \u2212 r\u00b2) = ' + f(e), 'Total boundary: ' + f(o) + ' + ' + f(i) + ' + ' + f(2 * e) + ' = ' + f(o + i + 2 * e)], derived: [['Wall thickness', R - r]] }; } }
  ];

  function prismN(n, v) { var g = regPoly(n, v.a), a = v.a, h = v.h, lat = n * a * h; return { parts: [P('base', 'Regular ' + n + '-gon base and top (2 faces)', g.area, 2, 'B'), P('lateral', 'Rectangular side faces (' + n + ')', a * h, n, 'ah')], lateral: lat, base: 2 * g.area,
    steps: ['Base apothem: a / (2 tan(\u03c0/n)) = ' + f(g.ap), 'Base area: B = nap/2 = ' + f(g.area), 'Lateral: nah = ' + f(n) + ' \u00d7 ' + f(a) + ' \u00d7 ' + f(h) + ' = ' + f(lat), 'Total: 2B + nah = ' + f(2 * g.area) + ' + ' + f(lat) + ' = ' + f(2 * g.area + lat)] }; }
  function plat(faces, a, expr) {
    var one = faces === 12 ? 0.25 * Math.sqrt(25 + 10 * Math.sqrt(5)) * a * a : SQRT3 / 4 * a * a, t = one * faces;
    return { parts: [P('face', faces + ' identical faces', one, faces, faces === 12 ? '(1/4)\u221a(25 + 10\u221a5) a\u00b2' : '(\u221a3/4) a\u00b2')], faceTotal: t, steps: ['Each face: ' + f(one), 'Total: ' + faces + ' \u00d7 ' + f(one) + ' = ' + f(t) + '   (' + expr + ')'] };
  }

  var BY_ID = {}; SHAPES.forEach(function (s) { BY_ID[s.id] = s; if (!s.options) s.options = []; });

  /* ---------- compute ---------- */
  function visible(item, o) { if (!item.show) return true; return Object.keys(item.show).every(function (k) { return item.show[k].indexOf(o[k]) >= 0; }); }
  function defaults(id) { var s = BY_ID[id], o = {}; (s ? s.options : []).forEach(function (op) { o[op.k] = op.def; }); return o; }
  function labelOf(inp) { return inp.label.replace(/ \(.*\)$/, ''); }

  /* compute(id, values, opts): values {key: string|number}; opts {units:{key:'cm'}, unit:'cm' (all fields), outUnit:'auto'|'m2'..., decimals, options:{...}} */
  function compute(id, values, opts) {
    opts = opts || {}; var s = BY_ID[id], i, k, inp, o, raw = {}, v = {}, uni = {}, firstUnit, work, wf, units = opts.units || {}, errs = [];
    if (!s) return { ok: false, error: 'Unknown solid.' };
    o = defaults(id); Object.keys(opts.options || {}).forEach(function (key) { var op = s.options.filter(function (p) { return p.k === key; })[0]; if (op && op.choices.some(function (c) { return c[0] === opts.options[key]; })) o[key] = opts.options[key]; });
    var shown = s.inputs.filter(function (p) { return visible(p, o); });
    for (i = 0; i < shown.length; i++) {
      inp = shown[i]; k = inp.k; var x = parse(values ? values[k] : ''), name = labelOf(inp);
      if (values == null || values[k] === undefined || String(values[k]).trim() === '') { errs.push(name + ' is required.'); continue; }
      if (!isFinite(x)) { errs.push(name + ' must be a number.'); continue; }
      if (x <= 0) { errs.push(name + ' must be greater than 0.'); continue; }
      if (inp.kind === 'int') { if (x !== Math.floor(x) || x < NMIN || x > NMAX) { errs.push(name + ' must be a whole number from ' + NMIN + ' to ' + NMAX + '.'); continue; } v[k] = x; raw[k] = x; continue; }
      raw[k] = x; var u = units[k] || opts.unit || 'cm'; if (!LEN[u]) { errs.push('Unknown unit for ' + name + '.'); continue; } uni[k] = u;
    }
    if (errs.length) return { ok: false, error: errs[0], errors: errs };
    var lens = shown.filter(function (p) { return p.kind === 'len'; }); firstUnit = lens.length ? uni[lens[0].k] : (opts.unit || 'cm'); work = firstUnit; wf = LEN[work];
    for (i = 0; i < lens.length; i++) { k = lens[i].k; v[k] = raw[k] * LEN[uni[k]] / wf; if (!(v[k] >= 1e-12 && v[k] <= 1e12)) return { ok: false, error: labelOf(lens[i]) + ' is outside the supported range (1e-12 to 1e12 in the working unit).' }; }
    shown.forEach(function (p) { if (p.kind === 'int') v[p.k] = raw[p.k]; });
    if (s.check) { var msg = s.check(v, o); if (msg) return { ok: false, error: msg }; }
    var r = s.calc(v, o), total = 0; r.parts.forEach(function (p) { total += p.area; });
    if (!isFinite(total) || !(total > 0)) return { ok: false, error: 'The result is outside the range this calculator can represent. Check the dimensions.' };
    var outKey = opts.outUnit && opts.outUnit !== 'auto' && AREA[opts.outUnit] ? opts.outUnit : SQ[work], toOut = (wf * wf) / AREA[outKey];
    var res = { ok: true, id: id, name: s.name, work: work, workArea: SQ[work], outUnit: outKey, outSym: AREA_SYM[outKey], options: o, dims: v, notes: (r.notes || []).slice(), approximate: !!r.approximate };
    res.totalWork = total; res.total = total * toOut;
    var nb = r.parts.filter(function (p) { return p.key === 'base'; }).reduce(function (a, p) { return a + p.count; }, 0), V = { total: total * toOut }, rows = [['total', 'Total surface area', V.total]];
    ['lateral', 'curved', 'base', 'external', 'internal', 'ends'].forEach(function (key) { if (r[key] !== undefined) V[key] = r[key] * toOut; });
    if (V.lateral !== undefined && V.curved !== undefined && Math.abs(V.lateral - V.curved) <= 1e-12 * V.lateral) rows.push(['lateral', 'Curved (lateral) surface area', V.lateral]); /* one surface, two names: shown once */
    else { if (V.lateral !== undefined) rows.push(['lateral', 'Lateral surface area', V.lateral]); if (V.curved !== undefined) rows.push(['curved', 'Curved surface area', V.curved]); }
    if (V.base !== undefined) rows.push(['base', nb > 1 ? 'Base area (all bases)' : 'Base area', V.base]);
    if (V.external !== undefined) rows.push(['external', 'External (outer) surface', V.external]);
    if (V.internal !== undefined) rows.push(['internal', 'Internal (bore) surface', V.internal]);
    if (V.ends !== undefined) rows.push(['ends', 'End faces (both rings)', V.ends]);
    if (r.faceTotal !== undefined) V.faces = r.faceTotal * toOut;
    res.rows = rows; res.values = V;
    res.parts = r.parts.map(function (p) { return { key: p.key, label: p.label, each: p.each * toOut, count: p.count, area: p.area * toOut, expr: p.expr }; });
    res.steps = r.steps; res.derived = (r.derived || []).map(function (d) { return [d[0], d[1], d[2] === 'vol' ? 'vol' : 'len']; }); res.compare = r.compare ? r.compare.map(function (c) { return [c[0], c[1] * toOut, c[2]]; }) : null;
    res.pi = (r.pi !== undefined && outKey === SQ[work]) ? r.pi : null; res.shape = s; res.rawDims = r.dims || null; res.workFactor = wf;
    return res;
  }

  /* ---------- wireframe meshes (true proportions, centred, in the working unit) ---------- */
  function ring(n, rx, rz, y, ph) { var p = [], i; ph = ph || 0; for (i = 0; i < n; i++) p.push([rx * Math.cos(2 * PI * (i + ph) / n), y, rz * Math.sin(2 * PI * (i + ph) / n)]); return p; }
  function build() { var M = { v: [], e: [] }; M.add = function (p) { M.v.push(p); return M.v.length - 1; }; M.edge = function (a, b) { M.e.push([a, b]); }; M.loop = function (idx) { for (var i = 0; i < idx.length; i++) M.edge(idx[i], idx[(i + 1) % idx.length]); }; return M; }
  function ringIdx(M, pts) { return pts.map(function (p) { return M.add(p); }); }
  function mesh(id, res) {
    var d = res.dims, M = build(), i, N = 36, A, B, C, t, q;
    function polyPrism(n, a, h) { var R = a / (2 * Math.sin(PI / n)), lo = ringIdx(M, ring(n, R, R, -h / 2, 0.5)), hi = ringIdx(M, ring(n, R, R, h / 2, 0.5)); M.loop(lo); M.loop(hi); for (i = 0; i < n; i++) M.edge(lo[i], hi[i]); }
    function polyPyr(n, a, h) { var R = a / (2 * Math.sin(PI / n)), lo = ringIdx(M, ring(n, R, R, -h / 2, 0.5)), ap = M.add([0, h / 2, 0]); M.loop(lo); for (i = 0; i < n; i++) M.edge(lo[i], ap); }
    function sphereLines(r, a, b, c, fromLat, toLat, rings, mer) { var lat, lon, idx, prev; for (lat = 0; lat < rings; lat++) { var th = fromLat + (toLat - fromLat) * (lat + 0.5) / rings; idx = ringIdx(M, ring(N, a * Math.sin(th), c * Math.sin(th), b * Math.cos(th))); M.loop(idx); }
      for (lon = 0; lon < mer; lon++) { var ph = 2 * PI * lon / mer, pts = [], steps = 24, j; for (j = 0; j <= steps; j++) { var th2 = fromLat + (toLat - fromLat) * j / steps; pts.push([a * Math.sin(th2) * Math.cos(ph), b * Math.cos(th2), c * Math.sin(th2) * Math.sin(ph)]); } prev = null; pts.forEach(function (p) { var k = M.add(p); if (prev !== null) M.edge(prev, k); prev = k; }); } }
    switch (id) {
      case 'cube': d = { l: d.a, w: d.a, h: d.a };
      /* falls through */
      case 'rectangular-prism': { var hl = d.l / 2, hw = d.w / 2, hh = d.h / 2, c8 = []; [-1, 1].forEach(function (y) { [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(function (xz) { c8.push(M.add([xz[0] * hl, y * hh, xz[1] * hw])); }); }); M.loop(c8.slice(0, 4)); M.loop(c8.slice(4)); for (i = 0; i < 4; i++) M.edge(c8[i], c8[i + 4]); break; }
      case 'triangular-prism': { A = [0, 0]; B = [d.c, 0]; var cx = (d.b * d.b + d.c * d.c - d.a * d.a) / (2 * d.c), cy = Math.sqrt(Math.max(0, d.b * d.b - cx * cx)); C = [cx, cy]; var tri = [A, B, C], lo2 = [], hi2 = []; tri.forEach(function (p) { lo2.push(M.add([p[0], p[1], -d.L / 2])); hi2.push(M.add([p[0], p[1], d.L / 2])); }); M.loop(lo2); M.loop(hi2); for (i = 0; i < 3; i++) M.edge(lo2[i], hi2[i]); break; }
      case 'pentagonal-prism': polyPrism(5, d.a, d.h); break;
      case 'hexagonal-prism': polyPrism(6, d.a, d.h); break;
      case 'regular-prism': polyPrism(d.n, d.a, d.h); break;
      case 'sphere': sphereLines(d.r, d.r, d.r, d.r, 0, PI, 7, 10); break;
      case 'hemisphere': sphereLines(d.r, d.r, d.r, d.r, 0, PI / 2, 4, 10); M.loop(ringIdx(M, ring(N, d.r, d.r, 0))); break;
      case 'cylinder': M.loop(ringIdx(M, ring(N, d.r, d.r, -d.h / 2))); M.loop(ringIdx(M, ring(N, d.r, d.r, d.h / 2))); for (i = 0; i < 12; i++) { var an = 2 * PI * i / 12; M.edge(M.add([d.r * Math.cos(an), -d.h / 2, d.r * Math.sin(an)]), M.add([d.r * Math.cos(an), d.h / 2, d.r * Math.sin(an)])); } break;
      case 'cone': { var hh2 = res.derived[1][1]; M.loop(ringIdx(M, ring(N, d.r, d.r, -hh2 / 2))); var ap = M.add([0, hh2 / 2, 0]); for (i = 0; i < 12; i++) { var an2 = 2 * PI * i / 12; M.edge(M.add([d.r * Math.cos(an2), -hh2 / 2, d.r * Math.sin(an2)]), ap); } break; }
      case 'conical-frustum': { var hf = res.derived[1][1]; M.loop(ringIdx(M, ring(N, d.R, d.R, -hf / 2))); M.loop(ringIdx(M, ring(N, d.r, d.r, hf / 2))); for (i = 0; i < 12; i++) { var an3 = 2 * PI * i / 12; M.edge(M.add([d.R * Math.cos(an3), -hf / 2, d.R * Math.sin(an3)]), M.add([d.r * Math.cos(an3), hf / 2, d.r * Math.sin(an3)])); } break; }
      case 'capsule': { var r = d.r, h = d.h; M.loop(ringIdx(M, ring(N, r, r, -h / 2))); M.loop(ringIdx(M, ring(N, r, r, h / 2)));
        for (i = 0; i < 10; i++) { var an4 = 2 * PI * i / 10, col = [], j, th4, prev = null, steps = 10;
          for (j = 0; j <= steps; j++) { th4 = (PI / 2) * j / steps; col.push([r * Math.cos(th4) * Math.cos(an4), h / 2 + r * Math.sin(th4), r * Math.cos(th4) * Math.sin(an4)]); } /* top cap from the rim to the pole */
          col.reverse(); for (j = 0; j <= steps; j++) { th4 = (PI / 2) * j / steps; col.push([r * Math.cos(th4) * Math.cos(an4), -h / 2 - r * Math.sin(th4), r * Math.cos(th4) * Math.sin(an4)]); } /* pole to pole through both rims */
          col.forEach(function (p) { var k = M.add(p); if (prev !== null) M.edge(prev, k); prev = k; }); } break; }
      case 'spherical-cap': { var Rr = res.rawDims.R, hc = res.rawDims.h, th0 = Math.acos((Rr - hc) / Rr); sphereLines(Rr, Rr, Rr, Rr, 0, th0, 3, 10); M.loop(ringIdx(M, ring(N, Rr * Math.sin(th0), Rr * Math.sin(th0), Rr * Math.cos(th0)))); break; }
      case 'torus': { var rings = 14, tub = 12, Rm = d.R, rm = d.r, jj, a1; for (i = 0; i < rings; i++) { a1 = 2 * PI * i / rings; var pts = [], idx2; for (jj = 0; jj < 18; jj++) { var b1 = 2 * PI * jj / 18; pts.push([(Rm + rm * Math.cos(b1)) * Math.cos(a1), rm * Math.sin(b1), (Rm + rm * Math.cos(b1)) * Math.sin(a1)]); } M.loop(ringIdx(M, pts)); } for (jj = 0; jj < tub; jj++) { var b2 = 2 * PI * jj / tub, pts2 = []; for (i = 0; i < 48; i++) { a1 = 2 * PI * i / 48; pts2.push([(Rm + rm * Math.cos(b2)) * Math.cos(a1), rm * Math.sin(b2), (Rm + rm * Math.cos(b2)) * Math.sin(a1)]); } M.loop(ringIdx(M, pts2)); } break; }
      case 'ellipsoid': { sphereLines(1, d.a, d.c, d.b, 0, PI, 7, 10); break; } /* x = a, y(up) = c, z = b */
      case 'square-pyramid': polyPyr(4, d.a, res.derived[1][1]); break;
      case 'regular-pyramid': polyPyr(d.n, d.a, res.derived[1][1]); break;
      case 'triangular-pyramid': { var ab = d.AB, ac = d.AC, ad = d.AD, bc = d.BC, bd = d.BD, cd = d.CD, px = (ab * ab + ac * ac - bc * bc) / (2 * ab), py = Math.sqrt(Math.max(0, ac * ac - px * px)),
        dx = (ab * ab + ad * ad - bd * bd) / (2 * ab), dy = (ad * ad - cd * cd + ac * ac - 2 * dx * px) / (2 * py), dz = Math.sqrt(Math.max(0, ad * ad - dx * dx - dy * dy)),
        iA = M.add([0, 0, 0]), iB = M.add([ab, 0, 0]), iC = M.add([px, py, 0]), iD = M.add([dx, dy, dz]); M.edge(iA, iB); M.edge(iA, iC); M.edge(iA, iD); M.edge(iB, iC); M.edge(iB, iD); M.edge(iC, iD); break; }
      case 'regular-tetrahedron': { var vs = [[1, 1, 1], [1, -1, -1], [-1, 1, -1], [-1, -1, 1]]; vs.forEach(function (p) { M.add(p); }); polyEdges(M); break; }
      case 'regular-octahedron': { [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]].forEach(function (p) { M.add(p); }); polyEdges(M); break; }
      case 'regular-icosahedron': { var ph = (1 + Math.sqrt(5)) / 2; [[0, 1, ph], [0, -1, ph], [0, 1, -ph], [0, -1, -ph], [1, ph, 0], [-1, ph, 0], [1, -ph, 0], [-1, -ph, 0], [ph, 0, 1], [-ph, 0, 1], [ph, 0, -1], [-ph, 0, -1]].forEach(function (p) { M.add(p); }); polyEdges(M); break; }
      case 'regular-dodecahedron': { var g = (1 + Math.sqrt(5)) / 2, ig = 1 / g, pts3 = []; [-1, 1].forEach(function (x) { [-1, 1].forEach(function (y) { [-1, 1].forEach(function (z) { pts3.push([x, y, z]); }); }); }); [-1, 1].forEach(function (y) { [-1, 1].forEach(function (z) { pts3.push([0, y * ig, z * g]); pts3.push([y * ig, z * g, 0]); pts3.push([z * g, 0, y * ig]); }); }); pts3.forEach(function (p) { M.add(p); }); polyEdges(M); break; }
      case 'hollow-cylinder': { var Lh = d.L / 2; [d.R, d.r].forEach(function (rad) { M.loop(ringIdx(M, ring(N, rad, rad, -Lh))); M.loop(ringIdx(M, ring(N, rad, rad, Lh))); for (i = 0; i < 8; i++) { var an5 = 2 * PI * i / 8; M.edge(M.add([rad * Math.cos(an5), -Lh, rad * Math.sin(an5)]), M.add([rad * Math.cos(an5), Lh, rad * Math.sin(an5)])); } }); break; }
    }
    if (['regular-tetrahedron', 'regular-octahedron', 'regular-icosahedron', 'regular-dodecahedron'].indexOf(id) >= 0) { var sc = d.a / edgeLen(M); M.v = M.v.map(function (p) { return [p[0] * sc, p[1] * sc, p[2] * sc]; }); }
    /* centre on the bounding box */
    var mn = [1e300, 1e300, 1e300], mx = [-1e300, -1e300, -1e300]; M.v.forEach(function (p) { for (var k2 = 0; k2 < 3; k2++) { if (p[k2] < mn[k2]) mn[k2] = p[k2]; if (p[k2] > mx[k2]) mx[k2] = p[k2]; } });
    var ctr = [(mn[0] + mx[0]) / 2, (mn[1] + mx[1]) / 2, (mn[2] + mx[2]) / 2]; M.v = M.v.map(function (p) { return [p[0] - ctr[0], p[1] - ctr[1], p[2] - ctr[2]]; });
    M.size = [mx[0] - mn[0], mx[1] - mn[1], mx[2] - mn[2]]; return M;
  }
  function dist(p, q) { return Math.sqrt((p[0] - q[0]) * (p[0] - q[0]) + (p[1] - q[1]) * (p[1] - q[1]) + (p[2] - q[2]) * (p[2] - q[2])); }
  function edgeLen(M) { var m = 1e300, i, j; for (i = 0; i < M.v.length; i++) for (j = i + 1; j < M.v.length; j++) { var x = dist(M.v[i], M.v[j]); if (x < m) m = x; } return m; }
  function polyEdges(M) { var m = edgeLen(M), i, j; for (i = 0; i < M.v.length; i++) for (j = i + 1; j < M.v.length; j++) if (Math.abs(dist(M.v[i], M.v[j]) - m) < 1e-9 * m) M.edge(i, j); }

  var GROUPS = ['Boxes and prisms', 'Round solids', 'Pyramids', 'Regular polyhedra', 'Hollow solids'];
  return { SHAPES: SHAPES, BY_ID: BY_ID, GROUPS: GROUPS, LEN: LEN, LEN_NAMES: LEN_NAMES, LEN_SYM: LEN_SYM, AREA: AREA, AREA_SYM: AREA_SYM, AREA_NAMES: AREA_NAMES, SQ: SQ, compute: compute, defaults: defaults, visible: visible, mesh: mesh, parse: parse, fmt: fmt, fixed: fixed,
    ellipsoidExact: ellipsoidExact, ellipsoidNumeric: ellipsoidNumeric, ellipsoidThomsen: ellipsoidThomsen, heron: heron, cayleyMenger: cayleyMenger, NMIN: NMIN, NMAX: NMAX };
});
