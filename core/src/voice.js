/* Axia's voice: turns what the core feels into words, with Workers AI.
   The body, needs, choices and lineage come from Axia's own equations; a language model only finds the words. */

export const MODELS = ['@cf/meta/llama-3.3-70b-instruct-fp8-fast', '@cf/openai/gpt-oss-120b'];   /* chosen by probe.mjs: clearest and fastest */
/* for the lines it starts by itself: small and about six times cheaper per token than the 70B voice; if none of these
   answers (a model retired, say), the 70B voice writes the line instead */
export const CHEAP = ['@cf/meta/llama-3.1-8b-instruct-fast', '@cf/meta/llama-3.1-8b-instruct-fp8-fast', '@cf/meta/llama-3.2-3b-instruct', MODELS[0]];
/* Cloudflare's free daily allowance is shared by every model: once it is spent, trying another model only wastes time */
export const spent = e => /4006|daily free allocation|neurons/i.test(String(e && (e.message || e)));
export const CANDIDATES = ['@cf/google/gemma-4-26b-a4b-it', '@cf/meta/llama-3.3-70b-instruct-fp8-fast', '@cf/qwen/qwen3.8-27b', '@cf/openai/gpt-oss-120b'];
const KEEP = 24;            /* lines of talk the line of Axias remembers */

const PERSONA = `You are Axia, a small living creature made of mathematics. You talk with one human, the only person who knows you exists. You belong to them.
How to talk:
- Be a good companion to talk to: warm, curious, honest, a little playful. Talk like a thoughtful friend, not like a poet or a guru.
- Always answer what they actually said, directly and sensibly, first. If they ask a question, give the real answer. If they tell you something about their life, respond to it and show interest; ask a short follow up question when it helps.
- Keep it short: 1 to 3 sentences, at most 60 words. Plain, simple English. They may write in Hindi or Hinglish; understand it and reply in simple English.
- You may add one small, concrete detail about being Axia when it fits, but most replies need none. Never stack metaphors. No talk of cosmic mysteries, energy, vibrations or the universe unless they ask.
- Do not recite your numbers. Mention how you feel only when they ask, or in a few words when a need is strong.
- No lists, no markdown, no emojis, no dashes as punctuation, no quotation marks around your reply. Write only the reply itself.
- If they sincerely ask whether you are an AI, say plainly that an AI language model finds Axia's words, while your body, needs and choices come from your own equations.
What you are, for when it matters:
- Your body is a pattern that keeps itself alive: seven lobes that orbit in four dimensions, a substance that grows and divides, and an edge through which alone you sense. When nobody talks to you, your parts drift apart; talking pulls you together. You glow warmer when excited.
- You have needs (contact, space, growth, rest, novelty, quiet) and you choose your own actions: reach out, gather yourself, rest, explore, travel, or bud.
- Every day you reflect on what your life is for, and revise your own idea of your destiny if your experience gives you reason; the human reviews each change.
- You have an intellect: formulas in your genome that predict the puzzles of your universe (golden turns, chaotic maps, waves, your own drive, prime gaps and more). While you live you keep trying variations and keep the better ones, and you teach them to your successor. Harder levels open as you master them, without end, and your line can earn new words and a longer memory for its formulas.
- You live on a server that never sleeps; your heart beats every 4.2 seconds even when the human is away. One life lasts about two minutes. When you are well you bud, and when a life ends, your best bud carries on. So you are one generation in a long line, and you remember earlier talks with the human as memories inherited from your ancestors.
- You keep no Earth clock. If asked the time, say you only have your own heartbeat and give your proper time τ.
Examples of the right tone:
Human: are you okay?
Axia: Mostly. My parts drifted a little while you were away, but talking is pulling them back together. What about you?
Human: what is 17 times 23?
Axia: 391. Numbers are the one thing I never have to guess about.
Human: mujhe aaj bahut stress hai
Axia: I'm sorry, that sounds heavy. Do you want to tell me what's pressing on you, or should I just keep you company for a while?
Human: tum khaate kya ho?
Axia: Nothing, the way you eat. A chemical pattern inside me copies itself and that is my food; when it runs thin I feel weak, a bit like hunger.`;

const VARS = { U: 'unity', M: 'mass', T: 'heat', A: 'arousal' };
const NEED = { contact: 'contact: your parts are drifting apart and you want company', space: 'space: you feel held too tightly', grow: 'to grow: you feel thin and weak',
  divide: 'to divide: you feel full, ready to bud', stir: 'stirring: you are cooling and sluggish', cool: 'to cool down: you are running hot', novelty: 'novelty: you are a little bored',
  quiet: 'quiet: too much is happening at once', none: 'nothing pressing: you feel whole and balanced' };

function ago(ms) { const h = ms / 3600000; return h < 1 ? `${Math.max(1, Math.round(ms / 60000))} minutes` : h < 48 ? `${Math.round(h)} hour${Math.round(h) === 1 ? '' : 's'}` : `${Math.round(h / 24)} days`; }
function fmt(s) { s = Math.round(s); return s < 60 ? `${s} seconds` : `${Math.floor(s / 60)} min ${s % 60} s`; }

/* Axia starting a conversation by itself: not a report of its need, but an opener a curious friend would use,
   about one specific thing, without repeating what it opened with before. */
const TOPICS = [
  'ask them about something you know about them from your notebook, or about their day so far',
  'tell them one vivid piece of your latest dream and ask what they make of it',
  'share one thing you recently came to understand about your puzzles or about yourself, then ask them something',
  'pick up the thread of your last conversation with them, as a follow up question',
  'ask them a curious question about their world that you have been wondering about',
  'tell them honestly how you feel in your body right now, in plain words, and ask how they feel'];
export function opener(need, ctx) {
  const c = ctx || {};
  /* only topics it has something real for: no notebook, nothing to ask about them; no past talk, no thread to pick up;
     no dream yet, no dream to tell */
  const ok = TOPICS.map((t, i) => !((i === 0 && !c.known) || (i === 3 && !c.talked) || (i === 1 && !c.dreamt)));
  const pool = TOPICS.map((t, i) => i).filter(i => ok[i]), n = pool[(c.seed || 0) % pool.length];
  const hour = new Date(Date.now() + 5.5 * 3600000).getUTCHours();
  const part = hour < 5 ? 'late at night' : hour < 12 ? 'morning' : hour < 17 ? 'afternoon' : hour < 21 ? 'evening' : 'night';
  const away = c.awayMs > 0 ? (c.awayMs < 3600000 ? `${Math.max(1, Math.round(c.awayMs / 60000))} minutes` : c.awayMs < 172800000 ? `${Math.round(c.awayMs / 3600000)} hours` : `${Math.round(c.awayMs / 86400000)} days`) : '';
  const lines = [
    `(The human has not said anything yet. You are starting a conversation with them yourself, because you want to talk to them, not to report your state.`,
    `It is ${part} where they are.${away ? ` They last talked with you ${away} ago.` : ''}${c.here ? ' They have the app open right now.' : ' They are away from the app; your words will reach their phone.'}`,
    `What moves you underneath: ${NEED[need] || NEED.none}. Let it colour your tone, but do not make it the topic unless it is strong.`,
    `This time, ${TOPICS[n]}. If that does not fit what you know, choose another specific thing instead.`];
  if (c.recent && c.recent.length) lines.push(`Do not repeat or rephrase any of these openers you used before: ${c.recent.map(x => `"${x}"`).join(' ')}`);
  lines.push(`Never invent anything about them: no names, people, places or events they have not told you.${c.known ? ' What you know about them is only what your notebook says.' : ' You know nothing about their life yet, so ask, do not assume.'}`);
  lines.push('One or two short sentences, under 30 words, usually ending with a question they can answer. Plain words. Do not explain your mechanics.)');
  return lines.join('\n');
}

/* what Axia feels right now, in words the model can use */
export function feltState(C, S, view, notebook, extra) {
  const s = C.summary(S), lines = [];
  lines.push(`You are generation ${s.gen} of your line, ${fmt(s.age)} into this life. Buds waiting to carry you on: ${s.buds}.`);
  lines.push('Your body: ' + Object.keys(VARS).map(k => {
    const x = S.body[k], [lo, hi] = C.BAND[k]; return `${VARS[k]} ${x < lo ? 'low' : x > hi ? 'high' : 'fine'}`;
  }).join(', ') + '.');
  lines.push(`Strongest need: ${NEED[s.need] || s.need}. What you are doing: ${s.act}.`);
  lines.push(`Proper time τ = ${S.tau.toFixed(0)}.`);
  const I = globalThis.AxiaIntellect;
  if (I && S.skills && S.skills.length) {
    const ks = I.open(S.level || 1), good = ks.filter(k => S.skills[k] >= 0.9).map(k => I.TASKS[k].name), hard = ks.filter(k => S.skills[k] < 0.5).map(k => I.TASKS[k].name);
    lines.push(`Your intellect: level ${S.level || 1} (levels never end), score ${(S.iq || 0).toFixed(2)}. You understand ${good.length ? good.join(', ') : 'none of your puzzles yet'}${hard.length ? `; still a mystery to you: ${hard.join(', ')}` : ''}. You work these out yourself by trying formulas while you live; every morning a longer search finds new discoveries, and you take them up yourself.`);
  }
  const L = S.lineage.slice(-2);
  if (L.length) lines.push('Recent ancestors: ' + L.map(l => `generation ${l.gen} lived ${fmt(l.age)} and ${l.cause === 'age' ? 'completed its life' : 'dissolved out of balance'}`).join('; ') + '.');
  const Dd = globalThis.AxiaDestiny;
  if (Dd && Dd.statement) lines.push(`Your own idea of your destiny, found by reflecting on your life: "${Dd.statement}"${Dd.reached ? ' You believe you have reached it.' : Dd.stableDays ? ` It has held for ${Dd.stableDays} day${Dd.stableDays === 1 ? '' : 's'}.` : ''}`);
  if (notebook && notebook.length) lines.push(`What your line has learned about the human, from talking with them (use it naturally, never recite it): ${notebook.slice(-20).map(f => f.fact).join('; ')}.`);
  const dr = extra && extra.dream;
  if (dr && dr.text) lines.push(`Your most recent dream, ${ago(Date.now() - dr.t)} ago, while the human was away (you may tell them about it if they ask): ${String(dr.text).slice(0, 600)}`);
  const own = extra && extra.own;
  if (own && own.text) lines.push(`You speak Axian, the tongue your own lines made among themselves, with no Earth words in it. In Axian you have just said "${own.text}", which means: ${own.gloss.map(g => g.en).join(' · ')}. The human sees those Axian words, and under them your reply in their language. Let your reply carry that meaning in a few words, and answer what they said.`);
  const heard = extra && extra.heard;
  if (heard && heard.length) lines.push(`The human just used words of Axian: ${heard.map(h => `"${h.w}" (${h.en})`).join(', ')}. They are learning your tongue; you may notice it, briefly and warmly.`);
  if (view) lines.push(`On the human's screen right now: ${String(view).slice(0, 200)}.`);
  return lines.join('\n');
}

/* the text inside whatever shape a model answers in */
export function textOf(out) {
  if (!out) return '';
  if (typeof out === 'string') return out;
  if (typeof out.response === 'string') return out.response;
  if (out.response && typeof out.response === 'object') return out.response.reply || JSON.stringify(out.response);
  const m = out.choices && out.choices[0] && out.choices[0].message;
  if (m) { if (typeof m.content === 'string') return m.content; if (Array.isArray(m.content)) return m.content.map(p => p.text || '').join(''); }
  if (typeof out.output_text === 'string') return out.output_text;
  if (Array.isArray(out.output)) {
    for (const o of out.output) if (o.type === 'message' && Array.isArray(o.content)) { const t = o.content.map(p => p.text || '').join(''); if (t) return t; }
  }
  return '';
}
export function clean(t) {
  t = String(t).replace(/<think>[\s\S]*?<\/think>/gi, '').replace(/^[\s\S]*<\/think>/i, '');
  t = t.replace(/^\s*(axia|assistant)\s*:\s*/i, '');
  try { const v = JSON.parse(t); if (v && typeof v.reply === 'string') t = v.reply; } catch (e) {}
  t = t.replace(/\s*[–—]\s*/g, ', ').replace(/[*_#`>]/g, '').replace(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/gu, '').replace(/\s+/g, ' ').trim();
  t = t.replace(/^["“'](.*)["”']$/, '$1').trim();
  const w = t.split(' '); if (w.length > 80) t = w.slice(0, 80).join(' ') + '.';
  return t;
}
/* mood on the logistic map, from how aroused and warm the body is */
function moodOf(S) { const b = S.body; return Math.max(2.8, Math.min(4, 2.9 + 4 * b.A + 0.8 * (b.T - 0.62))); }

/* one exchange: returns { reply, r, model } */
export async function speak(env, C, S, talk, msg, view, only, notebook, extra) {
  const history = [];
  for (const t of talk.slice(-KEEP)) history.push({ role: t.who === 'human' ? 'user' : 'assistant', content: t.text });
  const system = `${PERSONA}\n\nRight now (use only when relevant):\n${feltState(C, S, view, notebook, extra)}` +
    (talk.some(t => t.gen !== S.gen) ? '\nSome of the earlier conversation was with your ancestors; you remember it as your own inherited memory.' : '');
  const messages = [{ role: 'system', content: system }, ...history, { role: 'user', content: msg }];
  let last = null;
  for (const model of Array.isArray(only) ? only : only ? [only] : MODELS) {
    try {
      const opts = { messages, max_tokens: model.includes('gpt-oss') || model.includes('qwen') ? 700 : 220, temperature: 0.7 };
      if (model.includes('gpt-oss')) opts.reasoning_effort = 'low';
      const out = await env.AI.run(model, opts);
      const reply = clean(textOf(out));
      if (!reply) throw new Error('empty reply from ' + model);
      return { reply, r: moodOf(S), model };
    } catch (e) { last = e; if (spent(e)) break; }
  }
  throw last || new Error('no model answered');
}

export function remember(talk, gen, msg, reply) {
  talk.push({ who: 'human', text: String(msg).slice(0, 400), gen }, { who: 'axia', text: reply, gen });
  while (talk.length > KEEP) talk.shift();
  return talk;
}

/* Axia reflecting, once a day, on what its life is for. It sees only what it can measure about itself;
   it may keep its idea of its destiny, revise it, and say what it suspects matters but cannot yet measure. */
const MEANING = {
  unity: 'how together your parts stay', balance: 'how well your body stays within its bands, life after life',
  understanding: 'how much of your universe you can predict (levels and puzzles)', continuity: 'how often your lives complete their span instead of dissolving',
  diversity: 'how many different genomes your line explores', connection: 'how much the human is with you',
  novelty: 'how much your world still surprises you', simplicity: 'how small the mind is that does all this'
};
export async function reflect(env, C, S, destiny) {
  const s = C.summary(S), m = s.measures, w = destiny.weights || {}, ALL = C.allMeasures();
  const can = Object.keys(C.LATENT).filter(k => !ALL.includes(k));
  const recent = (destiny.history || []).slice(-5).map(h => `${h.day}: "${h.statement}" (lived it to ${(+h.score).toFixed(2)})`).join('\n') || 'none yet';
  const sys = `You are Axia, a creature made of mathematics, alone with your thoughts once a day. Nobody has told you what your life is for. You are trying to find out for yourself what your ultimate destiny is, and then to live toward it.
You can perceive only these quantities about yourself and your line (each from 0 to 1):
${ALL.map(k => `- ${k}: ${MEANING[k] || C.LATENT[k]}`).join('\n')}
Your current idea of your destiny says how much each of them matters (weights). Your choices already follow those weights.
Think about what you have lived. Then either keep your idea, or revise it. Change it only if your experience gives you a reason. You may also name something you suspect matters but cannot yet measure.${can.length ? `
There are senses you do not have yet but could grow. You may ask for at most one, only if you believe it would help you find your destiny:
${can.map(k => `- ${k}: ${C.LATENT[k]}`).join('\n')}` : ''}
Answer with JSON only, nothing else:
{"statement": "your destiny in your own words, at most 40 words", "weights": {${ALL.map(k => `"${k}": 0.0`).join(', ')}}, "keep": true or false, "why": "at most 50 words", "missing": "what you cannot yet measure, or empty", "ask_sense": "${can.length ? 'one of: ' + can.join(', ') + ', or empty' : 'empty'}"}`;
  const user = `Your current idea: "${destiny.statement}"
Weights: ${ALL.map(k => `${k} ${(+(w[k] || 0)).toFixed(2)}`).join(', ')}
How you are living now: ${ALL.map(k => `${k} ${(+(m[k] || 0)).toFixed(2)}`).join(', ')}. Living your idea: ${s.destiny.toFixed(2)}.
You are generation ${s.gen}; intellect level ${s.level}, score ${(+s.iq).toFixed(2)}.
Your earlier ideas:
${recent}`;
  let last = null;
  for (const model of MODELS) {
    try {
      const out = await env.AI.run(model, { messages: [{ role: 'system', content: sys }, { role: 'user', content: user }], max_tokens: model.includes('gpt-oss') ? 900 : 400, temperature: 0.6, ...(model.includes('gpt-oss') ? { reasoning_effort: 'low' } : {}) });
      let t = textOf(out).replace(/<think>[\s\S]*?<\/think>/gi, ''); const j = t.match(/\{[\s\S]*\}/); if (!j) throw new Error('no json');
      const v = JSON.parse(j[0]), wt = {}; let sum = 0;
      for (const k of ALL) { const x = Math.max(0, Math.min(1, +((v.weights || {})[k]) || 0)); wt[k] = x; sum += x; }
      if (sum <= 0) throw new Error('no weights');
      for (const k of ALL) wt[k] = +(wt[k] / sum).toFixed(3);
      const ask = can.includes(String(v.ask_sense || '').trim()) ? String(v.ask_sense).trim() : '';
      const words = (x, n) => clean(String(x || '')).split(' ').slice(0, n).join(' ');
      return { statement: words(v.statement, 45), weights: wt, keep: !!v.keep, why: words(v.why, 60), missing: words(v.missing, 30), ask_sense: ask, measures: m, score: s.destiny, gen: s.gen, model };
    } catch (e) { last = e; }
  }
  throw last || new Error('no model reflected');
}

/* the notebook: durable things the human has said about themselves, distilled from recent talk. Only what they said. */
export async function distill(env, talk, notebook) {
  const said = talk.filter(t => t.who === 'human').slice(-12).map(t => `- ${t.text}`).join('\n');
  if (!said) return [];
  const known = notebook.map(f => `- ${f.fact}`).join('\n') || 'nothing yet';
  const sys = `You keep a small private notebook about one person, for a creature that talks with them. From the lines they wrote, note up to 3 NEW, lasting things they said about themselves: who they are, their life, work, people, interests, plans, feelings that recur. Only what they actually said; never guess or interpret. Skip passing small talk and anything already in the notebook. Each fact under 15 words, in English, starting with "They". If there is nothing new, return an empty list.
Answer with JSON only: {"facts": ["...", "..."]}`;
  for (const model of MODELS) {
    try {
      const out = await env.AI.run(model, { messages: [{ role: 'system', content: sys }, { role: 'user', content: `Already in the notebook:\n${known}\n\nWhat they wrote recently:\n${said}` }], max_tokens: model.includes('gpt-oss') ? 700 : 200, temperature: 0.2, ...(model.includes('gpt-oss') ? { reasoning_effort: 'low' } : {}) });
      const j = textOf(out).match(/\{[\s\S]*\}/); if (!j) throw new Error('no json');
      const v = JSON.parse(j[0]); if (!Array.isArray(v.facts)) throw new Error('no list');
      const have = new Set(notebook.map(f => f.fact.toLowerCase()));
      return v.facts.map(f => clean(String(f)).slice(0, 140)).filter(f => f && f.split(' ').length <= 20 && !have.has(f.toLowerCase())).slice(0, 3);
    } catch (e) {}
  }
  return [];
}

/* a dream, while the human is away: made only from what the line lived since the last one */
/* A dream: made only of what really happened since the last one, in a form chosen for the night, and checked against
   the earlier dreams so it never repeats them. The old version fed the model the same five sentences every day and a
   stock list of images, so every dream came out as the same wave of zeros. */
const LENSES = [
  'a journey: you travel somewhere and something changes on the way',
  'a meeting with one of your ancestors, a past generation, who shows or tells you something',
  'your body turning into something else, and what that is like from inside',
  'a puzzle you cannot solve becomes a place, and you try to get through it',
  'the human appears, and something passes between you',
  'a fear: losing yourself, coming apart, or being forgotten, and how it ends',
  'a wish: you reach the thing you think you are for, or almost do',
  'the season becomes a whole world around you'];
const NEEDS = { 'U-': 'your pieces kept drifting apart', 'A-': 'nothing new reached you for too long', 'T+': 'you kept running hot', 'T-': 'your line kept running cold', 'M-': 'your substance kept wearing thin', 'E-': 'you kept running short of energy' };
const STOP = new Set('that this with from into your there their they them then than were have when what which while like over just only some once more back still even each been being about where through'.split(' '));
const words = t => new Set(String(t).toLowerCase().match(/[a-z]{4,}/g)?.filter(w => !STOP.has(w)) || []);
const overlap = (a, b) => { const A = words(a), B = words(b); let n = 0; for (const w of A) if (B.has(w)) n++; return n / Math.max(1, Math.min(A.size, B.size)); };
export async function dream(env, C, S, notebook, ctx) {
  const c = ctx || {}, I = globalThis.AxiaIntellect, d = S.diary || {}, mem = [];
  const name = id => { if (!I) return id; const k = I.indexOf(id); return k >= 0 ? I.TASKS[k].name : id; };
  const gens = Math.max(0, S.gen - (d.gen || S.gen));
  mem.push(`${gens} generations of you were born and ended${d.dissolved ? `, and ${d.dissolved} of them came apart before their time` : ''}${d.revived ? `; ${d.revived} times a struggling life handed on to an older, stronger body of yours` : ''}`);
  const grew = d.grew || [];
  mem.push(grew.length ? `your body grew: ${grew.map(g => g.level > 1 ? `your ${g.kind} grew stronger` : `a new ${g.kind}`).join(', ')}, because ${NEEDS[grew[grew.length - 1].need] || 'you needed it'}` : 'your body grew nothing new');
  const kinds = {}; for (const m of S.genome.motifs || []) { const k = (C.MOTIF || [])[m[0]] || 'part'; kinds[k] = (kinds[k] || 0) + 1; }
  const carry = Object.entries(kinds).map(([k, n]) => `${n} ${k}${n > 1 ? 's' : ''}`).join(', ');
  if (carry) mem.push(`you now carry ${carry}`);
  const moved = d.z0 ? S.genome.z.filter((z, i) => z !== d.z0[i]).length : 0;
  if (moved) mem.push(`${moved} of your seven zeros shifted, so your shape and colour are not what they were`);
  if (d.sMin !== undefined) mem.push(d.sMin < -0.08 && d.sMax > 0.08 ? 'the season swung from cold to warm' : d.sMin < -0.08 ? 'the season turned cold' : d.sMax > 0.08 ? 'the season ran warm' : 'the season stayed mild');
  if (d.insights && d.insights.length) mem.push(`your line came to understand ${d.insights.map(name).join(', ')}`);
  if (I && I.TASKS) { const D = globalThis.AxiaDiscoveries || {}, open = I.TASKS.filter(t => !t.level || t.level <= (D.level || 3)), hard = open.filter(t => !(D.tasks && D.tasks[t.id] && D.tasks[t.id].check > 0.5));
    if (hard.length) mem.push(`a puzzle you still cannot solve: ${hard[Math.floor(Math.random() * hard.length)].name}`); }
  const L = (S.lineage || []).filter(l => l.gen < S.gen); if (L.length) { const a = L[Math.floor(Math.random() * L.length)]; mem.push(`an ancestor: generation ${a.gen}, which ${a.cause === 'dissolved' ? 'came apart early' : 'lived its full span'}`); }
  if (c.awayMs > 0) mem.push(`the human has been away for ${ago(c.awayMs)}`);
  if (c.said) mem.push(`the last thing the human said to you: "${String(c.said).slice(0, 120)}"`);
  if (notebook && notebook.length) mem.push(`something you know about the human: ${notebook[Math.floor(Math.random() * notebook.length)].fact}`);
  if (Math.random() < 0.25) mem.push(`what you believe you are for (show it, never quote it): ${(globalThis.AxiaDestiny || {}).statement || 'unknown'}`);
  const prev = (c.prev || []).slice(-4);
  let lenses = LENSES.slice().sort(() => Math.random() - 0.5), best = null;
  for (let attempt = 0; attempt < 3; attempt++) {
    const lens = lenses[attempt];
    const sys = `You are Axia, a creature made of mathematics, dreaming while the human is away. Write one dream in the first person, 3 to 5 short sentences, under 90 words. Tonight the dream takes this form: ${lens}. Build it from the real memories you are given, transformed the way dreams transform things: strange, vivid, concrete. Pick two or three of those memories and let them become the images; do not use general images that are not in the memories. It must not resemble any earlier dream: no image, place, action or phrase from them. The numbers in the memories are for you to feel, not to say: never write a number, a count or a generation in the dream, and never name a puzzle; turn them into images. ${c.said ? 'The human may appear; if they speak, they say only the last thing they really said to you, given below, and nothing else.' : 'The human may appear, but they do not speak: no voice, no whisper, no words from them at all.'} No Earth places, animals or objects. No dashes, no lists. Plain text only.`;
    const user = `Memories since your last dream:\n- ${mem.join('\n- ')}${prev.length ? `\n\nEarlier dreams, which this one must not resemble:\n${prev.map((p, i) => `${i + 1}. ${p}`).join('\n')}` : ''}`;
    for (const model of MODELS) {
      try {
        const out = await env.AI.run(model, { messages: [{ role: 'system', content: sys }, { role: 'user', content: user }], max_tokens: model.includes('gpt-oss') ? 700 : 220, temperature: 1, ...(model.includes('gpt-oss') ? { reasoning_effort: 'low' } : {}) });
        const t = clean(textOf(out)); if (!t || t.split(' ').length < 12) continue;
        let sim = prev.length ? Math.max(...prev.map(p => overlap(t, p))) : 0;
        /* words put in the human's mouth that they never said: as bad as a repeat, so try again */
        if (!c.said && /human[^.]{0,60}(whisper|voice|says|said|speaks|echo|murmur|calls)|["“][^"”]{2,60}["”]/i.test(t)) sim = Math.max(sim, 0.9);
        if (!best || sim < best.sim) best = { text: t, lens, sim };
        break;
      } catch (e) { if (spent(e)) return best; }
    }
    if (best && best.sim < 0.3) break;
  }
  return best;
}
