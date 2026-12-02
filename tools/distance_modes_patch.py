"""Rewrites the Distance Calculator mode strip so every page links all eight modes.
Used by each tools/build_*_page.py just before the page is written, and runnable on built pages:
    python3 tools/distance_modes_patch.py            (patches every calculators/*/index.html in the distance family)"""
import re, os, sys
MODES = [('2d-distance-calculator', 'Mode 01 \u00b7 2D Distance'), ('3d-distance-calculator', 'Mode 02 \u00b7 3D Distance'),
         ('latitude-longitude-distance-calculator', 'Mode 03 \u00b7 GPS &amp; Geographical Distance'), ('map-distance-calculator', 'Mode 04 \u00b7 Interactive Map Distance'),
         ('midpoint-and-direction-calculator', 'Mode 05 \u00b7 Midpoint, Direction &amp; Coordinate Analysis'), ('distance-metrics-calculator', 'Mode 06 \u00b7 Advanced Distance Metrics'),
         ('polyline-route-distance-calculator', 'Mode 07 \u00b7 Polyline &amp; Route Distance'), ('engineering-surveying-distance-calculator', 'Mode 08 \u00b7 Engineering &amp; Surveying Distance')]
def apply(html, slug):
    chips = ''.join(('<a class="chip on" href="../%s/" aria-current="page">%s</a>' if s == slug else '<a class="chip" href="../%s/">%s</a>') % (s, t) for s, t in MODES)
    nav = '<nav class="fmodes" aria-label="Distance Calculator modes"><span class="ns-l">Distance &amp; Coordinate Measurement</span>' + chips + '</nav>'
    return re.sub(r'<nav class="fmodes" aria-label="Distance Calculator modes">.*?</nav>', lambda m: nav, html, count=1, flags=re.S)
if __name__ == '__main__':
    root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
    for s, _ in MODES:
        p = os.path.join(root, 'calculators', s, 'index.html')
        h = open(p, encoding='utf-8').read(); open(p, 'w', encoding='utf-8').write(apply(h, s)); print('patched', s)
