import sys,json,subprocess,urllib.parse,re,html,random
random.seed(int(sys.argv[2]))
words=set(open(sys.argv[1],encoding='utf-8').read().split())
stems=[l.split('/')[0] for l in open('da.dic',encoding='utf-8').read().split('\n')[1:] if l]
stems=[s for s in stems if re.fullmatch(r'[a-zæøå]{3,12}',s)]
ok=tot=0; formmiss=[]; extra=[]
for s in random.sample(stems,int(sys.argv[3])):
    u="https://search.dsn.dk/api/?"+urllib.parse.urlencode({"source":"ro","size":"5","search":s})
    d=json.loads(subprocess.run(["curl","-s",u],capture_output=True,text=True).stdout)
    hs=[h['_source'] for h in d['hits']['hits'] if h['_source']['title_headword']==s]
    tot+=1
    if not hs: print('IKKE I RO:',s); continue
    ok+=1
    infl=set()
    for h in hs: infl|=set(re.findall(r'class="infl">([^<]+)<',h['html_full']))
    infl={html.unescape(i).strip() for i in infl if re.fullmatch(r'[a-zæøå]+',html.unescape(i).strip())}
    for i in infl:
        if i not in words: formmiss.append(i)
    # former i listen afledt af stammen (samme start) som RO ikke nævner - grov
print(f'stammer i RO: {ok}/{tot}; RO-bøjningsformer der mangler i listen: {len(formmiss)} {formmiss[:20]}')
