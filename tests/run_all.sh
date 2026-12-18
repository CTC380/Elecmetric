#!/bin/sh
# Runs every Time Zone suite check. From the site root:  sh tests/run_all.sh
set -e
cd "$(dirname "$0")/.."
for t in timezone_test timezone_planner_test timezone_difference_test timezone_utc_test timezone_dst_test; do
  printf '%-28s' "$t"; node tests/$t.js | tail -1
done
printf '%-28s' "verify_ics.py"; python3 tests/verify_ics.py
rm -rf tests/ics_samples
