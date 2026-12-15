#!/bin/bash
# Weekly: rebuild venues.json, keep it only if the data test passes, commit just that file.
# Installed by scripts/launchd/com.rotago.venues.plist (see README "Mekân verisi").
set -u
export PATH="/usr/local/bin:/usr/bin:/bin"
cd "$(dirname "$0")/.." || exit 1
echo "== $(date '+%F %T') venues refresh"
if ! node scripts/refresh-venues.mjs; then echo "refresh failed; file unchanged"; exit 1; fi
if ! npx vitest run src/lib/venues.test.ts; then
  echo "data test failed; restoring previous venues.json"; git checkout -- src/data/venues.json; exit 1
fi
if git diff --quiet -- src/data/venues.json; then echo "no changes"; exit 0; fi
git -c user.name=RotaGo -c user.email=dev@rotago.local commit -q -m "Weekly venues refresh $(date +%F)" -- src/data/venues.json && git log --oneline -1
