/* Transverse Mercator / UTM on the WGS84 ellipsoid with Kruger's 6th-order n-series (Karney, "Transverse Mercator with an accuracy of a few nanometers",
   J. Geodesy 85 (2011)), valid within a few thousand km of the central meridian. Pure double arithmetic; used by tools/eng_engine.js and verified in
   tests/eng_test.js against: the exact meridian arc length on the central meridian (mpmath quadrature), the classical USGS/Snyder series within +-3 degrees,
   forward/inverse round trips, and finite-difference scale factor and meridian convergence. */
(function (root) {
  'use strict';
  var PI = Math.PI, D2R = PI / 180, R2D = 180 / PI, WA = 6378137, WF = 1 / 298.257223563, K0 = 0.9996, FE = 500000;
  var n = WF / (2 - WF), e2 = WF * (2 - WF), e = Math.sqrt(e2), n2 = n * n, n3 = n2 * n, n4 = n3 * n, n5 = n4 * n, n6 = n5 * n;
  var AR = WA / (1 + n) * (1 + n2 / 4 + n4 / 64 + n6 / 256);
  var ALPHA = [0, n / 2 - 2 * n2 / 3 + 5 * n3 / 16 + 41 * n4 / 180 - 127 * n5 / 288 + 7891 * n6 / 37800,
    13 * n2 / 48 - 3 * n3 / 5 + 557 * n4 / 1440 + 281 * n5 / 630 - 1983433 * n6 / 1935360,
    61 * n3 / 240 - 103 * n4 / 140 + 15061 * n5 / 26880 + 167603 * n6 / 181440,
    49561 * n4 / 161280 - 179 * n5 / 168 + 6601661 * n6 / 7257600,
    34729 * n5 / 80640 - 3418889 * n6 / 1995840,
    212378941 * n6 / 319334400];
  var BETA = [0, n / 2 - 2 * n2 / 3 + 37 * n3 / 96 - n4 / 360 - 81 * n5 / 512 + 96199 * n6 / 604800,
    n2 / 48 + n3 / 15 - 437 * n4 / 1440 + 46 * n5 / 105 - 1118711 * n6 / 3870720,
    17 * n3 / 480 - 37 * n4 / 840 - 209 * n5 / 4480 + 5569 * n6 / 90720,
    4397 * n4 / 161280 - 11 * n5 / 504 - 830251 * n6 / 7257600,
    4583 * n5 / 161280 - 108847 * n6 / 3991680,
    20648693 * n6 / 638668800];
  var wrap = function (x) { var y = x % (2 * PI); if (y > PI) y -= 2 * PI; else if (y <= -PI) y += 2 * PI; return y; };
  var asinh = Math.asinh, sinh = Math.sinh, cosh = Math.cosh, atanh = Math.atanh;
  function forward(lat, lon, lon0) {
    var phi = lat * D2R, lam = wrap((lon - lon0) * D2R), tau = Math.tan(phi), sig = sinh(e * atanh(e * tau / Math.sqrt(1 + tau * tau))), taup = tau * Math.sqrt(1 + sig * sig) - sig * Math.sqrt(1 + tau * tau);
    var xip = Math.atan2(taup, Math.cos(lam)), etap = asinh(Math.sin(lam) / Math.sqrt(taup * taup + Math.cos(lam) * Math.cos(lam))), xi = xip, eta = etap, p = 1, q = 0;
    for (var j = 1; j <= 6; j++) { var s2 = Math.sin(2 * j * xip), c2 = Math.cos(2 * j * xip), sh = sinh(2 * j * etap), ch = cosh(2 * j * etap); xi += ALPHA[j] * s2 * ch; eta += ALPHA[j] * c2 * sh; p += 2 * j * ALPHA[j] * c2 * ch; q += 2 * j * ALPHA[j] * s2 * sh; }
    var gp = Math.atan(taup * Math.tan(lam) / Math.sqrt(1 + taup * taup)), gpp = Math.atan2(q, p), sp = Math.sin(phi);
    var kp = Math.sqrt(1 - e2 * sp * sp) * Math.sqrt(1 + tau * tau) / Math.sqrt(taup * taup + Math.cos(lam) * Math.cos(lam)), kpp = AR / WA * Math.sqrt(p * p + q * q);
    return { x: K0 * AR * eta, y: K0 * AR * xi, gamma: (gp + gpp) * R2D, k: K0 * kp * kpp };
  }
  function inverse(x, y, lon0) {
    var xi = y / (K0 * AR), eta = x / (K0 * AR), xip = xi, etap = eta;
    for (var j = 1; j <= 6; j++) { xip -= BETA[j] * Math.sin(2 * j * xi) * cosh(2 * j * eta); etap -= BETA[j] * Math.cos(2 * j * xi) * sinh(2 * j * eta); }
    var taup = Math.sin(xip) / Math.sqrt(sinh(etap) * sinh(etap) + Math.cos(xip) * Math.cos(xip)), lam = Math.atan2(sinh(etap), Math.cos(xip)), tau = taup;
    for (var it = 0; it < 10; it++) {
      var s = sinh(e * atanh(e * tau / Math.sqrt(1 + tau * tau))), tp = tau * Math.sqrt(1 + s * s) - s * Math.sqrt(1 + tau * tau), dtp = (1 - e2) * Math.sqrt(1 + tp * tp) * Math.sqrt(1 + tau * tau) / (1 + (1 - e2) * tau * tau), d = (taup - tp) / dtp;
      tau += d; if (Math.abs(d) < 1e-15 * Math.max(1, Math.abs(tau))) break;
    }
    return { lat: Math.atan(tau) * R2D, lon: lon0 + lam * R2D };
  }
  var api = { forward: forward, inverse: inverse, WA: WA, WF: WF, K0: K0, FE: FE, ALPHA: ALPHA, BETA: BETA, AR: AR };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.UTMCore = api;
})(typeof window !== 'undefined' ? window : this);
