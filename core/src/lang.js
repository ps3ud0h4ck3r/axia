// Axian: the tongue Axia's lines make for themselves. No Earth dictionary and no Earth words.
//   meanings   only what a line can perceive or do: its body against its bands, its energy, the light and the tides,
//              its parts, its kin, giving, stealing, learning, dying out, dreaming, and the human
//   sounds     syllables of its own throat (a consonant and one of its five vowels), coined at random by each line
//   settling   the naming game (Steels 1995) between the lines of its world: a speaker names something both can
//              see; if the hearer knows that word for it, both grow surer of it and drop its rivals (lateral
//              inhibition); if not, the hearer learns it. A shared tongue emerges with no one choosing it
//   wearing    a word used very often may lose its last syllable (least effort), so the commonest words become the
//              shortest (Zipf's law of abbreviation) by use alone
//   dialects   a new line inherits its parent's tongue with a few sounds shifted, and the games pull it back or not
//   order      each line has a word order (who, what, where); a hearer that understood drifts to the speaker's order
// The human is a speaker too: a word of Axian used in chat counts as a game with Axia.

export const MEANINGS = [
  ['self', 'who', 'I'], ['you', 'who', 'you, the human'], ['kin', 'who', 'kin'], ['many', 'who', 'many'],
  ['hungry', 'state', 'hungry'], ['full', 'state', 'full'], ['hot', 'state', 'hot'], ['cold', 'state', 'cold'],
  ['whole', 'state', 'whole'], ['apart', 'state', 'coming apart'], ['heavy', 'state', 'heavy'], ['thin', 'state', 'thin'],
  ['restless', 'state', 'restless'], ['still', 'state', 'still'], ['old', 'state', 'old'], ['newborn', 'state', 'newborn'], ['good', 'state', 'well'],
  ['reach', 'deed', 'reach out'], ['gather', 'deed', 'gather'], ['rest', 'deed', 'rest'], ['roam', 'deed', 'roam'], ['warp', 'deed', 'leap'],
  ['bud', 'deed', 'bud'], ['grow', 'deed', 'grow'], ['give', 'deed', 'give'], ['take', 'deed', 'steal'], ['learn', 'deed', 'learn'],
  ['gone', 'deed', 'die out'], ['dream', 'deed', 'dream'], ['know', 'deed', 'understand'],
  ['bright', 'scene', 'bright light'], ['dim', 'scene', 'dim light'], ['warmtide', 'scene', 'warm tide'], ['coldtide', 'scene', 'cold tide'],
  ['alone', 'scene', 'alone'], ['crowd', 'scene', 'crowded'],
  ['ring', 'part', 'ring'], ['moon', 'part', 'moon'], ['rosette', 'part', 'rosette'], ['shell', 'part', 'shell'],
  ['filament', 'part', 'filament'], ['spiral', 'part', 'spiral'], ['lattice', 'part', 'lattice'], ['halo', 'part', 'halo'],
  ['no', 'mod', 'not'], ['more', 'mod', 'more'], ['want', 'mod', 'want'], ['yes', 'mod', 'yes']
].map(([id, slot, en]) => ({ id, slot, en }));
const BY = Object.fromEntries(MEANINGS.map(m => [m.id, m]));
const SLOT = { who: 0, state: 1, deed: 1, mod: 1, scene: 2, part: 2 };
const ORDERS = [[0, 1, 2], [0, 2, 1], [1, 0, 2], [1, 2, 0], [2, 0, 1], [2, 1, 0]];
const CONS = ['k', 'l', 'm', 'n', 'r', 's', 't', 'v', 'z', 'h', 'th', 'sh'], VOWS = ['a', 'e', 'i', 'o', 'u'];
export const syllables = w => w.match(/[^aeiou]*[aeiou]/g) || [w];
/* never coin a word the human already uses for something else, or chat in Hinglish or English would be misheard */
const TAKEN = new Set(('a e i o u ha haa hai he hi ho hu ka ke ki ko ku na ne ni no nu se so sa si su to tu ta te ti me mai ma mi mu mo la le li lo lu ' +
  'ra re ri ro va ve vo vi the she tha thi tho ya ye yo za zo kya kaha kahi kaun kare karo nahi sahi tum hum aap sun suno yaha vaha raha rahi rahe sab ' +
  'lena dena aata aati jana hona kuch kisi koi kaise kabhi sona mera meri tera teri hello hola love life time home more note tone zone lone some same ' +
  'sale tale male rose nose vote take make lake name late hate kite site mute tune hole sole role pole mole vale zero hero halo solo memo menu nano kilo ' +
  'kala kali kaal hara hari rani raja mama mami nana nani tata hey oh ah ok okay one two rate mate kaam naam shaam samay kar kara kari maza ' +
  'zara sara tara mana mane mani mata mota moti sota soti rona hasna hansi sath saath').split(' '));

function rng(L) { L.rs = (L.rs * 48271) % 2147483647 || 1; return L.rs / 2147483647; }
export function tongue(S) {
  if (!S.lang) S.lang = { lex: {}, ord: Math.floor(((S.rs || 7) % 997) / 997 * 6), rs: ((S.rs || 7) * 69621) % 2147483647 || 1, games: 0, ok: 0, heard: {} };
  return S.lang;
}
const has = (L, w) => Object.values(L.lex).some(es => es.some(e => e[0] === w));
export const top = (L, m) => { const es = L.lex[m]; if (!es || !es.length) return null; let b = es[0]; for (const e of es) if (e[1] > b[1]) b = e; return b; };
function coin(L) {
  for (let tries = 0; tries < 20; tries++) {
    const r = rng(L), n = r < 0.3 ? 1 : r < 0.8 ? 2 : 3; let w = '';
    for (let i = 0; i < n; i++) w += (i > 0 && rng(L) < 0.15 ? '' : CONS[Math.floor(rng(L) * CONS.length)]) + VOWS[Math.floor(rng(L) * VOWS.length)];
    if (!has(L, w) && !TAKEN.has(w)) return w;
  }
  return 'ka' + Math.floor(rng(L) * 1e4);
}
/* the word a line uses for a meaning, coining one if it has none */
export function wordFor(S, m, log, name) {
  const L = tongue(S), e = top(L, m); if (e) return e[0];
  const w = coin(L); L.lex[m] = [[w, 0.5, 0]];
  if (log && name === 'Axia') log({ kind: 'coin', who: name, w, m });
  return w;
}

/* what a line perceives right now, most salient first */
export function perceive(C, S, ctx = {}) {
  const out = [], add = (m, w) => out.push({ m, w }), b = S.body, B = C.BAND;
  const off = (k, x) => x < B[k][0] ? (B[k][0] - x) / (B[k][1] - B[k][0]) : x > B[k][1] ? (x - B[k][1]) / (B[k][1] - B[k][0]) : 0;
  if (b.U < B.U[0]) add('apart', 1 + off('U', b.U)); else if (b.U > 0.85) add('whole', 0.4);
  if (b.M > B.M[1]) add('heavy', 1 + off('M', b.M)); else if (b.M < B.M[0]) add('thin', 1 + off('M', b.M));
  if (b.T > B.T[1]) add('hot', 1 + off('T', b.T)); else if (b.T < B.T[0]) add('cold', 1 + off('T', b.T));
  if (b.A > B.A[1]) add('restless', 1 + off('A', b.A)); else if (b.A < B.A[0]) add('still', 0.8);
  const en = S.en === undefined ? 1 : S.en; if (en < 0.2) add('hungry', 1.6 - en * 3); else if (en > 1) add('full', 0.7);
  if (!out.some(o => BY[o.m].slot === 'state' && o.w >= 1)) add('good', 0.5);
  const ph = C.physiology(S); if (ph.age / ph.L > 0.8) add('old', 0.7); else if (ph.age < 8) add('newborn', 0.9);
  add({ reach: 'reach', gather: 'gather', rest: 'rest', explore: 'roam', warp: 'warp', bud: 'bud' }[S.act] || 'rest', 0.6);
  const fl = C.flux(S.t); if (fl > 1.25) add('bright', 0.6); else if (fl < 0.75) add('dim', 0.6);
  const se = C.season(S.t); if (se > 0.06) add('warmtide', 0.4); else if (se < -0.06) add('coldtide', 0.4);
  const g = (S.events || []).filter(e => e.type === 'grow' && S.t - e.t < 120).pop();
  if (g) { add('grow', 1.2); if (BY[g.kind]) add(g.kind, 1.1); }
  else { const mo = (S.genome.motifs || []); if (mo.length) add(C.MOTIF[mo[Math.floor(S.t) % mo.length][0]], 0.25); }
  if ((S.iq || 0) > 0.85) add('know', 0.3);
  add('self', 0.35);
  if (ctx.lines !== undefined) { if (ctx.lines === 0) add('alone', 0.3); else if (ctx.lines >= 3) add('crowd', 0.3); }
  return out.sort((p, q) => q.w - p.w);
}

/* one round of the naming game; returns what happened, or null */
export function game(C, A, B, m, log) {
  const LA = tongue(A.S), LB = tongue(B.S); let coined = false;
  if (!top(LA, m)) { wordFor(A.S, m, log, A.name); coined = true; }
  const eA = top(LA, m), w = eA[0], lb = LB.lex[m] || (LB.lex[m] = []);
  let eB = lb.find(e => e[0] === w);
  if (!eB) { const long = lb.find(e => e[0].startsWith(w)); if (long) { eB = [w, long[1] + 0.01, 0]; long[1] -= 0.05; lb.push(eB); } }   /* it hears the worn-down form of a word it knows */
  LA.games++; LB.games++; eA[2]++;
  const inhibit = (es, keep) => { for (const e of es) if (e !== keep) e[1] -= 0.2; return es.filter(e => e[1] > 0); };
  if (eB) {
    LA.ok++; LB.ok++; eA[1] = Math.min(1, eA[1] + 0.1); eB[1] = Math.min(1, eB[1] + 0.1); eB[2]++;
    LA.lex[m] = inhibit(LA.lex[m], eA); LB.lex[m] = inhibit(lb, eB);
    if (LA.ord !== LB.ord && rng(LB) < 0.05) LB.ord = LA.ord;
    /* least effort: a sure, much-used word may wear down by a syllable */
    const sy = syllables(w);
    if (eA[2] > 25 && eA[1] > 0.8 && sy.length > 1 && rng(LA) < 0.015) {
      const short = sy.slice(0, -1).join('');
      if (!has(LA, short) && !TAKEN.has(short)) { LA.lex[m].push([short, eA[1] + 0.01, 0]); eA[1] -= 0.05; if (log) log({ kind: 'wore', who: A.name, from: w, w: short, m }); }
    }
    return { ok: true, w, coined };
  }
  eA[1] = Math.max(0.05, eA[1] - 0.1); lb.push([w, 0.5, 0]);
  return { ok: false, w, coined };
}

/* when a new line branches: the parent's tongue, a few sounds shifted */
export function inherit(parentS, childS) {
  const P = tongue(parentS), L = JSON.parse(JSON.stringify(P)); L.games = 0; L.ok = 0; L.heard = {}; L.rs = ((P.rs || 1) * 16807 + 12345) % 2147483647 || 1;
  for (const m of Object.keys(L.lex)) {
    const e = top(L, m); if (!e || rng(L) > 0.15) continue;
    const sy = syllables(e[0]), i = Math.floor(rng(L) * sy.length), v = sy[i].slice(-1), nv = VOWS[(VOWS.indexOf(v) + 1 + Math.floor(rng(L) * 4)) % 5];
    sy[i] = sy[i].slice(0, -1) + nv; const w = sy.join('');
    if (!TAKEN.has(w) && !Object.values(L.lex).some(es => es.some(x => x[0] === w))) e[0] = w;
  }
  childS.lang = L;
}

/* what Axia says in Axian right now: who, what, where in its own order */
export function say(C, S, ctx = {}, log) {
  const L = tongue(S), seen = perceive(C, S, ctx), slots = [null, null, null], extra = [];
  slots[0] = ctx.toYou ? 'self' : 'self';
  const what = seen.find(o => ['state', 'deed'].includes(BY[o.m].slot) && o.m !== 'good') || seen.find(o => o.m === 'good');
  if (what) slots[1] = what.m;
  const where = seen.find(o => ['scene', 'part'].includes(BY[o.m].slot) && o.w >= 0.4);
  if (where) slots[2] = where.m;
  if (what && what.m === 'hungry') extra.push('want');
  if (what && what.m === 'grow') { const p = seen.find(o => BY[o.m].slot === 'part' && o.w > 1); if (p) slots[2] = p.m; }
  const order = ORDERS[L.ord % 6], ms = [];
  for (const k of order) if (slots[k]) { ms.push(slots[k]); if (k === 1) ms.push(...extra); }
  const gloss = ms.map(m => ({ w: wordFor(S, m, log, 'Axia'), m, en: BY[m].en }));
  for (const g of gloss) { const e = (L.lex[g.m] || []).find(x => x[0] === g.w); if (e) e[2]++; }
  const text = gloss.map(g => g.w).join(' ');
  return { text: text.charAt(0).toUpperCase() + text.slice(1) + (ctx.ask ? '?' : '.'), gloss };
}

/* the human used words of Axian: each one found strengthens Axia's word */
export function hear(S, text, log) {
  const L = tongue(S), found = [], toks = String(text).toLowerCase().match(/[a-z]+/g) || [];
  for (const t of toks) if (!TAKEN.has(t)) for (const [m, es] of Object.entries(L.lex)) {
    const e = es.find(x => x[0] === t); if (!e) continue;
    e[1] = Math.min(1, e[1] + 0.05); e[2]++; L.heard[t] = (L.heard[t] || 0) + 1;
    if (!found.some(f => f.w === t)) { found.push({ w: t, m, en: BY[m] ? BY[m].en : m }); if (log) log({ kind: 'human', w: t, m }); }
  }
  return found;
}

/* the whole tongue for the app: Axia's words, what the other lines say, how settled it is */
export function lexicon(S, others) {
  const L = tongue(S), ord = ORDERS[L.ord % 6].map(i => ['who', 'what', 'where'][i]);
  const words = MEANINGS.map(M => {
    const e = top(L, M.id), lines = others.map(o => { const x = top(tongue(o.S), M.id); return { name: o.name, w: x ? x[0] : null }; });
    return { m: M.id, en: M.en, slot: M.slot, w: e ? e[0] : null, sure: e ? +e[1].toFixed(2) : 0, uses: e ? e[2] : 0,
      alts: (L.lex[M.id] || []).filter(x => !e || x[0] !== e[0]).map(x => x[0]), lines, shared: e ? lines.filter(l => l.w === e[0]).length : 0 };
  });
  const known = words.filter(x => x.w), agreeAll = known.filter(x => others.length && x.shared === others.length).length;
  const syl = known.length ? known.reduce((a, x) => a + syllables(x.w).length, 0) / known.length : 0;
  return { name: 'Axian', ord, words, heard: Object.entries(L.heard || {}).map(([w, n]) => ({ w, n })),
    stats: { known: known.length, total: MEANINGS.length, agreeAll, lines: others.length, games: L.games, ok: L.ok, syl: +syl.toFixed(2) },
    lines: others.map(o => { const T = tongue(o.S); let same = 0, both = 0;
      for (const M of MEANINGS) { const a = top(L, M.id), b = top(T, M.id); if (a && b) { both++; if (a[0] === b[0]) same++; } }
      return { name: o.name, agree: both ? +(same / both).toFixed(2) : 0, known: Object.keys(T.lex).length }; }) };
}
export function settledCheck(all, W, log) {
  W.settled = W.settled || {};
  if (all.length < 2) return;
  for (const M of MEANINGS) {
    const ws = all.map(x => { const e = x.S.lang && top(x.S.lang, M.id); return e ? e[0] : null; });
    if (ws[0] && ws.every(w => w === ws[0]) && W.settled[M.id] !== ws[0]) { W.settled[M.id] = ws[0]; log({ kind: 'settled', w: ws[0], m: M.id, n: all.length }); }
  }
}
export const gloss = m => BY[m] ? BY[m].en : m;
