#!/bin/sh
# Runs the Mean, Median, Mode & Range Calculator tests. Python 3 is only needed to regenerate the vectors.
set -e
cd "$(dirname "$0")/.."
node tests/mmmr_test.js
