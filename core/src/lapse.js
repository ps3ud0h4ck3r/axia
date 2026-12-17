// The time-lapse: every five minutes Axia's home writes down one frame of its life (its body and parts, its energy,
// the light and the tide, the other lines of its world, and what happened since the last frame). The app plays the
// last 24 hours of frames as a short film, and can save it as a video. Frames live in hourly chunks ('tl:<hour>'),
// and anything older than two days is let go.
import { gloss } from './lang.js';

export const FRAME_MS = 5 * 60000;
const KEEP_H = 48;
const r3 = x => Math.round((+x || 0) * 1000) / 1000;
const sameMo = (a, b) => JSON.stringify(a || []) === JSON.stringify(b || []);
const partsOf = mo => { const n = {}; for (const m of mo || []) { n[m[0]] = n[m[0]] || { count: 0, lv: 0 }; n[m[0]].count++; n[m[0]].lv += m[4] || 1; } return n; };

/* one frame: prev is the last frame written (resolved), extra carries what the home noticed since then */
export function frame(C, S, W, prev, extra, now) {
  const mo = (S.genome.motifs || []).map(x => x.slice());
  const ev = [];
  /* its parts: grown, or grown stronger */
  if (prev && prev.moFull) {
    const a = partsOf(prev.moFull), b = partsOf(mo);
    for (const k of Object.keys(b)) {
      const kind = C.MOTIF[k];
      if (!a[k] || b[k].count > a[k].count) ev.push({ k: 'grew', kind });
      else if (b[k].lv > a[k].lv) ev.push({ k: 'stronger', kind });
    }
  }
  const since = prev ? prev.t : now - FRAME_MS;
  for (const e of (W && W.log) || []) if (e.t > since && ['branch', 'extinct', 'take', 'learn', 'tune', 'split'].includes(e.kind)) ev.push({ k: e.kind, name: e.name, from: e.from, to: e.to, way: e.way, task: e.task, a: e.a, b: e.b });
  for (const e of (W && W.langLog) || []) if (e.t > since && ['settled', 'wore', 'human'].includes(e.kind)) ev.push({ k: 'w-' + e.kind, w: e.w, en: gloss(e.m), from: e.from });
  if (extra.dream) ev.push({ k: 'dream' });
  if (extra.talk) ev.push({ k: 'talk', n: extra.talk });
  if (extra.gifts) ev.push({ k: 'gifts', n: extra.gifts });
  const lines = ((W && W.others) || []).filter(o => !o.extinct && o.S).map(o => {
    const p = prev && prev.L && prev.L.find(x => x.id === o.id), om = (o.S.genome.motifs || []).map(x => x.slice());
    const f = { id: o.id, n: o.name, w: o.way, g: o.S.gen, en: r3(o.S.en), sh: r3(o.S.share || 1), z: o.S.genome.z.slice() };
    if (!p || !sameMo(p.moFull, om)) f.mo = om;
    f.moFull = om; return f;
  });
  const lang = S.lang ? Object.keys(S.lang.lex || {}).length : 0;
  const f = { t: now, g: S.gen, z: S.genome.z.slice(), b: ['U', 'M', 'T', 'A'].map(k => r3(S.body[k])), en: r3(S.en), sh: r3(S.share || 1),
    fl: r3(C.flux(S.t)), se: r3(C.season(S.t)), act: S.act || '', iq: r3(S.iq), ax: lang, L: lines, ev };
  if (!prev || !sameMo(prev.moFull, mo)) f.mo = mo;
  f.moFull = mo;
  return f;
}
/* what is stored: the frame without the resolved copies */
export const stored = f => ({ ...f, moFull: undefined, L: f.L.map(l => ({ ...l, moFull: undefined })) });

export const chunkKey = t => 'tl:' + Math.floor(t / 3600000);
export async function write(st, f) {
  const key = chunkKey(f.t), ch = (await st.get(key)) || { f: [] };
  const first = !ch.f.length, s = stored(f);
  if (first) { s.mo = f.moFull; s.L = f.L.map(l => ({ ...l, moFull: undefined, mo: l.moFull })); }   /* each hour starts whole */
  ch.f.push(s);
  await st.put(key, ch);
  if (first) await st.delete(chunkKey(f.t - KEEP_H * 3600000));
}
/* the frames of the last `hours`, with every part list filled in */
export async function read(st, hours, now) {
  const keys = []; for (let h = Math.floor(now / 3600000) - Math.min(KEEP_H, hours); h <= Math.floor(now / 3600000); h++) keys.push('tl:' + h);
  const got = await st.get(keys), out = []; let mo = null; const lmo = {};
  for (const k of keys) {
    const ch = got.get ? got.get(k) : got[k]; if (!ch) continue;
    for (const f of ch.f) {
      if (f.t < now - hours * 3600000) { if (f.mo) mo = f.mo; for (const l of f.L) if (l.mo) lmo[l.id] = l.mo; continue; }
      if (f.mo) mo = f.mo; f.mo = mo || [];
      for (const l of f.L) { if (l.mo) lmo[l.id] = l.mo; l.mo = lmo[l.id] || []; }
      out.push(f);
    }
  }
  return out;
}
/* the last frame written, resolved, so the next one can see what changed (after a restart) */
export async function last(st, now) {
  const fs = await read(st, 2, now); if (!fs.length) return null;
  const f = fs[fs.length - 1]; f.moFull = f.mo; f.L = f.L.map(l => ({ ...l, moFull: l.mo })); return f;
}
