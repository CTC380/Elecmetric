/* Generates one crawlable landing page per conversion intent from the Elecmetric registry.
   Every number on a page is computed by engine.js at build time, so the engine stays the single source.
   Run: node tools/build_pages.js            (writes ./pages)
        BASE_URL=https://example.com/elecmetric node tools/build_pages.js   (adds canonical links and a root sitemap.xml; robots.txt is always written to the root) */
const fs = require('fs'), path = require('path');
/* Info and trust pages (about/, faq/, methodology/ ...): hand-written static pages at the site root, passed through unchanged and listed in the sitemap. */
const INFO_SLUGS = ['about', 'accessibility', 'advertising-disclosure', 'calculation-engine', 'changelog', 'contact', 'corrections-policy', 'editorial-policy', 'faq', 'help', 'how-to-use', 'methodology', 'report-error', 'sources-references-policy', 'technical-review-policy', 'why-choose-elecmetric', 'assurance', 'learn'];
const E = require('../engine.js');
E.setGrouping('intl');
/* Technical Assurance Centre pages written by tools/etaf_build.js (the hub is already listed through INFO_SLUGS). */
let ETAF_PATHS = [], ETAF_RECORDS = [];
try { ETAF_PATHS = JSON.parse(fs.readFileSync(path.join(__dirname, 'etaf', 'pages_manifest.json'), 'utf8')).urls.map((u) => u.replace(/^https:\/\/[^/]+\//, '')).filter((u) => u !== 'assurance/');   ETAF_RECORDS = JSON.parse(fs.readFileSync(path.join(__dirname, 'etaf', 'pages_manifest.json'), 'utf8')).noindexRecords.map((u) => u.replace(/^https:\/\/[^/]+\//, ''));
} catch (e) { ETAF_PATHS = []; }

/* "Tell us how to improve this page": no server, so Submit opens the visitor's email app with the message and the page address. Hidden when contact_email is empty. */
function feedbackBlock() {
  const mail = (JSON.parse(fs.readFileSync(path.join(__dirname, 'site_info.json'), 'utf8')) || {}).contact_email;
  if (!mail) return '';
  return '<section class="w fb" aria-labelledby="fb-h"><h2 id="fb-h">Tell us how to improve this page</h2><textarea id="fb-t" rows="4" maxlength="1500" placeholder="Your message ..." aria-label="Tell us how to improve this page"></textarea><p><button type="button" class="btn" id="fb-b">Email your suggestion</button> <button type=\"button\" class=\"btn\" id=\"sh-b\">Share this page</button> <span class="note" id="fb-n">This opens your email app. Nothing is sent until you press send.</span></p></section>' +
    '<script>(function(){var b=document.getElementById("fb-b");if(!b)return;b.onclick=function(){var t=document.getElementById("fb-t").value.trim(),n=document.getElementById("fb-n");if(!t){n.textContent="Please write a message first.";return}location.assign("mailto:"+' + JSON.stringify(mail) + '+"?subject="+encodeURIComponent("Elecmetric feedback: "+document.title)+"&body="+encodeURIComponent(t+"\\n\\nPage: "+location.href))}})();</script>' +
    '<script>(function(){var s=document.getElementById(\"sh-b\");if(!s)return;s.onclick=function(){var u=location.href,t=document.title,n=document.getElementById(\"fb-n\");if(navigator.share){navigator.share({title:t,url:u}).catch(function(){});return}if(navigator.clipboard&&navigator.clipboard.writeText){navigator.clipboard.writeText(u).then(function(){n.textContent=\"Link copied.\"},function(){n.textContent=\"Copy this address: \"+u})}else{n.textContent=\"Copy this address: \"+u}}})();</script>';
}

/* Author and review attribution for page footers. The author comes from tools/site_info.json; a reviewer is only ever named
   through tools/review_records.json, so a page cannot claim a review that has not been recorded. */
const SITE_INFO = JSON.parse(fs.readFileSync(path.join(__dirname, 'site_info.json'), 'utf8'));
const STD_NA = JSON.parse(fs.readFileSync(path.join(__dirname, 'standard_applicability.json'), 'utf8')).not_applicable || {};
const REVIEW_RECS = JSON.parse(fs.readFileSync(path.join(__dirname, 'review_records.json'), 'utf8')).records || {};
const TEAM_APPROVAL = JSON.parse(fs.readFileSync(path.join(__dirname, 'team_review_approval.json'), 'utf8'));
function attribution() {
  const total = E.CALCS.length, n = Object.keys(REVIEW_RECS).filter((k) => REVIEW_RECS[k] && REVIEW_RECS[k].approved).length;
  const who = SITE_INFO.credit ? SITE_INFO.credit + '. ' : '';
  const ap = n ? REVIEW_RECS[Object.keys(REVIEW_RECS).filter((k) => REVIEW_RECS[k] && REVIEW_RECS[k].approved)[0]].approved : null;
  if (ap) return who + 'Individual technical review recorded for ' + n + ' of ' + total + ' calculators (' + ap.reviewer + ', ' + ap.date + '). This is not a clause-by-clause review against licensed standards.';
  return who.trim();
}

/* Verification register (tools/verification_register.js): classification of every calculator and the checked / not-checked lists. */
const VREG = require('./verification_register.js'), VBASIS = JSON.parse(fs.readFileSync(path.join(__dirname, 'verification_register.json'), 'utf8')), SCOPE = JSON.parse(fs.readFileSync(path.join(__dirname, 'calc_scope.json'), 'utf8'));
function vectorCounts() { const vec = {}; JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'tests', 'reference_vectors.json'), 'utf8')).forEach((v) => { vec[v.id] = (vec[v.id] || 0) + 1; }); return vec; }
const REGISTER = VREG.build(E.CALCS, { records: REVIEW_RECS, basis: VBASIS, stdNA: STD_NA, vectors: vectorCounts(), today: new Date().toISOString().slice(0, 10), author: SITE_INFO.calculation_author || '', reviewer: '', teamApproval: null });
function scopeFor(id) { const e = REGISTER.reg[id], own = SCOPE.calculators[id], d = SCOPE.defaults[e.basis]; return { checked: (own || d).checked, notChecked: (own || d).notChecked, custom: !!own }; }
function verifBlock(def) {
  const e = REGISTER.reg[def.id], sc = scopeFor(def.id), li = (a) => '<ul>' + a.map((x) => '<li>' + esc(x) + '</li>').join('') + '</ul>';
  const row = (k, v) => '<tr><th scope="row">' + k + '</th><td>' + (v ? esc(v) : '<em>not recorded</em>') + '</td></tr>';
  return '<section id="verification"><h2>Verification status: ' + esc(e.label) + '</h2><div class="card vstat v-' + e.cls + '"><p style="margin:0"><strong>' + esc(e.label) + '.</strong> ' + esc(e.meaning) + (e.basisNote ? ' Basis: ' + esc(e.basisNote) + '.' : '') + '</p></div>' +
    '<p><strong>What this calculator checks</strong></p>' + li(sc.checked) + '<p><strong>What remains unverified</strong></p>' + li(sc.notChecked) +
    '<p><strong>Verification register entry</strong></p><div class="tw" tabindex="0" role="region" aria-label="Scrollable table: verification register"><table><tbody>' +
    row('Calculation author', e.author) + row('Technical review', e.individualApprovalStatus === 'Recorded' ? e.reviewer : 'No individual reviewer recorded') + row('Individual technical review', e.individualApprovalStatus === 'Recorded' ? 'Recorded (internal review)' : e.individualApprovalStatus) + row('Formula reference', e.reference) + row('Standard and edition', e.standard) +
    row('Standard review state', e.standardReviewStatus === 'scope_screened' ? 'Public-scope screened; licensed clause review still pending' : e.standardReviewStatus === 'clause_reviewed' ? 'Clause review recorded' : e.standardReviewStatus === 'not_applicable' ? 'Not applicable' : '') +
    row('Scope-screening note', e.standardScopeNote) + row('Cross-check test cases', e.vectors ? e.vectors + ' reference vectors (tests/reference_vectors.json)' : '') + row('Review date', e.reviewDate) + row('Next review date', e.nextReview) + row('Status', e.label) +
    '</tbody></table></div>' + (/BS 7671|AS\/NZS 3008/.test(e.standard || '') ? '<p class="note">Provisional standard constants: the values used for this standard have not been revalidated against its latest edition. Check them in a licensed copy before relying on the result.</p>' : '') + (e.missing.length ? '<p class="note">Needed before this calculator can be marked Verified: ' + esc(e.missing.join('; ')) + '.</p>' : '') + '</section>';
}

const EE = 1.602176634e-19;
/* [slug, from, to, calculator id, input overrides, headline outputs [[key, unit]], vary [key, unit, values], opposite slug] */
/* What each conversion depends on (audit 8 Dec 2026): shown before the calculator and first in the assumptions, so the missing variable is never a surprise. */
const NEEDS = {
  'kva-to-kw': 'Power factor. kW = kVA × PF, so kVA alone cannot give kW.',
  'kw-to-kva': 'Power factor. kVA = kW ÷ PF, so kW alone cannot give kVA.',
  'amps-to-kw': 'Supply voltage, the phase (single-phase or three-phase) and the power factor.',
  'kw-to-amps': 'Supply voltage, the phase (single-phase or three-phase) and the power factor.',
  'kva-to-amps': 'Supply voltage and the phase. No power factor is needed, because kVA is apparent power.',
  'watts-to-kwh': 'The operating time. kWh = W × hours ÷ 1,000, so watts alone cannot give energy.',
  'watts-to-joules': 'The elapsed time. J = W × s, so watts alone cannot give joules.',
  'joules-to-volts': 'The electric charge in coulombs. V = J ÷ C, so joules alone cannot give volts.',
  'watts-to-volts': 'The current or the resistance. V = W ÷ A, or V = √(W × R), depending on which you know.',
  'lux-to-lumens': 'The illuminated area. Lumens = lux × m², and the result assumes the illuminance is uniform over that area.',
  'lux-to-candela': 'The distance from the source. cd = lux × d² assumes a point source and the inverse-square law.',
  'candela-to-lumens': 'The beam angle. Lumens = cd × solid angle, so candela alone cannot give lumens.',
  'lumens-to-lux': 'The illuminated area and how evenly the light is spread over it. Lux = lumens ÷ m² gives the average only.'
};
const needsNote = (slug) => NEEDS[slug] ? '<p class="note" id="inputs-needed"><strong>What you need:</strong> ' + esc(NEEDS[slug]) + '</p>' : '';
const T = (slug, id, raw, head, vary, rev) => ({ slug, calc: id, raw, head, vary, rev });
const INTENTS = [
  Object.assign(T('amps-to-kw', 'amps-to-kw', { I: [100, 'A'], V: [400, 'V'], pf: 0.9, phase: 3, eff: 0.92 }, [['P', 'kW'], ['Pout', 'kW']], ['I', 'A', [5, 10, 20, 50, 100, 200, 500]], 'kw-to-amps'), { showEng: ['vt', 'eff'] }),
  Object.assign(T('kw-to-amps', 'three-phase-current', { P: [100, 'kW'], V: [400, 'V'], pf: 0.9, phase: 3 }, [['I', 'A']], ['P', 'kW', [1, 5, 10, 50, 100, 200, 500]], 'amps-to-kw'), { showEng: ['vt', 'eff'] }),
  T('hp-to-amps', 'motor-current', { P: [10, 'HP'], V: [415, 'V'], pf: 0.85, eff: 0.9, phase: 3 }, [['I', 'A']], ['P', 'HP', [0.5, 1, 2, 5, 10, 20, 50, 100]], 'amps-to-hp'),
  Object.assign(T('amps-to-hp', 'amps-to-kw', { I: [15, 'A'], V: [415, 'V'], pf: 0.85, phase: 3, eff: 0.9 }, [['Pout', 'HP']], ['I', 'A', [1, 2, 5, 10, 15, 20, 50, 100]], 'hp-to-amps'), { showEng: ['vt', 'eff'] }),
  T('amps-to-kva', 'amps-to-kva', { I: [100, 'A'], V: [415, 'V'], phase: 3 }, [['S', 'kVA']], ['I', 'A', [5, 10, 20, 50, 100, 200, 500]], 'kva-to-amps'),
  T('kva-to-amps', 'kva-to-amps', { S: [500, 'kVA'], V: [415, 'V'], phase: 3 }, [['I', 'A']], ['S', 'kVA', [10, 25, 63, 100, 250, 500, 1000]], 'amps-to-kva'),
  T('amps-to-va', 'amps-to-kva', { I: [10, 'A'], V: [230, 'V'], phase: 1 }, [['S', 'VA']], ['I', 'A', [1, 2, 5, 10, 16, 20, 32]], 'va-to-amps'),
  T('va-to-amps', 'kva-to-amps', { S: [2300, 'VA'], V: [230, 'V'], phase: 1 }, [['I', 'A']], ['S', 'VA', [100, 500, 1000, 2300, 3000, 5000, 10000]], 'amps-to-va'),
  T('amps-to-volts', 'power-vi-solver', { P: [2.07, 'kW'], V: '', I: [10, 'A'], pf: 0.9, phase: 1 }, [['V', 'V']], ['I', 'A', [1, 2, 5, 10, 20, 50]], 'volts-to-amps'),
  T('volts-to-amps', 'watts-to-amps', { P: [2070, 'W'], V: [230, 'V'], pf: 0.9, phase: 1 }, [['I', 'A']], ['V', 'V', [12, 24, 110, 230, 240, 400]], 'amps-to-volts'),
  T('amps-to-watts', 'amps-to-watts', { I: [10, 'A'], V: [230, 'V'], pf: 0.9, phase: 1 }, [['P', 'W']], ['I', 'A', [1, 2, 5, 10, 16, 20, 32]], 'watts-to-amps'),
  T('watts-to-amps', 'watts-to-amps', { P: [2070, 'W'], V: [230, 'V'], pf: 0.9, phase: 1 }, [['I', 'A']], ['P', 'W', [100, 500, 1000, 2070, 3000, 5000]], 'amps-to-watts'),
  T('kva-to-watts', 'kva-to-kw', { S: [100, 'kVA'], pf: 0.8 }, [['P', 'W']], ['S', 'kVA', [1, 5, 10, 50, 100, 500]], 'watts-to-kva'),
  T('watts-to-kva', 'kw-to-kva', { P: [80000, 'W'], pf: 0.8 }, [['S', 'kVA']], ['P', 'W', [1000, 5000, 10000, 50000, 80000, 100000]], 'kva-to-watts'),
  T('kva-to-kw', 'kva-to-kw', { S: [100, 'kVA'], pf: 0.8 }, [['P', 'kW']], ['S', 'kVA', [1, 5, 10, 50, 100, 500]], 'kw-to-kva'),
  T('kw-to-kva', 'kw-to-kva', { P: [80, 'kW'], pf: 0.8 }, [['S', 'kVA']], ['P', 'kW', [1, 5, 10, 50, 80, 100]], 'kva-to-kw'),
  { slug: 'kva-to-va', kind: 'unit', dim: 'apparent', fromU: 'kVA', toU: 'VA', calc: 'kva-to-kw', key: 'S', val: 5, vals: [0.1, 0.5, 1, 5, 10, 100], rev: 'va-to-kva' },
  { slug: 'va-to-kva', kind: 'unit', dim: 'apparent', fromU: 'VA', toU: 'kVA', calc: 'kva-to-kw', key: 'S', val: 5000, vals: [100, 500, 1000, 5000, 10000, 100000], rev: 'kva-to-va' },
  T('kw-to-volts', 'power-vi-solver', { P: [2.07, 'kW'], V: '', I: [10, 'A'], pf: 0.9, phase: 1 }, [['V', 'V']], ['P', 'kW', [0.5, 1, 2.07, 3, 5, 10]], 'volts-to-kw'),
  T('volts-to-kw', 'amps-to-kw', { I: [10, 'A'], V: [230, 'V'], pf: 0.9, phase: 1 }, [['P', 'kW']], ['V', 'V', [12, 24, 110, 230, 240, 415]], 'kw-to-volts'),
  T('kw-to-kwh', 'power-energy-time', { P: [2, 'kW'], E: '', t: [5, 'h'] }, [['E', 'kWh']], ['t', 'h', [0.5, 1, 2, 5, 8, 24]], 'kwh-to-kw'),
  T('kwh-to-kw', 'kwh-to-kw', { E: [12, 'kWh'], t: [4, 'h'] }, [['P', 'kW']], ['E', 'kWh', [1, 5, 12, 24, 50, 100]], 'kw-to-kwh'),
  T('kw-to-va', 'kw-to-kva', { P: [1, 'kW'], pf: 0.8 }, [['S', 'VA']], ['P', 'kW', [0.1, 0.5, 1, 2, 5, 10]], 'va-to-kw'),
  T('va-to-kw', 'kva-to-kw', { S: [10000, 'VA'], pf: 0.8 }, [['P', 'kW']], ['S', 'VA', [100, 500, 1000, 5000, 10000, 50000]], 'kw-to-va'),
  T('kwh-to-watts', 'kwh-to-kw', { E: [12, 'kWh'], t: [4, 'h'] }, [['P', 'W']], ['E', 'kWh', [1, 5, 12, 24, 50, 100]], 'watts-to-kwh'),
  T('watts-to-kwh', 'power-energy-time', { P: [500, 'W'], E: '', t: [6, 'h'] }, [['E', 'kWh']], ['t', 'h', [0.5, 1, 2, 6, 12, 24]], 'kwh-to-watts'),
  T('mah-to-wh', 'battery-mah-wh', { Q: [5000, 'mAh'], V: [3.7, 'V'], E: '' }, [['E', 'Wh']], ['Q', 'mAh', [1000, 2000, 3000, 5000, 10000, 20000]], 'wh-to-mah'),
  T('wh-to-mah', 'battery-mah-wh', { Q: '', V: [3.7, 'V'], E: [18.5, 'Wh'] }, [['Q', 'mAh']], ['E', 'Wh', [5, 10, 18.5, 50, 100]], 'mah-to-wh'),
  T('ah-to-wh', 'battery-mah-wh', { Q: [100, 'Ah'], V: [12, 'V'], E: '' }, [['E', 'Wh']], ['Q', 'Ah', [1, 2, 5, 10, 50, 100, 200]], 'wh-to-ah'),
  T('wh-to-ah', 'battery-mah-wh', { Q: '', V: [12, 'V'], E: [1200, 'Wh'] }, [['Q', 'Ah']], ['E', 'Wh', [12, 60, 120, 600, 1200, 2400]], 'ah-to-wh'),
  T('ah-to-kwh', 'battery-mah-wh', { Q: [100, 'Ah'], V: [48, 'V'], E: '' }, [['E', 'kWh']], ['Q', 'Ah', [10, 50, 100, 150, 200, 300]], 'kwh-to-ah'),
  T('kwh-to-ah', 'battery-mah-wh', { Q: '', V: [48, 'V'], E: [4.8, 'kWh'] }, [['Q', 'Ah']], ['E', 'kWh', [1, 2.4, 4.8, 10, 15, 25]], 'ah-to-kwh'),
  T('va-to-watts', 'kva-to-kw', { S: [1000, 'VA'], pf: 0.8 }, [['P', 'W']], ['S', 'VA', [100, 250, 500, 1000, 2500, 5000]], 'watts-to-va'),
  T('watts-to-va', 'kw-to-kva', { P: [800, 'W'], pf: 0.8 }, [['S', 'VA']], ['P', 'W', [100, 250, 500, 800, 2000, 5000]], 'va-to-watts'),
  T('volts-to-watts', 'power-vir', { V: [230, 'V'], I: [5, 'A'] }, [['P', 'W']], ['V', 'V', [12, 24, 110, 230, 400]], 'watts-to-volts'),
  T('watts-to-volts', 'power-vi-solver', { P: [1150, 'W'], V: '', I: [5, 'A'], pf: 1, phase: 1 }, [['V', 'V']], ['P', 'W', [100, 500, 1150, 2000, 5000]], 'volts-to-watts'),
  T('joules-to-watts', 'power-energy-time', { P: '', E: [3600, 'J'], t: [60, 's'] }, [['P', 'W']], ['E', 'J', [100, 1000, 3600, 10000, 100000]], 'watts-to-joules'),
  T('watts-to-joules', 'power-energy-time', { P: [100, 'W'], E: '', t: [10, 's'] }, [['E', 'J']], ['t', 's', [1, 10, 60, 600, 3600]], 'joules-to-watts'),
  T('joules-to-volts', 'energy-voltage-charge', { E: [24, 'J'], V: '', Q: [2, 'C'] }, [['V', 'V']], ['E', 'J', [1, 6, 12, 24, 100]], 'volts-to-joules'),
  T('volts-to-joules', 'energy-voltage-charge', { E: '', V: [12, 'V'], Q: [2, 'C'] }, [['E', 'J']], ['V', 'V', [1.5, 5, 12, 24, 230]], 'joules-to-volts'),
  T('ev-to-volts', 'energy-voltage-charge', { E: [5, 'eV'], V: '', Q: [EE, 'C'] }, [['V', 'V']], ['E', 'eV', [1, 5, 10, 100, 1000]], 'volts-to-ev'),
  T('volts-to-ev', 'energy-voltage-charge', { E: '', V: [5, 'V'], Q: [EE, 'C'] }, [['Eev', 'eV']], ['V', 'V', [1, 5, 12, 100, 1000]], 'ev-to-volts'),
  T('electricity-bill', 'electricity-bill-slabs', { E: 480, s1: 100, r1: 4, s2: 200, r2: 6, r3: 8, fc: 100, tax: 5 }, [['total', ''], ['energy', '']], ['E', '', [50, 100, 200, 300, 480, 800]], null),
  T('energy-consumption', 'energy-cost', { P: [2, 'kW'], h: 8, d: 30, t: 8 }, [['E', 'kWh']], ['P', 'kW', [0.1, 0.5, 1, 2, 5]], null),
  T('energy-cost', 'energy-cost', { P: [2, 'kW'], h: 8, d: 30, t: 8 }, [['E', 'kWh'], ['cost', '']], ['P', 'kW', [0.1, 0.5, 1, 2, 5]], null),
  T('ohms-law', 'vipr-solver', { V: [230, 'V'], I: [5, 'A'], R: '', P: '' }, [['R', 'Ω'], ['P', 'W']], ['I', 'A', [0.5, 1, 2, 5, 10, 20]], null),
  T('power-calculator', 'power-vir', { V: [230, 'V'], I: [5, 'A'] }, [['P', 'W']], ['I', 'A', [0.5, 1, 2, 5, 10, 20]], null),
  T('power-factor', 'power-factor', { P: [80, 'kW'], S: [100, 'kVA'] }, [['pf', ''], ['phi', '']], ['P', 'kW', [50, 60, 70, 80, 90, 100]], null),
  T('voltage-divider', 'voltage-divider', { Vin: [12, 'V'], R1: [10, 'kΩ'], R2: [10, 'kΩ'] }, [['Vo', 'V']], ['R2', 'kΩ', [1, 2.2, 4.7, 10, 22, 47]], null),
  Object.assign(T('voltage-drop', 'dc-voltage-drop', {}, [['Vd', 'V'], ['pct', '']], ['L', 'm', [10, 25, 50, 100, 200]], null), { hide: ['awg', 'D', 'rhoC', 'aC'], formHide: ['sz', 'awg', 'D', 'rhoC', 'aC'], formOpts: { mat: [1, 2, 3, 4, 5, 6] } }),
  T('watts-volts-amps-ohms', 'vipr-solver', { V: [12, 'V'], I: '', R: [6, 'Ω'], P: '' }, [['I', 'A'], ['P', 'W']], ['R', 'Ω', [1, 2, 6, 10, 100]], null),
  T('amps-to-ohms', 'vipr-solver', { V: [12, 'V'], I: [2, 'A'], R: '', P: '' }, [['R', 'Ω']], ['I', 'A', [0.5, 1, 2, 5, 10, 20]], 'ohms-to-amps'),
  T('ohms-to-amps', 'vipr-solver', { V: [12, 'V'], I: '', R: [6, 'Ω'], P: '' }, [['I', 'A']], ['R', 'Ω', [1, 2, 6, 10, 50, 100]], 'amps-to-ohms'),
  T('volts-to-ohms', 'vipr-solver', { V: [230, 'V'], I: [5, 'A'], R: '', P: '' }, [['R', 'Ω']], ['V', 'V', [12, 24, 110, 230, 400]], 'ohms-to-volts'),
  T('ohms-to-volts', 'vipr-solver', { V: '', I: [5, 'A'], R: [46, 'Ω'], P: '' }, [['V', 'V']], ['R', 'Ω', [1, 10, 46, 100, 1000]], 'volts-to-ohms'),
  T('kw-to-wh', 'power-energy-time', { P: [1.5, 'kW'], E: '', t: [2, 'h'] }, [['E', 'Wh']], ['t', 'h', [0.5, 1, 2, 5, 8, 24]], 'wh-to-kw'),
  T('wh-to-kw', 'power-energy-time', { P: '', E: [3000, 'Wh'], t: [2, 'h'] }, [['P', 'kW']], ['E', 'Wh', [100, 500, 1000, 3000, 5000, 10000]], 'kw-to-wh'),
  T('kw-to-joules', 'power-energy-time', { P: [2, 'kW'], E: '', t: [60, 's'] }, [['E', 'J']], ['t', 's', [1, 10, 60, 600, 3600]], 'joules-to-kw'),
  T('joules-to-kw', 'power-energy-time', { P: '', E: [360000, 'J'], t: [60, 's'] }, [['P', 'kW']], ['E', 'J', [1000, 36000, 360000, 3600000, 36000000]], 'kw-to-joules'),
  T('kj-to-watts', 'power-energy-time', { P: '', E: [36, 'kJ'], t: [60, 's'] }, [['P', 'W']], ['E', 'kJ', [1, 6, 36, 100, 360]], 'watts-to-kj'),
  T('watts-to-kj', 'power-energy-time', { P: [250, 'W'], E: '', t: [60, 's'] }, [['E', 'kJ']], ['t', 's', [1, 10, 60, 600, 3600]], 'kj-to-watts'),
  T('kw-to-kj', 'power-energy-time', { P: [2, 'kW'], E: '', t: [60, 's'] }, [['E', 'kJ']], ['t', 's', [1, 10, 60, 600, 3600]], 'kj-to-kw'),
  T('kj-to-kw', 'power-energy-time', { P: '', E: [360, 'kJ'], t: [60, 's'] }, [['P', 'kW']], ['E', 'kJ', [1, 6, 36, 100, 360, 3600]], 'kw-to-kj'),
  T('watts-to-wh', 'power-energy-time', { P: [250, 'W'], E: '', t: [2, 'h'] }, [['E', 'Wh']], ['t', 'h', [0.5, 1, 2, 5, 8, 24]], 'wh-to-watts'),
  T('wh-to-watts', 'power-energy-time', { P: '', E: [3000, 'Wh'], t: [2, 'h'] }, [['P', 'W']], ['E', 'Wh', [100, 500, 1000, 3000, 5000, 10000]], 'watts-to-wh'),
  T('lumens-to-lux', 'lumens-lux-area', { phi: 3000, E: '', A: [20, 'm²'], u: 1 }, [['E', '']], ['phi', '', [500, 1000, 3000, 5000, 10000]], 'lux-to-lumens'),
  T('lux-to-lumens', 'lumens-lux-area', { phi: '', E: 300, A: [50, 'm²'], u: 1 }, [['phi', '']], ['E', '', [50, 100, 300, 500, 750]], 'lumens-to-lux'),
  T('candela-to-lux', 'candela-lux-distance', { I: 1000, E: '', d: [5, 'm'], th: 0 }, [['E', '']], ['I', '', [100, 500, 1000, 2000, 5000]], 'lux-to-candela'),
  T('lux-to-candela', 'candela-lux-distance', { I: '', E: 25, d: [4, 'm'], th: 0 }, [['I', '']], ['E', '', [5, 10, 25, 50, 100]], 'candela-to-lux'),
  T('lumens-to-candela', 'candela-lumens-beam', { I: '', phi: 1000, th: 60 }, [['I', '']], ['phi', '', [100, 500, 1000, 2000, 5000]], 'candela-to-lumens'),
  T('candela-to-lumens', 'candela-lumens-beam', { I: 1000, phi: '', th: 60 }, [['phi', '']], ['I', '', [100, 500, 1000, 2000, 5000]], 'lumens-to-candela'),
  T('lumens-to-watts', 'lumens-watts', { phi: 800, P: '', eta: 80 }, [['P', 'W']], ['phi', '', [100, 400, 800, 1600, 3000]], 'watts-to-lumens'),
  T('watts-to-lumens', 'lumens-watts', { phi: '', P: [10, 'W'], eta: 100 }, [['phi', '']], ['P', 'W', [3, 5, 10, 20, 50]], 'lumens-to-watts'),
  T('lux-to-watts', 'lux-to-watts', { E: 300, A: [50, 'm²'], eta: 100, uf: 0.6, mf: 0.8 }, [['P', 'W'], ['phi', '']], ['E', '', [100, 300, 500, 750, 1000]], 'watts-to-lux'),
  T('watts-to-lux', 'watts-to-lux', { P: [100, 'W'], eta: 100, A: [20, 'm²'], uf: 0.6, mf: 0.8 }, [['E', '']], ['P', 'W', [10, 50, 100, 250, 500]], 'lux-to-watts'),
  T('lumens-to-millicandela', 'millicandela-lumens-beam', { I: '', phi: 1, th: 30 }, [['I', '']], ['phi', '', [0.5, 1, 2, 5, 10]], 'millicandela-to-lumens'),
  T('millicandela-to-lumens', 'millicandela-lumens-beam', { I: 5000, phi: '', th: 30 }, [['phi', '']], ['I', '', [500, 1000, 5000, 10000, 20000]], 'lumens-to-millicandela'),
  { slug: 'wire-gauge', kind: 'awg', calc: 'wire-gauge-conversion', rev: null }
];

const NAME = { amps: 'Amps', kw: 'kW', kva: 'kVA', va: 'VA', volts: 'Volts', watts: 'Watts', kwh: 'kWh', joules: 'Joules', ev: 'eV', mah: 'mAh', ah: 'Ah', hp: 'HP', wh: 'Wh', ohms: 'Ohms', kj: 'kJ', lumens: 'Lumens', lux: 'Lux', candela: 'Candela', millicandela: 'Millicandela' };
const TITLES = { 'electricity-bill': 'Electricity Bill (tariff slabs)', 'energy-consumption': 'Energy Consumption', 'energy-cost': 'Energy Cost (one appliance)', 'ohms-law': "Ohm's Law (V, I, R, P)", 'power-calculator': 'Power', 'power-factor': 'Power Factor', 'voltage-divider': 'Voltage Divider', 'voltage-drop': 'DC Cable Voltage Drop', 'watts-volts-amps-ohms': 'Watts, Volts, Amps and Ohms', 'wire-gauge': 'Wire Gauge (AWG)' };
const DESCS = {
  'kva-to-kw': 'Convert kVA to kW using power factor: kW = kVA × PF. Enter apparent power and power factor to see the result, calculation formula and worked examples.',
  'kw-to-kva': 'Convert kW to kVA using power factor: kVA = kW ÷ PF. Enter real power and power factor to see the result, the formula and worked examples.',
  'kva-to-amps': 'Calculate current from kVA and supply voltage. Includes single-phase and three-phase formulas, worked examples and typical electrical supply values.',
  'amps-to-kw': 'Convert amps to kW from voltage, phase and power factor. Single-phase and three-phase formulas, worked examples and a table of typical currents.',
  'kw-to-amps': 'Convert kW to amps from voltage, phase and power factor. Single-phase and three-phase formulas, worked examples and a table of typical loads.',
  'watts-to-kwh': 'Convert electrical power to energy by entering watts and operating time. Use kWh = W × hours ÷ 1,000, with worked examples and typical values.',
  'watts-to-joules': 'Convert watts to joules by multiplying power by the elapsed time: J = W × s. Formula, worked example and a table of typical values.',
  'joules-to-volts': 'Convert joules to volts from the electric charge: V = J ÷ C. Formula, worked example and a table of typical values. Charge is required.',
  'watts-to-volts': 'Find volts from watts using the current (V = W ÷ A) or the resistance (V = √(W × R)). Formula, worked example and a table of typical values.',
  'electricity-bill': 'Estimate a whole electricity bill from meter units, tariff slabs, a fixed charge and tax. For one appliance use Energy Cost. Formula and worked example.',
  'energy-consumption': 'Work out energy use in kWh from power, hours per day and days. Formula, worked example and a table of typical values.',
  'energy-cost': 'Work out the energy in kWh and running cost of one appliance from power, hours, days and tariff. For a whole bill use Electricity Bill. Formula and example.',
  'ah-to-wh': 'Convert Ah to Wh by multiplying the capacity by the battery voltage: Wh = Ah × V. Formula, worked example and a table of typical values.',
  'wh-to-ah': 'Convert Wh to Ah by dividing the energy by the battery voltage: Ah = Wh / V. Formula, worked example and a table of typical values.',
  'ah-to-kwh': 'Convert Ah to kWh from the battery voltage: kWh = Ah × V / 1,000. Formula, worked example and a table of typical values for 12 V to 48 V banks.',
  'kwh-to-ah': 'Convert kWh to Ah from the battery voltage: Ah = kWh × 1,000 / V. Formula, worked example and a table of typical values. Voltage is required.',
  'hp-to-amps': 'Convert motor HP to amps from voltage, efficiency, power factor and phase. Formula, worked example and a table. HP alone cannot give amps.',
  'amps-to-hp': 'Convert motor amps to shaft HP from voltage, efficiency, power factor and phase. Formula, worked example and a table. Amps alone cannot give HP.',
  'ohms-law': "Ohm's law calculator: enter any two of voltage, current, resistance and power and get the rest. Formula, worked example and typical values.",
  'power-calculator': 'Calculate electrical power from voltage and current, and resistance from the same two values. Formula, worked example and typical values.',
  'power-factor': 'Calculate power factor and phase angle from real power in kW and apparent power in kVA. Formula, worked example and typical values.',
  'voltage-divider': 'Calculate the output voltage and current of a two-resistor voltage divider. Formula, worked example and a table of typical values.',
  'voltage-drop': 'Calculate cable voltage drop from material, conductor size, length and current. Formula, worked example and a table of typical values.',
  'watts-volts-amps-ohms': 'Enter any two of watts, volts, amps and ohms and get the other two. Formula, worked example and a table of typical values.',
  'amps-to-ohms': 'Convert amps to ohms from the circuit voltage: R = V / I. Formula, worked example and a table of typical values. Amps alone cannot give ohms.',
  'ohms-to-amps': 'Convert ohms to amps from the circuit voltage: I = V / R. Formula, worked example and a table of typical values. Ohms alone cannot give amps.',
  'volts-to-ohms': 'Convert volts to ohms from the current: R = V / I. Ohm\'s law formula, worked example and a table of typical values. Volts alone cannot give ohms.',
  'ohms-to-volts': 'Convert ohms to volts from the current: V = I × R. Ohm\'s law formula, worked example and a table of typical values. Ohms alone cannot give volts.',
  'kw-to-wh': 'Convert kW to Wh by multiplying power by running time in hours. Formula, worked example and a table of typical values. kW is power, Wh is energy.',
  'wh-to-kw': 'Convert Wh to kW by dividing energy by running time in hours. Formula, worked example and a table of typical values. Wh is energy, kW is power.',
  'kw-to-joules': 'Convert kW to joules from the time in seconds: E = P × t. Formula, worked example and a table of typical values. One kW for one second is 1,000 J.',
  'joules-to-kw': 'Convert joules to kW by dividing the energy by the time in seconds, then by 1,000. Formula, worked example and a table of typical values.',
  'kj-to-watts': 'Convert kJ to watts by dividing the energy by the time in seconds. One watt is one joule per second. Formula, worked example and a table of values.',
  'kw-to-kj': 'Convert kW to kJ from the time in seconds: E = P × t. One kW is 1,000 joules per second. Formula, worked example and a table of typical values.',
  'kj-to-kw': 'Convert kJ to kW by dividing the energy by the time in seconds. Formula, worked example and a table of typical values.',
  'watts-to-wh': 'Convert watts to Wh by multiplying power by running time in hours. Formula, worked example and a table of typical values. Watts are power, Wh is energy.',
  'wh-to-watts': 'Convert Wh to watts by dividing energy by running time in hours. Formula, worked example and a table of typical values.',
  'watts-to-kj': 'Convert watts to kJ by multiplying the power by the time in seconds, then dividing by 1,000. Formula, worked example and a table of values.',
  'lumens-to-lux': 'Convert lumens to lux from the area the light covers: E = lumens / m². Formula, worked example and a table. Lumens alone cannot give lux.',
  'lux-to-lumens': 'Convert lux to lumens from the area: lumens = lux × m². Formula, worked example and a table of typical values. Lux alone cannot give lumens.',
  'candela-to-lux': 'Convert candela to lux from the distance with the inverse-square law: E = cd / d². Formula, worked example and a table of typical values.',
  'lux-to-candela': 'Convert lux to candela from the distance with the inverse-square law: cd = lux × d². Formula, worked example and a table of typical values.',
  'lumens-to-candela': 'Convert lumens to candela from the beam angle: cd = lumens / solid angle. Formula, worked example and a table. For millicandela, multiply by 1,000.',
  'candela-to-lumens': 'Convert candela to lumens from the beam angle: lumens = cd × solid angle. Formula, worked example and a table. Millicandela is cd / 1,000.',
  'lumens-to-watts': 'Convert lumens to watts with the lamp efficacy in lm/W: W = lumens / efficacy. Formula, worked example and a table. There is no single factor.',
  'watts-to-lumens': 'Convert watts to lumens with the lamp efficacy in lm/W: lumens = W × efficacy. Formula, worked example and a table. There is no single factor.',
  'lux-to-watts': 'Convert lux to watts for a room: lamp lumens = lux × area / (utilisation × maintenance), then watts = lumens / efficacy. Formula, worked example and a table.',
  'watts-to-lux': 'Convert watts to lux for a room: lumens = watts × efficacy, then lux = lumens × utilisation × maintenance / area. Formula, worked example and a table.',
  'lumens-to-millicandela': 'Convert lumens to millicandela from the beam angle: mcd = lumens / solid angle × 1,000. Formula, worked example and a table for LED data sheets.',
  'millicandela-to-lumens': 'Convert millicandela to lumens from the beam angle: lumens = mcd / 1,000 × solid angle. Formula, worked example and a table for LED data sheets.'
};
const titleOf = (s) => TITLES[s] || s.split('-to-').map((p) => NAME[p]).join(' to ');
const GROUPS = [
  ['Current, power and apparent power', ['amps-to-kw', 'kw-to-amps', 'hp-to-amps', 'amps-to-hp', 'amps-to-kva', 'kva-to-amps', 'amps-to-va', 'va-to-amps', 'amps-to-watts', 'watts-to-amps', 'kva-to-kw', 'kw-to-kva', 'kva-to-watts', 'watts-to-kva', 'va-to-kw', 'kw-to-va', 'va-to-watts', 'watts-to-va', 'kva-to-va', 'va-to-kva']],
  ['Voltage', ['amps-to-volts', 'volts-to-amps', 'kw-to-volts', 'volts-to-kw', 'volts-to-watts', 'watts-to-volts']],
  ['Energy and cost', ['kw-to-kwh', 'kwh-to-kw', 'kw-to-wh', 'wh-to-kw', 'watts-to-wh', 'wh-to-watts', 'watts-to-kwh', 'kwh-to-watts', 'energy-consumption', 'energy-cost', 'electricity-bill']],
  ['Joules, electron-volts and batteries', ['joules-to-watts', 'watts-to-joules', 'kw-to-joules', 'joules-to-kw', 'kj-to-watts', 'watts-to-kj', 'kw-to-kj', 'kj-to-kw', 'joules-to-volts', 'volts-to-joules', 'ev-to-volts', 'volts-to-ev', 'mah-to-wh', 'wh-to-mah', 'ah-to-wh', 'wh-to-ah', 'ah-to-kwh', 'kwh-to-ah']],
  ['Ohms and resistance', ['amps-to-ohms', 'ohms-to-amps', 'volts-to-ohms', 'ohms-to-volts']],
  ['Lighting', ['lumens-to-lux', 'lux-to-lumens', 'candela-to-lux', 'lux-to-candela', 'lumens-to-candela', 'candela-to-lumens', 'lumens-to-watts', 'watts-to-lumens', 'lux-to-watts', 'watts-to-lux', 'lumens-to-millicandela', 'millicandela-to-lumens']],
  ['Circuit laws and design', ['ohms-law', 'watts-volts-amps-ohms', 'power-calculator', 'power-factor', 'voltage-divider', 'voltage-drop', 'wire-gauge']]
];

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
let BASE = '';
const normBase = (b) => String(b || '').replace(/\/$/, '');
const unitTxt = (u) => (u ? ' ' + u : '');

function merged(def, over) { const r = E.defaultsRaw(def); return Object.assign(r, over); }
function run(def, raw, who) {
  const r = E.calculate(def, raw);
  if (!r.ok) throw new Error(who + ': ' + r.errors.map((e) => e.key + ' ' + e.msg).join('; '));
  return r;
}
/* Lighting outputs are plain numbers whose unit is only in the label: Luminous flux (lm), Illuminance (lux), Luminous intensity (cd). */
const lightUnit = (label) => { const m = /\((lm|lux|cd|mcd)\)$/.exec(label); return m ? ' ' + m[1] : ''; };
function outVal(r, key, unit, who) {
  const o = r.outputs.find((x) => x.key === key);
  if (!o) throw new Error(who + ': no output ' + key + ' in ' + r.outputs.map((x) => x.key).join(','));
  return { o, num: E.show(o, unit), text: E.show(o, unit) + unitTxt(unit) + (unit ? '' : lightUnit(o.label)) };
}
/* Share link understood by index.html: #id?key=value:unit for every input that differs from the default. */
function appLink(def, raw, prefix) {
  const parts = [];
  def.inputs.forEach((s) => {
    const cur = raw[s.key];
    if (s.type === 'enum') { if (Number(cur) !== s.def) parts.push(s.key + '=' + cur); return; }
    const v = Array.isArray(cur) ? cur[0] : cur, u = Array.isArray(cur) ? cur[1] : s.unit;
    if (String(v) !== String(s.def) || u !== s.unit) parts.push(s.key + '=' + encodeURIComponent(v) + (u ? ':' + encodeURIComponent(u) : ''));
  });
  return (prefix || '../') + '#' + def.id + (parts.length ? '?' + parts.join('&') : '');
}
const SUP = { '-': '⁻', 0: '⁰', 1: '¹', 2: '²', 3: '³', 4: '⁴', 5: '⁵', 6: '⁶', 7: '⁷', 8: '⁸', 9: '⁹' };
const sci = (v) => { const m = v.toExponential(9).replace(/\.?0+e/, 'e').split('e'); return m[0] + ' × 10' + String(Number(m[1])).split('').map((c) => SUP[c]).join(''); };
function inputRows(def, raw, hide) {
  const rows = [];
  def.inputs.forEach((s) => {
    if (hide && hide.indexOf(s.key) >= 0) return;
    const cur = raw[s.key];
    if (s.type === 'enum') { rows.push([s.label, s.labels[cur]]); return; }
    const v = Array.isArray(cur) ? cur[0] : cur, u = Array.isArray(cur) ? cur[1] : s.unit;
    if (v === '' || v == null) return;
    rows.push([s.label.replace(/ \(used when[^)]*\)/, ''), (Number(v) !== 0 && Math.abs(Number(v)) < 1e-6 ? sci(Number(v)) : E.fmt(Number(v), 6)) + unitTxt(u) + (Number(v) === EE && u === 'C' ? ' (1 e, one elementary charge)' : '')]);
  });
  return rows;
}

/* Social preview image: needs an absolute address, so it is added with the canonical at deploy time only. */
const socialImg = () => BASE ? '<meta property="og:image" content="' + BASE + '/og-image.png"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630"><meta property="og:image:alt" content="Elecmetric: electrical engineering calculators with formulas and working shown"><meta name="twitter:image" content="' + BASE + '/og-image.png">' : '';
/* Content-Security-Policy for GitHub Pages. The only remote script is the approved GTM loader; GTM/Analytics request endpoints are narrowly allowlisted. */
const CSP_META = "<meta http-equiv=\"Content-Security-Policy\" content=\"default-src 'self'; script-src 'self' 'unsafe-inline' https://www.googletagmanager.com https://translate.google.com https://translate.googleapis.com https://www.gstatic.com; style-src 'self' 'unsafe-inline' https://translate.googleapis.com https://www.gstatic.com; img-src 'self' data: https://www.google-analytics.com https://www.googletagmanager.com https://translate.google.com https://translate.googleapis.com https://www.gstatic.com; font-src 'self'; connect-src 'self' https://www.googletagmanager.com https://www.google-analytics.com https://region1.google-analytics.com https://analytics.google.com https://translate.googleapis.com https://translate-pa.googleapis.com; frame-src 'self' https://translate.google.com; object-src 'none'; base-uri 'self'; form-action 'none'\">";
const GTM_HEAD = '<script async src=\"https://www.googletagmanager.com/gtm.js?id=GTM-KSBHF53Z\"></script><script>\n  window.dataLayer = window.dataLayer || [];\n  function gtag(){dataLayer.push(arguments);}\n  gtag(\'js\', new Date());\n</script>';
function placeGtmAfterCsp(html) {
  const loader = '<script async src="https://www.googletagmanager.com/gtm.js?id=GTM-KSBHF53Z"></script>';
  let at;
  while ((at = html.indexOf(loader)) >= 0) {
    const inlineStart = html.indexOf('<script>', at + loader.length);
    if (inlineStart < 0) break;
    const inlineEnd = html.indexOf('</script>', inlineStart);
    if (inlineEnd < 0) break;
    html = html.slice(0, at) + html.slice(inlineEnd + '</script>'.length);
  }
  /* One policy for every page: a standalone page's own CSP meta is replaced by CSP_META, so older wildcard policies cannot survive a build. */
  { let seen = false; html = html.replace(/<meta http-equiv="Content-Security-Policy"[^>]*>/gi, () => { if (seen) return ''; seen = true; return CSP_META; }); }
  const csp = /<meta http-equiv="Content-Security-Policy"[^>]*>/i.exec(html);
  if (csp) return html.slice(0, csp.index + csp[0].length) + GTM_HEAD + html.slice(csp.index + csp[0].length);
  return html.replace(/<head[^>]*>/i, (head) => head + GTM_HEAD);
}

const TOOL_UX = require('./tool_ux.js');
function updateTagManagerFaq(html) {
  return html.replace(/(<h3[^>]*>Is anything sent to a server\?<\/h3>\s*<p>)([\s\S]*?)(<\/p>)/gi, (all, open, answer, close) => {
    if (/Google Tag Manager/i.test(answer)) return all;
    let local = answer.replace(/^\s*No\.\s*/i, '').replace(/The page[’']s security policy also blocks it from sending data to other sites, so nothing you enter leaves your device\.?/gi, '').trim();
    if (!local || /^Everything runs in your browser\.?$/i.test(local) || /^The calculation(?: and the [^.]+)? runs in your browser\.?$/i.test(local)) local = 'The calculator runs in your browser.';
    return open + local + ' This page also loads Google Tag Manager; data collected by tags depends on its configuration.' + close;
  });
}
function page(slug, h1, desc, body, extraHead, tail, o) {
  o = o || {};
  const url = o.url !== undefined ? o.url : (BASE ? BASE + '/pages/' + slug + '.html' : ''), up = o.prefix !== undefined ? o.prefix : '../';
  const title = o.title || (h1 + ' | Elecmetric');
  const rendered = '<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">'+ CSP_META + GTM_HEAD +
    '<title>' + esc(title) + '</title><meta name="description" content="' + esc(desc) + '">' + (url ? '<link rel="canonical" href="' + url + '">' : '') +
    '<meta property="og:title" content="' + esc(title) + '"><meta property="og:description" content="' + esc(desc) + '"><meta property="og:type" content="website"><meta property="og:site_name" content="Elecmetric">' + (url ? '<meta property="og:url" content="' + url + '">' + socialImg() : '') +
    '<meta name="twitter:card" content="summary_large_image"><meta name="twitter:title" content="' + esc(title) + '"><meta name="twitter:description" content="' + esc(desc) + '">' +
    '<meta name="theme-color" content="#043B79"><link rel="icon" href="' + up + 'icon.svg" type="image/svg+xml"><link rel="apple-touch-icon" href="' + up + 'apple-touch-icon.png"><link rel="manifest" href="' + up + 'manifest.webmanifest">' + (extraHead || '') + '<style>' + CSS + TOOL_UX.CSS + '</style></head><body>' + body + (tail || '') + '<script>try{if("serviceWorker"in navigator&&/^https?:/.test(location.protocol))navigator.serviceWorker.register("' + up + 'sw.js")}catch(e){}</script></body></html>';
  return updateTagManagerFaq(rendered);
}
const CSS = '.fb textarea{width:100%;font:15px/1.5 var(--body);padding:10px 12px;border:1px solid var(--line);border-radius:10px;background:var(--field);color:var(--ink);resize:vertical}.fb textarea:focus{outline:2px solid var(--gold);outline-offset:1px}:root{--bg:#F1F6FC;--surface:#fff;--ink:#0A2347;--muted:#4B5F86;--line:#D3DFEF;--navy:#043B79;--on-navy:#FFFFFF;--gold:#B34A00;--gold-fill:#FFEFDC;--field:#F4F8FE;--err:#B3261E;--mono:ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;--display:"Arial Narrow","Roboto Condensed",system-ui,sans-serif;--body:system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;--navy-2:#0A5BBB;--cyan:#0062DE;--num:#043B79;--orange:#FF7A00;--gold-grad:linear-gradient(135deg,#FFA43D 0%,#FF7A00 52%,#E85F00 100%);--hero:radial-gradient(1000px 360px at 90% -35%,rgba(0,98,222,.55),transparent 62%),radial-gradient(640px 240px at 0% 110%,rgba(255,122,0,.20),transparent 60%),linear-gradient(135deg,#032A58,#043B79 58%,#0A55A8);--r:14px;--sh-0:0 1px 2px rgba(4,35,80,.06);--sh-1:0 1px 2px rgba(4,35,80,.05),0 6px 18px rgba(4,35,80,.07);--sh-2:0 2px 4px rgba(4,35,80,.05),0 22px 44px -14px rgba(4,35,80,.24);--ring:0 0 0 3px rgba(0,98,222,.26);color-scheme:light dark;box-sizing:border-box;padding-top:env(safe-area-inset-top,0px);padding-bottom:env(safe-area-inset-bottom,0px)}' +
  '@media(prefers-color-scheme:dark){:root:not([data-theme=light]){--bg:#04122B;--surface:#0A2046;--ink:#EAF2FF;--muted:#A0B5DA;--line:#183868;--navy:#031B3F;--on-navy:#EAF2FF;--gold:#FF9A3D;--gold-fill:#3D2410;--field:#071B3C;--err:#FF8A80;--navy-2:#0B4A98;--cyan:#4DA3FF;--orange:#FF8A1F;--num:#FFB066;--sh-0:0 1px 2px rgba(0,0,0,.4);--sh-1:0 1px 2px rgba(0,0,0,.35),0 8px 22px rgba(0,0,0,.35);--sh-2:0 2px 4px rgba(0,0,0,.4),0 24px 48px -14px rgba(0,0,0,.7);--ring:0 0 0 3px rgba(77,163,255,.34)}}:root[data-theme=dark]{--bg:#04122B;--surface:#0A2046;--ink:#EAF2FF;--muted:#A0B5DA;--line:#183868;--navy:#031B3F;--on-navy:#EAF2FF;--gold:#FF9A3D;--gold-fill:#3D2410;--field:#071B3C;--err:#FF8A80;--navy-2:#0B4A98;--cyan:#4DA3FF;--orange:#FF8A1F;--num:#FFB066;--sh-0:0 1px 2px rgba(0,0,0,.4);--sh-1:0 1px 2px rgba(0,0,0,.35),0 8px 22px rgba(0,0,0,.35);--sh-2:0 2px 4px rgba(0,0,0,.4),0 24px 48px -14px rgba(0,0,0,.7);--ring:0 0 0 3px rgba(77,163,255,.34);color-scheme:dark}:root[data-theme=light]{color-scheme:light}' +
  '*{box-sizing:border-box}body{margin:0;background:var(--bg);color:var(--ink);font:15px/1.55 var(--body)}a{color:inherit}' +
  'header{background:var(--navy);color:var(--on-navy);border-bottom:3px solid var(--gold)}.w{max-width:860px;margin:0 auto;padding:0 max(16px,env(safe-area-inset-left,0px))}' +
  'header .w{display:flex;justify-content:space-between;align-items:center;gap:12px;padding-block:12px;flex-wrap:wrap}header a{text-decoration:none;font:600 20px var(--display);letter-spacing:.04em;text-transform:uppercase}header nav a{font:500 13px var(--body);text-transform:none;letter-spacing:0;margin-left:14px;opacity:.9}' +
  'main{padding-block:24px 56px}h1{font:600 32px/1.1 var(--display);margin:0 0 8px;text-wrap:balance}h2{font:600 20px var(--display);letter-spacing:.02em;margin:28px 0 8px;text-transform:uppercase}.lede{color:var(--muted);margin:0 0 16px;max-width:62ch}' +
  '.card{background:var(--surface);border:1px solid var(--line);border-radius:4px;padding:16px 18px;margin:12px 0}.ans{border-left:4px solid var(--gold);display:flex;flex-wrap:wrap;gap:6px 24px;align-items:baseline;justify-content:space-between}.big{font:600 28px var(--display)}' +
  '.jump{margin:8px 0 4px}details.more{border:1px solid var(--line);border-radius:12px;background:var(--surface);margin:14px 0;padding:0 16px;box-shadow:var(--sh-0)}details.more>summary{cursor:pointer;list-style:none}details.more>summary::-webkit-details-marker{display:none}details.more>summary h2{margin:14px 0}details.more>summary h2::after{content:"+";margin-left:auto;color:var(--gold)}details.more[open]>summary h2::after{content:"\\2212"}details.more[open]{padding-bottom:12px}@media print{.jump{display:none}}' +
  '.btn{display:inline-block;background:var(--navy);color:var(--on-navy);padding:9px 16px;border-radius:4px;text-decoration:none;font-weight:600;border:1px solid var(--gold)}.chip{display:inline-block;margin:3px 6px 3px 0;padding:5px 12px;border:1px solid var(--line);border-radius:999px;background:var(--surface);text-decoration:none;font-size:14px}.chip:hover{border-color:var(--gold)}main li>a:only-child{display:inline-block;padding:3px 0}' +
  'code,pre,.f,td.n{font-family:var(--mono)}.f{background:var(--field);border:1px solid var(--line);padding:10px 12px;border-radius:4px;overflow-x:auto;white-space:pre-wrap}ol.steps{padding-left:22px;font-family:var(--mono);font-size:13px}ol.steps li{margin:4px 0}' +
  '.tw{overflow-x:auto}table{border-collapse:collapse;width:100%;background:var(--surface)}th,td{border:1px solid var(--line);padding:6px 10px;text-align:left}td.n{text-align:right}tr.me td{background:var(--gold-fill)}th{background:var(--field);font-weight:600}.note{color:var(--muted);font-size:13px}ul{padding-left:20px}footer{border-top:1px solid var(--line);color:var(--muted);font-size:13px;padding-block:16px}' +
  'h3{font:600 16px var(--body);margin:18px 0 4px}h3+p{margin:0;max-width:68ch}' +
  '.tres .tact{flex:0 0 100%;display:flex;flex-wrap:wrap;gap:8px;margin-top:8px}@media print{.tact{display:none}}' +
  '.tres .phasor{flex:0 0 100%;margin-top:12px}.phasor svg{display:block;width:100%;max-width:360px;height:auto;font:11px var(--body)}' +
  '.arow{grid-column:1/-1;border:1px solid var(--line);border-radius:10px;padding:10px 12px 12px;margin:0}.arow[hidden]{display:none}.arow legend{font-weight:700;font-size:13px;padding:0 6px}.arow .tgrid{margin-top:2px}.arow-bar{grid-column:1/-1;display:flex;flex-wrap:wrap;gap:8px;align-items:center}.arow-bar .note{margin:0}.arow .rm{margin-top:10px}.mgrid{margin-top:10px}.mgrid .mbody[hidden]{display:none}.mgrid .tgrid{margin-top:8px}.mgrid .fillm{margin-top:10px}.tres .rchart{flex:0 0 100%;margin-top:12px}.rchart svg{display:block;width:100%;height:auto;font:12px var(--body)}.rchart h3{margin:0 0 6px;font-size:14px}.tres .carry{flex:0 0 100%;margin-top:10px}.carry .chip{display:inline-block;margin:4px 6px 0 0}.arow .rm[hidden],#add-row[hidden]{display:none}@media print{.arow-bar,.arow .rm{display:none}}' +
  '.tgrid{display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:12px 16px}.tgrid label{display:block;font-weight:600;font-size:13px;margin-bottom:4px}.trow{display:flex;gap:6px}.trow input,.trow select,.tgrid>div>select{font:16px var(--body);color:var(--ink);background:var(--field);border:1px solid var(--line);border-radius:4px;padding:8px;min-height:40px}.trow input{flex:1;min-width:0}.tgrid>div>select{width:100%}.hint{color:var(--muted);font-size:12px;margin-top:3px}.err{color:var(--err)}.tres{display:flex;flex-wrap:wrap;gap:6px 28px;align-items:baseline}.tres .big small{display:block;font:500 13px var(--body);color:var(--muted)}' +
  fs.readFileSync(path.join(__dirname, 'premium_static.css'), 'utf8').replace(/\n/g, '');
const HEAD = (rootPrefix) => '<header><div class="w"><a class="brand" href="' + rootPrefix + '"><img src="' + rootPrefix + 'logo.png" alt="Elecmetric" width="160" height="40"></a><nav><a href="index.html">All conversions</a><a href="' + rootPrefix + 'converters/index.html">Conversion Centre</a><a href="' + rootPrefix + 'calculators/">Calculators</a><a href="' + rootPrefix + 'calculators/all-tools/">All Tools</a><a href="' + (rootPrefix || './') + '#verification">How it is verified</a></nav></div></header>';
/* Site footer navigation: five link columns, then the disclaimer. `up` is the relative path back to the site root ('' , '../' or '../../').
   Every target below is a page the build writes, so the deploy guard still checks them. Calculator categories come from the same list as the hubs. */
/* Opened straight from disk (file://), a link to a folder shows a directory listing instead of its index.html, so this script opens index.html for any link to a folder (logo, top nav, footer) in that case only. On a web server nothing changes. */
const FOOT_FILE_JS = '<script>(function(){if(location.protocol!=="file:")return;document.addEventListener("click",function(e){if(e.defaultPrevented||e.button||e.metaKey||e.ctrlKey||e.shiftKey)return;var a=e.target.closest&&e.target.closest("a[href]");if(!a||a.target)return;var m=/^([^?#]*)(.*)$/.exec(a.getAttribute("href"));if(!m[1]||/^[a-z][a-z0-9+.-]*:/i.test(m[1])||!/[/]$/.test(m[1]))return;e.preventDefault();location.href=m[1]+"index.html"+m[2]})})();</script>';
const TOP_BTN = '<button type="button" class="totop" id="totop" aria-label="Back to top" tabindex="-1">\u2191 Top</button>';
const TOP_JS = '<script>(function(){var b=document.getElementById("totop");if(!b)return;var t=0;function u(){t=0;var on=(window.pageYOffset||document.documentElement.scrollTop)>400,bar=document.getElementById("bar"),h=bar&&bar.offsetHeight?bar.offsetHeight:0;b.classList.toggle("on",on);b.tabIndex=on?0:-1;b.style.bottom=h?"calc("+(h+16)+"px + env(safe-area-inset-bottom,0px))":"";}function q(){if(!t)t=requestAnimationFrame(u)}window.addEventListener("scroll",q,{passive:true});window.addEventListener("resize",q);b.addEventListener("click",function(){var r=window.matchMedia&&matchMedia("(prefers-reduced-motion: reduce)").matches;window.scrollTo({top:0,behavior:r?"auto":"smooth"})});u()})();</script>';
/* The 16 info and trust pages, in the order the hand-written pages list them in their own footers. Shared by every generated page. */
const INFO_FOOT = [['about', 'About'], ['why-choose-elecmetric', 'Why choose Elecmetric'], ['how-to-use', 'How to use'], ['help', 'Help Centre'], ['faq', 'FAQ'], ['contact', 'Contact'], ['methodology', 'Methodology'], ['calculation-engine', 'Calculation engine'], ['technical-review-policy', 'Review & verification policy'], ['sources-references-policy', 'Sources & references'], ['editorial-policy', 'Editorial policy'], ['corrections-policy', 'Corrections policy'], ['advertising-disclosure', 'Advertising disclosure'], ['accessibility', 'Accessibility'], ['report-error', 'Report an error'], ['changelog', 'Changelog']];
function megaFooter(up) {
  const a = (href, text) => '<li><a href="' + up + href + '">' + esc(text) + '</a></li>';
  const col = (title, href, items) => '<div class="mf-col"><p class="mf-h">' + (href ? '<a href="' + up + href + '">' + esc(title) + '</a>' : esc(title)) + '</p><ul>' + items.join('') + '</ul></div>';
  const mail = SITE_INFO.contact_email ? '<li><a href="mailto:' + esc(SITE_INFO.contact_email) + '">Contact us</a></li>' : '';
  const grid =
    col('Calculators', 'calculators/', CATS.map((k) => a('calculators/' + k.slug + '/', k.name))) +
    col('Popular calculators', 'calculators/', [['cable-size', 'Cable Size'], ['voltage-drop', 'Voltage Drop'], ['breaker-size', 'Breaker Size'], ['motor-current', 'Motor Current'], ['transformer-sizing', 'Transformer Sizing'], ['earth-resistance', 'Earth Resistance'], ['pf-correction-kvar', 'Power Factor Correction'], ['generator-sizing', 'Generator Sizing'], ['battery-bank-sizing', 'Battery Bank Sizing'], ['pv-energy', 'Solar PV Energy']].map(([s, t]) => a('calculators/' + s + '/', t))) +
    col('Conversions', 'converters/index.html', [a('pages/index.html', 'Electrical conversions'), a('pages/kw-to-amps.html', 'kW to Amps'), a('pages/amps-to-kw.html', 'Amps to kW'), a('pages/kva-to-kw.html', 'kVA to kW'), a('pages/watts-to-amps.html', 'Watts to Amps'), a('converters/length-converter.html', 'Length'), a('converters/power-converter.html', 'Power'), a('converters/energy-converter.html', 'Energy'), a('converters/temperature-converter.html', 'Temperature'), a('pages/wire-gauge.html', 'AWG to mm\u00b2')]) +
    col('Formulas', 'converters/index.html', [a('converters/ohms-law-formulas.html', 'Ohm\u2019s Law formulas'), a('converters/kirchhoffs-laws.html', 'Kirchhoff\u2019s laws'), a('converters/cable-sizing-formulas.html', 'Cable sizing formulas'), a('converters/circuit-breaker-formulas.html', 'Circuit breaker formulas'), a('converters/ac-circuit-formulas.html', 'AC circuit formulas'), a('converters/battery-formulas.html', 'Battery formulas')]) +
    col('Elecmetric', '', [a('calculators/basic-calculator/', 'Basic Calculator'), a('calculators/scientific-calculator/', 'Scientific Calculator'), a('./#verification', 'How it is verified')].concat(INFO_FOOT.map(([u, t]) => a(u + '/', t)), [a('privacy.html', 'Privacy'), a('terms.html', 'Terms'), a('technical-library/', 'Technical Library'), mail]));
  return '<footer class="mf"><div class="mf-w"><div class="mf-grid" role="navigation" aria-label="Site map">' + grid + '</div><div class="mf-legal">' +
    attribution() + '<br>&copy; ' + (SITE_INFO.legal_updated ? esc(SITE_INFO.legal_updated.slice(0, 4)) + ' ' : '') + (SITE_INFO.operator_name && SITE_INFO.operator_name.trim().toLowerCase() !== 'elecmetric' ? esc(SITE_INFO.operator_name) + ' (Elecmetric)' : 'Elecmetric') + ' &middot; <a href="' + up + 'privacy.html">Privacy</a> &middot; <a href="' + up + 'terms.html">Terms</a></div></div>' + FOOT_FILE_JS + TOP_BTN + TOP_JS + '</footer>';
}
const FOOT = (up) => feedbackBlock() + megaFooter(up);
/* kVA to kW rating chart (search audit 11 Dec 2026, finding 2): kW = kVA x pf, and the reverse kVA = kW / pf. */
function vdQuick() {
  /* Search audit 11 Dec 2026, finding 2: AWG and mm2 size reference, plus a 12/24/48 V quick table of the longest run for a 3% drop. Copper at 20 C, rho 0.017241 ohm mm2/m (the calculator's default). L = Vd x A / (2 x I x rho), one-way length, out and back counted. */
  const RHO = 0.017241, AWG = [['14', 2.081], ['12', 3.31], ['10', 5.261], ['8', 8.367], ['6', 13.3], ['4', 21.15], ['2', 33.62], ['1/0', 53.49], ['2/0', 67.43], ['4/0', 107.2]], MM = [1.5, 2.5, 4, 6, 10, 16, 25, 35, 50, 70, 95];
  const maxL = (A, V, I) => (0.03 * V * A) / (2 * I * RHO), f = (v) => v >= 100 ? String(Math.round(v)) : v >= 10 ? String(Math.round(v * 10) / 10) : String(Math.round(v * 100) / 100);
  const sizes = AWG.map((a) => ['AWG ' + a[0], f(a[1]) + ' mm\u00b2']).concat(MM.map((m) => [m + ' mm\u00b2', m + ' mm\u00b2']));
  const rows = (I) => AWG.map((a) => ['AWG ' + a[0] + ' (' + f(a[1]) + ' mm\u00b2)'].concat([12, 24, 48].map((V) => f(maxL(a[1], V, I)) + ' m'))).concat(MM.map((m) => [m + ' mm\u00b2'].concat([12, 24, 48].map((V) => f(maxL(m, V, I)) + ' m'))));
  return '<h2>Longest run for 3% voltage drop at 12, 24 and 48 V DC</h2><p>One-way cable length (the pair is counted out and back) that keeps copper conductors within a 3% drop. Copper at 20 \u00b0C; a hot conductor has about 20% more resistance, so allow margin. Formula: L = 0.03 \u00d7 V \u00d7 A \u00f7 (2 \u00d7 I \u00d7 \u03c1), with \u03c1 = 0.017241 \u03a9\u00b7mm\u00b2/m.</p>' +
    '<p><strong>At 10 A</strong></p>' + table(['Conductor', '12 V', '24 V', '48 V'], rows(10), null, 'Maximum length at 10 A') +
    '<p><strong>At 30 A</strong></p>' + table(['Conductor', '12 V', '24 V', '48 V'], rows(30), null, 'Maximum length at 30 A') +
    '<p class="note">Length scales inversely with current: double the current and the length halves. For a different drop limit, scale in proportion (5% allows 5/3 of these lengths). Enter your own size, length and current in the calculator above for an exact result.</p>';
}
function kvaKwChart(slug) {
  if (slug === 'voltage-drop') return vdQuick();
  if (slug !== 'kva-to-kw' && slug !== 'kw-to-kva') return '';
  const R = [5, 10, 15, 20, 25, 30, 40, 50, 63, 75, 100, 125, 150, 200, 250, 315, 400, 500, 630, 800, 1000], PF = [0.7, 0.8, 0.85, 0.9, 0.95, 1];
  const f = (v) => String(Math.round(v * 100) / 100);
  const rows = R.map((k) => [f(k) + ' kVA'].concat(PF.map((pf) => f(k * pf) + ' kW')));
  const back = R.map((k) => [f(k) + ' kW'].concat(PF.map((pf) => f(k / pf) + ' kVA')));
  return '<h2>kVA to kW chart</h2><p>Real power in kW = apparent power in kVA \u00d7 power factor. Common kVA ratings at six power factors:</p>' + table([['kVA']].concat(PF.map((pf) => 'pf ' + pf)).map((x) => [].concat(x)[0]), rows, null, 'kVA to kW chart') +
    '<h2>kW to kVA chart</h2><p>The reverse: kVA = kW \u00f7 power factor. A load of the size shown needs at least this much apparent power:</p>' + table(['kW'].concat(PF.map((pf) => 'pf ' + pf)), back, null, 'kW to kVA chart') +
    '<p class="note">Single-phase and three-phase give the same kW for a given kVA and power factor. Generator and transformer ratings are in kVA, loads in kW, and the power factor links the two.</p>';
}
const table = (head, rows, hi, label) => '<div class="tw" tabindex="0" role="region" aria-label="Scrollable table: ' + (label ? esc(label) + ': ' : '') + head.map((h) => esc(h)).join(', ') + '"><table><thead><tr>' + head.map((h) => '<th>' + esc(h) + '</th>').join('') + '</tr></thead><tbody>' + rows.map((r, i) => '<tr' + (i === hi ? ' class="me"' : '') + '>' + r.map((c, j) => '<td' + (j ? ' class="n"' : ' class="n"') + '>' + esc(c) + '</td>').join('') + '</tr>').join('') + '</tbody></table></div>';

/* ---------- F4: FAQ, structured data and the index.html head ---------- */
const SETS = {
  realApparent: ['kva-to-watts', 'watts-to-kva', 'kva-to-kw', 'kw-to-kva', 'va-to-kw', 'kw-to-va', 'va-to-watts', 'watts-to-va'],
  apparentOnly: ['amps-to-kva', 'kva-to-amps', 'amps-to-va', 'va-to-amps'],
  powerEnergy: ['kw-to-kwh', 'kwh-to-kw', 'watts-to-kwh', 'kwh-to-watts'],
  joules: ['joules-to-watts', 'watts-to-joules']
};
const plainOf = (html) => html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim().replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&amp;/g, '&');
/* Questions a reader would ask, answered from the page's own formula, notes and assumptions. Nothing here is a number: figures come from the worked example. */
function faqFor(n, def, c) {
  const q = [], has = (k) => def.inputs.some((s) => s.key === k), slug = n.slug, one = (f) => f.split(/\s{3,}|\n/).reduce((a, x) => a + (a ? (x.charAt(0) === '(' ? ' ' : '; ') : '') + x, ''), lc = (t) => (/^[A-Z][a-z]/.test(t) ? t.charAt(0).toLowerCase() + t.slice(1) : t);
  if (n.kind === 'unit') {
    q.push(['How do I convert ' + n.fromU + ' to ' + n.toU + '?', (n.fromU === 'kVA' ? 'Multiply by 1,000.' : 'Divide by 1,000.') + ' One kVA is 1,000 VA, and both are units of apparent power. Worked example: ' + c.plain + '.']);
    q.push(['Is ' + n.fromU + ' the same as watts or kW?', 'No. VA and kVA measure apparent power, and watts and kW measure real power. They are equal only when the power factor is 1. To get real power, multiply apparent power by the power factor with the kVA to kW calculator.']);
  } else if (n.kind === 'awg') {
    q.push(['How do I find the diameter and area of an AWG wire?', one(c.formula) + '. Worked example: ' + c.plain + '.']);
    q.push(['Does a smaller AWG number mean a thicker wire?', 'Yes. Gauge numbers run the opposite way to size: AWG 4 is much thicker than AWG 20, and each step of 6 gauges roughly halves the diameter.']);
    q.push(['Is AWG the same as SWG or a size in mm²?', 'No. AWG and SWG are different gauge systems with different sizes for the same number, and mm² is the cross-section area. Check which system a data sheet uses before converting. The AWG chart in Elecmetric looks up the nearest AWG for a size in mm².']);
  } else {
    q.push([isToTitle(n) ? 'How do I convert ' + c.title + '?' : 'How is ' + c.title + ' calculated?', one(c.formula) + '. Worked example: ' + c.plain + '.']);
    q.push(['What do I need to enter?', 'Enter ' + c.fields.map((f) => lc(f.label)).join(', ').replace(/, ([^,]*)$/, ' and $1') + '.' + (def.inputs.some((s) => s.optional) ? ' Leave blank the value you want to find, and the form solves for it.' : '') + (c.fields.some((f) => f.unit) ? ' Change the unit of a value with its selector and the result stays the same.' : '')]);
    if (def.id !== 'dc-voltage-drop' && def.inputs.some((s) => s.key === 'phase')) q.push(['Does single-phase or three-phase change the answer?', 'Yes. Pick the circuit type that matches the supply. Three-phase uses √3 with the line-to-line voltage, single-phase uses the voltage as it is, and DC, where it is offered, takes the power factor as 1. The formula above shows each case.']);
    if (has('pf')) q.push(['Which power factor should I use?', 'Read it from the equipment nameplate or data sheet. Typical values are only a guide: about 1.0 for a resistive load and about 0.85 for a fully loaded induction motor. Do not use typical values for accurate work.']);
  }
  if (SETS.realApparent.indexOf(slug) >= 0) q.push(['Is kVA the same as kW?', 'No. kVA (or VA) is apparent power and kW (or W) is real power. Real power = apparent power × power factor, so the two are equal only when the power factor is 1.']);
  if (SETS.apparentOnly.indexOf(slug) >= 0) q.push(['Does power factor change the answer?', 'No. Apparent power depends only on voltage and current (with √3 for three-phase), so the power factor does not enter. It matters when you convert to kW or watts.']);
  if (SETS.powerEnergy.indexOf(slug) >= 0) q.push(['What is the difference between kW and kWh?', 'kW (or W) is power, the rate at which energy is used. kWh (or Wh) is energy, power multiplied by time. A 1 kW load running for 1 hour uses 1 kWh.']);
  if (SETS.joules.indexOf(slug) >= 0) q.push(['How are watts and joules related?', 'One watt is one joule per second, so energy in joules is power in watts multiplied by time in seconds.']);
  if (slug === 'energy-consumption') q.push(['How do I turn this into a cost?', 'Multiply the energy in kWh by your tariff per kWh. The Energy Cost calculator does this step for you.']);
  if (slug === 'energy-cost') q.push(['Does the cost include demand or fixed charges?', 'No. It uses a flat tariff for every kWh. Real bills often add demand charges, fixed charges and taxes that are not modelled here; the Electricity Bill calculator estimates a whole bill with slabs, a fixed charge and tax.']);
  if (slug === 'energy-cost') {
    q.push(['How do I get the cost per day, month and year, and what does "run at" mean?', 'Enter the load, the hours of use and the tariff. The calculator shows cost and energy per day, per month and per year, plus the total for the days you enter. A month is 365 / 12 = 30.42 days, a year is 365 days, and hours given per week are spread over 7 days. "Run at" is the share of the rated power the load actually draws while on: a thermostat or cycling compressor may average well below its rating, so enter that percentage, or leave 100 for a load that draws its full rating.']);
    q.push(['Can I use BTU/h or tons, and are the typical appliance wattages exact?', 'Pick BTU/h or TR (tons of refrigeration) beside the load: 1 BTU/h is 0.29307 W and 1 TR is 12,000 BTU/h, or 3,516.85 W. Those are cooling ratings, so for running cost use the electrical input power on the unit label. The typical appliance wattages are rounded, indicative figures; models differ a lot, so use the nameplate or a plug-in meter reading and edit the wattage after choosing.']);
  }
  if (slug === 'energy-cost' || slug === 'energy-consumption') q.push(['Is this my whole electricity bill?', 'No. It is the energy and cost of one appliance or load at one flat rate. Your bill covers everything on the meter and often has slabs, a fixed charge and tax; use the Electricity Bill calculator for that.']);
  if (slug === 'electricity-bill') q.push(['Is this the cost of one appliance?', 'No. It prices the whole bill from the units on your meter. To find what one appliance costs to run, use the Energy Cost calculator with its power, hours and tariff.']);
  if (slug === 'electricity-bill') q.push(['How does slab billing work?', 'Units are billed in order: the first slab at the first rate, the second slab at the second rate, and the rest at the third rate. The fixed charge is added and tax is applied on the total. Some utilities bill differently, so check your tariff order.']);
  if (slug === 'mah-to-wh' || slug === 'wh-to-mah') q.push(['Which voltage should I use?', 'Use the nominal voltage printed on the cell or pack, not the full-charge voltage. Cells in series add voltage, so use the pack voltage. The result is rated energy, not usable energy: depth of discharge, converter losses and temperature reduce it.']);
  if (['ah-to-wh', 'wh-to-ah', 'ah-to-kwh', 'kwh-to-ah'].indexOf(slug) >= 0) {
    q.push(['Why do I need the voltage to convert Ah and Wh?', 'Ah is charge (current × time) and Wh is energy (power × time). They are linked by the battery voltage, so one cannot be converted to the other without it.']);
    q.push(['Which voltage should I use for a battery bank?', 'Use the nominal voltage of the whole bank. Batteries in series add voltage (four 12 V batteries make 48 V) and keep the Ah; batteries in parallel add Ah and keep the voltage. The result is rated energy, not usable energy: depth of discharge, inverter losses and temperature reduce it.']);
  }
  if (slug === 'hp-to-amps' || slug === 'amps-to-hp') {
    q.push(['Is this the motor HP on the nameplate?', 'Yes, HP here is mechanical output at the shaft. The electrical input is higher by the efficiency, so the current depends on efficiency, power factor and voltage as well as HP. Use the nameplate current if you have it.']);
    q.push(['Which HP does it use?', 'Mechanical horsepower, 745.7 W. Metric horsepower (PS) is slightly smaller at 735.5 W, so check which one a data sheet means.']);
    q.push(['Does this give the starting current?', 'No. It gives the full-load running current. An induction motor starting direct on line draws several times that for a few seconds; use the Motor Starting Current calculator.']);
  }
  if (slug === 'ev-to-volts' || slug === 'volts-to-ev') q.push(['What is an electronvolt?', 'One electronvolt is the energy one electron gains moving through one volt, which is 1.602176634 × 10⁻¹⁹ joules. For a single electron, the energy in eV equals the voltage in volts.']);
  if (slug === 'joules-to-volts' || slug === 'volts-to-joules') q.push(['How are volts and joules related?', 'One volt is one joule per coulomb, so energy in joules = charge in coulombs × voltage in volts.']);
  if (slug === 'ohms-law' || slug === 'watts-volts-amps-ohms') q.push(['Why can I only enter two values?', 'Any two of voltage, current, resistance and power fix the other two. With three or four entered the values could contradict each other, so the calculator asks for two.']);
  if (slug === 'ohms-law' || slug === 'watts-volts-amps-ohms' || slug === 'power-calculator') q.push(['Does this work for AC circuits?', 'Only for resistive loads, using RMS values, where the power factor is 1. A load with reactance needs impedance and phase angle, and the power depends on the power factor; use the AC Ohm\'s law (phasors) calculator in Elecmetric, which takes magnitude and angle for voltage, current and impedance and returns the power triangle.']);
  if (['amps-to-ohms', 'ohms-to-amps', 'volts-to-ohms', 'ohms-to-volts'].indexOf(slug) >= 0) q.push(['Why does this need a second value?', 'Amps, volts and ohms are three different quantities linked by Ohm\'s law, V = I × R. Any one of them can be found only from the other two, so a single number cannot be converted on its own.']);
  if (slug === 'amps-to-ohms' || slug === 'volts-to-ohms') q.push(['Does this work for AC circuits?', 'Only for resistive loads using RMS values. For a coil, motor or capacitor the opposition to current is impedance, which depends on frequency and phase; use the AC Ohm\'s law (phasors) calculator in Elecmetric.']);
  if (slug === 'kw-to-wh' || slug === 'wh-to-kw' || slug === 'watts-to-wh' || slug === 'wh-to-watts') q.push(['What is the difference between kW and Wh?', 'kW is power, the rate of using energy. Wh is energy, power multiplied by time. A 1 kW load running for 1 hour uses 1,000 Wh, so kW cannot be converted to Wh without a time.']);
  if (slug === 'kw-to-joules' || slug === 'joules-to-kw' || slug === 'kj-to-watts' || slug === 'watts-to-kj' || slug === 'kw-to-kj' || slug === 'kj-to-kw') q.push(['How are watts, kW, joules and kJ related?', 'One watt is one joule per second, so energy in joules is power in watts multiplied by time in seconds. One kW is 1,000 W and one kJ is 1,000 J. Joules measure energy and watts measure power, so a time is always needed.']);
  if (slug === 'lumens-to-lux' || slug === 'lux-to-lumens') q.push(['What is the difference between lumens and lux?', 'Lumens measure the total light a source gives out. Lux is lumens per square metre arriving on a surface, so it depends on the area the light spreads over. The same lamp gives more lux on a small area and less on a large one.']);
  if (slug === 'lumens-to-lux' || slug === 'lux-to-lumens') q.push(['Why is the fraction of lumens reaching the surface 1?', 'The worked example assumes every lumen lands on the surface, which is the ideal case. In a real room some light is lost to walls, the luminaire and dirt, so use a utilisation and maintenance factor below 1.']);
  if (slug === 'candela-to-lux' || slug === 'lux-to-candela') q.push(['What is the difference between candela and lux?', 'Candela is the light intensity of a source in one direction. Lux is the light arriving on a surface, and it falls with the square of the distance. The same source gives one quarter of the lux at twice the distance.']);
  if (slug === 'candela-to-lux' || slug === 'lux-to-candela') q.push(['When is the inverse-square law valid?', 'When the source is small compared with the distance, at least about five times the size of the source. Close to a large luminaire it overstates the lux.']);
  if (slug === 'lumens-to-candela' || slug === 'candela-to-lumens') q.push(['How do I convert millicandela?', 'One candela is 1,000 millicandela. Divide millicandela by 1,000 to get candela, then convert with the beam angle. The conversion is exact only for an even beam, so a measured polar curve is more accurate for a real LED.']);
  if (slug === 'lumens-to-millicandela' || slug === 'millicandela-to-lumens') q.push(['What is a millicandela?', 'A millicandela (mcd) is one thousandth of a candela, the unit of luminous intensity. LED data sheets quote small indicator LEDs in mcd, usually as the peak value on the axis of the beam.']);
  if (slug === 'lumens-to-millicandela' || slug === 'millicandela-to-lumens') q.push(['Why does the beam angle matter?', 'Candela is light per steradian and lumens is the total light, so the beam angle sets the solid angle that links them. A narrow beam concentrates the same lumens into more millicandela. Use the full angle between the half-intensity points, not the half angle.']);
  if (slug === 'lux-to-watts' || slug === 'watts-to-lux') q.push(['Why are there two factors, utilisation and maintenance?', 'Not every lamp lumen reaches the work plane, which the utilisation factor covers, and lamps and luminaires lose output with age and dirt, which the maintenance factor covers. Typical room values are about 0.5 to 0.7 and 0.7 to 0.85, but take them from your luminaire data and design standard.']);
  if (slug === 'lux-to-watts' || slug === 'watts-to-lux') q.push(['Is there a fixed lux to watts factor?', 'No. Lux depends on the area, the lamp efficacy in lm/W and the room factors, so a lux figure cannot be turned into watts without them. For a precise layout use the lumen method or a point-by-point calculation.']);
  if (slug === 'lumens-to-watts' || slug === 'watts-to-lumens') q.push(['Is there a fixed lumens to watts factor?', 'No. The light per watt, the luminous efficacy, depends on the lamp type and on whether driver losses are counted. Read it in lm/W from the data sheet and use the same basis when you compare lamps.']);
  if (slug === 'power-factor') {
    q.push(['What is a good power factor?', 'Closer to 1 is better. Below about 0.9 many utilities charge a penalty, so check your tariff.']);
    q.push(['How do I improve a low power factor?', 'Capacitors are commonly used to correct a lagging power factor. The Power Factor Correction calculator in Elecmetric sizes the capacitor bank.']);
  }
  if (slug === 'voltage-divider') q.push(['What happens when I connect a load to the output?', 'A load in parallel with R2 lowers the output voltage. Keep the load resistance at least ten times R2 for a stable output.']);
  if (slug === 'voltage-drop') {
    q.push(['Why does the formula use a factor of 2?', 'On a two-wire circuit the current flows out and back, so the current travels twice the one-way length and k = 2. Three-phase uses √3 instead.']);
    q.push(['What voltage drop is acceptable?', 'The limit comes from the wiring rules you work to and varies by circuit type and country. The calculator flags a drop above 3% as a common limit for final circuits; confirm against your standard.']);
    q.push(['Is this suitable for AC cables with large conductors?', 'It treats the load as resistive and ignores reactance. For AC circuits with significant reactance or a low power factor, use the AC Voltage Drop calculator in Elecmetric.']);
  }
  q.push(['How accurate are the results?', 'Every figure comes from the same tested engine as the Elecmetric calculators and is meant for estimating. Check design values against the standard and the equipment data you work to.']);
  return q;
}
function isToTitle(n) { return n.slug.indexOf('-to-') > 0; }
const faqHtml = (faq) => '<h2>Frequently asked questions</h2>' + faq.map(([a, b]) => '<h3>' + esc(a) + '</h3><p>' + esc(b) + '</p>').join('');
const ldScript = (o) => '<script type="application/ld+json">' + JSON.stringify(o).replace(/</g, '\\u003c') + '</script>';
const APP_LD = (name, url, desc) => ({ '@type': 'WebApplication', name, url, description: desc, applicationCategory: 'UtilitiesApplication', operatingSystem: 'Any', browserRequirements: 'Requires JavaScript', inLanguage: 'en', isAccessibleForFree: true, offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' }, isPartOf: { '@id': BASE + '/#website' } });
const SITE_LD = () => ({ '@type': 'WebSite', '@id': BASE + '/#website', url: BASE + '/', name: 'Elecmetric', description: HOME_DESC, inLanguage: 'en' });
/* FAQPage markup built from the same question and answer pairs as the visible FAQ, so the two cannot differ. */
const FAQ_LD = (faq) => ({ '@type': 'FAQPage', mainEntity: faq.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })) });
function pageLd(h1, slug, desc, faq) {
  if (!BASE) return '';
  const crumbs = [['Elecmetric', BASE + '/'], ['Electrical conversions', BASE + '/pages/index.html']].concat(slug === 'index' ? [] : [[h1, BASE + '/pages/' + slug + '.html']]);
  const bc = { '@type': 'BreadcrumbList', itemListElement: crumbs.map(([name, item], i) => ({ '@type': 'ListItem', position: i + 1, name, item })) };
  return ldScript({ '@context': 'https://schema.org', '@graph': slug === 'index' ? [bc] : [bc, APP_LD(h1, BASE + '/pages/' + slug + '.html', desc)].concat(faq && faq.length ? [FAQ_LD(faq)] : []) });
}
/* The part of index.html's head that needs the site address. Kept between markers so the committed file is the same with or without BASE_URL. */
const HOME_DESC = 'Free online calculators, unit converters and engineering tools for electrical engineering, maths and everyday use, with formulas and working where applicable.';
function indexSeo() {
  if (!BASE) return '';
  const url = BASE + '/', d = HOME_DESC;
  return '<link rel="canonical" href="' + url + '"><meta property="og:url" content="' + url + '">' + socialImg() + ldScript({ '@context': 'https://schema.org', '@graph': [APP_LD('Elecmetric', url, d), SITE_LD()] });
}
const SEO_RE = /<!--seo:start-->[\s\S]*?<!--seo:end-->/;
/* Plain links on the home page. The calculators themselves are drawn by JavaScript, so without this a crawler finds no path into the site. Relative links, so the same text is committed and deployed. */
const BROWSE_RE = /<!--browse:start-->[\s\S]*?<!--browse:end-->/;
const SHEET_RE = /<!--sheet:start-->[\s\S]*?<!--sheet:end-->/;
const POPULAR = ['amps-to-kw', 'kva-to-kw', 'kw-to-amps', 'watts-to-amps', 'ohms-law', 'voltage-drop', 'power-factor', 'wire-gauge'];
/* Pages with no shared unit to match on, linked by hand from the nearest topics. */
const EXTRA_SIBS = { 'ohms-law': ['power-calculator'], 'watts-volts-amps-ohms': ['power-calculator'], 'power-factor': ['power-calculator'] };
/* Standalone digital-logic and code tools (Modes 03, 06, 09). Each page is built by its own script (tools/binlogic_page.js, codes_page.js, chars_page.js, rng_page.js), not by this generator, so build_pages.js only links to them and lists them in the sitemap. */
/* The standalone calculators are registered once, in tools/site_pages.json (loader and checks: tools/site_pages.js); this list is derived from it. */
const SITE = require('./site_pages.js');
/* One source for every calculator total the site shows, so the figures on the home page, the calculator hub and All Tools cannot drift apart.
   engine = calculators run by the engine (tools/master_register.json); own = those with their own calculator page; via = those reached through conversion pages;
   standalone = tools with their own page script (tools/site_pages.json); calculators = engine + standalone (the All Tools figure). */
const COUNTS = (() => {
  const R = JSON.parse(fs.readFileSync(path.join(__dirname, 'master_register.json'), 'utf8'));
  const engine = R.tools.length, own = R.tools.filter((t) => t.url.indexOf('/calculators/') === 0).length, standalone = SITE.pages.filter((p) => p.includeInAllTools).length;
  return { engine, own, via: engine - own, standalone, calculators: engine + standalone };
})();
const STANDALONE_TOOLS = SITE.standalone.map((t) => [t.id, t.name]);
/* Pages that replace a registry-generated page at the same address when the files are written (source kept in tools/standalone/, because the generated page lives at the output path). */
/* v1.99.117: per-page title and meta description overrides (tools/seo_overrides.json). Keeps titles within about 70 characters and descriptions within 170. Applied to the generated page text, replacing the old title and description wherever they are mirrored (og: and twitter: tags). */
const SEO_OVERRIDES = (() => { try { return JSON.parse(fs.readFileSync(path.join(__dirname, 'seo_overrides.json'), 'utf8')); } catch (e) { return {}; } })();
function applySeo(slug, html) {
  const o = SEO_OVERRIDES[slug]; if (!o) return html;
  const fit = (oldS, newS) => newS.replace(/&(?!amp;)/g, '&amp;');
  if (o.title) { const m = /<title>([^<]*)<\/title>/.exec(html); if (m && m[1]) html = html.split(m[1]).join(fit(m[1], o.title)); }
  if (o.description) { const m = /<meta name="description" content="([^"]*)"/.exec(html); if (m && m[1]) html = html.split(m[1]).join(fit(m[1], o.description)); }
  return html;
}
const STANDALONE_OVERRIDES = ['matrix-calculator', 'quadratic-solver', 'logarithm', 'ratio-calculator', 'area-calculator'];
const STANDALONE_SLUGS = STANDALONE_TOOLS.map((t) => t[0]);
const MORE_TOOLS_BASE = [['calculators/basic-calculator/', 'Basic calculator'], ['calculators/scientific-calculator/', 'Scientific calculator'], ['converters/wire-gauge-converter.html', 'AWG and SWG wire gauge converter'], ['converters/number-base-converter.html', 'Number base converter'], ['converters/scientific-notation-converter.html', 'Scientific notation converter'], ['converters/dms-converter.html', 'DMS to decimal degrees converter'], ['converters/dbm-converter.html', 'dBm to watts converter'], ['converters/db-converter.html', 'dB to ratio converter'], ['converters/binary-calculator.html', 'Binary calculator'], ['converters/si-prefix-converter.html', 'SI prefix converter'], ['converters/resistor-color-code.html', 'Resistor color code calculator'], ['converters/ohms-law-formulas.html', 'Ohm\u2019s law formulas'], ['converters/coulombs-law.html', 'Coulomb\u2019s law calculator'], ['converters/kirchhoffs-laws.html', 'Kirchhoff\u2019s laws'], ['converters/electrical-symbols.html', 'Electrical symbols'], ['calculators/agl-ccr-loading/', 'AGL CCR loading calculator'], ['pages/energy-consumption.html', 'Energy consumption calculator']];
/* Registered pages flagged homepageFeatured join the curated list when it does not already name them. */
const MORE_TOOLS = MORE_TOOLS_BASE.concat(SITE.pages.filter((t) => t.homepageFeatured && !MORE_TOOLS_BASE.some((x) => x[0] === 'calculators/' + t.id + '/')).map((t) => ['calculators/' + t.id + '/', t.name]));
/* Maths and number tools shown on the home page. Standalone pages in calculators/, so they must be linked by hand. */
const MATHS_TOOLS = [['calculators/matrix-calculator/', 'Matrix Calculator'], ['calculators/fraction-arithmetic/', 'Fraction Arithmetic Calculator'], ['calculators/percentage-calculator/', 'Percentage Calculator'], ['calculators/random-number-generator/', 'Random Number Generator'], ['calculators/number-system-converter/', 'Universal Number System Converter'], ['calculators/engineering-mathematics/', 'All engineering maths tools']];
const MATHS_GROUPS = [["Number systems and codes", [["hex-calculator", "Hex Calculator"], ["binary-arithmetic-calculator", "Binary Arithmetic Calculator"], ["bcd-converter", "BCD Converter"], ["gray-code-converter", "Gray Code Converter"], ["ascii-converter", "ASCII Converter"], ["unicode-converter", "Unicode Converter"]]], ["Fractions and ratios", [["fraction-arithmetic", "Fraction Arithmetic Calculator"], ["fraction-simplifier", "Fraction Simplifier"], ["decimal-fraction-converter", "Decimal and Fraction Converter"], ["mixed-number-calculator", "Mixed Number Calculator"], ["fraction-ratio-tools", "Advanced Fraction and Ratio Tools"], ["ratio-calculator", "Ratio Calculator"], ["proportion-calculator", "Proportion Calculator"], ["equivalent-ratio-calculator", "Equivalent Ratio Calculator"], ["gcf-calculator", "GCF Calculator"], ["gcf-prime-factorisation-calculator", "GCF by Prime Factorisation Calculator"], ["fractional-inch-converter", "Fractional Inch to mm Converter"]]], ["Percentages, errors and tolerance", [["basic-percentage-calculator", "Basic Percentage Calculator"], ["percentage-increase-decrease-calculator", "Percentage Increase and Decrease Calculator"], ["percentage-difference-calculator", "Percentage Difference Calculator"], ["percentage-error-calculator", "Percentage Error Calculator"], ["percent-error-calculator", "Percent Error Calculator"], ["signed-error-analysis", "Signed Error Calculator"], ["tolerance-verification", "Tolerance Verification Calculator"], ["batch-measurement-analysis", "Batch Measurement Analysis Calculator"], ["engineering-measurement-analysis", "Engineering Measurement Analysis Calculator"], ["engineering-percentage-calculator", "Engineering Percentage Calculator"], ["sequential-discount-markup-calculator", "Sequential Percentage, Discount and Markup Calculator"]]], ["Decay and half-life", [["half-life-calculator", "Half-Life Calculator"], ["decay-constant-calculator", "Decay Constant Calculator"], ["decay-percentage-calculator", "Decay Percentage Calculator"], ["decay-table-calculator", "Decay Table & Graph Calculator"]]], ["Quadratic equations", [["quadratic-solver", "Quadratic Formula Calculator"], ["discriminant-calculator", "Discriminant Calculator"], ["parabola-graph", "Parabola Graph & Vertex Calculator"], ["exact-roots", "Factoring and Vertex Form Calculator"], ["engineering-quadratic", "Engineering Quadratic Equation Solver"]]], ["Roots and radicals", [["square-root-calculator", "Square Root Calculator"], ["cube-root-calculator", "Cube Root Calculator"], ["nth-root-calculator", "nth Root Calculator"]]], ["Exponents and powers", [["exponent-calculator", "Exponent Calculator"], ["negative-fractional-exponents-calculator", "Negative and Fractional Exponents Calculator"], ["exponent-solver", "Exponent Solver"], ["exponent-laws-calculator", "Exponent Laws Calculator"], ["engineering-powers-scientific-notation", "Engineering Powers & Scientific Notation"]]], ["Logarithms", [["logarithm", "Log Calculator"], ["antilog-calculator", "Antilog Calculator"], ["log-solver", "Log Solver"], ["log-rules", "Logarithm Rules Calculator"]]], ["Large numbers", [["big-number-calculator", "Big Number Calculator"]]], ["Factors and number theory", [["factor-calculator", "Factor Calculator"]]], ["LCM and GCD", [["lcm-calculator", "LCM Calculator"]]], ["Rounding and precision", [["rounding-calculator", "Rounding Calculator"], ["rounding-sig-figs", "Rounding and Significant Figures"]]], ["Text analysis", [["word-counter", "Word Counter"], ["character-counter", "Character Counter"]]]];
function browseHtml() {
  const a = (href, t) => '<a class="chip" href="' + href + '">' + esc(t) + '</a>';
  const cat = (slugs) => CATS.filter((k) => slugs.indexOf(k.slug) >= 0).map((k) => a('calculators/' + k.slug + '/', k.name)).join('');
  const links = (l) => l.map(([href, t]) => a(href, t)).join('');
  const NUMSYS = MATHS_GROUPS.filter(([n]) => n === 'Number systems and codes');
  const MATHS_REST = MATHS_GROUPS.filter(([n]) => n !== 'Number systems and codes');
  const CONVERTERS = [['converters/index.html', 'Conversion Centre'], ['pages/index.html', 'All electrical conversions'], ['converters/wire-gauge-converter.html', 'AWG and SWG wire gauge converter'], ['converters/number-base-converter.html', 'Number base converter'], ['converters/scientific-notation-converter.html', 'Scientific notation converter'], ['converters/si-prefix-converter.html', 'SI prefix converter'], ['converters/dms-converter.html', 'DMS to decimal degrees converter'], ['converters/dbm-converter.html', 'dBm to watts converter'], ['converters/db-converter.html', 'dB to ratio converter']];
  const shown = new Set(CONVERTERS.map((x) => x[0]).concat(['calculators/basic-calculator/', 'calculators/scientific-calculator/', 'converters/binary-calculator.html']));
  const MORE_REST = MORE_TOOLS.filter(([href]) => !shown.has(href));
  return '<details class="browse-d"><summary>About Elecmetric: categories, how results are checked and FAQs</summary><section class="browse" aria-labelledby="browse-h"><h2 id="browse-h">Explore Calculators by Category</h2>' +
    '<p>Elecmetric is a collection of free online calculators and tools for engineering, mathematics, unit conversion and everyday calculations. Electrical engineering is its deepest subject area: cable sizing, voltage drop, motors, transformers, protection, earthing, solar PV and airfield ground lighting. Each result shows its formula and working, and runs built-in tests. Verification evidence and status are shown per calculator.</p>' +
    '<p>' + a('calculators/all-tools/', 'Search all tools') + a('calculators/', 'All engineering calculators') + a('technical-library/', 'Technical Library') + a('learn/', 'ElecMetric Learn') + a('converters/index.html', 'Conversion Centre') + '</p>' +
    '<h3>About Elecmetric, Methods &amp; Policies</h3><p>' + [['about', 'About Elecmetric'], ['how-to-use', 'How to use Elecmetric'], ['why-choose-elecmetric', 'Why choose Elecmetric'], ['methodology', 'Methodology'], ['calculation-engine', 'Calculation engine'], ['sources-references-policy', 'Sources and references policy'], ['technical-review-policy', 'Technical review policy'], ['assurance', 'Technical Assurance Centre'], ['editorial-policy', 'Editorial policy'], ['corrections-policy', 'Corrections policy'], ['report-error', 'Report an error'], ['faq', 'FAQ'], ['help', 'Help'], ['changelog', 'Changelog'], ['accessibility', 'Accessibility'], ['advertising-disclosure', 'Advertising disclosure'], ['contact', 'Contact']].map(([u, t]) => a(u + '/', t)).join('') + '</p>' +
    '<h3>All 20 Calculator Categories</h3><p>' + a('categories/', 'All categories') + catData().map((c) => a('categories/' + c.s + '/', c.n)).join('') + '</p>' +
    '<h3>Electrical &amp; Engineering Calculators</h3><p>' + cat(['electrical-fundamentals', 'power-and-energy', 'cable-engineering', 'motor-engineering', 'transformer-engineering', 'electrical-protection', 'power-systems', 'earthing-and-grounding', 'airport-agl-engineering', 'lighting-and-facilities']) + '</p>' +
    '<h3>Mathematics &amp; Number Calculators</h3><p>' + links(MATHS_TOOLS) + a('calculators/basic-calculator/', 'Basic calculator') + a('calculators/scientific-calculator/', 'Scientific calculator') + '</p>' +
    '<h3>Electronics &amp; Digital Logic Calculators</h3><p>' + cat(['electronics-and-instrumentation']) + a('converters/binary-calculator.html', 'Binary calculator') + NUMSYS.map(([n, l]) => l.map(([x, t]) => a('calculators/' + x + '/', t)).join('')).join('') + '</p>' +
    '<h3>Unit Converters &amp; Conversion Tools</h3><p>' + links(CONVERTERS) + '</p>' +
    '<h3>Energy &amp; Renewable Energy Calculators</h3><p>' + cat(['power-and-energy', 'renewable-energy']) + a('pages/energy-consumption.html', 'Energy consumption calculator') + '</p>' +
    '<h3>Everyday Calculation Tools</h3><p>' + links([['calculators/basic-calculator/', 'Basic calculator'], ['calculators/percentage-calculator/', 'Percentage Calculator'], ['calculators/ratio-calculator/', 'Ratio Calculator'], ['calculators/random-number-generator/', 'Random Number Generator']]) + '</p>' +
    '<h3>Coming Soon: More Calculator Categories</h3><p>Planned calculators for subjects beyond engineering and mathematics. These pages list what is planned and link to related tools that already work. No planned calculator is available yet.</p><p>' + FUTURE.HUBS.map((h) => a('calculators/' + h.slug + '/', h.name + ' (coming soon)')).join('') + '</p>' +
    '<h2>Popular Online Calculators and Tools</h2><p>' + POPULAR.map((x) => a('pages/' + x + '.html', titleOf(x))).join('') + '</p>' +
    '<h2>Engineering Calculators for Professional Applications</h2>' +
    '<h3>Electrical Design Calculators</h3><p>' + cat(['electrical-fundamentals', 'lighting-and-facilities']) + '</p>' +
    '<h3>Cable and Voltage Drop Calculators</h3><p>' + cat(['cable-engineering']) + a('pages/voltage-drop.html', 'DC Cable Voltage Drop') + '</p>' +
    '<h3>Motor and Transformer Calculators</h3><p>' + cat(['motor-engineering', 'transformer-engineering']) + '</p>' +
    '<h3>Power System and Fault Calculators</h3><p>' + cat(['power-systems', 'electrical-protection', 'earthing-and-grounding']) + '</p>' +
    '<h3>Renewable Energy Calculators</h3><p>' + cat(['renewable-energy']) + '</p>' +
    '<h3>Electronics and Instrumentation Calculators</h3><p>' + cat(['electronics-and-instrumentation']) + '</p>' +
    '<h3>Airport and Airfield Engineering Calculators</h3><p>' + cat(['airport-agl-engineering']) + a('calculators/agl-ccr-loading/', 'AGL CCR loading calculator') + '</p>' +
    '<h2>Mathematics and Scientific Calculators</h2>' + cat(['engineering-mathematics']).replace(/^/, '<p>') + '</p>' +
    MATHS_REST.map(([n, l]) => '<h3>' + esc(n) + '</h3><p>' + l.map(([x, t]) => a('calculators/' + x + '/', t)).join('') + '</p>').join('') +
    '<h2>Online Unit Converters</h2><p>' + links(CONVERTERS) + '</p>' +
    '<h2>How Our Calculators Work</h2>' +
    '<h3>Calculation Formulas and Methods</h3><p>Every calculator publishes the formula it uses, with the variables and units defined, so you can check the method before you rely on the result.</p>' +
    '<h3>Step-by-Step Working and Worked Examples</h3><p>Results come with the working shown step by step, and each calculator page includes a worked example using its default values.</p>' +
    '<h3>Assumptions, Limitations and Verification</h3><p>Each calculator lists its assumptions and limits. Built-in tests run in your browser, and the ' + '<a href="#verification">verification report</a> shows how far each calculator has been checked.</p>' +
    '<h2>Learn, Explore and Improve Your Knowledge</h2>' +
    '<h3>Technical Library and Formula Reference</h3><p>' + a('technical-library/', 'Technical Library') + a('converters/ohms-law-formulas.html', 'Ohm\u2019s law formulas') + a('converters/kirchhoffs-laws.html', 'Kirchhoff\u2019s laws') + a('converters/electrical-symbols.html', 'Electrical symbols') + '</p>' +
    '<h2>More Calculators and Reference Tools</h2><p>' + links(MORE_REST) + '</p>' +
    '<h2>Frequently Asked Questions</h2>' +
    '<h3>Are Elecmetric calculators free to use?</h3><p>Yes. The calculators and conversion pages are free to use and run in your browser.</p>' +
    '<h3>Can I use the calculators directly in my browser?</h3><p>Yes. The calculators and converters run in your browser and need no installation.</p>' +
    '<h3>How are calculation formulas determined?</h3><p>Each calculator uses a standard, published relationship, such as Ohm\u2019s law or the power triangle. The page writes it out with its variables and units defined, so you can check the method before you rely on the result.</p>' +
    '<h3>Do the calculators show step-by-step working?</h3><p>Yes. Each result shows its formula, the working step by step and the assumptions behind it.</p>' +
    '<h3>Can I use the calculators for professional applications?</h3><p>They are built for engineers, technicians and students, but they use general, standard-neutral formulas and embed no standard tables. Check results against your own code, standard and manufacturer data before relying on them.</p>' +
    '<h3>How is calculation accuracy verified?</h3><p>Each calculator runs built-in tests in your browser, and the verification report records the reference checks, standard review and named technical-review state for every calculator.</p></section></details>';
}
/* Static first view of the home page (v1.99.127): the subject directory, the planned subjects and the specialist collections are written into #sheet at build time,
   so crawlers, no-script visitors and slow connections get the main content without running any script. renderHome() in index.html replaces it with the same markup plus the live counts. */
function sheetHtml() {
  const ini = (n) => n.split(/\s+/).filter((w) => /^[A-Za-z]/.test(w) && !/^(and|of|the)$/i.test(w)).slice(0, 2).map((w) => w[0]).join('').toUpperCase();
  const short = (t, n) => { t = String(t || '').replace(/\s+/g, ' '); return t.length > n ? t.slice(0, n - 1).replace(/\s+\S*$/, '') + '\u2026' : t; };
  const plural = (n, w) => n + ' ' + w + (n === 1 ? '' : 's');
  const C = catData(), liveC = C.filter((c) => c.live > 0).sort((a, b) => b.live - a.live), soonC = C.filter((c) => !c.live);
  let out = '<section><div class="head"><div><h2>Free Online Calculators, Converters and Engineering Tools</h2><p>Find a tool by subject, search above, or open a specialist collection. Calculators show their formulas, working and assumptions where applicable; converters explain the factors and units behind their results. Engineering and mathematics are the most complete subjects today; the others are listed as planned until their tools exist.</p></div></div></section>';
  out += '<section aria-labelledby="hm-cat-h"><div class="dv-top"><h2 class="sh" id="hm-cat-h">Browse Online Calculators by Subject</h2><a class="chip" href="categories/">All ' + C.length + ' categories \u2192</a></div><div class="hm-grid">' + liveC.map((c, ix) =>
    '<div class="hm-cat" style="--h:' + ((ix * 47 + 205) % 360) + '"><div class="hm-top"><span class="hm-i" aria-hidden="true">' + esc(ini(c.n)) + '</span><h3><a href="categories/' + c.s + '/">' + esc(c.n) + '</a></h3></div><p>' + esc(short(c.d, 150)) + '</p><span class="hm-n">' + plural(c.live, 'tool') + ' live <em>\u00b7 ' + c.plan + ' planned</em></span>' +
    (c.subs.length ? '<div class="hm-subs">' + c.subs.map((s) => '<span>' + esc(s[0]) + ' ' + s[1] + '</span>').join('') + '</div>' : '') + '</div>').join('') + '</div>' +
    (soonC.length ? '<h3 style="margin-top:22px">More Calculator Categories Coming Soon</h3><p class="hint" style="margin:0">These pages list what is planned and link to related tools that already work. No planned calculator is available yet.</p><div class="hm-soon">' + soonC.map((c) => '<a href="categories/' + c.s + '/"><b>' + esc(c.n) + '</b><small>' + c.plan + ' planned \u00b7 none live yet</small></a>').join('') + '</div>' : '') + '</section>';
  out += '<section><h2 class="sh">Specialist Calculator Collections</h2><div class="hm-feat">' +
    '<a class="hm-f" href="calculators/airport-agl-engineering/"><small>Specialist hub</small><b>Airport &amp; AGL Engineering</b><span>Airfield ground lighting series circuit, constant current regulator and cable calculators.</span><i>Open the hub \u2192</i></a>' +
    '<a class="hm-f" href="calculators/"><small>Complete library</small><b>Electrical Engineering</b><span>Cable sizing, voltage drop, motors, transformers, protection, earthing, power systems and more, each with formula and working.</span><i>Open the library \u2192</i></a>' +
    '<a class="hm-f" href="converters/index.html"><small>Conversions and tables</small><b>Conversion Centre</b><span>Unit converters, electrical conversions, number bases and reference tables, with every factor taken from one checked table.</span><i>Open the Conversion Centre \u2192</i></a><a class="hm-f" href="calculators/cable-engineering/"><small>Cable sizing</small><b>Cable Engineering</b><span>Cable size, voltage drop, derating, short-circuit withstand, parallel sets, conduit fill and insulation test calculators.</span><i>Open the hub \u2192</i></a><a class="hm-f" href="calculators/renewable-energy/"><small>Clean energy</small><b>Renewable Energy</b><span>Solar PV string length, energy yield and array sizing, wind turbine power and EV charging time calculators.</span><i>Open the hub \u2192</i></a><a class="hm-f" href="calculators/engineering-mathematics/"><small>Mathematics</small><b>Online Mathematics Calculators</b><span>Arithmetic, algebra, equations, fractions, percentages and statistics, each with the working shown.</span><i>Open the hub \u2192</i></a></div></section>';
  return out;
}
function indexHtml() {
  const f = path.join(__dirname, '..', 'index.html'), src = fs.readFileSync(f, 'utf8');
  if (!SEO_RE.test(src)) throw new Error('index.html is missing the <!--seo:start--><!--seo:end--> markers');
  let out = src.replace(SEO_RE, () => '<!--seo:start-->' + indexSeo() + '<!--seo:end-->');
  if (!BROWSE_RE.test(out)) throw new Error('index.html is missing the <!--browse:start--><!--browse:end--> markers');
  out = out.replace(BROWSE_RE, () => '<!--browse:start-->' + browseHtml() + '<!--browse:end-->');
  if (!SHEET_RE.test(out)) throw new Error('index.html is missing the <!--sheet:start--><!--sheet:end--> markers');
  out = out.replace(SHEET_RE, () => '<!--sheet:start-->' + sheetHtml() + '<!--sheet:end-->');
  if (!CATDATA_RE.test(out)) throw new Error('index.html is missing the <!--catdata:start--><!--catdata:end--> markers');
  out = out.replace(CATDATA_RE, () => '<!--catdata:start--><script>window.LL_CATS=' + JSON.stringify(catData()) + ';</script><!--catdata:end-->');
  if (!VDATA_RE.test(out)) throw new Error('index.html is missing the <!--vdata:start--><!--vdata:end--> markers');
  out = out.replace(VDATA_RE, () => '<!--vdata:start--><script>window.LL_VERIF=' + JSON.stringify(verifData()) + ';</script><!--vdata:end-->');
  return placeGtmAfterCsp(out);
}
/* Per-calculator verification facts for the app: independent vector counts come from tests/reference_vectors.json,
   reviews only from tools/review_records.json (empty until a review has really been done). */
const VDATA_RE = /<!--vdata:start-->[\s\S]*?<!--vdata:end-->/;
const CATDATA_RE = /<!--catdata:start-->[\s\S]*?<!--catdata:end-->/;
/* The 20 subject categories for the home page, read from the Master Category Architecture so the home page, /categories/ and All Tools cannot disagree.
   live = tools classified under the category today; planned = upcoming tools listed on its page (not tools, not counted anywhere). */
function catData() {
  const ARCH = require('./master_architecture.json'), { CATEGORY_CONTENT: CC } = require('./category_roadmap.js');
  return ARCH.level1.map((c) => {
    const x = CC[c.slug], mine = ARCH.tools.filter((t) => t.l1 === c.id);
    return { s: c.slug, n: c.name, live: mine.length, plan: x.planned.length, d: x.scope,
      subs: c.level2.filter((l) => l.existing).sort((a, b) => b.existing - a.existing).slice(0, 4).map((l) => [l.name, l.existing]),
      subsAll: c.level2.length };
  });
}
const PARTIAL_VECTORS = {};
/* Built-in test totals are computed here, once per build, so the homepage does not have to run all calculator test suites on every visit. The verification report and each calculator page still run their own tests live. */
function testSummary() {
  let total = 0, passed = 0;
  E.CALCS.forEach((c) => { const r = E.runTests(c); total += r.total; passed += r.passed; });
  return { total, passed, calcs: E.CALCS.length, engine: E.VERSION };
}
function verifData() {
  const vec = {};
  JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'tests', 'reference_vectors.json'), 'utf8')).forEach((v) => { vec[v.id] = (vec[v.id] || 0) + 1; });
  const rec = JSON.parse(fs.readFileSync(path.join(__dirname, 'review_records.json'), 'utf8')).records || {};
  return { cats: CATS.map((k) => ({ s: k.slug, n: k.name, d: k.desc, v: k.divisions, a: k.also })), vec, partial: PARTIAL_VECTORS, rec, tests: testSummary(), tools: COUNTS, teamApproval: null, stdNA: STD_NA, reg: REGISTER.reg, counts: REGISTER.counts, scope: Object.fromEntries(E.CALCS.map((c) => { const x = scopeFor(c.id); return [c.id, { checked: x.checked, notChecked: x.notChecked }]; })), credit: SITE_INFO.credit || '', contact: SITE_INFO.contact_email || '', total: E.CALCS.length };
}

/* ---------- F1: the form on each landing page ----------
   llCompute and llInit are written once, here, and are copied verbatim into every page, so the browser runs the same code the tests run.
   llCompute is pure (engine in, values in, text out); llInit only wires it to the DOM. The static worked example stays on the page as the no-JavaScript fallback. */
/* Phasor diagram for the complex number page: z1, z2 and the result as arrows on the complex plane. Self-contained (inlined into the page with llCompute and llInit) and returns '' when a value is not finite. */
function llPhasorSvg(dg) {
  var W = 320, H = 260, L = 34, R = 290, T = 18, B = 232, k, f = function (n) { return n.toFixed(1); }, g6 = function (n) { return String(Number(n.toPrecision(6))); };
  var op = dg.op, z1 = dg.z1, z2 = dg.z2, res = op === 0 ? dg.z1 : dg.res, pts = [[0, 0], z1, res];
  if (z2) pts.push(z2);
  if (op === 1 && z2) pts.push([z1[0] + z2[0], z1[1] + z2[1]]);
  for (k = 0; k < pts.length; k++) if (!isFinite(pts[k][0]) || !isFinite(pts[k][1])) return '';
  var xmin = 0, xmax = 0, ymin = 0, ymax = 0;
  pts.forEach(function (p) { xmin = Math.min(xmin, p[0]); xmax = Math.max(xmax, p[0]); ymin = Math.min(ymin, p[1]); ymax = Math.max(ymax, p[1]); });
  var spanX = xmax - xmin, spanY = ymax - ymin, m = Math.max(spanX, spanY);
  if (!(m > 0)) { m = 1; spanX = spanY = 0; }
  var pad = 0.3 * m, s = Math.min((R - L) / (spanX + pad), (B - T) / (spanY + pad));
  var ox = L + (-xmin + pad / 2) * s + ((R - L) - (spanX + pad) * s) / 2, oy = B - ((-ymin + pad / 2) * s + ((B - T) - (spanY + pad) * s) / 2);
  var P = function (p) { return [ox + p[0] * s, oy - p[1] * s]; };
  var arrow = function (a, b, col, w, dash, solid) {
    var x0 = a[0], y0 = a[1], x1 = b[0], y1 = b[1], len = Math.sqrt((x1 - x0) * (x1 - x0) + (y1 - y0) * (y1 - y0));
    if (len < 0.5) return '';
    var ux = (x1 - x0) / len, uy = (y1 - y0) / len, hx = Math.min(9, len * 0.6), hy = hx * 0.45, bx = x1 - hx * ux, by = y1 - hx * uy;
    return '<line x1="' + f(x0) + '" y1="' + f(y0) + '" x2="' + f(bx) + '" y2="' + f(by) + '" stroke="' + col + '" stroke-width="' + w + '"' + (dash ? ' stroke-dasharray="4 3"' : '') + '/>' +
      '<polygon points="' + f(x1) + ',' + f(y1) + ' ' + f(bx - hy * uy) + ',' + f(by + hy * ux) + ' ' + f(bx + hy * uy) + ',' + f(by - hy * ux) + '" fill="' + col + '"/>';
  };
  var label = function (p, text, col, below) {
    var right = p[0] >= ox, y = below ? p[1] + 15 : p[1] - 7;
    return '<text x="' + f(p[0] + (right ? 7 : -7)) + '" y="' + f(y) + '" fill="' + col + '" text-anchor="' + (right ? 'start' : 'end') + '" font-weight="600">' + text + '</text>';
  };
  var o = [ox, oy], o1 = P(z1), o2 = z2 ? P(z2) : null, ore = P(res);
  var out = '<svg viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="Phasor diagram on the complex plane: z1 = ' + g6(z1[0]) + (z1[1] < 0 ? ' - j' : ' + j') + g6(Math.abs(z1[1])) + (z2 ? ', z2 = ' + g6(z2[0]) + (z2[1] < 0 ? ' - j' : ' + j') + g6(Math.abs(z2[1])) : '') + (op === 0 ? '' : ', result = ' + g6(res[0]) + (res[1] < 0 ? ' - j' : ' + j') + g6(Math.abs(res[1]))) + '">';
  out += '<rect x="' + L + '" y="' + T + '" width="' + (R - L) + '" height="' + (B - T) + '" fill="none" stroke="var(--line)"/>';
  out += '<line x1="' + L + '" y1="' + f(oy) + '" x2="' + R + '" y2="' + f(oy) + '" stroke="var(--muted)"/><line x1="' + f(ox) + '" y1="' + T + '" x2="' + f(ox) + '" y2="' + B + '" stroke="var(--muted)"/>';
  out += '<text x="' + (R - 4) + '" y="' + f(oy - 5) + '" text-anchor="end" fill="var(--muted)">Re</text><text x="' + f(ox + 5) + '" y="' + (T + 11) + '" fill="var(--muted)">Im (j)</text>';
  if (op === 1 && z2) { var sum = P([z1[0] + z2[0], z1[1] + z2[1]]); out += arrow(o1, sum, 'var(--muted)', 1.5, true) + arrow(o2, sum, 'var(--muted)', 1.5, true); }
  out += arrow(o, o1, 'var(--cyan)', 2.5) + label(o1, 'z\u2081', 'var(--cyan)', z1[1] < 0);
  if (z2) out += arrow(o, o2, 'var(--gold)', 2.5) + label(o2, 'z\u2082', 'var(--gold)', z2[1] < 0);
  if (op !== 0) {
    var nm = ['z', 'z\u2081 + z\u2082', 'z\u2081 \u2212 z\u2082', 'z\u2081 \u00d7 z\u2082', 'z\u2081 \u00f7 z\u2082'][op] || 'z';
    out += arrow(o, ore, 'var(--ink)', 3.5) + label(ore, nm, 'var(--ink)', res[1] < 0);
  }
  var ang = Math.atan2(res[1], res[0]), ra = Math.min(28, 0.4 * Math.sqrt((ore[0] - ox) * (ore[0] - ox) + (ore[1] - oy) * (ore[1] - oy)));
  if (ang !== 0 && ra > 9) {
    out += '<path d="M ' + f(ox + ra) + ' ' + f(oy) + ' A ' + f(ra) + ' ' + f(ra) + ' 0 0 ' + (ang > 0 ? 0 : 1) + ' ' + f(ox + ra * Math.cos(ang)) + ' ' + f(oy - ra * Math.sin(ang)) + '" fill="none" stroke="var(--gold)" stroke-width="1.5"/>';
    out += '<text x="' + L + '" y="' + (B + 18) + '" fill="var(--ink)" text-anchor="start">Result angle \u03b8 = ' + g6(Number((ang * 180 / Math.PI).toFixed(2))) + '\u00b0</text>';
  }
  return out + '<circle cx="' + f(ox) + '" cy="' + f(oy) + '" r="2.5" fill="var(--ink)"/></svg>';
}

/* Phasor diagram for the phasor sum page: each phasor as an arrow from the origin (a subtracted one is drawn already negated and labelled with a minus), the dashed head-to-tail path through the partial sums, and the resultant R with its angle. Self-contained (inlined into the page with llCompute and llInit) and returns '' when a value is not finite. */
function llPhasorSumSvg(dg) {
  var W = 320, H = 260, L = 34, R = 290, T = 18, B = 232, k, f = function (n) { return n.toFixed(1); }, g6 = function (n) { return String(Number(n.toPrecision(6))); };
  var ph = dg.ph, res = dg.res, cols = ['var(--cyan)', 'var(--gold)', 'var(--err)'], sub = ['\u2081', '\u2082', '\u2083'];
  var pts = [[0, 0], res], part = [[0, 0]], acc = [0, 0];
  for (k = 0; k < ph.length; k++) { acc = [acc[0] + ph[k].x, acc[1] + ph[k].y]; part.push(acc); pts.push([ph[k].x, ph[k].y], acc); }
  for (k = 0; k < pts.length; k++) if (!isFinite(pts[k][0]) || !isFinite(pts[k][1])) return '';
  var xmin = 0, xmax = 0, ymin = 0, ymax = 0;
  pts.forEach(function (p) { xmin = Math.min(xmin, p[0]); xmax = Math.max(xmax, p[0]); ymin = Math.min(ymin, p[1]); ymax = Math.max(ymax, p[1]); });
  var spanX = xmax - xmin, spanY = ymax - ymin, m = Math.max(spanX, spanY);
  if (!(m > 0)) { m = 1; spanX = spanY = 0; }
  var pad = 0.3 * m, s = Math.min((R - L) / (spanX + pad), (B - T) / (spanY + pad));
  var ox = L + (-xmin + pad / 2) * s + ((R - L) - (spanX + pad) * s) / 2, oy = B - ((-ymin + pad / 2) * s + ((B - T) - (spanY + pad) * s) / 2);
  var P = function (p) { return [ox + p[0] * s, oy - p[1] * s]; };
  var arrow = function (a, b, col, w, dash) {
    var x0 = a[0], y0 = a[1], x1 = b[0], y1 = b[1], len = Math.sqrt((x1 - x0) * (x1 - x0) + (y1 - y0) * (y1 - y0));
    if (len < 0.5) return '';
    var ux = (x1 - x0) / len, uy = (y1 - y0) / len, hx = Math.min(9, len * 0.6), hy = hx * 0.45, bx = x1 - hx * ux, by = y1 - hx * uy;
    return '<line x1="' + f(x0) + '" y1="' + f(y0) + '" x2="' + f(bx) + '" y2="' + f(by) + '" stroke="' + col + '" stroke-width="' + w + '"' + (dash ? ' stroke-dasharray="4 3"' : '') + '/>' +
      '<polygon points="' + f(x1) + ',' + f(y1) + ' ' + f(bx - hy * uy) + ',' + f(by + hy * ux) + ' ' + f(bx + hy * uy) + ',' + f(by - hy * ux) + '" fill="' + col + '"/>';
  };
  var label = function (p, text, col, below) {
    var right = p[0] >= ox, y = below ? p[1] + 15 : p[1] - 7;
    return '<text x="' + f(p[0] + (right ? 7 : -7)) + '" y="' + f(y) + '" fill="' + col + '" text-anchor="' + (right ? 'start' : 'end') + '" font-weight="600">' + text + '</text>';
  };
  var big = 0; pts.forEach(function (p) { big = Math.max(big, Math.abs(p[0]), Math.abs(p[1])); });
  if (Math.abs(res[0]) <= 1e-9 * big && Math.abs(res[1]) <= 1e-9 * big) res = [0, 0];
  var mag = Math.sqrt(res[0] * res[0] + res[1] * res[1]), ang = mag === 0 ? 0 : Math.atan2(res[1], res[0]), o = [ox, oy], ore = P(res);
  var out = '<svg viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="Phasor diagram: ' + ph.map(function (p) { return (p.sg < 0 ? 'minus ' : '') + 'phasor ' + p.n + ' = ' + g6(p.m) + ' at ' + g6(p.th) + ' degrees'; }).join(', ') + ', resultant = ' + g6(mag) + ' at ' + g6(Number((ang * 180 / Math.PI).toFixed(4))) + ' degrees">';
  out += '<rect x="' + L + '" y="' + T + '" width="' + (R - L) + '" height="' + (B - T) + '" fill="none" stroke="var(--line)"/>';
  out += '<line x1="' + L + '" y1="' + f(oy) + '" x2="' + R + '" y2="' + f(oy) + '" stroke="var(--muted)"/><line x1="' + f(ox) + '" y1="' + T + '" x2="' + f(ox) + '" y2="' + B + '" stroke="var(--muted)"/>';
  out += '<text x="' + (R - 4) + '" y="' + f(oy - 5) + '" text-anchor="end" fill="var(--muted)">Re</text><text x="' + f(ox + 5) + '" y="' + (T + 11) + '" fill="var(--muted)">Im (j)</text>';
  for (k = 1; k < ph.length; k++) out += arrow(P(part[k]), P(part[k + 1]), 'var(--muted)', 1.5, true);
  for (k = 0; k < ph.length; k++) { var tip = P([ph[k].x, ph[k].y]); out += arrow(o, tip, cols[k % 3], 2.5) + label(tip, (ph[k].sg < 0 ? '\u2212' : '') + 'P' + sub[ph[k].n - 1], cols[k % 3], ph[k].y < 0); }
  if (ph.length > 1 && mag > 0) out += arrow(o, ore, 'var(--ink)', 3.5) + label(ore, 'R', 'var(--ink)', res[1] < 0);
  var ra = Math.min(28, 0.4 * Math.sqrt((ore[0] - ox) * (ore[0] - ox) + (ore[1] - oy) * (ore[1] - oy)));
  if (ang !== 0 && ra > 9) {
    out += '<path d="M ' + f(ox + ra) + ' ' + f(oy) + ' A ' + f(ra) + ' ' + f(ra) + ' 0 0 ' + (ang > 0 ? 0 : 1) + ' ' + f(ox + ra * Math.cos(ang)) + ' ' + f(oy - ra * Math.sin(ang)) + '" fill="none" stroke="var(--gold)" stroke-width="1.5"/>';
  }
  if (mag > 0) out += '<text x="' + L + '" y="' + (B + 18) + '" fill="var(--ink)" text-anchor="start">Resultant R = ' + g6(Number(mag.toPrecision(6))) + ' \u2220 ' + g6(Number((ang * 180 / Math.PI).toFixed(2))) + '\u00b0</text>';
  else out += '<text x="' + L + '" y="' + (B + 18) + '" fill="var(--ink)" text-anchor="start">The phasors close into a loop: R = 0</text>';
  return out + '<circle cx="' + f(ox) + '" cy="' + f(oy) + '" r="2.5" fill="var(--ink)"/></svg>';
}

/* Phasor diagram for the AC Ohm's law page: the voltage and the current as arrows from the origin, the angle between them as an arc, and a line saying whether the current lags, leads or is in phase. The two lengths are not to a common scale (volts and amps), so the voltage is drawn at full length and the current at 70 percent of it. Self-contained (inlined into the page with llCompute and llInit) and returns '' when a value is not finite. */
function llPhasorVISvg(dg) {
  var W = 320, H = 260, L = 34, R = 290, T = 18, B = 232, cx = (L + R) / 2, cy = (T + B) / 2, f = function (n) { return n.toFixed(1); }, g6 = function (n) { return String(Number(n.toPrecision(6))); };
  var vm = dg.V[0], va = dg.V[1], im = dg.I[0], ia = dg.I[1];
  if (!isFinite(vm) || !isFinite(va) || !isFinite(im) || !isFinite(ia)) return '';
  var d2r = Math.PI / 180, th = va - ia;
  th = ((th + 180) % 360 + 360) % 360 - 180; if (th === -180) th = 180;
  var lv = 95, li = 66.5;
  var pt = function (len, a) { return [cx + len * Math.cos(a * d2r), cy - len * Math.sin(a * d2r)]; };
  var arrow = function (a, b, col, w) {
    var x0 = a[0], y0 = a[1], x1 = b[0], y1 = b[1], len = Math.sqrt((x1 - x0) * (x1 - x0) + (y1 - y0) * (y1 - y0));
    if (len < 0.5) return '';
    var ux = (x1 - x0) / len, uy = (y1 - y0) / len, hx = Math.min(9, len * 0.6), hy = hx * 0.45, bx = x1 - hx * ux, by = y1 - hx * uy;
    return '<line x1="' + f(x0) + '" y1="' + f(y0) + '" x2="' + f(bx) + '" y2="' + f(by) + '" stroke="' + col + '" stroke-width="' + w + '"/>' +
      '<polygon points="' + f(x1) + ',' + f(y1) + ' ' + f(bx - hy * uy) + ',' + f(by + hy * ux) + ' ' + f(bx + hy * uy) + ',' + f(by - hy * ux) + '" fill="' + col + '"/>';
  };
  var label = function (p, text, col) {
    var right = p[0] >= cx, below = p[1] > cy;
    return '<text x="' + f(p[0] + (right ? 7 : -7)) + '" y="' + f(below ? p[1] + 15 : p[1] - 7) + '" fill="' + col + '" text-anchor="' + (right ? 'start' : 'end') + '" font-weight="600">' + text + '</text>';
  };
  var o = [cx, cy], pv = pt(lv, va), pi = pt(li, ia), rel = Math.abs(th) < 0.005 ? 'in phase with the voltage' : th > 0 ? 'lagging the voltage by ' + g6(Number(th.toFixed(2))) + ' degrees' : 'leading the voltage by ' + g6(Number((-th).toFixed(2))) + ' degrees';
  var out = '<svg viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="Phasor diagram: voltage ' + g6(vm) + ' at ' + g6(Number(va.toFixed(2))) + ' degrees, current ' + g6(im) + ' at ' + g6(Number(ia.toFixed(2))) + ' degrees, current ' + rel + '">';
  out += '<rect x="' + L + '" y="' + T + '" width="' + (R - L) + '" height="' + (B - T) + '" fill="none" stroke="var(--line)"/>';
  out += '<line x1="' + L + '" y1="' + f(cy) + '" x2="' + R + '" y2="' + f(cy) + '" stroke="var(--muted)"/><line x1="' + f(cx) + '" y1="' + T + '" x2="' + f(cx) + '" y2="' + B + '" stroke="var(--muted)"/>';
  out += '<text x="' + (R - 4) + '" y="' + f(cy + 14) + '" text-anchor="end" fill="var(--muted)">Re</text><text x="' + f(cx + 5) + '" y="' + (T + 11) + '" fill="var(--muted)">Im (j)</text>';
  if (Math.abs(th) >= 0.005) {
    var ra = 34, a0 = pt(ra, ia), a1 = pt(ra, va);
    out += '<path d="M ' + f(a0[0]) + ' ' + f(a0[1]) + ' A ' + ra + ' ' + ra + ' 0 0 ' + (th > 0 ? 0 : 1) + ' ' + f(a1[0]) + ' ' + f(a1[1]) + '" fill="none" stroke="var(--gold)" stroke-width="1.5"/>';
  }
  out += arrow(o, pv, 'var(--cyan)', 2.5) + label(pv, 'V', 'var(--cyan)') + arrow(o, pi, 'var(--gold)', 2.5) + label(pi, 'I', 'var(--gold)');
  var txt = Math.abs(th) < 0.005 ? 'I is in phase with V' : th > 0 ? 'I lags V by ' + g6(Number(th.toFixed(2))) + '\u00b0 (inductive)' : 'I leads V by ' + g6(Number((-th).toFixed(2))) + '\u00b0 (capacitive)';
  out += '<text x="' + L + '" y="' + (B + 18) + '" fill="var(--ink)" text-anchor="start">' + txt + '</text>';
  out += '<text x="' + R + '" y="' + (B + 18) + '" fill="var(--muted)" text-anchor="end">not to scale</text>';
  return out + '<circle cx="' + f(cx) + '" cy="' + f(cy) + '" r="2.5" fill="var(--ink)"/></svg>';
}

/* Phasor diagram for the Series RLC Impedance page: the impedance triangle on the complex plane. R runs along the real axis, the net reactance X = XL - XC along the imaginary axis (up when inductive, down when capacitive) and Z is the arrow from the origin to R + jX, with the phase angle as an arc. Both axes use one scale, so a circuit that is mostly resistive really looks flat. Self-contained (inlined into the page with llCompute and llInit) and returns '' when a value is not finite. */
function llPhasorRLCSvg(dg) {
  var W = 320, H = 260, L = 34, R = 290, T = 18, B = 232, ox = L + 40, oy = (T + B) / 2, f = function (n) { return n.toFixed(1); }, g6 = function (n) { return String(Number(n.toPrecision(6))); };
  var r = dg.R, x = dg.X;
  if (!isFinite(r) || !isFinite(x)) return '';
  if (Math.abs(x) <= 1e-9 * Math.abs(r)) x = 0;
  var z = Math.sqrt(r * r + x * x), big = Math.max(Math.abs(r), Math.abs(x));
  var ang = Math.atan2(x, r), deg = ang * 180 / Math.PI;
  var s = big > 0 ? Math.min((R - 20 - ox) / Math.max(r, 1e-300), (oy - T - 22) / Math.max(Math.abs(x), 1e-300), 1e300) : 1;
  if (!isFinite(s) || s <= 0) s = 1;
  var tip = [ox + r * s, oy - x * s], foot = [tip[0], oy], o = [ox, oy];
  var arrow = function (a, b, col, w, dash) {
    var x0 = a[0], y0 = a[1], x1 = b[0], y1 = b[1], len = Math.sqrt((x1 - x0) * (x1 - x0) + (y1 - y0) * (y1 - y0));
    if (len < 0.5) return '';
    var ux = (x1 - x0) / len, uy = (y1 - y0) / len, hx = Math.min(9, len * 0.6), hy = hx * 0.45, bx = x1 - hx * ux, by = y1 - hx * uy;
    return '<line x1="' + f(x0) + '" y1="' + f(y0) + '" x2="' + f(bx) + '" y2="' + f(by) + '" stroke="' + col + '" stroke-width="' + w + '"' + (dash ? ' stroke-dasharray="4 3"' : '') + '/>' +
      '<polygon points="' + f(x1) + ',' + f(y1) + ' ' + f(bx - hy * uy) + ',' + f(by + hy * ux) + ' ' + f(bx + hy * uy) + ',' + f(by - hy * ux) + '" fill="' + col + '"/>';
  };
  var kind = Math.abs(deg) < 0.005 ? 'resistive' : deg > 0 ? 'inductive' : 'capacitive';
  var out = '<svg viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="Impedance triangle on the complex plane: resistance ' + g6(r) + ' ohms, net reactance ' + g6(Number(x.toPrecision(6))) + ' ohms, impedance ' + g6(Number(z.toPrecision(6))) + ' ohms at ' + g6(Number(deg.toFixed(2))) + ' degrees, ' + kind + '">';
  out += '<rect x="' + L + '" y="' + T + '" width="' + (R - L) + '" height="' + (B - T) + '" fill="none" stroke="var(--line)"/>';
  out += '<line x1="' + L + '" y1="' + f(oy) + '" x2="' + R + '" y2="' + f(oy) + '" stroke="var(--muted)"/><line x1="' + f(ox) + '" y1="' + T + '" x2="' + f(ox) + '" y2="' + B + '" stroke="var(--muted)"/>';
  out += '<text x="' + (R - 4) + '" y="' + f(x > 0 ? oy + 15 : oy - 6) + '" text-anchor="end" fill="var(--muted)">Re (R)</text><text x="' + f(ox + 5) + '" y="' + (T + 11) + '" fill="var(--muted)">Im (jX)</text>';
  if (x !== 0) {
    out += arrow(o, foot, 'var(--cyan)', 2.5) + arrow(foot, tip, 'var(--gold)', 2.5);
    out += '<text x="' + f((ox + foot[0]) / 2) + '" y="' + f(oy + (x > 0 ? 15 : -7)) + '" text-anchor="middle" fill="var(--cyan)" font-weight="600">R</text>';
    out += '<text x="' + f(foot[0] + 7) + '" y="' + f(x > 0 ? Math.min((oy + tip[1]) / 2 + 4, oy - 4) : Math.max((oy + tip[1]) / 2 + 4, oy + 12)) + '" fill="var(--gold)" font-weight="600">X</text>';
  } else out += arrow(o, tip, 'var(--cyan)', 2.5) + '<text x="' + f((ox + tip[0]) / 2) + '" y="' + f(oy - 7) + '" text-anchor="middle" fill="var(--cyan)" font-weight="600">R</text>';
  if (x !== 0) out += arrow(o, tip, 'var(--ink)', 3.5) + '<text x="' + f((ox + tip[0]) / 2 - 6) + '" y="' + f((oy + tip[1]) / 2 + (x > 0 ? -8 : 15)) + '" text-anchor="end" fill="var(--ink)" font-weight="600">Z</text>';
  var ra = Math.min(28, 0.4 * Math.sqrt((tip[0] - ox) * (tip[0] - ox) + (tip[1] - oy) * (tip[1] - oy)));
  if (x !== 0 && ra > 9) out += '<path d="M ' + f(ox + ra) + ' ' + f(oy) + ' A ' + f(ra) + ' ' + f(ra) + ' 0 0 ' + (ang > 0 ? 0 : 1) + ' ' + f(ox + ra * Math.cos(ang)) + ' ' + f(oy - ra * Math.sin(ang)) + '" fill="none" stroke="var(--gold)" stroke-width="1.5"/>';
  out += '<text x="' + L + '" y="' + (B + 18) + '" fill="var(--ink)" text-anchor="start">|Z| = ' + g6(Number(z.toPrecision(6))) + ' \u03a9 \u2220 ' + g6(Number(deg.toFixed(2))) + '\u00b0 (' + kind + ')</text>';
  return out + '<circle cx="' + f(ox) + '" cy="' + f(oy) + '" r="2.5" fill="var(--ink)"/></svg>';
}

function llCompute(E, cfg, vals) {
  if (cfg.kind === 'unit') {
    const r = E.readNumber(vals.v == null ? '' : vals.v);
    if (r.empty) return { ok: false, errors: ['Enter a value'] };
    if (r.err) return { ok: false, errors: ['Value ' + r.err] };
    const f = E.UNITS[cfg.dim].units;
    return { ok: true, items: [{ label: cfg.toU, text: E.fmt(r.v * f[cfg.fromU] / f[cfg.toU], 6) + ' ' + cfg.toU }], warnings: [] };
  }
  const def = E.BY_ID[cfg.calc], raw = Object.assign({}, cfg.raw);
  cfg.fields.forEach(function (f) {
    if (f.opts) raw[f.key] = Number(vals[f.key]);
    else raw[f.key] = [vals[f.key] == null ? '' : vals[f.key], vals[f.key + '_u'] || f.unit];
  });
  const r = E.calculate(def, raw);
  if (!r.ok) return { ok: false, errors: r.errors.map(function (e) { return e.msg; }) };
  const res = {
    ok: true, warnings: r.warnings, title: def.title, version: def.version,
    all: r.outputs.map(function (o) { return { label: o.label, text: o.value == null || o.value !== o.value ? '' : String(Number((o.value / E.FACTOR[o.unit]).toPrecision(12))), unit: o.unit || o.prefix || '' }; }),
    items: cfg.heads.map(function (h) { const o = r.outputs.find(function (x) { return x.key === h[0]; }); return { label: h[2], text: E.show(o, h[1]) + (h[1] ? ' ' + h[1] : '') + h[3] }; })
  };
  if (cfg.rows) {
    const g = function (k) { const o = r.outputs.find(function (x) { return x.key === k; }); return o && o.value === o.value ? o.value / E.FACTOR[o.unit] : 0; };
    const co = r.outputs.find(function (x) { return x.key === 'C1'; });
    res.sym = (co && co.prefix) || ''; res.rowsData = [];
    for (let i = 1; i <= cfg.rows; i++) if (r.inputs['P' + i] > 0) res.rowsData.push({ n: i, e: g('E' + i), c: g('C' + i), s: g('s' + i), m: r.inputs['m' + i] });
  }
  if (cfg.diagram === 'phasor') {
    const val = function (k) { const o = r.outputs.find(function (x) { return x.key === k; }); return o ? o.value : 0 / 0; }, v = r.inputs;
    res.diagram = { op: v.op, z1: [v.a, v.b], z2: v.op === 0 ? null : [v.c, v.d], res: [val('re'), val('im')] };
  }
  if (cfg.diagram === 'phasor-sum') {
    const val = function (k) { const o = r.outputs.find(function (x) { return x.key === k; }); return o ? o.value : 0 / 0; }, v = r.inputs, r2d = 180 / Math.PI, ph = [];
    [[1, v.m1, v.t1], [v.s2, v.m2, v.t2], [v.s3, v.m3, v.t3]].forEach(function (p, k) {
      if (k > 0 && p[1] === 0) return;
      ph.push({ n: k + 1, sg: p[0], m: p[1], th: p[2], x: p[0] * p[1] * Math.cos(p[2] / r2d), y: p[0] * p[1] * Math.sin(p[2] / r2d) });
    });
    res.diagram = { ph: ph, res: [val('re'), val('im')] };
  }
  if (cfg.diagram === 'phasor-vi') {
    const val = function (k) { const o = r.outputs.find(function (x) { return x.key === k; }); return o ? o.value : 0 / 0; };
    res.diagram = { V: [val('V'), val('Vang')], I: [val('I'), val('Iang')] };
  }
  if (cfg.diagram === 'phasor-rlc') {
    const val = function (k) { const o = r.outputs.find(function (x) { return x.key === k; }); return o ? o.value : 0 / 0; };
    res.diagram = { R: r.inputs.R, X: val('Z') * Math.sin(val('phi') * Math.PI / 180) };
  }
  return res;
}
function llRowsChart(rows, names, sym) {
  function esc(x) { return String(x).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
  function num(x, d) { return Number(x).toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: d }); }
  const list = rows.filter(function (x) { return x.e > 0; }).sort(function (a, b) { return b.e - a.e; });
  if (!list.length) return '';
  const W = 640, lab = 150, rt = 150, H = 26, top = 6, max = list[0].e, bw = W - lab - rt;
  let g = '', desc = [];
  list.forEach(function (x, i) {
    const nm = (names[x.n] || '').trim() || 'Appliance ' + x.n, short = nm.length > 22 ? nm.slice(0, 21) + '…' : nm, w = Math.max(2, bw * x.e / max), y = top + i * H;
    desc.push(nm + ' ' + num(x.e, 1) + ' kWh');
    g += '<text x="' + (lab - 8) + '" y="' + (y + 15) + '" text-anchor="end" fill="currentColor">' + esc(short) + '</text><rect x="' + lab + '" y="' + (y + 3) + '" width="' + w.toFixed(1) + '" height="' + (H - 8) + '" rx="3" style="fill:' + (i === 0 ? 'var(--gold)' : 'var(--cyan)') + '"/><text x="' + (lab + w + 6) + '" y="' + (y + 15) + '" fill="currentColor">' + num(x.e, 1) + ' kWh · ' + num(x.s, 1) + '%</text>';
  });
  return '<svg viewBox="0 0 ' + W + ' ' + (top * 2 + list.length * H) + '" role="img" aria-label="Energy per month by appliance, largest first: ' + esc(desc.join('; ')) + '">' + g + '</svg>';
}
function llDownloadCsv(E, cfg, r, form, doc) {
  function cell(x) { x = String(x == null ? '' : x); return /[",\n]/.test(x) ? '"' + x.replace(/"/g, '""') + '"' : x; }
  const rows = [['Elecmetric calculation report'], ['Calculator', r.title], ['Calculator ID', cfg.calc], ['Calculator version', r.version], ['Engine version', E.VERSION], ['Date', new Date().toISOString().slice(0, 10)], ['Note', 'Estimate only. Check the tariff values against your own tariff order.'], [], ['INPUTS', 'Value', 'Unit']];
  cfg.fields.forEach(function (f) {
    const inp = form.elements[f.key]; if (!inp) return;
    if (f.opts) rows.push([f.label, inp.options[inp.selectedIndex].text, '']);
    else { const us = form.elements[f.key + '_u']; rows.push([f.label, inp.value, us ? us.value : (f.unit || '')]); }
  });
  if (cfg.rows) { rows.push([], ['APPLIANCE NAMES (optional labels)']); for (let i = 1; i <= cfg.rows; i++) { const nm = form.elements['nm' + i]; if (nm && nm.value && form.elements['P' + i] && Number(form.elements['P' + i].value) > 0) rows.push(['Appliance ' + i, nm.value]); } }
  rows.push([], ['OUTPUTS', 'Value', 'Unit']);
  r.all.forEach(function (o) { rows.push([o.label, o.text, o.unit]); });
  if (r.warnings.length) { rows.push([], ['WARNINGS']); r.warnings.forEach(function (w) { rows.push([w]); }); }
  const text = '\ufeff' + rows.map(function (row) { return row.map(cell).join(','); }).join('\r\n') + '\r\n';
  try { const a = doc.createElement('a'); a.href = URL.createObjectURL(new Blob([text], { type: 'text/csv' })); a.download = cfg.calc + '-calculation.csv'; doc.body.appendChild(a); a.click(); a.remove(); } catch (e) {}
}
function llDownloadPdf(E, cfg, r, form, doc) {
  /* A plain-text PDF written here, so no library is loaded: A4, Courier 9 pt, Latin-1 only (the rupee sign and other symbols are written as Rs or ?). */
  function clean(x) { return String(x == null ? '' : x).replace(/\u20b9/g, 'Rs ').replace(/\u2212/g, '-').replace(/[\u2013\u2014]/g, '-').replace(/\u00d7/g, 'x').replace(/\u00f7/g, '/').replace(/[\u2018\u2019]/g, "'").replace(/[\u201c\u201d]/g, '"').replace(/\u2026/g, '...').replace(/[^\x20-\x7e\u00a0-\u00ff]/g, '?'); }
  const W = 88, lines = [];
  function put(text, ind) { let t = clean(text); const pad = new Array((ind || 0) + 1).join(' '); if (!t) { lines.push(''); return; } while (t.length > W - pad.length) { let c = t.lastIndexOf(' ', W - pad.length); if (c < 20) c = W - pad.length; lines.push(pad + t.slice(0, c).replace(/\s+$/, '')); t = t.slice(c).replace(/^\s+/, ''); } lines.push(pad + t); }
  function row(a, b, c) { let l = clean(a); const right = clean(b) + (c ? ' ' + clean(c) : ''); const room = W - right.length - 2; if (l.length > room) { put(l, 0); put(right, 4); } else lines.push(l + new Array(W - l.length - right.length + 1).join(' ') + right); }
  put('ELECMETRIC CALCULATION REPORT'); put('Calculator: ' + r.title); put('Calculator version ' + r.version + ', engine ' + E.VERSION + ', ' + new Date().toISOString().slice(0, 10));
  put('Estimate only. Check the tariff values against your own tariff order.'); put('');
  put('INPUTS'); put('');
  cfg.fields.forEach(function (f) {
    const inp = form.elements[f.key]; if (!inp) return;
    if (f.opts) row(f.label, inp.options[inp.selectedIndex].text, '');
    else { const us = form.elements[f.key + '_u']; row(f.label, inp.value, us ? us.value : (f.unit || '')); }
  });
  if (cfg.rows) { let first = true; for (let i = 1; i <= cfg.rows; i++) { const nm = form.elements['nm' + i]; if (nm && nm.value && form.elements['P' + i] && Number(form.elements['P' + i].value) > 0) { if (first) { put(''); put('APPLIANCE NAMES'); first = false; } put('Appliance ' + i + ': ' + nm.value, 2); } } }
  put(''); put('KEY RESULTS'); put('');
  r.items.forEach(function (it) { row(it.label, it.text, ''); });
  put(''); put('ALL OUTPUTS (8 significant digits; the CSV holds more)'); put('');
  r.all.forEach(function (o) { const n = Number(o.text); row(o.label, o.text !== '' && isFinite(n) ? String(Number(n.toPrecision(8))) : o.text, o.unit); });
  if (r.warnings.length) { put(''); put('WARNINGS'); put(''); r.warnings.forEach(function (w) { put('- ' + w, 0); }); }
  const per = 62, pages = []; for (let i = 0; i < lines.length; i += per) pages.push(lines.slice(i, i + per));
  const objs = []; const esc = function (x) { return x.replace(/\\/g, '\\\\').replace(/\(/g, '\\(').replace(/\)/g, '\\)'); };
  objs[1] = '<< /Type /Catalog /Pages 2 0 R >>';
  const kids = pages.map(function (x, i) { return (4 + i * 2) + ' 0 R'; }).join(' ');
  objs[2] = '<< /Type /Pages /Kids [' + kids + '] /Count ' + pages.length + ' >>';
  objs[3] = '<< /Type /Font /Subtype /Type1 /BaseFont /Courier /Encoding /WinAnsiEncoding >>';
  pages.forEach(function (pl, i) {
    let c = 'BT /F1 9 Tf 11 TL 50 800 Td\n'; pl.forEach(function (l, j) { c += '(' + esc(l) + ') Tj' + (j < pl.length - 1 ? ' T*' : '') + '\n'; }); c += 'ET\nBT /F1 8 Tf 50 30 Td (Elecmetric - page ' + (i + 1) + ' of ' + pages.length + ') Tj ET';
    objs[4 + i * 2] = '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 3 0 R >> >> /Contents ' + (5 + i * 2) + ' 0 R >>';
    objs[5 + i * 2] = '<< /Length ' + c.length + ' >>\nstream\n' + c + '\nendstream';
  });
  let out = '%PDF-1.4\n', off = [];
  for (let n = 1; n < objs.length; n++) { off[n] = out.length; out += n + ' 0 obj\n' + objs[n] + '\nendobj\n'; }
  const xr = out.length; out += 'xref\n0 ' + objs.length + '\n0000000000 65535 f \n';
  for (let n = 1; n < objs.length; n++) out += ('0000000000' + off[n]).slice(-10) + ' 00000 n \n';
  out += 'trailer\n<< /Size ' + objs.length + ' /Root 1 0 R >>\nstartxref\n' + xr + '\n%%EOF\n';
  const bytes = new Uint8Array(out.length); for (let k = 0; k < out.length; k++) bytes[k] = out.charCodeAt(k) & 255;
  try { const a = doc.createElement('a'); a.href = URL.createObjectURL(new Blob([bytes], { type: 'application/pdf' })); a.download = cfg.calc + '-calculation.pdf'; doc.body.appendChild(a); a.click(); a.remove(); } catch (e) {}
}
function llInit(E, cfg, doc) {
  E.setGrouping('intl');
  const box = doc.getElementById('try'), form = doc.getElementById('try-form'), out = doc.getElementById('try-out');
  function read() { const v = {}; Array.prototype.forEach.call(form.elements, function (el) { if (el.name) v[el.name] = el.value; }); return v; }
  /* Numbers carried from another Elecmetric page arrive as ?key=value in the address. Only this page's own inputs are read, and each value goes through the normal validation. */
  let qs0 = null;
  try {
    const qs = new URLSearchParams(doc.defaultView.location.search); qs0 = qs;
    cfg.fields.forEach(function (f) {
      const el0 = form.elements[f.key], u0 = form.elements[f.key + '_u'];
      if (!el0 || !qs.has(f.key)) return;
      const val = qs.get(f.key);
      if (f.opts) { if (Array.prototype.some.call(el0.options, function (o) { return o.value === val; })) el0.value = val; }
      else if (val.length < 20 && isFinite(Number(val))) { el0.value = val; if (u0 && qs.has(f.key + '_u') && Array.prototype.some.call(u0.options, function (o) { return o.value === qs.get(f.key + '_u'); })) u0.value = qs.get(f.key + '_u'); }
    });
  } catch (e) {}
  if (cfg.rows && qs0 && qs0.has('P1') && qs0.get('P1') !== '' && isFinite(Number(qs0.get('P1')))) { for (let k = 2; k <= cfg.rows; k++) { const pk = form.elements['P' + k]; if (pk && !qs0.has('P' + k)) pk.value = '0'; } }
  const rowEls = cfg.rows ? Array.prototype.slice.call(form.querySelectorAll('.arow')) : [], addBtn = doc.getElementById('add-row');
  function rowHidden(f) { return f.hidden; }
  function syncRows() {
    if (!cfg.rows) return;
    const shown = rowEls.filter(function (f) { return !rowHidden(f); });
    rowEls.forEach(function (f) { const b = f.querySelector('.rm'); if (b) b.hidden = shown.length < 2; });
    if (addBtn) { addBtn.hidden = shown.length >= rowEls.length; const c = doc.getElementById('row-count'); if (c) c.textContent = shown.length + ' of ' + rowEls.length + ' appliance rows in use'; }
  }
  if (cfg.rows) {
    rowEls.forEach(function (f, k) { const p = form.elements['P' + (k + 1)]; if (k > 0 && p && Number(p.value) > 0) f.hidden = false; });
    if (addBtn) addBtn.addEventListener('click', function () { const nx = rowEls.filter(rowHidden)[0]; if (nx) { nx.hidden = false; const first = nx.querySelector('input'); if (first) first.focus(); } syncRows(); render(); });
    form.addEventListener('click', function (ev) {
      const b = ev.target.closest ? ev.target.closest('.rm') : null; if (!b) return;
      const f = b.closest('.arow'), k = rowEls.indexOf(f), p = form.elements['P' + (k + 1)];
      if (p) p.value = '0'; f.hidden = true; syncRows(); render();
    });
    form.addEventListener('click', function (ev) {
      const tg = ev.target.closest ? ev.target.closest('.tglm') : null;
      if (tg) { const mb = tg.parentNode.querySelector('.mbody'); mb.hidden = !mb.hidden; tg.setAttribute('aria-expanded', mb.hidden ? 'false' : 'true'); return; }
      const b = ev.target.closest ? ev.target.closest('.fillm') : null; if (!b) return;
      const f = b.closest('.arow'), k = rowEls.indexOf(f) + 1, hh = form.elements['h' + k], u = form.elements['u' + k];
      if (!hh) return; for (let m = 1; m <= 12; m++) { const x = form.elements['g' + k + 'm' + m]; if (x) x.value = hh.value; }
      if (u) u.value = '1'; render();
    });
    syncRows();
  }
  function el(tag, cls, text) { const x = doc.createElement(tag); if (cls) x.className = cls; if (text != null) x.textContent = text; return x; }
  function render() {
    const r = llCompute(E, cfg, read());
    out.textContent = '';
    if (!r.ok) { out.appendChild(el('p', 'err', r.errors.join(' · '))); return; }
    r.items.forEach(function (it) { const d = el('div', 'big', it.text); d.appendChild(el('small', '', it.label)); out.appendChild(d); });
    const dfn = cfg.diagram === 'phasor-rlc' ? (typeof llPhasorRLCSvg === 'function' ? llPhasorRLCSvg : null) : cfg.diagram === 'phasor-vi' ? (typeof llPhasorVISvg === 'function' ? llPhasorVISvg : null) : cfg.diagram === 'phasor-sum' ? (typeof llPhasorSumSvg === 'function' ? llPhasorSumSvg : null) : (typeof llPhasorSvg === 'function' ? llPhasorSvg : null);
    if (r.diagram && dfn) { const svg = dfn(r.diagram); if (svg) { const wrap = el('div', 'phasor'); wrap.innerHTML = svg; out.appendChild(wrap); } }
    if (r.rowsData && typeof llRowsChart === 'function') {
      const names = {}; r.rowsData.forEach(function (x) { const nm = form.elements['nm' + x.n]; names[x.n] = nm ? nm.value : ''; });
      const svg = llRowsChart(r.rowsData, names, r.sym);
      if (svg) { const wrap = el('div', 'rchart'); wrap.appendChild(el('h3', '', 'Energy per month by appliance')); const holder = el('div'); holder.innerHTML = svg; wrap.appendChild(holder); out.appendChild(wrap); }
    }
    r.warnings.forEach(function (w) { out.appendChild(el('p', 'note', w)); });
    if (cfg.carry) {
      const v = read(), hd = Number(v.h) / (v.per === '1' ? 7 : v.per === '2' ? 365 / 12 : 1), q = function (pairs) { return pairs.filter(function (p) { return p[1] !== '' && p[1] != null; }).map(function (p) { return p[0] + '=' + encodeURIComponent(p[1]); }).join('&'); };
      const cw = el('div', 'carry'); cw.appendChild(el('strong', '', 'Use these numbers next: '));
      const a1 = el('a', 'chip', 'Add more appliances'), a2 = el('a', 'chip', 'Turn the units into a bill');
      a1.href = '../multiple-appliance-cost/?' + q([['P1', v.P], ['P1_u', v.P_u], ['n1', '1'], ['h1', String(Number(hd.toPrecision(6)))], ['d1', v.cap], ['days', Number(v.d) >= 1 && Number(v.d) <= 31 ? v.d : ''], ['tar', v.t], ['cur', v.cur]]) + '#try';
      a2.href = '../electricity-bill-calculator/?' + q([['prev', '0'], ['cur', r.all[0].text], ['mf', '1'], ['cur2', v.cur]]) + '#try';
      cw.appendChild(a1); cw.appendChild(a2); out.appendChild(cw);
    }
    if (cfg.exportable) {
      const bar = el('div', 'tact'), b1 = el('button', 'btn', 'Download CSV'), b3 = el('button', 'btn', 'Download PDF'), b2 = el('button', 'btn', 'Print');
      b1.type = 'button'; b2.type = 'button'; b3.type = 'button';
      b1.onclick = function () { llDownloadCsv(E, cfg, r, form, doc); };
      b3.onclick = function () { llDownloadPdf(E, cfg, r, form, doc); };
      b2.onclick = function () { window.print(); };
      bar.appendChild(b1); bar.appendChild(b3); bar.appendChild(b2); out.appendChild(bar);
    }
  }
  function fill(ev) {
    const t = ev.target;
    if (t.dataset && t.dataset.fill) {
      const W = Number(t.value), inp = form.elements[t.dataset.fill], us = form.elements[t.dataset.fill + '_u'];
      if (W > 0 && inp) inp.value = String(Number((W / E.FACTOR[us ? us.value : 'W']).toPrecision(10)));
    } else if (t.name && ev.type === 'input') {
      const pick = form.querySelector('select[data-fill="' + t.name + '"]');
      if (pick) pick.value = '';
    }
  }
  form.addEventListener('input', function (ev) { fill(ev); render(); });
  form.addEventListener('change', function (ev) { fill(ev); render(); });
  form.addEventListener('submit', function (ev) { ev.preventDefault(); });
  box.hidden = false;
  render();
}

/* Electricity calculators whose standalone pages get Download CSV and Print / PDF buttons. */
const ELEC_EXPORT = new Set(['energy-cost', 'multi-appliance-cost', 'electricity-bill-slabs', 'electricity-bill-meter', 'replacement-savings', 'load-energy-cost', 'tou-demand-bill', 'electricity-cost-planner']);

/* Which inputs a page offers: everything the worked example uses, except engineering-mode inputs (they keep their defaults unless the intent lists them in showEng) and any the intent hides. */
function formFor(n, def, raw) {
  if (n.kind === 'unit') {
    const cfg = { kind: 'unit', dim: n.dim, fromU: n.fromU, toU: n.toU };
    const html = '<div><label for="f-v">Value in ' + esc(n.fromU) + '</label><div class="trow"><input id="f-v" name="v" inputmode="decimal" autocomplete="off" value="' + esc(n.val) + '"><span class="note" style="align-self:center">' + esc(n.fromU) + '</span></div></div>';
    cfg.fields = [{ key: 'v', label: 'Value in ' + n.fromU, val: String(n.val) }];
    return { cfg, html };
  }
  const hide = n.formHide || n.hide || [], fields = [], parts = [], pkeys = [];
  const heads = (n.kind === 'awg' ? [['d', 'mm'], ['A', 'mm²']] : n.head).map(([k, u]) => { const full = def.outputs.find((x) => x.key === k).label; return [k, u, full.split(' (')[0], (/%/.test(full) ? '%' : '') + (/degrees/.test(full) ? '°' : '') + lightUnit(full)]; });
  def.inputs.forEach((s) => {
    if (hide.indexOf(s.key) >= 0 || (s.mode === 'engineering' && (n.showEng || []).indexOf(s.key) < 0)) return;
    const id = 'f-' + s.key, label = s.label.replace(/ \(used when[^)]*\)/, '');
    if (s.type === 'enum') {
      const opts = (n.formOpts && n.formOpts[s.key]) || s.options, cur = Number(raw[s.key]);
      fields.push({ key: s.key, label, opts: opts.slice(), val: String(cur) });
      pkeys.push(s.key); parts.push('<div><label for="' + id + '">' + esc(label) + '</label><select id="' + id + '" name="' + s.key + '">' + opts.map((o) => '<option value="' + o + '"' + (o === cur ? ' selected' : '') + '>' + esc(s.labels[o]) + '</option>').join('') + '</select></div>');
      return;
    }
    const cur = raw[s.key];
    let v = Array.isArray(cur) ? cur[0] : cur, u = Array.isArray(cur) ? cur[1] : s.unit;
    if (s.dim === 'coulomb' && Number(v) === EE && u === 'C') { v = 1; u = 'e'; }
    const units = Object.keys(E.UNITS[s.dim].units).filter(Boolean);
    fields.push({ key: s.key, label, unit: s.unit, val: v === '' || v == null ? '' : String(v), unitSel: u });
    pkeys.push(s.key); parts.push('<div><label for="' + id + '">' + esc(label) + '</label><div class="trow"><input id="' + id + '" name="' + s.key + '" inputmode="decimal" autocomplete="off" value="' + esc(v === '' || v == null ? '' : v) + '">' +
      (units.length > 1 ? '<select name="' + s.key + '_u" aria-label="' + esc(label) + ' unit">' + units.map((x) => '<option' + (x === u ? ' selected' : '') + '>' + esc(x) + '</option>').join('') + '</select>' : (s.unit ? '<span class="note" style="align-self:center">' + esc(s.unit) + '</span>' : '')) + '</div>' +
      (s.presets ? '<label class="hint" for="' + id + '-pre">Typical appliance (indicative watts, edit after choosing)</label><select id="' + id + '-pre" data-fill="' + s.key + '" aria-label="Typical appliance"><option value="">Choose to fill the load</option>' + s.presets.map((p) => '<option value="' + p.W + '">' + esc(p.name + ' (about ' + p.W + ' W)') + '</option>').join('') + '</select>' : '') + (s.optional ? '<div class="hint">Leave blank to solve for it</div>' : '') + TOOL_UX.hintHtml(s.hint, esc) + '</div>');
  });
  let html = parts.join('');
  const rowCfg = {};
  if (def.id === 'multi-appliance-cost') {
    const common = [], rowsH = {};
    const gH = {}; pkeys.forEach((k, i) => { const m = /^([Pnhdmo])(\d+)$/.exec(k), g = /^(?:u(\d+)|g(\d+)m\d+)$/.exec(k); if (m) (rowsH[m[2]] = rowsH[m[2]] || []).push(parts[i]); else if (g) { const rr = g[1] || g[2]; (gH[rr] = gH[rr] || []).push(parts[i]); } else common.push(parts[i]); });
    const nR = Object.keys(rowsH).length;
    html = common.join('') + Object.keys(rowsH).map((r) => {
      const pv = raw['P' + r], on = Number(Array.isArray(pv) ? pv[0] : pv) > 0 || r === '1';
      return '<fieldset class="arow" data-row="' + r + '"' + (on ? '' : ' hidden') + '><legend>Appliance ' + r + '</legend><div class="tgrid"><div><label for="f-nm' + r + '">Name (optional, used in the chart)</label><div class="trow"><input id="f-nm' + r + '" name="nm' + r + '" type="text" maxlength="40" autocomplete="off" placeholder="Appliance ' + r + '"></div></div>' + rowsH[r].join('') + '</div><div class="mgrid"><button type="button" class="btn tglm" aria-expanded="false">Different hours in each month (optional)</button><div class="mbody" hidden><div class="tgrid">' + (gH[r] || []).join('') + '</div><button type="button" class="btn fillm">Fill all twelve months with the hours per day above</button></div></div><button type="button" class="btn rm">Remove this appliance</button></fieldset>';
    }).join('') + '<div class="arow-bar"><button type="button" class="btn" id="add-row">Add an appliance</button><span class="note" id="row-count"></span></div>';
    rowCfg.rows = nR;
  }
  if (n.slug === 'electricity-cost' && def.id === 'energy-cost') rowCfg.carry = true;
  return { cfg: Object.assign({ calc: def.id, raw, fields, heads }, rowCfg, ELEC_EXPORT.has(def.id) ? { exportable: true } : {}, def.id === 'complex-number' ? { diagram: 'phasor' } : def.id === 'phasor-sum' ? { diagram: 'phasor-sum' } : def.id === 'ac-ohms-law' ? { diagram: 'phasor-vi' } : def.id === 'impedance-rlc' ? { diagram: 'phasor-rlc' } : {}), html };
}
function formBlock(f) {
  return '<section id="try" hidden><h2>Try your own numbers</h2><form id="try-form" class="card" autocomplete="off" novalidate><div class="tgrid">' + f.html + '</div></form>' +
    '<div id="try-out" class="card ans tres" aria-live="polite"></div></section>';
}
/* Phones: the result sits below a long form, so a slim bar at the bottom of the screen repeats the headline figures while the real result card is out of view. */
function llMini() {
  var o = document.getElementById('try-out'); if (!o || !('IntersectionObserver' in window)) return;
  var m = document.createElement('a'), seen = true; m.id = 'mini-res'; m.href = '#try-out'; m.hidden = true; m.setAttribute('aria-label', 'Result: go to the full result'); document.body.appendChild(m);
  function sync() {
    var b = o.querySelectorAll('.big'), i, s, v, sm; while (m.firstChild) m.removeChild(m.firstChild);
    for (i = 0; i < b.length && i < 3; i++) {
      s = document.createElement('span'); v = document.createElement('b'); v.textContent = b[i].firstChild ? b[i].firstChild.textContent : ''; s.appendChild(v);
      sm = b[i].querySelector('small'); if (sm) { var t = document.createElement('small'); t.textContent = sm.textContent; s.appendChild(t); }
      m.appendChild(s);
    }
    m.hidden = seen || !b.length;
  }
  new IntersectionObserver(function (e) { seen = e[0].isIntersecting; sync(); }).observe(o);
  new MutationObserver(sync).observe(o, { childList: true, subtree: true, characterData: true }); sync();
}
const formScript = (cfg, up) => '<script defer src="' + (up || '../') + 'engine.js"></script><script>' + (cfg.diagram === 'phasor' ? llPhasorSvg.toString() + '\n' : cfg.diagram === 'phasor-sum' ? llPhasorSumSvg.toString() + '\n' : cfg.diagram === 'phasor-vi' ? llPhasorVISvg.toString() + '\n' : cfg.diagram === 'phasor-rlc' ? llPhasorRLCSvg.toString() + '\n' : '') + llCompute.toString() + '\n' + (cfg.rows ? llRowsChart.toString() + '\n' : '') + llDownloadCsv.toString() + '\n' + llDownloadPdf.toString() + '\n' + llInit.toString() + '\n' + llMini.toString() + '\ndocument.addEventListener("DOMContentLoaded", function () { llMini(); llInit(Engine, ' + JSON.stringify(cfg).replace(/</g, '\\u003c') + ', document); var sa = document.getElementById("static-ans"), tr = document.getElementById("try"); if (sa && tr && !tr.hidden) sa.hidden = true; function op() { var t = document.getElementById(location.hash.slice(1)); if (t && t.tagName === "DETAILS") t.open = true; } window.addEventListener("hashchange", op); op(); window.addEventListener("beforeprint", function () { Array.prototype.forEach.call(document.querySelectorAll("details.more"), function (d) { d.open = true; }); }); });</script>';


/* ---------- Issue 4: dedicated calculator landing pages (/calculators/<slug>/) ----------
   Content lives in tools/calc_pages_data.js. Same engine, same form code and same CSS as the conversion pages; only the layout of the page differs.
   Each page is written to calculators/<slug>/index.html, so the clean URL is BASE/calculators/<slug>/. */
const CALC_HAND = require('./calc_pages_data.js');
const CATS = require('./category_hubs.js');
const FUTURE = require('./future_hubs.js');
const DH = require('./disc_hub_ui.js');
/* One page per calculator: hand-written pages first, then pages generated from the registry (tools/calc_pages_auto.js) for every calculator
   whose search intent no hand-written page or conversion page already serves. */
const CALC_DATA = CALC_HAND.concat(require('./calc_pages_auto.js').autoPages(E, CALC_HAND, new Set(INTENTS.map((n) => n.calc)), new Set(CATS.map((k) => k.slug).concat(['index'], CALC_HAND.map((h) => h.slug))), CATS));
const catOfDef = (def) => { const k = CATS.find((x) => x.divisions.indexOf(def.division.slice(0, 2)) >= 0); if (!k) throw new Error(def.id + ': division "' + def.division + '" belongs to no category hub (tools/category_hubs.js)'); return k; };
const VEC = (() => { const c = {}; JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'tests', 'reference_vectors.json'), 'utf8')).forEach((v) => { c[v.id] = (c[v.id] || 0) + 1; }); return c; })();
const calcUrl = (slug) => BASE + '/calculators/' + (slug === 'index' ? '' : slug + '/');
const HEADC = '<header><div class="w"><a class="brand" href="../../"><img src="../../logo.png" alt="Elecmetric" width="160" height="40"></a><nav><a href="../">Calculators</a><a href="../all-tools/">All Tools</a><a href="../../converters/index.html">Conversion Centre</a><a href="../../pages/index.html">Conversions</a><a href="../../technical-library/">Technical Library</a><a href="../../#verification">How it is verified</a></nav></div></header>';
const HEADH = '<header><div class="w"><a class="brand" href="../"><img src="../logo.png" alt="Elecmetric" width="160" height="40"></a><nav><a href="all-tools/">All Tools</a><a href="../converters/index.html">Conversion Centre</a><a href="../pages/index.html">Conversions</a><a href="../technical-library/">Technical Library</a><a href="../#verification">How it is verified</a></nav></div></header>';
const FOOTC = (up) => feedbackBlock() + megaFooter(up);
function calcLd(h1, slug, desc, faq) {
  if (!BASE) return '';
  const crumbs = [['Elecmetric', BASE + '/'], ['Engineering calculators', calcUrl('index')]].concat(slug === 'index' ? [] : [[h1, calcUrl(slug)]]);
  const bc = { '@type': 'BreadcrumbList', itemListElement: crumbs.map(([name, item], i) => ({ '@type': 'ListItem', position: i + 1, name, item })) };
  return ldScript({ '@context': 'https://schema.org', '@graph': slug === 'index' ? [bc] : [bc, APP_LD(h1, calcUrl(slug), desc)].concat(faq && faq.length ? [FAQ_LD(faq)] : []) });
}

/* Standalone pages built by their own scripts (STANDALONE_TOOLS above) are read from calculators/<slug>/index.html. Without BASE_URL they pass through unchanged,
   so the committed page equals the page the tool script wrote. With BASE_URL this adds what every other tool page gets: canonical, og:url, social image,
   and one JSON-LD graph with BreadcrumbList, WebApplication and (when the page shows a FAQ) a FAQPage of the same questions. */
/* Adds the registry's approved related tools (tools/site_pages.json) to a standalone page's own Related section. A tool the page already links is not added
   again, so running the build over its own output changes nothing. The registry only fills the section up to MAX_RELATED links; a page whose own hand-picked links already reach that is left alone. The page's own wording and its hand-picked links stay as they are. */
function withRelated(slug, h) {
  const t = SITE.bySlug[slug]; if (!t) return h;
  const m = /<section id="related">([\s\S]*?)<\/section>/.exec(h);
  if (!m) throw new Error(slug + ': a standalone page needs <section id="related"> to receive its related tools');
  const norm = (x) => path.posix.normalize(x).replace(/index\.html$/, '').replace(/^(calculators\/[^/]+)$/, '$1/');
  const have = new Set([...m[1].matchAll(/href="([^"#]+)/g)].map((x) => norm(path.posix.join('calculators', slug, x[1]))));
  const nameOf = (r) => { const s = /^calculators\/([^/]+)\/$/.exec(r); if (!s) return SITE.LABELS[r]; return (SITE.bySlug[s[1]] || CALC_DATA.find((c) => c.slug === s[1]) || {}).name; };
  const room = Math.max(0, SITE.MAX_RELATED - have.size);
  const add = t.related.filter((r) => !have.has(r)).slice(0, room).map((r) => { const n = nameOf(r); if (!n) throw new Error(slug + ': related target ' + r + ' is not a registered page'); return '<a class="chip" href="' + path.posix.relative('calculators/' + slug, r).replace(/^$/, '.') + (/\/$/.test(r) ? '/' : '') + '">' + esc(n) + '</a>'; });
  if (!add.length) return h;
  const i = m.index + m[0].lastIndexOf('</p>');
  const at = i > m.index ? i : m.index + m[0].length - '</section>'.length;
  return h.slice(0, at) + add.join('') + h.slice(at);
}
function standalonePage(slug, src) {
  const file = src || path.join(__dirname, '..', 'calculators', slug, 'index.html');
  let h = withRelated(slug, fs.readFileSync(file, 'utf8'));
  /* credential pages keep their own policy (connect-src 'none') and load no analytics */
  if ((SITE.bySlug[slug] || {}).subcategory !== 'C29-S05') h = updateTagManagerFaq(placeGtmAfterCsp(h));
  if (!BASE) return h
    .replace(/<link rel="canonical" href="[^"]*">/gi, '')
    .replace(/<meta property="og:url" content="[^"]*">/gi, '')
    .replace(/<meta property="og:image[^"]*" content="[^"]*">/gi, '')
    .replace(/<meta name="twitter:image" content="[^"]*">/gi, '')
    .replace(/<script type="application\/ld\+json">[\s\S]*?<\/script>/g, '');
  const url = calcUrl(slug), unesc = (s) => s.replace(/<[^>]+>/g, '').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#0?39;/g, "'").replace(/&amp;/g, '&');
  const title = unesc((h.match(/<h1[^>]*>([\s\S]*?)<\/h1>/) || [, slug])[1]).trim(), desc = unesc((h.match(/<meta name="description" content="([^"]*)">/) || [, ''])[1]);
  const fs0 = h.indexOf('<section id="faq">'), faqHtmlSrc = fs0 >= 0 ? h.slice(fs0, h.indexOf('</section>', fs0)) : '';
  const faq = [...faqHtmlSrc.matchAll(/<h3>([\s\S]*?)<\/h3><p>([\s\S]*?)<\/p>/g)].map((m) => [unesc(m[1]), unesc(m[2])]);
  const crumbs = [['Elecmetric', BASE + '/'], ['Engineering calculators', calcUrl('index')], [title, url]];
  const bc = { '@type': 'BreadcrumbList', itemListElement: crumbs.map(([name, item], i) => ({ '@type': 'ListItem', position: i + 1, name, item })) };
  const ld = ldScript({ '@context': 'https://schema.org', '@graph': [bc, APP_LD(title, url, desc)].concat(faq.length ? [FAQ_LD(faq)] : []) });
  h = h.replace(/<script type="application\/ld\+json">[\s\S]*?<\/script>/, '');
  h = h.replace(/<link rel="canonical" href="[^"]*">/gi, '');
  h = h.replace(/(<meta name="description" content="[^"]*">)/, '$1<link rel="canonical" href="' + url + '">');
  h = h.replace(/(<meta property="og:site_name" content="Elecmetric">)/, '$1<meta property="og:url" content="' + url + '">' + socialImg());
  return h.replace('</head>', ld + '</head>');
}

function catLd(h1, slug, desc, items, faq) {
  if (!BASE) return '';
  const crumbs = [['Elecmetric', BASE + '/'], ['Engineering calculators', calcUrl('index')], [h1, calcUrl(slug)]];
  const bc = { '@type': 'BreadcrumbList', itemListElement: crumbs.map(([name, item], i) => ({ '@type': 'ListItem', position: i + 1, name, item })) };
  const cp = { '@type': 'CollectionPage', name: h1, url: calcUrl(slug), description: desc, mainEntity: { '@type': 'ItemList', numberOfItems: items.length, itemListElement: items.map((it, i) => ({ '@type': 'ListItem', position: i + 1, name: it.title, url: BASE + '/#' + it.id })) } };
  return ldScript({ '@context': 'https://schema.org', '@graph': [bc, cp].concat(faq && faq.length ? [FAQ_LD(faq)] : []) });
}
/* Registered standalone pages a category hub lists: its own primary ones first, then those that name it as a secondary home. The Scientific Calculator already has its own chip on every hub. */
const hubTools = (k) => SITE.pages.filter((t) => t.id !== 'scientific-calculator' && t.primaryCategory === k.slug).concat(SITE.pages.filter((t) => t.id !== 'scientific-calculator' && t.primaryCategory !== k.slug && (t.secondaryCategories || []).indexOf(k.slug) >= 0));
/* Mathematics landing page sections (tools/math_hub.js): one H2 per group and one H3 per tool, each with its one-line purpose. */
const unentH = (t) => t.replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#0?39;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>');
function mathTool(id, href2) {
  if (E.BY_ID[id]) { const c = E.BY_ID[id]; return { title: c.title.replace(/\s*\(.*$/, ''), href: href2(id), why: c.purpose.replace(/\s+/g, ' ').trim() }; }
  const t = SITE.pages.find((x) => x.id === id);
  if (!t) throw new Error('math hub: unknown tool ' + id);
  const f = path.join(__dirname, '..', 'calculators', id, 'index.html');
  if (!fs.existsSync(f)) throw new Error('math hub: no page for ' + id);
  const m = /<meta name="description" content="([^"]*)"/.exec(fs.readFileSync(f, 'utf8'));
  return { title: t.name.replace(/\s*\(.*$/, ''), href: '../' + id + '/', why: m ? unentH(m[1]).replace(/\s+/g, ' ').trim() : '' };
}
function mathSections(MH, href2) {
  return MH.SECTIONS.map((g) => '<h2>' + esc(g.h2) + '</h2>' + g.ids.map((id) => { const t = mathTool(id, href2); return '<h3><a href="' + t.href + '">' + esc(t.title) + '</a></h3>' + (t.why ? '<p>' + esc(t.why) + '</p>' : ''); }).join('')).join('');
}
function mathFormulasFaq(MH) {
  MH.FORMULAS.forEach(([f]) => { if (!fs.existsSync(path.join(__dirname, '..', 'converters', f))) throw new Error('math hub: missing formula page ' + f); });
  return '<h2>Mathematics Formulas and Worked Examples</h2><p class="note">Each reference page states the formulas with their variables and works through examples you can check by hand.</p><p>' + MH.FORMULAS.map(([f, n]) => '<a class="chip" href="../../converters/' + f + '">' + esc(n) + '</a>').join('') + '</p>' +
    '<h2>Frequently Asked Questions</h2>' + MH.FAQ.map(([q, a]) => '<h3>' + esc(q) + '</h3><p>' + esc(a) + '</p>').join('');
}
function buildCategoryHubs(bySlug) {
  const pages = {}, meta = [], seen = {};
  const pageOf = {}; CALC_DATA.forEach((c) => { pageOf[c.calc] = c.slug; });
  const first = (t) => t.replace(/\s+/g, ' ').trim();
  CATS.forEach((k) => {
    if (bySlug[k.slug] || k.slug === 'index') throw new Error(k.slug + ': category slug collides with a calculator page');
    if (seen[k.slug]) throw new Error(k.slug + ': duplicate category slug'); seen[k.slug] = 1;
    const prim = E.CALCS.filter((c) => k.divisions.indexOf(c.division.slice(0, 2)) >= 0);
    k.also.forEach((id) => { if (!E.BY_ID[id]) throw new Error(k.slug + ': unknown also calculator ' + id); if (prim.some((c) => c.id === id)) throw new Error(k.slug + ': ' + id + ' is already a primary calculator here'); });
    const all = prim.concat(k.also.map((id) => E.BY_ID[id]));
    k.start.forEach(([id]) => { if (!all.some((c) => c.id === id)) throw new Error(k.slug + ': where-to-start item ' + id + ' is not listed in this category'); });
    k.related.forEach((r) => { if (!CATS.some((x) => x.slug === r) || r === k.slug) throw new Error(k.slug + ': bad related category ' + r); });
    const MH = k.math ? require('./math_hub.js') : null;
    const h1 = MH ? MH.TITLE_H1 : k.name + ' Calculators';
    if ((h1 + ' | Elecmetric').length > 60) throw new Error(k.slug + ': title too long');
    if (k.desc.length < 50 || k.desc.length > 160) throw new Error(k.slug + ': description length ' + k.desc.length);
    if (prim.length + k.also.length < 3) throw new Error(k.slug + ': a hub needs at least 3 calculators so it is not thin');
    const href2 = (id) => pageOf[id] ? '../' + pageOf[id] + '/' : '../../#' + id;
    const li = (c) => '<li><a href="' + href2(c.id) + '">' + esc(c.title) + '</a>: ' + esc(first(c.purpose)) + (pageOf[c.id] ? ' <a class="chip" href="../../#' + c.id + '">Open in Elecmetric</a>' : '') + '</li>';
    const divs = []; prim.forEach((c) => { const n = c.division.replace(/^\d+ /, ''); let g = divs.find((x) => x[0] === n); if (!g) divs.push(g = [n, []]); g[1].push(c); });
    const nv = all.filter((c) => (VEC[c.id] || 0) > 0).length, tv = all.reduce((a, c) => a + (VEC[c.id] || 0), 0);
    const verify = 'Cross-check: ' + (nv === all.length ? 'all ' + all.length : nv + ' of ' + all.length) + ' calculators listed here are compared with ' + tv.toLocaleString('en-US') + ' reference calculations written separately from the engine. This confirms the arithmetic and selection rules. It does not confirm that a standard table or convention matches your standard or manufacturer data.';
    const ci = CATS.indexOf(k);
    const mk = (c, di, hint) => DH.card({ k: 'd' + di, s: [c.title, c.id.replace(/-/g, ' '), first(c.purpose), hint, k.name].join(' '), h: DH.hue(ci) + di * 23, badge: DH.ini(c.title), href: href2(c.id), title: c.title, sub: first(c.purpose), hint, app: pageOf[c.id] ? '../../#' + c.id : '' });
    const cards = divs.map(([n, cs], di) => cs.map((c) => mk(c, di, n)).join('')).join('');
    const alsoCards = k.also.map((id) => mk(E.BY_ID[id], divs.length, 'Also useful here: ' + E.BY_ID[id].division.replace(/^\d+ /, ''))).join('') +
      (k.tools || []).map(([h, t, why]) => DH.card({ k: 'd' + divs.length, s: t + ' ' + why + ' ' + k.name, h: DH.hue(ci) + 11, badge: DH.ini(t), href: '../../' + h, title: t, sub: why + '.', hint: 'Also useful here' })).join('');
    const tabs = [['all', 'All']].concat(divs.map(([n], di) => ['d' + di, n]));
    const verified = E.CALCS.filter((c) => (VEC[c.id] || 0) > 0).length;
    const body = HEADC + '<main class="w dh"><p class="dh-crumb"><a href="../">All engineering calculators</a> &rsaquo; ' + esc(k.name) + '</p><h1>' + esc(h1) + '</h1><p class="lede">' + esc(k.desc) + '</p>' +
      '<ul class="dh-stats"><li><b>' + all.length + '</b> calculator' + (all.length === 1 ? '' : 's') + '</li><li><b>' + nv + ' of ' + all.length + '</b> with independent reference values</li><li>Formula, worked steps and limits on every page</li></ul>' +
      '<nav class="dh-sw" aria-label="Engineering disciplines">' + CATS.map((x) => '<a href="../' + x.slug + '/"' + (x === k ? ' aria-current="page"' : '') + '>' + esc(x.name) + '</a>').join('') + '</nav>' +
      '<div class="dh-pop"><h2>' + (MH ? 'Popular Mathematics Calculators' : 'Where to start') + '</h2>' + k.start.map(([id, why]) => '<a class="chip" title="' + esc(why) + '" href="' + href2(id) + '">' + esc(E.BY_ID[id].title) + '</a>').join('') + '</div>' +
      (MH ? mathSections(MH, href2) : '') +
      '<h2>' + (prim.length === 1 ? 'The calculator in this category' : 'All ' + prim.length + ' calculators in this category') + '</h2>' +
      (prim.length > 6 ? DH.finder('Search ' + k.name.toLowerCase() + ' calculators', 'Search this category', tabs) : '') + '<div class="dh-g">' + cards + '</div>' +
      ((k.also.length || (k.tools || []).length) ? '<h2>Also useful here</h2><p class="note">These sit in other categories but apply to the same work.</p><div class="dh-g">' + alsoCards + '</div>' : '') +
      '<h2>How these calculators work together</h2><p class="lede">' + esc(k.intro) + '</p>' +
      '<h2>What these calculators do not cover</h2><div class="card"><p style="margin:0">' + esc(k.limits) + '</p></div><p class="note">' + esc(verify) + '</p>' +
      (hubTools(k).length ? '<h2>Standalone calculators and converters</h2><p class="note">Tools with their own page that belong in this category: ' + (k.slug === 'engineering-mathematics' ? 'the arithmetic, fraction, percentage, error and statistics tools sit here, and the digital-code tools are listed where they also apply.' : 'registered in the site page register with this category as primary or as a genuine secondary home.') + '</p><p>' + hubTools(k).map((t) => '<a class="chip" href="../' + t.id + '/">' + esc(t.name) + '</a>').join('') + '</p>' : '') +
      (MH ? mathFormulasFaq(MH) : '') +
      '<h2>Related categories</h2><div class="dh-g dh-cat">' + k.related.map((r) => { const x = CATS.find((y) => y.slug === r); return DH.card({ k: 'x', s: x.name, h: DH.hue(CATS.indexOf(x)), badge: DH.ini(x.name), href: '../' + r + '/', title: x.name, sub: x.desc, hint: x.divisions.length ? '' : '' }); }).join('') + '</div>' +
      '<p style="margin-top:14px"><a class="chip" href="../scientific-calculator/">Scientific Calculator</a><a class="chip" href="../">Calculators</a><a class="chip" href="../all-tools/">Search all tools</a><a class="chip" href="../../converters/index.html">Conversion Centre</a></p></main>' + FOOTC('../../');
    pages[k.slug] = page(k.slug, h1, k.desc, body, catLd(h1, k.slug, k.desc, all, MH && MH.FAQ) + DH.STYLE, prim.length > 6 ? DH.filterJs : '', { url: BASE ? calcUrl(k.slug) : '', prefix: '../../' });
    meta.push({ slug: k.slug, name: k.name, title: h1 + ' | Elecmetric', desc: k.desc, count: all.length, primary: prim.length, vectors: tv });
  });
  return { pages, meta };
}

/* Practice 2: explanation blocks shared by every calculator page (hand-written and generated). All text comes from the registry entry. */
const REFS = require('./calc_refs.js');
function allowedText(s) {
  if (s.type === 'enum') return (s.options || []).map((o) => s.labels[o]).join('; ');
  const u = s.unit ? ' ' + s.unit : '', parts = [];
  if (s.min != null) parts.push(s.exMin ? 'greater than ' + E.fmt(s.min, 6) + u : E.fmt(s.min, 6) + u + ' or more');
  if (s.max != null) parts.push('up to ' + E.fmt(s.max, 6) + u);
  return (parts.join(', ') || 'any number') + (s.optional ? '; may be left blank' : '');
}
function variablesBlock(def, hide) {
  const clean = (t) => t.replace(/ \(used when[^)]*\)/, '');
  const ins = def.inputs.filter((s) => !(hide && hide.indexOf(s.key) >= 0)).map((s) => [esc(clean(s.label)), esc(s.type === 'enum' ? '(choice)' : s.unit || '(number)'), esc(allowedText(s)), esc(s.hint || '')]);
  const outs = def.outputs.map((o) => [esc(clean(o.label)), esc(o.unit || '(number)'), esc('Shown to ' + o.prec + ' decimal place' + (o.prec === 1 ? '' : 's')), '']);
  const row = (r) => '<tr>' + r.map((x) => '<td>' + x + '</td>').join('') + '</tr>';
  const tbl = (cap, rows) => '<div class="tw" tabindex="0" role="region" aria-label="Scrollable table: ' + cap + '"><table><thead><tr><th>' + cap + '</th><th>Unit</th><th>Allowed or shown</th><th>Note</th></tr></thead><tbody>' + rows.map(row).join('') + '</tbody></table></div>';
  return '<h2>Inputs and results</h2>' + tbl('Input', ins) + tbl('Result', outs);
}
const methodBlock = () => '<h2>How it is calculated</h2><p>Each input is converted to the base unit of its quantity, the formula above is applied in the order shown in the worked example, and each result is shown in the unit you choose. Results are held at full precision and rounded only for display, except where a step selects a standard size, as the worked example shows. A value outside its allowed range is refused with a message instead of giving a result.</p>';
function refsBlock(def) {
  const k = catOfDef(def), own = CALC_DATA.find((x) => x.calc === def.id), r = (own && require('./calc_refs_by_page.js')[own.slug]) || REFS[k.slug];
  if (!r) throw new Error(k.slug + ': no entry in tools/calc_refs.js');
  return '<h2>Standards and further reading</h2>' + (r.refs.length ? '<ul>' + r.refs.map((x) => '<li>' + esc(x) + '</li>').join('') + '</ul>' : '') + '<p class="note">' + esc(r.note) + (r.refs.length ? ' These are named as background reading. Elecmetric does not embed clause text or rating tables, and the reviewer record for this calculator is separate from this list.' : '') + '</p>';
}

/* Practice 3: related-calculator navigation. The link graph is decided in tools/calc_related.js; this turns it into HTML.
   A related calculator is linked to its own page, or to its conversion page when that page serves the search intent (28 calculators),
   and only as a last resort to the app. */
const RELATED = require('./calc_related.js');
const REL_GRAPH = RELATED.buildRelated(E, CALC_HAND, (d) => catOfDef(d).slug, CATS, CALC_DATA.map((c) => c.calc));
function relatedTarget(id, fromCalcPage) {
  const own = CALC_DATA.find((x) => x.calc === id), def = E.BY_ID[id];
  const blurb = (def.purpose || '').trim().replace(/\s+/g, ' ');
  const first = (blurb.split(/(?<=[a-z0-9)])\.\s/)[0] || blurb).replace(/\.$/, '');
  const short = first.length > 110 ? first.slice(0, 110).replace(/[ ,;:(]+[^ ]*$/, '') + '…' : first;
  if (own) return { href: (fromCalcPage ? '../' : '../calculators/') + own.slug + '/', name: own.name, blurb: short };
  const cv = INTENTS.find((n) => n.calc === id && n.kind !== 'unit');
  if (cv) return { href: (fromCalcPage ? '../../pages/' : '') + cv.slug + '.html', name: titleOf(cv.slug), blurb: short, conv: true };
  return { href: (fromCalcPage ? '../../' : '../') + '#' + id, name: def.title + ' in Elecmetric', blurb: short, app: true };
}
const REL_GROUPS = [['Next steps', ['next', 'hand']], ['Usually done before this', ['back']], ['Also related', ['recip', 'division', 'category', 'sibling', 'any']]];
/* A standalone tool (tools/site_pages.json) can ask to be offered from named calculator pages (`inboundFrom`). Those links are part of the page's limit, not on top of it:
   the page keeps its strongest engine relationships and gives up the weakest ones, so the section never exceeds RELATED.MAX. At most MAX - MIN such links per page. */
const STANDALONE_OFFERS = {};
SITE.pages.forEach((t) => (t.inboundFrom || []).forEach((s) => { (STANDALONE_OFFERS[s] = STANDALONE_OFFERS[s] || []).push(t); }));
Object.keys(STANDALONE_OFFERS).forEach((s) => { if (STANDALONE_OFFERS[s].length > RELATED.MAX - RELATED.MIN) throw new Error(s + ': offers ' + STANDALONE_OFFERS[s].length + ' standalone tools; at most ' + (RELATED.MAX - RELATED.MIN) + ' fit under the related-link limit'); });
function relatedBlock(def, c) {
  const offers = (c && STANDALONE_OFFERS[c.slug]) || [], list = REL_GRAPH[def.id].slice(0, RELATED.limitOf(def.id) - offers.length), seen = new Set(), out = ['<h2>Related calculators</h2>'];
  REL_GROUPS.forEach(([head, kinds]) => {
    const rows = list.filter((e) => kinds.indexOf(e.kind) >= 0);
    const extra = head === 'Also related' ? offers : [];
    if (!rows.length && !extra.length) return;
    out.push('<p><strong>' + head + '</strong></p><ul>' + rows.map((e) => {
      const t = relatedTarget(e.id, true);
      return '<li><a href="' + t.href + '">' + esc(t.name) + '</a>' + (t.blurb ? ': ' + esc(t.blurb) : '') + '</li>';
    }).concat(extra.map((t) => '<li><a href="../' + t.id + '/">' + esc(t.name) + '</a>: ' + esc(standaloneBlurb(t)) + '</li>')).join('') + '</ul>');
  });
  return out.join('');
}
/* One short line for a standalone tool offered from a calculator page: its own page's meta description, first sentence. */
function standaloneBlurb(t) {
  const f = path.join(__dirname, '..', 'calculators', t.id, 'index.html'), h = fs.existsSync(f) ? fs.readFileSync(f, 'utf8') : '', m = /<meta name="description" content="([^"]*)"/.exec(h);
  const d = (m ? m[1] : t.name).replace(/&amp;/g, '&').replace(/&#0?39;/g, "'").replace(/\s+/g, ' ').trim(), first = (d.split(/(?<=[a-z0-9)])\.\s/)[0] || d).replace(/\.$/, '');
  return first.length > 110 ? first.slice(0, 110).replace(/[ ,;:(]+[^ ]*$/, '') + '…' : first;
}
const nextCalcs = (n) => (n.kind === 'unit' || n.kind === 'awg' ? [] : (REL_GRAPH[n.calc] || []).filter((e) => e.kind === 'next' || e.kind === 'hand').slice(0, 4));

/* Practice 5: formula guides and converters. Which guides belong to which calculator is decided in tools/calc_articles.js (checked when it loads). */
const GUIDES = require('./calc_articles.js').guideInfo(E, require('./reference_articles.js').articles({ esc, table }));
function guideItems(slugs, prefix) {
  return slugs.map((g) => {
    const i = GUIDES.info(g), first = (i.blurb.split(/(?<=[a-z0-9)])\.\s/)[0] || i.blurb).replace(/\.$/, '');
    const cut = first.lastIndexOf(', ', 120), short = first.length <= 120 ? first : (cut > 50 ? first.slice(0, cut) : first.slice(0, 120).replace(/[ ,;:(]+[^ ]*$/, '') + '…');
    return { href: prefix + g + '.html', title: i.title, blurb: short };
  });
}
const guidesBlock = (slugs) => slugs.length ? '<section id="guides"><h2>Formula guides and reference</h2><p class="note">Longer explanations with worked examples and tables, written for the same topic.</p><ul>' + guideItems(slugs, '../../converters/').map((g) => '<li><a href="' + g.href + '">' + esc(g.title) + '</a>: ' + esc(g.blurb) + '</li>').join('') + '</ul></section>' : '';
const guidesRow = (slugs) => slugs.length ? 'Formula guides: ' + guideItems(slugs, '../converters/').map((g) => '<a class="chip" href="' + g.href + '">' + esc(g.title) + '</a>').join('') + '<br>' : '';
/* Practice 4: simple presentation. The calculator and its result come first; reference sections that most visitors skim past are folded
   into closed <details> blocks (their text stays in the HTML for search, and they open for print and when linked to). */
const det = (html, id) => html.replace(/^<h2>(.*?)<\/h2>/, (m, t) => '<details class="more" id="' + id + '"><summary><h2>' + t + '</h2></summary>') + '</details>';
function buildCalcPages() {
  const pages = {}, meta = [], forms = {}, faqs = {}, bySlug = {};
  CALC_DATA.forEach((c) => { bySlug[c.slug] = c; });
  const link = (s) => '<a class="chip" href="../' + s + '/">' + esc(bySlug[s].name) + '</a>';
  CALC_DATA.forEach((c) => {
    const def = E.BY_ID[c.calc]; if (!def) throw new Error(c.slug + ': unknown calculator ' + c.calc);
    c.pages.forEach((s) => { if (!bySlug[s]) throw new Error(c.slug + ': related page ' + s + ' does not exist'); });
    c.app.forEach((id) => { if (!E.BY_ID[id] && id !== 'feeder-designer') throw new Error(c.slug + ': related app calculator ' + id + ' does not exist'); });
    const h1 = /Calculator$/.test(c.name) ? c.name : c.name + ' Calculator';
    if (c.desc.length < 50 || c.desc.length > 160) throw new Error(c.slug + ': description length ' + c.desc.length);
    if ((h1 + ' | Elecmetric').length > 60) throw new Error(c.slug + ': title too long');
    const raw = merged(def, c.raw || {}), r = run(def, raw, c.slug);
    const heads = c.head.map(([k, u]) => outVal(r, k, u, c.slug)), labels = c.head.map(([k, u]) => r.outputs.find((x) => x.key === k).label);
    const sum = inputRows(def, raw, c.hide).slice(0, 4).map((x) => (/^[A-Z][a-z]/.test(x[0]) ? x[0].charAt(0).toLowerCase() + x[0].slice(1) : x[0]) + ' ' + x[1]).join(', ').replace(/^./, (ch) => ch.toUpperCase());
    const answer = '<div class="card ans"><div>' + esc(sum) + ' gives</div><div class="big">' + heads.map((h, i) => esc((heads.length > 1 ? labels[i].split(' (')[0] + ': ' : '') + h.text + (/%/.test(labels[i]) ? '%' : '')).replace(/^/, '')).join(' · ') + '</div></div>';
    const [vk, vu, vals] = c.vary, spec = def.inputs.find((x) => x.key === vk);
    const rows = vals.map((v) => { const rr = run(def, Object.assign({}, raw, { [vk]: [v, vu] }), c.slug); return [E.fmt(v, 6)].concat(c.head.map(([k, u]) => outVal(rr, k, u, c.slug).num)); });
    const form = formFor({ slug: c.slug, head: c.head, hide: c.hide, formHide: c.formHide, formOpts: c.formOpts }, def, raw); forms[c.slug] = form.cfg;
    const n = VEC[def.id] || 0;
    const verify = n ? 'Cross-check: ' + n + ' reference cases, calculated from textbook formulas coded separately from the engine by the same author, agree with this calculator. The same author wrote both implementations, so this is a software cross-check rather than a review by a different engineer.' : 'Cross-check: not yet. This calculator is covered by the built-in tests only, so its results have not been compared with separately coded reference values.';
    const faq = [['What do I need to enter?', 'Enter ' + form.cfg.fields.map((f) => f.label.charAt(0).toLowerCase() + f.label.slice(1)).join(', ').replace(/, ([^,]*)$/, ' and $1') + '. Change the unit of a value with its selector and the result stays the same.']].concat(c.faq, [['How accurate are the results?', 'Every figure comes from the same tested engine as the Elecmetric calculators and is meant for estimating. ' + verify.replace('Cross-check: ', '') + ' Check design values against the standard and the equipment data you work to.']]); faqs[c.slug] = faq;
    const vreg = REGISTER.reg[def.id];
    const body = HEADC + '<main class="w calc"><h1>' + esc(h1) + '</h1><p class="lede">' + esc(c.desc) + '</p><a class="calc-vb" href="#verification">' + esc(vreg.label) + (n ? ', ' + n + ' reference cases' : ', built-in tests only') + '</a>' + formBlock(form) + answer.replace('<div class="card ans">', '<div id="static-ans" class="card ans">') +
      '<section class="calc-limit"><h2>Limits of this calculator</h2><p>' + esc(c.caveat) + '</p></section>' +
      '<div class="calc-act"><a class="btn" href="' + appLink(def, raw, '../../') + '">Open in the calculator with these values</a><p class="note" id="results-note"><strong>Estimate only.</strong> Not engineering or safety advice. Check the result against the applicable standard and the equipment data, and have a competent engineer review it before it is relied on. <a href="../../terms.html">Terms of use</a>.</p></div>' +
      '<div class="cref"><nav class="jump" aria-label="On this page"><a class="chip" href="#about">About</a><a class="chip" href="#verification">Verification</a><a class="chip" href="#formula">Formula</a><a class="chip" href="#example">Worked example</a><a class="chip" href="#inputs">Inputs and results</a><a class="chip" href="#faq">FAQ</a><a class="chip" href="#related">Related</a>' + (GUIDES.forCalc(def.id).length ? '<a class="chip" href="#guides">Guides</a>' : '') + '</nav>' +
      '<section id="about"><h2>About this calculator</h2><p>' + esc(c.intro) + '</p></section>' +
      verifBlock(def).replace(/^<section id="verification"><h2>(.*?)<\/h2>/, (m, t) => '<details class="more" id="verification"><summary><h2>' + t + '</h2></summary><p class="note">' + esc(verify) + '</p>').replace(/<\/section>$/, '</details>') +
      '<section id="formula">' + '<h2>Formula</h2><div class="f">' + esc(def.formula) + '</div>' + '</section>' +
      '<section id="example">' + '<h2>Worked example</h2>' + table(['Input', 'Value'], inputRows(def, raw, c.hide)) + '<ol class="steps">' + r.steps.map((x) => '<li>' + esc(x) + '</li>').join('') + '</ol>' + '</section>' +
      '<h2>Assumptions</h2><ul>' + (def.assumptions || []).map((a) => '<li>' + esc(a) + '</li>').join('') + '</ul>' + (def.notes ? '<p class="note">' + esc(def.notes) + '</p>' : '') +
      det(variablesBlock(def, c.hide), 'inputs') + det(methodBlock(), 'method') + det('<h2>' + (c.auto ? 'How the result changes with ' + esc(spec.label.replace(/ \(used when[^)]*\)/, '').toLowerCase()) : 'Typical values') + '</h2>' + table([spec.label + (vu ? ' (' + vu + ')' : '')].concat(labels.map((l, i) => l.split(' (')[0] + (c.head[i][1] ? ' (' + c.head[i][1] + ')' : ''))), rows) + '<p class="note">Other inputs are the same as in the worked example above.</p>', 'typical') + det(refsBlock(def), 'standards') +
      '<section id="faq">' + faqHtml(faq) + '</section>' +
      '<section id="related">' + relatedBlock(def, c) + '</section>' + guidesBlock(GUIDES.forCalc(def.id)) + '<p>' + '<a class=\"chip\" href=\"../' + catOfDef(def).slug + '/\">More ' + esc(catOfDef(def).name) + ' calculators</a>' + '<a class=\"chip\" href=\"../\">Calculators</a><a class=\"chip\" href=\"../../#' + def.id + '\">' + esc(def.title) + ' in Elecmetric</a></p></div></main>' + FOOTC('../../');
    pages[c.slug] = page(c.slug, h1, c.desc, body, calcLd(h1, c.slug, c.desc, faq), formScript(form.cfg, '../../'), { url: BASE ? calcUrl(c.slug) : '', prefix: '../../' });
    meta.push({ slug: c.slug, title: h1 + ' | Elecmetric', desc: c.desc, calc: def.id, group: c.group, vectors: n });
  });
  /* ---------- Issue 8: category hubs (/calculators/<category>/) ---------- */
  /* The Scientific Calculator is a standalone tool, not a registry calculator: its own engine (tools/scicalc_engine.js) and tests (tests/scicalc_vectors.json). */
  const sci = require('./scicalc_page.js').build({ page, esc, table, faqHtml, calcLd, HEADC, FOOTC, calcUrl, BASE });
  pages[sci.slug] = withRelated(sci.slug, sci.html);
  /* The Basic Calculator is a second standalone tool on the same engine (tools/basiccalc_page.js, tools/basiccalc_client.js). */
  const basic = require('./basiccalc_page.js').build({ page, esc, table, faqHtml, calcLd, HEADC, FOOTC, calcUrl, BASE });
  pages[basic.slug] = withRelated(basic.slug, basic.html);
  /* Standalone digital-logic and code tools (Modes 03, 06, 09), built by their own scripts. */
  STANDALONE_SLUGS.forEach((s) => { pages[s] = standalonePage(s); });
  const cats = buildCategoryHubs(bySlug), catMeta = cats.meta;
  Object.keys(cats.pages).forEach((k) => { pages[k] = cats.pages[k]; });
  const groups = []; CALC_DATA.forEach((c) => { let g = groups.find((x) => x[0] === c.group); if (!g) groups.push(g = [c.group, []]); g[1].push(c.slug); });
  const hubDesc = 'Engineering calculators for motors, transformers, cables, short circuit, earthing, generators, solar PV, batteries and airfield lighting.';
  const byCat = {}; CATS.forEach((k) => { byCat[k.slug] = []; });
  CALC_DATA.forEach((c) => { const d = E.BY_ID[c.calc]; if (d && bySlug[c.slug]) byCat[catOfDef(d).slug].push(c); });
  const pickData = CATS.map((k) => ({ s: k.slug, n: k.name, c: byCat[k.slug].map((c) => [c.slug, bySlug[c.slug].name]) })).filter((x) => x.c.length);
  const MOSTC = ['cable-size-vd', 'breaker-size', 'motor-current', 'transformer-sizing', 'fault-current', 'earth-rod-resistance', 'pf-correction-kvar', 'maximum-demand', 'generator-kva', 'battery-bank-size', 'pv-string-size', 'cable-derating'].map((id) => CALC_DATA.find((c) => c.calc === id)).filter(Boolean);
  const oneLine = (t) => (t || '').replace(/\s+/g, ' ').trim();
  const secHtml = CATS.map((k, ci) => byCat[k.slug].length ? '<section class="dh-sec" data-k="' + k.slug + '"><h2><a href="' + k.slug + '/">' + esc(k.name) + '</a> <small>(' + byCat[k.slug].length + ')</small></h2><p>' + byCat[k.slug].map((c) => '<a class="chip" data-s="' + esc((bySlug[c.slug].name + ' ' + c.slug.replace(/-/g, ' ') + ' ' + k.name).toLowerCase()) + '" href="' + c.slug + '/">' + esc(bySlug[c.slug].name) + '</a>').join('') + '</p></section>' : '').join('');
  const hubTabs = [['all', 'All']].concat(CATS.filter((k) => byCat[k.slug].length).map((k) => [k.slug, k.name]));
  const hub = HEADH + '<main class="w dh"><h1>Electrical engineering calculators</h1><p class="lede">' + esc(hubDesc) + ' Each page states what the calculator does not cover, and whether independent reference values back it.</p>' +
    '<p class="note">Formulas, worked examples and limits are on each calculator\'s page. For unit changes use the <a href="../converters/index.html">Conversion Centre</a>; for quick amps, kW and Ohm\'s law formulas see the <a href="../pages/index.html">electrical conversions</a>.</p>' +
    '<h2>Pick a calculator</h2>' + DH.picker +
    '<h2>Most used</h2><div class="dh-most">' + MOSTC.map((c) => '<a class="dh-m" href="' + c.slug + '/"><b>' + esc(bySlug[c.slug].name) + '</b><small>' + esc(oneLine(E.BY_ID[c.calc].purpose)) + '</small><em>' + esc(catOfDef(E.BY_ID[c.calc]).name) + '</em></a>').join('') + '</div>' +
    '<h2>All ' + CALC_DATA.length + ' calculators</h2><p class="note">' + CALC_DATA.length + ' calculators have their own page here. ' + COUNTS.via + ' more of the ' + COUNTS.engine + ' engine calculators are reached through the <a href="../pages/index.html">conversion pages</a>, so a discipline page can list more than its share. With ' + COUNTS.standalone + ' standalone tools (maths, number systems, fractions, percentages and decay), that is ' + COUNTS.calculators + ' calculators in <a href="all-tools/">All Tools</a>.</p>' + DH.finder('Search: cable size, motor current, earth resistance, solar, battery…', 'Search engineering calculators', hubTabs) + secHtml +
    '<h2>Browse by engineering discipline</h2><div class="dh-g dh-cat">' + catMeta.map((m, ci) => DH.card({ k: 'x', s: m.name, h: DH.hue(ci), badge: DH.ini(m.name), href: m.slug + '/', title: m.name, sub: m.desc, hint: m.primary + ' calculator' + (m.primary === 1 ? '' : 's') + ' \u2192' })).join('') + '</div>' +
    '<h2>More tools</h2><p><a class="chip" href="all-tools/">All Tools</a><a class="chip" href="../technical-library/">Technical Library</a><a class="chip" href="../converters/index.html">Conversion Centre</a><a class="chip" href="../pages/index.html">Electrical conversions</a><a class="chip" href="basic-calculator/">Basic Calculator</a><a class="chip" href="scientific-calculator/">Scientific Calculator</a>' + STANDALONE_TOOLS.map((t) => '<a class="chip" href="' + t[0] + '/">' + esc(t[1]) + '</a>').join('') + '<a class="chip" href="../">All calculators in Elecmetric</a></p></main>' + FOOTC('../');
  pages['index'] = page('index', 'Electrical engineering calculators', hubDesc, hub, calcLd('Electrical engineering calculators', 'index', '') + DH.STYLE, DH.pickerJs(pickData) + DH.filterJs, { url: BASE ? calcUrl('index') : '', prefix: '../' });
  /* Redirect pages at the old addresses of calculators whose page moved to the URL the CEO note asks for (SLUG_OVERRIDES). They are noindex, point at the
     new page with a canonical link and a meta refresh, and are not in the sitemap. The deploy guard recognises them by the data-redirect marker. */
  const redirects = {};
  const SO = require('./calc_pages_auto.js').SLUG_OVERRIDES;
  /* The note's /appliance-energy-consumption/ address has no calculator of its own: the energy in kWh is a result of the Electricity Cost page, so the address leads there. */
  const TARGET = Object.assign({}, SO, { 'appliance-energy-consumption': 'electricity-cost' });
  /* v1.99.78: the two simple calculators whose engine definitions were retired. Their old addresses lead to the newer standalone pages, which are not in CALC_DATA, so the name is given here. */
  const RETIRED_NAMES = { 'percent-error-calculator': 'Percent Error', 'fraction-arithmetic': 'Fraction Arithmetic', 'binary-arithmetic-calculator': 'Binary Arithmetic', 'pythagorean-theorem-calculator': 'Pythagorean Theorem', 'standard-deviation-calculator': 'Standard Deviation', 'mean-median-mode-range-calculator': 'Mean, Median, Mode and Range' };
  Object.assign(TARGET, { 'percentage-error': 'percent-error-calculator', 'fraction-calculator': 'fraction-arithmetic', 'binary-logic-calculator': 'binary-arithmetic-calculator', 'pythagorean-theorem': 'pythagorean-theorem-calculator', 'standard-deviation': 'standard-deviation-calculator', 'mean-median-mode': 'mean-median-mode-range-calculator' });
  Object.keys(TARGET).forEach((id) => {
    const to = calcUrl(TARGET[id]), rel = '../' + TARGET[id] + '/', nm = (CALC_DATA.find((c) => c.slug === TARGET[id]) || {}).name || RETIRED_NAMES[TARGET[id]] || TARGET[id];
    redirects[id] = '<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">' + CSP_META + GTM_HEAD + '<title>' + esc(nm) + ' moved | Elecmetric</title><meta name="robots" content="noindex"><meta name="description" content="This calculator has moved to ' + esc(rel) + '."><link rel="canonical" href="' + (BASE ? to : rel) + '"><meta http-equiv="refresh" content="0; url=' + rel + '" data-redirect="' + TARGET[id] + '"></head><body><p>This calculator has moved: <a href="' + rel + '">' + esc(nm) + ' Calculator</a>.</p></body></html>\n';
  });
  return { pages, meta, redirects, forms, faqs, groups, cats: catMeta, sci: { slug: sci.slug, name: sci.name, title: sci.title, desc: sci.desc }, basic: { slug: basic.slug, name: basic.name, title: basic.title, desc: basic.desc, defaultText: basic.defaultText } };
}

/* build({ base }) : base '' gives the committed, deploy-independent output; the default is the BASE_URL environment variable. */
function build(opts) {
  BASE = normBase(opts && 'base' in opts ? opts.base : process.env.BASE_URL);
  const pages = {}, meta = [], forms = {}, faqs = {};
  const bySlug = {}; INTENTS.forEach((n) => { bySlug[n.slug] = n; });
  /* Up to four sibling conversions that share a quantity (the same from or to unit, or the same calculator), so no page depends on one or two inbound links. Fixed order, so the output is deterministic. */
  const sibs = (n, rev) => {
    const tok = n.slug.indexOf('-to-') > 0 ? n.slug.split('-to-') : [], at = INTENTS.indexOf(n), cand = [];
    /* Walk the list in a circle starting after this page, so inbound links are spread evenly instead of piling onto the first few entries. */
    for (let i = 1; i < INTENTS.length; i++) {
      const o = INTENTS[(at + i) % INTENTS.length], ot = o.slug.indexOf('-to-') > 0 ? o.slug.split('-to-') : [];
      if (o.slug === n.slug || (rev && o.slug === rev.slug) || o.kind === 'awg') continue;
      if (tok.some((t) => ot.indexOf(t) >= 0) || o.calc === n.calc) cand.push(o.slug);
    }
    return cand.slice(0, 4).concat((EXTRA_SIBS[n.slug] || []).filter((x) => cand.slice(0, 4).indexOf(x) < 0));
  };
  const linkTo = (s) => '<a class="chip" href="' + s + '.html">' + esc(titleOf(s)) + '</a>';
  INTENTS.forEach((n) => {
    const def = E.BY_ID[n.calc]; if (!def) throw new Error(n.slug + ': unknown calculator ' + n.calc);
    const h1 = titleOf(n.slug) + ' Calculator', isTo = n.slug.indexOf('-to-') > 0;
    let formRaw, formDef, body = '', desc, openHref, formula = def.formula, steps = [], answer = '', exTable = '', varyTable = '', varyNote = '';
    if (n.kind === 'unit') {
      const f = E.UNITS[n.dim].units, a = n.fromU, b = n.toU, conv = (v) => v * f[a] / f[b];
      const val = n.val, res = E.fmt(conv(val), 6) + ' ' + b;
      formula = '1 kVA = 1,000 VA     VA = kVA × 1,000     kVA = VA / 1,000';
      steps = [E.fmt(val, 6) + ' ' + a + ' × ' + E.fmt(f[a] / f[b], 6) + ' = ' + res];
      answer = '<div class="card ans"><div>' + esc(E.fmt(val, 6) + ' ' + a) + ' =</div><div class="big">' + esc(res) + '</div></div>';
      varyTable = table([a, b], n.vals.map((v) => [E.fmt(v, 6), E.fmt(conv(v), 6)]));
      openHref = '../#' + n.calc + '?S=' + n.val + ':' + a;
      desc = 'Convert ' + a + ' to ' + b + ' with the exact factor, a worked example and a table of common values. Apparent power only: this is not a kW conversion.';
      n._assump = ['Both units measure apparent power, so no voltage or power factor is needed', 'To get real power in kW, use the kVA to kW calculator, which needs a power factor'];
    } else if (n.kind === 'awg') {
      const w = E.BY_ID['wire-gauge-conversion'], raw = merged(w, { n: 10 }), r = run(w, raw, n.slug); formRaw = raw; formDef = w;
      const d = outVal(r, 'd', 'mm', n.slug), ar = outVal(r, 'A', 'mm²', n.slug);
      steps = r.steps; formula = w.formula;
      answer = '<div class="card ans"><div>AWG 10 has</div><div class="big">' + esc(d.text) + ' · ' + esc(ar.text) + '</div></div>';
      const ch = E.awgChart();
      varyTable = table(['AWG', 'Diameter (mm)', 'Diameter (in)', 'Area (mm²)', 'kcmil', 'Copper Ω/km'], ch.map((c) => [c.label, E.fmt(c.dMm, 4), E.fmt(c.dIn, 4), E.fmt(c.AMm2, 4), E.fmt(c.kcmil, 3), E.fmt(c.ohmPerKm, 4)]), ch.findIndex((c) => c.n === 10));
      varyNote = 'The full chart runs from AWG 0000 to 40. Open the chart in Elecmetric to look up the nearest AWG for a size in mm².';
      openHref = '../#awg-chart';
      desc = 'AWG wire gauge chart from 0000 to 40: diameter in mm and inches, area in mm² and kcmil, and copper resistance per km, with the formula.';
      n._assump = w.assumptions;
    } else {
      const raw = merged(def, n.raw), r = run(def, raw, n.slug); formRaw = raw; formDef = def;
      const heads = n.head.map(([k, u]) => outVal(r, k, u, n.slug)), labels = n.head.map(([k, u]) => r.outputs.find((x) => x.key === k).label + (u ? ' (' + u + ')' : ''));
      steps = r.steps; openHref = appLink(def, raw);
      answer = '<div class="card ans"><div>' + esc(inputRows(def, raw, n.hide).filter((x) => !/^Voltage type|^Conductor size given/.test(x[0])).slice(0, 4).map((x) => (/^[A-Z][a-z]/.test(x[0]) ? x[0].charAt(0).toLowerCase() + x[0].slice(1) : x[0]) + ' ' + x[1].replace(/ \(1 e.*$/, '')).join(', ').replace(/^./, (c) => c.toUpperCase())) + ' gives</div><div class="big">' + heads.map((h, i) => esc(heads.length > 1 ? labels[i].split(' (')[0] + ': ' + h.text + (/degrees/.test(labels[i]) ? '°' : '') + (/%/.test(labels[i]) ? '%' : '') : h.text)).join(' · ') + '</div></div>';
      exTable = table(['Input', 'Value'], inputRows(def, raw, n.hide));
      const [vk, vu, vals] = n.vary, spec = def.inputs.find((s) => s.key === vk), vl = spec.label + unitTxt(vu && ' (' + vu + ')');
      const rows = vals.map((v) => { const rr = run(def, Object.assign({}, raw, { [vk]: [v, vu] }), n.slug); return [E.fmt(v, 6)].concat(n.head.map(([k, u]) => outVal(rr, k, u, n.slug).num)); });
      varyTable = table([spec.label + (vu ? ' (' + vu + ')' : '')].concat(labels), rows);
      varyNote = 'Other inputs are the same as in the worked example above.';
      const fromTo = isTo ? n.slug.split('-to-').map((p) => NAME[p]) : null;
      desc = DESCS[n.slug] || (fromTo ? 'Convert ' + fromTo[0] + ' to ' + fromTo[1] + ' with the formula, a worked example and a table of typical values.' : def.purpose) + (DESCS[n.slug] ? '' : ' Working shown step by step.');
      n._assump = def.assumptions;
    }
    if (desc.length > 160) throw new Error(n.slug + ': description too long (' + desc.length + ')');
    const rev = n.rev ? bySlug[n.rev] : null;
    const form = formFor(n, formDef, formRaw); forms[n.slug] = form.cfg;
    const faq = faqFor(n, def, { title: titleOf(n.slug), formula, plain: plainOf(answer), fields: form.cfg.fields }); faqs[n.slug] = faq;
    body = HEAD('../') + '<main class="w"><h1>' + esc(h1) + '</h1><p class="lede">' + esc(desc) + '</p>' + needsNote(n.slug) + formBlock(form) + answer +
      '<p class="note" id="results-note"><strong>Estimate only.</strong> Not engineering or safety advice. Check the result against the applicable standard and the equipment data, and have a competent engineer review it before it is relied on. <a href="../terms.html">Terms of use</a>.</p>' +
      '<p><a class="btn" href="' + openHref + '">Open in the calculator with these values</a></p>' +
      '<h2>Formula</h2><div class="f">' + esc(formula) + '</div>' +
      (n.kind === 'awg' ? '' : '<h2>Worked example</h2>' + (exTable || '') + '<ol class="steps">' + steps.map((s) => '<li>' + esc(s) + '</li>').join('') + '</ol>') +
            '<h2>' + (n.kind === 'awg' ? 'AWG chart' : 'Typical values') + '</h2>' + varyTable + '<p class="note">' + esc(varyNote) + '</p>' + kvaKwChart(n.slug) +
      '<h2>Assumptions</h2><ul>' + (NEEDS[n.slug] ? '<li>' + esc('Needs: ' + NEEDS[n.slug]) + '</li>' : '') + (n._assump || []).map((a) => '<li>' + esc(a) + '</li>').join('') + '</ul>' + (n.kind || !def.notes ? '' : '<p class="note">' + esc(def.notes) + '</p>') + faqHtml(faq) +
      '<h2>Related</h2><p>' + (nextCalcs(n).length ? 'Next steps in a design: ' + nextCalcs(n).map((e) => { const t = relatedTarget(e.id, false); return '<a class=\"chip\" href=\"' + t.href + '\">' + esc(t.name) + '</a>'; }).join('') + '<br>' : '') + (rev ? 'Opposite direction: ' + linkTo(rev.slug) + '<br>' : '') + (sibs(n, rev).length ? 'Also see: ' + sibs(n, rev).map(linkTo).join(' ') + '<br>' : '') + guidesRow(n.kind === 'awg' ? GUIDES.forSlug(n.slug, n.calc) : GUIDES.forSlug(n.slug, n.calc)) + (n.slug === 'electricity-bill' ? 'Cost of one appliance: ' + linkTo('energy-cost') + '<br>' : '') + (n.slug === 'energy-cost' || n.slug === 'energy-consumption' ? 'Whole bill with slabs and tax: ' + linkTo('electricity-bill') + '<br>' : '') + (n.slug === 'energy-cost' ? 'The four steps of electricity cost (one appliance, a list of appliances, a bill from meter readings, replacement savings): <a class=\"chip\" href=\"../calculators/electricity-cost/\">Electricity Cost Calculator</a><br>' : '') + '<a class="chip" href="index.html">All ' + INTENTS.length + ' conversions</a><a class="chip" href="../#' + def.id + '">' + esc(def.title) + ' in Elecmetric</a>' + (n.slug === 'ohms-law' || n.slug === 'watts-volts-amps-ohms' ? '<a class="chip" href="../#ac-ohms-law">AC Ohm\'s law (phasors) in Elecmetric</a>' : '') + '</p></main>' + FOOT('../');
    pages[n.slug + '.html'] = applySeo('pages/' + n.slug, page(n.slug, h1, desc, body, pageLd(h1, n.slug, desc, faq), formScript(form.cfg)));
    const so = SEO_OVERRIDES['pages/' + n.slug] || {}; meta.push({ slug: n.slug, title: so.title || (h1 + ' | Elecmetric'), desc: so.description || desc, calc: def.id, rev: n.rev });
  });
  /* v2 hub: from/to picker, most-used shortcuts, then every conversion in a searchable, filterable grid. All links stay plain HTML. */
  const MOSTI = ['amps-to-kw', 'kw-to-amps', 'kva-to-kw', 'kw-to-kva', 'kva-to-amps', 'amps-to-kva', 'watts-to-amps', 'amps-to-watts', 'hp-to-amps', 'kw-to-kwh', 'volts-to-amps', 'power-factor'].filter((x) => bySlug[x]);
  const GTAB = [['all', 'All'], ['0', 'Current & power'], ['1', 'Voltage'], ['2', 'Energy & cost'], ['3', 'Joules & batteries'], ['4', 'Ohms'], ['5', 'Lighting'], ['6', 'Circuit laws']];
  const GSHORT = ['Current, power and apparent power', 'Voltage', 'Energy and cost', 'Joules, electron-volts and batteries', 'Ohms and resistance', 'Lighting', 'Circuit laws and design'];
  const pairs = {}; INTENTS.forEach((n) => { const m = /^(.+)-to-(.+)$/.exec(n.slug); if (m && NAME[m[1]] && NAME[m[2]]) { (pairs[m[1]] = pairs[m[1]] || []).push(m[2]); } });
  const pairLabels = {}; Object.keys(pairs).forEach((k) => { pairLabels[k] = NAME[k]; pairs[k].forEach((t) => { pairLabels[t] = NAME[t]; }); });
  const hubStyle = '<style>main.w.cc{max-width:1080px}.cc .lede{max-width:70ch}.cc h2{margin-top:28px}' +
    '.ec-pick{display:grid;grid-template-columns:1fr auto 1fr auto;gap:10px;align-items:end;padding:16px;border:1px solid var(--line);border-radius:16px;background:var(--surface);box-shadow:0 1px 3px rgba(5,20,50,.08)}.ec-pick label{display:block;font:600 12px var(--body);letter-spacing:.06em;text-transform:uppercase;color:var(--muted);margin-bottom:4px}.ec-pick select{width:100%;font:16px var(--body);padding:11px 12px;border:1px solid var(--line);border-radius:10px;background:var(--field);color:var(--ink)}.ec-pick .arr{font-size:22px;color:var(--gold);padding-bottom:8px}.ec-pick .btn{padding:12px 20px;font-size:15px;cursor:pointer}.ec-pick-n{margin:8px 0 0;font-size:13px;color:var(--muted);min-height:1.3em}' +
    '.ec-most{display:grid;grid-template-columns:repeat(auto-fill,minmax(200px,1fr));gap:10px;margin-top:10px}.ec-m{display:block;padding:12px 14px;border:1px solid var(--line);border-radius:12px;background:var(--surface);color:var(--ink);text-decoration:none;transition:border-color .15s,transform .15s}.ec-m:hover,.ec-m:focus-visible{border-color:var(--gold);transform:translateY(-1px);outline:none}.ec-m b{display:block;font-size:15px}.ec-m small{color:var(--muted);font-size:12.5px}' +
    '.cc-bar{position:sticky;top:0;z-index:5;background:var(--bg);padding:10px 0 8px}.cc-s{position:relative}.cc-s input{width:100%;font:16px var(--body);padding:13px 16px 13px 44px;border:1px solid var(--line);border-radius:14px;background:var(--surface);color:var(--ink)}.cc-s input:focus{outline:2px solid var(--gold);outline-offset:1px}.cc-s svg{position:absolute;left:15px;top:50%;transform:translateY(-50%);color:var(--muted)}' +
    '.cc-t{display:flex;flex-wrap:wrap;gap:6px;margin-top:10px}.cc-t button{font:600 13px var(--body);padding:6px 13px;border:1px solid var(--line);border-radius:999px;background:var(--surface);color:var(--ink);cursor:pointer}.cc-t button[aria-pressed="true"]{background:var(--navy);color:var(--on-navy);border-color:var(--navy)}.cc-t button:hover{border-color:var(--gold)}.cc-n{font-size:13px;color:var(--muted);margin:8px 0 0}.cc-n:empty{display:none}' +
    '.ec-g{border:1px solid var(--line);border-radius:14px;background:var(--surface);padding:6px 16px 14px;margin-top:12px}.ec-g[hidden]{display:none}.ec-g h2{font-size:15px;margin:12px 0 8px}.ec-g .chip[hidden]{display:none}' +
    '.ec-link{display:grid;grid-template-columns:repeat(auto-fit,minmax(250px,1fr));gap:12px;margin-top:10px}.ec-link a{display:block;padding:14px;border:1px solid var(--line);border-left:4px solid var(--gold);border-radius:12px;background:var(--surface);color:var(--ink);text-decoration:none}.ec-link a:hover{border-color:var(--gold)}.ec-link b{display:block}.ec-link small{color:var(--muted)}' +
    '@media (max-width:640px){.ec-pick{grid-template-columns:minmax(0,1fr)}.ec-pick .arr{display:none}.cc-bar{position:static}.ec-most{grid-template-columns:minmax(0,1fr) minmax(0,1fr)}}</style>';
  const hubJs = '<script>(function(){var P=' + JSON.stringify(pairs).replace(/</g, '\\u003c') + ',L=' + JSON.stringify(pairLabels).replace(/</g, '\\u003c') + ',f=document.getElementById("ec-f"),t=document.getElementById("ec-t"),go=document.getElementById("ec-go"),pn=document.getElementById("ec-pn");if(f){var fk=Object.keys(P);f.innerHTML=fk.map(function(k){return"<option value=\\""+k+"\\">"+L[k]+"</option>"}).join("");function fill(){var o=P[f.value]||[];t.innerHTML=o.map(function(k){return"<option value=\\""+k+"\\">"+L[k]+"</option>"}).join("");pn.textContent=o.length+" conversion"+(o.length===1?"":"s")+" from "+L[f.value]}f.value="amps"in P?"amps":fk[0];fill();f.addEventListener("change",fill);window.addEventListener("pageshow",function(){var o=P[f.value]||[];pn.textContent=o.length+" conversion"+(o.length===1?"":"s")+" from "+L[f.value]});go.addEventListener("click",function(){location.href=f.value+"-to-"+t.value+".html"})}' +
    'var q=document.getElementById("cc-q"),tabs=document.getElementById("cc-t"),n=document.getElementById("cc-n");if(!q)return;var gs=[].slice.call(document.querySelectorAll(".ec-g")),k="all";function run(){var w=q.value.toLowerCase().split(/\\s+/).filter(Boolean),c=0;gs.forEach(function(g){var gv=0,gk=k==="all"||g.dataset.g===k;[].forEach.call(g.querySelectorAll(".chip"),function(x){var ok=gk&&w.every(function(y){return x.dataset.s.indexOf(y)>=0});x.hidden=!ok;if(ok){gv++;c++}});g.hidden=!gv});n.textContent=(w.length||k!=="all")?(c?c+" calculator"+(c===1?"":"s")+" shown":"No match. Try amps, kW, kVA, lux or a unit symbol."):""}q.addEventListener("input",run);tabs.addEventListener("click",function(e){var b=e.target.closest("button");if(!b)return;k=b.dataset.k;[].forEach.call(tabs.children,function(x){x.setAttribute("aria-pressed",x===b?"true":"false")});run()});document.addEventListener("keydown",function(e){if(e.key==="/"&&!/^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement.tagName)){e.preventDefault();q.focus()}})})();</script>';
  const groupHtml = GROUPS.map(([g, ss], gi) => '<section class="ec-g" data-g="' + gi + '"><h2>' + esc(g) + ' <small>(' + ss.length + ')</small></h2><p>' + ss.map((x) => '<a class="chip" data-s="' + esc((titleOf(x) + ' ' + x.replace(/-/g, ' ') + ' ' + g).toLowerCase()) + '" href="' + x + '.html">' + esc(titleOf(x)) + '</a>').join('') + '</p></section>').join('');
  const hub = HEAD('../') + '<main class="w cc"><h1>Electrical conversion calculators</h1><p class="lede">One page for each common conversion, each with the formula, a worked example and a table of typical values. Every number is computed by the tested Elecmetric engine.</p>' +
    '<h2>Pick a conversion</h2><div class="ec-pick" role="group" aria-label="Choose a conversion"><div><label for="ec-f">I have</label><select id="ec-f"></select></div><span class="arr" aria-hidden="true">&rarr;</span><div><label for="ec-t">I want</label><select id="ec-t"></select></div><button type="button" class="btn" id="ec-go">Open calculator</button></div><p class="ec-pick-n" id="ec-pn" aria-live="polite"></p>' +
    '<h2>Most used</h2><div class="ec-most">' + MOSTI.map((x) => '<a class="ec-m" href="' + x + '.html"><b>' + esc(titleOf(x)) + '</b><small>' + esc(x === 'power-factor' ? 'PF, kW and kVA' : x.indexOf('-to-') > 0 ? 'formula and worked example' : '') + '</small></a>').join('') + '</div>' +
    '<h2>All ' + INTENTS.length + ' conversions</h2><div class="cc-bar" role="search"><div class="cc-s"><svg width="18" height="18" viewBox="0 0 18 18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="8" cy="8" r="5.5"/><path d="M12.5 12.5L16 16"/></svg><input id="cc-q" type="search" autocomplete="off" placeholder="Search: amps, kVA, lux, battery, hp…" aria-label="Search conversions"></div><div class="cc-t" id="cc-t" role="group" aria-label="Filter by group">' + GTAB.map(([k, t], i) => '<button type="button" data-k="' + k + '" aria-pressed="' + (i === 0 ? 'true' : 'false') + '">' + esc(t) + '</button>').join('') + '</div><p class="cc-n" id="cc-n" aria-live="polite"></p></div>' + groupHtml +
    '<h2>More tools</h2><div class="ec-link"><a href="../converters/index.html"><b>Conversion Centre &rarr;</b><small>Unit converters for power, energy, voltage, current, pressure, temperature and more</small></a><a href="../calculators/"><b>Engineering calculators &rarr;</b><small>Motors, transformers, cables, earthing, solar PV and more</small></a><a href="../calculators/all-tools/"><b>All Tools &rarr;</b><small>Search and filter the whole catalogue</small></a><a href="../converters/resistor-color-code.html"><b>Resistor color code &rarr;</b><small>Bands to ohms and back</small></a><a href="../converters/ohms-law-formulas.html"><b>Ohm\u2019s law formulas &rarr;</b><small>Quick reference</small></a><a href="../converters/kirchhoffs-laws.html"><b>Kirchhoff\u2019s laws &rarr;</b><small>Current and voltage laws</small></a><a href="../converters/coulombs-law.html"><b>Coulomb\u2019s law &rarr;</b><small>Force between charges</small></a><a href="../converters/electrical-symbols.html"><b>Electrical symbols &rarr;</b><small>Circuit symbol reference</small></a><a href="../converters/1000-watts-to-amps.html"><b>1,000 watts to amps &rarr;</b><small>Worked example</small></a></div></main>' + FOOT('../');
  pages['index.html'] = page('index', 'Electrical conversion calculators', 'Electrical conversion calculators: amps, kW, kVA, volts, watts, kWh, joules, mAh and more, each with formula, worked example and typical values.', hub, pageLd('Electrical conversion calculators', 'index', '') + hubStyle, hubJs);
  /* Files that belong at the site root, not in pages/. robots.txt is always written; sitemap.xml needs BASE_URL. */
  const root = { 'robots.txt': 'User-agent: *\nAllow: /\n' + (BASE ? 'Sitemap: ' + BASE + '/sitemap.xml\n' : '') };
  const calc = buildCalcPages();
  const conv = require('./build_converters.js').build({ page, esc, FOOT, table, ldScript, APP_LD, FAQ_LD, faqHtml, base: BASE });
  /* Common values: the parent converter pages link to their numeric worked-example pages (search audit 11 Dec 2026, finding 1). */
  { const FAM = { 'watts-to-amps': ['wa', 'Common watts to amps values'], 'amps-to-watts': ['aw', 'Common amps to watts values'], 'kw-to-amps': ['ka', 'Common kW to amps values'], 'amps-to-kw': ['ak', 'Common amps to kW values'] };
    Object.keys(FAM).forEach((slug) => {
      const f = pages[slug + '.html']; if (!f) return;
      const rows = (conv.lt || []).filter((o) => o.mode === FAM[slug][0]).sort((a, b) => a.x - b.x);
      if (!rows.length) return;
      const label = (o) => { const x = String(o.x); return o.mode === 'wa' ? x + ' W to A' : o.mode === 'ka' ? x + ' kW to A' : o.mode === 'aw' ? x + ' A to W' : x + ' A to kW'; };
      const block = '<h2>' + FAM[slug][1] + '</h2><p>' + rows.map((o) => '<a class=\"chip\" href=\"../converters/' + o.slug + '.html\">' + esc(label(o)) + '</a>').join('') + '</p>';
      if (f.indexOf('<h2>Related</h2>') < 0) throw new Error('common values: no Related heading on pages/' + slug + '.html');
      pages[slug + '.html'] = f.replace('<h2>Related</h2>', block.replace(/\\"/g, '"') + '<h2>Related</h2>'); }); }
  /* Generator sizing: a worked load schedule with motor starting kVA (search audit 11 Dec 2026, finding 2). Static worked example, computed here so the arithmetic always matches the stated formula. */
  { const key = 'generator-sizing', h = calc.pages[key];
    if (h && h.indexOf('<h2>Assumptions</h2>') >= 0) {
      const L = [['Lighting and small power', 40, 0.95, 1, 'none'], ['Ventilation fan, direct on line', 30, 0.85, 6, 'DOL'], ['Water pump, star-delta', 22, 0.85, 3, 'star-delta'], ['Lift motor, soft starter', 15, 0.8, 2.5, 'soft start']];
      const f1 = (v) => String(Math.round(v * 10) / 10), STD = [10, 15, 20, 30, 40, 50, 62.5, 75, 100, 125, 150, 200, 250, 320, 400, 500, 625, 750, 1000];
      const rows = L.map((r) => { const kva = r[1] / r[2]; return [r[0], f1(r[1]) + ' kW', String(r[2]), f1(kva) + ' kVA', r[3] === 1 ? 'n/a' : r[3] + '\u00d7 (' + r[4] + ')', r[3] === 1 ? 'n/a' : f1(kva * r[3]) + ' kVA']; });
      const kW = L.reduce((a, r) => a + r[1], 0), kVA = L.reduce((a, r) => a + r[1] / r[2], 0), pf = kW / kVA, req = kVA * 1.25, std = STD.filter((x) => x >= req)[0];
      const big = L.slice(1).map((r) => ({ n: r[0], run: r[1] / r[2], st: r[1] / r[2] * r[3] })).sort((a, b) => b.st - a.st)[0], stDemand = kVA - big.run + big.st;
      const html = '<h2>Worked load schedule with motor starting</h2><p>An example site with four load groups, three-phase, 415 V. Each row converts kW to kVA at its own power factor, then the largest starting load is added on top of everything else already running.</p>' +
        table(['Load', 'Running', 'pf', 'Running kVA', 'Start multiple', 'Starting kVA'], rows, null, 'Worked generator load schedule') +
        '<ol class="steps"><li>' + esc('Total running = ' + f1(kW) + ' kW and ' + f1(kVA) + ' kVA, so the combined power factor is ' + (Math.round(pf * 100) / 100)) + '</li><li>' + esc('With 25% design margin: ' + f1(kVA) + ' \u00d7 1.25 = ' + f1(req) + ' kVA, next standard size ' + std + ' kVA') + '</li><li>' + esc('Starting check: the biggest starting kVA is ' + big.n.toLowerCase() + ' at ' + f1(big.st) + ' kVA. Starting demand = running total \u2212 that motor\'s running kVA + its starting kVA = ' + f1(kVA) + ' \u2212 ' + f1(big.run) + ' + ' + f1(big.st) + ' = ' + f1(stDemand) + ' kVA') + '</li><li>' + esc('Compare ' + f1(stDemand) + ' kVA with the generator\'s short-term (motor starting) capability on its data sheet. If it is higher, use a larger set, a lower-current starter or a staged start.') + '</li></ol>' +
        '<p class="note">The multiples shown are typical screening values (direct on line about 5 to 7, star-delta about 2 to 3, soft start about 2 to 3). Use the motor data sheet for locked-rotor current. Voltage dip, load step limits and non-linear loads need separate checks.</p>';
      calc.pages[key] = h.replace('<h2>Assumptions</h2>', html + '<h2>Assumptions</h2>');
    } }
  /* Duplicate-intent pairs (search audit 11 Dec 2026, finding 3): the weaker page of each pair stays for users but is noindex,follow and outside the sitemap, so the stronger page takes the ranking. Energy: keep /calculators/energy-converter/. dBm: keep /converters/dbm-converter.html. */
  const NOINDEX_DUP = { calc: ['dbm-calculator'], conv: ['energy-converter.html'] };
  const dupTag = '<!--noindex-duplicate--><meta name="robots" content="noindex,follow">';
  NOINDEX_DUP.calc.forEach((k) => { if (!calc.pages[k]) throw new Error('noindex duplicate: calculators/' + k + ' not found'); if (calc.pages[k].indexOf('<!--noindex-duplicate-->') < 0) calc.pages[k] = calc.pages[k].replace('</head>', dupTag + '</head>'); });
  NOINDEX_DUP.conv.forEach((k) => { if (!conv.pages[k]) throw new Error('noindex duplicate: converters/' + k + ' not found'); if (conv.pages[k].indexOf('<!--noindex-duplicate-->') < 0) conv.pages[k] = conv.pages[k].replace('</head>', dupTag + '</head>'); });
  const DUP_URLS = NOINDEX_DUP.calc.map((k) => BASE + '/calculators/' + k + '/').concat(NOINDEX_DUP.conv.map((k) => BASE + '/converters/' + k));
  const lib = require('./build_library.js').build({ page, esc, FOOT, base: BASE, formulas: conv.meta.filter((m) => m.article).map((m) => ({ slug: m.slug, title: m.title.replace(/ \| Elecmetric$/, ''), desc: m.desc })), calcs: CALC_DATA.map((c) => ({ name: c.name, slug: c.slug, href: '../../calculators/' + c.slug + '/' })) });
  /* Phase 3: the All Tools catalogue (calculators/all-tools/). Built last because it reads the titles of the generated converter and conversion pages. */
  { const at = require('./build_all_tools.js').build({ COUNTS, E, page, esc, FOOTC, calcUrl, ldScript, BASE, convPages: conv.pages, introPages: pages,
      calcSlugs: new Set(Object.keys(calc.pages).filter((k) => k !== 'index')), calcPages: calc.pages, hubs: CATS });
    if (calc.pages['all-tools'] || CALC_DATA.some((c) => c.slug === 'all-tools') || CATS.some((k) => k.slug === 'all-tools')) throw new Error('all-tools: the slug collides with another calculators/ page');
    root['search-index.js'] = '/* Generated by tools/build_pages.js from the All Tools catalogue. Do not edit. */\nwindow.LL_SEARCH=' + JSON.stringify(at.search) + ';\n';
    /* Home page data: just enough of the registry (id, title, division, and the purpose line of the popular cards) for the home page, sidebar and discipline cards to render without engine.js. */
    { const POP = ['three-phase-current', 'voltage-drop', 'cable-size-vd', 'breaker-size', 'motor-current', 'transformer-sizing', 'earth-rod-resistance', 'pf-correction-kvar', 'fault-types', 'maximum-demand', 'generator-kva', 'agl-ccr-loading'];
      const rows = E.CALCS.map((c) => POP.indexOf(c.id) >= 0 ? [c.id, c.title, c.division, String(c.purpose || '').replace(/\s+/g, ' ')] : [c.id, c.title, c.division]);
      root['home-data.js'] = '/* Generated by tools/build_pages.js from engine.js. Do not edit. */\nwindow.LL_HOME=' + JSON.stringify({ version: E.VERSION, calcs: rows }) + ';\n'; }
    COUNTS.catalogue = at.counts.total;
    calc.pages['all-tools'] = at.html; calc.allTools = { title: at.title, desc: at.desc, counts: at.counts, items: at.items.length }; }
  /* Category landing pages (/categories/): built here so the sitemap can list the indexable ones. */
  const cats = require('./build_categories.js').build({ page, esc, FOOTC, ldScript, BASE });
  if (BASE) {
    /* Rent lessons (lessons/<slug>/index.html) are indexable static pages with a canonical, so the sitemap lists them. */
    const lessonDir = path.join(__dirname, '..', 'lessons');
    const lessonSlugs = fs.existsSync(lessonDir) ? fs.readdirSync(lessonDir, { withFileTypes: true }).filter((d) => d.isDirectory() && fs.existsSync(path.join(lessonDir, d.name, 'index.html'))).map((d) => d.name).sort() : [];
    const urls = [BASE + '/'].concat(['index'].concat(INTENTS.map((n) => n.slug)).map((u) => BASE + '/pages/' + u + '.html')).concat(['index'].concat(CALC_DATA.map((c) => c.slug)).concat(CATS.map((k) => k.slug)).concat(['basic-calculator', 'scientific-calculator'].concat(STANDALONE_SLUGS).concat(['all-tools'])).map(calcUrl)).concat(conv.slugs.map((u) => BASE + '/converters/' + u + '.html')).concat(lib.indexable.map((u) => BASE + u)).concat([BASE + '/categories/'], cats.meta.filter((m) => m.indexable).map((m) => BASE + '/categories/' + m.slug + '/')).concat(lessonSlugs.map((u) => BASE + '/lessons/' + u + '/')).concat(INFO_SLUGS.map((u) => BASE + '/' + u + '/')).concat(ETAF_PATHS.map((u) => BASE + '/' + u)).filter((u) => DUP_URLS.indexOf(u) < 0);
    /* lastmod only when the build is given a real date; a made-up "today" on every build would tell crawlers pages changed when they did not. This single date stamps every URL alike, so the production workflow does not use it: it runs tools/add_lastmod.js, which dates each URL from its own last commit. */
    const lm = String((opts && opts.lastmod) || process.env.SITE_LASTMOD || ''), lmTag = /^\d{4}-\d{2}-\d{2}$/.test(lm) ? '<lastmod>' + lm + '</lastmod>' : '';
    root['sitemap.xml'] = '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' + urls.map((u) => '  <url><loc>' + u + '</loc>' + lmTag + '</url>').join('\n') + '\n</urlset>\n';
    /* A real 404 page for the host to serve. Absolute links, because it is shown at any address. noindex so it never competes in search. */
    root['404.html'] = page('404', 'Page not found', 'This page does not exist. Go to the Elecmetric electrical calculators.',
      '<header><div class="w"><a class="brand" href="' + BASE + '/"><img src="' + BASE + '/logo.png" alt="Elecmetric" width="160" height="40"></a></div></header><main class="w"><h1>Page not found</h1><p class="lede">That address does not exist. Try one of these.</p><p><a class="chip" href="' + BASE + '/">Elecmetric calculators</a><a class="chip" href="' + BASE + '/calculators/">Calculators</a><a class="chip" href="' + BASE + '/pages/index.html">Electrical conversions</a><a class="chip" href="' + BASE + '/converters/index.html">Conversion Centre</a></p></main>' + FOOT(BASE + '/'),
      '<meta name="robots" content="noindex">', '', { url: '', prefix: BASE + '/' });
  }
  root['index.html'] = indexHtml();
  /* Coming-soon category hubs (tools/future_hubs.js): noindex, not in the sitemap, not in All Tools or the registry. Kept apart from calc.pages so no calculator count includes them. */
  const future = require('./future_hubs.js').build({ page, esc, HEADC, FOOTC, calcUrl, ldScript, BASE });
  [calc.pages, pages, conv.pages].forEach((m) => { Object.keys(future.pages).forEach((k) => { if (m[k]) throw new Error(k + ': coming-soon hub slug collides with an existing page'); }); });
  CALC_DATA.concat(CATS).forEach((c) => { if (future.pages[c.slug]) throw new Error(c.slug + ': coming-soon hub slug collides with a calculator or category'); });
  /* Heading standard (Global SEO Heading Strategy): wording of the H2 headings, applied to what the generator returns so a rebuild reproduces it. */
  const HS = require('./heading_standard.js');
  Object.keys(pages).forEach((f) => { if (/\.html$/.test(f)) pages[f] = HS.standardise('pages/' + f, pages[f]); });
  Object.keys(calc.pages).forEach((k) => { calc.pages[k] = HS.standardise('calculators/' + (k === 'index' ? '' : k + '/') + 'index.html', calc.pages[k]); });
  Object.keys(conv.pages).forEach((f) => { if (/\.html$/.test(f)) conv.pages[f] = HS.standardise('converters/' + f, conv.pages[f]); });
  Object.keys(future.pages).forEach((k) => { future.pages[k] = HS.standardise('calculators/' + k + '/index.html', future.pages[k]); });
  /* Breadcrumbs (Home > Category > Subcategory > Tool) on every registered tool page, from the same registry as the category pages. */
  const BC = require('./breadcrumbs.js');
  Object.keys(pages).forEach((f) => { if (/\.html$/.test(f)) pages[f] = BC.inject(pages[f], '/pages/' + f, BASE); });
  Object.keys(calc.pages).forEach((k) => { if (k !== 'index') calc.pages[k] = BC.inject(calc.pages[k], '/calculators/' + k + '/', BASE); });
  /* Rent lessons (lessons/<slug>/index.html): hand-written static pages, passed through unchanged so the link graph and the deploy guard can see them. */
  const lessons = { pages: {} };
  const ldir = path.join(__dirname, '..', 'lessons');
  if (fs.existsSync(ldir)) fs.readdirSync(ldir, { withFileTypes: true }).filter((d) => d.isDirectory() && fs.existsSync(path.join(ldir, d.name, 'index.html'))).forEach((d) => { lessons.pages[d.name] = fs.readFileSync(path.join(ldir, d.name, 'index.html'), 'utf8'); });
  const info = { pages: {} };
  INFO_SLUGS.forEach((k) => { const f = path.join(__dirname, '..', k, 'index.html'); if (fs.existsSync(f)) info.pages[k] = fs.readFileSync(f, 'utf8'); });
  ETAF_PATHS.concat(ETAF_RECORDS).forEach((u) => { const rel = u.replace(/\/$/, ''), f = path.join(__dirname, '..', rel, 'index.html'); if (fs.existsSync(f)) info.pages['assurance' === rel ? rel : rel] = fs.readFileSync(f, 'utf8'); });
  return { pages, meta, GROUPS, root, forms, faqs, calc, conv, lib, lessons, info, future, cats, legal: legalPages() };
}

/* Privacy notice and terms of use, written to distinguish local calculator processing from the third-party tags controlled by Google Tag Manager.
   Draft text for a lawyer to review. Contact and dates come from tools/site_info.json. */
function legalPages() {
  const L = SITE_INFO, mail = L.contact_email ? '<a href="mailto:' + esc(L.contact_email) + '">' + esc(L.contact_email) + '</a>' : '', law = esc(L.governing_law || 'India'), courts = esc(L.courts_city || 'Delhi, India'), upd = esc(L.legal_updated || '');
  const op = L.operator_name ? esc(L.operator_name) : '', projectOnly = !L.operator_name || L.operator_name.trim().toLowerCase() === 'elecmetric', locShown = L.operator_location && !/not publicly disclosed/i.test(L.operator_location), opLine = projectOnly ? '<p>Elecmetric is an independent project. No individual operator is named on this site.</p>' : '<p>Elecmetric is operated by ' + op + (locShown ? ', ' + esc(L.operator_location) : '') + '.</p>';
  const contact = mail ? '<h2>Contact</h2>' + opLine + '<p>Questions, error reports and requests: ' + mail + '.</p>' : '';
  const shell = (slug, h1, desc, inner) => page(slug, h1, desc, '<header><div class="w"><a class="brand" href="./"><img src="logo.png" alt="Elecmetric" width="160" height="40"></a><nav><a href="./">Calculators</a><a href="pages/index.html">Conversions</a></nav></div></header><main class="w"><h1>' + esc(h1) + '</h1><p class="note">Last updated ' + upd + '</p>' + inner + '</main>' + FOOT(''), '', '', { url: BASE ? BASE + '/' + slug + '.html' : '', prefix: '' });
  const privacy = '' +
    '<p class="lede">Elecmetric has no accounts. Its calculator engine runs in your browser, while Google Tag Manager loads site tags; tag behaviour depends on the configuration of that container.</p>' +
    '<h2>What stays on your device</h2><p>The dice roller tools keep a shared roll history in your browser storage. The Elecmetric calculator engine processes the values you enter and the results in your browser; the calculator engine itself does not send them to a server. Most calculators do not keep them. The percentage, percent error, tolerance, fraction, half-life and decay, binary, hex, number-system and similar calculators keep a short history of your recent calculations (the numbers you entered, the settings and the results) in your browser storage so you can use them again; each of those calculators has a Clear history button, and the history is kept in your browser storage. Elecmetric also saves the following in your browser storage so they are there next time: your settings (theme, number grouping, simple or engineering mode), your favourites, the calculators you pin to My Tools (the page address and name of each, up to 12) and your recently used calculators, the favourite and recent unit conversions in the Conversion Centre (the quantity and the two units only, never the numbers you type), and the details you type into the calculation sheet form: project, sheet or reference, prepared by, checked by and revision. Those sheet details can include people\'s names, so do not enter them on a shared or public computer. They are used by the calculator to fill the next sheet and are stored in your browser. If you load standards tables into the Cable Selection Check, the table text you load (including the name you give as the person who entered it) is also kept in your browser storage. It also keeps a cache of its own files so it can work offline. You can clear all of this in your browser settings (clear site data for this website).</p>' +
    '<h2>Google Tag Manager and third-party tags</h2><p>Elecmetric loads Google Tag Manager from Google. The container can load tags configured in the Google Tag Manager account. Which tags run, what information they collect, which third parties receive it, and whether cookies are set depend on that account-side configuration. The active tag configuration and its consent settings are not stored in this repository and were not verified as part of this release. Before enabling analytics, advertising or other measurement tags, review the live container and update this notice to identify each provider, purpose, data collected, retention period and available choices. Loading the Tag Manager script itself sends a browser request to Google. See <a href="https://policies.google.com/privacy">Google\'s Privacy Policy</a>.</p>' +
    '<p>The calculator engine performs calculations in your browser. That does not prevent third-party tags in the Tag Manager container from collecting information available on a page, depending on how those tags are configured. There are no Elecmetric user accounts.</p>' +
    '<h2>Translation</h2><p>When you pick a language, menus and headings are translated from files on this site. Page text is translated on your device by your browser\'s built-in translator where it has one. Where it does not, the visible page text is sent to Google Translate (Google\'s Website Translator) so it can be translated, and Google handles it under its own terms and privacy policy. Elecmetric does not send what you type into the calculators, but results shown on screen are page text and can be included. Choose English to stop. Machine translation can be imprecise, so the English page is the reference.</p><h2>Hosting</h2><p>The site files are delivered by a hosting provider (for example GitHub Pages). Like any web host, it may log technical data such as your IP address and browser type under its own privacy policy. Elecmetric does not receive or use those logs. The host is a United States company, so those logs may be processed outside India.</p>' +
    '<h2>Shared links</h2><p>A shared calculator link carries its input values in the part of the web address after the # sign. Browsers do not send that fragment to the web server, but scripts running on the page can read it. Whether configured third-party tags access or transmit those values depends on the Google Tag Manager configuration described above. Anyone who opens the link sees those values, and they can show up in your browser history, chat apps and emails where you paste the link. Do not put confidential project data into links you share.</p>' +
    '<h2>Feedback and contact</h2><p>The "Tell us how to improve this page" box has no server behind it. When you press Email your suggestion, your own email app opens with your message and the page address already filled in, and nothing is sent until you press send in that app. If you email us, we use your message and email address only to reply and to fix errors, on the basis that you contacted us. We keep correspondence for up to 12 months after it is resolved, unless the law requires longer, and you can ask us to delete it sooner. Elecmetric does not knowingly collect personal data directly through the calculator engine. Third-party tags loaded through Google Tag Manager may process other information as described above.</p>' +
    '<h2>Your rights</h2><p>The calculator engine does not send the values you enter to Elecmetric. Third-party tags may separately process page or event data depending on their configuration; consult the relevant providers for rights relating to that data. For emails we hold, you can ask us to access, correct or delete them using the contact address below, and we will reply within 30 days. Under the Digital Personal Data Protection Act, 2023 of India you may also ask for a response to a grievance, and you may complain to the Data Protection Board of India once it is operating. Visitors outside India may have additional rights under their local law, for example the GDPR in the European Economic Area and the UK.</p>' +
    '<h2>Changes</h2><p>Changes to the Google Tag Manager container or to other third-party tags may change what information is collected. This notice should be reviewed whenever those tags or their consent settings change, and updated to explain what is collected, why, and how to make choices about it.</p>' + contact +
    '<p class="note">This notice is governed by the laws of ' + law + '.</p>';
  const terms = '' +
    '<p class="lede">Elecmetric is a set of electrical calculators for estimating. These terms apply when you use the site. If you do not accept them, do not use the results.</p>' +
    '<h2>1. Estimating tool, not professional advice</h2><p>Results are design assistance. They are not engineering, legal or safety advice and do not create an engineer-client relationship. You are responsible for checking every result against the applicable standard, the equipment data and local regulations, and for having a competent engineer review any design before it is built, installed or relied on. Do not rely on Elecmetric alone for safety-critical work.</p>' +
    '<h2>2. Standards</h2><p>Elecmetric does not contain the text or tables of any standard and does not claim that a result complies with one. Calculation bases (IEC, IS, BS, AS/NZS, NEC style) use selected method constants only. Names of standards and organisations are used to identify them. Elecmetric is not affiliated with or endorsed by their owners. Some calculation constants are provisional and have not been checked against the latest edition of the named standard; the verification section on each page says so where it applies. If you load standards tables or other third-party data into a calculator, you must have the right to use and enter it. Elecmetric does not supply licensed standards content and does not check your right to use it.</p>' +
    '<h2>3. No warranty</h2><p>Elecmetric is provided "as is" and "as available", without warranties of any kind, including accuracy, completeness, fitness for a particular purpose or uninterrupted availability. Automated tests and cross-checks against separately coded reference calculations reduce errors but cannot rule them out. The verification status on each page shows what has actually been done. A technical review is shown on a page only where a valid review record is on file.</p>' +
    '<h2>4. Limit of liability</h2><p>To the maximum extent permitted by law, Elecmetric and its owner are not liable for any loss or damage, direct or indirect, arising from use of or reliance on the site or its results, including project delays, rework, equipment damage or lost profit. Nothing in these terms excludes or limits liability for death or personal injury caused by negligence, for fraud, or for anything else that cannot be excluded or limited by law.</p>' +
    '<h2>5. Acceptable use</h2><p>Do not misuse the site, interfere with its operation, or present Elecmetric results as certified, approved or independently verified unless they have been.</p>' +
    '<h2>6. Ownership</h2><p>The site, its code, text and design belong to ' + (op || 'Elecmetric') + ' and are protected by copyright. You may use the site and link to it, but you may not copy, republish or resell the site or its content without written permission. Calculation sheets and results you produce are yours to use, subject to point 1.</p>' +
    '<h2>7. Changes</h2><p>We may change the site or these terms. The date at the top shows when they last changed; use of the site after a change is subject to the updated terms.</p>' +
    '<h2>8. Third-party links and data</h2><p>Pages may link to the websites of standards bodies, manufacturers and other organisations. Elecmetric does not control those sites and is not responsible for their content.</p>' +
    '<h2>9. Copyright and other complaints</h2><p>If you believe content on Elecmetric infringes your rights, or you find an error in a calculation, write to the contact address below with the page address and details. We will review it and reply, and we will correct or remove content where that is justified.</p>' +
    '<h2>10. General</h2><p>If any part of these terms is held unenforceable, the rest stays in force. These terms are the whole agreement between you and Elecmetric about the use of the site.</p>' +
    '<h2>11. Governing law and courts</h2><p>These terms are governed by the laws of ' + law + '. The courts at ' + courts + ' have exclusive jurisdiction over disputes about the site, subject to any mandatory consumer rights you have under the law of the place where you live.</p>' + contact;
  return {
    'privacy.html': shell('privacy', 'Privacy notice', 'How Elecmetric handles data: calculations run in your browser and Google Tag Manager loads site tags.', privacy),
    'terms.html': shell('terms', 'Terms of use', 'Terms of use for Elecmetric electrical calculators: estimating tool, no warranty, limits of liability.', terms)
  };
}
module.exports = { STANDALONE_OVERRIDES, standalonePage, legalPages, INTENTS, GROUPS, CALC_DATA, CALC_HAND, CATS, build, titleOf, llCompute, llPhasorSvg, llPhasorSumSvg, llPhasorVISvg, llPhasorRLCSvg };
if (require.main === module) {
  const out = path.join(__dirname, '..', 'pages'); fs.mkdirSync(out, { recursive: true });
  const { pages, root, calc, conv, lib, legal, future, cats } = build(); const top = path.join(__dirname, '..');
  Object.keys(pages).forEach((f) => fs.writeFileSync(path.join(out, f), pages[f]));
  Object.keys(calc.pages).forEach((k) => { const d = k === 'index' ? path.join(top, 'calculators') : path.join(top, 'calculators', k); fs.mkdirSync(d, { recursive: true }); fs.writeFileSync(path.join(d, 'index.html'), applySeo(k, calc.pages[k])); });
  STANDALONE_OVERRIDES.forEach((k) => { fs.writeFileSync(path.join(top, 'calculators', k, 'index.html'), applySeo(k, require('./breadcrumbs.js').inject(require('./heading_standard.js').standardise('calculators/' + k + '/index.html', standalonePage(k, path.join(__dirname, 'standalone', k + '.html'))), '/calculators/' + k + '/', BASE))); });
  Object.keys(future.pages).forEach((k) => { const d = path.join(top, 'calculators', k); fs.mkdirSync(d, { recursive: true }); fs.writeFileSync(path.join(d, 'index.html'), future.pages[k]); });
  Object.keys(cats.pages).forEach((k) => { const d = k === 'index' ? path.join(top, 'categories') : path.join(top, 'categories', k); fs.mkdirSync(d, { recursive: true }); fs.writeFileSync(path.join(d, 'index.html'), cats.pages[k]); });
  Object.keys(calc.redirects).forEach((k) => { const d = path.join(top, 'calculators', k); fs.mkdirSync(d, { recursive: true }); fs.writeFileSync(path.join(d, 'index.html'), calc.redirects[k]); });
  const cdir = path.join(top, 'converters'); fs.mkdirSync(cdir, { recursive: true });
  Object.keys(conv.pages).forEach((f) => fs.writeFileSync(path.join(cdir, f), conv.pages[f]));
  /* Retired worked-example pages: a noindex stub with a canonical and meta refresh to the page that replaced them, marked data-redirect="converters/<slug>" for the deploy guard. */
  Object.keys(conv.moved || {}).forEach((k) => { const tgt = conv.moved[k], rel = tgt + '.html', to = (BASE ? BASE + '/converters/' : '') + rel; fs.writeFileSync(path.join(cdir, k + '.html'), '<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">' + CSP_META + GTM_HEAD + '<title>Page moved | Elecmetric</title><meta name="robots" content="noindex"><meta name="description" content="This page has moved to ' + rel + '."><link rel="canonical" href="' + to + '"><meta http-equiv="refresh" content="0; url=' + rel + '" data-redirect="converters/' + tgt + '"></head><body><p>This page has moved: <a href="' + rel + '">' + tgt.replace(/-/g, " ") + '</a>.</p></body></html>\n'); });
  Object.keys(lib.pages).forEach((k) => { const f = path.join(top, 'technical-library', k); fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, lib.pages[k]); });
  require('./layout_standard.js').run(); /* last: one header, title size and mobile rules on every calculator page */
  Object.keys(root).forEach((f) => fs.writeFileSync(path.join(top, f), root[f]));
  Object.keys(legal).forEach((f) => fs.writeFileSync(path.join(top, f), legal[f]));
  require('./build_nav.js').run(); /* very last: nav-data.js and the shared header and footer on every page (tools/nav_config.json) */
  if (BASE) { const sg = require('./site_graph.js').run(top, BASE); console.log('site graph: Organization, WebSite and WebPage added to ' + sg.changed + ' pages'); } /* production only: shared structured data, after the header and footer */
  if (process.env.BASE_URL && !SITE_INFO.contact_email) console.warn('WARNING: tools/site_info.json has no contact_email, so the privacy and terms pages show no contact address.');
  console.log('wrote ' + Object.keys(pages).length + ' files to pages/, ' + Object.keys(calc.pages).length + ' to calculators/, ' + Object.keys(conv.pages).length + ' to converters/ and ' + Object.keys(root).join(', ') + ' to the site root');
}
