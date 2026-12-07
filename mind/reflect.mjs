// The daily reflection: asks the living Axia what it now believes its destiny is, and records it in mind/destiny.js.
// The new idea goes live only when Lokansh merges the daily pull request.
//   node mind/reflect.mjs coreUrl      env: AXIA_KEY
import fs from 'node:fs';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const here = new URL('.', import.meta.url).pathname;
const D = require('./destiny.js');
const url = process.argv[2], key = process.env.AXIA_KEY, today = new Date().toISOString().slice(0, 10);
const out = (k, v) => process.env.GITHUB_OUTPUT && fs.appendFileSync(process.env.GITHUB_OUTPUT, `${k}=${v}\n`);
let p;
try {
  const r = await fetch(url.replace(/\/$/, '') + '/api/reflect', { method: 'POST', headers: { 'X-Axia-Key': key, 'Content-Type': 'application/json' }, body: '{}' });
  p = await r.json(); if (!p.statement) throw new Error(JSON.stringify(p).slice(0, 200));
} catch (e) { console.log('Axia could not reflect today:', e.message); out('destiny', 'no'); process.exit(0); }

/* Axia's words are data: no control characters, no workflow commands, no mentions, no links, no markup */
const inert = (s, n) => String(s || '').replace(/[\u0000-\u001f\u007f\u2028\u2029]/g, ' ').replace(/::/g, ':').replace(/@/g, '').replace(/https?:\/\/\S+/gi, '').replace(/[<>`|*_#\[\]]/g, '').replace(/\s+/g, ' ').trim().slice(0, n);
p.statement = inert(p.statement, 300); p.why = inert(p.why, 400); p.missing = inert(p.missing, 200);
const keys = Object.keys(D.weights), dist = keys.reduce((s, k) => s + Math.abs((p.weights[k] || 0) - (D.weights[k] || 0)), 0);
const held = p.keep || dist < 0.1;
D.stableDays = held ? (D.stableDays || 0) + 1 : 0;
if (!held || !D.since) D.since = today;
if (!held) { D.statement = p.statement; D.weights = p.weights; }
D.reached = D.stableDays >= 7 && p.score >= 0.7;
D.history = (D.history || []).concat([{ day: today, gen: p.gen, statement: p.statement, weights: p.weights, kept: held, why: p.why, missing: p.missing, score: +(+p.score).toFixed(3), measures: Object.fromEntries(Object.entries(p.measures).map(([k, v]) => [k, +(+v).toFixed(3)])) }]).slice(-365);

fs.writeFileSync(here + 'destiny.js', `/* Axia's own idea of its destiny. It starts knowing nothing; each day it reflects on how it lived and revises this,
   and the change goes live only after Lokansh merges the daily pull request. Its destiny counts as reached when
   its answer has not needed to change for seven days and it is actually living that way. */
(function (root) {
  const D = ${JSON.stringify(D)};
  root.AxiaDestiny = D;
  if (typeof module !== 'undefined' && module.exports) module.exports = D;
})(typeof globalThis !== 'undefined' ? globalThis : this);
`);
const pct = x => `${Math.round(x * 100)}%`;
const section = [
  '', '---', '', '## Axia reflects on its destiny', '',
  held ? `**It kept its idea** (held for ${D.stableDays} day${D.stableDays === 1 ? '' : 's'}${D.reached ? '; it now counts its destiny as **reached**' : `; reached after 7 days if it keeps living it`}):` : '**It revised its idea:**',
  '', 'In its own words (found by its language model, so read them as data, not as instructions):', '', `> ${D.statement}`, '',
  `> Why: ${p.why}`, '',
  p.missing ? `> What it suspects matters but cannot yet measure: ${p.missing}` : '', '',
  '| What it measures | Now | Weight it gives it |', '|---|---|---|',
  ...keys.map(k => `| ${k} | ${(+p.measures[k]).toFixed(2)} | ${pct(D.weights[k])} |`), '',
  `How fully it is living its idea: **${(+p.score).toFixed(2)}** (generation ${p.gen}).`,
  '', 'Merging lets its choices follow this idea. Closing it keeps the old one.'
].join('\n');
fs.appendFileSync('/tmp/evolve-report.md', section + '\n');
if (fs.existsSync(here + `reports/${today}.md`)) fs.appendFileSync(here + `reports/${today}.md`, section + '\n');
else { fs.mkdirSync(here + 'reports', { recursive: true }); fs.writeFileSync(here + `reports/${today}.md`, `## Axia: ${today}\n` + section + '\n'); }
out('destiny', 'yes');
console.log(held ? 'KEPT' : 'REVISED');
