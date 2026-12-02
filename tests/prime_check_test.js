/* Prime Number Checker: engine against independent sympy reference vectors, plus the CEO-note style fixed cases. */
'use strict';
const PC = require('../tools/prime_check_engine.js'), V = require('./prime_check_vectors.json');
let bad = 0, n = 0;
function eq(label, a, b) { n++; if (JSON.stringify(a) !== JSON.stringify(b)) { bad++; if (bad < 15) console.log('FAIL', label, JSON.stringify(a), '!=', JSON.stringify(b)); } }
V.forEach(function (v) {
  const r = PC.solve(v.n);
  eq(v.n + ' ok', r.ok, true);
  eq(v.n + ' verdict', r.verdict, v.verdict);
  if (v.verdict === 'prime' || v.verdict === 'composite') {
    eq(v.n + ' prime', r.prime, v.prime);
    eq(v.n + ' next', r.next, v.next); eq(v.n + ' prev', r.prev, v.prev);
    if (v.verdict === 'composite') { eq(v.n + ' spf', r.spf, v.spf); eq(v.n + ' g', r.g, v.g); }
    eq(v.n + ' allOk', r.allOk, true);
  }
});
/* fixed cases */
eq('97 prime', PC.solve('97').verdict, 'prime'); eq('91 composite', PC.solve('91').spf, '7'); eq('1 one', PC.solve('1').verdict, 'one'); eq('0 zero', PC.solve('0').verdict, 'zero');
eq('-7 not prime', PC.solve('-7').prime, false); eq('-7 abs prime', PC.solve('-7').verdict, 'prime');
eq('2 prev none', PC.solve('2').prev, null); eq('2 next 3', PC.solve('2').next, '3');
eq('3 twin upper (3,5)', PC.solve('3').twin, 'upper'); eq('5 twin both (3,5,7)', PC.solve('5').twin, 'both'); eq('11 twin upper (11,13)', PC.solve('11').twin, 'upper');
eq('13 twin lower (11,13)', PC.solve('13').twin, 'lower'); eq('17 twin upper (17,19)', PC.solve('17').twin, 'upper'); eq('23 no twin', PC.solve('23').twin, '');
eq('limit', PC.solve('10000000000000000000').ok, false); eq('text', PC.solve('abc').ok, false); eq('empty', PC.solve('').empty, true);
eq('groups', PC.solve('1,000,000,007').verdict, 'prime'); eq('carmichael 561', PC.solve('561').spf, '3');
console.log('prime_check_test: ' + n + ' checks, ' + bad + ' failed'); process.exit(bad ? 1 : 0);
