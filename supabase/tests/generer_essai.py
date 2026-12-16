# Génère un essai annulé (do $ESSAI$ … raise exception) à partir du fichier de migration TEL QUEL (sans begin/commit)
# et d'un fichier de contrôles. Usage : python3 generer_essai.py <migration.sql> <controles.sql> <sortie.sql>
import sys, re
mig, ctl, out = sys.argv[1:4]
corps = open(mig).read()
corps = re.sub(r'(?m)^\s*begin;\s*$', '', corps); corps = re.sub(r'(?m)^\s*commit;\s*$', '', corps)
assert '$MIG$' not in corps and '$ESSAI$' not in corps
open(out, 'w').write("do $ESSAI$\ndeclare r text[] := '{}'; n int; ok boolean; x text;\nbegin\n  execute $MIG$\n" + corps + "\n$MIG$;\n" + open(ctl).read() + "\nend $ESSAI$;\n")
