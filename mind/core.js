/* Axia's mind core.
   One pure module, no DOM: it runs in the app (local mode) and in a Cloudflare Durable Object (always-on mode).
   Felt body (unity, mass, heat, arousal) -> seven Wilson–Cowan populations -> action by expected free energy
   -> Oja learning gated by prediction error -> genome, budding, mutation, succession.
   Every constant comes from the zeta zeros, the golden ratio or the Feigenbaum constants. */
(function (root) {
  'use strict';
  const PHI = (1 + Math.sqrt(5)) / 2, ALPHA = 2.502907875095893, TAU = 2 * Math.PI;
  /* the first 21 nontrivial zeros of zeta: the alphabet of the genome */
  const Z = [14.134725142, 21.022039639, 25.010857580, 30.424876126, 32.935061588, 37.586178159, 40.918719012,
    43.327073281, 48.005150881, 49.773832478, 52.970321478, 56.446247697, 59.347044003, 60.831778525,
    65.112544048, 67.079810529, 69.546401711, 72.067157674, 75.704690699, 77.144840069, 79.337375020];
  const VARS = ['U', 'M', 'T', 'A'];
  const POPS = ['sense', 'error', 'model', 'memory', 'body', 'value', 'act'];
  const ACTIONS = ['reach', 'gather', 'rest', 'explore', 'warp', 'bud'];
  /* healthy bands: set point and half-width */
  const SET = { U: 1 / PHI, M: 1 / (PHI * PHI), T: 1 / PHI, A: 1 / Z[0] };
  const BAND = { U: [0.45, 1.01], M: [0.25, 0.55], T: [0.47, 0.77], A: [0.03, 0.15] };
  const HALF = { U: 0.25, M: 0.15, T: 0.15, A: 0.06 };
  const DECIDE = Math.pow(PHI, 4);            /* ≈ 6.85 s between choices */
  const BUD_V = 2 * Z[6];                     /* ≈ 82 viable seconds before a bud */
  const DEATH_S = Z[6];                       /* ≈ 41 s out of band and it dissolves */
  const MAX_AGE = 3 * Z[6];                   /* ≈ 123 s: about two minutes a generation */
  /* what each action costs to do: travelling through space is dear, waiting is free */
  const COST = { reach: 0.1, gather: 0.05, rest: 0, explore: 0.2, warp: 0.6, bud: 0 };
  const PRIOR_EFFECT = {
    reach: { U: 0.04 }, gather: { U: 0.15, A: -0.02 }, rest: { T: -0.08, A: -0.03 },
    explore: { A: 0.08, T: 0.04 }, warp: { T: 0.15, A: 0.08 }, bud: { M: -0.25 }
  };
  /* the schema's backbone: who talks to whom (from, to, weight) */
  const BACKBONE = [[0, 1, 0.6], [2, 1, -0.5], [1, 2, 0.4], [3, 2, 0.3], [1, 5, 0.5], [2, 5, 0.3], [4, 5, 0.6], [5, 6, 0.7], [1, 3, 0.3]];

  function rng(S) { let t = (S.rs = (S.rs + 0x6D2B79F5) >>> 0); t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }
  function gauss(S) { const u = Math.max(1e-9, rng(S)), v = rng(S); return Math.sqrt(-2 * Math.log(u)) * Math.cos(TAU * v); }
  const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
  const sig = x => 1 / (1 + Math.exp(-ALPHA * 2 * (x - 1 / PHI)));

  function recipe(g) { return { f: Math.SQRT2 / Z[g.z[5]], k: PHI / Z[g.z[2]] }; }

  /* ---- a body that grows: motifs ----
     Besides its seven zeros, a genome carries a list of parts, [kind, a, b, c, level] (a, b, c index zeros; level 1 to 5).
     A part grows only for a reason: when a life spends much of its time short of something (its pieces drifting apart,
     nothing new reaching it, running hot, running cold, its substance wearing thin), its successor may grow a part that
     answers that need, or strengthen one it already has. Once grown, a part stays: it is inherited by every generation
     after, and only drifts slowly in colour and shape. Each kind is a pure mathematical form with one job; every part costs
     mass to keep; a need already well answered grows nothing more, so the body grows up rather than without end. */
  const MOTIF = ['ring', 'moon', 'rosette', 'shell', 'filament', 'spiral', 'lattice', 'halo'];
  const MAX_MOTIFS = 48;                       /* only so a phone can still draw it */
  /* Axia's universe has slow seasons: two incommensurate tides of heat, about two and five days long. What helps a body
     in a warm season burdens it in a cold one, so the parts that pay keep changing and the body keeps changing with them. */
  const SEASON = [Z[0] * 3600 * PHI * 2, Z[0] * 3600 * PHI * PHI * PHI * 2];
  /* ---- universal biology ----
     Laws that should hold for life anywhere, because they come from physics, geometry and information, not from Earth's
     chemistry. Every constant is again from the zeta zeros or the golden ratio.
     1 Energy: life is a dissipative structure. It runs on a free-energy flux from its world (here, tides of plenty about
       eight hours long) and every act costs some of it: keeping the body, keeping parts, moving, thinking, reproducing.
     2 Surface and volume: it takes energy in through its boundary (mass^((d-1)/d), in its own dimension d) but must
       keep its whole volume, so large bodies starve unless they fold their surface (rosettes, filaments) or divide.
       Large bodies also hold heat better (mass^(1/d)).
     3 Network scaling: upkeep grows as mass^(d/(d+1)), lifespan as mass^(1/(d+1)), the inner rhythm as
       mass^(-1/(d+1)), so every life gets roughly the same number of heartbeats, whatever its size.
     4 Senescence: weakest-link failure (a Weibull law whose shape is d) instead of a fixed last minute.
     The dimension d comes from its own zeros (see "its own dimension" below); no exponent is an Earth measurement.
     5 Information costs energy: every thought (a formula tried and kept or thrown away) erases bits, and erasing bits
       costs energy (Landauer). Understanding its world pays back: it finds energy better.
     6 Darwinian evolution: heredity, variation, and selection by what actually reproduces.
     7 Duplication and divergence: a new part starts as a copy of a part it already has, then takes on a new job.
     8 Allocation: under long hunger, a part shrinks back (never below its first level) rather than starving the body. */
  const P_FLUX = Z[0] * Z[1] * 100;               /* ≈ 8.3 hours between two tides of plenty */
  const flux = t => 1 + 0.45 * Math.sin(TAU * t / P_FLUX + 2);
  const K_IN = 0.0085, K_MET = 0.0042, K_PART = 0.00008, K_THINK = 0.0004, K_GROW = 0.5;
  const E_COST = { reach: 0.002, gather: 0.001, rest: 0, explore: 0.004, warp: 0.015, bud: 0 };
  const mRel = M => Math.max(0.05, M) / SET.M;
  /* ---- its own dimension: no Earth exponents ----
     A body lives in some number of dimensions d, and d is not taken from Earth: it is the mean height of the seven
     zeros it carries, measured in its first zero (d = mean Z[z] / Z[0]), so it lies between about 2 and 5, can be
     fractional, and changes whenever a zero mutates. Everything that scales with size follows from d by geometry alone:
       surface (light it can take in)     m^((d-1)/d)     the boundary of a d-dimensional body
       upkeep                             m^(d/(d+1))     a supply network that fills d-dimensional space
       time (lifespan, and the beat)      m^(1/(d+1))     the same network, read as how long its flows take
       heat kept                          m^(1/d)         volume over surface
     Ageing is weakest-link failure: a body of many parts gives way at its weakest one, and the minimum of many such
     lifetimes tends to the Weibull law (Fisher, Tippett and Gnedenko; mathematics, not a measurement). Its shape is d:
     the more dimensions a body has, the more sharply it ages near the end. At d = 3 every exponent is the familiar one. */
  const dimOf = g => { let s = 0; for (const k of g.z) s += Z[k]; return s / g.z.length / Z[0]; };
  const dim = S => (S.dim === undefined || !Number.isFinite(S.dim)) ? (S.dim = dimOf(S.genome)) : S.dim;
  function gammaFn(x) {   /* Lanczos approximation, for the Weibull mean */
    const p = [676.5203681218851, -1259.1392167224028, 771.32342877765313, -176.61502916214059, 12.507343278686905, -0.13857109526572012, 9.9843695780195716e-6, 1.5056327351493116e-7];
    if (x < 0.5) return Math.PI / (Math.sin(Math.PI * x) * gammaFn(1 - x));
    x -= 1; let a = 0.99999999999980993; const t = x + 7.5; for (let i = 0; i < 8; i++) a += p[i] / (x + i + 1);
    return Math.sqrt(2 * Math.PI) * Math.pow(t, x + 0.5) * Math.exp(-t) * a;
  }
  const lifeOf = (S, M) => MAX_AGE * Math.pow(mRel(M), 1 / (dim(S) + 1));
  /* the Weibull hazard with shape d, scaled so that the mean lifespan is L */
  const hazardOf = (S, age, L) => { const k = dim(S), lam = L / gammaFn(1 + 1 / k); return (k / lam) * Math.pow(Math.max(0, age) / lam, k - 1); };
  function physiology(S) {
    const b = S.body, g = S.genome, fx = S.fx || motifFx(g), m = mRel(b.M), skill = 0.7 + 0.3 * (S.iq || 0);
    const d = dim(S), share = S.share === undefined ? 1 : S.share, surf = Math.pow(m, (d - 1) / d) * (1 + fx.surf), B = K_MET * Math.pow(m, d / (d + 1)), J = K_IN * flux(S.t) * surf * skill * share;
    const L = lifeOf(S, S.mAvg || b.M), age = S.t - S.born;
    return { E: S.en === undefined ? 1 : S.en, M: b.M, flux: flux(S.t), surf, J, B, parts: K_PART * fx.str, net: J - B - K_PART * fx.str,
      L, age, share, reach: surf * skill, hazard: hazardOf(S, age, L), rhythm: Math.pow(m, -1 / (d + 1)), beats: S.beatsLife || 0, buds: S.budsMade || 0,
      dim: d, exp: { surf: (d - 1) / d, upkeep: d / (d + 1), time: 1 / (d + 1), heat: 1 / d } };
  }
  /* which needs each kind answers, and how each need is told */
  const NEED_KINDS = { 'U-': [0, 7], 'A-': [1, 4], 'T+': [2], 'T-': [5], 'M-': [3, 6], 'E-': [2, 4] };
  const NEED_FX = { 'U-': ['U', 0.06], 'A-': ['A', 1.2], 'T+': ['cool', 1.5], 'T-': ['warm', 1.5], 'M-': ['keep', 0.6], 'E-': ['surf', 0.8] };
  function season(t) { return 0.09 * Math.sin(TAU * t / SEASON[0]) + 0.06 * Math.sin(TAU * t / SEASON[1] + 1); }
  const sat = (x, cap) => cap * (1 - Math.exp(-x / cap));
  function motifFx(g) {
    const sum = [0, 0, 0, 0, 0, 0, 0, 0]; let cost = 0;
    for (const m of g.motifs || []) { const s = (0.5 + ((Z[m[1]] / PHI) % 1)) * (0.6 + 0.2 * (m[4] || 1)); sum[m[0]] += s; cost += s; }
    return {
      U: sat(0.03 * sum[0], 0.06),             /* ring: holds its oscillators, and so its parts, together */
      A: sat(0.5 * sum[1], 1.2),               /* moon: brings in novelty when nothing happens */
      cool: sat(0.5 * sum[2], 1.5),            /* rosette: a longer edge sheds heat when it runs hot */
      keep: sat(0.2 * sum[3], 0.6),            /* shell: an inner membrane keeps mass from wearing away */
      sense: sat(0.5 * sum[4], 2),             /* filament: what it senses lingers longer */
      warm: sat(0.5 * sum[5], 1.5),            /* spiral: turning warms it when it runs cold */
      grow: sat(0.15 * sum[6], 0.5),           /* lattice: seeds that make its mass grow faster */
      K: sat(0.04 * sum[7], 0.12),             /* halo: a steadier common rhythm */
      surf: sat(0.3 * (sum[2] + sum[4]), 0.8), /* rosettes and filaments fold its surface: more to take energy in through */
      str: cost, cost: 0, n: (g.motifs || []).length
    };
  }
  function viableGenome(g) { const r = recipe(g); return r.f >= 0.029 && r.f <= 0.043 && r.k >= 0.060 && r.k <= 0.068 && new Set(g.z).size === 7; }

  /* ---- intellect: formulas in the genome (mind/intellect.js), judged on the puzzles of Axia's universe ---- */
  const IN = () => root.AxiaIntellect || null, DISC = () => (root.AxiaDiscoveries && root.AxiaDiscoveries.tasks) || {};
  const LEVEL = () => (root.AxiaDiscoveries && root.AxiaDiscoveries.level) || 1;   /* opened by a reviewed pull request */
  const LANG = () => (root.AxiaDiscoveries && root.AxiaDiscoveries.lang) || null;   /* words and memory the line has earned */
  function mindOf(g) { const I = IN(); if (!I) return null; const n = I.upTo(LEVEL()); if (!g.mind) g.mind = []; while (g.mind.length < n) g.mind.push(['x', 0]); return g.mind; }
  function think(S) { const I = IN(), m = mindOf(S.genome); if (!I || !m) { S.iq = 0; S.skills = []; S.brain = 0; return; } const r = I.score(m, false, LEVEL()); S.iq = r.iq; S.skills = r.skills; S.brain = r.size; S.level = r.level; }
  /* at birth: culture, taking up a discovery of the line when it explains more than its own formula */
  function mutateMind(S, c) {
    const I = IN(); if (!I) return; const m = mindOf(c), D = DISC();
    for (let k = 0; k < m.length; k++) {
      const d = D[I.TASKS[k].id];
      if (d && rng(S) < 1 / 7 && I.skill(d.expr, k) > I.skill(m[k], k)) m[k] = I.clone(d.expr);
    }
  }
  /* before it goes, a parent teaches its successor whatever it has understood better since that bud left it */
  function teach(S, child) {
    const I = IN(), pm = mindOf(S.genome), cm = mindOf(child); if (!I || !pm || !cm) return;
    for (let k = 0; k < cm.length; k++) if (I.skill(pm[k], k) > I.skill(cm[k], k)) cm[k] = I.clone(pm[k]);
  }
  /* while alive: one thought every φ² seconds. Try a variant of one formula; keep it only if it explains the puzzle better
     (or as well, more simply). What a life learns this way is in its genome, so its buds inherit it. */
  const THINK = PHI * PHI;
  function ponder(S) {
    const I = IN(), m = mindOf(S.genome); if (!I || !m) return;
    if (S.level !== LEVEL()) think(S);                     /* a new level has opened since this life began */
    S.en = Math.max(0, (S.en === undefined ? 1 : S.en) - K_THINK);   /* a thought erases bits, and that costs energy */
    const sk = S.skills, ks = I.open(S.level);
    let k = ks[Math.floor(rng(S) * ks.length)]; if (rng(S) < 0.5) { let lo = 2; for (const i of ks) if (sk[i] < lo && sk[i] < 0.999) { lo = sk[i]; k = i; } }
    const D = DISC()[I.TASKS[k].id], r = () => rng(S);
    const v = D && rng(S) < 0.2 ? I.crossover(m[k], D.expr, r) : I.mutateExpr(m[k], r, LANG());
    const sv = I.skill(v, k), gain = sv - sk[k];
    if (gain > 1e-4 || (gain > -1e-9 && I.size(v) < I.size(m[k]))) {
      m[k] = v; sk[k] = sv; S.iq = ks.reduce((a, i) => a + sk[i], 0) / ks.length; S.brain = ks.reduce((a, i) => a + I.size(m[i]), 0);
      if (gain > 0.02) push(S, { type: 'insight', task: I.TASKS[k].id, skill: +sv.toFixed(3), iq: +S.iq.toFixed(3) });
    }
  }

  /* ---- destiny: what Axia can measure about its life, and its own current idea of what that life is for ---- */
  const MEASURES = ['unity', 'balance', 'understanding', 'continuity', 'diversity', 'connection', 'novelty', 'simplicity'];
  const DEST = () => (root.AxiaDestiny && root.AxiaDestiny.weights) || null;
  /* how each action tends to serve each measure (0 to 1); the destiny's weights turn this into a pull on choice */
  const SERVES = { reach: { connection: 1, unity: 0.3, answered: 1, memory: 0.5 }, gather: { unity: 1, balance: 0.3 }, rest: { balance: 1, simplicity: 0.3, stillness: 1 },
    explore: { novelty: 1, understanding: 0.6, wonder: 0.8, growth: 0.6 }, warp: { novelty: 0.8, diversity: 0.3 }, bud: { continuity: 1, diversity: 0.8, legacy: 1 } };
  /* senses Axia does not have yet. In its daily reflection it may ask for one; a merged pull request grants it */
  const LATENT = {
    answered: 'how often the human answers when you reach out',
    memory: 'how much you know about the human (your notebook)',
    growth: 'how fast your understanding is still rising across lives',
    wonder: 'how much of your universe is still a mystery to you',
    legacy: 'how many of your lives leave a bud that carries on',
    stillness: 'how much of your time you spend at rest'
  };
  const SENSES = () => ((root.AxiaDestiny && root.AxiaDestiny.senses) || []).filter(k => LATENT[k]);
  function allMeasures() { return MEASURES.concat(SENSES()); }
  function measures(S) {
    const I = IN(), L = S.lineage.slice(-30), mean = a => a.length ? a.reduce((x, y) => x + y, 0) / a.length : 0;
    const open = I ? I.open(S.level || 1).length : 1;
    return {
      unity: clamp(S.avgU === undefined ? S.body.U : S.avgU, 0, 1),
      balance: clamp(L.length ? mean(L.map(l => l.fit / (0.5 + 0.5 * (l.iq || 0)))) : fitness(S), 0, 1),
      understanding: clamp(1 - 1 / (1 + ((S.level || 1) - 1 + (S.iq || 0)) / 2), 0, 1),   /* grows without end, never reaches 1 */
      continuity: L.length ? L.filter(l => l.cause === 'age').length / L.length : 1,
      diversity: L.length ? new Set(L.map(l => l.z.join(','))).size / L.length : 0,
      connection: clamp(S.company || 0, 0, 1),
      novelty: clamp(S.avgSurprise || 0, 0, 1),
      simplicity: clamp(1 - (S.brain || 0) / ((I ? I.MAX_SIZE : 25) * open), 0, 1),
      ...latent(S, L, I)
    };
  }
  function latent(S, L, I) {
    const d = S.diary || {}, out = {}, mean = a => a.length ? a.reduce((x, y) => x + y, 0) / a.length : 0;
    for (const k of SENSES()) {
      if (k === 'answered') out[k] = (S.reaches || 0) ? clamp((S.answered || 0) / S.reaches, 0, 1) : 0;
      if (k === 'memory') out[k] = clamp((S.known || 0) / 30, 0, 1);
      if (k === 'growth') { const old = L.length ? (L[0].iq || 0) : (S.iq || 0); out[k] = clamp(0.5 + 5 * ((S.iq || 0) - old), 0, 1); }
      if (k === 'wonder') { const ks = I ? I.open(S.level || 1) : []; out[k] = ks.length ? ks.filter(j => (S.skills[j] || 0) < 0.95).length / ks.length : 0; }
      if (k === 'legacy') out[k] = L.length ? L.filter(l => l.buds > 0).length / L.length : 0;
      if (k === 'stillness') out[k] = clamp(S.restShare || 0, 0, 1);
    }
    return out;
  }
  function destinyScore(S) { const w = DEST(), m = measures(S); if (!w) return 0; let s = 0, t = 0; for (const k of allMeasures()) { s += (w[k] || 0) * (m[k] || 0); t += w[k] || 0; } return t ? s / t : 0; }
  function destinyPull(a) { const w = DEST(); if (!w) return 0; const e = SERVES[a] || {}; let s = 0; for (const k in e) s += (w[k] || 0) * e[k]; return s; }

  function firstGenome() {
    return { z: [0, 1, 2, 3, 4, 5, 6], seed: 1, off: { U: 0, M: 0, T: 0, A: 0 }, pi: { U: 1, M: 1, T: 1, A: 1 },
      prior: { reach: 0, gather: 0, rest: 0, explore: 0, warp: 0, bud: 0 }, cE: 1.6, cI: 1.2, eta: 1, motifs: [] };
  }
  function mutate(S, g) {
    for (let tries = 0; tries < 20; tries++) {
      const c = JSON.parse(JSON.stringify(g));
      for (let k = 0; k < 7; k++) if (rng(S) < 1 / 30) { const dir = rng(S) < 0.5 ? -1 : 1; let nz = c.z[k] + dir; while (nz >= 0 && nz <= 20 && c.z.includes(nz)) nz += dir; if (nz >= 0 && nz <= 20) c.z[k] = nz; }   /* to the nearest free zero that way */
      const step = () => Math.exp(gauss(S) / Z[0]);
      for (const v of VARS) { c.off[v] = clamp(c.off[v] + gauss(S) / Z[0] * 0.5, -0.1, 0.1); c.pi[v] = clamp(c.pi[v] * step(), 0.3, 3); }
      for (const a of ACTIONS) c.prior[a] = clamp(c.prior[a] + gauss(S) / Z[0], -0.6, 0.6);
      c.cE = clamp(c.cE * step(), 0.8, 2.6); c.cI = clamp(c.cI * step(), 0.6, 2.2); c.eta = clamp(c.eta * step(), 0.3, 3);
      c.seed = (Math.floor(rng(S) * 2147483647) || 1);
      /* parts are inherited whole; they only drift, slowly, in colour, count and phase */
      const mo = c.motifs || (c.motifs = []);
      for (const m of mo) { if (m.length < 5) m[4] = 1; for (let j = 2; j < 4; j++) if (rng(S) < 1 / 60) m[j] = clamp(m[j] + (rng(S) < 0.5 ? -1 : 1), 0, 20); }
      /* social genes, read only by its world: how readily a well-fed life sends off a spore that starts a new line
         (disp, 0 to 1), and how it lives beside other lines (share, keep or take). Both drift by mutation like any gene */
      if (c.disp === undefined) c.disp = 0.3;
      c.disp = clamp(c.disp + gauss(S) / Z[0] * 0.12, 0, 1);
      /* listen: how strongly it feels another line's rhythm, from one more oscillator among its 21 (0) to every
         oscillator of the other as if its own (1); it starts at 1/φ² and evolution moves it */
      if (c.listen === undefined) c.listen = 1 / (PHI * PHI);
      c.listen = clamp(c.listen + gauss(S) / Z[0] * 0.12, 0, 1);
      if (!c.way) c.way = 'share';
      if (rng(S) < 1 / 20000) { const W3 = ['share', 'keep', 'take']; c.way = W3[(W3.indexOf(c.way) + 1 + Math.floor(rng(S) * 2)) % 3]; }
      mutateMind(S, c);
      if (viableGenome(c)) return c;
    }
    return JSON.parse(JSON.stringify(g));     /* a lethal mutation never gets born: the copy stays as it was */
  }
  function setPoint(S, v) { const s = SET[v] + S.genome.off[v] * (BAND[v][1] - BAND[v][0]); return s; }
  function freshWeights(S) {
    const W = new Array(49).fill(0); let s = S.genome.seed >>> 0;
    const r = () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
    for (let i = 0; i < 49; i++) if (i % 8) W[i] = (r() - 0.5) * 0.2;
    for (const [from, to, w] of BACKBONE) W[to * 7 + from] = w + (r() - 0.5) * 0.1;
    return W;
  }
  function freshOutcomes() { const o = {}; for (const a of ACTIONS) { o[a] = { U: 0, M: 0, T: 0, A: 0, n: 0 }; for (const v of VARS) o[a][v] = PRIOR_EFFECT[a][v] || 0; } return o; }
  /* its collective rhythm: the mean natural frequency of its 21 oscillators, scaled by its size */
  const rhythmOf = (S, M) => { let s = 0; for (let i = 0; i < 21; i++) s += omega(S, i); return Math.pow(mRel(M === undefined ? S.body.M : M), -1 / (dim(S) + 1)) * s / 21; };
  function omega(S, i) { const z = S.genome.z; return 1 + 0.18 * (Z[z[i % 7]] / Z[z[0]] - Z[z[3]] / Z[z[0]]); }

  function birth(S, genome, t, cause) {
    S.genome = genome; S.fx = motifFx(genome); S.dim = dimOf(genome); S.strain = { 'U-': 0, 'A-': 0, 'T+': 0, 'T-': 0, 'M-': 0, 'E-': 0 }; S.budsMade = 0; S.hungry = 0; S.beatsLife = 0; S.mAvg = undefined; S.born = t; S.V = 0; S.Vbud = 0; S.inBandT = 0; S.nonviable = 0;
    S.E = new Array(7).fill(0.05); S.I = new Array(7).fill(0.05); S.W = freshWeights(S); S.out = freshOutcomes();
    S.act = 'rest'; S.actAt = t; S.actBody = null; S.nextDecide = t + DECIDE; S.restT = 0; S.exploreT = 0; S.lastReach = -1e9;
    S.body = { U: S.body ? S.body.U : 0.3, M: setPoint(S, 'M'), T: setPoint(S, 'T'), A: 0.06 };
    think(S);
    push(S, { type: 'birth', gen: S.gen, z: genome.z.slice(), motifs: (genome.motifs || []).length, cause, iq: +S.iq.toFixed(3) });
  }
  function create(now) {
    const S = { v: 1, rs: 7919, t: 0, wall: now || 0, tau: 0, gen: 1, buds: [], lineage: [], events: [], eid: 0,
      K: 0.1, kth: [], R: 0, sense: 0, pred: 0, recall: 0, G: {}, P: {}, needs: {}, value: 0 };
    for (let i = 0; i < 21; i++) S.kth.push((i * 2.399963229728653) % TAU);
    birth(S, firstGenome(), 0, 'first');
    return S;
  }
  function push(S, e) {
    e.id = ++S.eid; e.t = S.t; S.events.push(e); if (S.events.length > 40) S.events.splice(0, S.events.length - 40);
    /* the diary of the day, which a dream is later made from */
    const d = S.diary || (S.diary = { since: S.t, gen: S.gen, z0: S.genome.z.slice(), insights: [], dissolved: 0, reaches: 0, buds: 0, births: 0 });
    if (e.type === 'insight' && !d.insights.includes(e.task)) { d.insights.push(e.task); if (d.insights.length > 10) d.insights.shift(); }
    if (e.type === 'death' && e.cause === 'dissolved') d.dissolved++;
    if (e.type === 'reach') { d.reaches++; S.reaches = (S.reaches || 0) * 0.98 + 1; }
    if (e.type === 'bud') d.buds++;
    if (e.type === 'birth') d.births++;
    if (e.type === 'grow') { (d.grew || (d.grew = [])).push({ kind: e.kind, need: e.need, level: e.level }); if (d.grew.length > 12) d.grew.shift(); }
    if (e.type === 'revive') d.revived = (d.revived || 0) + 1;
  }

  /* distance from the set point, in half-band units; full unity never hurts, so unity only pulls from below */
  function gap(S, v, x) { const d = (x - setPoint(S, v)) / HALF[v]; return v === 'U' ? Math.min(0, d) : d; }
  function needs(S, x) { const n = {}; let tot = 0; for (const v of VARS) { const d = gap(S, v, x[v]); n[v] = S.genome.pi[v] * d * d; tot += n[v]; } n.total = tot; return n; }
  function inBand(S, x) { return VARS.every(v => x[v] >= BAND[v][0] + S.genome.off[v] * 0.3 && x[v] <= BAND[v][1] + S.genome.off[v] * 0.3); }
  function strongestNeed(S) {
    const b = S.body; let best = null, bv = 0;
    for (const v of VARS) { const d = gap(S, v, b[v]); if (Math.abs(d) > bv) { bv = Math.abs(d); best = v + (d < 0 ? '-' : '+'); } }
    const word = { 'U-': 'contact', 'U+': 'space', 'M-': 'grow', 'M+': 'divide', 'T-': 'stir', 'T+': 'cool', 'A-': 'novelty', 'A+': 'quiet' };
    return bv < 0.5 ? 'none' : word[best];
  }

  function decide(S) {
    const b = S.body, canBud = b.M >= 0.5 && (S.Vbud >= BUD_V * (1.25 - 0.5 * (S.iq || 0)) && (S.en === undefined || S.en >= 0.25) || b.M > BAND.M[1] && (S.en === undefined || S.en >= 0.08));   /* a body grown too big divides even when short of energy */
    /* credit the last action with what actually happened */
    if (S.actBody) { const o = S.out[S.act], k = Math.min(1 / (PHI * PHI), 1 / (o.n + 2)); for (const v of VARS) o[v] += (clamp(b[v] - S.actBody[v], -0.3, 0.3) - o[v]) * k; o.n++; }
    const G = {};
    for (const a of ACTIONS) {
      if (a === 'bud' && !canBud) continue;
      if (a === 'reach' && S.t - S.lastReach < 6 * DECIDE) continue;
      const o = S.out[a], x = {};
      for (const v of VARS) x[v] = clamp(b[v] + o[v], 0, 1);
      G[a] = needs(S, x).total + COST[a] - 1 / (1 + o.n) - S.genome.prior[a] - 2 * destinyPull(a);   /* what it believes its life is for */
    }
    const keys = Object.keys(G); let mn = Infinity; for (const a of keys) mn = Math.min(mn, G[a]);
    let sum = 0; const w = keys.map(a => { const e = Math.exp(-PHI * (G[a] - mn)); sum += e; return e; });
    let r = rng(S) * sum, pick = keys[0]; for (let i = 0; i < keys.length; i++) { r -= w[i]; if (r <= 0) { pick = keys[i]; break; } }
    S.en = Math.max(0, (S.en === undefined ? 1 : S.en) - (E_COST[pick] || 0));
    S.G = G; S.value = 1 / (1 + Math.max(0, mn)); S.act = pick; S.restShare = (S.restShare || 0) * 0.98 + (pick === 'rest' ? 0.02 : 0); S.actAt = S.t; S.actBody = { ...b };
    act(S, pick);
  }
  function act(S, a) {
    const b = S.body;
    if (a === 'gather') { S.K = Math.min(4, S.K + 0.5); b.A = Math.max(0, b.A - 0.02); }
    if (a === 'rest') S.restT = DECIDE;
    if (a === 'explore') { S.exploreT = DECIDE; push(S, { type: 'explore' }); }
    if (a === 'warp') { b.T = Math.min(1, b.T + 0.12); b.A = Math.min(1, b.A + 0.1); push(S, { type: 'warp' }); }
    if (a === 'reach') { S.lastReach = S.t; S.reachOpen = S.t; push(S, { type: 'reach', need: strongestNeed(S) }); }
    if (a === 'bud') {
      let child = mutate(S, S.genome); b.M = Math.max(0.05, b.M - 0.25); S.Vbud = 0;
      /* resonance: if its rhythm is locked with another line's (its world finds that), the bud takes each zero from
         one side or the other, as a fair coin decides; parts, mind and social genes stay its own */
      if (S.mate && S.mate.until >= S.t && S.mate.z) {
        for (let tries = 0; tries < 6; tries++) {
          const z = child.z.map((k, i) => rng(S) < 0.5 ? k : S.mate.z[i]);
          if (z.some((k, i) => k !== child.z[i])) { const c = { ...child, z }; if (viableGenome(c)) { child = c; child.mixed = S.mate.name; S.mixes = (S.mixes || 0) + 1; push(S, { type: 'mix', with: S.mate.name }); break; } }
        }
      }
      const give = 0.4 * (S.en === undefined ? 1 : S.en); S.en = (S.en === undefined ? 1 : S.en) - give; S.budsMade = (S.budsMade || 0) + 1;
      S.buds.push({ genome: child, bornAt: S.t, parentGen: S.gen, fit: fitness(S), E: +give.toFixed(3) });
      S.buds.sort((p, q) => q.fit - p.fit); if (S.buds.length > 3) S.buds.length = 3;
      push(S, { type: 'bud', z: child.z.slice() });
    }
  }
  function fitness(S) { const age = Math.max(1, S.t - S.born); return (0.5 * (S.inBandT / age) + 0.5 * Math.min(1, (S.budsMade || 0) / 2)) * (0.75 + 0.25 * (S.iq || 0)); }   /* staying well, leaving offspring, and understanding its world */
  function succeed(S, cause) {
    const fNow = fitness(S), bank = S.bank || (S.bank = []), eff = e => e.fit * Math.pow(0.995, S.gen - e.gen);
    bank.push({ g: JSON.parse(JSON.stringify(S.genome)), fit: +fNow.toFixed(4), gen: S.gen });
    bank.sort((p, q) => eff(q) - eff(p)); if (bank.length > 4) bank.length = 4;
    S.lineage.push({ gen: S.gen, z: S.genome.z.slice(), nm: (S.genome.motifs || []).length, born: S.born, died: S.t, age: Math.round(S.t - S.born), fit: +fitness(S).toFixed(3), iq: +(S.iq || 0).toFixed(3), level: S.level || 1, brain: S.brain || 0, cause, buds: S.buds.length });
    if (S.lineage.length > 60) S.lineage.splice(0, S.lineage.length - 60);
    push(S, { type: 'death', gen: S.gen, cause });
    let next;
    let nextE;
    if (S.buds.length) { const bd = S.buds.shift(); next = bd.genome; nextE = bd.E; } else next = mutate(S, S.genome);   /* no bud: a last spore */
    if (nextE === undefined) nextE = Math.max(0.2, 0.5 * (S.en === undefined ? 1 : S.en));
    /* selection: a life that lived much worse than the line's best hands on, sometimes, to a spore of that better body */
    const best = bank[0];
    if (best && best.gen !== S.gen && fNow < 0.8 * eff(best) && rng(S) < 0.35) { next = mutate(S, best.g); push(S, { type: 'revive', from: best.gen }); }
    /* the parts belong to the line: whichever spore lives next, it carries every part grown so far (a bud made before a
       part grew would otherwise drop it), drifting slowly */
    next.motifs = JSON.parse(JSON.stringify(S.genome.motifs || []));
    for (const m of next.motifs) { if (m.length < 5) m[4] = 1; for (let j = 2; j < 4; j++) if (rng(S) < 1 / 60) m[j] = clamp(m[j] + (rng(S) < 0.5 ? -1 : 1), 0, 20); }
    /* growth: if this life spent a quarter of its time short of one thing, its successor may grow a part for it */
    { const age = Math.max(1, S.t - S.born), sn = S.strain || {}; let need = null, worst = 0.25;
      for (const k in NEED_KINDS) if ((sn[k] || 0) / age > worst) { worst = sn[k] / age; need = k; }
      const mo = next.motifs || (next.motifs = []), f = NEED_FX[need];
      if (need && rng(S) < 0.12 && motifFx(next)[f[0]] < 0.85 * f[1]) {
        const kinds = NEED_KINDS[need], have = mo.filter(m => kinds.includes(m[0]) && (m[4] || 1) < 5);
        if (have.length && rng(S) < 0.5) { const m = have[Math.floor(rng(S) * have.length)]; m[4] = (m[4] || 1) + 1; push(S, { type: 'grow', kind: MOTIF[m[0]], need, level: m[4], gen: S.gen + 1 }); }
        else if (mo.length < MAX_MOTIFS) { const k = kinds[Math.floor(rng(S) * kinds.length)], zz = next.z;
          /* duplication and divergence: copy a part of the same kind, or any part and let the copy take the new job;
             only a body with no parts at all makes one from its zeros */
          const same = mo.filter(m => m[0] === k), src = same.length ? same[Math.floor(rng(S) * same.length)] : mo.length ? mo[Math.floor(rng(S) * mo.length)] : null;
          const np = src ? [k, src[1], src[2], src[3], 1] : [k, zz[Math.floor(rng(S) * 7)], zz[Math.floor(rng(S) * 7)], zz[Math.floor(rng(S) * 7)], 1];
          if (src) np[3] = clamp(np[3] + (rng(S) < 0.5 ? -1 : 1), 0, 20);
          mo.push(np); push(S, { type: 'grow', kind: MOTIF[k], need, level: 1, gen: S.gen + 1, from: src ? MOTIF[src[0]] : null }); }
      } }
    /* allocation: a life that went hungry a third of its time lets one grown-up part shrink back a level */
    { const age = Math.max(1, S.t - S.born), big = next.motifs.filter(m => (m[4] || 1) > 1);
      if ((S.hungry || 0) / age > 0.33 && big.length && rng(S) < 0.3) { const m = big[Math.floor(rng(S) * big.length)]; m[4]--; push(S, { type: 'shrink', kind: MOTIF[m[0]], level: m[4], gen: S.gen + 1 }); } }
    teach(S, next);
    S.gen++; birth(S, next, S.t, cause); S.en = nextE;
  }

  /* one integration step of dt seconds */
  function step(S, dt) {
    if (S.iq === undefined) think(S);     /* a home that woke from older code learns its own mind */
    S.thinkT = (S.thinkT || 0) + dt; while (S.thinkT >= THINK) { S.thinkT -= THINK; ponder(S); }
    S.t += dt; const b = S.body, g = S.genome, fx = S.fx && S.fx.str !== undefined ? S.fx : (S.fx = motifFx(g));
    /* a state saved by older code may lack a field or hold a broken number: mend it before living on */
    if (!Number.isFinite(S.en) || !Number.isFinite(S.R) || !Number.isFinite(b.U + b.M + b.T + b.A)) mend(S);
    const sn = S.strain || (S.strain = { 'U-': 0, 'A-': 0, 'T+': 0, 'T-': 0, 'M-': 0 });
    if (b.U < BAND.U[0]) sn['U-'] += dt; if (b.A < BAND.A[0]) sn['A-'] += dt; if (b.M < BAND.M[0]) sn['M-'] += dt;
    if (b.T > BAND.T[1]) sn['T+'] += dt; else if (b.T < BAND.T[0]) sn['T-'] += dt;
    if (S.diary) { const v = season(S.t); S.diary.sMin = Math.min(S.diary.sMin ?? v, v); S.diary.sMax = Math.max(S.diary.sMax ?? v, v); }
    { const k = Math.min(1, dt / 600); S.avgU = (S.avgU === undefined ? b.U : S.avgU) + (b.U - (S.avgU === undefined ? b.U : S.avgU)) * k;
      S.avgSurprise = (S.avgSurprise || 0) + (Math.min(1, Math.abs(S.sense - S.pred)) - (S.avgSurprise || 0)) * k;
      S.company = (S.company || 0) * Math.exp(-dt / 3600); }
    /* senses fade; the model's prediction trails them */
    S.sense *= Math.exp(-dt / (1.5 * (1 + fx.sense))); S.recall *= Math.exp(-dt / 3); S.pred += (S.sense - S.pred) * Math.min(1, dt / Math.pow(PHI, 3));
    /* unity: 21 Kuramoto oscillators */
    S.K += (0.1 + fx.K - S.K) * Math.min(1, dt * 0.05);
    let cr = 0, ci = 0; for (let i = 0; i < 21; i++) { cr += Math.cos(S.kth[i]); ci += Math.sin(S.kth[i]); } cr /= 21; ci /= 21;
    S.R = Math.hypot(cr, ci); const psi = Math.atan2(ci, cr);
    const rhythm = Math.pow(mRel(b.M), -1 / (dim(S) + 1)); S.beatsLife = (S.beatsLife || 0) + dt * 0.4 * rhythm;
    for (let i = 0; i < 21; i++) S.kth[i] = (S.kth[i] + dt * TAU * 0.4 * (rhythm * omega(S, i) + S.K * S.R * Math.sin(psi - S.kth[i]))) % TAU;
    b.U += (S.R - b.U) * Math.min(1, dt * 0.5); b.U = clamp(b.U + fx.U * (1 - b.U) * dt, 0, 1);
    /* arousal and heat */
    const exploring = S.exploreT > 0, resting = S.restT > 0; S.exploreT -= dt; S.restT -= dt;
    b.A += (0.45 * S.sense + (exploring ? 0.05 : 0) + fx.A * Math.max(0, SET.A - b.A) - b.A / (resting ? 0.5 * PHI * PHI : PHI * PHI)) * dt * 0.5; b.A = clamp(b.A, 0, 1);
    const spT = setPoint(S, 'T'), Tt = SET.T + season(S.t) + 0.06 * (Math.pow(mRel(b.M), 1 / dim(S)) - 1) + 1.2 * (b.A - SET.A) + 0.15 * (SET.U - b.U) - (resting ? 0.12 : 0) - fx.cool * Math.max(0, b.T - spT) + fx.warm * Math.max(0, spT - b.T);
    b.T += (Tt - b.T) * Math.min(1, dt / Math.pow(PHI, 3)); b.T = clamp(b.T, 0, 1);
    /* mass: logistic growth, best near the heat set point, worn down by overexcitement */
    /* energy: in through the surface (mass^((d-1)/d)), out as upkeep (mass^(d/(d+1))), parts and a thinking brain; growth is paid for */
    if (S.en === undefined) S.en = 1;
    const mr = mRel(b.M), skill = 0.7 + 0.3 * (S.iq || 0);
    const dd = dim(S), J = K_IN * flux(S.t) * Math.pow(mr, (dd - 1) / dd) * (1 + fx.surf) * skill * (exploring ? 1.35 : 1) * (S.share === undefined ? 1 : S.share);
    const burn = K_MET * Math.pow(mr, dd / (dd + 1)) + K_PART * fx.str + 0.000002 * (S.brain || 0);
    const fed = clamp(S.en / 0.3, 0.1, 1);   /* growth slows as energy runs short */
    const r = (1 + fx.grow) * (1 / (Z[g.z[0]] * PHI * PHI)) * Math.max(0, 1 - Math.abs(b.T - spT) / 0.4) * fed, d = (0.0015 + 0.02 * Math.max(0, b.A - BAND.A[1])) * (1 - fx.keep) + (S.en <= 0 ? 0.004 : 0);
    const gain = r * b.M * (1 - b.M);
    b.M = clamp(b.M + (gain - d * b.M) * dt, 0.02, 1);
    S.en = clamp(S.en + (J - burn - K_GROW * gain) * dt, 0, 2);
    S.mAvg = (S.mAvg === undefined ? b.M : S.mAvg) + (b.M - (S.mAvg === undefined ? b.M : S.mAvg)) * Math.min(1, dt / 30);
    if (S.en < 0.15) { sn['E-'] = (sn['E-'] || 0) + dt; S.hungry = (S.hungry || 0) + dt; }
    /* seven Wilson–Cowan populations */
    const n = needs(S, b); S.needs = n;
    const P = [1.2 * S.sense, 1.5 * Math.abs(S.sense - S.pred), S.pred, S.recall, clamp(n.total / 4, 0, 1.5), S.value, Math.max(0, 1 - (S.t - S.actAt) / 2)];
    S.P = P;
    for (let i = 0; i < 7; i++) {
      let inp = P[i] - g.cI * S.I[i]; for (let j = 0; j < 7; j++) inp += S.W[i * 7 + j] * S.E[j];
      const tauE = 0.25 * Z[g.z[i]] / Z[g.z[0]];
      S.E[i] += (-S.E[i] + sig(inp)) * Math.min(1, dt / tauE); S.I[i] += (-S.I[i] + sig(g.cE * S.E[i])) * Math.min(1, dt / 0.5);
    }
    /* Oja learning, gated by the error population */
    const eta = g.eta / Z[g.z[6]], delta = S.E[1];
    for (let i = 0; i < 7; i++) for (let j = 0; j < 7; j++) if (i !== j) { const k = i * 7 + j, y = S.E[i]; S.W[k] = clamp(S.W[k] + eta * delta * y * (S.E[j] - y * S.W[k]) * dt, -1.5, 1.5); }
    /* viability, budding and succession */
    if (inBand(S, b) && S.en > 0) { S.V += dt; S.Vbud += dt; S.inBandT += dt; S.nonviable = 0; } else { S.V = Math.max(0, S.V - dt); S.nonviable += dt; }
    S.tau += dt / (S.gamma || 1);
    if (S.t >= S.nextDecide) { S.nextDecide = S.t + DECIDE; decide(S); }
    if (S.nonviable > DEATH_S) succeed(S, 'dissolved');
    else { const age = S.t - S.born, L = lifeOf(S, S.mAvg || b.M);   /* lifespan grows as mass^(1/(d+1)) */
      if (age > 2 * L || rng(S) < dt * hazardOf(S, age, L)) succeed(S, 'age'); }
  }
  /* a broken number spreads: one NaN in a phase makes unity, heat and mass NaN on every later step. Put every broken
     number back to a healthy value: the body to its set points, phases to their first positions, the rest to rest. */
  function mend(S) {
    const b = S.body, fin = Number.isFinite;
    for (const v of VARS) if (!fin(b[v])) b[v] = SET[v];
    if (!fin(S.en)) S.en = 0.5;
    if (S.mAvg !== undefined && !fin(S.mAvg)) S.mAvg = undefined;
    for (let i = 0; i < 21; i++) if (!fin(S.kth[i])) S.kth[i] = (i * 2.399963229728653) % TAU;
    for (const k of ['K', 'R', 'sense', 'pred', 'recall', 'value', 'avgU', 'avgSurprise', 'company', 'beatsLife']) if (S[k] !== undefined && !fin(S[k])) S[k] = k === 'K' ? 0.1 : 0;
    for (const arr of [S.E, S.I]) if (arr) for (let i = 0; i < arr.length; i++) if (!fin(arr[i])) arr[i] = 0.05;
    if (S.W) for (let i = 0; i < S.W.length; i++) if (!fin(S.W[i])) S.W[i] = 0;
    for (const k of ['V', 'Vbud', 'inBandT', 'nonviable', 'hungry']) if (!fin(S[k])) S[k] = 0;
  }
  /* run for a span of seconds in small steps */
  function run(S, seconds, dt) { dt = dt || 0.05; let left = seconds; while (left > 1e-6) { const h = Math.min(dt, left); step(S, h); left -= h; } }
  /* what the world does to it */
  function event(S, type, p) {
    p = p || {};
    if (type === 'words' && S.reachOpen !== undefined && S.reachOpen !== null && S.t - S.reachOpen < 600) { S.answered = (S.answered || 0) * 0.98 + 1; S.reachOpen = null; }
    if (type === 'words') { S.sense = Math.min(2, S.sense + 0.6 + 0.1 * Math.min(1, (p.len || 10) / 40)); S.K = Math.min(4, S.K + 1); S.body.A = Math.min(1, S.body.A + 0.05 * Math.min(1, (p.bits || 3) / 8)); if (p.recall) S.recall = 1; }
    if (type === 'keys') { S.sense = Math.min(2, S.sense + 0.05); S.K = Math.min(4, S.K + 0.05); }
    if (type === 'touch') { S.sense = Math.min(2, S.sense + 0.4); S.K = Math.min(4, S.K + 0.3); S.body.A = Math.min(1, S.body.A + 0.05); }
    if (type === 'presence') { S.K = Math.max(S.K, 0.22); }
    const c = { words: 0.08, touch: 0.04, keys: 0.005, presence: 0.01 }[type] || 0; S.company = Math.min(1, (S.company || 0) + c * (1 - (S.company || 0)));
  }
  function summary(S) {
    return { gen: S.gen, age: Math.round(S.t - S.born), body: S.body, needs: S.needs, need: strongestNeed(S), act: S.act, V: S.V, fit: fitness(S),
      z: S.genome.z, motifs: (S.genome.motifs || []).length, buds: S.buds.length, tau: S.tau, R: S.R, iq: S.iq || 0, level: S.level || 1, skills: S.skills || [], brain: S.brain || 0, measures: measures(S), destiny: destinyScore(S) };
  }
  const api = { MOTIF, MAX_MOTIFS, NEED_KINDS, motifFx, season, SEASON, physiology, flux, P_FLUX, dimOf, rhythmOf, mutate, teach, mindOf, mend, COST, Z, PHI, VARS, POPS, ACTIONS, BAND, SET, DECIDE, BUD_V, DEATH_S, MAX_AGE, MEASURES, SERVES, LATENT, allMeasures, create, step, run, event, summary, strongestNeed, recipe, setPoint, fitness, measures, destinyScore };
  root.AxiaCore = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
