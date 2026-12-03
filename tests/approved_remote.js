/* The one remote script and the one security-policy meta that DEPLOY.md approves on every page (GTM_HEAD and CSP_META in tools/build_pages.js).
   Tests that prove "a page loads nothing from another host" call stripApproved(html) first, so the approved loader is not mistaken for an
   unapproved one. tests/run_tests.js (section 10) is where the loader, the policy and the allowed request hosts are themselves enforced:
   exactly one approved loader per page, and no other remote script or host.

   stripChrome(html) removes the shared site chrome that tools/build_nav.js adds AFTER the page generators run: the header and footer (with
   the footer's social-profile links), the same-origin nav and share scripts, the theme-restore script that reads localStorage, the nav
   stylesheet and the skip link. Per-calculator tests are about the calculator's own page, and the chrome has its own tests
   (tests/nav_test.js, tests/share_test.js), so they ignore it. Matching is by the data-em marker, so a new chrome script or stylesheet
   needs no change here. stripApproved includes stripChrome. */
const LOADER = '<script async src="https://www.googletagmanager.com/gtm.js?id=GTM-KSBHF53Z"></script>';
function stripChrome(html) {
  return String(html)
    .replace(/<!--em-hd:start-->[\s\S]*?<!--em-hd:end-->/g, '')
    .replace(/<!--em-ft:start-->[\s\S]*?<!--em-ft:end-->/g, '')
    .replace(/<header>\s*<div class="w">\s*<a class="brand"[\s\S]*?<\/header>/g, '')
    .replace(/<footer class="(?:mf|em-ft)"[\s\S]*?<\/footer>/g, '')
    .replace(/<script\b[^>]*\bdata-em\b[^>]*>[\s\S]*?<\/script>/g, '')
    .replace(/<link\b[^>]*\bdata-em\b[^>]*>/g, '')
    .replace(/<a class="em-skip" href="#main">[^<]*<\/a>/g, '')
    .replace(/<main id="main"/g, '<main');
}
function stripApproved(html) {
  return stripChrome(html)
    .split(LOADER).join('')
    .replace(/<meta http-equiv="Content-Security-Policy"[^>]*>/gi, '');
}
module.exports = { stripApproved, stripChrome, LOADER };
