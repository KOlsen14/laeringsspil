#!/usr/bin/env python3
"""Bygger Stavejagten.

  python3 build.py

1. Læser opgavebanken bank/*.json og sætter den ind i
   game_template_v4.html i stedet for __DATA__ → ../../stavejagten/index.html (fuld <!doctype html>-side).
2. Kopierer baneblokken (/*WORLDS-START*/ … /*WORLDS-END*/) fra spillet over i
   vaert.html, så værtsskærmen altid kender de samme baner som eleverne.
"""
import json, os, re, sys

HERE = os.path.dirname(os.path.abspath(__file__))
TEMPLATE = os.path.join(HERE, "game_template_v4.html")
SITE = os.path.normpath(os.path.join(HERE, "..", "..", "stavejagten"))
OUT = os.path.join(SITE, "index.html")      # skrives direkte til den udgivne mappe
VAERT = os.path.join(SITE, "vaert.html")
LAERER = os.path.join(SITE, "laerer.html")


def bank():
    rows = []
    files = [f + "_v2.json" for f in "ABCD"] + ["E_bank_censur.json", "G_bank_godkendt.json"]
    for name in files:
        path = os.path.join(HERE, "bank", name)
        if not os.path.exists(path):
            print("Advarsel: mangler", name); continue
        with open(path, encoding="utf-8") as fh:
            rows += json.load(fh)
    return [{"i": x["id"], "b": x["bane"], "n": x["niveau"], "t": x["type"], "q": x["opgave"],
             "o": x["svar"], "f": x["facit"], "x": x["forklaring"]} for x in rows]


def main():
    tpl = open(TEMPLATE, encoding="utf-8").read()
    if "__DATA__" not in tpl:
        sys.exit("Fejl: __DATA__ mangler i skabelonen")
    q = bank()
    data = json.dumps(q, ensure_ascii=False, separators=(",", ":"))
    body = tpl.replace("__DATA__", data, 1)
    # skabelonen starter med <title> og slutter med </script>; </style> markerer slutningen af <head>
    head, sep, rest = body.partition("</style>\n")
    if not sep:
        sys.exit("Fejl: </style> ikke fundet i skabelonen")
    page = ('<!doctype html>\n<html lang="da">\n<head>\n<meta charset="utf-8">\n'
            '<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">\n'
            + head + "</style>\n</head>\n<body>\n\n" + rest + "\n</body>\n</html>\n")
    open(OUT, "w", encoding="utf-8").write(page)
    print("index.html: %d opgaver, %d tegn" % (len(q), len(page)))

    for blok in ("WORLDS", "TIMELINE"):
        pat = r"/\*%s-START\*/.*?/\*%s-END\*/" % (blok, blok)
        m = re.search(pat, tpl, re.S)
        for side in ((VAERT,) if blok == "WORLDS" else (VAERT, LAERER)):
            if not (m and os.path.exists(side)):
                continue
            v = open(side, encoding="utf-8").read()
            v2, n = re.subn(pat, lambda _: m.group(0), v, flags=re.S)
            navn = os.path.basename(side)
            if n:
                if v2 != v:
                    open(side, "w", encoding="utf-8").write(v2)
                print("%s: %s synkroniseret" % (navn, blok))
            else:
                print("Advarsel: %s mangler %s-markører" % (navn, blok))


if __name__ == "__main__":
    main()
