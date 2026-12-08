// Shared helpers. Everything hangs off the global G.
window.G = {};

G.$ = id => document.getElementById(id);
G.dpr = () => Math.min(window.devicePixelRatio || 1, 2.5);
G.clamp = (v, lo = 0, hi = 1) => Math.max(lo, Math.min(hi, v));
G.easeOut = t => 1 - Math.pow(1 - t, 3);
G.easeBack = t => 1 + 2.4 * Math.pow(t - 1, 3) + 1.4 * Math.pow(t - 1, 2);

// Seeded random, so backgrounds look the same on every redraw.
G.random = seed => () => {
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};

G.shuffle = list => {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
};

G.canvas = (w, h) => {
  const c = document.createElement('canvas');
  c.width = Math.max(1, Math.round(w));
  c.height = Math.max(1, Math.round(h));
  return c;
};

// shapes.json, with a Path2D and bounding box for every piece.
G.loadShapes = async () => {
  const data = window.SHAPES || (await (await fetch('shapes.json')).json());
  const NS = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(NS, 'svg');
  svg.setAttribute('style', 'position:absolute;width:0;height:0;visibility:hidden');
  const el = document.createElementNS(NS, 'path');
  svg.appendChild(el);
  document.body.appendChild(svg);
  data.pieces = data.pieces.map(p => {
    el.setAttribute('d', p.d);
    const b = el.getBBox();
    return { ...p, path: new Path2D(p.d), x: b.x, y: b.y, w: b.width, h: b.height };
  });
  svg.remove();
  return data;
};
