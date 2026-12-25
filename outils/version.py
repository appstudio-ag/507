#!/usr/bin/env python3
"""Numéro de version de l'appli, à changer à chaque mise en ligne : python3 outils/version.py 22.1
Met le même numéro dans APP_V et NEWS.v (« Quoi de neuf », js/moteur/base.js), dans VERSION (sw.js) et dans les ?v= de index.html,
et recopie dans sw.js la liste des fichiers de index.html (pour que l'appli marche hors ligne).
Sans numéro : vérifie seulement que tout est cohérent."""
import os, re, sys
os.chdir(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
lire = lambda p: open(p, encoding='utf-8').read()
def ecrire(p, s): open(p, 'w', encoding='utf-8').write(s)
html, sw, base = lire('index.html'), lire('sw.js'), lire('js/moteur/base.js')
if len(sys.argv) > 1:
    v = sys.argv[1]
    if not re.fullmatch(r'\d+\.\d+', v): sys.exit('Numéro attendu : 22.1 (majeur.mineur)')
    html = re.sub(r'\?v=[0-9.]+"', '?v=' + v + '"', html)
    base = re.sub(r"const APP_V = '[^']*'", "const APP_V = '" + v + "'", base, count=1)
    base = re.sub(r"const NEWS = \{v: '[^']*'", "const NEWS = {v: '" + v + "'", base, count=1)  # règle : « Quoi de neuf » affiche la version en ligne
    sw = re.sub(r"const VERSION = '[^']*'", "const VERSION = '" + v + "'", sw, count=1)
fichiers = re.findall(r'<(?:script(?: defer)? src|link rel="stylesheet" href)="\./([^"?]+)\?v=', html)
liste = 'const FICHIERS = [\n' + ''.join("  '" + f + "',\n" for f in fichiers) + '];'
if len(sys.argv) > 1:
    sw = re.sub(r'const FICHIERS = \[[^\]]*\];', lambda m: liste, sw, count=1)
    ecrire('index.html', html); ecrire('sw.js', sw); ecrire('js/moteur/base.js', base)
# vérifications
erreurs = []
vs = set(re.findall(r'\?v=([0-9.]+)"', html))
app = re.search(r"const APP_V = '([^']*)'", base).group(1)
swv = re.search(r"const VERSION = '([^']*)'", sw).group(1)
news = re.search(r"const NEWS = \{v: '([^']*)'", base).group(1)
if news != app: erreurs.append('« Quoi de neuf » (NEWS.v %s) doit afficher la version en ligne (%s)' % (news, app))
if vs != {app} or swv != app: erreurs.append('versions différentes : index.html %s, APP_V %s, sw.js %s' % (sorted(vs), app, swv))
if liste not in sw: erreurs.append('liste FICHIERS de sw.js pas à jour : relancer avec le numéro de version')
for f in fichiers:
    if not os.path.exists(f): erreurs.append('fichier absent : ' + f)
for d, _, fs in os.walk('js'):
    for f in fs:
        p = os.path.join(d, f).replace(os.sep, '/')
        if p.endswith('.js') and p not in fichiers: erreurs.append('fichier pas chargé par index.html : ' + p)
if erreurs: sys.exit('\n'.join(erreurs))
print('OK : version', app, '·', len(fichiers), 'fichiers')
