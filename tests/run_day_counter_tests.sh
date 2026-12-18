#!/bin/sh
# Runs every Day Counter test suite. Exit code is non-zero if any suite fails.
cd "$(dirname "$0")/.." || exit 1
rc=0
for t in day_counter_test day_counter_add_test day_counter_business_test day_counter_holiday_test day_counter_weekday_test day_counter_duration_test; do
  printf '%s: ' "$t"; node "tests/$t.js" | tail -1 || rc=1
done
exit $rc
