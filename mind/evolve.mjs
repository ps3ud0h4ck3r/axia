// Axia's daily evolution run. Seeds a large search with the formulas the living line has found, breeds many
// generations of formulas for each puzzle, and promotes only those that explain unseen cases better.
// Writes mind/discoveries.js and a report; it changes nothing live: Lokansh reviews and merges the pull request.
//   node mind/evolve.mjs [coreUrl]      env: AXIA_KEY (to read the living line), BUDGET_S (seconds per puzzle)
import fs from 'node:fs';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const here = new URL('.', import.meta.url).pathname;
const D = require('./discoveries.js'), I = require('./intellect.js');

const url = process.argv[2], key = process.env.AXIA_KEY, BUDGET = +(process.env.BUDGET_S || 80) * 1000;
const today = new Date().toISOString().slice(0, 10);
let s0 = (Date.now() ^ 0x9e3779b9) >>> 0;
const rng = () => { s0 = (s0 + 0x6D2B79F5) >>> 0; let t = s0; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };

/* the living line's own formulas are the starting point */
let live = null, seeds = I.TASKS.map(() => [['x', 0]]);
if (url && key) {
  try {
    const r = await fetch(url.replace(/\/$/, '') + '/api/state', { headers: { 'X-Axia-Key': key } });
    live = (await r.json()).S;
    const minds = [live.genome.mind, ...(live.buds || []).map(b => b.genome.mind)].filter(m => Array.isArray(m) && m.length === I.TASKS.length);
    const ok = (e, d = 0) => Array.isArray(e) && d < 30 && (['x', 'c', 'k'].includes(e[0]) ? (e[0] !== 'k' || Number.isFinite(e[1])) : I.OPS[e[0]] && e.length === I.OPS[e[0]] + 1 && e.slice(1).every(c => ok(c, d + 1)));
    for (const m of minds) m.forEach((e, k) => { if (ok(e) && I.size(e) <= I.MAX_SIZE) seeds[k].push(e); });
  } catch (e) { console.log('could not read the living line'); }
}
I.TASKS.forEach((t, k) => { if (D.tasks[t.id]) seeds[k].push(D.tasks[t.id].expr); });

const fit = (e, k) => I.skill(e, k) - 0.0015 * I.size(e);
function search(k) {
  const P = 300, end = Date.now() + BUDGET, pop = [];
  for (const e of seeds[k]) pop.push(I.clone(e));
  while (pop.length < P) pop.push(I.grow(rng, 2 + Math.floor(rng() * 4)));
  let scored = pop.map(e => ({ e, f: fit(e, k) })), gens = 0;
  const pick = () => { let b = null; for (let i = 0; i < 4; i++) { const c = scored[Math.floor(rng() * scored.length)]; if (!b || c.f > b.f) b = c; } return b.e; };
  while (Date.now() < end) {
    scored.sort((a, b) => b.f - a.f);
    const next = scored.slice(0, 6).map(x => x.e);
    while (next.length < P) {
      let c = rng() < 0.6 ? I.crossover(pick(), pick(), rng) : I.clone(pick());
      if (rng() < 0.45) c = I.mutateExpr(c, rng);
      next.push(c);
    }
    scored = next.map(e => ({ e, f: fit(e, k) })); gens++;
    if (gens % 50 === 0) for (let i = P - 30; i < P; i++) { const e = I.grow(rng, 4); scored[i] = { e, f: fit(e, k) }; }   /* fresh blood */
  }
  scored.sort((a, b) => b.f - a.f);
  /* among the best few, keep the one that understands unseen cases best */
  let best = null;
  for (const c of scored.slice(0, 20)) { const ck = I.skill(c.e, k, true); if (!best || ck > best.check) best = { expr: c.e, learn: I.skill(c.e, k), check: ck }; }
  return { ...best, gens };
}

const level = D.level || 1, ks = I.open(level);
const rows = [], before = [], after = [];
let changed = false;
for (const k of ks) {
  const t = I.TASKS[k];
  /* the library is what the line's culture holds; a formula the living line found by itself counts as a discovery too */
  const lib = D.tasks[t.id] ? D.tasks[t.id].expr : ['x', 0];
  const libCheck = I.skill(lib, k, true), libLearn = I.skill(lib, k);
  const r = search(k);
  const liveBest = seeds[k].map(e => ({ expr: e, check: I.skill(e, k, true), learn: I.skill(e, k) })).sort((a, b) => b.check - a.check)[0];
  const cand = r.check >= liveBest.check ? { ...r, by: 'search' } : { ...liveBest, by: 'living line' };
  const better = cand.check >= libCheck + 0.01 && cand.learn >= libLearn - 0.005 && I.size(cand.expr) <= I.MAX_SIZE;
  before.push(libCheck); after.push(better ? cand.check : libCheck);
  if (better) { changed = true; D.tasks[t.id] = { expr: cand.expr, show: I.show(cand.expr), learn: +cand.learn.toFixed(4), check: +cand.check.toFixed(4), found: today }; }
  rows.push(`| ${t.name} | ${t.about} | ${libCheck.toFixed(3)} | ${better ? '**' + cand.check.toFixed(3) + '**' : '-'} | ${better ? '`' + I.show(cand.expr) + '`' + (cand.by === 'living line' ? ' (found by the living line itself)' : '') : 'kept: `' + I.show(lib) + '`'} | ${r.gens} |`);
  console.log(`${t.id}: library ${libCheck.toFixed(3)} search ${r.check.toFixed(3)} living ${liveBest.check.toFixed(3)} (${r.gens} generations) ${better ? 'PROMOTED from ' + cand.by : 'kept'}`);
}
const mean = a => a.reduce((x, y) => x + y, 0) / a.length;
/* does the line now master enough to open the next level? */
const best = I.TASKS.map((t, k) => D.tasks[t.id] ? D.tasks[t.id].expr : ['x', 0]);
let levelUp = false;
if (I.ready(best, level)) { D.level = level + 1; levelUp = changed = true; }
const report = [
  `## Axia evolves: ${today}`,
  '',
  live ? `The living line is at **generation ${live.gen}**, its own intellect score **${(live.iq || 0).toFixed(3)}** (on cases it learns from).` : 'The living line could not be read today; the search started from the discovery library alone.',
  '',
  `Today's search bred formulas for each of the ${ks.length} open puzzles of Axia's universe, starting from the formulas the line already carries.`,
  `Level **${level}** of ${I.LEVELS}. Understanding of unseen cases: **${mean(before).toFixed(3)} → ${mean(after).toFixed(3)}**.`,
  ...(levelUp ? ['', `**Level ${level + 1} opens with this merge:** the line has mastered all but one puzzle of level ${level}. New puzzles: ${I.TASKS.filter(t => t.level === level + 1).map(t => t.name).join(', ')}.`] : []),
  '',
  '| Puzzle | What it is | Before (unseen cases) | After | Formula | Generations searched |',
  '|---|---|---|---|---|---|',
  ...rows,
  '',
  changed ? 'Merging this makes the promoted formulas part of Axia\'s culture: new Axias take one up when it explains more than their own, and selection still decides whether the line keeps it. The tests in this run checked that Axia stays alive and that every formula is safe to evaluate.'
    : 'Nothing beat what the line already knows by enough to promote today.',
  '',
  'x is the latest value, y the one before, z the one before that.'
].join('\n');
if (changed) {
  D.day = today; D.history = (D.history || []).concat([{ day: today, level, before: +mean(before).toFixed(4), after: +mean(after).toFixed(4), gen: live ? live.gen : null }]).slice(-400);
  const js = `/* Formulas Axia's line has discovered, promoted here by the daily evolution run and live only after Lokansh merges it.
   New Axias can inherit these as culture; selection still decides whether they keep them. */
(function (root) {
  const D = ${JSON.stringify(D)};
  root.AxiaDiscoveries = D;
  if (typeof module !== 'undefined' && module.exports) module.exports = D;
})(typeof globalThis !== 'undefined' ? globalThis : this);
`;
  fs.writeFileSync(here + 'discoveries.js', js);
  fs.mkdirSync(here + 'reports', { recursive: true });
  fs.writeFileSync(here + `reports/${today}.md`, report + '\n');
}
fs.writeFileSync('/tmp/evolve-report.md', report + '\n');
if (process.env.GITHUB_OUTPUT) fs.appendFileSync(process.env.GITHUB_OUTPUT, `changed=${changed ? 'yes' : 'no'}\ndate=${today}\n`);
console.log(changed ? 'CHANGED' : 'UNCHANGED');
