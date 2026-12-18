"""Independent vectors for the Big Number Calculator, Mode 04 (tools/bignt_engine.js), Number Theory.
Reference: Python ints (math.gcd, math.lcm, pow with a modulus, divmod) and sympy (isprime is Baillie-PSW, factorint, divisor_count, divisor_sigma, totient). The extended GCD uses a recursive textbook version.
Factorisation vectors are built by multiplying known primes, so the true factorisation is known without running a factoriser; each vector says whether a browser-sized search is EXPECTED to finish ('complete': every prime factor below 10^9)
or EXPECTED not to ('partial': two prime factors above 10^14), and a few in between carry no expectation.
Run: python3 tests/gen_bignt_vectors.py -> tests/bignt_vectors.json"""
import json, math, random, sys
sys.set_int_max_str_digits(0); sys.setrecursionlimit(20000)
from sympy import isprime, factorint, divisor_count, divisor_sigma, totient, nextprime, prevprime
R = random.Random(20261205)
def rint(d, neg=False):
    n = int(''.join(R.choice('0123456789') for _ in range(d)) or '0')
    return -n if neg and R.random() < 0.5 else n
def egcd(a, b):
    if b == 0: return (a, 1, 0)
    g, x, y = egcd(b, a % b); return (g, y, x - (a // b) * y)
def egcd_signed(a, b):
    ga, x, y = egcd(abs(a), abs(b))
    return ga, x * (1 if a >= 0 else -1), y * (1 if b >= 0 else -1)

V = {'gcd': [], 'lcm': [], 'mod': [], 'egcd': [], 'modinv': [], 'modpow': [], 'prime': [], 'factor': [], 'divisors': [], 'err': [], 'empty': []}
pairs = [(48, 18), (12, 18), (0, 5), (5, 0), (0, 0), (-12, 18), (12, -18), (-12, -18), (17, 5), (1, 1), (2 ** 100, 2 ** 60), (10 ** 30, 10 ** 20 + 1), (123456789012345678901234567890, 987654321098765432109876543210), (97, 89), (270, 192), (1071, 462), (2 ** 89 - 1, 2 ** 127 - 1), (6 ** 50, 15 ** 40)]
for _ in range(120): pairs.append((rint(R.randint(1, 60), True), rint(R.randint(1, 60), True)))
for _ in range(10): pairs.append((rint(R.randint(500, 900), True), rint(R.randint(500, 900), True)))
shared = 3 ** 40 * 7 ** 25
for _ in range(10): pairs.append((shared * rint(R.randint(5, 30)) , shared * rint(R.randint(5, 30))))
for a, b in pairs:
    V['gcd'].append([str(a), str(b), str(math.gcd(a, b))]); V['lcm'].append([str(a), str(b), str(math.lcm(a, b))])
    if a or b:
        g, x, y = egcd_signed(a, b); assert a * x + b * y == g == math.gcd(a, b); V['egcd'].append([str(a), str(b), str(g), str(x), str(y)])
for a, b in [(17, 5), (-17, 5), (17, -5), (-17, -5), (0, 7), (5, 7), (-5, 7), (100, 7), (-100, 7), (10 ** 40 + 7, 12345), (-(10 ** 40 + 7), 12345), (10 ** 40, -(10 ** 20 + 3)), (7, 1), (7, -1), (2 ** 200, 3 ** 50)] + [(rint(R.randint(1, 50), True), rint(R.randint(1, 30), True) or 1) for _ in range(80)]:
    if b == 0: continue
    ab = abs(b); re = a % ab; qe = (a - re) // b
    rf = a % b; qf = (a - rf) // b
    rt = int(math.copysign(abs(a) % ab, a)) if a != 0 else 0; rt = (abs(a) % ab) * (1 if a >= 0 else -1); qt = (a - rt) // b
    for conv, r, q in (('euclid', re, qe), ('floor', rf, qf), ('trunc', rt, qt)):
        assert a == b * q + r; V['mod'].append([str(a), str(b), conv, str(r), str(q)])
mods = [(3, 11), (7, 26), (1, 1), (10, 17), (-3, 11), (123456789, 1000000007), (2, 10 ** 30 + 57)] + [(rint(R.randint(1, 40)), rint(R.randint(2, 40)) + 2) for _ in range(100)]
for a, m in mods:
    try: V['modinv'].append([str(a), str(m), str(pow(a, -1, m))])
    except ValueError: V['modinv'].append([str(a), str(m), None])
for a, e, m in [(7, 100, 13), (2, 10, 1000), (2, 0, 7), (0, 0, 5), (5, 3, 1), (-2, 3, 7), (2, -3, 7), (3, -5, 11), (123456789, 987654321, 1000000007), (2, 2 ** 127 - 1, 2 ** 89 - 1), (10 ** 30 + 1, 10 ** 40 + 3, 10 ** 20 + 39), (3, 10 ** 100, 10 ** 50 + 151)] + [(rint(R.randint(1, 30), True), rint(R.randint(1, 40)), rint(R.randint(1, 40)) + 1) for _ in range(120)] + [(rint(R.randint(100, 300)), rint(R.randint(100, 400)), rint(R.randint(100, 300)) + 1) for _ in range(10)]:
    try: V['modpow'].append([str(a), str(e), str(m), str(pow(a, e, m))])
    except ValueError: V['modpow'].append([str(a), str(e), str(m), None])
# primes: every prime below 2000, Carmichael / strong pseudoprimes, known big primes, constructed composites
P = set(range(0, 2000))
for n in list(range(0, 300)) + [R.randint(300, 3000) for _ in range(60)] + [561, 1105, 1729, 2465, 2821, 6601, 8911, 2047, 1373653, 25326001, 3215031751, 2152302898747, 3474749660383, 341550071728321, 3825123056546413051, 318665857834031151167461, 3317044064679887385961981, 2 ** 61 - 1, 2 ** 89 - 1, 2 ** 107 - 1, 2 ** 127 - 1, 2 ** 521 - 1, 2 ** 607 - 1, 2 ** 1279 - 1, 10 ** 18 + 9, 10 ** 18 + 7, 10 ** 30 + 57, 10 ** 100 + 267, 18446744073709551557, 18446744073709551615, 4294967297, 1000000007, 998244353, 3 ** 100, (2 ** 61 - 1) * (2 ** 89 - 1)]:
    V['prime'].append([str(n), bool(isprime(n))])
for d in (20, 30, 40, 60, 100, 150, 250):
    for _ in range(3): p = nextprime(R.randint(10 ** (d - 1), 10 ** d)); V['prime'].append([str(p), True]); V['prime'].append([str(p * nextprime(p + 1000)), False]) if d <= 100 else None
for _ in range(25): n = R.randint(2, 10 ** 14); V['prime'].append([str(n), bool(isprime(n))])
# factorisations
def fct(n, expect, known=None):
    if known is not None:
        prod = 1
        for q, e in known.items(): assert isprime(q); prod *= q ** e
        assert prod == n; f = known
    else: f = factorint(n)
    V['factor'].append([str(n), sorted([[str(p), e] for p, e in f.items()], key=lambda x: int(x[0])), expect])
    if expect != 'partial':
        V['divisors'].append([str(n), expect, str(divisor_count(n)), str(divisor_sigma(n)), str(totient(n))])
    else:
        V['divisors'].append([str(n), 'partial', None, None, None])
for n in [2, 3, 4, 12, 360, 1001, 65536, 600851475143, 10 ** 12, 2 ** 64 - 1, 2 ** 64 + 1, 1000000016000000063, 999999999999 * 1000000007, 4951760154835678088235319297, 123456789 * 987654321, 600851475143 * 2 ** 20, 99999999999999999999, 100000000000000000000, 5040 ** 5]: fct(n, 'complete')
for _ in range(60):
    k = R.randint(2, 6); n = 1
    for _ in range(k): n *= prevprime(R.choice([10 ** 3, 10 ** 5, 10 ** 7, 10 ** 8, 5 * 10 ** 8]) + R.randint(0, 1000))
    n *= R.choice([1, 2 ** R.randint(1, 20), 3 ** R.randint(1, 12)]); fct(n, 'complete')
for _ in range(8):
    p = nextprime(R.randint(10 ** 14, 10 ** 15)); q = nextprime(R.randint(10 ** 15, 10 ** 16)); fct(p * q, 'partial', {p: 1, q: 1})
for d in (20, 30, 50):
    p = nextprime(R.randint(10 ** (d - 1), 10 ** d)); q = nextprime(R.randint(10 ** (d - 1), 10 ** d)); fct(p * q * 12, 'partial', {p: 1, q: 1, 2: 2, 3: 1})
fct(10 ** 38 - 1, 'partial', {3: 2, 11: 1, 909090909090909091: 1, 1111111111111111111: 1}); fct(2 ** 127 - 1, 'complete'); fct((2 ** 61 - 1) * (2 ** 31 - 1), 'complete', {2 ** 61 - 1: 1, 2 ** 31 - 1: 1}); fct((2 ** 127 - 1) * (2 ** 89 - 1), 'partial', {2 ** 127 - 1: 1, 2 ** 89 - 1: 1})
for n in [10 ** 12 + 39, 10 ** 15 + 37, 2 ** 80 + 13, 3 ** 50 * 7 ** 12, 10 ** 22 + 1]: fct(n, None)
V['divisors'].append(['1', 'complete', '1', '1', '1'])
V['err'] = [['-8', 'factor', '', '', 'whole numbers of 2 or more'], ['0', 'factor', '', '', 'whole numbers of 2 or more'], ['1', 'factor', '', '', 'whole numbers of 2 or more'], ['5', 'mod', '0', '', 'Modulo by zero'], ['0', 'egcd', '0', '', 'at least one number'], ['4', 'modinv', '8', '', 'no inverse'], ['2', 'modinv', '0', '', 'must be 1 or more'], ['2', 'modpow', '3', '0', 'must be 1 or more'], ['2', 'modpow', '-1', '4', 'negative exponent'], ['2.5', 'gcd', '3', '', 'whole number'], ['abc', 'gcd', '3', '', 'not a number'], ['3', 'gcd', '1.5', '', 'whole number'], ['9' * 301, 'factor', '', '', 'up to 300'], ['9' * 301, 'divisors', '', '', 'up to 300'], ['9' * 1001, 'prime', '', '', 'up to 1,000'], ['2', 'modpow', '3', '9' * 1001, 'up to 1,000'], ['2', 'modpow', '9' * 5001, '7', '5,001 digits'], ['-3', 'prime', '', '', None]]
V['empty'] = [['', 'gcd', '5'], ['5', 'gcd', ''], ['', 'prime', ''], ['', 'factor', ''], ['5', 'modpow', ''], ['5', 'modpow', '3', ''], ['', 'modinv', '5']]
json.dump(V, open('tests/bignt_vectors.json', 'w'), ensure_ascii=False, separators=(',', ':'))
print({k: len(v) for k, v in V.items()})
