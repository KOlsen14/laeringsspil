#!/usr/bin/env python3
"""Tjekker opgavebank-filer for Tekstværkstedet (format, markup og dubletter).
Brug: python3 valider.py fil1.json [fil2.json ...]
Fanger kun form – ikke om reglerne er rigtige. Det er censorens job."""
import json, re, sys

BANER = {f"R{i}" for i in range(1, 11)}
TYPE = {"R1": "klik", "R2": "klik", "R3": "klik", "R4": "klik", "R5": "klik",
        "R6": "vaelg", "R7": "stort", "R8": "afsnit", "R9": "vaelg", "R10": "vaelg"}
FORBUDT = [("-", "bindestreg"), ("…", "ellipse"), ("...", "ellipse"), ("fx", "forkortelse"),
           ("bl.a.", "forkortelse"), ("osv", "forkortelse"), ("«", "andre anførselstegn"), ("»", "andre anførselstegn")]


def ord_i(t):
    return [w for w in t.replace("¶", " ").split() if w not in ("(¶)",)]


def tjek(o, fejl, set_tekster):
    i = o.get("id", "?")
    def f(m): fejl.append(f"{i}: {m}")
    for k in ("id", "bane", "niveau", "type", "verden", "forklaring", "delregel"):
        if k not in o: f(f"mangler {k}")
    b = o.get("bane")
    if b not in BANER: return f("ukendt bane")
    if o.get("niveau") not in (1, 2, 3): f("niveau skal være 1-3")
    if o.get("type") != TYPE[b]: f(f"type skal være {TYPE[b]}")
    if not re.fullmatch(rf"{b}-[123]-\d\d", str(i)): f("id-format R#-niveau-nr")
    if len(str(o.get("forklaring", "")).split()) > 25: f("forklaring > 25 ord")
    for w in ("altid", "aldrig"):
        if re.search(rf"\b{w}\b", str(o.get("forklaring", "")), re.I): f(f"forklaring bruger '{w}' – tjek at reglen er absolut")
    if TYPE[b] == "vaelg":
        sv = o.get("svar", [])
        if len(sv) != 3 or len(set(sv)) != 3: f("skal have 3 forskellige svar")
        if o.get("facit") not in sv: f("facit står ikke ordret i svar")
        if not o.get("opgave"): f("mangler opgave")
        key = o.get("opgave", "") + "|" + o.get("facit", "")
    else:
        t = o.get("tekst", "")
        key = t
        n = len(ord_i(t))
        lo, hi = (25, 90) if b == "R8" else (12, 60)
        if not lo <= n <= hi: f(f"{n} ord (skal være {lo}-{hi})")
        for s, navn in FORBUDT:
            if (s in t if s != "fx" and s != "osv" else re.search(rf"\b{s}\b", t)): f(f"indeholder {navn} '{s}'")
        if '"' in t: f("anførselstegn kun i R6")
        if re.search(r"\d", t): f("ingen tal med cifre")
        if b == "R1":
            if "," in t: f("R1 må ikke indeholde komma")
            if len(re.findall(r"[.?!]", t)) < 2: f("R1 skal have mindst 2 sætninger")
        if b in ("R2", "R3", "R5") and t.count(",") - t.count("(,)") < 1: f("skal have mindst ét obligatorisk komma")
        if "(,)" in t: f("(,) er udgået – startkomma kræves, skriv ,")
        if b == "R4":
            # Startkomma kræves (Kims beslutning 19.12.2026): mindst ét komma foran en ledsætningsindleder
            if not re.search(r",\s+(at|om|når|da|hvis|fordi|selvom|mens|som|der|hvor|hvad|hvem|hvorfor)\b", t):
                f("R4 skal have mindst ét startkomma (komma foran en ledsætningsindleder)")
        if b == "R7":
            caps = [w for w in t.split() if w[:1].isupper()]
            if len(caps) < 3: f("R7 skal have mindst 3 ord med stort")
            if any(re.search(r"\w[A-ZÆØÅ]", w) for w in t.split()): f("ord med stort inde i ordet")
        if b == "R8":
            if "¶" not in t.replace("(¶)", ""): f("R8 skal have mindst ét ¶")
            for m in re.finditer(r"\(?¶\)?", t):
                before = t[:m.start()].rstrip()
                if not before or before[-1] not in ".?!": f("¶ skal stå efter et slutpunktum")
        # sætningsstart med stort (ikke R7, hvor eleven sætter det; men facit skal stadig være korrekt)
        toks = t.replace("¶", " ").replace("(", " (").split()
        prev_end = True
        for w in toks:
            if w in ("(¶)",): continue
            core = w.replace("(,)", "")
            if not core: continue
            if prev_end and core[:1].isalpha() and not core[:1].isupper(): f(f"lille bogstav efter slutpunktum: '{core}'")
            prev_end = core[-1:] in ".?!"
        if not t.rstrip().rstrip("¶").rstrip()[-1:] in ".?!": f("teksten skal slutte med . ? eller !")
    if key in set_tekster: f("dublet")
    set_tekster.add(key)


def main():
    fejl, alle, set_t = [], [], set()
    ids = set()
    for p in sys.argv[1:]:
        data = json.load(open(p, encoding="utf-8"))
        for o in data:
            if o.get("id") in ids: fejl.append(f"{o.get('id')}: id findes to gange")
            ids.add(o.get("id"))
            tjek(o, fejl, set_t)
            alle.append(o)
    cnt = {}
    for o in alle: cnt[(o.get("bane"), o.get("niveau"))] = cnt.get((o.get("bane"), o.get("niveau")), 0) + 1
    print("Antal pr. bane/niveau:", dict(sorted(cnt.items(), key=lambda x: (int(str(x[0][0])[1:] or 0), x[0][1]))))
    print(f"{len(alle)} opgaver, {len(fejl)} fejl")
    for x in fejl: print(" -", x)
    sys.exit(1 if fejl else 0)


if __name__ == "__main__":
    main()
