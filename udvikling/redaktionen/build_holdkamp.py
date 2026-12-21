#!/usr/bin/env python3
"""Bygger Tekstværkstedets Holdkamp: holdkamp_vaert.html + holdkamp_elev.html (skabeloner) + motor.js + sikker.js
+ holdkamp_gulv.js (v3: fælles gulv, begge sider) + saetning.js (v3: Sætningssmedjen, kun værten – den bedømmer) + data
→ ../../redaktionen/holdkamp/vaert.html (lærerskærm) og ../../redaktionen/holdkamp/index.html (elev).

Brug:  python3 build_holdkamp.py           (live-filerne i redaktionen/holdkamp/)
       python3 build_holdkamp.py --test    (testversion med testkrog → test/holdkamp/; ?test=1, window.__hk)
       python3 build_holdkamp.py --test --missioner test/eksempel_holdmissioner.json

- Banken: bank/godkendt_X.json (ellers X_bank.json) – kun klik-, stort- og afsnit-opgaver (ikke vælg).
- Missionerne: bank/holdmissioner.json (format: DESIGN_HOLDKAMP.md). PÅKRÆVET i live-bygget.
  Kun testbygget (--test) falder tilbage til test/eksempel_holdmissioner.json.
- Værtssiden får banken + missionerne (kodet, så facit ikke står læsbart). Elevsiden får INGEN facit:
  værten sender kun selve teksten (uden tegn) og bedømmer elevernes svar.
"""
import argparse, base64, json, os, re, sys

HER = os.path.dirname(os.path.abspath(__file__))
ROD = os.path.abspath(os.path.join(HER, "..", ".."))
NOEGLE = b"holdkamp-rv"
sys.path.insert(0, HER)
from build import hent_bank, paakraevede, tjek, TYPE  # samme regler som Tekstværkstedet

NIVEAU_REGLER = {1: {"R1", "R2", "R7"}, 2: {"R3", "R4", "R5"}, 3: {"R2", "R3", "R4", "R5", "R7", "R8"}}
HOLDNAVNE = ["Kommakrigerne", "Punktumpatruljen", "Spørgsmålsjægerne", "Afsnitsagenterne", "Tegnsætterne", "Ordvogterne",
             "Sætningssmedene", "Kommaklanen", "Udråbsulvene", "Kolonkommandoen", "Bindeordsbanden", "Navnenørderne"]


def tjek_missioner(ms, bank):
    fejl = []
    if not isinstance(ms, list):
        return ["missionerne skal være en liste"]
    ids = set()
    pr_niveau = {1: 0, 2: 0, 3: 0}
    for m in ms:
        mid = m.get("id", "?")
        if mid in ids:
            fejl.append(f"{mid}: dublet-id")
        ids.add(mid)
        for f in ("id", "niveau", "regler", "titel", "intro", "dele", "laas"):
            if f not in m:
                fejl.append(f"{mid}: mangler {f}")
        n = m.get("niveau")
        if n not in NIVEAU_REGLER:
            fejl.append(f"{mid}: niveau skal være 1, 2 eller 3")
            continue
        pr_niveau[n] += 1
        regler = m.get("regler") or []
        if not regler or any(r not in NIVEAU_REGLER[n] for r in regler):
            fejl.append(f"{mid}: regler {regler} passer ikke til niveau {n} ({sorted(NIVEAU_REGLER[n])})")
        if not any(o["bane"] in regler and o["niveau"] == n for o in bank):
            fejl.append(f"{mid}: ingen bankopgaver i {regler} på niveau {n} (egne opgaver)")
        dele = m.get("dele") or []
        if len(dele) != 4:
            fejl.append(f"{mid}: skal have præcis 4 dele (har {len(dele)})")
        for k, d in enumerate(dele):
            b = d.get("bane")
            if b not in NIVEAU_REGLER[n] or TYPE.get(b) not in ("klik", "stort", "afsnit"):
                fejl.append(f"{mid} del {k + 1}: bane {b} kan ikke bruges på niveau {n}")
                continue
            for f in ("tekst", "ledetraad", "forklaring"):
                if not str(d.get(f, "")).strip():
                    fejl.append(f"{mid} del {k + 1}: mangler {f}")
            if paakraevede({"bane": b, "tekst": d.get("tekst", "")}) < 1:
                fejl.append(f"{mid} del {k + 1}: intet påkrævet tegn – kan klares uden at arbejde")
            nord = len([t for t in str(d.get("tekst", "")).split() if t not in ("¶", "(¶)")])
            if not 12 <= nord <= 40:
                fejl.append(f"{mid} del {k + 1}: {nord} ord (skal være 12–35)")
        L = m.get("laas") or {}
        if not (isinstance(L.get("kode"), list) and L["kode"] and all(isinstance(x, str) and x.strip() for x in L["kode"])):
            fejl.append(f"{mid}: laas.kode skal være en liste med mindst én kode")
        for f in ("opgave", "hint"):
            if not str(L.get(f, "")).strip():
                fejl.append(f"{mid}: laas.{f} mangler")
    for n, c in pr_niveau.items():
        if c < 1:
            fejl.append(f"ingen missioner på niveau {n}")
    return fejl


def _norm(x):
    import unicodedata
    x = unicodedata.normalize("NFD", str(x).lower())
    return re.sub(r"[^\w]|_", "", "".join(c for c in x if not unicodedata.combining(c)))


def find_afledere(m):
    """Elimineringslåse: låsens opgave (eller intro) opremser mulighederne ("Fem blev set: Asta (…), Bo (…) … og Elias",
    "fem lokaler: biblioteket, …, kantinen eller gymnastiksalen"). Præcis én mulighed er koden – de andre er afledere,
    og et svar, der nævner en af dem (eller flere muligheder), afvises. Et eksplicit laas.afledere i filen vinder."""
    L = m.get("laas") or {}
    if isinstance(L.get("afledere"), list):
        return L["afledere"]
    koder = {_norm(k) for k in L.get("kode") or []}
    for kilde in (L.get("opgave", ""), m.get("intro", "")):
        t = re.sub(r"\([^)]*\)", "", kilde)
        for seg in re.findall(r":\s*([^.?!:]+)", t):
            items = [x.strip() for x in re.split(r",|\s+og\s+|\s+eller\s+", seg) if x.strip()]
            if len(items) < 3 or any(len(x.split()) > 3 for x in items):
                continue
            hit = [x for x in items if _norm(x) in koder]
            if len(hit) == 1:
                return [x for x in items if x is not hit[0]]
    return []


def kod(obj):
    raw = json.dumps(obj, ensure_ascii=False, separators=(",", ":")).encode("utf-8")
    return base64.b64encode(bytes(b ^ NOEGLE[i % len(NOEGLE)] for i, b in enumerate(raw))).decode("ascii")


def indsaet(skabelon, motor, sikker, data, test, gulv, saetning=None):
    s = open(os.path.join(HER, skabelon), encoding="utf-8").read()
    assert s.count("/*MOTOR*/") == 1 and s.count("/*SIKKER*/") == 1 and s.count("/*GULV*/") == 1, skabelon
    assert s.count("/*SAETNING*/") == (1 if saetning is not None else 0), skabelon
    # gulv og saetning sættes ind FØR motor/sikker, så deres kildetekst ikke selv bliver søgt igennem for pladsholdere
    s = s.replace("/*GULV*/", gulv)
    if saetning is not None:
        s = s.replace("/*SAETNING*/", saetning)
    s = s.replace("/*MOTOR*/", motor).replace("/*SIKKER*/", sikker)
    if data is not None:
        assert s.count('"__DATA__"') == 1
        s = s.replace('"__DATA__"', '"' + data + '"')
    s = s.replace('"__HOLDNAVNE__"', json.dumps(HOLDNAVNE, ensure_ascii=False))
    n = s.count("/*TEST*/")
    assert n == s.count("/*/TEST*/") and n >= 1, skabelon
    if not test:
        s = re.sub(r"/\*TEST\*/.*?/\*/TEST\*/", "", s, flags=re.S)
        assert "__hk" not in s and "test=1" not in s, skabelon
    return s


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--bank", default=os.path.join(HER, "bank"))
    ap.add_argument("--missioner", default=None, help="sti til holdmissioner.json (standard: bank/holdmissioner.json)")
    ap.add_argument("--test", action="store_true")
    ap.add_argument("--out", default=None, help="mappe (standard: redaktionen/holdkamp eller test/holdkamp)")
    a = ap.parse_args()
    out = a.out or (os.path.join(HER, "test", "holdkamp") if a.test else os.path.join(ROD, "redaktionen", "holdkamp"))

    bank, brugt = hent_bank(a.bank)
    fejl = tjek(bank)
    if fejl:
        sys.exit("Fejl i banken:\n - " + "\n - ".join(fejl))
    bank = [o for o in bank if (o.get("type") or TYPE.get(o.get("bane"))) in ("klik", "stort", "afsnit") and o.get("tekst")]

    mp = a.missioner or os.path.join(a.bank, "holdmissioner.json")
    if not os.path.exists(mp):
        if a.test and not a.missioner:
            mp = os.path.join(HER, "test", "eksempel_holdmissioner.json")
            print("ADVARSEL: bank/holdmissioner.json mangler – testversionen bruger test/eksempel_holdmissioner.json")
        else:
            sys.exit("FEJL: " + os.path.relpath(mp) + " mangler. Holdkampen kan ikke bygges uden missioner "
                     "(format: DESIGN_HOLDKAMP.md). Byg testversionen med --test.")
    ms = json.load(open(mp, encoding="utf-8"))
    fejl = tjek_missioner(ms, bank)
    if fejl:
        sys.exit("Fejl i " + os.path.basename(mp) + ":\n - " + "\n - ".join(fejl))

    afl = {}
    for m in ms:
        m["laas"]["afledere"] = find_afledere(m)
        if m["laas"]["afledere"]:
            afl[m["id"]] = m["laas"]["afledere"]
    motor = open(os.path.join(HER, "motor.js"), encoding="utf-8").read()
    sikker = open(os.path.join(ROD, "jeopardy", "sikker.js"), encoding="utf-8").read()
    gulv = open(os.path.join(HER, "holdkamp_gulv.js"), encoding="utf-8").read()
    saetning = open(os.path.join(HER, "saetning.js"), encoding="utf-8").read()   # Sætningsretteren – kun dens offentlige API (analyser) bruges
    for navn, kilde in (("motor.js", motor), ("sikker.js", sikker), ("holdkamp_gulv.js", gulv), ("saetning.js", saetning)):
        if "</script" in kilde.lower():
            sys.exit(navn + " må ikke indeholde </script")
        if any(p in kilde for p in ("/*MOTOR*/", "/*SIKKER*/", "/*GULV*/", "/*SAETNING*/", '"__DATA__"', "/*TEST*/")):
            sys.exit(navn + " indeholder en af byggets pladsholdere")
    data = kod({"bank": bank, "missioner": ms})
    os.makedirs(out, exist_ok=True)
    v = indsaet("holdkamp_vaert.html", motor, sikker, data, a.test, gulv, saetning)
    e = indsaet("holdkamp_elev.html", motor, sikker, None, a.test, gulv)
    # ingen missionstekster, koder eller banktekster må stå læsbart i siderne (data er kodet i værtssiden)
    proever = [d["tekst"][:30] for m in ms for d in m["dele"]] + [k for m in ms for k in m["laas"]["kode"] if len(k) >= 6] + [o["tekst"][:30] for o in bank[:50]]
    for f in proever:
        assert f not in e and f not in v, "facit/tekst står læsbart i siden: " + f
    open(os.path.join(out, "vaert.html"), "w", encoding="utf-8").write(v)
    open(os.path.join(out, "index.html"), "w", encoding="utf-8").write(e)
    pr = {}
    for o in bank:
        pr.setdefault(o["bane"], 0)
        pr[o["bane"]] += 1
    print(f"OK → {os.path.relpath(out, ROD)}/ (vaert.html + index.html){' [TEST]' if a.test else ''}")
    print(f"   bank: {len(bank)} opgaver fra {', '.join(brugt)} · {pr}")
    print("   elimineringslåse (afledere): " + ("; ".join(f"{k}: {', '.join(v)}" for k, v in afl.items()) or "ingen"))
    print(f"   missioner: {len(ms)} fra {os.path.relpath(mp, HER)} · " + ", ".join(f"niveau {n}: {sum(1 for m in ms if m['niveau'] == n)}" for n in (1, 2, 3)))


if __name__ == "__main__":
    main()
