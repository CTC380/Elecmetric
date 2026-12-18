#!/bin/sh
# Rebuilds the Mean, Median, Mode & Range Calculator pages built so far (needs calculators/bcd-converter and calculators/log-solver in the project for the shell and style)
set -e
cd "$(dirname "$0")/.."
for m in mean median mode range all; do node tools/mmmr_${m}_page.js; done
