#!/usr/bin/env python3
"""Bygger Tekstværkstedet v2 (byen Havnstrup): spil_skabelon.html + motor.js + verden.js + saetning.js + bank → ../../redaktionen/v2/index.html

Live-siden redaktionen/index.html er v1-betaen. Den overskrives KUN med --live (når Kim har sagt god for v2).

Brug:  python3 build.py            (v2 → redaktionen/v2/index.html)
       python3 build.py --live     (v2 → redaktionen/index.html – erstatter v1!)
       python3 build.py --test     (testversion med testkrog → test/index_test.html)
       python3 build.py --historie test/fixture_historie.json --out /tmp/x/index.html   (til test)

- For hver producent X bruges bank/godkendt_X.json, hvis den findes, ellers bank/X_bank.json.
- bank/historie.json er valgfri. Mangler den, spilles banerne uden spor.
- bank/verden.json (byen Havnstrup, v2) er PÅKRÆVET i elevversionen. Mangler den, stopper build med en tydelig fejl.
  Kun testversionen (--test) falder tilbage til test/eksempel_verden.json. --verden STI vælger en anden fil.
- verden.js (kort, kollision, tegning) indsættes ved /*VERDEN*/.
- Data kodes (xor + base64), så facit ikke kan læses direkte i sidens kildetekst.
"""
import argparse, base64, json, os, re, sys

HER = os.path.dirname(os.path.abspath(__file__))
NOEGLE = b"tekstvaerksted"


def hent_bank(bankdir):
    alle, brugt = [], []
    for f in sorted(os.listdir(bankdir)):
        m = re.fullmatch(r"([A-Z])_bank\.json", f)
        if not m:
            continue
        g = os.path.join(bankdir, f"godkendt_{m.group(1)}.json")
        p = g if os.path.exists(g) else os.path.join(bankdir, f)
        alle += json.load(open(p, encoding="utf-8"))
        brugt.append(os.path.basename(p))
    # godkendt_X uden rå fil
    for f in sorted(os.listdir(bankdir)):
        m = re.fullmatch(r"godkendt_([A-Z])\.json", f)
        if m and not os.path.exists(os.path.join(bankdir, f"{m.group(1)}_bank.json")):
            alle += json.load(open(os.path.join(bankdir, f), encoding="utf-8"))
            brugt.append(f)
    return alle, brugt


TYPE = {"R1": "klik", "R2": "klik", "R3": "klik", "R4": "klik", "R5": "klik", "R6": "vaelg", "R7": "stort", "R8": "afsnit", "R9": "vaelg", "R10": "vaelg"}


def paakraevede(o):
    """Antal tegn eleven SKAL sætte (samme regel som motor.js). 0 = opgaven kan klares uden at arbejde."""
    toks = str(o.get("tekst", "")).split()
    typ = o.get("type") or TYPE.get(o.get("bane"))
    if typ == "klik":
        if o.get("bane") == "R1":
            return sum(1 for t in toks if t[-1:] in ".?!")
        return sum(1 for t in toks if t.endswith(",") and not t.endswith("(,)"))
    if typ == "stort":
        return sum(1 for t in toks if re.search(r"[A-ZÆØÅ]", (re.search(r"[^\W\d_]", t) or [""])[0]))
    if typ == "afsnit":
        return toks.count("¶")
    return 1


def tjek(bank):
    ids, fejl = set(), []
    for o in bank:
        if o.get("id") in ids:
            fejl.append(f"{o.get('id')}: dublet-id")
        ids.add(o.get("id"))
        for k in ("id", "bane", "niveau", "type"):
            if k not in o:
                fejl.append(f"{o.get('id')}: mangler {k}")
        if o.get("type") == "vaelg" and o.get("facit") not in o.get("svar", []):
            fejl.append(f"{o.get('id')}: facit står ikke i svar")
        if o.get("tekst") and (o.get("type") or TYPE.get(o.get("bane"))) in ("klik", "stort", "afsnit") and paakraevede(o) < 1:
            fejl.append(f"{o.get('id')}: intet påkrævet tegn – kan klares uden at arbejde")
    return fejl


KAT = {"R1": "E", "R2": "C", "R3": "C", "R4": "C", "R5": "C", "R7": "K", "R8": "P"}
BINDE = re.compile(r"^(og|men|eller|for|så)$", re.I)


def runde_tekst(st, r):
    """Samme afledning som motor.js rundeTekst (uden elevens valg): tidligere runders tegn står, senere fjernes."""
    runder = st["runder"]; cur = runder[r]; kat = KAT.get(cur)
    later = {KAT.get(b) for b in runder[r + 1:]}
    full = st["tekst"].split(); toks = []
    for i, t in enumerate(full):
        if t in ("¶", "(¶)") and cur != "R8":
            continue
        if "C" in later and kat != "C":
            t = re.sub(r"(\(,\)|,)$", "", t)
        elif kat != "C":
            t = re.sub(r"\(,\)$", ",", t)
        toks.append(t)
    return " ".join(toks)


def tjek_verden(v, bank, spor):
    fejl = []
    baner = {o["bane"] for o in bank}
    sporid = {x["id"] for x in spor}
    kv = v.get("kvarterer") or []
    if len(kv) != 5:
        fejl.append(f"verden: der skal være 5 kvarterer (fandt {len(kv)})")
    for k in kv:
        kid = k.get("id", "?")
        ids = {s.get("id") for s in k.get("steder", [])}
        for f in ("id", "navn", "baner", "ankomst", "steder", "stortekst", "dintur", "laas"):
            if f not in k:
                fejl.append(f"{kid}: mangler {f}")
        if not (k.get("ankomst") or {}).get("naeste") in ids:
            fejl.append(f"{kid}: ankomst.naeste peger ikke på et sted")
        for s in k.get("steder", []):
            op = s.get("opgave") or {}
            if op.get("kilde") == "spor" and op.get("id") not in sporid:
                fejl.append(f"{kid}/{s.get('id')}: spor {op.get('id')} findes ikke i historie.json")
            if op.get("kilde") == "bank" and op.get("bane") not in baner:
                fejl.append(f"{kid}/{s.get('id')}: ingen bankopgaver i {op.get('bane')}")
            if s.get("naeste") not in ids | {"ST"}:
                fejl.append(f"{kid}/{s.get('id')}: naeste={s.get('naeste')} findes ikke")
            for f in ("navn", "foer", "ledetraad", "gaade"):
                if not s.get(f):
                    fejl.append(f"{kid}/{s.get('id')}: mangler {f}")
        st = k.get("stortekst") or {}
        runder = st.get("runder") or []
        kats = [KAT.get(b) for b in runder]
        if len(kats) != len(set(kats)):
            fejl.append(f"{kid}: to runder med samme slags tegn ({runder}) – en senere runde ville fjerne tegn, som en tidligere runde har rettet. Brug én runde + runde_regler")
        if "R8" in runder and runder[-1] != "R8":
            fejl.append(f"{kid}: R8 (afsnit) skal være sidste runde i den store tekst")
        for r, b in enumerate(runder):
            if b not in KAT:
                fejl.append(f"{kid}: runde {b} kan ikke bruges i en stor tekst (kun klik/stort/afsnit)")
                continue
            if paakraevede({"bane": b, "tekst": runde_tekst(st, r)}) < 1:
                fejl.append(f"{kid}: runde {r + 1} ({b}) har intet påkrævet tegn")
        rr = st.get("runde_regler") or {}
        for b, regler in rr.items():
            if b not in runder:
                fejl.append(f"{kid}: runde_regler.{b} er ikke en runde")
            if not isinstance(regler, list) or not regler or regler[0] != b or any(x not in TYPE for x in regler):
                fejl.append(f"{kid}: runde_regler.{b} skal være en liste, der starter med {b} (logges som rundens første regel)")
        for ph in re.findall(r"\{(RV\d+)\}", st.get("tekst", "")):
            if ph not in {x.get("id") for x in st.get("replikvalg") or []}:
                fejl.append(f"{kid}: {{{ph}}} står i teksten, men mangler i replikvalg")
        for rv in st.get("replikvalg") or []:
            if "{" + rv.get("id", "") + "}" not in st.get("tekst", ""):
                fejl.append(f"{kid}: replikvalg {rv.get('id')} står ikke i teksten")
            if rv.get("facit") not in rv.get("svar", []):
                fejl.append(f"{kid}: replikvalg {rv.get('id')}: facit står ikke i svar")
        if (k.get("dintur") or {}).get("bane") not in TYPE:
            fejl.append(f"{kid}: dintur.bane mangler/ukendt")
        L = k.get("laas")
        if not (isinstance(L, dict) and (L.get("kode") or L.get("facit"))):
            fejl.append(f"{kid}: laas skal have kode/facit")
    return fejl


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--bank", default=os.path.join(HER, "bank"))
    ap.add_argument("--historie", default=None, help="sti til historie.json (standard: bank/historie.json, hvis den findes)")
    ap.add_argument("--out", default=None)
    ap.add_argument("--verden", default=None, help="sti til verden.json (standard: bank/verden.json)")
    ap.add_argument("--live", action="store_true", help="skriv til redaktionen/index.html (erstatter v1-betaen)")
    ap.add_argument("--test", action="store_true", help="behold testkrogen (?test=1, window.__rv); standard-ud: test/index_test.html")
    a = ap.parse_args()
    if not a.out:
        a.out = os.path.join(HER, "test", "index_test.html") if a.test else os.path.join(HER, "..", "..", "redaktionen", "index.html" if a.live else os.path.join("v2", "index.html"))

    bank, brugt = hent_bank(a.bank)
    hp0 = a.historie or os.path.join(a.bank, "historie.json")
    spor, alle_spor = [], []
    if os.path.exists(hp0):
        for k in json.load(open(hp0, encoding="utf-8")).get("kapitler", []):
            spor += [x for x in k.get("spor", []) if x.get("tekst")]
            alle_spor += k.get("spor", [])
    fejl = tjek(bank) + [f for f in tjek(spor) if "intet påkrævet" in f]
    if fejl:
        print("Fejl i banken:\n - " + "\n - ".join(fejl))
        sys.exit(1)
    hp = a.historie or os.path.join(a.bank, "historie.json")
    historie = json.load(open(hp, encoding="utf-8")) if os.path.exists(hp) else None

    vp = a.verden or os.path.join(a.bank, "verden.json")
    if not os.path.exists(vp):
        if a.test and not a.verden:
            vp = os.path.join(HER, "test", "eksempel_verden.json")
            print("ADVARSEL: bank/verden.json mangler – testversionen bruger test/eksempel_verden.json")
        else:
            sys.exit("FEJL: " + os.path.relpath(vp) + " mangler. Elevspillet (byen Havnstrup) kan ikke bygges uden verden.json. "
                     "Læg filen i bank/ (format: DESIGN_V2_OPENWORLD.md) – eller byg testversionen med --test.")
    verden = json.load(open(vp, encoding="utf-8"))
    fejl = tjek_verden(verden, bank, alle_spor)
    if fejl:
        print("Fejl i verden.json:\n - " + "\n - ".join(fejl))
        sys.exit(1)

    raw = json.dumps({"bank": bank, "historie": historie, "verden": verden}, ensure_ascii=False, separators=(",", ":")).encode("utf-8")
    kodet = base64.b64encode(bytes(b ^ NOEGLE[i % len(NOEGLE)] for i, b in enumerate(raw))).decode("ascii")

    s = open(os.path.join(HER, "spil_skabelon.html"), encoding="utf-8").read()
    motor = open(os.path.join(HER, "motor.js"), encoding="utf-8").read()
    vjs = open(os.path.join(HER, "verden.js"), encoding="utf-8").read()
    # Sætningsretteren (v3 §2) til Sætningssmeden – kun API'en analyser() bruges; filen vedligeholdes for sig
    sjs = open(os.path.join(HER, "saetning.js"), encoding="utf-8").read()
    if "</script" in motor or "</script" in vjs or "</script" in sjs:
        sys.exit("motor.js/verden.js/saetning.js må ikke indeholde </script")
    assert s.count("/*MOTOR*/") == 1 and s.count("/*VERDEN*/") == 1 and s.count("/*SAETNING*/") == 1 and s.count('"__DATA__"') == 1
    s = s.replace("/*MOTOR*/", motor).replace("/*VERDEN*/", vjs).replace("/*SAETNING*/", sjs).replace('"__DATA__"', '"' + kodet + '"')
    # testkrogen fjernes i elevversionen
    n_test = s.count("/*TEST*/")
    assert n_test == s.count("/*/TEST*/") and n_test >= 1
    if not a.test:
        s = re.sub(r"/\*TEST\*/.*?/\*/TEST\*/", "", s, flags=re.S)
        assert "__rv" not in s and "test=1" not in s
    os.makedirs(os.path.dirname(os.path.abspath(a.out)), exist_ok=True)
    open(a.out, "w", encoding="utf-8").write(s)
    pr = {}
    for o in bank:
        pr[o["bane"]] = pr.get(o["bane"], 0) + 1
    print(f"Skrev {os.path.relpath(a.out)}{' (TESTVERSION)' if a.test else ''}: {len(bank)} opgaver fra {', '.join(brugt)}; "
          f"historie: {'ja (' + os.path.basename(hp) + ')' if historie else 'nej – baner uden spor'}; verden: {os.path.relpath(vp)}")
    print("Pr. bane:", dict(sorted(pr.items(), key=lambda x: int(x[0][1:]))))


if __name__ == "__main__":
    main()
