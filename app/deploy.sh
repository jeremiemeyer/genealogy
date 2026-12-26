#!/bin/bash
# pnpm tree:deploy: builds here (the tree never goes to GitHub) and sends the result to Vercel, behind a password.
# Settings of your own go in tree/deploy.env, all optional but SITE_URL:
#   SITE_URL=https://your-site.vercel.app   checked after each deployment
#   VERCEL_PROJECT=family-tree              name of the project
#   VERCEL_SCOPE=your-team                  which account or team
#   VERCEL_CONFIG=$HOME/.vercel-other       a separate login, when this machine has several
set -euo pipefail
cd "$(dirname "$0")"
TREE="$(cd "${TREE:-../tree}" 2>/dev/null && pwd)" || { echo "No tree/ yet: pnpm tree:init" >&2; exit 1; }
export TREE
# shellcheck disable=SC1091
[ -f "$TREE/deploy.env" ] && . "$TREE/deploy.env"
v() { vercel ${VERCEL_CONFIG:+--global-config "$VERCEL_CONFIG"} "$@"; }
s() { v "$@" ${VERCEL_SCOPE:+--scope "$VERCEL_SCOPE"}; }

v whoami </dev/null >/dev/null 2>&1 || v login
[ -f .vercel/project.json ] || s link --yes --project "${VERCEL_PROJECT:-family-tree}"
# The password is the SITE_PASSWORD variable of the Vercel project (set-password.sh). Without it, the site stays closed.
pnpm --dir .. test
s pull --yes --environment production
s build --prod
s deploy --prebuilt --prod
if [ -n "${SITE_URL:-}" ]; then node online.mjs "$SITE_URL"; else echo "Add SITE_URL to tree/deploy.env to have the lock checked after each deployment."; fi
