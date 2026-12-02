# Distance & Coordinate Measurement (8 modes): mode links fixed
- Modes 01-07 were built before the later modes existed, so their mode strip listed only some modes (Mode 01 linked none of 02-08). Every page now has the same full eight-mode strip, current mode highlighted. No "coming soon" chips remain.
- tools/distance_modes_patch.py holds the strip. Each tools/build_*_page.py builder now calls it just before writing its page, so a rebuild keeps all eight links. (The builders read calculators/lcm-calculator/index.html, which is not in this zip, so I could not rebuild here: the eight built pages were patched directly and the builders were syntax-checked.)
- Layout, engines and tests unchanged. The eight distance test files pass (about 66,000 checks).
- Not distance tests (left over from other suites, need files that are not in this zip): exponent_eng, halflife_eng, pe_eng, percent_eng, quad_eng, router.
- Slug note: your master site already has distance-calculator (2D or 3D). Mode 01 and Mode 02 here overlap it; decide whether to keep it, redirect it, or link it as the overview.
