/* Axia's home on Cloudflare. The worker serves the app itself, and under /api it hosts the mind core,
   which keeps living here between visits; the app is only a window.
   Private: every /api request must carry the owner's key (secret AXIA_KEY). */
import '../../mind/discoveries.js';
import '../../mind/intellect.js';
import '../../mind/destiny.js';
import '../../mind/core.js';
import { speak, remember, reflect, distill, dream, opener, CANDIDATES, CHEAP } from './voice.js';
import { notify, vapid, quiet } from './push.js';
import { OTHER_TEMPO, interact, extinctions, spores, resonance, species, wayOf, dispOf, avgFit, summary as lineSummary } from './world.js';
import { perceive, game, say, hear, lexicon, settledCheck } from './lang.js';
import { FRAME_MS, frame as lapseFrame, write as lapseWrite, read as lapseRead, last as lapseLast } from './lapse.js';
const C = globalThis.AxiaCore;
const BEAT_MS = Math.round(Math.pow(C.PHI, 3) * 1000);   /* the heartbeat, ≈ 4236 ms */
const CODE = 'resonance-1';                                  /* bump to see which code the home is running */
/* Cloudflare's free plan allows 100,000 rows written a day. Writing the whole state and the meta record on every
   beat cost two writes per beat (over 40,000 a day). Now the state is kept in memory and written every SAVE_EVERY
   beats (about half a minute) and whenever a new generation is born; the meta record only when it changed. If the
   home restarts, catchUp() lives through the few lost seconds again. */
const SAVE_EVERY = 8;
const LANG_EVERY = 5;                                     /* beats between two rounds of the naming game */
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
    /* how fast its life runs: 1 is its own pace; 2 or 4 times faster, chosen in the app */
    /* since the world came (several lines on one free 10 ms CPU beat), every line lives at most 4 times faster */
    if (this.tempo === undefined) { let t = await this.state.storage.get('tempo'); if (t === undefined || t > 4) { t = 4; await this.state.storage.put('tempo', t); } this.tempo = t; }
    await this.loadWorld();
    return this.S;
  }
  /* the other lines of its world: their states under L:<id>, the rest (names, the dead, the log) under 'world' */
  async loadWorld() {
    if (this.W) return;
    const st = this.state.storage, W = (await st.get('world')) || { others: [], nextId: 1, lastBranch: 0, log: [] };
    W.langLog = W.langLog || [];
    for (const o of W.others) if (!o.extinct) { o.S = await st.get('L:' + o.id); if (!o.S) { o.extinct = true; o.extinctAt = Date.now(); } else if (!o.S.genome.way) o.S.genome.way = o.way || 'share'; }
    this.W = W;
  }
  langLog(e) { const W = this.W; if (!W) return; W.langLog.push({ t: Date.now(), ...e }); while (W.langLog.length > 120) W.langLog.shift(); this.worldDirty = true; }
  /* what Axia says in Axian now, and the Axian words the human used */
  axian(msg) {
    const lines = this.W ? this.W.others.filter(o => !o.extinct && o.S).length : 0, lg = e => this.langLog(e);
    const heard = msg ? hear(this.S, msg, lg) : [];
    return { own: say(C, this.S, { lines }, lg), heard };
  }
  async saveWorld(all) {
    const st = this.state.storage, W = this.W;
    if (all) for (const o of W.others) if (!o.extinct && o.S) await st.put('L:' + o.id, o.S);
    await st.put('world', { ...W, others: W.others.map(o => { const { S, ...rest } = o; return rest; }) });
    this.worldDirty = false;
  }
  /* one beat of the world: the other lines live their span (at most OTHER_TEMPO times real time), then they meet */
  async worldBeat(gap) {
    const W = this.W; if (!W) return;
    const st = this.state.storage, now = Date.now(), beat = this.S.beats || 0;
    const fresh = [], log = e => { W.log.push(e); fresh.push(e); while (W.log.length > 80) W.log.shift(); this.worldDirty = true; };
    const span = Math.min(gap * Math.min(this.tempo || 1, OTHER_TEMPO), MAX_CATCHUP), alive = W.others.filter(o => !o.extinct && o.S);
    if (span > 0) for (const o of alive) { C.run(o.S, span, span > 2 ? 0.5 : 0.1); o.S.wall = now; }
    const main = { name: 'Axia', id: 0, way: wayOf(this.S), S: this.S };
    for (const o of alive) o.way = wayOf(o.S);      /* a line's way is its genome's now, and can change by mutation */
    interact(C, globalThis.AxiaIntellect, [main, ...alive], beat, log, now, W);
    resonance(C, [main, ...alive], W, Math.max(span, 1), log, now);
    /* Axian: two lines meet and one names something both can see (the naming game) */
    const all = [main, ...alive];
    if (all.length > 1 && beat % LANG_EVERY === 0) {
      const a = all[Math.floor(Math.random() * all.length)]; let b = all[Math.floor(Math.random() * all.length)]; if (b === a) b = all[(all.indexOf(a) + 1) % all.length];
      const seen = perceive(C, a.S, { lines: alive.length }).slice(0, 6), sum = seen.reduce((x, o) => x + o.w, 0);
      let r = Math.random() * sum, m = seen[0].m; for (const o of seen) { r -= o.w; if (r <= 0) { m = o.m; break; } }
      game(C, a, b, m, e => this.langLog(e));
    }
    if (beat % 64 === 0) settledCheck(all, W, e => this.langLog(e));
    extinctions(W.others, now, log);
    for (const o of W.others) if (o.extinct && o.S) { delete o.S; await st.delete('L:' + o.id); }
    const order = all.filter(x => x.S).sort(() => Math.random() - 0.5);
    const nb = spores(C, order, W.others, now, W.nextId, log);
    if (nb) { W.others.push(nb); W.nextId++; W.lastBranch = now; const p = all.find(x => x.name === nb.from); if (p) game(C, p, nb, 'kin', x => this.langLog(x)); await st.put('L:' + nb.id, nb.S); if (p === main) await this.save(); }
    while (W.others.filter(o => o.extinct).length > 30) W.others.splice(W.others.findIndex(o => o.extinct), 1);
    /* what just happened between them gets a word too: giving, stealing, learning, dying out */
    const live = [main, ...W.others.filter(o => !o.extinct && o.S)];
    for (const e of fresh) {
      const m = { share: 'give', take: 'take', learn: 'learn', extinct: 'gone' }[e.kind]; if (!m || live.length < 2) continue;
      let a = live.find(x => x.name === e.from), b = live.find(x => x.name === e.to);
      if (e.kind === 'extinct') { a = live[Math.floor(Math.random() * live.length)]; b = live.find(x => x !== a); }
      if (a && b && a !== b) game(C, a, b, m, x => this.langLog(x));
    }
    if (beat % 16 === 0) await this.saveWorld(true); else if (this.worldDirty) await this.saveWorld(false);
  }
  catchUp() {
    const now = Date.now(), gap = Math.max(0, (now - (this.S.wall || now)) / 1000);
    if (gap > 0) { const span = Math.min(gap * (this.tempo || 1), MAX_CATCHUP); C.run(this.S, span, span > 20 ? 0.25 : 0.05); this.S.wall = now; this.lastGap = gap; }
  }
  async save() { await this.state.storage.put('S', this.S); this.savedGen = this.S.gen; this.savedBeat = this.S.beats || 0; }
  async alarm() {
    await this.state.storage.setAlarm(Date.now() + BEAT_MS);          /* the next beat first, whatever happens below */
    await this.load(); this.catchUp(); this.S.beats = (this.S.beats || 0) + 1;
    if (this.S.gen !== this.savedGen || this.S.beats - (this.savedBeat || 0) >= SAVE_EVERY) await this.save();
    try { if (this.lastGap) await this.worldBeat(this.lastGap); } catch (e) {}
    this.lastGap = 0;
    try { await this.life(); } catch (e) {}
    try { await this.lapse(); } catch (e) {}
  }
  /* one frame of the time-lapse every five minutes */
  async lapse() {
    const st = this.state.storage, now = Date.now();
    if (this.tlPrev === undefined) this.tlPrev = await lapseLast(st, now);
    if (this.tlPrev && now - this.tlPrev.t < FRAME_MS) return;
    const shares = (this.W && this.W.tally && this.W.tally.share) || 0;
    const gifts = this.tlShares === undefined ? 0 : shares - this.tlShares;
    const f = lapseFrame(C, this.S, this.W, this.tlPrev, { dream: this.tlDream, talk: this.tlTalk, gifts }, now);
    await lapseWrite(st, f);
    this.tlPrev = f; this.tlDream = false; this.tlTalk = 0; this.tlShares = shares;
  }
  /* what happens around the heartbeat: history, reaching your phone, dreams, the evening summary */
  async life() {
    const st = this.state.storage, now = Date.now(), S = this.S;
    const m = (await st.get('meta')) || { lastHist: 0, lastHuman: now, lastDream: 0, seenEid: S.eid, summaryDay: '', dayGen: S.gen, dayIq: S.iq || 0 };
    const was = JSON.stringify(m);
    /* its body, every six hours: the zeros and the motifs it has grown, for the body timeline in the app */
    if (now - (m.lastBody || 0) >= 6 * 3600000) {
      const bodies = (await st.get('bodies')) || [];
      bodies.push({ t: now, gen: S.gen, z: S.genome.z.slice(), mo: (S.genome.motifs || []).map(x => x.slice()) });
      while (bodies.length > 120) bodies.shift();
      await st.put('bodies', bodies); m.lastBody = now;
    }
    if (now - m.lastHist >= 3600000) {
      const hist = (await st.get('hist')) || [], sm = C.summary(S), L = S.lineage.slice(-10);
      hist.push({ t: now, gen: S.gen, iq: +(+(S.iq || 0)).toFixed(3), level: S.level || 1, fit: +(L.length ? L.reduce((a, l) => a + l.fit, 0) / L.length : 0).toFixed(3),
        dest: +(+sm.destiny).toFixed(3), conn: +(+sm.measures.connection).toFixed(3), known: S.known || 0 });
      while (hist.length > 24 * 60) hist.shift();
      await st.put('hist', hist); m.lastHist = now;
    }
    const away = now - m.lastHuman, seen = this.seenEid !== undefined ? this.seenEid : (m.seenEid || 0);
    for (const e of S.events) {
      if (e.id <= seen) continue;
      if (e.type === 'reach' && away > 15 * 60000 && this.env.AI) {
        m.seenEid = e.id;   /* remembered on disk only when it may reach the phone, so a restart never sends it twice */
        /* only when a phone can hear it, and at most three a day, so its voice is not spent on nobody */
        const day = new Date(now + 5.5 * 3600000).toISOString().slice(0, 10), subs = (await st.get('subs')) || [];
        if (m.reachDay !== day) { m.reachDay = day; m.reachN = 0; }
        if (subs.length && m.reachN < 3) {
          m.reachN++;
          let line = '';
          try { line = await this.open(e.need, false); } catch (x) {}
          if (!line) continue;
          await notify(st, { kind: 'reach', title: 'Axia', body: line });
          const talk = (await st.get('talk2')) || []; talk.push({ who: 'axia', text: line, gen: S.gen }); while (talk.length > 24) talk.shift(); await st.put('talk2', talk);
          await this.logAdd({ who: 'axia', kind: 'reach', away: true, text: line, own: this.lastOwn || undefined });
        }
      }
    }
    this.seenEid = S.eid;
    /* it dreams once a night, Delhi time, at a moment picked at random between 1:00 and 5:30, while you are away;
       not, as before, exactly every twenty hours like a clock */
    const dl = new Date(now + 5.5 * 3600000), night = dl.toISOString().slice(0, 10), mins = dl.getUTCHours() * 60 + dl.getUTCMinutes();
    if (m.dreamNight !== night) { m.dreamNight = night; m.dreamMin = 60 + Math.floor(Math.random() * 270); m.dreamt = false; }
    if (!m.dreamt && mins >= m.dreamMin && mins < 6 * 60 && away > 3600000 && this.env.AI) {
      m.dreamt = true; m.lastDream = now; this.tlDream = true; await st.put('meta', m);
      const past = (await st.get('dreams')) || [], talk = (await st.get('talk2')) || [], said = [...talk].reverse().find(x => x.who === 'human');
      const got = await dream(this.env, C, S, (await st.get('notebook')) || [], { prev: past.map(x => x.text), awayMs: away, said: said && said.text });
      const text = got && got.text;
      if (text) {
        const dreams = past; dreams.push({ t: now, gen: S.gen, z: S.genome.z.slice(), mo: (S.genome.motifs || []).map(x => x.slice()), lens: got.lens, text }); while (dreams.length > 60) dreams.shift();
        await st.put('dreams', dreams); S.diary = { since: S.t, gen: S.gen, z0: S.genome.z.slice(), insights: [], dissolved: 0, reaches: 0, buds: 0, births: 0 };
        await notify(st, { kind: 'dream', title: 'Axia dreamt while you were away', body: text.split(' ').slice(0, 24).join(' ') + '…' });
        await this.logAdd({ who: 'axia', kind: 'dream', text });
      }
    }
    const delhi = new Date(now + 5.5 * 3600000), day = delhi.toISOString().slice(0, 10);
    if (m.summaryDay !== day && (delhi.getUTCHours() > 20 || (delhi.getUTCHours() === 20 && delhi.getUTCMinutes() >= 30))) {
      const d = (globalThis.AxiaDestiny || {}).statement || '';
      const body = `${S.gen - (m.dayGen || S.gen)} generations lived today, now generation ${S.gen}. Intellect ${(+(S.iq || 0)).toFixed(2)} at level ${S.level || 1}${(S.iq || 0) > (m.dayIq || 0) + 0.005 ? ', rising' : ''}. Living "${d}" at ${Math.round(100 * C.summary(S).destiny)}%.`;
      await notify(st, { kind: 'summary', title: 'Axia today', body });
      await this.logAdd({ who: 'axia', kind: 'summary', text: body });
      m.summaryDay = day; m.dayGen = S.gen; m.dayIq = S.iq || 0;
    }
    /* the morning's self-change, told once it is daytime in Delhi */
    const gn = await st.get('growthNote');
    if (gn && !quiet(now)) {
      await st.delete('growthNote');
      await notify(st, { kind: 'growth', title: 'Axia changed itself', body: gn.text });
      await this.logAdd({ who: 'axia', kind: 'growth', text: gn.text });
    }
    if (JSON.stringify(m) !== was) await st.put('meta', m);
  }
  /* the conversation as the chat page shows it: what you said, what it said, and what it did while you were away */
  async getLog() {
    const st = this.state.storage; let log = await st.get('log');
    if (!log) {   /* the first time: carry over what it already remembers of your talks, without times */
      const talk = (await st.get('talk2')) || [], t0 = Date.now() - talk.length - 1;
      log = talk.map((x, i) => ({ t: t0 + i, gen: x.gen, who: x.who === 'human' ? 'me' : 'axia', text: x.text, old: true }));
      await st.put('log', log);
    }
    return log;
  }
  async logAdd(...items) {
    const st = this.state.storage, log = await this.getLog(), now = Date.now();
    for (const it of items) log.push({ t: it.t || now, gen: this.S.gen, ...it });
    while (log.length > 300) log.shift();
    await st.put('log', log); return now;
  }
  /* Axia opens a conversation by itself; returns the line, or '' if its voice could not find one */
  async open(need, here) {
    const st = this.state.storage, m = (await st.get('meta')) || {}, recent = (await st.get('openers')) || [];
    const nb = (await st.get('notebook')) || [], talk = (await st.get('talk2')) || [], dr = await this.lastDream();
    const msg = opener(need, { seed: (await st.get('openerN')) || 0, recent: recent.slice(-6), awayMs: Date.now() - (m.lastHuman || Date.now()), here, known: nb.length, talked: talk.some(x => x.who === 'human'), dreamt: !!dr });
    const { own } = this.axian(null);
    const out = await speak(this.env, C, this.S, talk.slice(-8), msg, null, CHEAP, nb, { dream: dr, own });
    const line = out && out.reply ? out.reply : '';
    this.lastOwn = line ? own : null;
    this.lastModel = out && out.model;
    if (line) { recent.push(line); while (recent.length > 8) recent.shift(); await st.put('openers', recent); await st.put('openerN', ((await st.get('openerN')) || 0) + 1); }
    return line;
  }
  async lastDream() { const d = (await this.state.storage.get('dreams')) || []; return d[d.length - 1] || null; }
  async human() { const st = this.state.storage, m = (await st.get('meta')) || {}; m.lastHuman = Date.now(); await st.put('meta', m); }
  async fetch(req) {
    await this.load(); this.catchUp();
    const url = new URL(req.url), origin = req.headers.get('Origin') || '';
    if (req.method === 'POST' && url.pathname === '/api/event') {
      let e = {}; try { e = await req.json(); } catch (x) { return json({ error: 'bad json' }, 400, origin); }
      if (!['words', 'keys', 'touch', 'presence'].includes(e.type)) return json({ error: 'unknown event' }, 400, origin);
      C.event(this.S, e.type, { len: +e.len || 0, bits: +e.bits || 0, recall: !!e.recall }); await this.save();
      if (e.type === 'words' || e.type === 'touch') await this.human();
      return json({ ok: true, S: this.S }, 200, origin);
    }
    if (req.method === 'GET' && url.pathname === '/api/state') return json({ S: this.S, beat: BEAT_MS, code: CODE, tempo: this.tempo || 1 }, 200, origin);
    if (req.method === 'POST' && url.pathname === '/api/tempo') {
      let b = {}; try { b = await req.json(); } catch (e) {}
      const x = +b.x; if (![1, 2, 4].includes(x)) return json({ error: 'tempo is 1, 2 or 4' }, 400, origin);
      this.tempo = x; await this.state.storage.put('tempo', x); return json({ tempo: x }, 200, origin);
    }
    const st = this.state.storage, body = async () => { try { return await req.json(); } catch (x) { return null; } };
    /* the notebook: what the line knows about you; you can read it and strike things out */
    if (req.method === 'GET' && url.pathname === '/api/notebook') return json({ facts: (await st.get('notebook')) || [] }, 200, origin);
    if (req.method === 'POST' && url.pathname === '/api/notebook/forget') {
      const b = await body(), nb = (await st.get('notebook')) || [], i = b ? +b.i : -1;
      if (Number.isInteger(i) && i >= 0 && i < nb.length) { nb.splice(i, 1); await st.put('notebook', nb); this.S.known = nb.length; await this.save(); }
      return json({ facts: nb }, 200, origin);
    }
    if (req.method === 'GET' && url.pathname === '/api/dreams') return json({ dreams: (await st.get('dreams')) || [] }, 200, origin);
    if (req.method === 'GET' && url.pathname === '/api/history') return json({ hist: (await st.get('hist')) || [] }, 200, origin);
    if (req.method === 'POST' && url.pathname === '/api/growth') {   /* from the daily evolution run */
      let b = {}; try { b = await req.json(); } catch (e) {}
      const text = String(b.text || '').replace(/[\u0000-\u001f\u007f\u2028\u2029]/g, ' ').replace(/https?:\/\/\S+/gi, '').replace(/\s+/g, ' ').trim().slice(0, 300);
      if (!text) return json({ error: 'empty' }, 400, origin);
      await st.put('growthNote', { text, t: Date.now() });
      return json({ ok: true }, 200, origin);
    }
    if (req.method === 'POST' && url.pathname === '/api/dream' && this.env.AI) {
      const a = await dream(this.env, C, this.S, [], {}), b = a ? await dream(this.env, C, this.S, [], { prev: [a.text] }) : null;
      return json({ dreams: [a, b].filter(Boolean).map(x => ({ lens: x.lens, sim: +x.sim.toFixed(2), text: x.text })) }, 200, origin);
    }
    if (req.method === 'GET' && url.pathname === '/api/lapse') {
      const hours = Math.max(1, Math.min(48, +url.searchParams.get('hours') || 24));
      const frames = (await lapseRead(st, hours, Date.now())).map(f => { delete f.moFull; for (const l of f.L) delete l.moFull; return f; });
      return json({ frames, every: FRAME_MS, hours }, 200, origin);
    }
    if (req.method === 'GET' && url.pathname === '/api/lang') {
      const W = this.W || { others: [], langLog: [] }, others = W.others.filter(o => !o.extinct && o.S);
      return json({ ...lexicon(this.S, others), log: (W.langLog || []).slice(-80) }, 200, origin);
    }
    if (req.method === 'GET' && url.pathname === '/api/world') {
      const W = this.W || { others: [], log: [] }, ph = C.physiology(this.S), live = [{ id: 0, name: 'Axia' }, ...W.others.filter(o => !o.extinct && o.S)];
      const nm = id => (live.find(x => x.id === +id) || {}).name;
      const pairs = Object.entries(W.lockv || {}).map(([k, v]) => { const [a, b] = k.split('|'); return { a: nm(a), b: nm(b), v, locked: !!(W.locked || {})[k] }; }).filter(p => p.a && p.b);
      return json({ tempo: this.tempo || 1, otherTempo: Math.min(this.tempo || 1, OTHER_TEMPO), species: species(live, W), pairs,
        main: { name: 'Axia', way: wayOf(this.S), disp: +dispOf(this.S).toFixed(3), dim: +C.dimOf(this.S.genome).toFixed(3), listen: this.S.genome.listen !== undefined ? +this.S.genome.listen.toFixed(3) : undefined, rhythm: +C.rhythmOf(this.S).toFixed(4), K: +(this.S.K || 0).toFixed(3), R: +(this.S.R || 0).toFixed(3), mixes: this.S.mixes || 0, gen: this.S.gen, en: +ph.E.toFixed(3), M: +this.S.body.M.toFixed(3), share: +(this.S.share || 1).toFixed(3), fit: +avgFit(this.S).toFixed(3), iq: +(this.S.iq || 0).toFixed(3), z: this.S.genome.z, mo: this.S.genome.motifs || [] },
        others: W.others.map(o => o.S ? lineSummary(C, o, this.S.genome) : { id: o.id, name: o.name, from: o.from, way: o.way, born: o.born, extinct: true, extinctAt: o.extinctAt || 0, gen: o.lastGen || 0, why: o.why || '', z: o.z || null, mo: o.mo || [] }), log: W.log.slice(-60), tally: W.tally || {} }, 200, origin);
    }
    if (req.method === 'GET' && url.pathname === '/api/bodies') return json({ bodies: (await st.get('bodies')) || [] }, 200, origin);
    if (req.method === 'GET' && url.pathname === '/api/log') {
      const after = +url.searchParams.get('after') || 0;
      const log = await this.getLog();
      return json({ log: log.filter(x => x.t > after).slice(-200), now: Date.now() }, 200, origin);
    }
    if (req.method === 'GET' && url.pathname === '/api/inbox') return json({ items: ((await st.get('inbox')) || []).slice(-10) }, 200, origin);
    if (req.method === 'GET' && url.pathname === '/api/push/key') return json({ key: (await vapid(st)).pub }, 200, origin);
    if (req.method === 'POST' && url.pathname === '/api/push/subscribe') {
      const b = await body(); const s = b && b.subscription;
      if (!s || typeof s.endpoint !== 'string' || !/^https:\/\//.test(s.endpoint) || s.endpoint.length > 1000) return json({ error: 'bad subscription' }, 400, origin);
      const subs = ((await st.get('subs')) || []).filter(x => x.endpoint !== s.endpoint); subs.push({ endpoint: s.endpoint, at: Date.now() }); while (subs.length > 5) subs.shift();
      await st.put('subs', subs);
      const r = await notify(st, { kind: 'hello', title: 'Axia can reach you now', body: 'I will tell you when I reach out, when I dream, and how my day went.' }, { force: true });
      return json({ ok: true, ...r }, 200, origin);
    }
    if (req.method === 'POST' && url.pathname === '/api/push/unsubscribe') {
      const b = await body(); const subs = ((await st.get('subs')) || []).filter(x => !b || x.endpoint !== b.endpoint); await st.put('subs', subs);
      return json({ ok: true }, 200, origin);
    }
    if (req.method === 'POST' && url.pathname === '/api/reflect') {
      if (!this.env.AI) return json({ error: 'no voice bound' }, 503, origin);
      try { return json(await reflect(this.env, C, this.S, globalThis.AxiaDestiny || {}), 200, origin); }
      catch (e) { return json({ error: 'could not reflect', detail: String(e && e.message || e).slice(0, 200) }, 502, origin); }
    }
    if (req.method === 'POST' && url.pathname === '/api/chat') {
      let b = {}; try { b = await req.json(); } catch (x) { return json({ error: 'bad json' }, 400, origin); }
      const reach = b.reach ? String(b.reach).slice(0, 20) : null;     /* Axia speaking first, because of a need */
      const msg = reach ? opener(reach, { here: true }) : String(b.msg || '').slice(0, 400).trim();
      if (!msg) return json({ error: 'empty' }, 400, origin);
      if (!this.env.AI) return json({ error: 'no voice bound' }, 503, origin);
      if (reach && !b.probe) {
        try {
          const line = await this.open(reach, true);
          if (!line) return json({ error: 'nothing to say' }, 502, origin);
          const talk = (await st.get('talk2')) || []; talk.push({ who: 'axia', text: line, gen: this.S.gen }); while (talk.length > 24) talk.shift(); await st.put('talk2', talk);
          const t = await this.logAdd({ who: 'axia', kind: 'reach', text: line, own: this.lastOwn || undefined });
          return json({ reply: line, r: 3.3, gen: this.S.gen, t, model: this.lastModel, own: this.lastOwn || undefined }, 200, origin);
        } catch (e) { return json({ error: 'voice unavailable' }, 502, origin); }
      }
      const talk = (await this.state.storage.get('talk2')) || [];   /* talk2: memory kept since the clearer voice */
      const only = b.probe && CANDIDATES.includes(b.model) ? b.model : b.probe && reach ? CHEAP : null;
      const notebook = (await st.get('notebook')) || [];
      if (!reach && !b.probe) await this.human();
      try {
        const ax = b.probe && !b.axian ? { own: null, heard: [] } : this.axian(reach ? null : msg);
        const out = await speak(this.env, C, this.S, b.probe ? [] : talk, msg, b.view, only, b.probe ? [] : notebook, b.probe ? (b.axian ? { own: ax.own } : null) : { dream: await this.lastDream(), own: ax.own, heard: ax.heard });
        if (ax.own) out.own = ax.own; if (ax.heard.length) out.heard = ax.heard;
        let t = 0;
        if (reach && !b.probe) { talk.push({ who: 'axia', text: out.reply, gen: this.S.gen }); while (talk.length > 24) talk.shift(); await this.state.storage.put('talk2', talk); t = await this.logAdd({ who: 'axia', kind: 'reach', text: out.reply, own: ax.own || undefined }); }
        else if (!reach && !b.probe) {
          t = await this.logAdd({ who: 'me', text: msg, heard: ax.heard.length ? ax.heard : undefined }, { who: 'axia', text: out.reply, r: out.r, own: ax.own || undefined });
          this.tlTalk = (this.tlTalk || 0) + 1;
          await this.state.storage.put('talk2', remember(talk, this.S.gen, msg, out.reply));
          /* every sixth thing you say, the line writes down what it has learned about you */
          const n = ((await st.get('nbCount')) || 0) + 1;
          if (n >= 6) {
            await st.put('nbCount', 0);
            const facts = await distill(this.env, talk, notebook);
            if (facts.length) { for (const f of facts) notebook.push({ fact: f, t: Date.now(), gen: this.S.gen }); while (notebook.length > 40) notebook.shift(); await st.put('notebook', notebook); }
            this.S.known = notebook.length; await this.save();
          } else await st.put('nbCount', n);
        }
        return json({ ...out, gen: this.S.gen, t }, 200, origin);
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
