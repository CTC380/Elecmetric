"""Independent vectors for the image engine (Mode 04). Pillow writes and reads the images; the JS parser must agree. Run: python3 tests/gen_b64_image_vectors.py"""
import io, json, base64, struct, zlib, os
from PIL import Image, ExifTags
out = []
def b64(b): return base64.b64encode(b).decode()
def add(name, data, **exp):
    im = Image.open(io.BytesIO(data)); exp.setdefault('width', im.size[0]); exp.setdefault('height', im.size[1])
    out.append({'name': name, 'b64': b64(data), 'expect': exp})
def save(im, fmt, **kw):
    f = io.BytesIO(); im.save(f, fmt, **kw); return f.getvalue()
def pat(w, h, mode='RGB'):
    im = Image.new(mode, (w, h)); px = im.load()
    for y in range(h):
        for x in range(w):
            v = (x * 7 + y * 13) % 256
            px[x, y] = {'RGB': (v, 255 - v, (x * y) % 256), 'RGBA': (v, 255 - v, 128, (x * 5) % 256), 'L': v, 'LA': (v, (x * 9) % 256), 'P': v % 16}[mode]
    return im
for mode in ['RGB', 'RGBA', 'L', 'LA']:
    d = save(pat(37, 23, mode), 'PNG'); add('png-' + mode, d, format='PNG', alpha=mode in ('RGBA', 'LA'), frames=1)
p = pat(20, 11, 'P'); p.putpalette([i % 256 for i in range(768)]); add('png-P', save(p, 'PNG'), format='PNG', alpha=False)
add('png-P-trns', save(p, 'PNG', transparency=3), format='PNG', alpha=True)
add('png-1x1', save(Image.new('RGB', (1, 1), (1, 2, 3)), 'PNG'), format='PNG', alpha=False)
ap = [pat(16, 9, 'RGBA').rotate(a) for a in (0, 90, 180)]
add('apng', save(ap[0], 'PNG', save_all=True, append_images=ap[1:], duration=50, loop=0), format='PNG', alpha=True, frames=3, animated=True)
for q, prog in [(85, False), (60, True)]:
    add('jpeg-%d-%s' % (q, 'prog' if prog else 'base'), save(pat(41, 29), 'JPEG', quality=q, progressive=prog), format='JPEG', alpha=False, progressive=prog)
add('jpeg-gray', save(pat(30, 20, 'L'), 'JPEG'), format='JPEG', alpha=False)
add('jpeg-cmyk', save(pat(30, 20).convert('CMYK'), 'JPEG'), format='JPEG', alpha=False)
for o in (1, 3, 6, 8):
    ex = Image.Exif(); ex[0x0112] = o; add('jpeg-exif-orient%d' % o, save(pat(40, 24), 'JPEG', exif=ex.tobytes()), format='JPEG', orientation=o, exif=True, gps=False, width=40, height=24)
ex = Image.Exif(); ex[0x0112] = 1; g = ex.get_ifd(0x8825); g[1] = 'N'; g[2] = (28.0, 36.0, 0.0); g[3] = 'E'; g[4] = (77.0, 12.0, 0.0); ex[0x8825] = g
d = save(pat(40, 24), 'JPEG', exif=ex.tobytes()); chk = Image.open(io.BytesIO(d)).getexif().get_ifd(0x8825); assert chk.get(2), 'Pillow did not write GPS'
add('jpeg-gps', d, format='JPEG', exif=True, gps=True, orientation=1, width=40, height=24)
add('gif-single', save(pat(33, 21, 'P'), 'GIF'), format='GIF', frames=1, animated=False)
fr = [pat(18, 12, 'RGB').rotate(a) for a in (0, 90, 180, 270)]
add('gif-anim', save(fr[0], 'GIF', save_all=True, append_images=fr[1:], duration=40, loop=0, disposal=2), format='GIF', animated=True, frames=4)
add('gif-trns', save(pat(10, 10, 'P'), 'GIF', transparency=0), format='GIF', alpha=True)
add('webp-lossy', save(pat(45, 31), 'WEBP', quality=70), format='WebP', alpha=False)
add('webp-lossless', save(pat(45, 31), 'WEBP', lossless=True), format='WebP', alpha=False)
add('webp-lossy-alpha', save(pat(45, 31, 'RGBA'), 'WEBP', quality=70), format='WebP', alpha=True)
add('webp-lossless-alpha', save(pat(45, 31, 'RGBA'), 'WEBP', lossless=True), format='WebP', alpha=True)
wf = [pat(20, 14).rotate(a) for a in (0, 90, 180)]
add('webp-anim', save(wf[0], 'WEBP', save_all=True, append_images=wf[1:], duration=60, loop=0, lossless=True), format='WebP', animated=True, frames=3)
add('webp-big-dims', save(Image.new('RGB', (3000, 17), (9, 9, 9)), 'WEBP'), format='WebP')
add('bmp-24', save(pat(25, 17), 'BMP'), format='BMP', bpp=24)
add('bmp-8', save(p, 'BMP'), format='BMP', bpp=8)
add('bmp-32', save(pat(25, 17, 'RGBA'), 'BMP'), format='BMP', bpp=32)
d = bytearray(save(pat(25, 17), 'BMP')); d[22:26] = struct.pack('<i', -17); out.append({'name': 'bmp-topdown', 'b64': b64(bytes(d)), 'expect': {'format': 'BMP', 'width': 25, 'height': 17}})
svgs = {
 'svg-basic': ('<svg xmlns="http://www.w3.org/2000/svg" width="120" height="80" viewBox="0 0 120 80"><rect width="120" height="80" fill="#036"/></svg>', 120, 80, False),
 'svg-viewbox-only': ('<?xml version="1.0"?>\n<!-- c -->\n<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 32"><circle cx="5" cy="5" r="4"/></svg>', 64, 32, False),
 'svg-px': ('<svg xmlns="http://www.w3.org/2000/svg" width="48px" height="24px"><path d="M0 0"/></svg>', 48, 24, False),
 'svg-script': ('<svg xmlns="http://www.w3.org/2000/svg" width="10" height="10"><script>alert(1)</script></svg>', 10, 10, True),
 'svg-onload': ('<svg xmlns="http://www.w3.org/2000/svg" width="10" height="10" onload="alert(1)"></svg>', 10, 10, True),
 'svg-foreign': ('<svg xmlns="http://www.w3.org/2000/svg" width="10" height="10"><foreignObject><div>x</div></foreignObject></svg>', 10, 10, True),
 'svg-external': ('<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="10" height="10"><image xlink:href="http://example.com/a.png"/></svg>', 10, 10, True),
 'svg-internal-ref': ('<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="10" height="10"><defs><g id="a"/></defs><use xlink:href="#a"/></svg>', 10, 10, False),
 'svg-entity': ('<?xml version="1.0"?><!DOCTYPE svg [<!ENTITY a "aaaa">]><svg xmlns="http://www.w3.org/2000/svg" width="10" height="10">&a;</svg>', 10, 10, True),
}
for k, (s, w, h, risky) in svgs.items(): out.append({'name': k, 'b64': b64(s.encode()), 'expect': {'format': 'SVG', 'width': w, 'height': h, 'risky': risky}})
out.append({'name': 'svg-bom-utf8', 'b64': b64(b'\xef\xbb\xbf' + svgs['svg-basic'][0].encode()), 'expect': {'format': 'SVG', 'width': 120, 'height': 80, 'risky': False}})
notimg = {'text': b'hello world', 'pdf': b'%PDF-1.4\n%\xe2\xe3\xcf\xd3\n', 'zip': b'PK\x03\x04' + bytes(30), 'html': b'<html><svg></svg></html>', 'empty': b'', 'riff-wav': b'RIFF\x24\x00\x00\x00WAVEfmt ' + bytes(20)}
for k, v in notimg.items(): out.append({'name': 'not-' + k, 'b64': b64(v), 'expect': {'format': None}})
json.dump(out, open(os.path.join(os.path.dirname(__file__), 'b64_image_vectors.json'), 'w'))
print(len(out), 'vectors')
