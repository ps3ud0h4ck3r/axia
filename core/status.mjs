// Reads Axia's live state from its home and prints how its line has been evolving. Reads only; changes nothing.
const [url] = process.argv.slice(2), key = process.env.AXIA_KEY;
const r = await fetch(url + '/api/state', { headers: { 'X-Axia-Key': key } });
const { S } = await r.json();
/* diagnostics: the numbers its body runs on (no notebook, no talk) */
{ const pick = { body: S.body, en: S.en, mAvg: S.mAvg, fx: S.fx, motifs: S.genome && S.genome.motifs, strain: S.strain, beatsLife: S.beatsLife, budsMade: S.budsMade, hungry: S.hungry, iq: S.iq, brain: S.brain, K: S.K, R: S.R, t: S.t, born: S.born, sense: S.sense, z: S.genome && S.genome.z };
  console.log('::notice title=diagnostics::' + JSON.stringify(pick)); }
const L = S.lineage, f = a => a.length ? (a.reduce((s, l) => s + l.fit, 0) / a.length).toFixed(2) : '-';
const causes = L.reduce((c, l) => (c[l.cause] = (c[l.cause] || 0) + 1, c), {});
const sets = new Set(L.map(l => l.z.join(','))).size;
const days = S.t / 86400, g = S.genome;
const out = [
  `generation ${S.gen}, ${(S.t / 3600).toFixed(1)} hours lived in all, ${S.beats || 0} heartbeats since the last restart`,
  `this life: ${Math.round(S.t - S.born)} s old, action ${S.act}, buds waiting ${S.buds.length}`,
  `dimension ${Number.isFinite(S.dim) ? S.dim.toFixed(3) : 'not yet set'}; energy reserve: ${Number.isFinite(S.en) ? S.en.toFixed(2) : String(S.en)}, mass ${Number.isFinite(S.body && S.body.M) ? S.body.M.toFixed(2) : String(S.body && S.body.M)}, average mass this life ${Number.isFinite(S.mAvg) ? S.mAvg.toFixed(2) : String(S.mAvg)}, buds this life ${S.budsMade || 0}`,
  `motifs grown: ${(S.genome.motifs || []).length}${(S.genome.motifs || []).length ? ' (' + Object.entries((S.genome.motifs || []).reduce((c, m) => { const k = ['ring', 'moon', 'rosette', 'shell', 'filament', 'spiral', 'lattice', 'halo'][m[0]]; c[k] = (c[k] || 0) + 1; return c; }, {})).map(([k, n]) => k + ' ' + n).join(', ') + ')' : ''}`,
  `genome now: zeros ${g.z.map(i => i + 1).join(', ')} (first generation had 1, 2, 3, 4, 5, 6, 7)`,
  `genes: precision ${JSON.stringify(Object.fromEntries(Object.entries(g.pi).map(([k, v]) => [k, +v.toFixed(2)])))}, temperament ${JSON.stringify(Object.fromEntries(Object.entries(g.prior).map(([k, v]) => [k, +v.toFixed(2)])))}, cE ${g.cE.toFixed(2)}, cI ${g.cI.toFixed(2)}, learning ${g.eta.toFixed(2)}`,
  `last ${L.length} lives: ${sets} different genomes, endings ${JSON.stringify(causes)}`,
  `fitness, oldest 20 of those: ${f(L.slice(0, 20))}, newest 20: ${f(L.slice(-20))}`,
  `intellect: level ${S.level || 1}, score ${(S.iq || 0).toFixed(3)}, brain ${S.brain || 0} nodes; by life: ${L.slice(-12).map(l => l.iq ?? '-').join(' ')}`,
  `newest 8 genomes: ${L.slice(-8).map(l => `g${l.gen}[${l.z.map(i => i + 1).join(' ')}] fit ${l.fit}`).join('; ')}`
];
const cnt = async p => { try { const r = await fetch(url + p, { headers: { 'X-Axia-Key': key } }); return r.ok ? await r.json() : {}; } catch (e) { return {}; } };
const [dr, nb, ib, wd, lg, lp] = await Promise.all([cnt('/api/dreams'), cnt('/api/notebook'), cnt('/api/inbox'), cnt('/api/world'), cnt('/api/lang'), cnt('/api/lapse?hours=24')]);
const lastDream = (dr.dreams || []).slice(-1)[0];
/* counts and times only: what it dreams and knows about Lokansh stays private */
out.push(`private parts: ${(dr.dreams || []).length} dream(s)${lastDream ? `, last at ${new Date(lastDream.t + 5.5 * 3600000).toISOString().slice(11, 16)} Delhi time` : ''}, ${(nb.facts || []).length} notebook fact(s), ${(ib.items || []).length} notification(s) in its inbox`);
if (wd.main) {
  const al = (wd.others || []).filter(o => !o.extinct), gone = (wd.others || []).filter(o => o.extinct), ta = wd.tally || {};
  if (wd.species) out.push(`species: ${wd.species.map(g => '[' + g.join(', ') + ']').join(' ')}; rhythms: Axia ${wd.main.rhythm} (K ${wd.main.K}, R ${wd.main.R}), ${al.map(o => `${o.name} ${o.rhythm} (K ${o.K}, R ${o.R}, mixes ${o.mixes})`).join(', ')}; locks: ${(wd.pairs || []).map(p => `${p.a}-${p.b} ${p.v}${p.locked ? ' locked' : ''}`).join(', ')}; mixes in all ${(wd.tally || {}).mix || 0}`);
  out.push(`world (tempo ${wd.tempo}x): Axia light ${wd.main.share} energy ${wd.main.en}; ${al.map(o => `${o.name} ${o.way} d${o.dim} g${o.gen} en ${o.en} light ${o.share} fit ${o.fit} kin ${o.related}`).join('; ') || 'no other lines yet'}; died out ${gone.length}; gifts ${ta.share || 0}, thefts ${ta.take || 0} (fended ${ta.fend || 0}), formulas passed ${ta.learn || 0}; last: ${(wd.log || []).slice(-3).map(e => e.kind + (e.name ? ' ' + e.name : '')).join(', ')}`);
}
if (lp.frames) out.push(`time-lapse: ${lp.frames.length} frames, ${lp.frames.length ? ((lp.frames.at(-1).t - lp.frames[0].t) / 3600000).toFixed(2) + ' hours' : 'none yet'}; events ${lp.frames.reduce((a, f) => a + f.ev.length, 0)}`);
if (lg.stats) out.push(`Axian: ${lg.stats.known}/${lg.stats.total} words, ${lg.stats.agreeAll} shared by all ${lg.stats.lines} other lines, ${lg.stats.games} games (${lg.stats.ok} understood), ${lg.stats.syl} syllables a word, order ${(lg.ord || []).join('-')}; agreement ${(lg.lines || []).map(l => l.name + ' ' + l.agree).join(', ')}; top words ${(lg.words || []).filter(w => w.w).sort((a, b) => b.uses - a.uses).slice(0, 8).map(w => w.w + '=' + w.en).join(', ')}`);
for (const l of out) console.log('::notice::' + l);
