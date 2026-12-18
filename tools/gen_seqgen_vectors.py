#!/usr/bin/env python3
"""Independent reference vectors for tools/seqgen_engine.js (Mode 06): terms, running sums, first differences and the text at each decimal precision are
made with plain Python Fractions (rounding half away from zero). Run: python3 tools/gen_seqgen_vectors.py -> tests/seqgen_vectors.json"""
import json, random
from fractions import Fraction as F
random.seed(20261207)
def fs(x): x=F(x); return f"{x.numerator}/{x.denominator}"
def txt(x):
    x=F(x)
    if x.denominator==1: return str(x.numerator)
    t=x.denominator
    for p in (2,5):
        while t%p==0: t//=p
    if t==1 and random.random()<.5:
        s=str(float(x))
        if 'e' not in s and F(s)==x: return s
    return f"{x.numerator}/{x.denominator}"
def rnd(places):
    a=abs(x:=x_) if False else None
def rc():
    k=random.random()
    return F(random.randint(-9,9)) if k<.6 else F(random.randint(-30,30),random.choice([2,3,4,5,8]))
def rnd_half_away(q,p):
    s=-1 if q<0 else 1; v=(abs(q)*10**p*2+1)//2; return s,v
def fixed(q,p):
    s,v=rnd_half_away(F(q),p); t=str(v).rjust(p+1,'0'); body=t[:len(t)-p]+('.'+t[len(t)-p:] if p else '')
    return ('-' if s<0 and v!=0 else '')+body
def exact(q):
    q=F(q)
    if q.denominator==1: return str(q.numerator)
    d=q.denominator; t=d
    for p in (2,5):
        while t%p==0: t//=p
    if t==1:
        p=1
        while (q*10**p).denominator!=1: p+=1
        return fixed(q,p)
    s=fixed(q,12); 
    if '.' in s: s=s.rstrip('0').rstrip('.')
    return s
def fmt(q,prec): return exact(q) if prec=='exact' else fixed(q,prec)
def seq(kind,v,n0,count):
    if kind=='arith': return [v['a1']+i*v['d'] for i in range(count)]
    if kind=='geo': return [v['a1']*v['r']**i for i in range(count)]
    if kind=='rec':
        T=[v['a0'],v['a1']]
        while len(T)<count: T.append(v['p']*T[-1]+v['q']*T[-2])
        return T[:count]
    c=[v.get('c'+str(j),F(0)) for j in range(5)]; return [sum(c[j]*F(n0+i)**j for j in range(5)) for i in range(count)]
V={'gen':[],'bad':[]}
for _ in range(260):
    kind=random.choice(['arith','geo','rec','poly']); n0=random.choice([1,1,0,2,-3,5]); count=random.randint(2,30); prec=random.choice(['exact',0,1,2,3,4,6,8,12])
    if kind=='arith': v={'a1':rc(),'d':rc()}
    elif kind=='geo': v={'a1':rc(),'r':random.choice([F(2),F(3),F(-2),F(1,2),F(-1,3),F(3,2),F(1),F(0),F(-1),F(10),F(5,4)])}; count=min(count,25)
    elif kind=='rec': v={'a0':rc(),'a1':rc(),'p':random.choice([F(1),F(2),F(-1),F(1,2),F(0),F(3)]),'q':random.choice([F(1),F(2),F(-1),F(0),F(1,3),F(-2)])}; count=min(count,25)
    else: v={'c'+str(j):(rc() if random.random()<.6 else F(0)) for j in range(5)}
    T=seq(kind,v,n0,count)
    if any(len(str(abs(x.numerator)))>40 or len(str(x.denominator))>40 for x in T): continue
    cum=[sum(T[:i+1]) for i in range(count)]; dif=[None]+[T[i]-T[i-1] for i in range(1,count)]
    findN=n0+random.randint(0,60)
    nthv=seq(kind,v,n0,findN-n0+1)[-1]
    if kind=='geo' and len(str(abs(nthv.numerator)))>3000: continue
    inp={'type':kind,'n0':n0,'count':count,'precision':str(prec),'findN':findN}
    for k,x in v.items(): inp[k]=txt(x)
    V['gen'].append([inp,{'terms':[fs(x) for x in T],'cum':[fs(x) for x in cum],'diff':[None if x is None else fs(x) for x in dif],'nth':fs(nthv),'tt':[fmt(x,prec) for x in T],'tc':[fmt(x,prec) for x in cum],'td':[None if x is None else fmt(x,prec) for x in dif]}])
V['bad']=[[{'type':'x'},'type'],[{'type':'arith','a1':'2'},'field'],[{'type':'arith','a1':'abc','d':'1'},'field'],[{'type':'geo','a1':'2','r':'1/0'},'field'],[{'type':'arith','a1':'1','d':'1','count':'1'},'count'],[{'type':'arith','a1':'1','d':'1','count':'501'},'count'],[{'type':'arith','a1':'1','d':'1','n0':'2000'},'n0'],[{'type':'arith','a1':'1','d':'1','precision':'13'},'precision'],[{'type':'arith','a1':'1','d':'1','precision':'2.5'},'precision'],[{'type':'arith','a1':'1','d':'1','findN':'-5'},'findN'],[{'type':'arith','a1':'1','d':'1','findN':'2000000000'},'findN'],[{'type':'rec','a0':'0','a1':'1','p':'1'},'field']]
json.dump(V,open('tests/seqgen_vectors.json','w'),ensure_ascii=False,separators=(',',':'))
print({k:len(v) for k,v in V.items()})
