#!/usr/bin/env python3
"""Bygger Tekstværkstedet: spil_skabelon.html + motor.js + bank → ../../redaktionen/index.html

Brug:  python3 build.py
       python3 build.py --historie test/fixture_historie.json --out /tmp/x/index.html   (til test)

- For hver producent X bruges bank/godkendt_X.json, hvis den findes, ellers bank/X_bank.json.
- bank/historie.json er valgfri. Mangler den, spilles banerne uden spor.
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


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--bank", default=os.path.join(HER, "bank"))
    ap.add_argument("--historie", default=None, help="sti til historie.json (standard: bank/historie.json, hvis den findes)")
    ap.add_argument("--out", default=None)
    ap.add_argument("--test", action="store_true", help="behold testkrogen (?test=1, window.__rv); standard-ud: test/index_test.html")
    a = ap.parse_args()
    if not a.out:
        a.out = os.path.join(HER, "test", "index_test.html") if a.test else os.path.join(HER, "..", "..", "redaktionen", "index.html")

    bank, brugt = hent_bank(a.bank)
    hp0 = a.historie or os.path.join(a.bank, "historie.json")
    spor = []
    if os.path.exists(hp0):
        for k in json.load(open(hp0, encoding="utf-8")).get("kapitler", []):
            spor += [x for x in k.get("spor", []) if x.get("tekst")]
    fejl = tjek(bank) + [f for f in tjek(spor) if "intet påkrævet" in f]
    if fejl:
        print("Fejl i banken:\n - " + "\n - ".join(fejl))
        sys.exit(1)
    hp = a.historie or os.path.join(a.bank, "historie.json")
    historie = json.load(open(hp, encoding="utf-8")) if os.path.exists(hp) else None

    raw = json.dumps({"bank": bank, "historie": historie}, ensure_ascii=False, separators=(",", ":")).encode("utf-8")
    kodet = base64.b64encode(bytes(b ^ NOEGLE[i % len(NOEGLE)] for i, b in enumerate(raw))).decode("ascii")

    s = open(os.path.join(HER, "spil_skabelon.html"), encoding="utf-8").read()
    motor = open(os.path.join(HER, "motor.js"), encoding="utf-8").read()
    if "</script" in motor:
        sys.exit("motor.js må ikke indeholde </script")
    assert s.count("/*MOTOR*/") == 1 and s.count('"__DATA__"') == 1
    s = s.replace("/*MOTOR*/", motor).replace('"__DATA__"', '"' + kodet + '"')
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
          f"historie: {'ja (' + os.path.basename(hp) + ')' if historie else 'nej – baner uden spor'}")
    print("Pr. bane:", dict(sorted(pr.items(), key=lambda x: int(x[0][1:]))))


if __name__ == "__main__":
    main()
