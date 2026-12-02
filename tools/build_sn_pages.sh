#!/bin/sh
# Rebuilds all five Scientific Notation Calculator pages (needs calculators/bcd-converter and calculators/log-solver in the project for the shell and style)
set -e
cd "$(dirname "$0")/.."
for m in conv arith eng sig ena; do node tools/sn_${m}_page.js; done
