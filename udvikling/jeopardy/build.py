"""Bygger ../../jeopardy/bank.js fra bank/*.json og validerer banken.
   python3 build.py        (stopper med fejl, hvis en fil er ugyldig)"""
import json, glob, os, re, sys
HER = os.path.dirname(os.path.abspath(__file__))
UD = os.path.join(HER, "../../jeopardy/bank.js")
fejl, adv, bank, tael = [], [], {}, {}
def norm(s): return re.sub(r"\s+", " ", re.sub(r"[^\wæøå ]", " ", str(s).lower())).strip()
for f in sorted(glob.glob(os.path.join(HER, "bank", "*.json"))):
    navn = os.path.basename(f)[:-5]
    try: d = json.load(open(f, encoding="utf-8"))
    except Exception as e: fejl.append(f"{navn}: ugyldig JSON ({e})"); continue
    dom, alder = navn.split("_", 1)
    if d.get("domaene") != dom or d.get("alder") != alder: adv.append(f"{navn}: domaene/alder i filen passer ikke med filnavnet")
    d["domaene"], d["alder"] = dom, alder
    svarset = {}
    for k in d.get("kategorier", []):
        niv = [s.get("niveau") for s in k.get("spor", [])]
        for n in range(1, 6):
            if niv.count(n) < 1: fejl.append(f"{navn} / {k.get('navn')}: mangler niveau {n}")
        for s in k["spor"]:
            if not s.get("ledetraad") or not s.get("svar"): fejl.append(f"{navn} / {k['navn']}: tomt spor"); continue
            if isinstance(s["svar"], str): s["svar"] = [s["svar"]]
            f0 = norm(s["svar"][0])
            if f0 in svarset: adv.append(f"{navn}: dublet-svar '{s['svar'][0]}' ({svarset[f0]} og {k['navn']})")
            svarset[f0] = k["navn"]
            if len(f0) >= 4 and re.search(r"\b" + re.escape(f0) + r"\b", norm(s["ledetraad"])): adv.append(f"{navn} / {k['navn']}: svaret står i ledetråden: {s['svar'][0]}")
    tael[navn] = (len(d.get("kategorier", [])), sum(len(k["spor"]) for k in d.get("kategorier", [])), len(d.get("finale", [])))
    bank[navn] = d
for a in adv: print("ADVARSEL:", a)
for e in fejl: print("FEJL:", e)
for n, (k, s, fi) in tael.items(): print(f"{n:16} {k:3} kategorier {s:4} spor {fi:2} finaler")
if fejl: sys.exit(1)
open(UD, "w", encoding="utf-8").write("/* Bygget af udvikling/jeopardy/build.py – rediger bank/*.json, ikke denne fil */\nwindow.JEOPARDY_BANK=" + json.dumps(bank, ensure_ascii=False, separators=(",", ":")) + ";\n")
print("skrev", UD, os.path.getsize(UD), "bytes")
# svartjek mod hele banken: facit skal godkendes, andre svar i samme kategori må ikke
import subprocess
r = subprocess.run(["node", os.path.join(HER, "test", "test_bank_svar.js")], capture_output=True, text=True)
print(r.stdout.strip().splitlines()[-1] if r.stdout.strip() else r.stderr[:300])
if r.returncode: print(r.stdout); sys.exit(1)
