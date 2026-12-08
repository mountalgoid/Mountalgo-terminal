#!/usr/bin/env bash
# Rebuild the static deploy bundle whenever source files change.
# Polls file mtimes instead of holding a bundler open, so it stays light
# between edits (vite build --watch was getting killed in this sandbox).
set -u
cd "$(dirname "$0")/.." || exit 1

stamp() {
  find src index.html package.json vite.config.ts -type f -printf '%T@\n' 2>/dev/null | sort -n | tail -1
}

LAST=$(stamp)
echo "[$(date '+%H:%M:%S')] watching src/ -> deploy/static"

while true; do
  sleep 3
  NOW=$(stamp)
  if [ "$NOW" != "$LAST" ]; then
    LAST="$NOW"
    echo "[$(date '+%H:%M:%S')] change detected, building..."
    if npx vite build --outDir deploy/static --emptyOutDir --logLevel warn; then
      echo "[$(date '+%H:%M:%S')] build ok -> deploy/static"
    else
      echo "[$(date '+%H:%M:%S')] BUILD FAILED"
    fi
  fi
done
