"""Vectors for the Phase 3 engine functions (aggregate, rangeToCidr, coverBlock, relation) from Python ipaddress. Seeded, reproducible."""
import ipaddress, json, random
random.seed(20261213)
out = {"aggregate": [], "range": [], "cover": [], "relation": []}
def rnd_net(v):
    if v == 4:
        p = random.randint(8, 32); a = ipaddress.IPv4Address(random.getrandbits(32))
    else:
        p = random.randint(16, 128); a = ipaddress.IPv6Address(random.getrandbits(128))
    return ipaddress.ip_network((a, p), strict=False)
def near_nets(v, k):
    base = rnd_net(v)
    res = []
    for _ in range(k):
        p = random.randint(min(base.prefixlen + 0, base.max_prefixlen), min(base.prefixlen + 8, base.max_prefixlen))
        off = random.getrandbits(max(base.max_prefixlen - base.prefixlen, 1)) % (1 << (base.max_prefixlen - base.prefixlen))
        a = int(base.network_address) + off
        res.append(ipaddress.ip_network((ipaddress.ip_address(a) if v == 6 else ipaddress.IPv4Address(a), p), strict=False))
    return res
for _ in range(600):
    v = random.choice([4, 6]); k = random.randint(1, 12)
    nets = near_nets(v, k) if random.random() < .7 else [rnd_net(v) for _ in range(k)]
    agg = list(ipaddress.collapse_addresses(nets))
    out["aggregate"].append({"v": v, "in": [str(n) for n in nets], "out": [str(n) for n in agg]})
    lo = min(n.network_address for n in nets); hi = max(n.broadcast_address for n in nets)
    c = None
    for p in range(nets[0].max_prefixlen, -1, -1):
        cand = ipaddress.ip_network((lo, p), strict=False)
        if hi in cand: c = cand; break
    out["cover"].append({"v": v, "in": [str(n) for n in nets], "out": str(c)})
for _ in range(600):
    v = random.choice([4, 6]); n = 32 if v == 4 else 128
    a = random.getrandbits(n); b = a + random.choice([0, 1, 2, 5, 17, 255, 1000, 70000, random.getrandbits(n - 8 if n > 8 else 1)]) 
    b = min(b, (1 << n) - 1)
    A = ipaddress.ip_address(a) if v == 6 else ipaddress.IPv4Address(a); B = ipaddress.ip_address(b) if v == 6 else ipaddress.IPv4Address(b)
    out["range"].append({"v": v, "a": str(A), "b": str(B), "out": [str(x) for x in ipaddress.summarize_address_range(A, B)]})
for _ in range(1500):
    v = random.choice([4, 6]); x = near_nets(v, 2); a, b = x[0], x[1]
    if random.random() < .15: b = a
    if a == b: rel = "identical"
    elif a.supernet_of(b): rel = "a-contains-b"
    elif b.supernet_of(a): rel = "b-contains-a"
    else: rel = "disjoint"
    out["relation"].append({"v": v, "a": str(a), "b": str(b), "out": rel})
json.dump(out, open("tests/ip_phase3_vectors.json", "w"))
print({k: len(v) for k, v in out.items()})
