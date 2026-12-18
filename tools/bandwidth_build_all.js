#!/usr/bin/env node
/* Rebuilds every Bandwidth platform page and runs the engine tests. From the project root: node tools/bandwidth_build_all.js [shellPage]
   The shell page (default calculators/gcf-lcm-ratio-analysis/index.html) supplies the site header, footer, report card and layout scripts. */
'use strict';
const { spawnSync } = require('child_process'), path = require('path');
const root = path.join(__dirname, '..'), extra = process.argv.slice(2);
const steps = [['unit', '01 Data Unit Converter'], ['time', '02 Download & Upload Time'], ['web', '03 Website Bandwidth'], ['month', '04 Monthly Hosting Bandwidth'], ['thru', '05 Network Throughput'],
  ['util', '06 Bandwidth Utilization'], ['video', '07 Video Streaming'], ['plan', '08 Network Capacity Planner'], ['bdp', '09 Bandwidth-Delay Product'], ['ovh', '10 Protocol Overhead']];
let bad = 0;
const t = spawnSync('node', [path.join(root, 'tests/bandwidth_engine_test.js')], { stdio: 'inherit' }); if (t.status) { console.log('engine tests FAILED, nothing rebuilt'); process.exit(1); }
steps.forEach(([k, n]) => { const r = spawnSync('node', [path.join(__dirname, 'bandwidth_' + k + '_page.js')].concat(extra), { cwd: root, stdio: 'inherit' }); if (r.status) { bad++; console.log('FAILED: Mode ' + n); } });
console.log(bad ? bad + ' mode(s) failed' : 'all 10 modes rebuilt');
process.exit(bad ? 1 : 0);
