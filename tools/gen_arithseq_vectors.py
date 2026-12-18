#!/usr/bin/env python3
"""Independent reference vectors for tools/arithseq_engine.js (Number Sequence Calculator, Mode 02).
Uses Python's exact Fraction type and a generic linear solver (brute force over n), never the engine's closed forms.
Run:  python3 tools/gen_arithseq_vectors.py   ->  tests/arithseq_vectors.json"""
import json, random, itertools
from fractions import Fraction as F
random.seed(20261203)
def fs(x): x=F(x); return f"{x.numerator}/{x.denominator}"
def txt(x):  # how a person might type it
    x=F(x)
    if x.denominator==1: return str(x.numerator)
    d=x.denominator; t=d
    for p in (2,5):
        while t%p==0: t//=p
    if t==1 and random.random()<.5:
        s=str(float(x)); 
        if 'e' not in s and F(s)==x: return s
    return f"{x.numerator}/{x.denominator}"
def rnd():
    k=random.random()
    if k<.55: return F(random.randint(-30,30))
    if k<.8: return F(random.randint(-40,40),random.choice([2,4,5,10]))
    return F(random.randint(-20,20),random.choice([3,6,7]))
def seq(a1,d,n,n0=1): return [a1+i*d for i in range(n)]
V={'list':[],'listBad':[],'solve':[],'solveBad':[],'under':[]}
# ---- list cases
for _ in range(160):
    a1=rnd(); d=rnd() if random.random()<.9 else F(0); n=random.randint(2,14); n0=random.choice([1,1,1,0,2,-3,7]); S=seq(a1,d,n)
    known=sorted(random.sample(range(n),random.randint(2,n))) if random.random()<.45 else list(range(n))
    if len(known)<2: continue
    toks=[txt(S[i]) if i in known else random.choice(['?','_','x']) for i in range(n)]
    sep=random.choice([', ',' ',',','\n','; '])
    findN=n0+random.randint(0,40) if random.random()<.8 else n0+random.randint(10**6,10**9-2000)
    cnt=findN-n0+1
    nth=a1+(findN-n0)*d; sm=F(cnt)*(2*a1+(cnt-1)*d)/2
    # an independent partial-sum check for modest sizes
    if cnt<=2000: assert sm==sum(a1+i*d for i in range(cnt))
    V['list'].append([sep.join(toks),n0,findN,{'d':fs(d),'a1':fs(a1),'nth':fs(nth),'sum':fs(sm),'terms':[fs(x) for x in S],'filled':[i for i in range(n) if i not in known],'checked':len(known)-2}])
# ---- fixed list cases from the CEO note
fx=[('2, 5, 8, 11',1,10),('10, 7, 4, 1',1,10),('1/2, 1, 3/2, 2',1,10),('5, 5, 5, 5',1,10),('2, 5, 8, 11, 14',1,10),('2, ?, 8, ?, 14',1,10),('0.5, 1.25, 2',1,6),('-3, -1, 1, 3',0,100),('7, 7',1,3),('1, 3',1,1000000000)]
for t,n0,fn in fx:
    toks=[x for x in t.replace(',',' ').split()]
    val=lambda s: None if s=='?' else F(s)
    vs=[val(x) for x in toks]; kn=[i for i,v in enumerate(vs) if v is not None]; i,j=kn[0],kn[1]
    d=(vs[j]-vs[i])/(j-i); a1=vs[i]-i*d; cnt=fn-n0+1
    V['list'].append([t,n0,fn,{'d':fs(d),'a1':fs(a1),'nth':fs(a1+(fn-n0)*d),'sum':fs(F(cnt)*(2*a1+(cnt-1)*d)/2),'terms':[fs(a1+k*d) for k in range(len(vs))],'filled':[k for k,v in enumerate(vs) if v is None],'checked':len(kn)-2}])
# ---- lists that are NOT arithmetic or are unreadable
for t in ['2, 6, 12, 20, 30','3, 6, 12, 24','12, 6, 3, 1.5','1, 2, 4','1, 8, 27, 64','0, 1, 1, 2, 3, 5','1, ?, 4, 9','2, ?, 8, 11, 14, 99']: V['listBad'].append([t,'notArithmetic'])
for t in ['','   ','5','?, ?, 3','1, 2, abc','1/0, 2']: V['listBad'].append([t,'error'])
# ---- solve cases: generic linear solve over n (independent of the engine's formulas)
LIM=3000
def lin_solve(unknowns, known, n):
    """unknowns subset of a1,d,an,sn ; equations: an - a1 - (n-1)d = 0 ; 2 sn - n(a1+an) = 0 ; returns list of dict solutions or 'under'"""
    eqs=[]  # each: dict var->coef, const
    eqs.append(({'an':F(1),'a1':F(-1),'d':F(-(n-1))},F(0)))
    eqs.append(({'sn':F(2),'a1':F(-n),'an':F(-n)},F(0)))
    rows=[]
    for co,c in eqs:
        const=c
        row={u:F(0) for u in unknowns}
        for v,k in co.items():
            if v in known: const+=k*known[v]
            else: row[v]=row.get(v,F(0))+k
        rows.append((row,const))
    # gaussian elimination: sum row[u]*u + const = 0
    U=list(unknowns); M=[[r[0][u] for u in U]+[-r[1]] for r in rows]
    m=len(M); piv=0; pcols=[]
    for col in range(len(U)):
        pr=next((r for r in range(piv,m) if M[r][col]!=0),None)
        if pr is None: continue
        M[piv],M[pr]=M[pr],M[piv]; p=M[piv][col]; M[piv]=[x/p for x in M[piv]]
        for r in range(m):
            if r!=piv and M[r][col]!=0:
                f=M[r][col]; M[r]=[a-f*b for a,b in zip(M[r],M[piv])]
        pcols.append(col); piv+=1
    for r in range(piv,m):
        if M[r][-1]!=0: return None
    if len(pcols)<len(U): return 'under'
    return {U[c]:M[i][-1] for i,c in enumerate(pcols)}
def brute(known):
    sols=[]; under=False
    vars4=['a1','d','an','sn']
    if 'n' in known:
        ns=[known['n']]
    else: ns=range(1,LIM+1)
    for n in ns:
        kn={k:v for k,v in known.items() if k!='n'}
        unk=[v for v in vars4 if v not in kn]
        r=lin_solve(unk,kn,n)
        if r is None: continue
        if r=='under': under=True; continue
        s=dict(kn); s.update(r); s['n']=F(n); sols.append(s)
    return sols,under
trips=list(itertools.combinations(['a1','d','n','an','sn'],3))
made=0
while made<420:
    a1=rnd(); d=rnd() if random.random()<.92 else F(0); n=random.randint(1,40)
    an=a1+(n-1)*d; sn=F(n)*(a1+an)/2; full={'a1':a1,'d':d,'n':F(n),'an':an,'sn':sn}
    tr=random.choice(trips)
    known={k:full[k] for k in tr}
    sols,under=brute(known)
    if under or not sols: continue
    if max(int(s['n']) for s in sols)>=LIM-1: continue
    # engine may refuse n > 1e9 only; LIM bound is just for brute force
    inp={k:txt(known[k]) for k in tr}
    V['solve'].append([inp,sorted([[fs(s['a1']),fs(s['d']),fs(s['n']),fs(s['an']),fs(s['sn'])] for s in sols])])
    made+=1
# four and five known values (the extras must agree)
for _ in range(60):
    a1=rnd(); d=rnd(); n=random.randint(1,30); an=a1+(n-1)*d; sn=F(n)*(a1+an)/2; full={'a1':a1,'d':d,'n':F(n),'an':an,'sn':sn}
    ks=random.sample(['a1','d','n','an','sn'],random.choice([4,5])); known={k:full[k] for k in ks}
    sols,under=brute(known)
    if under or not sols: continue
    V['solve'].append([{k:txt(known[k]) for k in ks},sorted([[fs(s['a1']),fs(s['d']),fs(s['n']),fs(s['an']),fs(s['sn'])] for s in sols])])
# inconsistent four/five known
for _ in range(25):
    a1=rnd(); d=rnd(); n=random.randint(2,30); an=a1+(n-1)*d; sn=F(n)*(a1+an)/2
    inp={'a1':txt(a1),'d':txt(d),'n':str(n),'sn':txt(sn+random.choice([1,F(1,2),-3]))}
    sols,under=brute({'a1':a1,'d':d,'n':F(n),'sn':sn+0}); V['solveBad'].append([inp,'inconsistent'])
# no valid solution / bad input
V['solveBad']+= [[{'a1':'2','d':'3','an':'30'},'noSolution'],[{'a1':'2','d':'3','an':'1'},'noSolution'],[{'a1':'1','d':'1','sn':'7'},'noSolution'],
 [{'a1':'1','d':'2'},'needMore'],[{},'needMore'],[{'a1':'1','d':'2','n':'2.5'},'error'],[{'a1':'1','d':'2','n':'0'},'error'],[{'a1':'1','d':'2','n':'-4'},'error'],
 [{'a1':'1','d':'2','n':'abc'},'error'],[{'a1':'1','d':'2','n':'2000000000'},'error'],[{'a1':'1/0','d':'2','n':'3'},'error'],[{'a1':'1','d':'1','sn':'-5'},'noSolution'],[{'d':'0','an':'4','sn':'10'},'noSolution']]
# underdetermined
V['under']=[{'a1':'5','d':'0','an':'5'},{'a1':'0','d':'0','sn':'0'},{'a1':'4','n':'1','an':'4'},{'a1':'3','n':'1','sn':'3'},{'n':'1','an':'9','sn':'9'},{'a1':'-3','an':'3','sn':'0'},{'d':'0','an':'0','sn':'0'}]
# named worked cases from the CEO note, repeated explicitly
V['named']={'list_2_5_8_11_14':{'d':'3','a1':'2','n10':'29','s10':'155','formula':'aₙ = 3n − 1'},'two_roots':{'in':{'a1':'10','d':'-2','sn':'30'},'ns':[5,6]}}
json.dump(V,open('tests/arithseq_vectors.json','w'),ensure_ascii=False,separators=(',',':'))
print({k:(len(v) if hasattr(v,'__len__') else v) for k,v in V.items()})
