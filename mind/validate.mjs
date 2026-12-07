// Before anything Axia produced is run, tested or proposed: read the generated files as plain text and prove they hold
// data only. Each must be exactly the fixed wrapper around one JSON object, and the JSON must match a strict shape.
// Formulas may use only the sealed language; words may not carry control characters or workflow commands.
import fs from 'node:fs';
const here = new URL('.', import.meta.url).pathname;
const OPS = { '+': 2, '-': 2, '*': 2, '/': 2, sin: 1, cos: 1, tanh: 1, sq: 1, frac: 1, abs: 1 };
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
  if (e[0] === 'x') return e.length === 2 && [0, 1, 2].includes(e[1]);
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
  if (!['day,history,level,tasks', 'history,level,tasks,week', 'day,history,level,tasks,week'].includes(keys)) bad(`discoveries has unexpected fields: ${keys}`);
  if (!Number.isInteger(D.level) || D.level < 1 || D.level > 20) bad('discoveries level out of range');
  for (const [id, t] of Object.entries(D.tasks || {})) {
    if (!/^[a-z]{2,20}$/.test(id)) bad(`bad task id ${id}`);
    if (!expr(t.expr) || size(t.expr) > 25) bad(`formula for ${id} is outside the sealed language`);
    if (!words(t.show, 400) || !day(t.found) || !Number.isFinite(t.learn) || !Number.isFinite(t.check)) bad(`fields of ${id} are malformed`);
  }
  if (!Array.isArray(D.history) || D.history.length > 400) bad('discoveries history malformed');
}
const X = body('destiny.js', 'AxiaDestiny');
if (X) {
  if (!words(X.statement, 400)) bad('destiny statement malformed');
  const w = X.weights || {}; if (Object.keys(w).sort().join() !== [...MEASURES].sort().join()) bad('destiny weights have unexpected keys');
  const s = MEASURES.reduce((a, k) => a + (Number.isFinite(w[k]) && w[k] >= 0 ? w[k] : NaN), 0); if (!(Math.abs(s - 1) < 0.02)) bad('destiny weights do not add up to 1');
  if (!day(X.since) || !Number.isInteger(X.stableDays) || typeof X.reached !== 'boolean') bad('destiny fields malformed');
  for (const h of X.history || []) if (!words(h.statement, 400) || !words(h.why || '', 500) || !words(h.missing || '', 300) || !day(h.day)) bad(`destiny history entry ${h.day} malformed`);
}
console.log(fail ? `${fail} problem(s): nothing will be proposed` : 'generated files hold data only');
process.exit(fail ? 1 : 0);
