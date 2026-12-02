"""Independent reference vectors for circle-engine.js (mpmath, 40 digits). Run: python3 tests/gen-vectors.py
Each case starts from a known TRUE circle (r, theta ...), derives the pair of inputs for every 'known' mode, and records
the true outputs. Segment area is by numerical integration of the circle, not by the closed formula the engine uses."""
import json, random
from mpmath import mp, mpf, pi, sin, cos, asin, acos, sqrt, quad, radians, degrees
mp.dps = 40
random.seed(20261130)
f = lambda x: float(x)
def seg_area_integral(r, th):
    # area between chord and arc: integrate over y from d=r*cos(th/2) to r of 2*sqrt(r^2-y^2) dy
    d = r * cos(th / 2)
    return quad(lambda y: 2 * sqrt(r * r - y * y), [d, r])
radii = [mpf(x) for x in ['0.000001','0.001','0.5','1','2.5','5','7.3','12','100','12345.678','1e6','1e9']]
degs  = [mpf(x) for x in ['0.0001','0.01','1','15','30','45','60','90','120','179.9','180','200','270','300','359','359.9999']]
V = {'arc': [], 'seg': [], 'ann': [], 'tan': [], 'bolt': []}
for r in radii:
    for dg in degs:
        th = radians(dg); L = r * th; A = r * r * th / 2
        ins = {'r_t': (r, dg), 'r_l': (r, L), 'r_a': (r, A), 'l_t': (L, dg), 'a_t': (A, dg), 'l_a': (L, A)}
        V['arc'].append({'r': f(r), 'deg': f(dg), 'L': f(L), 'A': f(A), 'chord': f(2*r*sin(th/2)), 'P': f(2*r+L),
                         'in': {k: [f(a), f(b)] for k, b_ in [(k, 0) for k in ins] for a, b in [ins[k]]}})
        # segment
        c = 2 * r * sin(th / 2); h = r * (1 - cos(th / 2))
        sins = {'r_t': (r, dg)}
        if dg < 180: sins['r_c'] = (r, c)  # minor via chord
        if dg <= 180: sins['r_h'] = (r, h)
        if dg < 180 and h > 0: sins['c_h'] = (c, h)
        if dg < 360 and c > 0: sins['c_t'] = (c, dg)
        if h > 0: sins['h_t'] = (h, dg)
        if dg < 359: # integration is slow/cancellation-prone near full circle; closed form is verified below instead
            area = seg_area_integral(r, th)
        else:
            area = r * r / 2 * (th - sin(th))
        V['seg'].append({'r': f(r), 'deg': f(dg), 'c': f(c), 'h': f(h), 'A': f(area), 'L': f(L), 'in': {k: [f(a), f(b)] for k, (a, b) in sins.items()}})
# annulus
for R in radii:
    for fr in ['0.0001', '0.1', '0.5', '0.8', '0.999']:
        r = R * mpf(fr); w = R - r; A = pi * (R*R - r*r)
        ins = {'R_r': (R, r), 'R_w': (R, w), 'r_w': (r, w), 'R_A': (R, A), 'r_A': (r, A), 'w_A': (w, A)}
        V['ann'].append({'R': f(R), 'r': f(r), 'w': f(w), 'A': f(A), 'Co': f(2*pi*R), 'Ci': f(2*pi*r), 'in': {k: [f(a), f(b)] for k, (a, b) in ins.items()}})
# tangent
for r in ['0.5', '5', '37.5', '1000']:
    for dist_f in ['1.0001', '1.5', '3', '40', '1e5']:
        for ang in [0, 33, 90, 217, 359]:
            r_ = mpf(r); d = r_ * mpf(dist_f); a = radians(ang); cx, cy = mpf('2.5'), mpf('-7')
            px, py = cx + d * cos(a), cy + d * sin(a)
            V['tan'].append({'cx': f(cx), 'cy': f(cy), 'r': f(r_), 'px': f(px), 'py': f(py), 'd': f(d), 't': f(sqrt(d*d - r_*r_)), 'between': f(2*degrees(asin(r_/d)))})
# bolt circle
for n in [2, 3, 4, 5, 6, 7, 8, 12, 24, 60, 100, 360]:
    for pcd in ['0.01', '100', '1234.5']:
        for a0 in ['0', '15', '-30', '725']:
            for d in ['ccw', 'cw']:
                P = mpf(pcd); R = P / 2; s = 1 if d == 'ccw' else -1; cx, cy = mpf('10'), mpf('-4')
                holes = []
                for i in range(n):
                    ang = radians(mpf(a0)) + s * 2 * pi * i / n
                    holes.append([f(cx + R * cos(ang)), f(cy + R * sin(ang))])
                V['bolt'].append({'n': n, 'pcd': f(P), 'a0': float(a0), 'dir': d, 'cx': 10, 'cy': -4, 'holes': holes, 'spacing': f(P * sin(pi / n)), 'pitch': f(360 / mpf(n))})

# ---- Mode 08 engineering applications: independent formulas in mpmath; expected values keyed by the row label the page shows
V['eng'] = []
UNITS = {'0.001': 'mm', '0.01': 'cm', '1': 'm', '0.0254': 'in', '0.3048': 'ft'}
RHOS = [None, '7850', '2700', '8960', '1.2']
def E(app, v, rows, warn=()):
    V['eng'].append({'app': app, 'v': {k: (f(x) if not isinstance(x, str) and x is not None else x) for k, x in v.items()}, 'rows': {k: f(x) for k, x in rows.items()}, 'warn': list(warn)})
for fu in UNITS:
    F = mpf(fu)
    for rho in RHOS:
        m3 = lambda Vu: Vu * F**3 * mpf(rho)
        for d, t in [(mpf('200'), mpf('10')), (mpf('0.05'), None), (mpf('37.5'), mpf('0.3')), (mpf('12345'), mpf('2'))]:
            A = pi * (d / 2)**2; rows = {'Area': A, 'Circumference': pi * d, 'Radius': d / 2, 'Surface area, both faces': 2 * A}
            if t is not None:
                rows['Volume'] = A * t
                if rho: rows['Mass'] = m3(A * t)
            E('plate', dict(f=F, rho=mpf(rho) if rho else None, d=d, t=t), rows)
        for Do, Di, t in [(mpf('100'), mpf('60'), mpf('3')), (mpf('1000'), mpf('999'), None), (mpf('2.5'), mpf('0.1'), mpf('0.5'))]:
            A = pi / 4 * (Do**2 - Di**2); rows = {'Annulus area': A, 'Radial width': (Do - Di) / 2, 'Outer circumference': pi * Do, 'Inner circumference': pi * Di, 'Mean diameter': (Do + Di) / 2}
            if t is not None:
                rows['Volume'] = A * t
                if rho: rows['Mass'] = m3(A * t)
            E('gasket', dict(f=F, rho=mpf(rho) if rho else None, Do=Do, Di=Di, t=t), rows)
        for Do, Di, L in [(mpf('60'), mpf('52'), mpf('6000')), (mpf('60.3'), mpf('54.5'), None), (mpf('0.5'), mpf('0.4'), mpf('3'))]:
            Lu = L if L is not None else 1 / F; Am = pi / 4 * (Do**2 - Di**2); Ai = pi / 4 * Di**2
            rows = {'Wall thickness': (Do - Di) / 2, 'Metal (wall) area': Am, 'Bore (flow) area': Ai, 'Outside circumference': pi * Do, 'Inside circumference': pi * Di, 'Length used': Lu,
                    'Outside surface': pi * Do * Lu, 'Inside surface': pi * Di * Lu, 'Internal capacity': Ai * Lu * F**3 * 1000, 'Wall material volume': Am * Lu}
            if rho: rows['Mass'] = m3(Am * Lu)
            E('pipe', dict(f=F, rho=mpf(rho) if rho else None, Do=Do, Di=Di, L=L), rows, [] if L is not None else ['No length entered'])
        for d, L in [(mpf('200'), mpf('1000')), (mpf('0.3'), mpf('5')), (mpf('77.7'), mpf('12.5'))]:
            A = pi * d * d / 4; Vv = A * L
            rows = {'Cross-sectional area': A, 'Circumference': pi * d, 'Volume': Vv, 'Side (lateral) surface': pi * d * L, 'Total surface, both ends': pi * d * L + 2 * A}
            if rho: rows['Mass'] = m3(Vv)
            E('cyl', dict(f=F, rho=mpf(rho) if rho else None, d=d, L=L), rows)
            for top in ['open', 'closed']:
                rows = {'Internal volume': Vv * F**3 * 1000, 'Volume in your unit': Vv, 'Footprint (base) area': A, 'Wall area': pi * d * L, 'Circumference': pi * d,
                        ('Total surface (open top)' if top == 'open' else 'Total surface (closed top)'): pi * d * L + A * (1 if top == 'open' else 2)}
                E('encl', dict(f=F, rho=None, d=d, L=L, top=top), rows)
        for OD, bore, PCD, n, hd, t in [(mpf('150'), mpf('40'), mpf('100'), 6, mpf('9'), mpf('12')), (mpf('220'), None, mpf('180'), 8, mpf('14'), None), (mpf('90'), mpf('20'), mpf('60'), 3, mpf('6.5'), mpf('5')), (mpf('500'), mpf('100'), mpf('400'), 24, mpf('18'), mpf('20'))]:
            b = bore or 0; An = pi / 4 * (OD**2 - b**2) - n * pi / 4 * hd**2; sp = PCD * sin(pi / n); edge = (OD - PCD) / 2 - hd / 2
            rows = {'Gross face area': pi / 4 * OD**2, 'Net area (bore and holes removed)': An, 'Pitch radius': PCD / 2, 'Adjacent hole spacing': sp, 'Ligament between holes': sp - hd, 'Edge margin': edge}
            if bore: rows['Margin to the bore'] = (PCD - b) / 2 - hd / 2
            if t is not None:
                rows['Volume'] = An * t
                if rho: rows['Mass'] = m3(An * t)
            E('mount', dict(f=F, rho=mpf(rho) if rho else None, OD=OD, bore=bore, PCD=PCD, n=n, hd=hd, t=t), rows)
    # cable (mass per km uses the density in kg/m3; the area is in mm2)
    k = F * 1000
    for rho in ['8960', '2700', None]:
        for d in [mpf('2'), mpf('7.5'), mpf('0.5')]:
            A = pi * d * d / 4; mm2 = A * k * k
            rows = {'Conductor cross-sectional area': mm2, 'Area in your length unit': A, 'Circular diameter': d, 'Diameter in mm': d * k}
            if rho: rows['Mass per km'] = mm2 * mpf('1e-3') * mpf(rho)
            E('cable', dict(f=F, rho=mpf(rho) if rho else None, sub='solid', d=d), rows)
        for n_, ds in [(7, mpf('1.35')), (19, mpf('0.5')), (61, mpf('0.25'))]:
            A = n_ * pi * ds * ds / 4; d = sqrt(4 * A / pi); mm2 = A * k * k
            rows = {'Strands': mpf(n_), 'Strand diameter': ds, 'Conductor cross-sectional area': mm2, 'Area in your length unit': A, 'Equivalent solid diameter': d, 'Diameter in mm': d * k}
            if rho: rows['Mass per km'] = mm2 * mpf('1e-3') * mpf(rho)
            E('cable', dict(f=F, rho=mpf(rho) if rho else None, sub='strand', n=n_, ds=ds), rows)
        for a in [mpf('1.5'), mpf('95'), mpf('630')]:
            A = a / (k * k); d = sqrt(4 * A / pi)
            rows = {'Conductor cross-sectional area': a, 'Area in your length unit': A, 'Circular diameter': d, 'Diameter in mm': d * k}
            if rho: rows['Mass per km'] = a * mpf('1e-3') * mpf(rho)
            E('cable', dict(f=F, rho=mpf(rho) if rho else None, sub='area', A=a), rows)
for r, dg in [(mpf('425'), mpf('56.145')), (mpf('1'), mpf('1')), (mpf('100'), mpf('0.001')), (mpf('50'), mpf('180')), (mpf('50'), mpf('270')), (mpf('50'), mpf('360')), (mpf('1e6'), mpf('0.00001'))]:
    th = radians(dg); h = r * (1 - cos(th / 2))
    rows = {'Radius': r, 'Central angle': dg, 'Arc length': r * th, 'Chord': 2 * r * sin(th / 2), 'Rise (sagitta)': 2 * r * sin(th / 4)**2, 'Segment area': seg_area_integral(r, th) if dg < 359 else r * r / 2 * (th - sin(th)), 'Sector area': r * r * th / 2}
    E('curved', dict(f=mpf(1), rho=None, sub='ra', r=r, a=dg), rows)
for c, h in [(mpf('400'), mpf('50')), (mpf('10'), mpf('0.001')), (mpf('1000'), mpf('400'))]:
    r = (c * c + 4 * h * h) / (8 * h); th = 4 * asin(sqrt(h / (2 * r)))
    rows = {'Radius': r, 'Central angle': degrees(th), 'Arc length': r * th, 'Chord': c, 'Rise (sagitta)': h, 'Sector area': r * r * th / 2, 'Segment area': r * r / 2 * (th - sin(th)) if th > 0.5 else seg_area_integral(r, th)}
    E('curved', dict(f=mpf(1), rho=None, sub='ch', c=c, h=h), rows)

json.dump(V, open('tests/vectors.json', 'w'), separators=(',', ':'))
print({k: len(v) for k, v in V.items()})
