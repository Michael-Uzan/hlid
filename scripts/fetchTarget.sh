#!/usr/bin/env bash
# Downloads the repo used by `npm run demo`, pinned to one commit so every run reviews the same code.
set -euo pipefail

REPO_URL="https://github.com/OWASP/NodeGoat"
COMMIT="c5cb68a7084e4ae7dcc60e6a98768720a81841e8"
DEST="targets/NodeGoat"

if [ -d "$DEST" ]; then
  exit 0
fi

git clone --quiet "$REPO_URL" "$DEST"
git -C "$DEST" checkout --quiet "$COMMIT"
echo "NodeGoat ready at $DEST ($COMMIT)"
