#!/bin/bash
# Release MetriX Train. Run from anywhere inside the repo.
# usage: tools/ship.sh NEW_VERSION "changelog items as a JS array" "DECISIONS.md table row" "commit message"
# example: tools/ship.sh 3.36.0 "['Fix X']" "| 3.36.0 | Fix X | KEPT | User report |" "v3.36.0: fix X"
set -e
cd "$(git rev-parse --show-toplevel)"
NEW="$1"; ITEMS="$2"; ROW="$3"; MSG="$4"
[ -z "$MSG" ] && { echo "usage: tools/ship.sh NEW \"['item']\" \"| row |\" \"msg\""; exit 1; }
OLD=$(grep -oP -m1 "^const VERSION = '\K[^']+" js-core.js)
CN=$(grep -oP "mx-train-v\K[0-9]+" sw.js)
python3 - "$OLD" "$NEW" "$ITEMS" <<'P'
import sys
o, n, items = sys.argv[1:4]
c = open('js-core.js').read()
c = c.replace("VERSION = '%s'" % o, "VERSION = '%s'" % n, 1)
c = c.replace("const CHANGELOG = [", "const CHANGELOG = [\n  { v: '%s', items: %s }," % (n, items), 1)
open('js-core.js', 'w').write(c)
P
sed -i "s/?v=$OLD/?v=$NEW/g" index.html
sed -i "s/mx-train-v$CN/mx-train-v$((CN+1))/" sw.js
for f in *.js; do node --check "$f" || { echo "SYNTAX ERROR in $f"; exit 1; }; done
grep -q "?v=$OLD" index.html && { echo "old version left in index.html"; exit 1; }
echo "$ROW" >> docs/DECISIONS.md
git add -A
git -c user.name=Elie -c user.email=noreply@users.noreply.github.com commit -q -m "$MSG" -m "Co-Authored-By: Claude Opus 5.6 <noreply@anthropic.com>${CLAUDE_SESSION:+
Claude-Session: $CLAUDE_SESSION}"
git push -q
echo "shipped $OLD -> $NEW, cache v$CN -> v$((CN+1)): $(git log --oneline -1)"
