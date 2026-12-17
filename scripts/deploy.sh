#!/bin/sh
# Deploy clean HEAD to Vercel production, only if route types + tsc + fast unit tests pass on that exact tree.
# (CI no longer runs: nothing is pushed to GitHub; Vercel's build has shipped through a type error before.)
set -e
REPO=$(cd "$(dirname "$0")/.." && pwd)
D=${DEPLOY_DIR:-/private/tmp/claude-501/s/945532243615/scratchpad/deploy}
rm -rf "$D" && mkdir -p "$D/.vercel"
git -C "$REPO" archive HEAD | tar -x -C "$D"
cp "$REPO/.vercel/project.json" "$D/.vercel/"
ln -s "$REPO/node_modules" "$D/node_modules"
cd "$D"
./node_modules/.bin/next typegen >/dev/null
./node_modules/.bin/tsc --noEmit -p . || { echo "DEPLOY STOPPED: tsc failed"; exit 1; }
./node_modules/.bin/vitest run --testTimeout=300000 src/lib/must-see.test.ts src/lib/recover.test.ts src/lib/packages.test.ts src/lib/settle.test.ts src/lib/museum-card.test.ts src/lib/student.test.ts >/dev/null || { echo "DEPLOY STOPPED: tests failed"; exit 1; }
rm node_modules
npx -y vercel@latest deploy --prod --yes 2>&1 | grep -oE '"message": "[^"]*"|Error.*' | head -2
