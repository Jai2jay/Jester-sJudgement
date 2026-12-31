#!/usr/bin/env bash
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
cd "$SCRIPT_DIR"

if [ ! -f "$SCRIPT_DIR/dist/index.html" ]; then
  echo "Game build not found at $SCRIPT_DIR/dist/index.html."
  echo "Please run 'npm install && npm run build' first."
  exit 1
fi

if command -v node >/dev/null 2>&1; then
  exec node "$SCRIPT_DIR/launcher/serve.mjs"
fi

if command -v python3 >/dev/null 2>&1; then
  PORT="$(python3 -c 'import socket; s=socket.socket(); s.bind(("127.0.0.1",0)); print(s.getsockname()[1]); s.close()')"
  URL="http://127.0.0.1:$PORT/"
  python3 -m http.server "$PORT" --bind 127.0.0.1 --directory "$SCRIPT_DIR/dist" >/dev/null 2>&1 &
  SERVER_PID=$!
  cleanup() { kill "$SERVER_PID" 2>/dev/null || true; }
  trap cleanup EXIT INT TERM
  sleep 0.4

  BROWSER=""
  for bin in google-chrome google-chrome-stable chromium chromium-browser microsoft-edge brave-browser; do
    if command -v "$bin" >/dev/null 2>&1; then BROWSER="$(command -v "$bin")"; break; fi
  done

  if [ -n "$BROWSER" ]; then
    TMP_PROFILE="$(mktemp -d)"
    "$BROWSER" --app="$URL" --user-data-dir="$TMP_PROFILE" --window-size=1440,900 --start-maximized --no-first-run --autoplay-policy=no-user-gesture-required
    rm -rf "$TMP_PROFILE" 2>/dev/null || true
  else
    xdg-open "$URL"
    wait "$SERVER_PID"
  fi
  exit 0
fi

echo "Please install Node.js (recommended) or Python 3 to run the launcher."
exit 1
