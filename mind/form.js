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
  function hsl(h, s, l) {
    h /= 360; const q = l < 0.5 ? l * (1 + s) : l + s - l * s, p = 2 * l - q;
    const f = t => { t = frac(t); return t < 1 / 6 ? p + (q - p) * 6 * t : t < 1 / 2 ? q : t < 2 / 3 ? p + (q - p) * (2 / 3 - t) * 6 : p; };
    return [f(h + 1 / 3), f(h), f(h - 1 / 3)].map(v => Math.round(255 * v));
  }
  /* a fossil: the outline and colour of one generation, as a small SVG */
  function fossil(z, px) {
    const t = traits(z), n = 48, R = (px || 22) / 2, pts = [];
    for (let i = 0; i < n; i++) {
      const a = i / n * Math.PI * 2, r = R * (0.62 + 0.3 * (t.size - 0.85) / 0.35) * (1 + 2.2 * t.fold * Math.cos(t.folds * a + t.twist));
      pts.push(`${(R + r * Math.cos(a)).toFixed(1)},${(R + r * Math.sin(a)).toFixed(1)}`);
    }
    const c = hsl(t.hue, 0.55, 0.58).join(','), l = hsl(t.accent, 0.8, 0.7).join(',');
    return `<svg width="${2 * R}" height="${2 * R}" viewBox="0 0 ${2 * R} ${2 * R}" aria-hidden="true"><polygon points="${pts.join(' ')}" fill="rgba(${c},.55)" stroke="rgba(${c},.95)" stroke-width="1"/><circle cx="${R}" cy="${R}" r="${(R * 0.18).toFixed(1)}" fill="rgb(${l})"/></svg>`;
  }
  const api = { traits, hsl, fossil };
  root.AxiaForm = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
