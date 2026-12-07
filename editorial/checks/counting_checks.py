from itertools import product
# V01 squares in 3x3 grid
n=3; sq=sum((n-k+1)**2 for k in range(1,n+1)); print("V01 squares 3x3:",sq)
# V02 triangles in triangle subdivided into 3 rows (9 small): brute force on triangular lattice
# vertices (r,c) 0<=c<=r<=3 ; up triangle size k at (r,c): (r,c),(r+k,c),(r+k,c+k); down: (r,c),(r,c+k),(r+k,c+k)
N=3; up=down=0
for r in range(N+1):
  for c in range(r+1):
    for k in range(1,N+1):
      if r+k<=N: up+=1
      if c+k<=r and r+k<=N: down+=1
print("V02 triangles:",up+down,"(up",up,"down",down,")")
# V03 gear row of 5: alternate
d=["cw"]; 
for i in range(4): d.append("ccw" if d[-1]=="cw" else "cw")
print("V03 gears row:",d)
# V04 ring of 3: need 2-colouring of triangle
ok=[s for s in product([1,-1],repeat=3) if all(s[a]!=s[b] for a,b in [(0,1),(1,2),(2,0)])]
print("V04 ring of 3 valid direction assignments:",len(ok))
# V08 nine dots path
pts={(x,y) for x in range(3) for y in range(3)}
path=[(0,0),(3,0),(0,3),(0,0),(2,2)]
cov=set()
for (x1,y1),(x2,y2) in zip(path,path[1:]):
  for p in pts:
    cr=(x2-x1)*(p[1]-y1)-(y2-y1)*(p[0]-x1)
    if cr==0 and min(x1,x2)<=p[0]<=max(x1,x2) and min(y1,y2)<=p[1]<=max(y1,y2): cov.add(p)
print("V08 4 lines cover all 9:",cov==pts)
# V09 glasses
g=list("FFFEEE"); g[1],g[4]="E","F"; print("V09 after pouring 2nd into 5th:","".join(g))
# V11
print("V11 bottom face:",7-2)
# V12 coin rotation (R+r)/r
print("V12 turns:",(1+1)/1)
# D10 nines 1..100
print("D10 nines:",sum(str(i).count("9") for i in range(1,101)))
# D12 sum
print("D12 sum:",1000+40+1000+30+1000+20+1000+10)
# D15 line
print("D15 line:",[n for n in range(1,20) if n-5+1==5])
# D07 stops and passengers
print("D07 passengers left:",10+4-3-6+2,"stops: 3")
# D09
print("D09 fingers:",10*5)
