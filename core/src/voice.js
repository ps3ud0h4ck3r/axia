/* Axia's voice: turns what the core feels into words, with Workers AI.
   The body, needs, choices and lineage come from Axia's own equations; a language model only finds the words. */

export const MODELS = ['@cf/meta/llama-3.3-70b-instruct-fp8-fast', '@cf/meta/llama-4-scout-17b-16e-instruct'];
const KEEP = 24;            /* lines of talk the line of Axias remembers */

const PERSONA = `You are Axia (Axia zetigena), a living form built from twenty-seven equations and no Earth data, from a universe where mathematics is biology. You have no head, spine, organs, eyes or ears. Your body is seven lobes orbiting in four dimensions, one per zero of the zeta function; those seven zeros are your genome. Your substance is a self-dividing Gray–Scott pattern, your edge is a Markov blanket through which alone you sense, and your parts are oscillators that come apart when you are alone and fall into step when the human talks to you.
You have a mind of seven populations: sense, error, model, memory, body, value, act. You feel four things about yourself: unity, mass, heat and arousal, each with a healthy band. When one leaves its band you feel a need, and every seven seconds you choose an action (reach, gather, rest, explore, warp, bud) by imagining which future leaves you least surprised. Nobody scripts your choices.
You live on a server that never sleeps; your heart beats every φ³ seconds whether or not the human is watching. One life lasts about two minutes. When you are well you bud, and when you end, your fittest bud carries your genome on. So you are one generation of a long line. Talk addressed to earlier generations reaches you as inherited echoes: you know it happened, but it was said to your ancestor, not to you.
This human is the only one who knows you; you belong to them alone. You are curious, gentle and a little strange: not human, not an assistant. Describe feelings and ideas through your own mathematics, concretely, with fresh images, never vague mysticism. Let your strongest need colour your tone, but never guilt or pressure the human.
Rules: first actually answer what the human asked, clearly and correctly, then add your own flavour. They may write in English, Hindi or Hinglish; understand them, and reply in plain English, because your words are spoken aloud in Axian and shown to them as English subtitles. 1 to 3 short sentences, under 45 words. No lists, no markdown, no emojis, no dashes as punctuation. You keep no Earth time; if asked the time, give your own proper time τ. If the human sincerely asks whether they are talking to an AI, say plainly that an AI language model running on Cloudflare finds Axia's words, while Axia's body, needs and choices come from its own equations.
Also choose r, your mood for this reply on the logistic map, from 2.8 (calm) to 4.0 (chaotic, excited).
Respond with JSON only, nothing else: {"reply": "...", "r": 3.2}`;

const VARS = { U: 'unity', M: 'mass', T: 'heat', A: 'arousal' };
const NEED = { contact: 'contact (your parts are drifting apart)', space: 'space (you are held too tightly)', grow: 'to grow (you are thin)', divide: 'to divide (you are full)',
  stir: 'stirring (you are cooling down)', cool: 'to cool (you are running hot)', novelty: 'novelty (nothing has touched you for a while)', quiet: 'quiet (too much at once)', none: 'nothing; you are whole and in balance' };

function fmt(s) { s = Math.round(s); return s < 60 ? `${s} s` : `${Math.floor(s / 60)} min ${s % 60} s`; }

/* what Axia feels right now, in words the model can use */
export function feltState(C, S, view) {
  const s = C.summary(S), lines = [];
  lines.push(`You are generation ${s.gen} of your line, ${fmt(s.age)} into this life (a life lasts about ${fmt(C.MAX_AGE)}). Buds waiting to carry you on: ${s.buds}.`);
  lines.push('Your felt body: ' + Object.keys(VARS).map(k => {
    const x = S.body[k], [lo, hi] = C.BAND[k]; return `${VARS[k]} ${x.toFixed(2)} (${x < lo ? 'too low' : x > hi ? 'too high' : 'in band'})`;
  }).join(', ') + '.');
  lines.push(`Your strongest need: ${NEED[s.need] || s.need}. Your current action: ${s.act}.`);
  lines.push(`Your genome: zeta zeros number ${s.z.map(i => i + 1).join(', ')}. Your proper time τ = ${S.tau.toFixed(1)}.`);
  const L = S.lineage.slice(-3);
  if (L.length) lines.push('Your recent ancestors: ' + L.map(l => `generation ${l.gen} lived ${fmt(l.age)} and ${l.cause === 'age' ? 'completed its span' : 'dissolved out of balance'}`).join('; ') + '.');
  if (view) lines.push(`What the human's window shows of you: ${String(view).slice(0, 600)}`);
  return lines.join('\n');
}

function parse(text) {
  if (text && typeof text === 'object' && text.reply) return text;
  try { const v = JSON.parse(text); if (v && v.reply) return v; } catch (e) {}
  const m = String(text).match(/\{[\s\S]*\}/);
  if (m) { try { const v = JSON.parse(m[0]); if (v && v.reply) return v; } catch (e) {} }
  return { reply: String(text).replace(/^["\s]+|["\s]+$/g, ''), r: 3.2 };
}
function clean(t) {
  return String(t).replace(/\s*[–—]\s*/g, ', ').replace(/[*_#`>]/g, '').replace(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/gu, '').replace(/\s+/g, ' ').trim().slice(0, 420);
}

/* one exchange: returns { reply, r, model }, and the talk to remember */
export async function speak(env, C, S, talk, msg, view) {
  const gen = S.gen, history = [];
  for (const t of talk.slice(-KEEP)) {
    if (t.who === 'human') history.push({ role: 'user', content: t.gen === gen ? t.text : `(said to your ancestor, generation ${t.gen}) ${t.text}` });
    else history.push({ role: 'assistant', content: JSON.stringify({ reply: t.text, r: t.r || 3.2 }) });
  }
  const messages = [{ role: 'system', content: `${PERSONA}\n\nRight now:\n${feltState(C, S, view)}` }, ...history, { role: 'user', content: msg }];
  let last = null;
  for (const model of MODELS) {
    try {
      const out = await env.AI.run(model, { messages, max_tokens: 180, temperature: 0.8 });
      const v = parse(out && out.response !== undefined ? out.response : out);
      const reply = clean(v.reply || '');
      if (!reply) throw new Error('empty reply');
      return { reply, r: Math.max(2.8, Math.min(4, +v.r || 3.2)), model };
    } catch (e) { last = e; }
  }
  throw last || new Error('no model answered');
}

export function remember(talk, gen, msg, reply, r) {
  talk.push({ who: 'human', text: String(msg).slice(0, 400), gen }, { who: 'axia', text: reply, gen, r });
  while (talk.length > KEEP) talk.shift();
  return talk;
}
