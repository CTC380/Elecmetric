#!/usr/bin/env python3
"""Independent reference vectors for tools/mapdist_engine.js (Distance Platform, Mode 04, Interactive Map Distance).
Web Mercator pixel positions use mpmath at 40 digits with a different expression from the engine (y = (1 - asinh(tan(phi))/pi)/2 * size), and tile
indices are the standard slippy-map floor(pixel/256). Anchors known from the slippy-map convention are included as well."""
import json, random
from mpmath import mp, mpf, tan, asinh, pi, radians, floor, atan, sinh, degrees
mp.dps = 40
random.seed(20261130)
def px(lat, lon, z):
    S = 256 * mpf(2) ** z
    return float((mpf(lon) + 180) / 360 * S), float((1 - asinh(tan(radians(mpf(lat)))) / pi) / 2 * S)
cases = []
for _ in range(250):
    z = random.randint(0, 19); lat = round(random.uniform(-85, 85), 6); lon = round(random.uniform(-180, 180), 6)
    x, y = px(lat, lon, z)
    cases.append({'lat': lat, 'lon': lon, 'z': z, 'x': x, 'y': y, 'tx': int(floor(mpf(x) / 256)), 'ty': int(floor(mpf(y) / 256))})
anchors = [{'lat': 0, 'lon': 0, 'z': 1, 'x': 256.0, 'y': 256.0, 'tx': 1, 'ty': 1}, {'lat': 0, 'lon': -180, 'z': 0, 'x': 0.0, 'y': 128.0, 'tx': 0, 'ty': 0},
           {'lat': 37.7749, 'lon': -122.4194, 'z': 10, 'tx': 163, 'ty': 395}, {'lat': 51.5074, 'lon': -0.1278, 'z': 10, 'tx': 511, 'ty': 340}, {'lat': 28.6139, 'lon': 77.2090, 'z': 10, 'tx': 713, 'ty': 428}, {'lat': -33.8688, 'lon': 151.2093, 'z': 10, 'tx': 940, 'ty': 614}]
for a in anchors:
    if 'x' not in a:
        x, y = px(a['lat'], a['lon'], a['z']); a['x'], a['y'] = x, y; a['tx2'] = int(floor(mpf(x) / 256)); a['ty2'] = int(floor(mpf(y) / 256))
json.dump({'cases': cases, 'anchors': anchors}, open('mapdist_vectors.json', 'w'))
print(len(cases), 'cases;', [(a['tx'], a['ty'], a.get('tx2'), a.get('ty2')) for a in anchors])
