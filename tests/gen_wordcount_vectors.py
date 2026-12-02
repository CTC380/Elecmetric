#!/usr/bin/env python3
"""Independent reference for tools/textstats_engine.js (Word Counter, Text Tools Mode 01).
Written separately from the engine: Python's own unicodedata and str, no shared code, no regular expressions for words or lines.
Scope: the 'spaces' method, which is defined by a simple rule that can be derived twice. Inputs use only characters whose behaviour is unambiguous
(ASCII, Latin letters with precomposed or combining accents, no-break space and em space, tabs, LF/CRLF/CR). Sentence counts are checked on texts built
from a known number of sentences. Chinese, Japanese and Thai splitting depends on the ICU dictionary of the engine in use, so it is NOT re-derived here;
tests/wordcount_test.js checks those with invariants and records the method. Run: python3 tests/gen_wordcount_vectors.py"""
import json, random, unicodedata
from fractions import Fraction
from decimal import Decimal, ROUND_HALF_UP

WS = {' ', '\t', '\n', '\u00a0', '\u2003'}
random.seed(20261127)
LETTERS = list('abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ') + ['é', 'ü', 'ñ', 'ß', 'ø', 'Å']
DIGITS = list('0123456789')
PUNCT = list("-'&.,;:!?()/_@#%+=*\"")
COMB = ['\u0301', '\u0308', '\u0323']

def norm(t):
    return t.replace('\r\n', '\n').replace('\r', '\n')

def is_ws(c): return c in WS

def tokens(t):
    out, cur = [], ''
    for c in t:
        if is_ws(c):
            if cur: out.append(cur); cur = ''
        else: cur += c
    if cur: out.append(cur)
    return out

def has_wordch(tok): return any(unicodedata.category(c)[0] in 'LN' for c in tok)

def lines_of(t):
    if t == '': return []
    if t.endswith('\n'): t = t[:-1]
    return t.split('\n')

def half_up(fr, nd=1):
    return float((Decimal(fr.numerator) / Decimal(fr.denominator)).quantize(Decimal(1).scaleb(-nd), rounding=ROUND_HALF_UP))

def count(text, read=238, speak=150):
    t = norm(text)
    marks = lambda c: unicodedata.category(c) in ('Mn', 'Me')
    graphemes = sum(1 for c in t if not marks(c))
    nows = sum(1 for c in t if not marks(c) and not is_ws(c))
    words = [w for w in tokens(t) if has_wordch(w)]
    ls = lines_of(t)
    nonempty = sum(1 for l in ls if any(not is_ws(c) for c in l))
    paras, inp = 0, False
    for l in ls:
        blank = all(is_ws(c) for c in l)
        if blank: inp = False
        elif not inp: inp = True; paras += 1
    letters = sum(1 for w in words for c in w if unicodedata.category(c)[0] in 'LNM')
    wc = len(words)
    rs = int((Fraction(wc, 1) / read * 60 + Fraction(1, 2)) // 1) if wc else 0
    ss = int((Fraction(wc, 1) / speak * 60 + Fraction(1, 2)) // 1) if wc else 0
    return {'words': wc, 'chars': graphemes, 'charsNoSpace': nows, 'codePoints': len(t), 'utf8': len(t.encode('utf-8')),
            'lines': len(ls), 'nonEmpty': nonempty, 'paragraphs': paras,
            'avgWord': half_up(Fraction(letters, wc)) if wc else 0, 'readSec': rs, 'speakSec': ss}

def rand_word():
    n = random.choice([1, 2, 3, 4, 5, 6, 8, 11])
    kind = random.random()
    pool = LETTERS if kind < .6 else (DIGITS if kind < .75 else LETTERS + DIGITS)
    w = ''.join(random.choice(pool) for _ in range(n))
    if random.random() < .2:  # accent on a letter, precomposed neighbours exist above, here a combining mark after a plain letter
        i = random.randrange(len(w))
        if w[i] in 'aeiouAEIOU': w = w[:i + 1] + random.choice(COMB) + w[i + 1:]
    if random.random() < .25: w = w + random.choice(PUNCT)
    if random.random() < .1: w = random.choice(PUNCT) + w
    return w

def rand_text():
    parts = []
    for _ in range(random.choice([0, 1, 2, 3, 5, 8, 14, 25])):
        r = random.random()
        parts.append(rand_word() if r < .8 else random.choice(PUNCT + ['--', '&', ' - ']))
        sep = random.choices([' ', '  ', '\t', '\n', '\r\n', '\n\n', '\r\n\r\n', '\u00a0', '\u2003', ' \n ', '\n \n', '\r'], [30, 4, 3, 8, 4, 5, 2, 2, 1, 2, 2, 1])[0]
        parts.append(sep)
    t = ''.join(parts)
    if random.random() < .15: t = random.choice(['\n', '\r\n', '  ', ' \n']) + t
    if random.random() < .3: t = t.rstrip(' ') if random.random() < .5 else t
    return t

cases = []
for _ in range(400):
    t = rand_text(); cases.append([t, count(t)])
# word-count rule register WC-001..WC-015 and others
for t in ['Hello World', "don't stop", 'e-mail address', '3.14 is a number', '2026', '& - !', 'Hello\nWorld', 'Hello\n\nWorld', 'A B C', '', 'Hello\r\nWorld\r\n', 'a\nb\n', 'a\nb', '\n', '\n\n', ' \n ', 'x\n\n\ny\n \nz', 'Electrical Engineering\nPower Systems\nMotor Calculations', 'caf\u00e9 cafe\u0301']:
    cases.append([t, count(t)])

# sentences: built from a known number of simple sentences
SW = ['power', 'cable', 'motor', 'current', 'voltage', 'load', 'phase', 'ground', 'lamp', 'circuit']
def sentence():
    n = random.randint(2, 7)
    return ' '.join(random.choice(SW) for _ in range(n)).capitalize() + random.choice(['.', '!', '?'])
sent = []
for _ in range(120):
    k = random.randint(1, 8)
    ss = [sentence() for _ in range(k)]
    sep = random.choice([' ', '  ', '\n', ' ', '\n\n'])
    sent.append([sep.join(ss), k])

# time formatting: words -> seconds at several rates, exact
times = []
for wc in [0, 1, 2, 19, 100, 237, 238, 239, 1000, 5000, 12345]:
    for rate in [238, 150, 200, 120, 60]:
        sec = int((Fraction(wc, 1) / rate * 60 + Fraction(1, 2)) // 1) if wc else 0
        times.append([wc, rate, sec])

json.dump({'cases': cases, 'sentences': sent, 'times': times, 'note': 'Independent reference: tests/gen_wordcount_vectors.py (Python unicodedata, no engine code).'}, open('tests/wordcount_vectors.json', 'w'), ensure_ascii=True, separators=(',', ':'))
print(len(cases), 'cases,', len(sent), 'sentence cases,', len(times), 'time cases')
