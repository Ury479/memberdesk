#!/bin/zsh
cd "$(dirname "$0")/app" || exit 1
if ! command -v node >/dev/null 2>&1; then
  echo 'Node.js 22.13.0 or later is required. Install Node.js, then run this launcher again.'
  read -r '?Press Return to close.'
  exit 1
fi
node scripts/demo.mjs
read -r '?Press Return to close.'
