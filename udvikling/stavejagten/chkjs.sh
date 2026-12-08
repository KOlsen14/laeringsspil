#!/bin/sh
# udtrækker inline-scripts fra en HTML-fil og kører node --check
f="$1"; python3 - "$f" <<'P'
import re,sys
s=open(sys.argv[1],encoding='utf-8').read().replace('__DATA__','[]')
js=re.findall(r'<script>(.*?)</script>',s,re.S)
open('/tmp/_chk.js','w',encoding='utf-8').write('\n;\n'.join(js))
P
node --check /tmp/_chk.js && echo "OK $f"
