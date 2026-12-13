"""Finder ledetråde, der afslører svar: delord fra svaret i egen ledetråd (HINT) og svar på ét spor, der står i en
   anden ledetråd i samme aldersgruppe (LÆK). Brug: python3 tools/laek.py mellemtrin|udskoling|ungdom   (vejledende – vurder selv)"""
import json, re, sys, os
B = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "bank")
alder = sys.argv[1]
alle = []
for f in [f"dansk_{alder}.json", f"danmark_{alder}.json"]:
    d = json.load(open(os.path.join(B, f), encoding="utf-8"))
    for k in d["kategorier"]:
        for s in k["spor"]: alle.append((f, k["navn"], s))
    for s in d["finale"]: alle.append((f, "FINALE", s))
SKIP = {"denne", "dette", "danmark", "dansk", "danske", "kendt", "hedder"}
for f, k, s in alle:
    lt = s["ledetraad"].lower()
    for v in s["svar"]:
        for w in re.findall(r"\w{5,}", v.lower()):
            if w in lt and w not in SKIP: print("HINT", f, k, "|", w, "|", s["ledetraad"])
for f, k, s in alle:
    a = s["svar"][0].lower()
    if len(a) < 4: continue
    for f2, k2, s2 in alle:
        if s2 is not s and re.search(r"\b" + re.escape(a) + r"\b", s2["ledetraad"].lower()): print("LÆK", a, "<-", f2, k2, "|", s2["ledetraad"])
