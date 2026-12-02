#!/bin/sh
# Runs the five Scientific Notation Calculator test files (3,452 + 3,930 + 3,289 + 7,445 + 6,263 checks). Python 3 is only needed to regenerate the vectors.
set -e
cd "$(dirname "$0")/.."
for t in conv arith eng sig ena; do node tests/sn_${t}_test.js; done
