import re,sys,collections
aff,dic,out=sys.argv[1:4]
rules=collections.defaultdict(list); kind={}; cross={}
for line in open(aff,encoding='utf-8'):
    tag=' '.join(t for t in line.split('#')[0].split() if t.startswith('+'))
    p=[t for t in line.split('#')[0].split() if not t.startswith('+')]
    if len(p)>=4 and p[0] in('SFX','PFX'):
        fl=p[1]
        if len(p)==4 and p[2] in 'YN' and p[3].isdigit(): kind[fl]=p[0]; cross[fl]=p[2]=='Y'; continue
        if len(p)>=5:
            strip='' if p[2]=='0' else p[2]
            add,_,cont=p[3].partition('/'); add='' if add=='0' else add
            cond=p[4]
            rx=re.compile(('^'+cond) if p[0]=='PFX' else (cond+'$'))
            rules[fl].append((strip,add,set(cont.split(',')) if cont else set(),rx,tag))
NEED,FORB,ONLYC='8','6','36'
def sfx(word,flags,depth):
    for fl in flags:
        if kind.get(fl)!='SFX': continue
        for strip,add,cont,rx,tag in rules[fl]:
            if not rx.search(word): continue
            if strip and not word.endswith(strip): continue
            w=(word[:-len(strip)] if strip else word)+add
            yield w,cont,tag
            if depth<1:
                for w2,c2,t2 in sfx(w,cont,depth+1): yield w2,c2,tag+' '+t2
def pfx(word,flags):
    for fl in flags:
        if kind.get(fl)!='PFX': continue
        for strip,add,cont,rx,tag in rules[fl]:
            if rx.search(word) and word.startswith(strip): yield add+word[len(strip):],cont,fl
ok=re.compile(r'^[a-zæøåéü]+$')
words=set(); forb=set()
f=open(dic,encoding='utf-8'); next(f)
for line in f:
    line=line.strip()
    if not line: continue
    stem,_,fs=line.partition('/'); flags=set(fs.split(',')) if fs else set()
    if FORB in flags: forb.add(stem); continue
    forms=[]
    if NEED not in flags and ONLYC not in flags: forms.append(stem)
    for w,c,fl in sfx(stem,flags,0):
        if NEED in c or ONLYC in c: continue
        forms.append(w)
    for w,c,fl in pfx(stem,flags):
        if NEED not in c and ONLYC not in c: forms.append(w)
    for w in forms:
        if ok.match(w): words.add(w)
words-=forb
words={w for w in words if 2<=len(w)<=15}
open(out,'w',encoding='utf-8').write('\n'.join(sorted(words))+'\n')
print(len(words))
