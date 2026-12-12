import sys,struct
A="abcdefghijklmnopqrstuvwxyzæøå"
d=open(sys.argv[1],'rb').read(); E=struct.unpack('<%dI'%(len(d)//4),d)
def enum():
    out=[]; st=[(1,'')]
    while st:
        i,p=st.pop()
        while True:
            v=E[i]; w=p+A[v&31]
            if v&32: out.append(w)
            if v>>7: st.append((v>>7,w))
            if v&64: break
            i+=1
    return out
got=set(enum()); want=set(open(sys.argv[2],encoding='utf-8').read().split())
print(len(got),len(want),got==want)
