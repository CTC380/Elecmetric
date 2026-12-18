"""Font fixtures for Mode 05, built with fontTools (independent of the JS parsers). Run: python3 tests/gen_b64_dataurl_vectors.py"""
import io, json, base64, os, glob
from fontTools import subset
from fontTools.ttLib import TTFont
def sub(path, flavor=None, text='Aa 1'):
    opts = subset.Options(); opts.flavor = flavor; opts.layout_features = []; opts.name_IDs = [1, 2]; opts.notdef_outline = True
    f = TTFont(path, fontNumber=0); s = subset.Subsetter(opts); s.populate(text=text); s.subset(f)
    out = io.BytesIO(); f.flavor = flavor; f.save(out); return out.getvalue()
dj = glob.glob('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf')[0]
inter = [p for p in glob.glob('/usr/share/fonts/opentype/inter/*.otf')][0]
out = {}
for k, (p, fl) in {'ttf': (dj, None), 'woff': (dj, 'woff'), 'otf': (inter, None)}.items():
    d = sub(p, fl); chk = TTFont(io.BytesIO(d)); out[k] = {'b64': base64.b64encode(d).decode(), 'tables': len(chk.reader.tables) if hasattr(chk.reader, 'tables') else None, 'size': len(d), 'family': chk['name'].getDebugName(1)}
    print(k, len(d), out[k]['tables'])
json.dump(out, open(os.path.join(os.path.dirname(__file__), 'b64_dataurl_fonts.json'), 'w'))
