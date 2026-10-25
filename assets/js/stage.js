// Shared canvas host: DPR sizing, pause when off-screen, reduced-motion aware.
export const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');

export function stage(canvas, draw, { fps = 60, animate = true, onResize } = {}) {
  const ctx = canvas.getContext('2d');
  let w = 0, h = 0, raf = 0, last = 0, visible = false;

  const render = (t = performance.now()) => draw(ctx, w, h, t / 1000);
  const loop = (t) => {
    raf = requestAnimationFrame(loop);
    if (t - last < 1000 / fps - 2) return;
    last = t;
    render(t);
  };
  const sync = () => {
    cancelAnimationFrame(raf);
    if (visible && animate && !reducedMotion.matches) raf = requestAnimationFrame(loop);
    else if (visible) render();
  };
  const resize = () => {
    const r = canvas.getBoundingClientRect();
    const dpr = Math.min(devicePixelRatio || 1, 2);
    w = r.width; h = r.height;
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    onResize?.(w, h);
    render();
  };

  new ResizeObserver(resize).observe(canvas);
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; sync(); }).observe(canvas);
  reducedMotion.addEventListener('change', sync);
  return { redraw: () => render() };
}

// Deterministic hash + smooth value noise, so drawings are stable across frames.
export function hash(x, y) {
  let n = Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263);
  n = Math.imul(n ^ (n >>> 13), 1274126177);
  return ((n ^ (n >>> 16)) >>> 0) / 4294967295;
}

export function noise(x, y) {
  const xi = Math.floor(x), yi = Math.floor(y);
  const xf = x - xi, yf = y - yi;
  const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
  const a = hash(xi, yi), b = hash(xi + 1, yi), c = hash(xi, yi + 1), d = hash(xi + 1, yi + 1);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}

export const css = (name) => getComputedStyle(document.documentElement).getPropertyValue(name).trim();
