# Elecmetric Surface Area Calculator: all eight modes

`pages/<slug>/index.html` are the eight finished pages. Each is one self-contained file (engine, script and styles inlined). The mode strip links the pages to one another with `../<slug>/`, so keep the eight folders side by side, for example under `calculators/`.

| Mode | Folder |
|---|---|
| 01 Universal 3D Surface Area | `surface-area-calculator` |
| 02 Total, Lateral & Curved | `total-lateral-curved-surface-area` |
| 03 Open & Closed Containers | `open-closed-container-surface-area` |
| 04 Hollow Objects & Internal Surface | `hollow-object-surface-area` |
| 05 Composite Solids | `composite-solid-surface-area` |
| 06 Coating & Material | `surface-coating-material-calculator` |
| 07 Surface Area Unit Converter | `surface-area-unit-converter` |
| 08 Engineering Surface Analysis | `engineering-surface-analysis` |

The Related links at the foot of each page point to existing Elecmetric pages (`../volume-surface-area/`, `../area-calculator/` and so on) and to `../../converters/area-converter.html`.

`source/` holds what built them. Copy `source/tools` and `source/tests` into the Elecmetric folder to rebuild (`node tools/surfareaN_page.js`, N = nothing for Mode 01, then 2 to 8) and test (`node tests/surfareaN_test.js`; Mode 01 is `surfarea_test.js`). The page builders take the shell and style from `calculators/bcd-converter/index.html`, as the other Elecmetric standalone pages do. Modes 03 to 06 and 08 use the Mode 01 engine (`tools/surfarea_engine.js`); Mode 08 also uses the Mode 06 engine. Mode 07 stands alone.

Independent reference vectors are made by `tests/gen_surfarea*_vectors.py` (mpmath and exact Fractions; they do not read the JavaScript). `tests/surfarea*_ui_check.py` are Playwright browser checks.

Nothing here is registered in `site_pages.json`, `sitemap.xml` or `sw.js`.
