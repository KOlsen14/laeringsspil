import sys,json,subprocess,urllib.parse,re,html
for w in sys.argv[1:]:
    u="https://search.dsn.dk/api/?"+urllib.parse.urlencode({"source":"ro","size":"10","from":"0","search":w})
    d=json.loads(subprocess.run(["curl","-s",u],capture_output=True,text=True).stdout)
    hs=d["hits"]["hits"]
    ex=[h for h in hs if h["_source"]["title_headword"]==w]
    if ex:
        full=html.unescape(re.sub(r'<[^>]+>',' ',ex[0]["_source"]["html_full"])).replace('|','')
        print(f"{w:20} JA   {re.sub(r'\s+',' ',full)[:160]}")
    else:
        print(f"{w:20} nej  (nærmeste: {[h['_source']['title_headword'] for h in hs][:3]})")
