#!/usr/bin/env bash
set -euo pipefail

# Reloading the Durable Object can disconnect players. Prefer a quiet moment,
# but keep a continuously occupied room from holding back every update.
for attempt in {1..11}; do
  online=$(curl -fsS --max-time 10 --retry 2 "$GAME_URL/api/world" |
    jq -er '.online | select(type == "number" and . >= 0 and floor == .)')
  if (( online == 0 )); then
    echo "Room empty."
    break
  fi
  if (( attempt == 11 )); then
    echo "::warning::Publishing after five minutes with $online player(s) still online."
    break
  fi
  echo "$online player(s) online. Checking again in 30 seconds."
  sleep 30
done

# A queued build or a manual rerun must never undo a newer game release.
git fetch --quiet --no-tags --depth=1 origin refs/heads/main
if ! git diff --quiet "$GITHUB_SHA" FETCH_HEAD -- . ':(exclude)docs' ':(exclude)**.md' ':(exclude).github'; then
  echo "::error::The game changed on main during this run. Only publish the latest build."
  exit 1
fi
