import sys,json,subprocess,urllib.parse,re,html
# Tjekker om en form findes som opslagsord ELLER som bøjningsform i RO
for w in sys.argv[1:]:
    u="https://search.dsn.dk/api/?"+urllib.parse.urlencode({"source":"ro","size":"10","from":"0","search":w})
    d=json.loads(subprocess.run(["curl","-s",u],capture_output=True,text=True).stdout)
    hs=d["hits"]["hits"]; hit=None
    for h in hs:
        s=h["_source"]; full=html.unescape(re.sub(r'<[^>]+>',' ',s.get("html_full",""))).replace('|','')
        toks=set(re.findall(r"[a-zæøåéü]+",full.lower()))
        if s["title_headword"]==w or w in toks: hit=s["title_headword"];break
    print(f"{w:22} {'JA ('+hit+')' if hit else 'nej'}")
