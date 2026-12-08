// Writes the day's growth into mind/growth.json, the log the app shows under Growth, and a short note for Lokansh's phone.
// Reads what evolve.mjs and reflect.mjs found today (/tmp/growth-evolve.json, /tmp/growth-reflect.json).
import fs from 'node:fs';
const here = new URL('.', import.meta.url).pathname, file = here + 'growth.json';
const read = f => { try { return JSON.parse(fs.readFileSync(f, 'utf8')); } catch (e) { return null; } };
const ev = read('/tmp/growth-evolve.json'), rf = read('/tmp/growth-reflect.json');
if (!ev && !rf) { console.log('nothing to record today'); process.exit(0); }
const today = (ev && ev.day) || new Date().toISOString().slice(0, 10);
const entry = ev ? { ...ev } : { day: today, gen: null, iq: null, level: null, unseen: null, puzzles: 0, searched: 0, improved: [], lang: null, ask: null, changed: false };
entry.destiny = rf || null;
entry.changed = !!(entry.changed || (rf && (!rf.kept || rf.sense)));
const log = read(file) || [];   /* every run is recorded, a second one on the same day too */
log.push(entry);
fs.writeFileSync(file, JSON.stringify(log.slice(-730), null, 1) + '\n');

/* the note: numbers and fixed words only */
const f3 = x => (+x).toFixed(3), bits = [];
if (entry.level && entry.level.to > entry.level.from) bits.push(`Level ${entry.level.from} to ${entry.level.to}`);
if (entry.unseen) bits.push(`understanding ${f3(entry.unseen.before)} to ${f3(entry.unseen.after)}`);
if (entry.improved.length) bits.push(`${entry.improved.length} formula${entry.improved.length === 1 ? '' : 's'} improved`);
if (entry.ask) bits.push(entry.ask === 'memory' ? 'one more step of memory' : `a new word, ${entry.ask}`);
if (rf) bits.push(rf.sense ? `grew the sense ${rf.sense}` : rf.kept ? `destiny held ${rf.stableDays} day${rf.stableDays === 1 ? '' : 's'}` : 'revised its destiny');
const note = (entry.changed ? 'Axia changed itself today: ' : 'Axia searched today, nothing beat what it knows: ') + bits.join(', ') + '.';
fs.writeFileSync('/tmp/growth-note.txt', note);
console.log(note);
