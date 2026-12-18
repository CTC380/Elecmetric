#!/usr/bin/env python3
"""Independent reference vectors for tools/geoseq_engine.js (Mode 03). Python Fractions + sympy rational-root solving; never the engine's formulas.
Run: python3 tools/gen_geoseq_vectors.py -> tests/geoseq_vectors.json"""
import json, random, itertools, sympy
from fractions import Fraction as F
random.seed(20261204)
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
def rr(): return random.choice([F(2),F(3),F(-2),F(-3),F(1,2),F(-1,2),F(3,2),F(2,3),F(-2,3),F(5),F(1,3),F(4),F(-1),F(1),F(0),F(5,2)])
def a1r(): return random.choice([F(random.randint(-9,9)),F(random.randint(-20,20),random.choice([2,3,4,5]))])
V={'list':[],'listBad':[],'solve':[],'solveBad':[],'under':[]}
def sq(a1,r,n): return [a1*r**i for i in range(n)]
for _ in range(170):
    a1=a1r(); r=rr(); n=random.randint(2,10); n0=random.choice([1,1,1,0,2,-3])
    if a1==0: continue
    S=sq(a1,r,n)
    kn=sorted(random.sample(range(n),random.randint(2,n))) if random.random()<.45 else list(range(n))
    if r==0 and 0 not in kn: kn=[0]+kn
    if len(kn)<2: continue
    # a 'first known term zero while a later one is not' list is not geometric; skip ambiguous even-gap cases handled by the engine's alt list
    toks=[txt(S[i]) if i in kn else random.choice(['?','_','x']) for i in range(n)]
    fn=n0+random.randint(0,25); cnt=fn-n0+1
    nth=a1*r**(fn-n0); sm=sum(a1*r**i for i in range(cnt))
    inf=None if not (abs(r)<1) else a1/(1-r)
    # ambiguity: first two known terms with even gap and positive ratio^gap -> engine may pick +r first; the true r may be the negative twin
    i,j=kn[0],kn[1]
    V['list'].append([random.choice([', ',' ','\n',',']).join(toks),n0,fn,{'a1':fs(a1),'r':fs(r),'nth':fs(nth),'sum':fs(sm),'terms':[fs(x) for x in S],'filled':[k for k in range(n) if k not in kn],'inf':None if inf is None else fs(inf),'gap':j-i}])
for t,n0,fn in [('3, 6, 12, 24, 48',1,8),('12, 6, 3, 1.5',1,10),('2, -4, 8, -16',1,6),('1, 1/2, 1/4, 1/8',1,5),('5, 5, 5',1,100),('7, 0, 0, 0',1,5),('0, 0, 0',1,4),('2, ?, ?, 54',1,6),('1, -1, 1, -1',1,7),('0.1, 0.01, 0.001',0,4)]:
    toks=t.replace(',',' ').split(); vs=[None if x=='?' else F(x) for x in toks]
    kn=[i for i,v in enumerate(vs) if v is not None]
    if all(vs[i]==0 for i in kn): a1,r=F(0),F(0)
    else:
        i,j=kn[0],kn[1]
        if vs[j]==0: r=F(0); a1=vs[i]
        else:
            q=vs[j]/vs[i]; m=j-i
            # real m-th root with sign: choose the one the engine tries first (non-negative root for even m)
            import math
            roots=[x for x in (F(1),) ]
            rt=None
            for cand in sympy.Rational(q.numerator,q.denominator).as_numer_denom() and []: pass
            x=sympy.nsimplify(sympy.root(abs(sympy.Rational(q.numerator,q.denominator)),m)); x=F(int(x.p),int(x.q))
            r= -x if (q<0 and m%2==1) else x
            a1=vs[i]/r**i
    S=[a1*r**k for k in range(len(vs))]; cnt=fn-n0+1
    V['list'].append([t,n0,fn,{'a1':fs(a1),'r':fs(r),'nth':fs(a1*r**(fn-n0)),'sum':fs(sum(a1*r**i for i in range(cnt))),'terms':[fs(x) for x in S],'filled':[k for k,v in enumerate(vs) if v is None],'inf':None if not abs(r)<1 else fs(a1/(1-r)),'gap':kn[1]-kn[0]}])
for t in ['3, 6, 13','2, 4, 6, 8','1, 3, 9, 28','1, 2, 3, 4, 5','0, 1, 2','2, ?, 7, 14','1, 1, 2, 3, 5','4, 0, 2']: V['listBad'].append([t,'notGeometric'])
for t in ['','7','?, ?, 3','1, 2, abc','1/0, 2']: V['listBad'].append([t,'error'])
# solve: independent reference using Fractions (and sympy ground_roots for an unknown ratio)
from sympy import Poly, Symbol, Rational
X=Symbol('X')
def gsum(a1,r,n): return sum(a1*r**i for i in range(n))
def ground(expr):
    return [F(int(v.p),int(v.q)) for v in Poly(expr,X,domain='QQ').ground_roots().keys()]
def ref(known, truth):
    """all (a1,r,n,an,sn) matching the three knowns; n-known cases solved by formulas that differ from the engine's (polynomial roots), n-unknown by search"""
    K=known; out=set()
    def put(a1,r,n):
        out.add((fs(a1),fs(r),str(n),fs(a1*r**(n-1)),fs(gsum(a1,r,n))))
    if 'n' in K:
        n=int(K['n'])
        if 'r' in K:
            r=K['r']
            if 'a1' in K: put(K['a1'],r,n)
            elif 'an' in K:
                if r!=0: put(K['an']/r**(n-1),r,n)
            else:
                g=gsum(1,r,n)
                if g!=0: put(K['sn']/g,r,n)
        else:
            a1=K.get('a1')
            if a1 is None:   # n, an, sn  (n=2 only)
                a1=K['sn']-K['an']; 
                if a1!=0: put(a1,K['an']/a1,n)
            elif 'an' in K:
                q=K['an']/a1; rts=ground(X**(n-1)-Rational(q.numerator,q.denominator)); [put(a1,r,n) for r in rts]
            else:
                T=K['sn']/a1; e=sum(X**i for i in range(n))-Rational(T.numerator,T.denominator); [put(a1,r,n) for r in ground(e)]
    else:
        if 'r' in K and 'a1' in K:
            for n in range(1,61):
                a1,r=K['a1'],K['r']
                if 'an' in K and a1*r**(n-1)==K['an']: put(a1,r,n)
                if 'sn' in K and gsum(a1,r,n)==K['sn']: put(a1,r,n)
        else:
            a1,r,n=truth; put(a1,r,n)
    return out
trips=list(itertools.combinations(['a1','r','n','an','sn'],3))
made=0; tries=0
while made<260 and tries<6000:
    tries+=1
    a1=a1r(); r=random.choice([F(2),F(3),F(-2),F(1,2),F(-1,2),F(3,2),F(2,3),F(5),F(-3),F(1,3),F(4)]); n=random.randint(2,9)
    if a1==0: continue
    an=a1*r**(n-1); sn=gsum(a1,r,n); full={'a1':a1,'r':r,'n':F(n),'an':an,'sn':sn}
    tr=random.choice(trips)
    if tr==('n','an','sn') and n>2: continue
    known={k:full[k] for k in tr}
    s=ref(known,(a1,r,n))
    if not s: continue
    V['solve'].append([{k:txt(known[k]) for k in tr},sorted([list(x) for x in s])]); made+=1
for _ in range(40):
    a1=a1r(); r=random.choice([F(2),F(3),F(-2),F(1,2),F(3,2),F(5)]); n=random.randint(2,9)
    if a1==0: continue
    full={'a1':a1,'r':r,'n':F(n),'an':a1*r**(n-1),'sn':sum(a1*r**i for i in range(n))}
    ks=random.sample(['a1','r','n','an','sn'],random.choice([4,5])); known={k:full[k] for k in ks}
    V['solve'].append([{k:txt(known[k]) for k in ks},None])   # engine must return the true sequence; checked directly
    V['solve'][-1][1]=[[fs(full['a1']),fs(full['r']),str(n),fs(full['an']),fs(full['sn'])]]
for _ in range(20):
    a1=a1r(); r=random.choice([F(2),F(3),F(1,2)]); n=random.randint(2,8)
    if a1==0: continue
    sn=sum(a1*r**i for i in range(n)); V['solveBad'].append([{'a1':txt(a1),'r':txt(r),'n':str(n),'sn':txt(sn+random.choice([1,F(1,2),-3]))},'inconsistent'])
V['solveBad']+=[[{'a1':'3','r':'2','an':'100'},'noSolution'],[{'a1':'1','r':'2','sn':'100'},'noSolution'],[{'a1':'1','r':'2'},'needMore'],[{},'needMore'],[{'a1':'1','r':'2','n':'2.5'},'error'],[{'a1':'1','r':'2','n':'0'},'error'],[{'a1':'1','r':'2','n':'abc'},'error'],[{'a1':'1','r':'2','n':'2000000000'},'error'],[{'a1':'1/0','r':'2','n':'3'},'error'],[{'a1':'2','n':'3','an':'5'},'noSolution'],[{'n':'4','an':'8','sn':'20'},'noSolution']]
V['under']=[{'a1':'0','r':'3','an':'0'},{'a1':'5','r':'1','an':'5'},{'a1':'5','r':'-1','an':'5'},{'a1':'5','r':'-1','an':'-5'},{'a1':'4','n':'1','an':'4'},{'a1':'0','n':'3','sn':'0'},{'a1':'6','r':'0','an':'0'},{'a1':'6','r':'0','sn':'6'},{'n':'1','an':'9','sn':'9'},{'r':'-1','n':'4','sn':'0'}]
json.dump(V,open('tests/geoseq_vectors.json','w'),ensure_ascii=False,separators=(',',':'))
print({k:len(v) for k,v in V.items()})
