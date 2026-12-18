# Independent reference vectors for the Elecmetric IP engine. Uses only Python's ipaddress module (no JS).
import ipaddress, json, random
random.seed(20261203)
out = {"v4": [], "v6": [], "mask": [], "split": [], "range": [], "class": [], "vlsm": [], "parse_bad": []}

def v4_case(addr, p):
    n = ipaddress.ip_network(f"{addr}/{p}", strict=False)
    total = n.num_addresses
    if p == 32: first = last = int(n.network_address); usable = 1
    elif p == 31: first = int(n.network_address); last = int(n.broadcast_address); usable = 2
    else: first = int(n.network_address) + 1; last = int(n.broadcast_address) - 1; usable = total - 2
    return {"ip": addr, "p": p, "network": str(n.network_address), "broadcast": str(n.broadcast_address),
            "mask": str(n.netmask), "wildcard": str(n.hostmask), "total": str(total), "usable": str(usable),
            "first": str(ipaddress.ip_address(first)), "last": str(ipaddress.ip_address(last)),
            "ptr": ipaddress.ip_address(addr).reverse_pointer}
fixed = [("192.168.1.10",24),("192.168.1.130",26),("10.0.0.1",30),("10.0.0.0",31),("10.0.0.1",31),("192.168.1.10",32),("0.0.0.0",0),("255.255.255.255",32),("255.255.255.255",0),("172.16.5.9",12),("8.8.8.8",29)]
for a,p in fixed: out["v4"].append(v4_case(a,p))
for _ in range(1500):
    a = str(ipaddress.IPv4Address(random.getrandbits(32))); p = random.randint(0,32)
    out["v4"].append(v4_case(a,p))
for p in range(0,33):
    out["mask"].append({"p": p, "mask": str(ipaddress.ip_network(f"0.0.0.0/{p}").netmask), "wildcard": str(ipaddress.ip_network(f"0.0.0.0/{p}").hostmask)})

def v6_case(addr, p):
    n = ipaddress.ip_network(f"{addr}/{p}", strict=False)
    ip = ipaddress.IPv6Address(addr)
    return {"ip": addr, "p": p, "network": str(n.network_address), "last": str(n.broadcast_address),
            "compressed": ip.compressed, "exploded": ip.exploded, "total": str(n.num_addresses), "ptr": ip.reverse_pointer}
for a,p in [("2001:db8:abcd:0012::1",64),("2001:db8:1::1",64),("2001:0db8:0000::1",128),("::",0),("::1",128),("ffff:ffff:ffff:ffff:ffff:ffff:ffff:ffff",1),("2001:db8:0:0:1:0:0:1",96),("::ffff:192.0.2.1",96),("1:0:0:2:0:0:0:3",48),("2001:0:0:1:0:0:0:1",64),("0:0:0:1:0:0:0:0",32)]:
    out["v6"].append(v6_case(a,p))
for _ in range(1500):
    g = [random.choice([0,0,0,random.getrandbits(16),random.getrandbits(4)]) for _ in range(8)]
    a = ":".join(f"{x:x}" for x in g); p = random.randint(0,128)
    out["v6"].append(v6_case(a,p))

for _ in range(300):
    p = random.randint(0,28); a = str(ipaddress.IPv4Address(random.getrandbits(32))); n = ipaddress.ip_network(f"{a}/{p}", strict=False)
    q = random.randint(p, min(32, p+6))
    out["split"].append({"v":4,"net":str(n.network_address),"p":p,"q":q,"blocks":[str(x) for x in list(n.subnets(new_prefix=q))[:64]],"count":str(2**(q-p))})
for _ in range(200):
    p = random.randint(0,120); g=[random.getrandbits(16) for _ in range(8)]; a=":".join(f"{x:x}" for x in g); n = ipaddress.ip_network(f"{a}/{p}", strict=False)
    q = random.randint(p, min(128, p+6))
    out["split"].append({"v":6,"net":str(n.network_address),"p":p,"q":q,"blocks":[str(x) for x in list(n.subnets(new_prefix=q))[:64]],"count":str(2**(q-p))})
for _ in range(500):
    s = random.getrandbits(32); e = min(2**32-1, s + random.choice([0,1,5,100,1000,100000,random.getrandbits(30)]))
    out["range"].append({"start": str(ipaddress.IPv4Address(s)), "end": str(ipaddress.IPv4Address(e)),
        "cidrs": [str(x) for x in ipaddress.summarize_address_range(ipaddress.IPv4Address(s), ipaddress.IPv4Address(e))]})

samples4 = ["0.0.0.0","0.1.2.3","10.1.1.1","100.64.0.1","100.127.255.255","100.128.0.0","127.0.0.1","169.254.1.1","172.15.255.255","172.16.0.0","172.31.255.255","172.32.0.0","192.0.0.1","192.0.0.9","192.0.0.10","192.0.0.170","192.0.2.5","192.31.196.7","192.52.193.1","192.88.99.2","192.168.5.5","192.175.48.1","198.18.0.1","198.19.255.255","198.20.0.0","198.51.100.9","203.0.113.77","224.0.0.1","239.1.1.1","240.0.0.1","255.255.255.255","8.8.8.8","1.1.1.1","93.184.216.34","223.255.255.255"]
for a in samples4:
    ip = ipaddress.IPv4Address(a); out["class"].append({"v":4,"addr":a,"is_global":ip.is_global,"is_multicast":ip.is_multicast,"is_loopback":ip.is_loopback,"is_link_local":ip.is_link_local})
samples6 = ["::","::1","::ffff:1.2.3.4","64:ff9b::1.2.3.4","64:ff9b:1::1","100::1","2001::1","2001:1::1","2001:1::2","2001:1::3","2001:2::1","2001:3::1","2001:4:112::1","2001:10::1","2001:20::1","2001:30::1","2001:db8::1","2002:c000:204::1","2620:4f:8000::1","3fff::1","5f00::1","fc00::1","fd12:3456::1","fe80::1","ff02::1","2606:4700::1111","2a00:1450:4001::200e","4000::1","8000::1"]
for a in samples6:
    ip = ipaddress.IPv6Address(a); out["class"].append({"v":6,"addr":a,"is_global":ip.is_global,"is_multicast":ip.is_multicast,"is_loopback":ip.is_loopback,"is_link_local":ip.is_link_local})

import math
for _ in range(400):
    pp = random.randint(16,26); a=str(ipaddress.IPv4Address(random.getrandbits(32))); parent = ipaddress.ip_network(f"{a}/{pp}", strict=False)
    reqs=[{"name":f"N{i}","hosts":random.choice([1,2,2,3,5,10,12,25,50,100,200,500,1000])} for i in range(random.randint(1,8))]
    res = random.choice([0,0,1,2])
    exp=[]
    for r in reqs:
        need=r["hosts"]+res; k=2
        while 2**k-2<need: k+=1
        exp.append(32-k)
    out["vlsm"].append({"parent":str(parent),"reqs":reqs,"reserved":res,"prefixes":exp})

for bad in ["","1.2.3","1.2.3.4.5","256.1.1.1","1.2.3.-4","01.2.3.4","1.2.3.04"," 1..2.3","a.b.c.d","1.2.3.4/","300.1.1.1"]:
    out["parse_bad"].append({"s":bad,"v":4})
for bad in [":::","1::2::3","12345::1","g::1","1:2:3:4:5:6:7:8:9","1:2:3:4:5:6:7","::1:2:3:4:5:6:7:8","1:2:3:4:5:6:7::8","2001:db8::1%eth0",":1:2:3:4:5:6:7","1::1.2.3","1.2.3.4"]:
    out["parse_bad"].append({"s":bad,"v":6})
json.dump(out, open("tests/ip_vectors.json","w"))
print({k:len(v) for k,v in out.items()})
