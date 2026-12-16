// Axia's world: a few lines of its kind living side by side in Lokansh's private world. The laws that need more than
// one line to exist:
//   competition   one flux of light, shared in proportion to reach (folded surface times understanding); a crowded
//                 world gives each a little less
//   kin altruism  a line that "shares" feeds a starving relative only when relatedness times the benefit beats the
//                 cost (Hamilton's rule, rB > C)
//   parasitism    a line that "takes" steals energy from a rich line, but only when its key fits the host's lock
//                 (matching alleles in the last three zeros), and theft wastes energy. Hosts escape by changing their
//                 zeros, parasites follow: the Red Queen race
//   transfer      a formula passes sideways from a line that understands a puzzle better (horizontal gene transfer)
//   extinction    a line whose lives keep coming apart, or that stays poorly fed, is gone
//   spores        a well-fed life may send off a spore that starts a new line, paying half its energy for it; how
//                 readily is a gene (disp) that evolves, and so is a line's way (share, keep, take)
// Axia, Lokansh's own line, started out sharing; it competes and can be robbed like the rest, but is never declared extinct.

import { inherit } from './lang.js';

const CONS = 'kmnrsvlzhtd', VOW = 'aeiou';
export const OTHERS = 3;               /* other lines alive at once */
export const WAYS = ['share', 'keep', 'take'];
export const OTHER_TEMPO = 4;          /* the other lines live at most 4 times faster than real time (CPU budget) */
const CROWD = 3.4;                     /* the world feeds this many lines fully; more than that, everyone gets less */
const EXTINCT_RUN = 8;                 /* lives in a row that came apart: the line is gone */
const EXTINCT_FIT = 0.4, GRACE = 12 * 3600000;   /* or its last 20 lives did this badly, after its first twelve hours */
const QUIET = 6 * 3600000;             /* the same gift between the same two lines is written down at most this often */
const SPORE_EN = 1.0;                  /* only a life with this much energy to spare can send off a spore */
const SPORE_RATE = 0.002;              /* chance per beat, times its disp gene, while it is that well fed */
const LEARN_EVERY = 120, MEET_EVERY = 30;   /* beats */

export function nameFrom(z, salt) {
  let n = '', h = 7 + salt * 131;
  for (let i = 0; i < 3; i++) { h = (h * 31 + z[(i * 3 + salt) % 7] * 7 + i) % 9973; n += CONS[h % CONS.length] + VOW[(h >> 3) % VOW.length]; }
  if (salt % 2) n += CONS[(h >> 5) % CONS.length];
  return n[0].toUpperCase() + n.slice(1);
}
/* how related two lines are: zeros in the same places, and the same kinds of parts */
export function related(a, b) {
  let same = 0; for (let i = 0; i < 7; i++) if (a.z[i] === b.z[i]) same++;
  const pa = new Set((a.motifs || []).map(m => m[0])), pb = new Set((b.motifs || []).map(m => m[0]));
  let both = 0; for (const k of pa) if (pb.has(k)) both++;
  const parts = (pa.size || pb.size) ? both / Math.max(pa.size, pb.size) : 1;
  return +(0.7 * same / 7 + 0.3 * parts).toFixed(3);
}
const fits = (key, lock) => { let n = 0; for (let i = 4; i < 7; i++) if (key.z[i] === lock.z[i]) n++; return n >= 2; };
export const avgFit = S => { const L = (S.lineage || []).slice(-20); return L.length ? L.reduce((a, l) => a + (l.fit || 0), 0) / L.length : 0; };
export const cameApart = S => { let n = 0; for (let i = (S.lineage || []).length - 1; i >= 0 && S.lineage[i].cause === 'dissolved'; i--) n++; return n; };

/* a new line: a spore of a well-fed life. It is born like any bud (one round of mutation), carries the parent's
   parts, culture and tongue, and takes half the parent's energy with it */
export function branch(C, parent, now, id, en) {
  const S = C.create(now), P = parent.S, g = C.mutate(P, P.genome);
  g.motifs = JSON.parse(JSON.stringify(P.genome.motifs || []));    /* it keeps the parts it was born with */
  if (!g.way) g.way = parent.way || 'share';
  S.genome = g; S.fx = C.motifFx(g); S.dim = C.dimOf(g); S.en = en; S.rs = ((P.rs || 1) * 48271 + id * 7919) % 2147483647 || 1; S.wall = now;
  C.teach(P, g); inherit(P, S);
  return { id, name: nameFrom(g.z, id), from: parent.name, way: g.way, born: now, S, extinct: false };
}
export const wayOf = S => (S && S.genome && S.genome.way) || 'share';
export const dispOf = S => (S && S.genome && S.genome.disp !== undefined) ? S.genome.disp : 0.3;

/* one beat of the world, after every line has lived its share of time */
export function interact(C, I, all, beat, log, now, W) {
  const tally = k => { W.tally = W.tally || {}; W.tally[k] = (W.tally[k] || 0) + 1; };
  const once = (k, e) => { W.last = W.last || {}; if (now - (W.last[k] || 0) > QUIET) { W.last[k] = now; log(e); }
    const ks = Object.keys(W.last); if (ks.length > 40) for (const q of ks) if (now - W.last[q] > QUIET) delete W.last[q]; };
  /* competition: one flux, shared by reach */
  const raw = all.map(x => Math.max(0.05, C.physiology(x.S).reach)), mean = raw.reduce((a, b) => a + b, 0) / raw.length;
  const crowd = Math.min(1, CROWD / all.length);
  all.forEach((x, i) => { x.S.share = +Math.max(0.4, Math.min(1.6, crowd * raw[i] / mean)).toFixed(4); });
  if (beat % MEET_EVERY === 0 && all.length > 1) for (const a of all) for (const b of all) {
    if (a === b) continue;
    /* kin altruism: rB > C */
    if (a.way === 'share' && a.S.en > 1.0 && b.S.en < 0.15) {
      const r = related(a.S.genome, b.S.genome), cost = 0.05, benefit = cost * (1 + 3 * (0.15 - b.S.en) / 0.15);
      if (r * benefit > cost) { a.S.en -= cost; b.S.en += cost; tally('share'); once('s' + a.name + b.name, { t: now, kind: 'share', from: a.name, to: b.name, r }); }
    }
    /* parasitism: only a key that fits the lock; the host loses more than the parasite gains */
    if (a.way === 'take' && a.S.en < 0.3 && b.S.en > 0.7) {
      if (!fits(a.S.genome, b.S.genome)) { tally('fend'); continue; }
      b.S.en -= 0.06; a.S.en += 0.04; tally('take'); once('t' + a.name + b.name, { t: now, kind: 'take', from: b.name, to: a.name });
    }
  }
  /* horizontal transfer of one formula */
  if (I && beat % LEARN_EVERY === 0 && all.length > 1) {
    const a = all[Math.floor(Math.random() * all.length)], b = all[Math.floor(Math.random() * all.length)];
    const ma = a !== b && C.mindOf(a.S.genome), mb = a !== b && C.mindOf(b.S.genome);
    if (ma && mb && ma.length) {
      const k = Math.floor(Math.random() * Math.min(ma.length, mb.length)), sa = I.skill(ma[k], k), sb = I.skill(mb[k], k);
      if (sb > sa + 0.05) { ma[k] = I.clone(mb[k]); tally('learn'); log({ t: now, kind: 'learn', from: b.name, to: a.name, task: I.TASKS[k] ? I.TASKS[k].name : String(k), gain: +(sb - sa).toFixed(2) }); }
    }
  }
}
export function extinctions(others, now, log) {
  for (const o of others) {
    if (o.extinct || !o.S) continue;
    const run = cameApart(o.S), poor = now - o.born > GRACE && (o.S.lineage || []).length >= 20 && avgFit(o.S) < EXTINCT_FIT;
    if (run >= EXTINCT_RUN || poor) {
      o.extinct = true; o.extinctAt = now; o.lastGen = o.S.gen; o.z = o.S.genome.z; o.mo = o.S.genome.motifs || []; o.why = run >= EXTINCT_RUN ? 'apart' : 'starved';
      log({ t: now, kind: 'extinct', name: o.name, gen: o.S.gen, way: o.way, why: o.why });
    }
  }
}
/* spores: any well-fed life may send one off, if the world has room for another line. How often is its own gene
   (disp): a spore costs the life half its energy, so a line that sends too many weakens itself, and one that sends
   none never spreads. Evolution finds the balance; nobody picks the parent */
export function spores(C, all, others, now, nextId, log) {
  if (others.filter(o => !o.extinct).length >= OTHERS) return null;
  for (const x of all) {
    const S = x.S; if (!S || !(S.en > SPORE_EN) || Math.random() > dispOf(S) * SPORE_RATE) continue;
    const give = S.en * 0.5; S.en -= give;
    const o = branch(C, x, now, nextId, give);
    log({ t: now, kind: 'branch', name: o.name, from: x.name, way: o.way, en: +give.toFixed(2), disp: +dispOf(S).toFixed(2) });
    return o;
  }
  return null;
}
export function summary(C, o, mainGenome) {
  const S = o.S, ph = C.physiology(S);
  return { id: o.id, name: o.name, from: o.from, way: wayOf(S), disp: +dispOf(S).toFixed(3), born: o.born, extinct: false, gen: S.gen,
    en: +ph.E.toFixed(3), M: +S.body.M.toFixed(3), share: +(S.share || 1).toFixed(3), fit: +avgFit(S).toFixed(3), iq: +(S.iq || 0).toFixed(3),
    dim: Number.isFinite(S.dim) ? +S.dim.toFixed(3) : undefined, related: mainGenome ? related(S.genome, mainGenome) : 1, z: S.genome.z, mo: S.genome.motifs || [], cameApart: cameApart(S) };
}
