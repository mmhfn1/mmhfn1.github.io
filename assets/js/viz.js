// Project visuals. Each is driven by the project's own published method or
// interaction model; illustrative data is labelled as such on the page.
import { stage, hash, reducedMotion } from './stage.js';

const BONE = '243,233,216', STONE = '#a39991', RED = '#b17864', LINE = '#3a332b', DATA = '#b2dee2';
const MONO = '500 10px "IBM Plex Mono", monospace';

/* ---------- GK-01: whitened strain + time–frequency track ---------- */
export function initChirp(canvas) {
  let sig = [], freq = [];
  const merge = 0.8;
  const build = (w) => {
    const n = Math.max(2, Math.floor(w));
    sig = new Float32Array(n); freq = new Float32Array(n);
    let phase = 0;
    for (let i = 0; i < n; i++) {
      const x = i / (n - 1);
      let f, a;
      if (x < merge) { const tau = merge - x + 0.004; f = 6 * tau ** -0.375; a = Math.min(1, 0.18 * tau ** -0.25); }
      else { f = 48; a = 0.72 * Math.exp(-(x - merge) * 70); }
      phase += (2 * Math.PI * f) / n;
      sig[i] = a * Math.sin(phase);
      freq[i] = f;
    }
  };

  stage(canvas, (ctx, w, h, t) => {
    ctx.clearRect(0, 0, w, h);
    const n = sig.length;
    const head = reducedMotion.matches ? 1 : (t / 7) % 1.15;   // playhead with a pause at the end
    const top = h * 0.08, mid = h * 0.5, split = h * 0.56, base = h * 0.9;
    const amp = (mid - top) * 0.62;
    const scroll = reducedMotion.matches ? 0 : Math.floor(t * 40);

    ctx.font = MONO; ctx.fillStyle = STONE;
    ctx.fillText('STRAIN, WHITENED', 12, top + 4);
    ctx.fillText('TIME–FREQUENCY', 12, split + 14);

    // noisy trace
    ctx.strokeStyle = 'rgba(143,139,130,.45)'; ctx.lineWidth = 1;
    ctx.beginPath();
    for (let i = 0; i < n; i++) {
      const nz = (hash(i + scroll, 7) + hash(i + scroll, 11) - 1) * 0.55;
      const y = (top + mid) / 2 + 8 - (sig[i] + nz) * amp;
      i ? ctx.lineTo(i, y) : ctx.moveTo(i, y);
    }
    ctx.stroke();

    // recovered chirp, revealed behind the playhead
    const upto = Math.min(n, Math.floor(head * n));
    ctx.strokeStyle = `rgba(${BONE},.95)`; ctx.lineWidth = 1.25;
    ctx.beginPath();
    for (let i = 0; i < upto; i++) {
      const y = (top + mid) / 2 + 8 - sig[i] * amp;
      i ? ctx.lineTo(i, y) : ctx.moveTo(i, y);
    }
    ctx.stroke();

    // time–frequency cells
    const cw = 6, ch = 5;
    const fmax = 56;
    for (let x = 0; x < w; x += cw) {
      const i = Math.min(n - 1, Math.floor(x));
      const f = freq[i], a = Math.abs(i / n < merge ? 1 : Math.exp(-(i / n - merge) * 70));
      for (let y = split + 22; y < base; y += ch) {
        const fy = fmax * (1 - (y - split - 22) / (base - split - 22));
        const near = Math.exp(-((fy - f) ** 2) / 10) * a * Math.min(1, f / 18);
        const bg = hash(x + scroll * 3, y) * 0.16;
        const e = Math.max(near, bg) * (i < upto ? 1 : 0.35);
        if (e < 0.06) continue;
        ctx.fillStyle = e > 0.55 ? DATA : `rgba(${BONE},${e * 0.8})`;
        ctx.fillRect(x, y, cw - 1, ch - 1);
      }
    }

    // axes + playhead
    ctx.strokeStyle = LINE; ctx.beginPath();
    ctx.moveTo(0, split + 0.5); ctx.lineTo(w, split + 0.5);
    ctx.moveTo(0, base + 0.5); ctx.lineTo(w, base + 0.5);
    ctx.stroke();
    if (head < 1) {
      ctx.fillStyle = RED;
      ctx.fillRect(Math.floor(head * w), top, 1, base - top);
    }
  }, { fps: 30, onResize: build });
}

/* ---------- GK-03: archetype clusters that open into points ---------- */
const ARCHETYPES = [
  ['Drama / War / Family', 0.18, 0.22], ['Drama / Comedy / Family', 0.37, 0.15],
  ['Romance / Comedy / Drama', 0.53, 0.3], ['Sci-Fi / Action / Horror', 0.29, 0.4],
  ['Thriller / Crime / Drama', 0.6, 0.53], ['Animation / Adventure / Comedy', 0.48, 0.73],
  ['Documentary / War / Family', 0.71, 0.84], ['Fantasy / Comedy / Drama', 0.87, 0.7],
  ['Biography / Crime / Drama', 0.6, 0.12],
];

export function initSky(canvas, list) {
  const clusters = ARCHETYPES.map(([name, x0, y0], k) => {
    const x = 0.5 + (x0 - 0.5) * 0.72, y = 0.5 + (y0 - 0.5) * 0.72; // fit inside the round opening
    const n = 26 + Math.floor(hash(k, 3) * 60);
    const stars = Array.from({ length: n }, (_, i) => {
      const u = Math.max(1e-6, hash(k * 97 + i, 1)), v = hash(k * 97 + i, 2);
      const r = Math.sqrt(-2 * Math.log(u)) * 0.45;
      return [r * Math.cos(2 * Math.PI * v), r * Math.sin(2 * Math.PI * v)];
    });
    return { name, x, y, n, stars, r: 10 + Math.sqrt(n) * 1.6, open: 0 };
  });
  const field = Array.from({ length: 520 }, (_, i) => [hash(i, 21), hash(i, 22), hash(i, 23)]);
  let opened = -1, hover = -1, pos = [];

  const buttons = clusters.map((c, i) => {
    const li = document.createElement('li');
    const b = document.createElement('button');
    b.type = 'button';
    b.textContent = c.name;
    b.setAttribute('aria-pressed', 'false');
    b.addEventListener('click', () => toggle(i));
    li.append(b); list.append(li);
    return b;
  });
  const toggle = (i) => {
    opened = opened === i ? -1 : i;
    buttons.forEach((b, k) => b.setAttribute('aria-pressed', String(k === opened)));
    s.redraw();
  };

  const at = (e) => {
    const r = canvas.getBoundingClientRect();
    const mx = e.clientX - r.left, my = e.clientY - r.top;
    return pos.findIndex(([x, y, rad]) => Math.hypot(mx - x, my - y) < Math.max(rad * 1.3, 22));
  };
  canvas.addEventListener('pointermove', (e) => { hover = at(e); canvas.style.cursor = hover >= 0 ? 'pointer' : 'crosshair'; s.redraw(); });
  canvas.addEventListener('pointerleave', () => { hover = -1; s.redraw(); });
  canvas.addEventListener('click', (e) => { const i = at(e); i >= 0 ? toggle(i) : opened >= 0 && toggle(opened); });

  const s = stage(canvas, (ctx, w, h, t) => {
    const still = reducedMotion.matches;
    ctx.clearRect(0, 0, w, h);
    for (const [fx, fy, fz] of field) {
      const tw = still ? 0 : Math.sin(t * 0.8 + fz * 40) * 0.08;
      ctx.fillStyle = `rgba(${BONE},${0.08 + fz * 0.22 + tw})`;
      ctx.fillRect(fx * w, fy * h, fz > 0.92 ? 1.5 : 1, fz > 0.92 ? 1.5 : 1);
    }
    pos = [];
    const scale = Math.min(1, w / 700);
    clusters.forEach((c, i) => {
      c.open += ((i === opened ? 1 : 0) - c.open) * (still ? 1 : 0.09);
      const x = c.x * w, y = c.y * h, r = c.r * Math.max(0.7, scale);
      pos.push([x, y, r]);
      const dim = opened >= 0 && i !== opened ? 0.35 : 1;
      const spread = r * (0.55 + c.open * 2.4);
      for (const [sx, sy] of c.stars) {
        ctx.fillStyle = `rgba(${BONE},${(0.35 + c.open * 0.5) * dim})`;
        const size = 1 + c.open * 0.6;
        ctx.fillRect(x + sx * spread, y + sy * spread, size, size);
      }
      ctx.strokeStyle = i === hover || i === opened ? RED : `rgba(${BONE},${0.22 * dim})`;
      ctx.beginPath(); ctx.arc(x, y, r * (1 + c.open * 0.15), 0, Math.PI * 2); ctx.stroke();
      ctx.fillStyle = `rgba(${BONE},${dim})`;
      ctx.fillRect(x - 1.5, y - 1.5, 3, 3);
      if (i === hover || i === opened) {
        ctx.font = MONO; ctx.fillStyle = `rgb(${BONE})`;
        const label = c.name.toUpperCase();
        const lx = Math.min(x + r + 10, w - ctx.measureText(label).width - 12);
        ctx.fillText(label, lx, y - r - 6);
        ctx.fillStyle = RED; ctx.fillRect(lx, y - r - 2, 24, 1);
      }
    });
  }, { fps: 40 });
}

/* ---------- GK-06: Borbély two-process model, as published in the repo ---------- */
export const S = (t) => 1 - 0.8 * Math.exp(-t / 18.2);
export const Cc = (t) => 0.5 * (1 + Math.cos((2 * Math.PI * (t - 14)) / 24));
export const W = (t) => Math.min(1, Math.max(0, 0.85 * S(t) - 0.4 * Cc(t)));

export function initSleep(canvas, input, out) {
  const s = stage(canvas, (ctx, w, h) => {
    const hr = +input.value;
    const L = 40, R = 12, T = 34, B = 30;
    const X = (t) => L + (t / 72) * (w - L - R);
    const Y = (v) => T + (1 - v) * (h - T - B);
    ctx.clearRect(0, 0, w, h);
    ctx.font = MONO; ctx.lineWidth = 1;

    ctx.strokeStyle = LINE; ctx.fillStyle = STONE; ctx.beginPath();
    for (let t = 0; t <= 72; t += 12) { ctx.moveTo(X(t) + 0.5, T); ctx.lineTo(X(t) + 0.5, h - B); ctx.fillText(`${t}h`, X(t) - 8, h - B + 18); }
    for (let v = 0; v <= 1; v += 0.25) { ctx.moveTo(L, Y(v) + 0.5); ctx.lineTo(w - R, Y(v) + 0.5); ctx.fillText(v.toFixed(2), 4, Y(v) + 3); }
    ctx.stroke();

    // microsleep onset, from the repo
    ctx.strokeStyle = 'rgba(143,139,130,.6)'; ctx.setLineDash([2, 4]);
    ctx.beginPath(); ctx.moveTo(X(28) + 0.5, T); ctx.lineTo(X(28) + 0.5, h - B); ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillText('MICROSLEEPS FROM 28H', X(28) + 6, T + 12);

    const curve = (fn, style, width, dash = []) => {
      ctx.strokeStyle = style; ctx.lineWidth = width; ctx.setLineDash(dash);
      ctx.beginPath();
      for (let t = 0; t <= 72; t += 0.25) t ? ctx.lineTo(X(t), Y(fn(t))) : ctx.moveTo(X(t), Y(fn(t)));
      ctx.stroke(); ctx.setLineDash([]); ctx.lineWidth = 1;
    };
    curve(Cc, 'rgba(184,187,191,.55)', 1, [3, 3]);
    curve(S, `rgb(${BONE})`, 1.5);
    curve(W, DATA, 1.75);

    // legend
    const items = [['S  SLEEP PRESSURE', `rgb(${BONE})`], ['C  CIRCADIAN', 'rgba(184,187,191,.8)'], ['W  SLEEP PROPENSITY', DATA]];
    let lx = L;
    for (const [label, col] of items) { ctx.fillStyle = col; ctx.fillRect(lx, 12, 14, 2); ctx.fillStyle = STONE; ctx.fillText(label, lx + 20, 16); lx += ctx.measureText(label).width + 44; }

    // cursor
    ctx.fillStyle = `rgba(${BONE},.9)`;
    ctx.fillRect(X(hr), T, 1, h - T - B);
    for (const [fn, col] of [[S, `rgb(${BONE})`], [Cc, '#b8bbbf'], [W, DATA]]) {
      ctx.fillStyle = col; ctx.fillRect(X(hr) - 3, Y(fn(hr)) - 3, 6, 6);
    }
  }, { animate: false });

  const update = () => {
    const t = +input.value;
    out.textContent = `t = ${t} h · S ${S(t).toFixed(2)} · C ${Cc(t).toFixed(2)} · W ${W(t).toFixed(2)}`;
    s.redraw();
  };
  input.addEventListener('input', update);
  update();
}

/* ---------- GK-09: standard global-best PSO on a 2-D test function ---------- */
// f(x, y) = 0.12(x² + y²) − cos(1.6x)·cos(1.6y) + 1: a bowl with ripples, minimum 0 at the origin.
const f = (x, y) => 0.12 * (x * x + y * y) - Math.cos(1.6 * x) * Math.cos(1.6 * y) + 1;

export function initPso(canvas) {
  const N = 28, R = 6, W_INERTIA = 0.72, C1 = 1.49, C2 = 1.49;
  let swarm = [], gbest = null, iter = 0, contour = null;
  const rnd = Math.random;
  const reset = () => {
    swarm = Array.from({ length: N }, () => {
      const p = { x: (rnd() * 2 - 1) * R, y: (rnd() * 2 - 1) * R, vx: (rnd() - 0.5), vy: (rnd() - 0.5) };
      p.bx = p.x; p.by = p.y; p.bf = f(p.x, p.y);
      return p;
    });
    gbest = swarm.reduce((a, p) => (p.bf < a.bf ? p : a));
    gbest = { x: gbest.bx, y: gbest.by, f: gbest.bf };
    iter = 0;
  };
  const stepSwarm = () => {
    for (const p of swarm) {
      p.vx = W_INERTIA * p.vx + C1 * rnd() * (p.bx - p.x) + C2 * rnd() * (gbest.x - p.x);
      p.vy = W_INERTIA * p.vy + C1 * rnd() * (p.by - p.y) + C2 * rnd() * (gbest.y - p.y);
      p.x = Math.max(-R, Math.min(R, p.x + p.vx * 0.12));
      p.y = Math.max(-R, Math.min(R, p.y + p.vy * 0.12));
      const v = f(p.x, p.y);
      if (v < p.bf) { p.bf = v; p.bx = p.x; p.by = p.y; }
      if (v < gbest.f) gbest = { x: p.x, y: p.y, f: v };
    }
    if (++iter > 260) reset();
  };
  const drawContours = (w, h) => {
    contour = document.createElement('canvas');
    contour.width = Math.max(1, Math.round(w)); contour.height = Math.max(1, Math.round(h));
    const c = contour.getContext('2d');
    const img = c.createImageData(contour.width, contour.height);
    for (let j = 0; j < contour.height; j++) for (let i = 0; i < contour.width; i++) {
      const v = f((i / contour.width * 2 - 1) * R, (j / contour.height * 2 - 1) * R);
      const band = (v * 4) % 1 < 0.06;               // iso-lines every 0.25
      const k = (j * contour.width + i) * 4;
      const t = Math.min(1, v / 6);
      const [cr, cg, cb] = band ? [120, 94, 66] : [46 - 28 * t, 41 - 25 * t, 31 - 19 * t];
      img.data[k] = cr; img.data[k + 1] = cg; img.data[k + 2] = cb; img.data[k + 3] = 255;
    }
    c.putImageData(img, 0, 0);
  };
  reset();

  stage(canvas, (ctx, w, h) => {
    if (!contour) return;
    ctx.drawImage(contour, 0, 0, w, h);
    if (!reducedMotion.matches) stepSwarm();
    const X = (x) => (x / R * 0.5 + 0.5) * w, Y = (y) => (y / R * 0.5 + 0.5) * h;
    ctx.fillStyle = `rgb(${BONE})`;
    for (const p of swarm) ctx.fillRect(X(p.x) - 2, Y(p.y) - 2, 4, 4);
    ctx.strokeStyle = DATA; ctx.lineWidth = 1.5;
    const gx = X(gbest.x), gy = Y(gbest.y);
    ctx.beginPath(); ctx.moveTo(gx - 7, gy); ctx.lineTo(gx + 7, gy); ctx.moveTo(gx, gy - 7); ctx.lineTo(gx, gy + 7); ctx.stroke();
    ctx.font = MONO; ctx.fillStyle = STONE;
    ctx.fillText(`ITERATION ${iter}  ·  BEST f = ${gbest.f.toFixed(4)}`, 10, h - 10);
  }, { fps: 30, onResize: drawContours });
}

/* ---------- GK-05: the project's per-season network layouts ---------- */
export async function initFre(canvas, input, out, play) {
  let data = null, years = [], hover = -1, pos = [], playing = false, last = 0, from = 8, to = 8, t0 = 0;
  const TWEEN = 1100;
  const s = stage(canvas, (ctx, w, h, now) => {
    ctx.clearRect(0, 0, w, h);
    if (!data) {
      ctx.font = MONO; ctx.fillStyle = STONE;
      ctx.fillText(data === false ? 'NETWORK DATA UNAVAILABLE' : 'LOADING NETWORK', 16, h - 16);
      return;
    }
    const ms = now * 1000;
    if (playing && !reducedMotion.matches && ms - last > TWEEN + 500) step(1, ms);
    const k = reducedMotion.matches ? 1 : Math.min(1, (ms - t0) / TWEEN);
    const e = 1 - (1 - k) ** 3;
    const A = data.seasons[years[from]], B = data.seasons[years[to]];
    const prev = new Map(A.n.map((n) => [n[0], n]));
    const sc = Math.min(w, h) / 2.5, cx = w / 2, cy = h * 0.55;
    pos = B.n.map((n) => {
      const p = prev.get(n[0]) || n;
      return [cx + (p[1] + (n[1] - p[1]) * e) * sc, cy + (p[2] + (n[2] - p[2]) * e) * sc, n];
    });
    const maxFee = B.e[0]?.[2] || 1;
    const named = new Set(B.n.filter((n) => n[3] === 2).sort((a, b) => b[4] - a[4]).slice(0, w < 420 ? 3 : 5).map((n) => n[0]));
    ctx.lineWidth = 1;
    for (const [a, b, fee] of B.e) {
      const al = 0.06 + 0.5 * (fee / maxFee);
      const hot = hover >= 0 && (a === hover || b === hover);
      ctx.strokeStyle = hot ? RED : `rgba(169,226,238,${al})`;
      ctx.beginPath(); ctx.moveTo(pos[a][0], pos[a][1]); ctx.lineTo(pos[b][0], pos[b][1]); ctx.stroke();
    }
    ctx.font = MONO;
    pos.forEach(([x, y, n], i) => {
      const r = Math.max(2.5, Math.sqrt(n[4]) * 0.22 * Math.max(0.7, sc / 120));
      if (n[3] === 2) { ctx.fillStyle = `rgb(${BONE})`; ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill(); }
      else if (n[3] === 1) { ctx.strokeStyle = '#a9e2ee'; ctx.beginPath(); ctx.arc(x, y, r * 0.8, 0, Math.PI * 2); ctx.stroke(); }
      else { ctx.fillStyle = STONE; ctx.fillRect(x - 2, y - 2, 4, 4); }
      if (i === hover || (hover < 0 && named.has(n[0]))) {
        ctx.fillStyle = i === hover ? `rgb(${BONE})` : 'rgba(233,228,216,.55)';
        ctx.fillText(n[0].toUpperCase(), Math.min(x + r + 6, w - ctx.measureText(n[0]).width * 1.15 - 8), y + 3);
      }
    });
    if (hover >= 0 && pos[hover]) {
      const n = pos[hover][2];
      ctx.fillStyle = `rgb(${BONE})`;
      ctx.fillText(`REVENUE €${n[4]}M`, 16, 24);
    }
  }, { fps: 30 });

  const label = () => {
    const y = years[to], d = data.seasons[y];
    out.textContent = `${y} · ${d.count.toLocaleString()} transfers · €${(d.fees / 1000).toFixed(1)}bn`;
  };
  const step = (dir, ms = performance.now()) => {
    from = to; to = (to + dir + years.length) % years.length;
    t0 = last = ms; input.value = to; label(); s.redraw();
  };
  input.addEventListener('input', () => { from = to; to = +input.value; t0 = performance.now(); label(); s.redraw(); });
  play.addEventListener('click', () => {
    playing = !playing;
    play.setAttribute('aria-pressed', String(playing));
    play.textContent = playing ? 'Pause' : 'Play';
    last = 0;
  });
  canvas.addEventListener('pointermove', (ev) => {
    const r = canvas.getBoundingClientRect(), mx = ev.clientX - r.left, my = ev.clientY - r.top;
    let best = -1, bd = 14;
    pos.forEach(([x, y], i) => { const d = Math.hypot(x - mx, y - my); if (d < bd) { bd = d; best = i; } });
    hover = best; s.redraw();
  });
  canvas.addEventListener('pointerleave', () => { hover = -1; s.redraw(); });

  try {
    const res = await fetch('assets/data/fre-network.json');
    if (!res.ok) throw new Error(res.status);
    data = await res.json();
    years = data.years;
    input.max = years.length - 1;
    from = to = Math.min(+input.value, years.length - 1);
    label();
  } catch {
    data = false;
    out.textContent = 'Data unavailable';
  }
  s.redraw();
}
