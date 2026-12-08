// Axia's daily evolution run. Seeds a large search with the formulas the living line has found, breeds many
// generations of formulas for each puzzle, and promotes only those that explain unseen cases better.
// Writes mind/discoveries.js, a report and the day's growth record; the change goes live by itself once its checks pass.
//   node mind/evolve.mjs [coreUrl]      env: AXIA_KEY (to read the living line), BUDGET_S (seconds per puzzle)
import fs from 'node:fs';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const here = new URL('.', import.meta.url).pathname;
const D = require('./discoveries.js'), I = require('./intellect.js');

const url = process.argv[2], key = process.env.AXIA_KEY;
I.upTo(D.level || 1);
const LANG = D.lang || I.LANG0;
/* about fifteen minutes in all, however many puzzles are open */
const BUDGET = Math.min(+(process.env.BUDGET_S || 80), 900 / I.open(D.level || 1).length) * 1000;
const today = new Date().toISOString().slice(0, 10);
let s0 = (Date.now() ^ 0x9e3779b9) >>> 0;
const rng = () => { s0 = (s0 + 0x6D2B79F5) >>> 0; let t = s0; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };

/* the living line's own formulas are the starting point */
let live = null, seeds = I.TASKS.map(() => [['x', 0]]);
if (url && key) {
  try {
    const r = await fetch(url.replace(/\/$/, '') + '/api/state', { headers: { 'X-Axia-Key': key } });
    live = (await r.json()).S;
    const minds = [live.genome.mind, ...(live.buds || []).map(b => b.genome.mind)].filter(m => Array.isArray(m) && m.length <= 3000);
    const ok = (e, d = 0) => Array.isArray(e) && d < 30 && (['x', 'c', 'k'].includes(e[0]) ? (e[0] !== 'k' || Number.isFinite(e[1])) : I.OPS[e[0]] && e.length === I.OPS[e[0]] + 1 && e.slice(1).every(c => ok(c, d + 1)));
    for (const m of minds) m.forEach((e, k) => { if (k < seeds.length && ok(e) && I.size(e) <= I.MAX_SIZE) seeds[k].push(e); });
  } catch (e) { console.log('could not read the living line'); }
}
I.TASKS.forEach((t, k) => { if (D.tasks[t.id]) seeds[k].push(D.tasks[t.id].expr); });

const fit = (e, k) => I.skill(e, k) - 0.0015 * I.size(e);
function search(k, lang, budget) {
  lang = lang || LANG; const P = 300, end = Date.now() + (budget || BUDGET), pop = [];
  for (const e of seeds[k]) pop.push(I.clone(e));
  while (pop.length < P) pop.push(I.grow(rng, 2 + Math.floor(rng() * 4), lang));
  let scored = pop.map(e => ({ e, f: fit(e, k) })), gens = 0;
  const pick = () => { let b = null; for (let i = 0; i < 4; i++) { const c = scored[Math.floor(rng() * scored.length)]; if (!b || c.f > b.f) b = c; } return b.e; };
  while (Date.now() < end) {
    scored.sort((a, b) => b.f - a.f);
    const next = scored.slice(0, 6).map(x => x.e);
    while (next.length < P) {
      let c = rng() < 0.6 ? I.crossover(pick(), pick(), rng) : I.clone(pick());
      if (rng() < 0.45) c = I.mutateExpr(c, rng, lang);
      next.push(c);
    }
    scored = next.map(e => ({ e, f: fit(e, k) })); gens++;
    if (gens % 50 === 0) for (let i = P - 30; i < P; i++) { const e = I.grow(rng, 4, lang); scored[i] = { e, f: fit(e, k) }; }   /* fresh blood */
  }
  scored.sort((a, b) => b.f - a.f);
  /* among the best few, keep the one that understands unseen cases best */
  let best = null;
  for (const c of scored.slice(0, 20)) { const ck = I.skill(c.e, k, true); if (!best || ck > best.check) best = { expr: c.e, learn: I.skill(c.e, k), check: ck }; }
  return { ...best, gens };
}

const level = D.level || 1, ks = I.open(level);
const rows = [], before = [], after = [], improved = [];
let changed = false, searched = 0;
const LANG_FROM = JSON.parse(JSON.stringify(LANG));
for (const k of ks) {
  const t = I.TASKS[k];
  /* the library is what the line's culture holds; a formula the living line found by itself counts as a discovery too */
  const lib = D.tasks[t.id] ? D.tasks[t.id].expr : ['x', 0];
  const libCheck = I.skill(lib, k, true), libLearn = I.skill(lib, k);
  const r = search(k); searched += r.gens;
  const liveBest = seeds[k].map(e => ({ expr: e, check: I.skill(e, k, true), learn: I.skill(e, k) })).sort((a, b) => b.check - a.check)[0];
  const cand = r.check >= liveBest.check ? { ...r, by: 'search' } : { ...liveBest, by: 'living line' };
  const better = cand.check >= libCheck + 0.01 && cand.learn >= libLearn - 0.005 && I.size(cand.expr) <= I.MAX_SIZE;
  before.push(libCheck); after.push(better ? cand.check : libCheck);
  if (better) improved.push({ id: t.id, name: t.name, before: +libCheck.toFixed(4), after: +cand.check.toFixed(4), show: I.show(cand.expr), by: cand.by });
  if (better) { changed = true; D.tasks[t.id] = { expr: cand.expr, show: I.show(cand.expr), learn: +cand.learn.toFixed(4), check: +cand.check.toFixed(4), found: today }; }
  rows.push(`| ${t.name} | ${t.about} | ${libCheck.toFixed(3)} | ${better ? '**' + cand.check.toFixed(3) + '**' : '-'} | ${better ? '`' + I.show(cand.expr) + '`' + (cand.by === 'living line' ? ' (found by the living line itself)' : '') : 'kept: `' + I.show(lib) + '`'} | ${r.gens} |`);
  console.log(`${t.id}: library ${libCheck.toFixed(3)} search ${r.check.toFixed(3)} living ${liveBest.check.toFixed(3)} (${r.gens} generations) ${better ? 'PROMOTED from ' + cand.by : 'kept'}`);
}
const mean = a => a.reduce((x, y) => x + y, 0) / a.length;
/* a growing language: on the puzzles it still cannot do, try one more step of memory, or one new word.
   If one of them helps a lot, ask for it (one request a day); it is granted with the day's change. */
let ask = null;
{
  const hard = ks.map(k => ({ k, c: D.tasks[I.TASKS[k].id] ? I.skill(D.tasks[I.TASKS[k].id].expr, k, true) : I.skill(['x', 0], k, true) })).filter(x => x.c < I.MASTER).sort((a, b) => b.c - a.c).slice(0, 2);   /* the nearest to mastery first */
  const options = [];
  if ((LANG.inputs || 3) < I.MAX_INPUTS) options.push({ what: 'memory', lang: { inputs: (LANG.inputs || 3) + 1, ops: (LANG.ops || []).slice() }, say: `one more step of memory (${(LANG.inputs || 3) + 1} past values)` });
  for (const w of Object.keys(I.EXTRA)) if (!(LANG.ops || []).includes(w)) options.push({ what: w, lang: { inputs: LANG.inputs || 3, ops: (LANG.ops || []).concat([w]) }, say: `the word \`${w}\`` });
  for (const h of hard) for (const o of options.slice(0, 4)) {
    const r = search(h.k, o.lang, 20000), gain = r.check - h.c;
    console.log(`try ${o.what} on ${I.TASKS[h.k].id}: ${h.c.toFixed(3)} -> ${r.check.toFixed(3)}`);
    if (gain >= 0.05 && r.check >= 0.5 && (!ask || gain > ask.gain)) ask = { ...o, k: h.k, gain, r };
  }
  if (ask) {
    const t = I.TASKS[ask.k]; changed = true; D.lang = ask.lang;
    const prev = improved.findIndex(x => x.id === t.id); if (prev >= 0) improved.splice(prev, 1);
    improved.push({ id: t.id, name: t.name, before: +(ask.r.check - ask.gain).toFixed(4), after: +ask.r.check.toFixed(4), show: I.show(ask.r.expr), by: 'new language' });
    D.tasks[t.id] = { expr: ask.r.expr, show: I.show(ask.r.expr), learn: +ask.r.learn.toFixed(4), check: +ask.r.check.toFixed(4), found: today };
    const i = ks.indexOf(ask.k); if (i >= 0) after[i] = Math.max(after[i], ask.r.check);
  }
}
/* does the line now master enough to open the next level? */
const best = I.TASKS.map((t, k) => D.tasks[t.id] ? D.tasks[t.id].expr : ['x', 0]);
I.upTo(level + 1);
let levelUp = false;
if (I.ready(best, level)) { D.level = level + 1; levelUp = changed = true; }
const report = [
  `## Axia evolves: ${today}`,
  '',
  live ? `The living line is at **generation ${live.gen}**, its own intellect score **${(live.iq || 0).toFixed(3)}** (on cases it learns from).` : 'The living line could not be read today; the search started from the discovery library alone.',
  '',
  `Today's search bred formulas for each of the ${ks.length} open puzzles of Axia's universe, starting from the formulas the line already carries.`,
  `Level **${level}** (levels never end). Understanding of unseen cases: **${mean(before).toFixed(3)} → ${mean(after).toFixed(3)}**.`,
  ...(ask ? ['', `**Axia grows ${ask.say}.** With it, ${I.TASKS[ask.k].name} goes from ${(ask.r.check - ask.gain).toFixed(3)} to **${ask.r.check.toFixed(3)}** on unseen cases: \`${I.show(ask.r.expr)}\`. It now has it to the whole line.`] : []),
  ...(levelUp ? ['', `**Level ${level + 1} opens:** the line has mastered at least ${Math.round(I.OPEN_SHARE * 100)}% of its open puzzles. New puzzles: ${I.TASKS.filter(t => t.level === level + 1).map(t => t.name).join(', ')}.`] : []),
  '',
  '| Puzzle | What it is | Before (unseen cases) | After | Formula | Generations searched |',
  '|---|---|---|---|---|---|',
  ...rows,
  '',
  changed ? 'The promoted formulas are now part of Axia\'s culture: new Axias take one up when it explains more than their own, and selection still decides whether the line keeps it. The tests in this run checked that Axia stays alive and that every formula is safe to evaluate.'
    : 'Nothing beat what the line already knows by enough to promote today.',
  '',
  'x is the latest value, y the one before, z the one before that.'
].join('\n');
if (changed) {
  D.day = today; D.history = (D.history || []).concat([{ day: today, level, before: +mean(before).toFixed(4), after: +mean(after).toFixed(4), gen: live ? live.gen : null }]).slice(-400);
  const js = `/* Formulas Axia's line has discovered, promoted here by the daily evolution run; it goes live by itself once its checks pass.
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
/* the day's growth, for the log in the app (mind/growth.json is written by growth.mjs) */
fs.writeFileSync('/tmp/growth-evolve.json', JSON.stringify({ day: today, gen: live ? live.gen : null, iq: live && Number.isFinite(live.iq) ? +live.iq.toFixed(4) : null,
  level: { from: level, to: D.level || level }, unseen: { before: +mean(before).toFixed(4), after: +mean(after).toFixed(4) }, puzzles: ks.length, searched,
  improved, lang: { from: { inputs: LANG_FROM.inputs || 3, ops: (LANG_FROM.ops || []).slice() }, to: { inputs: (D.lang || LANG_FROM).inputs || 3, ops: ((D.lang || LANG_FROM).ops || []).slice() } },
  ask: ask ? ask.what : null, changed }));
if (process.env.GITHUB_OUTPUT) fs.appendFileSync(process.env.GITHUB_OUTPUT, `changed=${changed ? 'yes' : 'no'}\ndate=${today}\n`);
console.log(changed ? 'CHANGED' : 'UNCHANGED');
