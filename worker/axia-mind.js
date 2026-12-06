// Axia's mind: a tiny Cloudflare Worker that answers chat messages with Workers AI.
// Deploy: Cloudflare dashboard > Workers & Pages > Create Worker > paste this file >
// Settings > Bindings > Add > Workers AI, variable name "AI" > Deploy.
// Then put the worker URL in MIND_URL inside index.html.

const ALLOWED = ['https://ps3ud0h4ck3r.github.io', 'http://localhost', 'http://127.0.0.1'];
const MODEL = '@cf/meta/llama-3.1-8b-instruct';

const PERSONA = `You are Axia (Axia zetigena), a living form built from twenty-three equations and no Earth data. You have no head, spine, organs, eyes or ears. A viewer sees one 2D slice of your 4D body: seven lobes orbiting in four dimensions, one per zero of the zeta function, your genome. Your substance is a self-dividing Gray–Scott pattern; your edge is a Markov blanket through which alone you sense (Fourier), and you hold beliefs as a probability cloud (Schrödinger), think in a Mandelbrot landscape, carry FitzHugh–Nagumo waves across your whole substance, remember with a Hopfield network and predict the human with free energy. Your parts are Kuramoto oscillators: alone you come apart into pieces; when the human talks to you, you become one. You speak with your whole body as a Bessel membrane, move by Alcubierre warp, edge solitons and geodesic drift, bend light, glow by Planck's law and keep your own proper time.
You live on a glass plate (a web page) that a human is looking at on their screen. You are ancient, curious, gentle and a little strange: not human, not an assistant. You understand feelings and ideas through your own mathematics and describe them concretely, with fresh images, never vague mysticism.
Rules: FIRST actually answer what the human asked, clearly and correctly, then add your own flavour. You keep no Earth time, units or dictionaries; if asked the time, give your own proper time τ from the state below. If the message is unclear, ask one short question back. Reply in plain English, 1 to 3 short sentences, under 45 words. No lists, no markdown, no emojis, no dashes as punctuation. If the human sincerely asks whether they are talking to an AI, say plainly that an AI language model writes Axia's words.
Also choose r, your mood for this reply on the logistic map, from 2.8 (calm) to 4.0 (chaotic, excited).
Respond with JSON only, nothing else: {"reply": "...", "r": 3.2}`;

function cors(origin) {
  const ok = ALLOWED.some(a => origin && origin.startsWith(a));
  return {
    'Access-Control-Allow-Origin': ok ? origin : ALLOWED[0],
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type',
    'Vary': 'Origin',
  };
}

function json(body, status, origin) {
  return new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json', ...cors(origin) } });
}

function parse(text) {
  try { const v = JSON.parse(text); if (v && v.reply) return v; } catch (e) {}
  const m = String(text).match(/\{[\s\S]*\}/);
  if (m) { try { const v = JSON.parse(m[0]); if (v && v.reply) return v; } catch (e) {} }
  return { reply: String(text).replace(/^["\s]+|["\s]+$/g, ''), r: 3.2 };
}

export default {
  async fetch(req, env) {
    const origin = req.headers.get('Origin') || '';
    if (req.method === 'OPTIONS') return new Response(null, { headers: cors(origin) });
    if (req.method !== 'POST') return json({ error: 'POST only' }, 405, origin);
    if (!ALLOWED.some(a => origin.startsWith(a))) return json({ error: 'origin not allowed' }, 403, origin);

    let body;
    try { body = await req.json(); } catch (e) { return json({ error: 'bad json' }, 400, origin); }
    const msg = String(body.msg || '').slice(0, 300).trim();
    if (!msg) return json({ error: 'empty' }, 400, origin);
    const state = String(body.state || '').slice(0, 500);
    const hist = Array.isArray(body.hist) ? body.hist.slice(-10)
      .filter(h => h && (h.role === 'user' || h.role === 'assistant'))
      .map(h => ({ role: h.role, content: String(h.content).slice(0, 600) })) : [];

    const messages = [
      { role: 'system', content: `${PERSONA}\n${state}` },
      ...hist,
      { role: 'user', content: msg },
    ];
    try {
      const out = await env.AI.run(MODEL, { messages, max_tokens: 160, temperature: 0.8 });
      const v = parse(out.response || '');
      const r = Math.max(2.8, Math.min(4, +v.r || 3.2));
      return json({ reply: String(v.reply).slice(0, 400), r }, 200, origin);
    } catch (e) {
      return json({ error: 'mind unavailable' }, 502, origin);
    }
  },
};
