#!/usr/bin/env bash
set -euo pipefail
cd dist/client

get() {
  curl -fsS --compressed --max-time 15 "$GAME_URL/$1"
}

# The HTTP handler can be healthy while the old game is still being served.
check_release() {
  get health | grep -qx OK || return 1
  get api/world | jq -e '.auth == "better-auth" and (.online | type == "number")' >/dev/null || return 1
  get '' | cmp - index.html || return 1
  for file in assets/bundle/{index,Game,city.worker,map.worker,survey.worker}-*.js assets/bundle/*.css; do
    get "$file" | cmp - "$file" || return 1
  done
}

for attempt in {1..12}; do
  if check_release; then
    echo "Verified live world, HTML, JavaScript and CSS on $GAME_URL."
    exit 0
  fi
  if (( attempt < 12 )); then sleep 5; fi
done
echo "::error::Live world or client assets do not match the release."
exit 1
