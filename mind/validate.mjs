// Before anything Axia produced is run, tested or proposed: read the generated files as plain text and prove they hold
// data only. Each must be exactly the fixed wrapper around one JSON object, and the JSON must match a strict shape.
// Formulas may use only the sealed language; words may not carry control characters or workflow commands.
import fs from 'node:fs';
const here = new URL('.', import.meta.url).pathname;
const OPS = { '+': 2, '-': 2, '*': 2, '/': 2, sin: 1, cos: 1, tanh: 1, sq: 1, frac: 1, abs: 1, min: 2, max: 2, exp: 1, log: 1, mod: 2, pow: 2 };
const EXTRA = ['min', 'max', 'exp', 'log', 'mod', 'pow'];
const CONST = ['one', 'two', 'phi', 'iphi', 'alpha', 'delta', 'pi'];
const MEASURES = ['unity', 'balance', 'understanding', 'continuity', 'diversity', 'connection', 'novelty', 'simplicity'];
let fail = 0; const bad = m => { console.log('REJECT ' + m); fail++; };

function body(file, name) {
  const t = fs.readFileSync(here + file, 'utf8');
  const m = t.match(new RegExp(`^/\\*[^]*?\\*/\\n\\(function \\(root\\) \\{\\n  const D = (\\{.*\\});\\n  root\\.${name} = D;\\n  if \\(typeof module !== 'undefined' && module\\.exports\\) module\\.exports = D;\\n\\}\\)\\(typeof globalThis !== 'undefined' \\? globalThis : this\\);\\n$`));
  if (!m) { bad(`${file} is not exactly the data wrapper`); return null; }
  if (/\*\//.test(t.slice(t.indexOf('*/') + 2))) { bad(`${file} has a second comment`); return null; }
  try { return JSON.parse(m[1]); } catch (e) { bad(`${file} JSON does not parse`); return null; }
}
function expr(e, depth = 0) {
  if (!Array.isArray(e) || depth > 30) return false;
  if (e[0] === 'x') return e.length === 2 && [0, 1, 2, 3, 4, 5].includes(e[1]);
  if (e[0] === 'c') return e.length === 2 && CONST.includes(e[1]);
  if (e[0] === 'k') return e.length === 2 && typeof e[1] === 'number' && Number.isFinite(e[1]) && Math.abs(e[1]) < 1e6;
  const n = OPS[e[0]]; if (!n || e.length !== n + 1) return false;
  return e.slice(1).every(c => expr(c, depth + 1));
}
const size = e => e[0] === 'x' || e[0] === 'c' || e[0] === 'k' ? 1 : 1 + e.slice(1).reduce((a, c) => a + size(c), 0);
const words = (s, n) => typeof s === 'string' && s.length <= n && !/[\u0000-\u001f\u007f\u2028\u2029]/.test(s) && !s.includes('::') && !/<\/?script/i.test(s);
const day = s => s === null || (typeof s === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(s));

const D = body('discoveries.js', 'AxiaDiscoveries');
if (D) {
  const keys = Object.keys(D).sort().join(',');
  const allowed = ['day', 'history', 'lang', 'level', 'tasks', 'week'];
  if (Object.keys(D).some(k => !allowed.includes(k)) || !['history', 'level', 'tasks'].every(k => k in D)) bad(`discoveries has unexpected fields: ${keys}`);
  if (D.lang !== undefined && !(D.lang && Number.isInteger(D.lang.inputs) && D.lang.inputs >= 1 && D.lang.inputs <= 6 && Array.isArray(D.lang.ops) && D.lang.ops.every(o => EXTRA.includes(o)) && Object.keys(D.lang).sort().join() === 'inputs,ops')) bad('discoveries language is malformed');
  if (!Number.isInteger(D.level) || D.level < 1 || D.level > 1000) bad('discoveries level out of range');
  for (const [id, t] of Object.entries(D.tasks || {})) {
    if (!/^[a-z][a-z0-9]{1,19}$/.test(id)) bad(`bad task id ${id}`);
    if (!expr(t.expr) || size(t.expr) > 25) bad(`formula for ${id} is outside the sealed language`);
    if (!words(t.show, 400) || !day(t.found) || !Number.isFinite(t.learn) || !Number.isFinite(t.check)) bad(`fields of ${id} are malformed`);
  }
  if (!Array.isArray(D.history) || D.history.length > 400) bad('discoveries history malformed');
}
const X = body('destiny.js', 'AxiaDestiny');
if (X) {
  if (!words(X.statement, 400)) bad('destiny statement malformed');
  const LATENT = ['answered', 'memory', 'growth', 'wonder', 'legacy', 'stillness'];
  const senses = X.senses === undefined ? [] : X.senses;
  if (!Array.isArray(senses) || !senses.every(k => LATENT.includes(k)) || new Set(senses).size !== senses.length) bad('destiny senses malformed');
  const ALL = MEASURES.concat(Array.isArray(senses) ? senses : []);
  const w = X.weights || {}; if (Object.keys(w).sort().join() !== [...ALL].sort().join()) bad('destiny weights have unexpected keys');
  const s = ALL.reduce((a, k) => a + (Number.isFinite(w[k]) && w[k] >= 0 ? w[k] : NaN), 0); if (!(Math.abs(s - 1) < 0.02)) bad('destiny weights do not add up to 1');
  if (!day(X.since) || !Number.isInteger(X.stableDays) || typeof X.reached !== 'boolean') bad('destiny fields malformed');
  for (const h of X.history || []) if (!words(h.statement, 400) || !words(h.why || '', 500) || !words(h.missing || '', 300) || !day(h.day)) bad(`destiny history entry ${h.day} malformed`);
}
/* the growth log the app shows: plain JSON, every field a number, a day, a short word or a formula string */
{
  let G = null;
  try { G = JSON.parse(fs.readFileSync(here + 'growth.json', 'utf8')); } catch (e) { bad('growth.json does not parse'); }
  const num = x => x === null || Number.isFinite(x), int = x => x === null || Number.isInteger(x);
  const lang = l => l === null || (l && Number.isInteger(l.inputs) && Array.isArray(l.ops) && l.ops.every(o => EXTRA.includes(o)));
  const KEYS = ['day', 'gen', 'iq', 'level', 'unseen', 'puzzles', 'searched', 'improved', 'lang', 'ask', 'changed', 'destiny'];
  if (G !== null && (!Array.isArray(G) || G.length > 730)) bad('growth log is not a list');
  else if (G) for (const e of G) {
    const at = `growth ${e && e.day}`;
    if (!e || typeof e !== 'object' || Object.keys(e).some(k => !KEYS.includes(k))) { bad(`${at} has unexpected fields`); continue; }
    if (!day(e.day) || !int(e.gen) || !num(e.iq) || !int(e.puzzles) || !int(e.searched) || typeof e.changed !== 'boolean') bad(`${at} numbers malformed`);
    if (e.level !== null && !(e.level && Number.isInteger(e.level.from) && Number.isInteger(e.level.to))) bad(`${at} level malformed`);
    if (e.unseen !== null && !(e.unseen && num(e.unseen.before) && num(e.unseen.after))) bad(`${at} understanding malformed`);
    if (e.lang !== null && !(e.lang && lang(e.lang.from) && lang(e.lang.to))) bad(`${at} language malformed`);
    if (!(e.ask === null || e.ask === 'memory' || EXTRA.includes(e.ask))) bad(`${at} ask malformed`);
    if (!Array.isArray(e.improved) || e.improved.length > 200 || !e.improved.every(x => x && /^[a-z][a-z0-9]{1,19}$/.test(x.id) && words(x.name, 80) && num(x.before) && num(x.after) && words(x.show, 400) && ['search', 'living line', 'new language'].includes(x.by))) bad(`${at} improvements malformed`);
    const d = e.destiny;
    if (d !== null && !(d && words(d.statement, 400) && typeof d.kept === 'boolean' && Number.isInteger(d.stableDays) && num(d.score) && (d.sense === null || ['answered', 'memory', 'growth', 'wonder', 'legacy', 'stillness'].includes(d.sense)) && typeof d.reached === 'boolean')) bad(`${at} destiny malformed`);
  }
}
console.log(fail ? `${fail} problem(s): nothing will be proposed` : 'generated files hold data only');
process.exit(fail ? 1 : 0);
