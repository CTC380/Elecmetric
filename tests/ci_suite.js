#!/usr/bin/env node
'use strict';
/*
 * CI test runner. Runs test scripts in parallel and prints one line per script.
 * Every script is classified once in tests/ci_manifest.json:
 *
 *   node tests/ci_suite.js gate        "blocking": routing, site-checker and ETAF integrity (every PR and push)
 *   node tests/ci_suite.js full        "regression": all calculator and site tests (push to main and manual runs; blocks deploy)
 *   node tests/ci_suite.js scheduled   "scheduled": extended audits (nightly; report only, never blocks deploy)
 *   node tests/ci_suite.js all         every script once
 *
 * A script that exits non-zero, or runs past TEST_TIMEOUT_S (default 600), fails the run.
 * A new tests/*_test.js must be added to the manifest: an unclassified, missing or twice-listed script stops every run.
 * The engine-only smoke test for pull requests is a separate step in .github/workflows/pages.yml.
 */
const fs = require('fs');
const path = require('path');
const os = require('os');
const { spawn } = require('child_process');

const group = process.argv[2] || 'all';
if (!['gate', 'full', 'scheduled', 'all'].includes(group)) {
  console.error('usage: node tests/ci_suite.js gate|full|scheduled|all');
  process.exit(2);
}

const dir = __dirname;
const root = path.join(dir, '..');
const every = fs.readdirSync(dir).filter(f => /_test\.js$/.test(f) || f === 'run_tests.js').sort();
const manifest = JSON.parse(fs.readFileSync(path.join(dir, 'ci_manifest.json'), 'utf8'));
const groups = { gate: manifest.blocking, full: manifest.regression, scheduled: manifest.scheduled };
const listed = [].concat(groups.gate, groups.full, groups.scheduled);
const problems = [
  ['not classified', every.filter(f => !listed.includes(f))],
  ['listed but missing', listed.filter(f => !every.includes(f))],
  ['listed twice', listed.filter((f, i) => listed.indexOf(f) !== i)]
].filter(p => p[1].length);
if (problems.length) { problems.forEach(p => console.error('tests/ci_manifest.json, ' + p[0] + ': ' + p[1].join(', '))); process.exit(2); }

/* Slowest scripts first so they start at once and the run ends sooner. */
const SLOW_FIRST = ['run_tests.js', 'category_pages_test.js'];
const jobs = (group === 'all' ? listed : groups[group]).map(f => ({ file: f }));
jobs.sort((a, b) => (SLOW_FIRST.indexOf(b.file) + 1) - (SLOW_FIRST.indexOf(a.file) + 1));

const limit = Math.max(2, +process.env.TEST_JOBS || os.cpus().length);
const timeoutMs = (+process.env.TEST_TIMEOUT_S || 600) * 1000;
const failures = [];
let next = 0, running = 0, done = 0;
const t0 = Date.now();

function runOne(job, cb, quiet) {
  const s = Date.now();
  let out = '';
  const p = spawn(process.execPath, [path.join('tests', job.file)], { cwd: root, env: Object.assign({}, process.env, { NODE_OPTIONS: ((process.env.NODE_OPTIONS || '') + ' --max-old-space-size=4096').trim() }) });
  const timer = setTimeout(() => { out += '\nTIMED OUT\n'; p.kill('SIGKILL'); }, timeoutMs);
  p.stdout.on('data', d => { out += d; });
  p.stderr.on('data', d => { out += d; });
  p.on('close', (code, sig) => {
    clearTimeout(timer);
    const sec = ((Date.now() - s) / 1000).toFixed(1);
    const ok = code === 0;
    job.out = out; job.code = code === null ? sig : code;
    console.log((ok ? 'PASS ' : (quiet ? 'RETRY-FAIL ' : 'FAIL ')) + job.file.padEnd(44) + sec + 's');
    if (!ok && !quiet) failures.push(job);
    cb();
  });
}

/* Scripts that failed while running in parallel get one more try on their own. A script that fails twice is a real failure.
   This removes flakes caused by scripts that share files or CPU, and it never hides a genuine regression. */
function finish() {
  const failed = failures.splice(0);
  const real = [];
  let i = 0;
  const again = () => {
    if (i >= failed.length) return report(real, failed.length);
    const job = failed[i++];
    console.log('RETRY ' + job.file + ' (alone)');
    runOne(job, () => { if (job.code !== 0) real.push(job); again(); }, true);
  };
  again();
}

function report(real, retried) {
  const secs = ((Date.now() - t0) / 1000).toFixed(0);
  console.log('\n' + (jobs.length - real.length) + '/' + jobs.length + ' test scripts passed in ' + secs + 's (group: ' + group + ')' + (retried ? ', ' + (retried - real.length) + ' passed on a solo retry' : ''));
  const gh = process.env.GITHUB_ACTIONS === 'true';
  real.forEach(j => {
    const tail = j.out.split('\n').slice(-40).join('\n');
    console.log('---- ' + j.file + ' (exit ' + j.code + ') ----\n' + tail + '\n----');
    /* annotations and the step summary are visible on the run page without opening the raw log */
    if (gh) console.log('::error title=Test failed: ' + j.file + '::' + tail.split('\n').filter(Boolean).slice(-6).join(' | ').replace(/[\r%]/g, ' ').slice(0, 900));
  });
  if (gh && process.env.GITHUB_STEP_SUMMARY) {
    let md = '### Test group `' + group + '`: ' + (jobs.length - real.length) + '/' + jobs.length + ' scripts passed\n';
    real.forEach(j => { md += '\n**' + j.file + '** (exit ' + j.code + ')\n```\n' + j.out.split('\n').slice(-25).join('\n') + '\n```\n'; });
    try { fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY, md); } catch (e) {}
  }
  if (real.length) { console.log('FAILED: ' + real.map(j => j.file).join(', ')); process.exit(1); }
}

function pump() {
  while (running < limit && next < jobs.length) {
    running++;
    runOne(jobs[next++], () => { running--; done++; pump(); });
  }
  if (done === jobs.length) finish();
}
pump();
