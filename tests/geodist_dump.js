/* prints the engine's ellipsoidal inverse results for tests/geodist_vectors.json pairs, for the independent Python checks */
const G = require('../tools/geodist_engine.js'), V = require('./geodist_vectors.json');
console.log(JSON.stringify(V.pairs.map((p) => { const r = G.inverse(p[0], p[1], p[2], p[3]); return { p: p, s: r.s12, a1: r.azi1, a2: r.azi2 }; })));
