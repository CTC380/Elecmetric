#!/usr/bin/env python3
"""Independent reference for TXTS.charStats (Character Counter, Text Tools 02). Python unicodedata and collections only; no engine code.
Inputs use characters whose grouping is unambiguous (no joiner sequences; combining marks only after letters). Run: python3 tests/gen_charcount_vectors.py"""
import json, random, unicodedata
from collections import Counter
random.seed(20261128)
WS = {' ', '\t', '\n', '\u00a0', '\u2003'}
POOL = list('abcXYZ019') + list(' ,.;:!?-()/_@#%+="\'') + ['é', 'ü', 'ß', 'Å', '²', '€', '©', '中', '日', '😀', '\u200b', '+', '<', '$', '\t', '\n', '\r\n', '\u00a0', '\u2003', 'Ⅷ', '٣']
def norm(t): return t.replace('\r\n', '\n').replace('\r', '\n')
def stats(text, limit=None, unit='chars', top=10, ic=False):
    t = norm(text)
    gs = []
    for c in t:
        if unicodedata.category(c) in ('Mn', 'Me') and gs: gs[-1] += c
        else: gs.append(c)
    k = dict(letters=0, upper=0, lower=0, digits=0, otherNumbers=0, punctuation=0, symbols=0, spaces=0, tabs=0, lineBreaks=0, otherWhitespace=0, other=0, ascii=0, nonAscii=0)
    for c in t:
        cat = unicodedata.category(c)
        k['ascii' if ord(c) < 128 else 'nonAscii'] += 1
        if c == ' ': k['spaces'] += 1
        elif c == '\t': k['tabs'] += 1
        elif c == '\n': k['lineBreaks'] += 1
        elif c in WS: k['otherWhitespace'] += 1
        elif cat[0] == 'L':
            k['letters'] += 1
            if cat == 'Lu': k['upper'] += 1
            elif cat == 'Ll': k['lower'] += 1
        elif cat == 'Nd': k['digits'] += 1
        elif cat[0] == 'N': k['otherNumbers'] += 1
        elif cat[0] == 'P': k['punctuation'] += 1
        elif cat[0] == 'S': k['symbols'] += 1
        else: k['other'] += 1
    keys = [g.lower() if ic else g for g in gs]
    cnt = Counter(keys)
    rows = sorted(cnt.items(), key=lambda kv: (-kv[1], kv[0].encode('utf-16-be')))[:top]
    nows = sum(1 for g in gs if not all(c in WS for c in g))
    r = dict(characters=len(gs), noSpace=nows, noLB=len(gs) - k['lineBreaks'], codePoints=len(t), utf16=len(t.encode('utf-16-le')) // 2, utf8=len(t.encode('utf-8')), kinds=k, unique=len(cnt),
             freq=[[a, b, round(b / len(gs) * 10000 + 1e-9) / 100] for a, b in rows])
    if limit is not None:
        used = {'chars': r['characters'], 'bytes': r['utf8'], 'utf16': r['utf16']}[unit]
        r['limit'] = [used, limit - used, used > limit]
    return r
cases = []
for _ in range(300):
    t = ''.join(random.choice(POOL) for _ in range(random.choice([0, 1, 2, 5, 9, 20, 40, 80])))
    if random.random() < .2: t = t.replace('a', 'a\u0301', 1)
    lim = random.choice([None, 0, 5, 20, 100]); unit = random.choice(['chars', 'bytes', 'utf16'])
    top = random.choice([1, 3, 10, 50]); ic = random.random() < .4
    cases.append([t, {'limit': lim, 'unit': unit, 'top': top, 'ic': ic}, stats(t, lim, unit, top, ic)])
json.dump({'cases': cases}, open('tests/charcount_vectors.json', 'w'), ensure_ascii=True, separators=(',', ':'))
print(len(cases), 'cases')
