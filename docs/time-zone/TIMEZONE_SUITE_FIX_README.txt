Elecmetric Time Zone & World Clock suite (6 modes): checked against v1.99.152 and fixed to match the full suite
Copy the folders into the repo at the same paths. Nothing else in the repo is touched.

!! DECISION FOR YOU (not changed by me)
  calculators/time-zone-calculator/ is Mode 01 here ("Time Zone Converter") and also Mode 06 of the Time Calculator package I returned earlier ("Time Zone Calculator"). They are different pages; only one can live at that URL. This suite's page is the richer one (full IANA zone list, skipped/repeated-time handling, engine v1.4 shared with the other five modes), and its mode strip links to the other five. If you keep it, drop Mode 06 from the Time package and its mode-strip chip.

FIXED (all six page files changed)
  - Suite header, skip link and footer (build_nav), nav.css / nav.js / share.js: the pages still had the old plain header
  - Pin to My Tools ("Time Zone & World Clock Calculator (<mode>, Mode 0n)") and Share This Calculator on every page
  - Google Tag Manager sentence added to the privacy FAQ answer ("Is my data stored or sent anywhere?" / "Is anything sent or stored?") on all six pages
  - Breadcrumb (Home > Everyday Life & Home > Date > page), mode strip, section anchors and "On this page" bar were already correct and are kept
  - Left as supplied: each page's <link rel="canonical"> (https://elecmetric.com/calculators/<slug>/). Your other committed pages carry none and get theirs from the site build, so remove it if your build adds a second one.
  - No filename clashes with the repo (checked)

CHECKED (all six pages dropped into a copy of v1.99.152)
  timezone 111 / planner 85 / difference 57 / utc 83 / dst 85 checks passed, 0 failed
  verify_ics.py: 24 checks, 0 mismatches (python-dateutil reads every generated .ics)
  nav_test 24/24, share_test 19/19, category_pages_test 6,209/6,209, deploy-gate suite passes, every link points to a file that exists
  Rendered at 1280 px and 390 px: no sideways scroll, no script errors

NOT DONE (add in your suite): site_pages.json, engine registry, master_architecture.json, search-index.js, sitemap.xml, sw.js, hub and category pages (the package README lists the sitemap URLs)
NOTE: the README's "not checked" list still applies: .ics files in Google Calendar / Outlook / Apple Calendar, older browsers, screen readers. The engine reads tz data from the browser, so check a phone before publishing.
NOTE: rebuilding a page removes the suite header and share chrome; run build_nav again afterwards. If the engine changes, re-inline it into all six pages (block "Elecmetric Time Zone Engine v1.4") and rerun the tests.
