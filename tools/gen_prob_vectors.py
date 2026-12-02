# Independent vectors for Mode 08 (tests/prob_vectors.json): Python fractions.Fraction, math.comb, itertools brute force, convolution.
import json, math, random, itertools, sys
from fractions import Fraction
sys.set_int_max_str_digits(0)
random.seed(8)
def hit(ev,x,k): return x>=k if ev=='ge' else x<=k if ev=='le' else x==k
def hyper(N,K,n,k,ev):
    tot=math.comb(N,n); y=sum(math.comb(K,j)*math.comb(N-K,n-j) for j in range(0,n+1) if hit(ev,j,k)); return Fraction(y,tot),y,tot
def binom(n,p,k,ev):
    y=sum(math.comb(n,j)*p**j*(1-p)**(n-j) for j in range(0,n+1) if hit(ev,j,k)); return Fraction(y)
def dice(m,f,s,ev):
    w={0:1}
    for _ in range(m):
        nw={}
        for t,c in w.items():
            for x in range(1,f+1): nw[t+x]=nw.get(t+x,0)+c
        w=nw
    y=sum(c for t,c in w.items() if hit(ev,t,s)); return Fraction(y,f**m)
def bday(n,d):
    num=1
    for i in range(n): num*=max(0,d-i)
    return 1-Fraction(num,d**n)
def rec(kind,a,b,c,d,ev,fr):
    return {'in':{'kind':kind,'a':str(a),'b':str(b),'c':str(c),'d':str(d),'ev':ev},'num':str(fr.numerator),'den':str(fr.denominator),'f':float(fr) if fr.denominator<10**300 and fr.numerator<10**300 else float(fr.numerator*10**20//fr.denominator)/1e20}
cases=[]
EV=['eq','ge','le']
for _ in range(260):
    N=random.choice([random.randint(1,60),random.randint(50,400)]); K=random.randint(0,N); n=random.randint(0,N); k=random.randint(0,n); ev=random.choice(EV)
    cases.append(rec('hyper',N,K,n,k,ev,hyper(N,K,n,k,ev)[0]))
for N,K,n,k,ev in [(52,4,5,1,'ge'),(49,6,6,6,'eq'),(49,6,6,3,'ge'),(2000,1000,1000,500,'eq'),(1500,30,200,2,'ge'),(50,5,8,0,'eq'),(10,10,10,10,'eq'),(10,0,5,0,'eq'),(1,1,1,0,'eq'),(7,3,0,0,'eq')]:
    cases.append(rec('hyper',N,K,n,k,ev,hyper(N,K,n,k,ev)[0]))
pforms=['1/2','1/6','0.25','25%','0.1','1/3','2/7','0.999','0%','100%','0','1','12.5%','3/10','0.001']
for _ in range(200):
    n=random.randint(0,40) if random.random()<.9 else random.randint(100,300); ps=random.choice(pforms); p=Fraction(ps[:-1])/100 if ps.endswith('%') else Fraction(ps); k=random.randint(0,n); ev=random.choice(EV)
    cases.append(rec('binom',n,ps,k,'',ev,binom(n,p,k,ev)))
for n,ps,k,ev in [(10,'0.5',3,'eq'),(10,'1/6',2,'ge'),(1000,'0.001',2,'ge'),(1000,'1/2',500,'eq'),(5,'0.5',0,'eq')]:
    p=Fraction(ps); cases.append(rec('binom',n,ps,k,'',ev,binom(n,p,k,ev)))
for _ in range(200):
    m=random.randint(1,6); f=random.randint(2,12); s=random.randint(0,m*f+3); ev=random.choice(EV)
    cases.append(rec('dice',m,f,s,'',ev,dice(m,f,s,ev)))
for m,f,s,ev in [(2,6,7,'eq'),(3,6,10,'le'),(1,6,3,'eq'),(10,6,35,'eq'),(20,6,70,'ge'),(30,10,165,'le'),(4,4,20,'eq')]:
    cases.append(rec('dice',m,f,s,'',ev,dice(m,f,s,ev)))
for n in list(range(1,80))+[100,200,365,366,400]:
    for d in [365]: cases.append(rec('birthday',n,d,'','','eq',bday(n,d)))
for n,d in [(1,1),(2,1),(3,5),(5,5),(6,5),(23,366),(30,10),(50,1000),(100,100000),(1000,1000000)]:
    cases.append(rec('birthday',n,d,'','','eq',bday(n,d)))
for _ in range(60):
    T=random.randint(1,10**random.randint(1,40)); F=random.randint(0,T); cases.append(rec('ratio',F,T,'','','eq',Fraction(F,T)))
for F,T in [(4,52),(0,1),(1,1),(1,3),(2,4),(52,52)]: cases.append(rec('ratio',F,T,'','','eq',Fraction(F,T)))
# threshold: smallest n with shared>=1/2
def thr(d):
    for n in range(1,5001):
        if bday(n,d)>=Fraction(1,2): return n
thresholds={str(d):thr(d) for d in [365,366,100,10,1000,50,5]}
# brute-force dice and hypergeometric by itertools
brute=[]
for m in range(1,5):
    for f in (2,3,4,6):
        for s in range(m,m*f+1):
            c=sum(1 for t in itertools.product(range(1,f+1),repeat=m) if sum(t)==s); brute.append([m,f,s,c,f**m])
hbrute=[]
for N in range(1,8):
    for K in range(0,N+1):
        for n in range(0,N+1):
            for k in range(0,n+1):
                c=sum(1 for sub in itertools.combinations(range(N),n) if sum(1 for e in sub if e<K)==k); hbrute.append([N,K,n,k,c,math.comb(N,n)])
err=[
 [{'kind':'hyper','a':'5','b':'6','c':'2','d':'1'}],[{'kind':'hyper','a':'5','b':'3','c':'6','d':'1'}],[{'kind':'hyper','a':'5','b':'3','c':'2','d':'3'}],[{'kind':'hyper','a':'2001','b':'3','c':'2','d':'1'}],[{'kind':'hyper','a':'-5','b':'3','c':'2','d':'1'}],[{'kind':'hyper','a':'5.5','b':'3','c':'2','d':'1'}],
 [{'kind':'binom','a':'10','b':'1.5','c':'1'}],[{'kind':'binom','a':'10','b':'abc','c':'1'}],[{'kind':'binom','a':'10','b':'1/0','c':'1'}],[{'kind':'binom','a':'5','b':'0.5','c':'6'}],[{'kind':'binom','a':'1001','b':'0.5','c':'1'}],[{'kind':'binom','a':'5','b':'150%','c':'1'}],
 [{'kind':'dice','a':'0','b':'6','c':'3'}],[{'kind':'dice','a':'2','b':'1','c':'3'}],[{'kind':'dice','a':'101','b':'6','c':'3'}],[{'kind':'dice','a':'2','b':'6','c':'-1'}],
 [{'kind':'birthday','a':'5001','b':'365'}],[{'kind':'birthday','a':'5','b':'0'}],[{'kind':'ratio','a':'5','b':'3'}],[{'kind':'ratio','a':'1','b':'0'}],[{'kind':'ratio','a':'-1','b':'3'}],[{'kind':'nonsense','a':'1','b':'2'}]]
empty=[{'kind':'hyper','a':'','b':'','c':'','d':''},{'kind':'binom','a':'10','b':'','c':''},{'kind':'dice','a':'','b':'','c':''},{'kind':'birthday','a':''},{'kind':'ratio','a':'','b':''}]
json.dump({'cases':cases,'thresholds':thresholds,'brute':brute,'hbrute':hbrute,'err':err,'empty':empty},open('tests/prob_vectors.json','w'))
print(len(cases),'cases',len(brute),'dice brute',len(hbrute),'hyper brute')
