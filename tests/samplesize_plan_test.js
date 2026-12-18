/* Tests for Mode 06 (comparison and research planner). Cells are checked against the scipy-based reference vectors used for Modes 01 and 02. Run: node tools/samplesize_test_plan.js */
const SS = require('../tools/samplesize_engine.js'), VP = require('./samplesize_vectors.json'), VM = require('./samplesize_vectors_mean.json'); let pass = 0, fail = 0;
const ok = (c, m) => { if (c) pass++; else { fail++; console.log('FAIL: ' + m); } };
const cp = { kind: 'prop', method: 'z', deff: 1, resp: 100 };
VP.proportion.forEach(v => { const r = SS.planCell(cp, { cl: v.cl, moe: v.e * 100, p: v.p * 100, N: v.N }); ok(r.ok && r.n === v.ceil && r.contacts === v.ceil, 'prop cell ' + JSON.stringify(v) + ' got ' + (r.ok ? r.n : r.error)); });
VM.mean.forEach(v => { const r = SS.planCell({ kind: 'mean', method: v.m, deff: 1, resp: 100 }, { cl: v.cl, moe: v.E, sd: v.sd, N: v.N }); ok(r.ok && r.n === v.n, 'mean cell ' + JSON.stringify(v) + ' got ' + (r.ok ? r.n : r.error)); });
/* the precision trade-off table of the CEO document, recomputed with exact z */
const g = SS.buildPlan({ kind: 'prop', cl: 95, moe: 5, p: 50, N: '', deff: 1, resp: 100 }); ok(g.ok, 'plan builds');
const want = [[752, 271, 68], [1068, 385, 97], [1844, 664, 166]]; g.tables.confMargin.cells.forEach((row, i) => row.forEach((c, j) => ok(c.n === want[i][j], 'grid ' + i + j + ' got ' + c.n)));
ok(g.base.n === 385 && g.base.contacts === 385, 'base case'); ok(g.tables.population.cells[0].n === 385 && g.tables.population.cells.every((c, i, a) => i < 2 || c.n >= a[i - 1].n) && g.tables.population.cells.every(c => c.n <= 385), 'population table: unlimited first, then rising with N but never above the unlimited size');
ok(g.tables.param.cells.find((c, i) => g.tables.param.list[i] === 50).n === 385 && g.tables.param.cells[0].n < 385, 'proportion table'); ok(g.tables.sensitivity.cells.every((c, i, a) => i === 0 || c.n < a[i - 1].n), 'sensitivity monotone'); ok(g.curves.length === 3 && g.curves[0].pts.length === 31, 'curves');
/* recruitment and design effect */
let r = SS.planCell({ kind: 'prop', method: 'z', deff: 1, resp: 50 }, { cl: 95, moe: 5, p: 50, N: null }); ok(r.n === 385 && r.contacts === 770, 'recruitment 385/0.5');
r = SS.planCell({ kind: 'prop', method: 'z', deff: 1.45, resp: 60 }, { cl: 95, moe: 5, p: 50, N: null }); ok(r.n === 558 && r.contacts === 930, 'deff 1.45 at 60% (unrounded n0 384.146 x 1.45 = 557.01): ' + r.n + '/' + r.contacts);
const z = SS.zFromConfidence(95); r = SS.planCell({ kind: 'mean', method: 'z', deff: 2, resp: 100 }, { cl: 95, moe: 2, sd: 12, N: null }); ok(r.n === Math.ceil(Math.pow(z * 12 * Math.SQRT2 / 2, 2) - 1e-9), 'mean deff 2 -> ' + r.n);
/* agreement with Mode 05 */
const a = SS.solveAdjust({ mode: 'forward', n: SS.solveProportion({ cl: 95, moe: 5, p: 50, N: '', moeType: 'abs' }).n0, deffType: 'direct', deff: 1.5, N: 2000, k: 1, elig: 100, resp: 60, ret: 100 }); r = SS.planCell({ kind: 'prop', method: 'z', deff: 1.5, resp: 60 }, { cl: 95, moe: 5, p: 50, N: 2000 }); ok(r.n === a.perGroup && r.contacts === a.contacts, 'matches Mode 05');
/* means plan */
const m = SS.buildPlan({ kind: 'mean', method: 't', cl: 95, moe: 2, sd: 12, N: '', deff: 1, resp: 100 }); ok(m.ok && m.base.n === 141 && m.tables.confMargin.cols.length === 3 && m.tables.param.list.length === 5, 'mean plan base 141');
/* custom lists, unlimited keyword, duplicates */
const c = SS.buildPlan({ kind: 'prop', cl: 95, moe: 5, p: 50, N: '', deff: 1, resp: 100, listCl: '80, 95, 95', listMoe: '2 4 6', listN: 'unlimited, 250', listP: '20,50' }); ok(c.ok && c.tables.confMargin.rows.length === 2 && c.tables.confMargin.cols.length === 3 && c.tables.population.list[0] === null && c.tables.population.list[1] === 250, 'custom lists');
/* validation */
[[{ cl: 100 }, 'cl'], [{ cl: 'x' }, 'cl'], [{ moe: 0 }, 'moe'], [{ moe: 100 }, 'moe'], [{ p: 0 }, 'p'], [{ p: 100 }, 'p'], [{ N: 0 }, 'N'], [{ N: 5.5 }, 'N'], [{ deff: 0 }, 'deff'], [{ resp: 0 }, 'resp'], [{ resp: 150 }, 'resp'], [{ listCl: '95, abc' }, 'listCl'], [{ listMoe: '1,2,3,4,5,6,7,8,9,10,11' }, 'listMoe'], [{ listN: '10, x' }, 'listN']].forEach((e, i) => { const q = SS.buildPlan(Object.assign({ kind: 'prop', cl: 95, moe: 5, p: 50, N: '', deff: 1, resp: 100 }, e[0])); ok(q.ok === false && q.field === e[1], 'validation ' + i + ' ' + JSON.stringify(q).slice(0, 80)); });
[[{ sd: 0 }, 'sd'], [{ sd: 'x' }, 'sd']].forEach((e, i) => { const q = SS.buildPlan(Object.assign({ kind: 'mean', method: 'z', cl: 95, moe: 2, sd: 12, N: '', deff: 1, resp: 100 }, e[0])); ok(q.ok === false && q.field === e[1], 'mean validation ' + i); });
/* a bad value inside a list becomes a cell error, not a crash */
const bc = SS.buildPlan({ kind: 'prop', cl: 95, moe: 5, p: 50, N: '', deff: 1, resp: 100, listMoe: '5, 0, 150' }); ok(bc.ok && bc.tables.confMargin.cells[1][1].err && bc.tables.confMargin.cells[1][2].err && bc.tables.confMargin.cells[1][0].n === 385, 'cell errors are contained');
console.log(pass + ' passed, ' + fail + ' failed'); process.exit(fail ? 1 : 0);
