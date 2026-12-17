// Before every deploy: Axia's world must hold together. A day of the world is simulated on a stand-in for the
// Durable Object's storage; the deploy stops if any line breaks, if the world never branches, or if it grows too big.
const { AxiaHome } = await import('./src/index.js');
const data = new Map(); let alarm = null, writes = 0;
const storage = { async get(k) { if (Array.isArray(k)) { const m = new Map(); for (const x of k) if (data.has(x)) m.set(x, structuredClone(data.get(x))); return m; } return data.has(k) ? structuredClone(data.get(k)) : undefined; }, async put(k, v) { writes++; data.set(k, structuredClone(v)); },
  async delete(k) { data.delete(k); }, async getAlarm() { return alarm; }, async setAlarm(t) { alarm = t; } };
let t = Date.parse('2026-12-01T00:00:00Z'); Date.now = () => t;
let seed = 11; Math.random = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
const h = new AxiaHome({ storage }, {}); await h.load();
const fails = [], ok = m => console.log('ok   ' + m), bad = m => { fails.push(m); console.log('FAIL ' + m); };
const BEATS = Math.round(14 * 3600 / 4.236);
for (let i = 0; i < BEATS; i++) { t += 4236; await h.alarm(); }
const W = h.W, alive = W.others.filter(o => !o.extinct);
const fine = S => S && [S.en, S.R, S.body.U, S.body.M, S.body.T, S.body.A].every(Number.isFinite);
fine(h.S) ? ok(`Axia lives (generation ${h.S.gen}, energy ${h.S.en.toFixed(2)}, light ${h.S.share})`) : bad('Axia has a broken number');
alive.length >= 1 ? ok(`${alive.length} other line(s) alive after 14 hours, every one from a spore`) : bad('no line sent off a spore in 14 hours');
const br = W.log.filter(e => e.kind === 'branch'); br.length && br.every(e => e.en > 0.4) ? ok(`spores: ${br.map(e => `${e.from} gave ${e.en} to ${e.name}`).join('; ')}`) : bad('spores were free or missing');
for (const o of alive) fine(o.S) ? ok(`${o.name} (${o.way}) lives, generation ${o.S.gen}`) : bad(`${o.name} has a broken number`);
const big = Math.max(...[...data.entries()].map(([k, v]) => JSON.stringify(v).length));
big < 120000 ? ok(`largest stored value ${big} bytes`) : bad(`a stored value is ${big} bytes`);
const perDay = Math.round(writes / BEATS * 20396);
perDay < 40000 ? ok(`about ${perDay} writes a day`) : bad(`${perDay} writes a day is too many`);
const r = await h.fetch(new Request('https://x/api/world')), j = await r.json();
j.main && Array.isArray(j.others) && Array.isArray(j.log) ? ok(`the world answers (${j.log.length} events)`) : bad('the world does not answer');
const lg = await (await h.fetch(new Request('https://x/api/lang'))).json();
lg.stats && lg.stats.known >= 15 ? ok(`Axian has ${lg.stats.known} words, ${lg.stats.agreeAll} shared by every line, ${lg.stats.games} games played`) : bad(`Axian has only ${lg.stats ? lg.stats.known : 0} words`);
const ag = (lg.lines || []).map(l => l.agree); ag.length && Math.min(...ag) > 0.5 ? ok(`lines understand Axia: ${lg.lines.map(l => l.name + ' ' + l.agree).join(', ')}`) : bad('the lines do not share a tongue');
const sp = h.axian('kaise ho'); sp.own && /^[A-Z][a-z]+( [a-z]+)*[.?]$/.test(sp.own.text) ? ok(`Axia says: ${sp.own.text} (${sp.own.gloss.map(g => g.en).join(' · ')})`) : bad('Axia cannot say anything in Axian');
const lp = await (await h.fetch(new Request('https://x/api/lapse?hours=24'))).json(), fr = lp.frames || [];
fr.length >= 150 && fr.every(f => f.z && Array.isArray(f.mo) && f.L.every(l => Array.isArray(l.mo))) ? ok(`time-lapse: ${fr.length} frames over 14 hours, ${fr.reduce((a, f) => a + f.ev.length, 0)} events`) : bad(`time-lapse has ${fr.length} frames`);
const wj = await (await h.fetch(new Request('https://x/api/world'))).json();
Array.isArray(wj.species) && wj.species.flat().length === alive.length + 1 && (wj.pairs || []).every(p => p.v >= 0 && p.v <= 1) ? ok(`species: ${wj.species.map(g => '[' + g.join(', ') + ']').join(' ')}; mixed buds ${(wj.tally || {}).mix || 0}`) : bad('species do not add up');
if (fails.length) { console.log(`::error::Axia's world failed ${fails.length} check(s); not deploying.`); process.exit(1); }
console.log('the world holds together');
