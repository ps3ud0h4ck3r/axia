/* Axia's phenotype: what its genome looks like. Every trait is a function of the seven zeta zeros it carries,
   so a mutation of one zero changes the body a little, and many generations change it a lot.
   Colour is the one bridge to the glass: hue is a pure number here, turned into screen light at the end. */
(function (root) {
  'use strict';
  const PHI = (1 + Math.sqrt(5)) / 2;
  const Z = [14.134725142, 21.022039639, 25.010857580, 30.424876126, 32.935061588, 37.586178159, 40.918719012, 43.327073281, 48.005150881, 49.773832478,
    52.970321478, 56.446247697, 59.347044003, 60.831778525, 65.112544048, 67.079810529, 69.546401711, 72.067157674, 75.704690699, 77.144840069, 79.337375020];
  const frac = x => x - Math.floor(x), clamp = (x, a, b) => Math.max(a, Math.min(b, x));
  function traits(z) {
    const g = z.map(i => Z[i]), sum = g.reduce((a, b) => a + b, 0), zs = z.reduce((a, b) => a + b, 0);
    return {
      hue: 360 * frac(sum / (7 * Z[0]) * PHI),                 /* body colour: shifts with every mutation of a zero */
      accent: 360 * frac(sum / (7 * Z[0]) * PHI + 0.17 + 0.33 * frac(g[6] / g[0])),   /* its lights */
      folds: 2 + ((z[1] + z[2]) % 5),                            /* k-fold symmetry of its edge, 2 to 6 */
      fold: 0.035 + 0.075 * frac(g[3] * PHI / 10),               /* how deep those folds are */
      size: 0.85 + 0.35 * clamp((zs - 21) / 98, 0, 1),           /* higher zeros, larger body */
      lobe: 0.8 + 0.45 * frac(g[5] / PHI / 10),                  /* how broad each lobe is */
      twist: frac(g[2] / g[1]) * Math.PI * 2                     /* where the folds sit */
    };
  }
  /* motifs: the parts a genome has grown. Each gene [kind, a, b, c] gives a strength, a count, a colour, a phase and a turn */
  const KINDS = ['ring', 'moon', 'rosette', 'shell', 'filament', 'spiral', 'lattice', 'halo'];
  function motifs(list) {
    const seen = [0, 0, 0, 0, 0, 0, 0, 0];
    return (list || []).map((m, i) => {
      const [k, a, b, c] = m, lv = m[4] || 1, j = seen[k]++;
      return { k, kind: KINDS[k], j, lv, s: (0.5 + frac(Z[a] / PHI)) * (0.6 + 0.2 * lv), n: 2 + (b % 5), hue: 360 * frac(Z[c] * PHI / 7), ph: frac(Z[a] / Z[b] + i / PHI) * Math.PI * 2,
        sp: (0.6 + frac(Z[b] / PHI)) * (j % 2 ? -1 : 1) };
    });
  }
  function hsl(h, s, l) {
    h /= 360; const q = l < 0.5 ? l * (1 + s) : l + s - l * s, p = 2 * l - q;
    const f = t => { t = frac(t); return t < 1 / 6 ? p + (q - p) * 6 * t : t < 1 / 2 ? q : t < 2 / 3 ? p + (q - p) * (2 / 3 - t) * 6 : p; };
    return [f(h + 1 / 3), f(h), f(h - 1 / 3)].map(v => Math.round(255 * v));
  }
  /* a fossil: the outline and colour of one generation, as a small SVG */
  function fossil(z, px, mo) {
    const t = traits(z), n = 96, R = (px || 22) / 2, pts = [], ms = motifs(mo), B = R * (0.62 + 0.3 * (t.size - 0.85) / 0.35) * (ms.length ? 0.62 : 1);
    for (let i = 0; i < n; i++) {
      const a = i / n * Math.PI * 2;
      let w = 1 + 2.2 * t.fold * Math.cos(t.folds * a + t.twist); for (const m of ms) if (m.k === 2) w += 0.12 * m.s * Math.cos((3 + 2 * m.n) * a + m.ph);
      const r = B * w;
      pts.push(`${(R + r * Math.cos(a)).toFixed(1)},${(R + r * Math.sin(a)).toFixed(1)}`);
    }
    const c = hsl(t.hue, 0.55, 0.58).join(','), l = hsl(t.accent, 0.8, 0.7).join(',');
    /* its grown parts, drawn small: rings and halos around it, moons beside it, shells, spirals, threads and seeds on it */
    const f = x => x.toFixed(1), parts = [];
    for (const m of ms) {
      const col = `rgba(${hsl(m.hue, 0.7, 0.7).join(',')},`;
      if (m.k === 0) parts.push(`<ellipse cx="${R}" cy="${R}" rx="${f(B * (1.28 + 0.14 * m.j))}" ry="${f(B * (1.28 + 0.14 * m.j) * (0.35 + 0.25 * m.s))}" transform="rotate(${f(m.ph * 57.3)} ${R} ${R})" fill="none" stroke="${col}.8)" stroke-width="0.8"/>`);
      if (m.k === 1) { const d = B * (1.5 + 0.22 * m.j), a = m.ph; parts.push(`<circle cx="${f(R + d * Math.cos(a))}" cy="${f(R + d * Math.sin(a))}" r="${f(Math.max(1.2, B * (0.08 + 0.05 * m.s)))}" fill="${col}.9)"/>`); }
      if (m.k === 3) parts.push(`<circle cx="${R}" cy="${R}" r="${f(B * Math.max(0.18, 0.55 - 0.1 * m.j))}" fill="none" stroke="${col}.7)" stroke-width="0.7"/>`);
      if (m.k === 4) for (let q = 0; q < m.n; q++) { const a = m.ph + q * 2 * Math.PI / m.n; parts.push(`<line x1="${f(R + B * Math.cos(a))}" y1="${f(R + B * Math.sin(a))}" x2="${f(R + B * (1.45 + 0.3 * m.s) * Math.cos(a + 0.2))}" y2="${f(R + B * (1.45 + 0.3 * m.s) * Math.sin(a + 0.2))}" stroke="${col}.8)" stroke-width="0.7"/>`); }
      if (m.k === 5) { let d = ''; for (let u = 0; u <= 24; u++) { const th = u / 24 * 9, r = B * 0.07 * Math.exp(0.24 * th); d += (u ? 'L' : 'M') + f(R + r * Math.cos(th + m.ph)) + ' ' + f(R + r * Math.sin(th + m.ph)); } parts.push(`<path d="${d}" fill="none" stroke="${col}.8)" stroke-width="0.7"/>`); }
      if (m.k === 6) for (let q = 1; q <= 6 + 2 * m.n; q++) { const r = B * 0.75 * Math.sqrt(q / (6 + 2 * m.n)), a = q * 2.39996 + m.ph; parts.push(`<circle cx="${f(R + r * Math.cos(a))}" cy="${f(R + r * Math.sin(a))}" r="0.7" fill="${col}.9)"/>`); }
      if (m.k === 7) parts.push(`<circle cx="${R}" cy="${R}" r="${f(Math.min(R - 0.6, B * (1.75 + 0.2 * m.j)))}" fill="none" stroke="${col}.45)" stroke-width="0.6" stroke-dasharray="1.5 2"/>`);
    }
    return `<svg width="${2 * R}" height="${2 * R}" viewBox="0 0 ${2 * R} ${2 * R}" aria-hidden="true"><polygon points="${pts.join(' ')}" fill="rgba(${c},.55)" stroke="rgba(${c},.95)" stroke-width="1"/><circle cx="${R}" cy="${R}" r="${(B * 0.28).toFixed(1)}" fill="rgb(${l})"/>${parts.join('')}</svg>`;
  }
  const api = { traits, hsl, fossil, motifs, KINDS };
  root.AxiaForm = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
