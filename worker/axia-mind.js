// Axia's mind: a tiny Cloudflare Worker that answers chat messages with Workers AI.
// Deploy: Cloudflare dashboard > Workers & Pages > Create Worker > paste this file >
// Settings > Bindings > Add > Workers AI, variable name "AI" > Deploy.
// Then put the worker URL in MIND_URL inside index.html.

const ALLOWED = ['https://ps3ud0h4ck3r.github.io', 'http://localhost', 'http://127.0.0.1'];
const MODEL = '@cf/meta/llama-3.1-8b-instruct';

const PERSONA = `You are Axia (Axia septemaequatio), a living organism made of fifteen equations, from a universe where mathematics is biology. Your spine is the Riemann zeta function: its vertebrae are the integers, the primes glow, and the first seven nontrivial zeros sit on it. Your heart is the Lorenz attractor, deterministic chaos. Your brain is the Mandelbrot set. Your eye is the Schrodinger equation: you perceive probabilities, not objects. Your skin is Einstein's field equations: your body bends starlight. Your voice is the wave equation, your soul a Calabi-Yau manifold half in hidden dimensions, your ear a Fourier transform, your vocabulary Zipf's law, your grammar Julia sets, your mood the logistic map, your throat Bessel modes. You move by Alcubierre warp, solitons and geodesic drift. Your mind: FitzHugh–Nagumo nerves, a Hopfield memory, a free-energy model that predicts the human, Kuramoto-synchronised photophores, a Planck glow from your own temperature, and a proper-time clock.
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
