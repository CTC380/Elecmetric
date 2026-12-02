# Independent vectors for Mode 07 (tests/binom_vectors.json): Python math.comb, row via polynomial convolution of (1+x)^n, sha256 for huge values.
import json, math, hashlib, sys, itertools, random
sys.set_int_max_str_digits(0)
def row_conv(n):
    p=[1]
    for _ in range(n):
        q=[0]*(len(p)+1)
        for i,c in enumerate(p): q[i]+=c; q[i+1]+=c
        p=q
    return p
random.seed(7)
pairs=[(n,k) for n in range(0,41) for k in range(0,n+1)]
pairs+=[(52,5),(49,6),(100,50),(100,3),(64,32),(200,100),(300,150),(1000,500),(1000,1),(1000,999),(2500,1250),(5000,0),(5000,5000),(5000,2),(5000,4998),(5000,2500)]
pairs+=[(random.randint(41,3000),0) for _ in range(0)]
for _ in range(150):
    n=random.randint(41,5000); pairs.append((n,random.randint(0,n)))
cases=[]
for n,k in pairs:
    v=math.comb(n,k); s=str(v)
    cases.append([n,k,s if len(s)<=60 else None,len(s),hashlib.sha256(s.encode()).hexdigest()])
rows={}
for n in list(range(0,31))+[50,64,99,100]:
    rows[str(n)]=[str(x) for x in row_conv(n)]
brute=[]
for n in range(0,9):
    for k in range(0,n+1): brute.append([n,k,sum(1 for _ in itertools.combinations(range(n),k))])
exp={}
for n in range(0,21): exp[str(n)]=[str(x) for x in row_conv(n)]
sums={str(n):str(2**n) for n in [0,1,5,10,64,100,1000,5000]}
mid={str(n):str(math.comb(n,n//2)) for n in [0,1,2,3,10,11,100,101,1000,5000]}
odd={str(n):bin(n).count('1') for n in list(range(0,129))}
oddc={str(n):sum(1 for x in row_conv(n) if x%2) for n in range(0,129)}
err=[['5001','1'],['3','5'],['-1','0'],['5','-2'],['1.5','1'],['abc','1'],['5','x'],['10','11'],['99999999999999999999','1']]
empty=[['',''],['  ','3']]
json.dump({'cases':cases,'rows':rows,'brute':brute,'exp':exp,'sums':sums,'mid':mid,'oddc':oddc,'err':err,'empty':empty},open('tests/binom_vectors.json','w'))
print(len(cases),'cases')
