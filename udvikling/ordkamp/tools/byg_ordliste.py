# Bygger spillets ordliste: grundformen SKAL være opslagsord i Retskrivningsordbogen (RO).
# Bøjningsformer = RO's egne former + Stavekontroldens bøjning af præcis det opslagsord.
# Brug: python3 byg_ordliste.py ro.json da.aff da.dic ordliste.txt
import json,re,sys,html,collections
sys.path.insert(0,__file__.rsplit('/',1)[0])
ro_json,aff,dic,out=sys.argv[1:5]
UD={'prop','fork','præfiks','romertal','kolon','flerord'}
OK=re.compile(r'^[a-zæøå]{2,15}$')
d=json.load(open(ro_json,encoding='utf-8'))
lemma=set(); former=set(); klasse=collections.Counter(); kl=collections.defaultdict(set)
alle_hw=set(v['title_headword'].replace('|','').strip() for v in d.values())
for v in d.values():
    hw=v['title_headword'].replace('|','').strip()
    m=re.search(r'intval="([^"]+)"',v['html_full']); k=m.group(1) if m else None
    if k in UD or not re.fullmatch(r'[a-zæøå]+',hw): continue
    if hw.upper() in alle_hw: continue          # akronym (tv/TV, amu/AMU)
    lemma.add(hw); kl[hw].add(k); klasse[k]+=1
    if OK.match(hw) and re.search('[aeiouyæøå]',hw): former.add(hw)
    for f in re.findall(r'class="infl">([^<]*)<',v['html_full']):
        for f in re.split(r'[,;]|\bel\.',html.unescape(f).replace('\xa0',' ')):
            f=f.strip()
            if OK.match(f) and re.search('[aeiouyæøå]',f): former.add(f)
# Stavekontrolden: bøj kun stammer, der er RO-opslagsord
import importlib.util
src=open(__file__.rsplit('/',1)[0]+'/expand.py',encoding='utf-8').read()
src=src.split("ok=re.compile")[0].replace("aff,dic,out=sys.argv[1:4]","")
g={'aff':aff}; exec(src,g)
f=open(dic,encoding='utf-8'); next(f); fra_hs=0
for line in f:
    line=line.strip()
    if not line: continue
    stem,_,fs=line.partition('/'); flags=set(fs.split(',')) if fs else set()
    if stem not in lemma or g['FORB'] in flags: continue
    for w,c,tag in g['sfx'](stem,flags,0):
        if g['NEED'] in c or g['ONLYC'] in c: continue
        if 'GENITIV' in tag and 'sb' not in kl[stem]: continue   # genitiv kun på navneord
        if OK.match(w) and re.search('[aeiouyæøå]',w) and w not in former: former.add(w); fra_hs+=1
open(out,'w',encoding='utf-8').write('\n'.join(sorted(former))+'\n')
print('RO-opslagsord brugt:',len(lemma),dict(klasse.most_common(8)))
print('ord i alt:',len(former),'heraf bøjninger fra Stavekontrolden:',fra_hs)
