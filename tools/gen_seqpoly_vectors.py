#!/usr/bin/env python3
"""Independent reference vectors for tools/seqpoly_engine.js (Mode 05). Polynomials are built from known coefficients; terms, repeated differences,
sums and next terms are produced by plain Python Fractions (direct evaluation, direct summation). Run: python3 tools/gen_seqpoly_vectors.py -> tests/seqpoly_vectors.json"""
import json, random
from fractions import Fraction as F
random.seed(20261206)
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
def rc():
    k=random.random()
    return F(random.randint(-7,7)) if k<.7 else F(random.randint(-15,15),random.choice([2,3,4,6]))
def ev(c,x): return sum(ci*x**i for i,ci in enumerate(c))
def diffs(T):
    rows=[T[:]]
    while len(rows[-1])>1 and any(v!=0 for v in rows[-1]):
        l=rows[-1]; rows.append([l[i+1]-l[i] for i in range(len(l)-1)])
    return rows
V={'list':[],'listBad':[],'formula':[],'formulaBad':[]}
for _ in range(240):
    deg=random.choice([0,1,2,2,3,3,4,5]); c=[rc() for _ in range(deg+1)]
    if deg>0 and c[deg]==0: c[deg]=F(random.choice([1,2,-1,3]))
    n0=random.choice([1,1,1,0,2,-3]); N=random.randint(deg+3,deg+9)
    known=list(range(N))
    if random.random()<.4:
        keep=sorted(random.sample(range(N),random.randint(max(deg+2,3),N)))
        known=keep
    T=[ev(c,F(n0+i)) for i in range(N)]
    toks=[txt(T[i]) if i in known else random.choice(['?','_','x']) for i in range(N)]
    fn=n0+random.randint(0,30)+ (random.randint(10**5,10**9-100) if random.random()<.15 else 0); cnt=fn-n0+1
    nth=ev(c,F(fn))
    # sum by direct addition when small, else by Faulhaber via Python sympy-free closed form check using finite-difference-free method: Lagrange not needed; use exact power sums with Bernoulli via fractions
    if cnt<=3000: sm=sum(ev(c,F(n0+i)) for i in range(cnt))
    else:
        # sum_{i=0}^{cnt-1} (n0+i)^j via sympy for large counts
        import sympy
        x=sympy.Symbol('x'); sm=F(0)
        for j,cj in enumerate(c):
            s_=sympy.summation((n0+x)**j,(x,0,cnt-1)); sm+=cj*F(int(s_.p),int(s_.q))
    nxt=[ev(c,F(n0+N+i)) for i in range(5)]
    d=diffs(T)
    V['list'].append([random.choice([', ',' ','\n']).join(toks),n0,fn,{'deg':deg,'coef':[fs(x) for x in c],'terms':[fs(x) for x in T],'nth':fs(nth),'sum':fs(sm),'next':[fs(x) for x in nxt],'diff':[[fs(v) for v in r] for r in d],'confirms':len(known)-deg-1,'filled':[i for i in range(N) if i not in known]}])
for t in ['1, 2, 4, 8, 16, 32','0, 1, 1, 2, 3, 5, 8, 13','2, 4, 8, 16, 32, 64, 128','1, 4, 9, 16, 26','1, 3, 2, 5, 4, 7, 6','5, 5, 5, 6']: V['listBad'].append([t,'notPolynomial'])
for t in ['','5','1, 2','1, ?, 3','1, 2, abc, 4','1/0, 2, 3']: V['listBad'].append([t,'error'])
for _ in range(80):
    deg=random.randint(0,4); c=[rc() for _ in range(5)]
    for j in range(deg+1,5): c[j]=F(0)
    n0=random.choice([1,1,0,2,-2]); cnt=random.randint(2,15); fn=n0+random.randint(0,40)
    d=deg
    while d>0 and c[d]==0: d-=1
    T=[ev(c,F(n0+i)) for i in range(max(cnt,d+2))]
    cc=sum(ev(c,F(n0+i)) for i in range(fn-n0+1))
    V['formula'].append([{'c4':txt(c[4]) if c[4]!=0 or random.random()<.5 else '','c3':txt(c[3]),'c2':txt(c[2]),'c1':txt(c[1]),'c0':txt(c[0]),'n0':n0,'count':cnt,'findN':fn},{'deg':d,'coef':[fs(x) for x in c[:d+1]],'terms':[fs(x) for x in T],'nth':fs(ev(c,F(fn))),'sum':fs(cc),'diff':[[fs(v) for v in r] for r in diffs(T)]}])
V['formulaBad']=[[{'c1':'abc'},'error'],[{'c1':'1','count':'1'},'error'],[{'c1':'1','count':'61'},'error'],[{'c1':'1','n0':'5000'},'error'],[{'c1':'1','findN':'-3','n0':1},'error'],[{'c1':'1/0'},'error']]
json.dump(V,open('tests/seqpoly_vectors.json','w'),ensure_ascii=False,separators=(',',':'))
print({k:len(v) for k,v in V.items()})
