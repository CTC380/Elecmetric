# Triangle Calculator, 7 modes: fixes
- Mode links: the pages only linked to some of each other through "related" chips. Every page now has a full seven-mode switcher (01 Triangle Solver ... 07 Visualizer) under the intro, current mode highlighted.
- Phone layout: four pages (right-triangle-calculator, heights-medians-bisectors-calculator, inradius-circumradius-calculator, geometry-visualizer) scrolled sideways at 390px because wide figures and tables stopped the single-column grid from shrinking. Fixed; all seven pages now fit.
- tools/triangle_modes_patch.js holds both fixes, and each tools/*_page.js builder now calls it just before writing its page, so rebuilding keeps them. (The builders read calculators/bcd-converter/index.html, which is not in this zip, so I could not run a rebuild here; I patched the seven built pages directly and syntax-checked the builders.)
- Already fine and unchanged: master layout, engine, tests (all seven test files pass, about 127,000 checks).
- Slug warning: right-triangle-calculator is also the Mode 01 slug of the separate Right Triangle suite (8 modes). They are different pages. Rename one of them before you merge both into the site.
