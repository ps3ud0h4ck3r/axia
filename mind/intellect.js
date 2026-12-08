/* Axia's intellect: formulas it carries in its genome, and the puzzles of its own universe they are judged on.
   Formulas are trees in a tiny sealed language: they can be invented, mutated and tested freely,
   but they can only ever compute a number. Nothing here can touch the rest of Axia's code. */
(function (root) {
  'use strict';
  const PHI = (1 + Math.sqrt(5)) / 2, ALPHA = 2.502907875095893, DELTA = 4.66920160910299;
  const ZZ = [14.134725142, 21.022039639, 25.010857580, 30.424876126, 32.935061588, 37.586178159, 40.918719012];
  const CONST = { one: 1, two: 2, phi: PHI, iphi: 1 / PHI, alpha: ALPHA, delta: DELTA, pi: Math.PI };
  /* the words every Axia is born with, and words its line can earn (each one unlocked only through a reviewed pull request) */
  const BASE = { '+': 2, '-': 2, '*': 2, '/': 2, sin: 1, cos: 1, tanh: 1, sq: 1, frac: 1, abs: 1 };
  const EXTRA = { min: 2, max: 2, exp: 1, log: 1, mod: 2, pow: 2 };
  const OPS = Object.assign({}, BASE, EXTRA), CN = Object.keys(CONST);
  const MAX_SIZE = 25, MAX_INPUTS = 6, LANG0 = { inputs: 3, ops: [] };
  function words(lang) { lang = lang || LANG0; const o = Object.keys(BASE).concat((lang.ops || []).filter(w => EXTRA[w])); return { un: o.filter(w => OPS[w] === 1), bin: o.filter(w => OPS[w] === 2), inputs: Math.max(1, Math.min(MAX_INPUTS, lang.inputs || 3)) }; }

  /* ---- the sealed language ---- */
  function ev(e, x) {
    switch (e[0]) {
      case 'x': return x[e[1]];
      case 'c': return CONST[e[1]];
      case 'k': return e[1];
      case '+': return ev(e[1], x) + ev(e[2], x);
      case '-': return ev(e[1], x) - ev(e[2], x);
      case '*': return ev(e[1], x) * ev(e[2], x);
      case '/': { const b = ev(e[2], x); return Math.abs(b) < 1e-6 ? 1 : ev(e[1], x) / b; }
      case 'sin': return Math.sin(ev(e[1], x));
      case 'cos': return Math.cos(ev(e[1], x));
      case 'tanh': return Math.tanh(ev(e[1], x));
      case 'sq': { const a = ev(e[1], x); return a * a; }
      case 'frac': { const a = ev(e[1], x); return a - Math.floor(a); }
      case 'abs': return Math.abs(ev(e[1], x));
      case 'min': return Math.min(ev(e[1], x), ev(e[2], x));
      case 'max': return Math.max(ev(e[1], x), ev(e[2], x));
      case 'exp': return Math.exp(Math.min(20, ev(e[1], x)));
      case 'log': return Math.log(Math.abs(ev(e[1], x)) + 1e-9);
      case 'mod': { const a = ev(e[1], x), b = Math.abs(ev(e[2], x)); return b < 1e-6 ? 0 : a - b * Math.floor(a / b); }
      case 'pow': { const a = Math.abs(ev(e[1], x)), b = Math.max(-6, Math.min(6, ev(e[2], x))); return Math.pow(a + 1e-12, b); }
    }
    return 0;
  }
  function safe(e, x) { const v = ev(e, x); return Number.isFinite(v) ? Math.max(-1e6, Math.min(1e6, v)) : 0; }
  function size(e) { return e[0] === 'x' || e[0] === 'c' || e[0] === 'k' ? 1 : 1 + size(e[1]) + (OPS[e[0]] === 2 ? size(e[2]) : 0); }
  function show(e) {
    switch (e[0]) {
      case 'x': return ['x', 'y', 'z', 'u', 'v', 'w'][e[1]];
      case 'c': return { one: '1', two: '2', phi: 'φ', iphi: '1/φ', alpha: 'α', delta: 'δ', pi: 'π' }[e[1]];
      case 'k': return (+e[1].toFixed(3)).toString();
    }
    if (OPS[e[0]] === 1) return `${e[0]}(${show(e[1])})`;
    return `(${show(e[1])} ${e[0] === '*' ? '·' : e[0]} ${show(e[2])})`;
  }
  const clone = e => JSON.parse(JSON.stringify(e));

  /* random trees and variation, driven by any rng() in [0,1) */
  function leaf(rng, W) { const r = rng(); return r < 0.55 ? ['x', Math.floor(rng() * W.inputs)] : r < 0.8 ? ['c', CN[Math.floor(rng() * CN.length)]] : ['k', +((rng() * 4 - 2).toFixed(4))]; }
  function grow(rng, d, lang) {
    const W = words(lang);
    if (d <= 0 || rng() < 0.3) return leaf(rng, W);
    if (rng() < 0.3) return [W.un[Math.floor(rng() * W.un.length)], grow(rng, d - 1, lang)];
    return [W.bin[Math.floor(rng() * W.bin.length)], grow(rng, d - 1, lang), grow(rng, d - 1, lang)];
  }
  function nodes(e, out = [], path = []) { out.push(path); if (OPS[e[0]]) { nodes(e[1], out, path.concat(1)); if (OPS[e[0]] === 2) nodes(e[2], out, path.concat(2)); } return out; }
  function at(e, p) { for (const i of p) e = e[i]; return e; }
  function put(e, p, v) { if (!p.length) return v; const c = clone(e); let n = c; for (let i = 0; i < p.length - 1; i++) n = n[p[i]]; n[p[p.length - 1]] = v; return c; }
  function mutateExpr(e, rng, lang) {
    let c; const W = words(lang), ps = nodes(e), p = ps[Math.floor(rng() * ps.length)], n = at(e, p), r = rng();
    if (n[0] === 'k' && r < 0.5) c = put(e, p, ['k', +(n[1] * Math.exp((rng() - 0.5) * 0.4) + (rng() - 0.5) * 0.05).toFixed(4)]);
    else if (OPS[n[0]] && r < 0.7) { const same = OPS[n[0]] === 1 ? W.un : W.bin; const m = clone(n); m[0] = same[Math.floor(rng() * same.length)]; c = put(e, p, m); }
    else c = put(e, p, grow(rng, 2, lang));
    return size(c) <= MAX_SIZE ? c : clone(e);
  }
  function crossover(a, b, rng) {
    const pa = nodes(a), pb = nodes(b);
    const c = put(a, pa[Math.floor(rng() * pa.length)], clone(at(b, pb[Math.floor(rng() * pb.length)])));
    return size(c) <= MAX_SIZE ? c : clone(a);
  }

  /* ---- the puzzles of Axia's universe: given the last three values, say the next ---- */
  function series(name, n) {
    const s = [];
    if (name === 'golden') { let v = 0.1; for (let i = 0; i < n; i++) { s.push(v); v = (v + 1 / PHI) % 1; } }
    if (name === 'logistic') { let v = 0.2; for (let i = 0; i < n + 40; i++) { if (i >= 40) s.push(v); v = (1 + ALPHA) * v * (1 - v); } }
    if (name === 'henon') { let a = 0, b = 0; for (let i = 0; i < n + 40; i++) { const c = 1 - 1.4 * a * a + 0.3 * b; b = a; a = c; if (i >= 40) s.push(a); } }
    if (name === 'wave') { const w = ZZ[0] / ZZ[6]; for (let i = 0; i < n; i++) s.push(Math.cos(i * w)); }
    if (name === 'drive') {
      let x = 1, y = 1, z = 1; const sg = 10, rh = 28, be = 8 / 3, h = 0.005;
      for (let i = 0; i < (n + 40) * 10; i++) { const dx = sg * (y - x), dy = x * (rh - z) - y, dz = x * y - be * z; x += dx * h; y += dy * h; z += dz * h; if (i % 10 === 0 && i >= 400) s.push(x / 20); }
    }
    if (name === 'beat') { for (let i = 0; i < n; i++) s.push(0.5 * (Math.cos(i / PHI) + Math.cos(i / ALPHA))); }
    if (name === 'primes') {
      const P = []; for (let k = 2; P.length < n + 1; k++) { let ok = true; for (const p of P) { if (p * p > k) break; if (k % p === 0) { ok = false; break; } } if (ok) P.push(k); }
      for (let i = 0; i < n; i++) s.push((P[i + 1] - P[i]) / Math.log(P[i + 1]));
    }
    if (name === 'chaos') { const r = 4 - 1 / ZZ[0]; let v = 0.3; for (let i = 0; i < n + 40; i++) { if (i >= 40) s.push(v); v = r * v * (1 - v); } }
    if (name === 'tent') { let v = 0.2; for (let i = 0; i < n + 40; i++) { if (i >= 40) s.push(v); v = PHI * Math.min(v, 1 - v); } }
    if (name === 'triad') { for (let i = 0; i < n; i++) s.push((Math.cos(i / PHI) + Math.cos(i / ALPHA) + Math.cos(i / DELTA)) / 3); }
    if (name === 'height') {
      let x = 1, y = 1, z = 1; const sg = 10, rh = 28, be = 8 / 3, h = 0.005;
      for (let i = 0; i < (n + 40) * 10; i++) { const dx = sg * (y - x), dy = x * (rh - z) - y, dz = x * y - be * z; x += dx * h; y += dy * h; z += dz * h; if (i % 10 === 0 && i >= 400) s.push(z / 40); }
    }
    if (name === 'kicked') { const K = 1 / PHI; let p = 0.3, q = 0.1; for (let i = 0; i < n + 40; i++) { p = p + K * Math.sin(2 * Math.PI * q) / (2 * Math.PI); q = (q + p) % 1; if (q < 0) q += 1; if (i >= 40) s.push(q); } }
    if (name === 'hailstone') { for (let i = 0; i < n; i++) { let m = 27 + i, c = 0; while (m !== 1 && c < 1000) { m = m % 2 ? 3 * m + 1 : m / 2; c++; } s.push(c / 100); } }
    if (name === 'blend') { let v = 0.2; for (let i = 0; i < n + 40; i++) { v = (1 + ALPHA) * v * (1 - v); if (i >= 40) s.push(0.5 * v + 0.5 * (0.5 + 0.5 * Math.cos(i * ZZ[0] / ZZ[6]))); } }
    const g = name.match(/^([rcn])(\d+)$/);
    if (g) {
      const L = +g[2], q = x => x - Math.floor(x);
      if (g[1] === 'r') { const r = 3.57 + 0.43 * q(ZZ[L % 7] * PHI * L); let v = 0.3; for (let i = 0; i < n + 40; i++) { if (i >= 40) s.push(v); v = r * v * (1 - v); } }
      if (g[1] === 'c') { const m = Math.min(4, 2 + Math.floor((L - 2) / 3)), w = []; for (let j = 0; j < m; j++) w.push(0.2 + 1.3 * q((L + j + 1) * PHI * PHI / (j + 2))); for (let i = 0; i < n; i++) s.push(w.reduce((a, o) => a + Math.cos(i * o), 0) / m); }
      if (g[1] === 'n') { const d = 1 + Math.floor((L - 4) / 3), r = 4 - 1 / ZZ[L % 7]; let v = 0.21; for (let i = 0; i < n + 40; i++) { if (i >= 40) s.push(v); for (let k = 0; k < d; k++) { v = PHI * Math.min(v, 1 - v); v = r * v * (1 - v); } } }
    }
    return s.slice(0, n);
  }
  /* levels: a level opens when the line has mastered all but one puzzle of the levels before it (see unlocked) */
  const TASKS = [
    { id: 'golden', level: 1, name: 'golden turns', about: 'a point stepping 1/φ round a circle' },
    { id: 'logistic', level: 1, name: 'growth and crowding', about: 'the logistic map at r = 1 + α' },
    { id: 'henon', level: 1, name: 'folded orbit', about: 'the Hénon map' },
    { id: 'wave', level: 1, name: 'zeta wave', about: 'a cosine whose pace is γ₁/γ₇' },
    { id: 'drive', level: 1, name: 'its own drive', about: 'the Lorenz flow that drives Axia' },
    { id: 'beat', level: 1, name: 'two-tone beat', about: 'two waves at paces 1/φ and 1/α' },
    { id: 'primes', level: 1, name: 'prime gaps', about: 'gaps between primes, scaled by log p' },
    { id: 'chaos', level: 2, name: 'full chaos', about: 'the logistic map at r = 4 − 1/γ₁' },
    { id: 'tent', level: 2, name: 'golden tent', about: 'a tent map with slope φ' },
    { id: 'triad', level: 2, name: 'three-tone chord', about: 'waves at paces 1/φ, 1/α and 1/δ' },
    { id: 'height', level: 2, name: 'height of its drive', about: 'the hidden third axis of the Lorenz flow' },
    { id: 'kicked', level: 2, name: 'kicked rotor', about: 'the standard map with kick 1/φ' },
    { id: 'hailstone', level: 3, name: 'hailstones', about: 'how long 3n + 1 takes to fall to 1' },
    { id: 'blend', level: 3, name: 'blended worlds', about: 'growth and a zeta wave mixed together' }
  ];
  /* beyond level 3 the puzzles are made from Axia's own numbers, three to a level, without end:
     a growth map, a chord of waves (that needs more memory as levels rise) and maps nested ever deeper */
  const LEVELS = Infinity, FIXED = 3, MASTER = 0.95, OPEN_SHARE = 0.85;
  function upTo(level) {
    for (let L = FIXED + 1; L <= (level || 1); L++) {
      if (TASKS.some(t => t.level === L)) continue;
      const m = Math.min(4, 2 + Math.floor((L - 2) / 3)), d = 1 + Math.floor((L - 4) / 3);
      TASKS.push({ id: 'r' + L, level: L, name: `growth ${L}`, about: `the logistic map at an r set by zeta zero ${L % 7 + 1}` });
      TASKS.push({ id: 'c' + L, level: L, name: `chord ${L}`, about: `${m} waves with paces from φ` });
      TASKS.push({ id: 'n' + L, level: L, name: `nest ${L}`, about: `a golden tent inside a growth map, ${d} deep` });
    }
    return TASKS.length;
  }
  function indexOf(id) { const m = String(id).match(/^[rcn](\d+)$/); if (m) upTo(+m[1]); return TASKS.findIndex(t => t.id === id); }
  /* the indices of the puzzles open at a level */
  function open(level) { upTo(level); const out = []; TASKS.forEach((t, k) => { if (t.level <= (level || 1)) out.push(k); }); return out; }
  /* the next level opens once most open puzzles (85%) are mastered on unseen cases */
  function ready(mind, level) { const ks = open(level); const m = ks.filter(k => skill(mind[k] || ['x', 0], k, true) >= MASTER).length; return m >= Math.ceil(OPEN_SHARE * ks.length); }
  /* 128 cases to learn from, and the next 128, never seen while learning, to check real understanding */
  const N = 128;
  const DATA = {};
  function pack(s) { const X = [], Y = []; for (let i = MAX_INPUTS; i < s.length; i++) { const x = []; for (let j = 1; j <= MAX_INPUTS; j++) x.push(s[i - j]); X.push(x); Y.push(s[i]); } const m = Y.reduce((a, b) => a + b, 0) / Y.length; const v = Y.reduce((a, b) => a + (b - m) * (b - m), 0) / Y.length; return { X, Y, v: v || 1 }; }
  function dataOf(k) {
    const t = TASKS[k]; if (!t) return null;
    if (!DATA[t.id]) { const s = series(t.id, 2 * N + 2 * MAX_INPUTS); DATA[t.id] = { learn: pack(s.slice(0, N + MAX_INPUTS)), check: pack(s.slice(N, 2 * N + 2 * MAX_INPUTS)) }; }
    return DATA[t.id];
  }
  function data() { return TASKS.map((t, k) => dataOf(k)); }
  /* skill on one puzzle: the share of its variation the formula explains (R², 0 to 1); test = on the unseen cases */
  function skill(e, k, test) {
    const D0 = dataOf(k); if (!D0) return 0; const d = D0[test ? 'check' : 'learn']; let se = 0;
    for (let i = 0; i < d.Y.length; i++) { const r = safe(e, d.X[i]) - d.Y[i]; se += r * r; }
    return Math.max(0, Math.min(1, 1 - se / d.Y.length / d.v));
  }
  function baseline() { return TASKS.map(() => ['x', 0]); }      /* "tomorrow is like today" */
  /* intellect at a level: mean skill over the open puzzles; skills lists every puzzle (closed ones as 0) */
  function score(mind, test, level) {
    const ks = open(level), sk = TASKS.map((t, k) => ks.includes(k) ? skill(mind[k] || ['x', 0], k, test) : 0);
    return { skills: sk, iq: ks.reduce((a, k) => a + sk[k], 0) / ks.length, size: ks.reduce((a, k) => a + size(mind[k] || ['x', 0]), 0), level: level || 1 };
  }

  const api = { TASKS, LEVELS, FIXED, MASTER, OPEN_SHARE, BASE, EXTRA, MAX_INPUTS, LANG0, words, upTo, indexOf, open, ready, OPS, CONST, MAX_SIZE, ev: safe, size, show, grow, mutateExpr, crossover, series, data, skill, score, baseline, clone };
  root.AxiaIntellect = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
