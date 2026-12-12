# Henter alle opslag i Retskrivningsordbogen via search.dsn.dk (prefikssøgning, max 10000 pr. søgning)
import json,subprocess,urllib.parse,time,sys
A="abcdefghijklmnopqrstuvwxyzæøå"
out={}
def q(p,frm,size=1000):
    u="https://search.dsn.dk/api/?"+urllib.parse.urlencode({"source":"ro","size":str(size),"from":str(frm),"search":p+"*"})
    for _ in range(4):
        r=subprocess.run(["curl","-s","--max-time","60",u],capture_output=True,text=True).stdout
        try: return json.loads(r)["hits"]
        except Exception: time.sleep(2)
    raise SystemExit("fejl "+p)
def hent(p):
    h=q(p,0,1); tot=h["total"]["value"]
    if tot==0: return
    if tot>=9500:
        for c in A: hent(p+c)
        return
    for f in range(0,tot,1000):
        for x in q(p,f)["hits"]:
            out[x["_id"]]=x["_source"]
        time.sleep(0.15)
for c in A+"0123456789": hent(c)
json.dump(out,open(sys.argv[1],"w",encoding="utf-8"),ensure_ascii=False)
print(len(out))
