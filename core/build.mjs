// Copies the app's public files into core/site, which the worker serves as static assets.
import { cpSync, rmSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
const here = dirname(fileURLToPath(import.meta.url)), root = join(here, '..'), out = join(here, 'site');
rmSync(out, { recursive: true, force: true }); mkdirSync(out);
for (const f of ['index.html', 'about.html', 'manifest.json', 'sw.js', 'lapse.js', 'icons', 'mind']) cpSync(join(root, f), join(out, f), { recursive: true });
console.log('site ready:', out);
