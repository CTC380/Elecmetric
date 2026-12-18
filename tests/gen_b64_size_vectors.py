"""Independent vectors for the size engine (Mode 06). Every length comes from REALLY encoding N zero bytes with Python's base64 and building the wrapped / Data URL / PEM / JSON text. Run: python3 tests/gen_b64_size_vectors.py"""
import base64, json, os
def wrap(s, w, eol, trailing):
    if not s: return ''
    lines = [s[i:i + w] for i in range(0, len(s), w)]
    return eol.join(lines) + (eol if trailing else '')
def pem(s, eol, trailing, label='CERTIFICATE'):
    body = eol.join(s[i:i + 64] for i in range(0, len(s), 64))
    t = '-----BEGIN %s-----' % label + eol + (body + eol if body else '') + '-----END %s-----' % label
    return t + (eol if trailing else '')
def row(n):
    raw = bytes(n); p = base64.b64encode(raw).decode(); u = p.rstrip('='); us = base64.urlsafe_b64encode(raw).decode()
    return {'n': n, 'p': len(p), 'u': len(u), 'url_p': len(us), 'url_u': len(us.rstrip('=')), 'pads': len(p) - len(u),
        'w76c': len(wrap(p, 76, '\r\n', False)), 'w76ct': len(wrap(p, 76, '\r\n', True)), 'w64l': len(wrap(p, 64, '\n', False)), 'w64lt': len(wrap(p, 64, '\n', True)), 'w10l': len(wrap(p, 10, '\n', False)),
        'du': len('data:image/png;base64,' + p), 'js': len(json.dumps(p)), 'pem': len(pem(p, '\n', False)), 'pemt': len(pem(p, '\n', True)), 'pemc': len(pem(p, '\r\n', False)), 'u_w76c': len(wrap(u, 76, '\r\n', False))}
ns = list(range(0, 401)) + [511, 512, 513, 1000, 1023, 1024, 1025, 4095, 4096, 4097, 65535, 65536, 100000, 999999, 1000000, 1048576, 3000001]
out = {'rows': [row(n) for n in ns]}
rev = []
for n in list(range(0, 301)) + [1000, 4097, 100001]:
    raw = bytes((i * 7 + 3) % 256 for i in range(n)); p = base64.b64encode(raw).decode()
    rev.append({'n': n, 'padded': p, 'unpadded': p.rstrip('='), 'wrapped': wrap(p, 76, '\r\n', True), 'spaced': '  ' + ' '.join(p[i:i + 5] for i in range(0, len(p), 5)) + ' \n', 'url': base64.urlsafe_b64encode(raw).decode().rstrip('=')})
out['rev'] = rev
json.dump(out, open(os.path.join(os.path.dirname(__file__), 'b64_size_vectors.json'), 'w'), separators=(',', ':'))
print(len(out['rows']), 'size rows,', len(rev), 'reverse rows')
