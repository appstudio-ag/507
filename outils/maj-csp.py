#!/usr/bin/env python3
"""Met à jour l'empreinte (sha256) du script de index.html dans la règle de sécurité CSP.
À lancer après chaque modification du script : python3 outils/maj-csp.py [index.html]
Sans cette mise à jour, le navigateur bloque le script et l'appli ne démarre pas."""
import base64, hashlib, re, sys
p = sys.argv[1] if len(sys.argv) > 1 else 'index.html'
s = open(p, encoding='utf-8').read()
i = s.index('<script type="module">') + len('<script type="module">')
j = s.index('</script>', i)
h = "'sha256-" + base64.b64encode(hashlib.sha256(s[i:j].encode('utf-8')).digest()).decode() + "'"
s2, n = re.subn(r"'sha256-[A-Za-z0-9+/=]*'", h, s, count=1)
if n != 1: sys.exit('Règle CSP introuvable dans ' + p)
open(p, 'w', encoding='utf-8').write(s2)
print(p + ' : ' + h)
