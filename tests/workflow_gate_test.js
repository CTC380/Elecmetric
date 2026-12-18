#!/usr/bin/env node
/* The deploy job must wait for the full test suite, so a failing calculator test can never be bypassed by a successful site build.
   The one deliberate exception is a manual run with the skip_full_tests box ticked.
   Run: node tests/workflow_gate_test.js */
const fs = require('fs'), path = require('path');
const y = fs.readFileSync(path.join(__dirname, '..', '.github', 'workflows', 'pages.yml'), 'utf8');
let total = 0, fails = 0;
const ok = (c, m) => { total++; if (!c) { fails++; console.log('  FAIL', m); } };
const job = (n) => { const m = y.match(new RegExp('^  ' + n + ':\\n([\\s\\S]*?)(?=^  [a-z][\\w-]*:\\n|(?![\\s\\S]))', 'm')); return m ? m[1] : ''; };
const deploy = job('deploy');
ok(deploy.length > 0, 'workflow has a deploy job');
const needs = (deploy.match(/^    needs:\s*(.+)$/m) || [])[1] || '';
ok(/\bbuild\b/.test(needs), 'deploy needs the build job');
ok(/\bfull-tests\b/.test(needs), 'deploy needs the full-tests job (full suite must block deployment)');
ok(!/continue-on-error:\s*true/.test(job('full-tests')), 'full-tests job is not set to continue-on-error');
ok(!/non-blocking/i.test(y), 'workflow does not describe the full suite as non-blocking');
const full = job('full-tests'), build = job('build');
ok(/continue-on-error:\s*\$\{\{\s*github\.event_name == 'workflow_dispatch' && inputs\.skip_full_tests\s*\}\}/.test(full), 'only a manual run with skip_full_tests ticked can let a failing suite through');
ok(/skip_full_tests:[\s\S]*?default: false/.test(y), 'skip_full_tests defaults to off');
ok(/python3-openpyxl/.test(full) && /poppler-utils/.test(full), 'full-tests installs openpyxl and poppler for the Python verifiers');
ok(/^    if: github\.event_name != 'pull_request'$/m.test(full), 'full-tests skips pull requests only');
ok(/run: node tests\/ci_suite\.js full/.test(full), 'full-tests runs the regression group');
ok(/run: node tests\/ci_suite\.js gate/.test(build), 'build runs the blocking group');
ok(/if: github\.event_name == 'pull_request'\s+env:\s+ELECMETRIC_ENGINE_ONLY: '1'\s+run: node tests\/run_tests\.js/.test(build), 'pull requests run the engine smoke tests');
const manifest = require('./ci_manifest.json');
ok(manifest.regression.includes('run_tests.js'), 'complete run_tests.js stays in the release regression');
console.log('workflow gate: ' + (total - fails) + '/' + total + ' checked');
process.exit(fails ? 1 : 0);
