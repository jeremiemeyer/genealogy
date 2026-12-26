#!/bin/bash
# Asks for the site password and sends it straight to Vercel. It is never printed or saved here.
set -euo pipefail
cd "$(dirname "$0")"
TREE="${TREE:-../tree}"
# shellcheck disable=SC1091
[ -f "$TREE/deploy.env" ] && . "$TREE/deploy.env"
ask() { read -r -s -p "$1 " answer </dev/tty; echo >/dev/tty; printf '%s' "$answer"; }
while :; do
  first=$(ask "New password for the site (12 characters at least, a sentence for example):")
  if [ ${#first} -lt 12 ]; then echo "Too short: 12 characters at least."; continue; fi
  second=$(ask "Once more, to check:")
  [ "$first" = "$second" ] && break
  echo "The two were not the same. Again."
done
printf '%s' "$first" | vercel ${VERCEL_CONFIG:+--global-config "$VERCEL_CONFIG"} env add SITE_PASSWORD production --force ${VERCEL_SCOPE:+--scope "$VERCEL_SCOPE"} >/dev/null
echo "Password saved. It takes effect at the next deployment."
