/* Notifications to Lokansh's phone, by Web Push. The push carries no words: it only wakes the app's service worker,
   which then asks Axia's home (with his key) what to show. So nothing Axia says passes through the push service.
   The signing keys are made inside Axia's home the first time and never leave it. */

const enc = s => new TextEncoder().encode(s);
export function b64u(bytes) {
  if (typeof bytes === 'string') bytes = enc(bytes);
  let s = ''; for (const b of bytes) s += String.fromCharCode(b);
  return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

export async function vapid(storage) {
  let v = await storage.get('vapid');
  if (!v) {
    const kp = await crypto.subtle.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, true, ['sign', 'verify']);
    const priv = await crypto.subtle.exportKey('jwk', kp.privateKey), raw = new Uint8Array(await crypto.subtle.exportKey('raw', kp.publicKey));
    v = { priv, pub: b64u(raw) }; await storage.put('vapid', v);
  }
  return v;
}

async function token(v, endpoint) {
  const aud = new URL(endpoint).origin;
  const key = await crypto.subtle.importKey('jwk', v.priv, { name: 'ECDSA', namedCurve: 'P-256' }, false, ['sign']);
  const h = b64u(JSON.stringify({ typ: 'JWT', alg: 'ES256' })), p = b64u(JSON.stringify({ aud, exp: Math.floor(Date.now() / 1000) + 12 * 3600, sub: 'https://axia.superakash.workers.dev' }));
  const sig = new Uint8Array(await crypto.subtle.sign({ name: 'ECDSA', hash: 'SHA-256' }, key, enc(`${h}.${p}`)));
  return `${h}.${p}.${b64u(sig)}`;
}

/* Delhi's clock is only for not waking him: no pushes from 23:00 to 07:00 there, and at most six a day */
export function quiet(now) { const h = new Date(now + 5.5 * 3600 * 1000).getUTCHours(); return h >= 23 || h < 7; }

export async function notify(storage, item, opts = {}) {
  const now = Date.now();
  const inbox = (await storage.get('inbox')) || [];
  inbox.push({ t: now, ...item }); while (inbox.length > 30) inbox.shift();
  await storage.put('inbox', inbox);
  const subs = (await storage.get('subs')) || [];
  if (!subs.length) return { sent: 0, reason: 'no phone subscribed' };
  if (!opts.force && quiet(now)) return { sent: 0, reason: 'night in Delhi' };
  const log = ((await storage.get('pushLog')) || []).filter(t => now - t < 86400000);
  if (!opts.force && log.length >= 6) return { sent: 0, reason: 'six today already' };
  const v = await vapid(storage); let sent = 0; const keep = [];
  for (const s of subs) {
    try {
      const r = await fetch(s.endpoint, { method: 'POST', headers: { TTL: '86400', Urgency: 'normal', Authorization: `vapid t=${await token(v, s.endpoint)}, k=${v.pub}`, 'Content-Length': '0' } });
      if (r.status === 404 || r.status === 410) continue;           /* that phone unsubscribed */
      if (r.ok) sent++;
      keep.push(s);
    } catch (e) { keep.push(s); }
  }
  await storage.put('subs', keep);
  log.push(now); await storage.put('pushLog', log);
  return { sent };
}
