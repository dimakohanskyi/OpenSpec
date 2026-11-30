#!/usr/bin/env bash
# Render each diagram in workflows.html to <id>.png for the README.
# ponytail: macOS Chrome path; set CHROME to override on other systems.
set -euo pipefail
cd "$(dirname "$0")"
CHROME="${CHROME:-/Applications/Google Chrome.app/Contents/MacOS/Google Chrome}"
URL="file://$PWD/workflows.html"

for id in choose spec-driven quick-guided quick-autonomous learn; do
  # Pass 1: measure the diagram height. Pass 2: screenshot at that exact size.
  h=$("$CHROME" --headless --disable-gpu --window-size=1200,2000 --dump-dom "$URL#$id" 2>/dev/null \
      | sed -n 's/.*data-height="\([0-9]*\)".*/\1/p')
  "$CHROME" --headless --disable-gpu --hide-scrollbars --force-device-scale-factor=2 \
    --window-size="1200,$h" --screenshot="$PWD/$id.png" "$URL#$id" 2>/dev/null
  echo "$id.png 1200x$h"
done
