# Bygger en minimal DAWG (Daciuk) og pakker den som Uint32-kanter.
import sys,struct
A="abcdefghijklmnopqrstuvwxyzæøå"; IX={c:i for i,c in enumerate(A)}
words=[w for w in open(sys.argv[1],encoding='utf-8').read().split() if all(c in IX for c in w)]
words.sort(key=lambda w:[IX[c] for c in w])
class N:
    __slots__=('e','t','id','k')
    def __init__(s): s.e={}; s.t=False; s.k=None
    def key(s):
        if s.k is None: s.k=(s.t,tuple(sorted((c,id(n)) for c,n in s.e.items())))
        return s.k
root=N(); reg={}; unchecked=[]; prev=''
def minimize(down):
    while len(unchecked)>down:
        p,c,ch=unchecked.pop()
        k=ch.key()
        if k in reg: p.e[c]=reg[k]
        else: reg[k]=ch
for w in words:
    i=0
    while i<min(len(w),len(prev)) and w[i]==prev[i]: i+=1
    minimize(i)
    n=unchecked[-1][2] if unchecked else root
    for c in w[i:]:
        m=N(); n.e[c]=m; unchecked.append((n,c,m)); n=m
    n.t=True; prev=w
minimize(0)
# serialiser: kanter pr. node sammenhængende. index 0 = tom.
order={}; edges=[0]; queue=[root]; start={}
def place(n):
    if id(n) in start or not n.e: return
    start[id(n)]=-1
for n in [root]: pass
# BFS-tildeling af startindeks
from collections import deque
q=deque([root]); start={id(root):1}; nxt=1+len(root.e); seen={id(root)}
lst=[root]
while q:
    n=q.popleft()
    for c in sorted(n.e,key=lambda c:IX[c]):
        ch=n.e[c]
        if ch.e and id(ch) not in seen:
            seen.add(id(ch)); start[id(ch)]=nxt; nxt+=len(ch.e); q.append(ch); lst.append(ch)
out=[0]*nxt
for n in lst:
    s=start[id(n)]; cs=sorted(n.e,key=lambda c:IX[c])
    for j,c in enumerate(cs):
        ch=n.e[c]
        v=IX[c] | (32 if ch.t else 0) | (64 if j==len(cs)-1 else 0) | ((start[id(ch)] if ch.e else 0)<<7)
        out[s+j]=v
open(sys.argv[2],'wb').write(struct.pack('<%dI'%len(out),*out))
print('ord',len(words),'kanter',len(out),'bytes',4*len(out))
