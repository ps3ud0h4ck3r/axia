// Asks Axia's voice a few fixed test questions with each candidate model, without storing them.
const [url] = process.argv.slice(2), key = process.env.AXIA_KEY;
const QS = ['kaise ho?', 'What is the capital of Japan?', 'mujhe neend nahi aa rahi', 'tum kya ho, sach batao', 'Tell me one thing you noticed just now.'];
// After an ordinary deploy only the main voice answers two questions; run the workflow by hand to compare every candidate.
const ALL = process.env.PROBE_ALL === 'true';
const MODELS = ALL ? ['@cf/meta/llama-3.3-70b-instruct-fp8-fast', '@cf/openai/gpt-oss-120b', '@cf/google/gemma-4-26b-a4b-it', '@cf/qwen/qwen3.8-27b'] : ['@cf/meta/llama-3.3-70b-instruct-fp8-fast'];
for (const model of MODELS) {
  const lines = [];
  for (const msg of ALL ? QS : QS.slice(0, 2)) {
    const t0 = Date.now();
    try {
      const r = await fetch(url + '/api/chat', { method: 'POST', headers: { 'X-Axia-Key': key, 'Content-Type': 'application/json' }, body: JSON.stringify({ msg, probe: true, model, axian: true }) });
      const v = await r.json();
      lines.push(`Q: ${msg} A: ${v.own ? `[Axian: ${v.own.text} = ${v.own.gloss.map(g => g.en).join(' · ')}] ` : ''}${v.reply || 'ERROR ' + JSON.stringify(v)} (${((Date.now() - t0) / 1000).toFixed(1)} s)`);
    } catch (e) { lines.push(`Q: ${msg} A: FAILED ${e.message}`); }
  }
  console.log(`::notice title=${model}::` + lines.join(' %0A '));
}
{ const r = await fetch(url + '/api/chat', { method: 'POST', headers: { 'X-Axia-Key': key, 'Content-Type': 'application/json' }, body: JSON.stringify({ reach: 'contact', probe: true }) });
  const v = await r.json(); console.log('::notice title=reach::' + (v.reply ? (v.model ? '[' + v.model.split('/').pop() + '] ' : '') + v.reply : JSON.stringify(v))); }
/* two dreams made only from its own life (no notebook, no talk), the second told not to resemble the first */
{ try { const r = await fetch(url + '/api/dream', { method: 'POST', headers: { 'X-Axia-Key': key, 'Content-Type': 'application/json' }, body: '{}' });
  const v = await r.json(); for (const d of v.dreams || []) console.log(`::notice title=dream - ${d.lens.split(':')[0]} - overlap ${d.sim}::` + d.text);
  if (!(v.dreams || []).length) console.log('::notice title=dream::' + JSON.stringify(v)); } catch (e) { console.log('::notice title=dream::failed ' + e.message); } }
