# Browse by division

The home page section that lists every tool by division, built to take the current 487 tools and several thousand more without a code change.

## Files

| File | Role |
|---|---|
| `division.js` | The component (`ElecmetricDivisions.mount(element)`). No tool data inside it. |
| `division.css` | Styles. Every class starts with `dvb-`; colours come from the site tokens, so light and dark follow the page. |
| `division-data.js` | Generated. Divisions, subcategories, tool types and counts (about 15 KB). Loaded first, draws the overview. |
| `division-data/c01.js` … | Generated. The tools of one division. Loaded when the division is opened or when someone searches. |
| `tools/build_division_data.js` | The generator. `node tools/build_division_data.js` writes, `--check` verifies. |
| `tools/division_meta.json` | Short description and colour for each division. |
| `tests/division_test.js` | In the deploy gate. Fails if the data is stale, a tool link is dead, or a live calculator page is in no division. |

`index.html` creates `<section id="dvb-mount">` and loads `division.css` and `division.js` from the home script, so the rest of the home page does not wait for them.

## Where the data comes from

Nothing is typed twice.

- Divisions, subcategories and tool types: `tools/master_register.json` (`categories`, `subcategories`, `toolTypes`).
- Tools: the engine calculators in `master_register.json` plus every page in `tools/site_pages.json`. Each carries `category`, `subcategory`, `toolType`, keywords.
- Search text for a tool: its name plus keywords, inputs and outputs.

## Adding things

| To add | Do |
|---|---|
| A tool | Add it to `site_pages.json` (or the register, for an engine calculator) with its `category`, `subcategory` and `toolType`. Run `node tools/build_division_data.js`. |
| A subcategory | Add it to `master_register.json` under its division. It shows as **Planned** until it has a tool. |
| A division | Add it to `master_register.json`, add a line to `division_meta.json` (description, optional `hue` and `ini`), run the generator. The overview, side rail, filters and counts pick it up. |
| A tool type | Add it to `toolTypes` (and a short label in `SHORT` in the generator). A filter chip appears when it has tools. |

A page under `calculators/` that is not a redirect stub or a hub must be registered; the test names any that are not.

## Behaviour

- **Overview**: one card per division with its count and three largest subcategories. Cards are real links (`?division=C03`), so middle-click, copy link and no-JavaScript fallbacks work.
- **Division**: side rail on wide screens (a select on phones), subcategory jump chips, tools in a grid, the first 12 per subcategory with "Show all", planned subcategories listed, previous and next division.
- **Search**: every word must match (name first, then keywords, then division and subcategory names). Results are grouped by division, best group first, 8 per group with "Show all".
- **Filters**: tool type chips and an Application select apply to every view, and their counts update. Empty types are disabled.
- **Address bar**: `?division=C17&type=TT1&app=Airport&q=cable`. Opening a division pushes history; typing replaces it. Back and forward work.
- **Accessibility**: all controls are buttons or links; chips use `aria-pressed`; the current division uses `aria-current`; result counts are announced in a polite live region; focus moves to the division heading when it opens and back to its card on return; reduced-motion and coarse-pointer rules are included.

## Scaling

Each division is its own file, and only the taxonomy loads up front. Up to 1,500 tools all division files are fetched in the background after first paint, so search is instant. Above that, files load as divisions are opened and a search loads the rest once. A division file over 120 KB fails the test, which is the signal to split that division into more subcategories or divisions.

For a library of 3,000+ tools the overview stays at one card per division (the register plans 24), and the work moves to the subcategory level, which is already grouped and paged.
