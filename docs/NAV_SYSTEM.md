# Site navigation system (header and footer)

One generator, two runtime files, one config. Every page (about 960) gets the same header and footer; nothing about a hub, subject, library section or lesson is typed into a page.

| File | Role |
|---|---|
| `tools/nav_config.json` | Hand-edited: menus, link groups (popular, converters, trust pages), footer layout, the All tools button |
| `tools/build_nav.js` | Generator. Reads the config plus `tools/category_hubs.js`, `categories/`, `tools/library_sections.json`, `lessons/`. Writes `nav-data.js` and the header and footer of every page |
| `nav.css`, `nav.js` | Hand-written runtime: mega menus, phone drawer, search dialog, display settings, back to top |
| `nav-data.js` | Generated (`window.EM_NAV`), loaded once and cached |
| `tests/nav_test.js` | Checks every page, every link, the data, idempotence |

## Run it

```bash
node tools/build_nav.js            # rewrite nav-data.js and every page (idempotent)
node tools/build_nav.js --check    # change nothing; exit 1 if anything is out of date
node tests/nav_test.js
```
`node tools/build_pages.js` runs it last. After any other generator (converters, categories, library, info pages), run `node tools/build_nav.js`; it replaces old headers and footers, so generators may keep writing their own.

## Growing the site

| You add | You do |
|---|---|
| A calculator | Register it as before. It appears in search (`search-index.js`) and, if it is on a hub page, in that hub's count |
| A calculator hub | Add it to `tools/category_hubs.js`, run the build. It appears in the Calculators menu, drawer, footer and search suggestions, with its description and "start here" calculators |
| A subject area | Add `categories/<slug>/`. A page marked `noindex` shows as Soon |
| A library section | Add it to `tools/library_sections.json`; `status: live` or `planned` controls the Soon badge |
| A lesson | Add `lessons/<slug>/index.html`; the first six appear in the Library menu |
| A link in a menu or the footer | Add `[href, label, note]` to a group in `nav_config.json` |
| A whole new menu | Add an entry to `menus` (`kind: "columns"` with groups or a source, or `"explorer"`) |

A link to a page that does not exist stops the build with the list of bad links.

## Behaviour

- Works without JavaScript: baked links in the header, the whole footer; `@media (scripting: none)` shows the menu row on phones.
- Desktop: four split menu items (link plus caret button), hover-intent and keyboard (Down, Left, Right, Esc). Calculators is a master-detail panel (hubs, subject areas, popular and workflows).
- Phone (up to 900px): drawer with accordions, search, display settings and All tools.
- Search: `/` or Ctrl/Cmd+K; reads `search-index.js` on first use. The home page keeps `/` for its own finder.
- Display settings: Theme everywhere. Digit grouping only on the home page (`digitsPages`), the only page that uses it.
- Current section is marked at runtime from the URL (`match` in the config).
- All classes start with `em-`; pages' own CSS cannot restyle the header. Do not use a bare `<nav>` element in the header: the home page styles `nav` globally.
- Redirect stubs are skipped. `404.html` uses root-absolute paths.
- `tools/library_article_template.html` carries the header for `technical-library/technical-articles/` (two levels deep).

## Replaced

`layout_standard.js` no longer writes its own header. The old `.tn-bar` on the home page, its dropdown script, the Theme and Digits buttons, and the `footer.mf` block with its back-to-top script are gone. Their old CSS rules in pages are now unused and can be deleted over time.
