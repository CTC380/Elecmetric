"""Independent reference values for tools/eng_log_engine.js (Log Calculator, Mode 05, Engineering Logarithmic).
mpmath at 60 digits, never the engine's formulas in code form: every value is calculated here from the definitions.
Run: python3 tests/gen_eng_log_vectors.py  (needs mpmath). Writes tests/eng_log_vectors.json."""
import json, random
from mpmath import mp, mpf, log10, sqrt, pi, atan, power, nstr
mp.dps = 60
random.seed(5051)
def s(x): return nstr(x, 25)
def pick(*a): return random.choice(a)
def rnd(lo, hi, sig=4):
    e = random.uniform(lo, hi); m = round(random.uniform(1, 9.999), sig - 1)
    return m * (10 ** int(e))
out = {'db': [], 'level': [], 'filter': [], 'chain': [], 'err': {}}

# decibels: power, voltage and current, equal and unequal impedances, from values, a ratio and a dB figure
for k in range(160):
    kind = pick('power', 'voltage', 'current'); known = pick('values', 'ratio', 'db')
    z1 = z2 = None
    if kind != 'power' and random.random() < .5: z1 = pick(50, 75, 600, 8, 4, 1000, 0.5); z2 = pick(50, 75, 600, 8, 4, 1000, 0.5)
    Z1 = mpf(z1) if z1 else mpf(1); Z2 = mpf(z2) if z2 else mpf(1)
    inp = {'mode': 'db', 'kind': kind, 'known': known, 'sig': 15}
    if z1: inp['z1'] = str(z1); inp['z2'] = str(z2)
    if known == 'values':
        v1 = rnd(-6, 6); v2 = rnd(-6, 6); inp['v1'] = repr(v1); inp['v2'] = repr(v2); r = mpf(repr(v2)) / mpf(repr(v1))
        pr = r if kind == 'power' else (r * r * Z1 / Z2 if kind == 'voltage' else r * r * Z2 / Z1)
    elif known == 'ratio':
        r = mpf(repr(rnd(-8, 8))); inp['ratio'] = repr(float(r))
        r = mpf(inp['ratio']); pr = r if kind == 'power' else (r * r * Z1 / Z2 if kind == 'voltage' else r * r * Z2 / Z1)
    else:
        g = round(random.uniform(-120, 120), 3); inp['db'] = repr(g); pr = power(10, mpf(repr(g)) / 10)
    db = 10 * log10(pr)
    vr = sqrt(pr * Z2 / Z1); ir = sqrt(pr * Z1 / Z2)
    out['db'].append([inp, {'db': s(db), 'pr': s(pr), 'vr': s(vr), 'ir': s(ir), 'np': s(log10(pr) * mp.log(10) / 2)}])

# levels
PUF = {'kW': 1000, 'W': 1, 'mW': mpf('0.001'), 'uW': mpf('0.000001')}
VUF = {'kV': 1000, 'V': 1, 'mV': mpf('0.001'), 'uV': mpf('0.000001')}
for k in range(160):
    kind = pick('power', 'voltage'); Z = pick(50, 75, 600, 8, 1000, 300)
    if kind == 'power': unit = pick('kW', 'W', 'mW', 'uW', 'dBW', 'dBm')
    else: unit = pick('kV', 'V', 'mV', 'uV', 'dBV', 'dBmV', 'dBuV')
    if unit.startswith('dB'):
        x = round(random.uniform(-150, 150), 3); xm = mpf(repr(x))
        if kind == 'power': P = power(10, xm / 10) if unit == 'dBW' else power(10, xm / 10) / 1000; V = sqrt(P * Z)
        else:
            V = power(10, xm / 20) * (1 if unit == 'dBV' else mpf('0.001') if unit == 'dBmV' else mpf('0.000001')); P = V * V / Z
    else:
        x = rnd(-6, 6); xm = mpf(repr(x))
        if kind == 'power': P = xm * PUF[unit]; V = sqrt(P * Z)
        else: V = xm * VUF[unit]; P = V * V / Z
    out['level'].append([{'mode': 'level', 'kind': kind, 'unit': unit, 'value': repr(x), 'z': str(Z), 'sig': 15},
        {'P': s(P), 'V': s(V), 'dBW': s(10 * log10(P)), 'dBm': s(10 * log10(P * 1000)), 'dBV': s(20 * log10(V)), 'dBmV': s(20 * log10(V * 1000)), 'dBuV': s(20 * log10(V * 10 ** 6))}])

# first-order filters
RUF = {'ohm': 1, 'kohm': 1000, 'Mohm': 10 ** 6}; CUF = {'pF': mpf('1e-12'), 'nF': mpf('1e-9'), 'uF': mpf('1e-6'), 'mF': mpf('1e-3')}
LUF = {'uH': mpf('1e-6'), 'mH': mpf('1e-3'), 'H': 1}; FUF = {'Hz': 1, 'kHz': 1000, 'MHz': 10 ** 6, 'GHz': 10 ** 9}
for k in range(160):
    ft = pick('rc', 'rl', 'fc'); resp = pick('lp', 'hp'); inp = {'mode': 'filter', 'ftype': ft, 'resp': resp, 'sig': 15}
    if ft == 'rc':
        r = rnd(-1, 3); c = rnd(-3, 3); ru = pick('ohm', 'kohm', 'Mohm'); cu = pick('pF', 'nF', 'uF', 'mF'); inp.update({'r': repr(r), 'ru': ru, 'c': repr(c), 'cu': cu})
        R = mpf(repr(r)) * RUF[ru]; C = mpf(repr(c)) * CUF[cu]; fc = 1 / (2 * pi * R * C); tau = R * C
    elif ft == 'rl':
        r = rnd(-1, 3); l = rnd(-3, 3); ru = pick('ohm', 'kohm'); lu = pick('uH', 'mH', 'H'); inp.update({'r': repr(r), 'ru': ru, 'l': repr(l), 'lu': lu})
        R = mpf(repr(r)) * RUF[ru]; L = mpf(repr(l)) * LUF[lu]; fc = R / (2 * pi * L); tau = L / R
    else:
        v = rnd(-1, 6); fu = pick('Hz', 'kHz', 'MHz'); inp.update({'fc': repr(v), 'fcu': fu}); fc = mpf(repr(v)) * FUF[fu]; tau = 1 / (2 * pi * fc)
    mode = random.random()
    if mode < .25: f = fc * mpf(pick('0.001', '0.01', '0.1', '1', '10', '100', '1000', '1e6', '1e-6'))
    else: f = fc * power(10, random.uniform(-4, 4))
    fv = float(f); fu = 'Hz'; inp['f'] = repr(fv); inp['fu'] = fu; f = mpf(repr(fv)); x = f / fc
    if resp == 'lp': g = -10 * log10(1 + x * x); ratio = 1 / sqrt(1 + x * x); ph = -atan(x) * 180 / pi
    else: g = 10 * log10(x * x / (1 + x * x)); ratio = x / sqrt(1 + x * x); ph = atan(1 / x) * 180 / pi
    out['filter'].append([inp, {'fc': s(fc), 'db': s(g), 'ratio': s(ratio), 'phase': s(ph), 'tau': s(tau)}])

# chains
for k in range(60):
    unit = pick('dBm', 'dBW', 'mW', 'W'); n = random.randint(1, 8); gains = [round(random.uniform(-40, 40), 2) for _ in range(n)]
    if unit.startswith('dB'): x = round(random.uniform(-60, 40), 2); dbm = mpf(repr(x)) + (30 if unit == 'dBW' else 0)
    else: x = rnd(-3, 2); dbm = 10 * log10(mpf(repr(x)) * (mpf('0.001') if unit == 'mW' else 1) * 1000)
    tot = sum(mpf(repr(g)) for g in gains); lv = dbm + tot
    out['chain'].append([{'mode': 'chain', 'unit': unit, 'value': repr(x), 'stages': ', '.join(('+' if g >= 0 else '') + repr(g) for g in gains), 'sig': 15}, {'total': s(tot), 'outDbm': s(lv), 'outW': s(power(10, lv / 10) / 1000)}])

out['err'] = {'ratio': ['0', '-10', '-0.5', 'abc', '1e999', '1..2'], 'db': ['abc', '5000', '-5000', '1e999']}
json.dump(out, open('tests/eng_log_vectors.json', 'w'), indent=0)
print({k: len(v) for k, v in out.items() if isinstance(v, list)})
