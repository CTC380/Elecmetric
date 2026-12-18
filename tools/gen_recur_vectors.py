#!/usr/bin/env python3
"""Independent reference vectors for tools/recur_engine.js (Mode 04): plain Python Fractions iterated term by term (no matrix power,
no closed form), sympy for the characteristic roots. Run: python3 tools/gen_recur_vectors.py -> tests/recur_vectors.json"""
import json, random, sympy
from fractions import Fraction as F
random.seed(20261205)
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
def rv(): 
    k=random.random()
    return F(random.randint(-6,6)) if k<.7 else F(random.randint(-12,12),random.choice([2,3,4,5]))
def pq(): return random.choice([F(1),F(2),F(-1),F(3),F(0),F(1,2),F(-2),F(5),F(-1,2)])
def iterate(a0,a1,p,q,n):
    T=[a0,a1]
    while len(T)<n: T.append(p*T[-1]+q*T[-2])
    return T[:n]
V={'gen':[],'list':[],'listBad':[],'genBad':[],'named':[]}
for _ in range(220):
    a0,a1,p,q=rv(),rv(),pq(),pq()
    n0=random.choice([0,0,0,1,2,-3]); cnt=random.randint(2,20); k=random.choice([random.randint(0,40),random.randint(0,400),random.randint(0,40)])
    if (p==0 and q==0): continue
    T=iterate(a0,a1,p,q,max(cnt,k+1)+1); nth=T[k]; sm=sum(T[:k+1])
    D=p*p+4*q; e={'D':fs(D)}
    # rational roots via sympy
    r=sympy.sqrt(sympy.Rational(D.numerator,D.denominator))
    if D>0 and r.is_rational:
        s=F(int(r.p),int(r.q)); l1=(p+s)/2; l2=(p-s)/2
        A=(a1-l2*a0)/(l1-l2); Bc=(l1*a0-a1)/(l1-l2)
        e.update({'l1':fs(l1),'l2':fs(l2),'A':fs(A),'B':fs(Bc)})
        assert A*l1**k+Bc*l2**k==nth      # reference closed form agrees with iteration
    lim=None
    if D>0 and p>0 and not (a0==0 and a1==0):
        TT=iterate(F(a0),F(a1),p,q,300)
        if TT[-2]!=0:
            lim=float(TT[-1]/TT[-2])
    V['gen'].append([{'a0':txt(a0),'a1':txt(a1),'p':txt(p),'q':txt(q),'n0':n0,'findN':n0+k,'count':cnt},{'terms':[fs(x) for x in T[:cnt]],'nth':fs(nth),'sum':fs(sm),'ratios':[None if T[i-1]==0 else fs(T[i]/T[i-1]) for i in range(1,cnt)],'cls':e,'limit':lim}])
# lists: terms built from a recurrence; p,q recovered when the first four terms determine them
for _ in range(120):
    a0,a1,p,q=rv(),rv(),pq(),pq(); n=random.randint(4,14)
    T=iterate(a0,a1,p,q,n); d=T[1]**2-T[0]*T[2]
    V['list'].append([random.choice([', ',' ','\n']).join(txt(x) for x in T),random.choice([0,0,1,2]),{'p':fs(p) if d!=0 else None,'q':fs(q) if d!=0 else None,'terms':[fs(x) for x in T],'next':fs(p*T[-1]+q*T[-2])}])
for t in ['0, 1, 1, 2, 3, 5, 8, 13','2, 1, 3, 4, 7, 11, 18','0, 1, 2, 5, 12, 29','1, 2, 4, 8, 16, 32','1, 2, 3, 4, 5']:
    T=[F(x) for x in t.replace(',',' ').split()]; d=T[1]**2-T[0]*T[2]
    V['list'].append([t,0,{'p':None if d==0 else fs((T[2]*T[1]-T[0]*T[3])/d),'q':None if d==0 else fs((T[1]*T[3]-T[2]**2)/d),'terms':[fs(x) for x in T],'next':None}])
    if d!=0: V['list'][-1][2]['next']=fs(((T[2]*T[1]-T[0]*T[3])/d)*T[-1]+((T[1]*T[3]-T[2]**2)/d)*T[-2])
    else:
        p_=T[1]/T[0]; V['list'][-1][2]['next']=fs(p_*T[-1])
for t in ['1, 2, 4, 9','1, 4, 9, 16, 25','1, 3, 2, 7, 5','2, 3, 5, 9, 18']: V['listBad'].append([t,'notRecurrence'])
for t in ['','1, 2, 3','1, ?, 3, 4, 5','1, 2, x, 4, 5','1, 2, abc, 4','1/0, 2, 3, 4']: V['listBad'].append([t,'error'])
V['genBad']=[[{'a0':'','a1':'1','p':'1','q':'1'},'field'],[{'a0':'0','a1':'1','p':'abc','q':'1'},'field'],[{'a0':'0','a1':'1','p':'1','q':'1','findN':'-1','n0':0},'error'],[{'a0':'0','a1':'1','p':'1','q':'1','findN':'2000000','n0':0},'error'],[{'a0':'0','a1':'1','p':'1','q':'1','count':'1'},'error'],[{'a0':'0','a1':'1','p':'1','q':'1','count':'61'},'error'],[{'a0':'0','a1':'1','p':'1','q':'1','n0':'5000'},'error'],[{'a0':'1','a1':'1','p':'10','q':'10','findN':'999999','n0':0},'error'],[{'a0':'0','a1':'1','p':'1/0','q':'1'},'field']]
# the sequences named in the CEO note and the standard identities (checked against Python iteration)
F_=iterate(F(0),F(1),F(1),F(1),200); L_=iterate(F(2),F(1),F(1),F(1),200); P_=iterate(F(0),F(1),F(2),F(1),60); J_=iterate(F(0),F(1),F(1),F(2),60)
V['named']={'fib100':str(int(F_[100])),'fib200':str(int(F_[199])),'lucas50':str(int(L_[50])),'pell30':str(int(P_[30])),'jacobsthal30':str(int(J_[30])),'fibsum50':str(int(sum(F_[:51]))),'custom_2_3':[str(int(x)) for x in iterate(F(2),F(3),F(1),F(1),8)]}
json.dump(V,open('tests/recur_vectors.json','w'),ensure_ascii=False,separators=(',',':'))
print({k:len(v) for k,v in V.items()})
