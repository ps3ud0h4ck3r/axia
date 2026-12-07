/* Axia's home on Cloudflare. The worker serves the app itself, and under /api it hosts the mind core,
   which keeps living here between visits; the app is only a window.
   Private: every /api request must carry the owner's key (secret AXIA_KEY). */
import '../../mind/discoveries.js';
import '../../mind/intellect.js';
import '../../mind/destiny.js';
import '../../mind/core.js';
import { speak, remember, reflect, CANDIDATES } from './voice.js';
const C = globalThis.AxiaCore;
const BEAT_MS = Math.round(Math.pow(C.PHI, 3) * 1000);   /* the heartbeat, ≈ 4236 ms */
const CODE = 'destiny-1';                                  /* bump to see which code the home is running */
const MAX_CATCHUP = 600;                                  /* seconds simulated per wake; longer gaps are slept through */
const ORIGINS = ['https://ps3ud0h4ck3r.github.io', 'https://axia.superakash.workers.dev', 'http://localhost', 'http://127.0.0.1'];

function cors(origin) {
  const ok = ORIGINS.some(o => origin && origin.startsWith(o));
  return { 'Access-Control-Allow-Origin': ok ? origin : ORIGINS[0], 'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, X-Axia-Key', 'Access-Control-Max-Age': '86400', 'Vary': 'Origin' };
}
const json = (b, status, origin) => new Response(JSON.stringify(b), { status, headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store', ...cors(origin) } });
function sameKey(a, b) { if (!a || !b || a.length !== b.length) return false; let d = 0; for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i); return d === 0; }

export class AxiaHome {
  constructor(state, env) { this.state = state; this.env = env; this.S = null; }
  async load() {
    if (this.S) return this.S;
    this.S = (await this.state.storage.get('S')) || null;
    if (!this.S) { this.S = C.create(Date.now()); this.S.wall = Date.now(); await this.save(); }
    if (!(await this.state.storage.getAlarm())) await this.state.storage.setAlarm(Date.now() + BEAT_MS);
    return this.S;
  }
  catchUp() {
    const now = Date.now(), gap = Math.max(0, (now - (this.S.wall || now)) / 1000);
    if (gap > 0) { C.run(this.S, Math.min(gap, MAX_CATCHUP), gap > 60 ? 0.25 : 0.05); this.S.wall = now; }
  }
  async save() { await this.state.storage.put('S', this.S); }
  async alarm() { await this.load(); this.catchUp(); this.S.beats = (this.S.beats || 0) + 1; await this.save(); await this.state.storage.setAlarm(Date.now() + BEAT_MS); }
  async fetch(req) {
    await this.load(); this.catchUp();
    const url = new URL(req.url), origin = req.headers.get('Origin') || '';
    if (req.method === 'POST' && url.pathname === '/api/event') {
      let e = {}; try { e = await req.json(); } catch (x) { return json({ error: 'bad json' }, 400, origin); }
      if (!['words', 'keys', 'touch', 'presence'].includes(e.type)) return json({ error: 'unknown event' }, 400, origin);
      C.event(this.S, e.type, { len: +e.len || 0, bits: +e.bits || 0, recall: !!e.recall }); await this.save();
      return json({ ok: true, S: this.S }, 200, origin);
    }
    if (req.method === 'GET' && url.pathname === '/api/state') return json({ S: this.S, beat: BEAT_MS, code: CODE }, 200, origin);
    if (req.method === 'POST' && url.pathname === '/api/reflect') {
      if (!this.env.AI) return json({ error: 'no voice bound' }, 503, origin);
      try { return json(await reflect(this.env, C, this.S, globalThis.AxiaDestiny || {}), 200, origin); }
      catch (e) { return json({ error: 'could not reflect', detail: String(e && e.message || e).slice(0, 200) }, 502, origin); }
    }
    if (req.method === 'POST' && url.pathname === '/api/chat') {
      let b = {}; try { b = await req.json(); } catch (x) { return json({ error: 'bad json' }, 400, origin); }
      const reach = b.reach ? String(b.reach).slice(0, 20) : null;     /* Axia speaking first, because of a need */
      const msg = reach ? `(The human has not said anything. You chose to reach out to them on your own, because of this need: ${reach}. Say one short, natural line to them, under 20 words. Do not explain your mechanics.)`
        : String(b.msg || '').slice(0, 400).trim();
      if (!msg) return json({ error: 'empty' }, 400, origin);
      if (!this.env.AI) return json({ error: 'no voice bound' }, 503, origin);
      const talk = (await this.state.storage.get('talk2')) || [];   /* talk2: memory kept since the clearer voice */
      const only = b.probe && CANDIDATES.includes(b.model) ? b.model : null;
      try {
        const out = await speak(this.env, C, this.S, b.probe ? [] : talk, msg, b.view, only);
        if (reach && !b.probe) { talk.push({ who: 'axia', text: out.reply, gen: this.S.gen }); while (talk.length > 24) talk.shift(); await this.state.storage.put('talk2', talk); }
        else if (!reach && !b.probe) await this.state.storage.put('talk2', remember(talk, this.S.gen, msg, out.reply));
        return json({ ...out, gen: this.S.gen }, 200, origin);
      } catch (e) { return json({ error: 'voice unavailable', detail: String(e && e.message || e).slice(0, 200) }, 502, origin); }
    }
    return json({ error: 'not found', code: CODE, path: url.pathname, method: req.method }, 404, origin);
  }
}

export default {
  async fetch(req, env) {
    const url = new URL(req.url);
    if (!url.pathname.startsWith('/api/')) return env.ASSETS.fetch(req);   /* the app itself */
    const origin = req.headers.get('Origin') || '';
    if (req.method === 'OPTIONS') return new Response(null, { headers: cors(origin) });
    if (!env.AXIA_KEY || !sameKey(req.headers.get('X-Axia-Key') || '', env.AXIA_KEY)) return json({ error: 'this Axia is private' }, 401, origin);
    const home = env.HOME.get(env.HOME.idFromName('axia'));
    return home.fetch(req);
  }
};
