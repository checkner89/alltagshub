#!/usr/bin/env bash
# Retry dependency resolution only when the build reports Maven rate limiting.
set -euo pipefail
log=$(mktemp)
trap 'rm -f "$log"' EXIT
for attempt in 1 2 3 4; do
  set +e
  gradle "$@" 2>&1 | tee "$log"
  statuses=("${PIPESTATUS[@]}")
  set -e
  if (( statuses[1] != 0 )); then exit "${statuses[1]}"; fi
  if (( statuses[0] == 0 )); then exit 0; fi
  if (( attempt == 4 )) || ! grep -Eq 'Received status code 429|HTTP (status code )?429' "$log" || ! grep -Eq 'Could not (resolve|get resource|GET)' "$log"; then
    exit "${statuses[0]}"
  fi
  delay=$((attempt * 60))
  echo "Dependency resolution rate-limited; retrying build in ${delay}s (attempt $((attempt+1))/4)." >&2
  sleep "$delay"
done
exit 1
