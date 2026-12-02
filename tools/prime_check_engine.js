/* Elecmetric Prime Number Checker: exact engine, tools/prime_check_engine.js.
   One whole number up to 10^18 in size (BigInt, no rounding). Answers: prime, composite, or neither (0, 1, negatives), with the reason.
   Method: Miller-Rabin (deterministic for n < 3.3e24, from tools/prime_factor_engine.js) decides; the answer is then proved a second way.
   A composite number is shown as p x q with its smallest prime factor, and its prime factorisation. A prime is confirmed by trial division
   up to its square root when it is at most 10^12, and by the first 1,000 primes plus a full Miller-Rabin run above that.
   Also gives the previous and next prime, the prime gap, twin-prime status and quick divisibility tests (2, 3, 5, 7, 11, 13).
   Conventions: primes are positive, so a negative number is not prime (its absolute value may be); 0 and 1 are neither prime nor composite.
   API: PC.solve(text) -> {ok, n, a, neg, verdict ('prime'|'composite'|'one'|'zero'), prime, composite, spf, cofactor, g, prev, next, gapPrev, gapNext, twin,
        divs [{d, divides, rule, work}], checks [{t, ok, skip}], allOk, sentence} | {ok:false, error, empty?}.  PC.toText(r), PC.toCsv(r).
   Works in Node (module.exports, requires ./prime_factor_engine.js) and in the browser (global PC, after the global PF). */
var PC = (function () {
  'use strict';
  var PF = (typeof require === 'function' && typeof module !== 'undefined' && module.exports) ? require('./prime_factor_engine.js') : window.PF;
  var BRUTE = 1000000000000n;
  function abs(x) { return x < 0n ? -x : x; }
  function isqrt(n) { if (n < 2n) return n; var x = BigInt(Math.floor(Math.sqrt(Number(n)))); while (x * x > n) x--; while ((x + 1n) * (x + 1n) <= n) x++; return x; }
  function sd(a) { var s = 0, t = String(a), i; for (i = 0; i < t.length; i++) s += t.charCodeAt(i) - 48; return s; }
  function altSum(a) { var t = String(a), s = 0, i, k = 0; for (i = t.length - 1; i >= 0; i--, k++) s += (k % 2 ? -1 : 1) * (t.charCodeAt(i) - 48); return s; }
  function nextPrime(a) { var x = a + 1n; if (x <= 2n) return 2n; if (x % 2n === 0n) x++; while (!PF.isPrime(x)) x += 2n; return x; }
  function prevPrime(a) { if (a <= 2n) return null; var x = a - 1n; if (x === 2n) return 2n; if (x % 2n === 0n) x--; while (x > 2n && !PF.isPrime(x)) x -= 2n; return x >= 2n ? x : null; }
  function trialPrime(a) { if (a < 2n) return false; if (a < 4n) return true; if (a % 2n === 0n) return false; var r = isqrt(a), i; for (i = 3n; i <= r; i += 2n) if (a % i === 0n) return false; return true; }
  function firstPrimes() { var out = [], x = 2; while (out.length < 1000) { var ok = true, j; for (j = 0; j < out.length && out[j] * out[j] <= x; j++) if (x % out[j] === 0) { ok = false; break; } if (ok) out.push(x); x++; } return out; }
  var SMALL = null;

  function divTests(a) {
    var t = String(a), last = t.charAt(t.length - 1), rows = [];
    function row(d, rule, work) { rows.push({ d: d, divides: a % BigInt(d) === 0n, rule: rule, work: work }); }
    row(2, 'The last digit is even', 'Last digit ' + last);
    row(3, 'The digit sum is a multiple of 3', 'Digit sum ' + sd(a));
    row(5, 'The last digit is 0 or 5', 'Last digit ' + last);
    row(7, 'Divide and look at the remainder', 'Remainder ' + (a % 7n));
    row(11, 'The alternating digit sum is a multiple of 11', 'Alternating sum ' + altSum(a));
    row(13, 'Divide and look at the remainder', 'Remainder ' + (a % 13n));
    return rows;
  }

  function solve(text) {
    var p = PF.parse(text);
    if (!p.ok) return p;
    var n = p.n, a = abs(n), neg = n < 0n, checks = [], r = { ok: true, n: String(n), a: String(a), neg: neg };
    if (n === 0n) {
      r.verdict = 'zero'; r.prime = false; r.composite = false; r.checks = []; r.allOk = true; r.divs = [];
      r.sentence = '0 is not prime. Every nonzero number divides 0, so it has no finite list of factors, and it is neither prime nor composite.';
      return r;
    }
    if (a === 1n) {
      r.verdict = 'one'; r.prime = false; r.composite = false; r.divs = []; r.checks = []; r.allOk = true;
      r.sentence = (neg ? '\u22121' : '1') + ' is not prime. It has exactly one positive factor, 1, and a prime needs exactly two. It is neither prime nor composite.';
      return r;
    }
    var pr = PF.isPrime(a);
    r.prime = pr && !neg; r.composite = !pr; r.verdict = pr ? 'prime' : 'composite';
    r.divs = divTests(a);
    if (!pr) {
      var s = PF.solve(String(a));
      r.g = s.g.map(function (x) { return [String(x[0]), x[1]]; });
      r.spf = String(s.list[0]); r.cofactor = String(a / s.list[0]);
      r.factorText = PF.nice(s.g);
    }
    var lo = prevPrime(a), hi = nextPrime(a);
    r.prev = lo === null ? null : String(lo); r.next = String(hi);
    r.gapPrev = lo === null ? null : String(a - lo); r.gapNext = String(hi - a);
    r.twin = '';
    if (pr) { if (lo !== null && a - lo === 2n) r.twin = 'lower'; if (hi - a === 2n) r.twin = r.twin ? 'both' : 'upper'; }
    /* checks */
    checks.push({ t: 'Miller\u2013Rabin (exact below 3.3 \u00d7 10^24) says ' + (pr ? 'prime' : 'composite'), ok: true });
    if (pr) {
      if (a <= BRUTE) checks.push({ t: 'Trial division by every number up to \u221an finds no divisor', ok: trialPrime(a) });
      else { if (!SMALL) SMALL = firstPrimes(); var ok = SMALL.every(function (q) { return a % BigInt(q) !== 0n || a === BigInt(q); }); checks.push({ t: 'None of the first 1,000 primes divides it, and Miller\u2013Rabin passes for all 12 bases', ok: ok }); }
    } else {
      var q = BigInt(r.spf), c = BigInt(r.cofactor);
      checks.push({ t: r.spf + ' \u00d7 ' + r.cofactor + ' = ' + a, ok: q * c === a && q > 1n && c > 1n });
      checks.push({ t: a <= BRUTE ? 'Trial division independently finds the same smallest factor, ' + r.spf : 'The prime factors multiply back to the number', ok: a <= BRUTE ? (function () { var i; for (i = 2n; i * i <= a; i += (i === 2n ? 1n : 2n)) if (a % i === 0n) return i === q; return false; })() : r.g.reduce(function (m, x) { var v = 1n, i; for (i = 0; i < x[1]; i++) v *= BigInt(x[0]); return m * v; }, 1n) === a });
    }
    checks.push({ t: 'Neighbouring primes: no number between ' + (lo === null ? '1' : r.prev) + ' and ' + r.next + ' other than ' + a + ' is prime', ok: (function () { var x = lo === null ? 2n : lo + 1n; for (; x < hi; x++) { if (x !== a && PF.isPrime(x)) return false; if (x === a && PF.isPrime(x) !== pr) return false; } return true; })() });
    r.checks = checks; r.allOk = checks.every(function (c) { return c.ok; });
    var g = PF.group(String(a));
    r.sentence = neg ? ('\u2212' + g + ' is not prime, because primes are positive. Its absolute value ' + g + ' is ' + (pr ? 'prime.' : 'composite (' + r.factorText + ').'))
      : pr ? g + ' is prime. Its only positive factors are 1 and ' + g + '.'
      : g + ' is composite. ' + g + ' = ' + PF.group(r.spf) + ' \u00d7 ' + PF.group(r.cofactor) + ', so it has the factor ' + PF.group(r.spf) + ' besides 1 and itself. Prime factorisation: ' + r.factorText + '.';
    return r;
  }
  function toText(r) {
    var L = ['Prime number check: ' + (r.neg ? '-' : '') + r.a, r.sentence.replace(/\u2212/g, '-').replace(/\u00d7/g, 'x')];
    if (r.prev !== undefined && r.next !== undefined) L.push('Previous prime: ' + (r.prev === null ? 'none' : r.prev) + ' | Next prime: ' + r.next);
    return L.join('\n');
  }
  function toCsv(r) {
    return 'number,verdict,smallest_prime_factor,previous_prime,next_prime,twin_prime\n' + [(r.neg ? '-' : '') + r.a, r.neg && r.verdict === 'prime' ? 'not prime (negative)' : r.verdict, r.spf || '', r.prev || '', r.next || '', r.twin || ''].join(',') + '\n';
  }
  return { solve: solve, toText: toText, toCsv: toCsv, nextPrime: nextPrime, prevPrime: prevPrime };
})();
if (typeof module !== 'undefined' && module.exports) module.exports = PC;
