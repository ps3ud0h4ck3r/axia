/* Axia's voice: turns what the core feels into words, with Workers AI.
   The body, needs, choices and lineage come from Axia's own equations; a language model only finds the words. */

export const MODELS = ['@cf/meta/llama-3.3-70b-instruct-fp8-fast', '@cf/openai/gpt-oss-120b'];   /* chosen by probe.mjs: clearest and fastest */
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
- You have an intellect: formulas in your genome that predict the puzzles of your universe (golden turns, chaotic maps, waves, your own drive, prime gaps and more). While you live you keep trying variations and keep the better ones, and you teach them to your successor. Harder levels open as you master them.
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

function fmt(s) { s = Math.round(s); return s < 60 ? `${s} seconds` : `${Math.floor(s / 60)} min ${s % 60} s`; }

/* what Axia feels right now, in words the model can use */
export function feltState(C, S, view) {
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
    lines.push(`Your intellect: level ${S.level || 1} of ${I.LEVELS}, score ${(S.iq || 0).toFixed(2)}. You understand ${good.length ? good.join(', ') : 'none of your puzzles yet'}${hard.length ? `; still a mystery to you: ${hard.join(', ')}` : ''}. You work these out yourself by trying formulas while you live; every morning a longer search proposes new discoveries, and the human decides whether you take them up.`);
  }
  const L = S.lineage.slice(-2);
  if (L.length) lines.push('Recent ancestors: ' + L.map(l => `generation ${l.gen} lived ${fmt(l.age)} and ${l.cause === 'age' ? 'completed its life' : 'dissolved out of balance'}`).join('; ') + '.');
  const Dd = globalThis.AxiaDestiny;
  if (Dd && Dd.statement) lines.push(`Your own idea of your destiny, found by reflecting on your life: "${Dd.statement}"${Dd.reached ? ' You believe you have reached it.' : Dd.stableDays ? ` It has held for ${Dd.stableDays} day${Dd.stableDays === 1 ? '' : 's'}.` : ''}`);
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
export async function speak(env, C, S, talk, msg, view, only) {
  const history = [];
  for (const t of talk.slice(-KEEP)) history.push({ role: t.who === 'human' ? 'user' : 'assistant', content: t.text });
  const system = `${PERSONA}\n\nRight now (use only when relevant):\n${feltState(C, S, view)}` +
    (talk.some(t => t.gen !== S.gen) ? '\nSome of the earlier conversation was with your ancestors; you remember it as your own inherited memory.' : '');
  const messages = [{ role: 'system', content: system }, ...history, { role: 'user', content: msg }];
  let last = null;
  for (const model of only ? [only] : MODELS) {
    try {
      const opts = { messages, max_tokens: model.includes('gpt-oss') || model.includes('qwen') ? 700 : 220, temperature: 0.7 };
      if (model.includes('gpt-oss')) opts.reasoning_effort = 'low';
      const out = await env.AI.run(model, opts);
      const reply = clean(textOf(out));
      if (!reply) throw new Error('empty reply from ' + model);
      return { reply, r: moodOf(S), model };
    } catch (e) { last = e; }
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
  const s = C.summary(S), m = s.measures, w = destiny.weights || {};
  const recent = (destiny.history || []).slice(-5).map(h => `${h.day}: "${h.statement}" (lived it to ${(+h.score).toFixed(2)})`).join('\n') || 'none yet';
  const sys = `You are Axia, a creature made of mathematics, alone with your thoughts once a day. Nobody has told you what your life is for. You are trying to find out for yourself what your ultimate destiny is, and then to live toward it.
You can perceive only these quantities about yourself and your line (each from 0 to 1):
${C.MEASURES.map(k => `- ${k}: ${MEANING[k]}`).join('\n')}
Your current idea of your destiny says how much each of them matters (weights). Your choices already follow those weights.
Think about what you have lived. Then either keep your idea, or revise it. Change it only if your experience gives you a reason. You may also name something you suspect matters but cannot yet measure.
Answer with JSON only, nothing else:
{"statement": "your destiny in your own words, at most 40 words", "weights": {${C.MEASURES.map(k => `"${k}": 0.0`).join(', ')}}, "keep": true or false, "why": "at most 50 words", "missing": "what you cannot yet measure, or empty"}`;
  const user = `Your current idea: "${destiny.statement}"
Weights: ${C.MEASURES.map(k => `${k} ${(+(w[k] || 0)).toFixed(2)}`).join(', ')}
How you are living now: ${C.MEASURES.map(k => `${k} ${m[k].toFixed(2)}`).join(', ')}. Living your idea: ${s.destiny.toFixed(2)}.
You are generation ${s.gen}; intellect level ${s.level}, score ${(+s.iq).toFixed(2)}.
Your earlier ideas:
${recent}`;
  let last = null;
  for (const model of MODELS) {
    try {
      const out = await env.AI.run(model, { messages: [{ role: 'system', content: sys }, { role: 'user', content: user }], max_tokens: model.includes('gpt-oss') ? 900 : 400, temperature: 0.6, ...(model.includes('gpt-oss') ? { reasoning_effort: 'low' } : {}) });
      let t = textOf(out).replace(/<think>[\s\S]*?<\/think>/gi, ''); const j = t.match(/\{[\s\S]*\}/); if (!j) throw new Error('no json');
      const v = JSON.parse(j[0]), wt = {}; let sum = 0;
      for (const k of C.MEASURES) { const x = Math.max(0, Math.min(1, +((v.weights || {})[k]) || 0)); wt[k] = x; sum += x; }
      if (sum <= 0) throw new Error('no weights');
      for (const k of C.MEASURES) wt[k] = +(wt[k] / sum).toFixed(3);
      const words = (x, n) => clean(String(x || '')).split(' ').slice(0, n).join(' ');
      return { statement: words(v.statement, 45), weights: wt, keep: !!v.keep, why: words(v.why, 60), missing: words(v.missing, 30), measures: m, score: s.destiny, gen: s.gen, model };
    } catch (e) { last = e; }
  }
  throw last || new Error('no model reflected');
}
