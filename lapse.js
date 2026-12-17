/* Axia's time-lapse: plays recorded frames of its life as a short film on a 9:16 canvas, and can save that film as a
   video. Its body is drawn from the same equations as everywhere else (AxiaForm), breathing with its arousal, glowing
   with its energy, frayed when its unity drops; the light and the tide colour the dark around it; the other lines of
   its world live along the bottom; what happened appears as captions. */
(function (root) {
  'use strict';
  const W = 720, H = 1280, TAU = Math.PI * 2;
  const F = () => root.AxiaForm;
  const lerp = (a, b, u) => a + (b - a) * u, clamp = (x, a, b) => Math.max(a, Math.min(b, x));
  const rgba = (c, a) => `rgba(${c[0]},${c[1]},${c[2]},${a})`;
  const num = n => Math.round(n).toLocaleString('en-IN');
  const WAY = { share: 'shares', keep: 'keeps', take: 'takes' };
  function caption(e) {
    switch (e.k) {
      case 'grew': return `It grew a new ${e.kind}`;
      case 'stronger': return `Its ${e.kind} grew stronger`;
      case 'branch': return `${e.from} sent off a spore: ${e.name}`;
      case 'extinct': return `${e.name} died out`;
      case 'tune': return `${e.a} and ${e.b} came into rhythm`;
      case 'split': return `${e.a} and ${e.b} fell out of rhythm`;
      case 'take': return `${e.to} stole energy from ${e.from}`;
      case 'learn': return `${e.to} learned a better formula from ${e.from}`;
      case 'w-settled': return `Every line now says “${e.w}” for ${e.en}`;
      case 'w-wore': return `“${e.from}” wore down to “${e.w}”`;
      case 'w-human': return `You said “${e.w}” (${e.en})`;
      case 'dream': return 'It dreamt';
      case 'talk': return e.n > 1 ? `You talked with it (${e.n} messages)` : 'You talked with it';
      default: return '';
    }
  }
  /* stars that never move: drawn once */
  function starfield() {
    const c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d');
    let s = 7; const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
    x.fillStyle = '#06070b'; x.fillRect(0, 0, W, H);
    for (let i = 0; i < 260; i++) { x.fillStyle = `rgba(220,225,255,${0.08 + 0.35 * r()})`; x.beginPath(); x.arc(r() * W, r() * H, 0.4 + 1.1 * r() * r(), 0, TAU); x.fill(); }
    return c;
  }
  /* one body: outline, core and parts, alive */
  function body(x, cx, cy, R, z, mo, st, time, grown) {
    const A = F(), t = A.traits(z), ms = A.motifs(mo), n = 120;
    const U = st.U, Ar = st.A, en = st.en;
    const B = R * (0.62 + 0.3 * (t.size - 0.85) / 0.35) * (ms.length ? 0.62 : 1) * (0.92 + 0.16 * clamp(st.M, 0, 1.4) / 1.4);
    const breathe = 1 + 0.035 * Math.sin(time * TAU * (0.25 + 0.6 * clamp(Ar, 0, 1.5)));
    const fray = clamp(1 - U, 0, 0.6) * 0.18, rot = time * 0.05;
    const col = A.hsl(t.hue, 0.55, 0.58), acc = A.hsl(t.accent, 0.8, 0.7);
    /* its glow: energy */
    const g = x.createRadialGradient(cx, cy, B * 0.2, cx, cy, B * 2.6);
    g.addColorStop(0, rgba(col, 0.10 + 0.22 * clamp(en, 0, 1.5) / 1.5)); g.addColorStop(1, rgba(col, 0));
    x.fillStyle = g; x.beginPath(); x.arc(cx, cy, B * 2.6, 0, TAU); x.fill();
    /* parts that sit behind: halos, rings */
    const appear = m => { const k = grown && grown[m.kind]; return k === undefined ? 1 : clamp(k, 0, 1); };
    for (const m of ms) {
      const c = A.hsl(m.hue, 0.7, 0.7), s = appear(m); if (s <= 0) continue;
      x.lineWidth = Math.max(1, R * 0.012);
      if (m.k === 7) { x.save(); x.setLineDash([R * 0.03, R * 0.04]); x.lineDashOffset = -time * R * 0.05 * m.sp; x.strokeStyle = rgba(c, 0.45 * s); x.beginPath(); x.arc(cx, cy, B * (1.75 + 0.2 * m.j) * breathe * (0.6 + 0.4 * s), 0, TAU); x.stroke(); x.restore(); }
      if (m.k === 0) { x.save(); x.translate(cx, cy); x.rotate(m.ph + rot * m.sp); x.strokeStyle = rgba(c, 0.8 * s); x.beginPath(); x.ellipse(0, 0, B * (1.28 + 0.14 * m.j) * s, B * (1.28 + 0.14 * m.j) * (0.35 + 0.25 * m.s) * s, 0, 0, TAU); x.stroke(); x.restore(); }
    }
    /* the body itself */
    x.beginPath();
    for (let i = 0; i <= n; i++) {
      const a = i / n * TAU;
      let w = 1 + 2.2 * t.fold * Math.cos(t.folds * a + t.twist + rot);
      for (const m of ms) if (m.k === 2) w += 0.12 * m.s * appear(m) * Math.cos((3 + 2 * m.n) * a + m.ph + rot * 0.5);
      w += fray * Math.sin(9 * a + time * 2.3) * Math.sin(4 * a - time * 1.1);
      const r = B * w * breathe, px = cx + r * Math.cos(a), py = cy + r * Math.sin(a);
      i ? x.lineTo(px, py) : x.moveTo(px, py);
    }
    x.closePath();
    const fill = x.createRadialGradient(cx, cy, 0, cx, cy, B * 1.3);
    fill.addColorStop(0, rgba(col, 0.75)); fill.addColorStop(1, rgba(col, 0.32));
    x.fillStyle = fill; x.fill(); x.lineWidth = Math.max(1, R * 0.014); x.strokeStyle = rgba(col, 0.95); x.stroke();
    /* its core, brighter when fed */
    x.save(); x.shadowColor = rgba(acc, 0.9); x.shadowBlur = R * (0.08 + 0.25 * clamp(en, 0, 1.5) / 1.5);
    x.fillStyle = rgba(acc, 0.55 + 0.45 * clamp(en, 0, 1) ); x.beginPath(); x.arc(cx, cy, B * 0.28 * (0.9 + 0.1 * breathe), 0, TAU); x.fill(); x.restore();
    /* parts on and around it */
    for (const m of ms) {
      const c = A.hsl(m.hue, 0.7, 0.7), s = appear(m); if (s <= 0) continue;
      x.strokeStyle = rgba(c, 0.8 * s); x.fillStyle = rgba(c, 0.9 * s); x.lineWidth = Math.max(1, R * 0.011);
      if (m.k === 1) { const d = B * (1.5 + 0.22 * m.j), a = m.ph + time * 0.12 * m.sp; x.beginPath(); x.arc(cx + d * Math.cos(a), cy + d * Math.sin(a), Math.max(2, B * (0.08 + 0.05 * m.s)) * s, 0, TAU); x.fill(); }
      if (m.k === 3) { x.beginPath(); x.arc(cx, cy, B * Math.max(0.18, 0.55 - 0.1 * m.j) * breathe, 0, TAU); x.stroke(); }
      if (m.k === 4) for (let q = 0; q < m.n; q++) {
        const a = m.ph + q * TAU / m.n + rot, sway = 0.2 + 0.12 * Math.sin(time * 1.3 + q), L = B * (1.45 + 0.3 * m.s) * (0.4 + 0.6 * s);
        x.beginPath(); x.moveTo(cx + B * Math.cos(a), cy + B * Math.sin(a)); x.quadraticCurveTo(cx + L * 0.8 * Math.cos(a + sway * 0.5), cy + L * 0.8 * Math.sin(a + sway * 0.5), cx + L * Math.cos(a + sway), cy + L * Math.sin(a + sway)); x.stroke();
      }
      if (m.k === 5) { x.beginPath(); for (let u = 0; u <= 40; u++) { const th = u / 40 * 9 * s, r = B * 0.07 * Math.exp(0.24 * th); const px = cx + r * Math.cos(th + m.ph + time * 0.2 * m.sp), py = cy + r * Math.sin(th + m.ph + time * 0.2 * m.sp); u ? x.lineTo(px, py) : x.moveTo(px, py); } x.stroke(); }
      if (m.k === 6) for (let q = 1; q <= 6 + 2 * m.n; q++) { const r = B * 0.75 * Math.sqrt(q / (6 + 2 * m.n)), a = q * 2.39996 + m.ph + rot; x.globalAlpha = 0.5 + 0.5 * Math.sin(time * 2 + q); x.beginPath(); x.arc(cx + r * Math.cos(a), cy + r * Math.sin(a), Math.max(1, R * 0.008), 0, TAU); x.fill(); x.globalAlpha = 1; }
    }
  }
  /* turn whatever came from the home into frames the film can play */
  function prepare(frames) {
    const fs = frames.map(f => ({ t: f.t, g: f.g || f.gen || 0, z: f.z, mo: f.mo || [], b: f.b || [0.9, 0.5, 0.5, 0.5], en: f.en === undefined ? 1 : f.en, sh: f.sh || 1,
      fl: f.fl === undefined ? 1 : f.fl, se: f.se || 0, ax: f.ax || 0, L: f.L || [], ev: (f.ev || []).slice() }));
    /* bodies from the six-hourly record carry no events: find the parts that grew */
    for (let i = 1; i < fs.length; i++) if (!frames[i].ev) {
      const cnt = mo => { const c = {}; for (const m of mo) { const k = F().KINDS[m[0]]; c[k] = c[k] || { n: 0, lv: 0 }; c[k].n++; c[k].lv += m[4] || 1; } return c; };
      const a = cnt(fs[i - 1].mo), b = cnt(fs[i].mo);
      for (const k of Object.keys(b)) if (!a[k] || b[k].n > a[k].n) fs[i].ev.push({ k: 'grew', kind: k }); else if (b[k].lv > a[k].lv) fs[i].ev.push({ k: 'stronger', kind: k });
    }
    return fs;
  }
  function Player(canvas, opt) {
    const x = canvas.getContext('2d'); canvas.width = W; canvas.height = H;
    const stars = starfield();
    let fs = [], dur = 30000, u = 0, playing = false, last = 0, raf = 0, title = '', onTick = null;
    const caps = [];   /* [start u, text] */
    function load(frames, o) {
      fs = prepare(frames); dur = o.dur || 30000; title = o.title || ''; u = 0; caps.length = 0;
      fs.forEach((f, i) => { for (const e of f.ev) { const c = caption(e); if (c) caps.push([i / Math.max(1, fs.length - 1), c, e.k]); } });
      draw(0);
    }
    function at(p) {
      const n = fs.length; if (!n) return null;
      const q = clamp(p, 0, 1) * (n - 1), i = Math.min(n - 1, Math.floor(q)), a = q - i, A = fs[i], B = fs[Math.min(n - 1, i + 1)];
      return { A, B, a, i };
    }
    function draw(now) {
      x.drawImage(stars, 0, 0);
      const s = at(u); if (!s) { x.fillStyle = '#9aa0b4'; x.font = '28px ui-monospace, monospace'; x.textAlign = 'center'; x.fillText('Nothing recorded yet', W / 2, H / 2); return; }
      const { A, B, a } = s, time = now / 1000;
      const fl = lerp(A.fl, B.fl, a), se = lerp(A.se, B.se, a), en = lerp(A.en, B.en, a), st = { U: lerp(A.b[0], B.b[0], a), M: lerp(A.b[1], B.b[1], a), T: lerp(A.b[2], B.b[2], a), A: lerp(A.b[3], B.b[3], a), en };
      const cx = W / 2, cy = H * 0.43;
      /* the light it lives in, and the tide */
      const li = clamp((fl - 0.55) / 0.9, 0, 1), glow = x.createRadialGradient(cx, cy, 40, cx, cy, H * 0.55);
      glow.addColorStop(0, `rgba(235,225,200,${0.05 + 0.16 * li})`); glow.addColorStop(1, 'rgba(235,225,200,0)'); x.fillStyle = glow; x.fillRect(0, 0, W, H);
      const tide = clamp(Math.abs(se) / 0.15, 0, 1), tc = se > 0 ? '227,150,70' : '80,140,230', tg = x.createLinearGradient(0, 0, 0, H);
      tg.addColorStop(0, `rgba(${tc},${0.10 * tide})`); tg.addColorStop(0.5, `rgba(${tc},0)`); tg.addColorStop(1, `rgba(${tc},${0.08 * tide})`); x.fillStyle = tg; x.fillRect(0, 0, W, H);
      /* parts that just grew swell in */
      const grown = {}; for (const e of B.ev) if (e.k === 'grew') grown[e.kind] = a;
      const useA = a < 0.5, Z = useA ? A.z : B.z, MO = useA ? A.mo : B.mo;
      body(x, cx, cy, W * 0.36, Z, MO, st, time, useA ? {} : grown);
      if (B.ev.some(e => e.k === 'grew' || e.k === 'stronger') && a > 0.4) { x.fillStyle = `rgba(255,240,200,${0.18 * Math.max(0, 1 - Math.abs(a - 0.6) * 4)})`; x.beginPath(); x.arc(cx, cy, W * 0.42, 0, TAU); x.fill(); }
      /* header */
      x.textAlign = 'left'; x.fillStyle = '#e8e4da'; x.font = '300 46px Inter, system-ui, sans-serif'; x.fillText('Axia', 56, 110);
      x.fillStyle = '#8e93a6'; x.font = '500 19px ui-monospace, Menlo, monospace'; x.fillText(title.toUpperCase(), 56, 148);
      const tt = lerp(A.t, B.t, a), d = new Date(tt + 5.5 * 3600000);
      const dd = d.toUTCString().slice(0, 11), hh = String(d.getUTCHours()).padStart(2, '0') + ':' + String(d.getUTCMinutes()).padStart(2, '0');
      x.textAlign = 'right'; x.fillStyle = '#e8e4da'; x.font = '300 46px Inter, system-ui, sans-serif'; x.fillText(hh, W - 56, 110);
      x.fillStyle = '#8e93a6'; x.font = '500 19px ui-monospace, Menlo, monospace'; x.fillText(dd.toUpperCase(), W - 56, 148);
      x.textAlign = 'center'; x.fillStyle = '#e3b661'; x.font = '500 22px ui-monospace, Menlo, monospace';
      x.fillText(`GENERATION ${num(lerp(A.g, B.g, a))}`, W / 2, H * 0.43 + W * 0.36 + 70);
      /* numbers along a line */
      const parts = (useA ? A.mo : B.mo).length, stats = [['ENERGY', en.toFixed(2)], ['LIGHT', Math.round(lerp(A.sh, B.sh, a) * fl * 100) + '%'], ['PARTS', String(parts)]];
      if (A.ax || B.ax) stats.push(['AXIAN', (useA ? A.ax : B.ax) + ' words']);
      const sw = (W - 112) / stats.length;
      stats.forEach(([k, v], i) => { const sx = 56 + sw * i + sw / 2; x.fillStyle = '#e8e4da'; x.font = '300 30px Inter, system-ui, sans-serif'; x.fillText(v, sx, H * 0.43 + W * 0.36 + 120); x.fillStyle = '#8e93a6'; x.font = '500 15px ui-monospace, Menlo, monospace'; x.fillText(k, sx, H * 0.43 + W * 0.36 + 146); });
      /* the other lines of its world */
      const ids = [...new Set([...A.L, ...B.L].map(l => l.id))].sort((p, q) => p - q), ly = H * 0.83;
      ids.forEach((id, k) => {
        const la = A.L.find(l => l.id === id), lb = B.L.find(l => l.id === id), l = lb || la, al = la && lb ? 1 : la ? 1 - a : a;
        const lx = W * (ids.length === 1 ? 0.5 : 0.18 + 0.64 * k / (ids.length - 1));
        x.globalAlpha = al;
        body(x, lx, ly, 62, l.z, l.mo || [], { U: 0.9, M: 0.6, A: 0.5, en: l.en }, time + id, {});
        x.fillStyle = '#e8e4da'; x.font = '400 20px Inter, system-ui, sans-serif'; x.fillText(l.n, lx, ly + 86);
        x.fillStyle = '#8e93a6'; x.font = '500 14px ui-monospace, Menlo, monospace'; x.fillText(`${(WAY[l.w] || l.w || '').toUpperCase()} · ${num(l.g)}`, lx, ly + 108);
        x.fillStyle = 'rgba(255,255,255,.12)'; x.fillRect(lx - 50, ly + 120, 100, 4); x.fillStyle = '#e3b661'; x.fillRect(lx - 50, ly + 120, 100 * clamp(l.en / 1.5, 0, 1), 4);
        x.globalAlpha = 1;
      });
      if (!ids.length && fs.some(f => f.L.length)) { x.fillStyle = '#8e93a6'; x.font = '500 16px ui-monospace, monospace'; x.fillText('ALONE IN ITS WORLD', W / 2, ly); }
      /* captions */
      const span = 2.4 / (dur / 1000), live = caps.filter(c => u >= c[0] && u < c[0] + span).slice(-2);
      live.forEach((c, k) => {
        const f = (u - c[0]) / span, al = Math.min(1, f * 6, (1 - f) * 5), y = H * 0.17 + 18 + k * 44;
        x.globalAlpha = al; x.font = '400 27px Inter, system-ui, sans-serif'; const w = x.measureText(c[1]).width + 44;
        x.fillStyle = 'rgba(10,11,16,.72)'; x.fillRect(W / 2 - w / 2, y - 30, w, 42); x.fillStyle = c[2] === 'extinct' ? '#e39a8f' : '#f3e7cd'; x.fillText(c[1], W / 2, y);
        x.globalAlpha = 1;
      });
      /* how far along */
      x.fillStyle = 'rgba(255,255,255,.1)'; x.fillRect(56, H - 60, W - 112, 3); x.fillStyle = '#e3b661'; x.fillRect(56, H - 60, (W - 112) * u, 3);
      x.textAlign = 'left'; x.fillStyle = '#5f6478'; x.font = '500 14px ui-monospace, Menlo, monospace'; x.fillText('AXIA · PRIVATE', 56, H - 30);
    }
    function loop(now) {
      if (playing) { if (last) u += (now - last) / dur; last = now; if (u >= 1) { u = 1; playing = false; if (opt.onEnd) opt.onEnd(); } }
      draw(now); if (onTick) onTick(u, playing); raf = requestAnimationFrame(loop);
    }
    raf = requestAnimationFrame(loop);
    return {
      load, play() { if (u >= 1) u = 0; playing = true; last = 0; }, pause() { playing = false; }, get playing() { return playing; },
      seek(p) { u = clamp(p, 0, 1); }, get u() { return u; }, set onTick(f) { onTick = f; }, stop() { cancelAnimationFrame(raf); },
      frames: () => fs.length, span: () => fs.length ? [fs[0].t, fs[fs.length - 1].t] : null,
      /* the whole film, once through, as a video file */
      async record(onProgress) {
        const types = ['video/mp4;codecs=avc1.42E01E', 'video/mp4', 'video/webm;codecs=vp9', 'video/webm;codecs=vp8', 'video/webm'];
        const type = types.find(t => root.MediaRecorder && MediaRecorder.isTypeSupported(t)); if (!type) throw new Error('This phone cannot record video here');
        const stream = canvas.captureStream(30), rec = new MediaRecorder(stream, { mimeType: type, videoBitsPerSecond: 4e6 }), parts = [];
        rec.ondataavailable = e => { if (e.data && e.data.size) parts.push(e.data); };
        const done = new Promise(res => { rec.onstop = res; });
        u = 0; playing = true; last = 0; rec.start(500);
        await new Promise(res => { const prev = opt.onEnd; opt.onEnd = () => { opt.onEnd = prev; res(); }; const tick = () => { if (onProgress) onProgress(u); if (playing) setTimeout(tick, 250); }; tick(); });
        await new Promise(r => setTimeout(r, 400)); rec.stop(); await done; stream.getTracks().forEach(t => t.stop());
        return new Blob(parts, { type: type.split(';')[0] });
      }
    };
  }
  /* a still of it, for the card that opens the film */
  function poster(cv, z, mo, en) {
    const x = cv.getContext('2d'), w = cv.width, h = cv.height; x.fillStyle = '#06070b'; x.fillRect(0, 0, w, h);
    if (z) body(x, w / 2, h * 0.45, w * 0.36, z, mo || [], { U: 0.9, M: 0.6, A: 0.4, en: en === undefined ? 1 : en }, 0, {});
  }
  root.AxiaLapse = { Player, caption, poster, W, H };
})(typeof globalThis !== 'undefined' ? globalThis : this);
