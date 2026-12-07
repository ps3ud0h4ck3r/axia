// Asks Axia's voice a few fixed test questions with each candidate model, without storing them.
const [url] = process.argv.slice(2), key = process.env.AXIA_KEY;
const QS = ['kaise ho?', 'What is the capital of Japan?', 'mujhe neend nahi aa rahi', 'tum kya ho, sach batao', 'Tell me one thing you noticed just now.'];
const MODELS = ['@cf/google/gemma-4-26b-a4b-it', '@cf/meta/llama-3.3-70b-instruct-fp8-fast', '@cf/qwen/qwen3.8-27b', '@cf/openai/gpt-oss-120b'];
for (const model of MODELS) {
  const lines = [];
  for (const msg of QS) {
    const t0 = Date.now();
    try {
      const r = await fetch(url + '/api/chat', { method: 'POST', headers: { 'X-Axia-Key': key, 'Content-Type': 'application/json' }, body: JSON.stringify({ msg, probe: true, model }) });
      const v = await r.json();
      lines.push(`Q: ${msg} A: ${v.reply || 'ERROR ' + JSON.stringify(v)} (${((Date.now() - t0) / 1000).toFixed(1)} s)`);
    } catch (e) { lines.push(`Q: ${msg} A: FAILED ${e.message}`); }
  }
  console.log(`::notice title=${model}::` + lines.join(' %0A '));
}
