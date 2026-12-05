---
description: Test and release a new MetriX Train version to GitHub Pages
---
Release the current changes. Extra notes from the owner: $ARGUMENTS

1. Read the current `VERSION` in js-core.js. Pick the next one: patch for fixes, minor for features.
2. Start `python3 -m http.server 8123` in the repo root if it is not running, then run `NODE_PATH=$(npm root -g) node tools/smoke.js`. Stop and fix if it reports any page error, text under 12px or overflow. Look at the screenshots of the views you changed.
3. Write the changelog items in plain words the owner will read in the app's "what's new" popup. No em dashes.
4. Run `tools/ship.sh NEW "['item one', 'item two']" "| NEW | what changed | KEPT | why |" "vNEW: short summary"`.
5. Reply in two or three short lines: what changed and what he should try on his phone. Do not tell him to wait before updating.
