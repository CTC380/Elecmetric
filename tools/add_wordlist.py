#!/usr/bin/env python3
"""Add an approved word list (one language) to the Passphrase Generator (Mode 02).
Usage: python3 tools/add_wordlist.py <id> "<label>" <lang> "<credit line>" <words.txt> [page]
  id      2-30 chars: lowercase letters, digits, hyphens (e.g. es-eff, de-diceware)
  label   shown in the Word list menu, e.g. "Spanish, <list name>"
  lang    language code, e.g. es
  credit  author, licence and attribution shown on the page after generation
  words   text file, one word per line; at least 2,048 unique words, no spaces, commas or semicolons
  page    default: calculators/passphrase-generator/index.html
Saves tools/wordlists/<id>.json (the source of record) and rewrites the <script id="wordlists"> block in the page.
Only add lists whose licence allows redistribution and whose provenance you can document."""
import sys, os, re, json, glob, unicodedata
if len(sys.argv) < 6: sys.exit(__doc__)
wid, label, lang, credit, src = sys.argv[1:6]
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
page = sys.argv[6] if len(sys.argv) > 6 else os.path.join(ROOT, 'calculators', 'passphrase-generator', 'index.html')
if not re.fullmatch(r'[a-z0-9-]{2,30}', wid) or wid == 'eff': sys.exit('bad id (or reserved)')
words = [unicodedata.normalize('NFC', w.strip()) for w in open(src, encoding='utf-8').read().splitlines() if w.strip()]
if len(words) < 2048: sys.exit('need at least 2048 words, got %d' % len(words))
if len(set(words)) != len(words): sys.exit('duplicate words in list')
if any(re.search(r'[\s,;]', w) for w in words): sys.exit('words must not contain spaces, commas or semicolons')
os.makedirs(os.path.join(ROOT, 'tools', 'wordlists'), exist_ok=True)
json.dump(dict(id=wid, lang=lang, label=label, credit=credit, words=words), open(os.path.join(ROOT, 'tools', 'wordlists', wid + '.json'), 'w', encoding='utf-8'), ensure_ascii=False)
allv = [json.load(open(p, encoding='utf-8')) for p in sorted(glob.glob(os.path.join(ROOT, 'tools', 'wordlists', '*.json')))]
block = '<script id="wordlists">window.EM_EXTRA_WORDLISTS=' + json.dumps(allv, ensure_ascii=False).replace('</', '<\\/') + ';</script>'
t = open(page, encoding='utf-8').read()
t, n = re.subn(r'<script id="wordlists">.*?</script>', lambda m: block, t, count=1, flags=re.S)
if n != 1: sys.exit('wordlists block not found in page')
open(page, 'w', encoding='utf-8').write(t)
print('added %s (%d words, %.2f bits per word); page now offers %d extra list(s)' % (wid, len(words), __import__('math').log2(len(words)), len(allv)))
