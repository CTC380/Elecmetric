#!/usr/bin/env node
'use strict';
/* ETAF tests: the framework's own rules, and the release gate (committed records are current, every tool classified, no unsupported status). */
const { spawnSync } = require('child_process'), path = require('path');
const L = require('../tools/etaf_lib.js');
let fails = 0; const ok = (c, m) => { if (!c) { fails++; console.log('  FAIL', m); } };
const today = '2026-12-10', good = { reviewer: 'A. Person', qualification: 'CEng, IET', affiliation: 'Independent practice', relationship_to_elecmetric: 'none', date: '2026-12-01', next_review: '2028-12-01', outcome: 'approved', fingerprint: 'abc', worksheet_ref: 'W-1' };
ok(L.validateRecords('peer_reviews', { 'ohms-law': good }, ['ohms-law'], today, ['Elecmetric']).length === 0, 'a complete record is accepted');
ok(L.validateRecords('peer_reviews', { 'ohms-law': Object.assign({}, good, { reviewer: 'TBD' }) }, ['ohms-law'], today, []).length > 0, 'a placeholder reviewer is rejected');
ok(L.validateRecords('peer_reviews', { 'ohms-law': Object.assign({}, good, { outcome: 'approved with conditions' }) }, ['ohms-law'], today, []).length > 0, 'approved with conditions does not count');
ok(L.validateRecords('peer_reviews', { 'ohms-law': Object.assign({}, good, { date: '2099-01-01' }) }, ['ohms-law'], today, []).length > 0, 'a future date is rejected');
ok(L.validateRecords('peer_reviews', { 'ohms-law': Object.assign({}, good, { next_review: '2026-11-01' }) }, ['ohms-law'], today, []).length > 0, 'a next review date before the review date is rejected');
ok(L.recordState({ a: good }, 'a', 'abc', '2029-01-01').state === 'stale', 'a review lapses after its next review date');
ok(L.validateRecords('peer_reviews', { nope: good }, ['ohms-law'], today, []).length > 0, 'an unknown calculator is rejected');
ok(L.validateRecords('peer_reviews', { 'ohms-law': Object.assign({}, good, { reviewer: 'Elecmetric project' }) }, ['ohms-law'], today, ['Elecmetric']).length > 0, 'the author cannot review');
ok(L.recordState({ a: good }, 'a', 'abc').state === 'valid' && L.recordState({ a: good }, 'a', 'zzz').state === 'stale' && L.recordState({}, 'a', 'abc').state === 'none', 'a changed fingerprint makes a review stale');
const E = require('../engine.js'), d = E.BY_ID['ohms-law'], f1 = L.fingerprint(d);
ok(f1 === L.fingerprint(d) && /^[0-9a-f]{16}$/.test(f1), 'fingerprint is stable');
const rules = require('../tools/etaf/risk_rules.json'), rq = (c, sd, ru) => L.requirements('x', c, sd, ru || rules);
ok(!rq('A').formula_check && !rq('A').peer_review, 'category A needs no human review');
ok(rq('B').peer_review, 'category B needs peer review');
ok(rq('C').formula_check && rq('C').peer_review && rq('C').min_vectors >= 3, 'category C requires a formula check, peer review and reference vectors');
const r = spawnSync(process.execPath, [path.join(__dirname, '..', 'tools', 'etaf_build.js'), '--check'], { encoding: 'utf8' });
ok(r.status === 0, 'etaf_build.js --check passes: ' + (r.stderr || '').split('\n').slice(0, 6).join(' / '));
console.log(fails ? fails + ' ETAF test(s) failed' : 'ETAF tests passed');
process.exit(fails ? 1 : 0);
