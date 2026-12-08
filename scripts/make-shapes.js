// Generates shapes.json: a bold "2" cut into 9 jigsaw pieces, plus 3 hearts.
// All coordinates are collage coordinates (2160 x 2700). Check the result in debug.html.
const fs = require('fs');
const path = require('path');

const W = 2160, H = 2700;
const TAB = 0.095;                       // jigsaw knob size, relative to the cut length
const KNOB_DIR = [1, -1, -1, 1, -1, 1, 1, -1]; // which way each of the 8 knobs points

// The "2" outline as two edges, both running from the top-left terminal to the bottom-right end.
const EDGE_A = 'M470 1050 C480 760 730 560 1090 560 C1450 560 1690 790 1690 1090 ' +
  'C1690 1330 1610 1500 1420 1710 L1120 2030 L1690 2030';
const EDGE_B = 'M880 1130 C890 1010 960 930 1075 930 C1190 930 1270 1000 1270 1130 ' +
  'C1270 1270 1210 1380 1040 1540 C780 1780 600 1960 490 2110 L490 2440 L1690 2440';

// Rough cross-sections along the stroke [point on edge A, point on edge B].
// Cuts are interpolated between these so that all 9 pieces get the same area.
const GUIDES = [
  [[470, 1050], [880, 1130]],
  [[600, 760], [930, 1010]],
  [[1090, 560], [1075, 930]],
  [[1530, 720], [1215, 995]],
  [[1690, 1090], [1270, 1130]],
  [[1610, 1460], [1215, 1335]],
  [[1420, 1710], [1040, 1540]],
  [[1270, 1870], [840, 1730]],
  [[1120, 2030], [640, 1935]],
  [[1120, 2030], [490, 2270]],
  [[1120, 2030], [1000, 2440]],
  [[1390, 2030], [1390, 2440]],
  [[1690, 2030], [1690, 2440]],
];

const HEARTS = [
  { x: 365, y: 1560, w: 450, rot: -12 },
  { x: 1830, y: 1790, w: 410, rot: 12 },
  { x: 1870, y: 665, w: 340, rot: 16 },
];

const lerp = (a, b, t) => a + (b - a) * t;
const lerpP = (p, q, t) => [lerp(p[0], q[0], t), lerp(p[1], q[1], t)];
const dist = (p, q) => Math.hypot(q[0] - p[0], q[1] - p[1]);

function cubic(p0, p1, p2, p3, t) {
  const u = 1 - t;
  return [0, 1].map(i => u * u * u * p0[i] + 3 * u * u * t * p1[i] + 3 * u * t * t * p2[i] + t * t * t * p3[i]);
}

// Samples an M/L/C path into a polyline with cumulative lengths.
function sample(d) {
  const tokens = d.match(/[MLC]|-?[\d.]+/g);
  const pts = [], corners = [];
  let i = 0, cur;
  const num = () => Number(tokens[i++]);
  const point = () => [num(), num()];
  while (i < tokens.length) {
    const cmd = tokens[i++];
    if (cmd === 'M') { cur = point(); pts.push(cur); corners.push(0); continue; }
    if (cmd === 'L') {
      const to = point();
      const n = Math.ceil(dist(cur, to) / 6);
      for (let k = 1; k <= n; k++) pts.push(lerpP(cur, to, k / n));
      cur = to;
    } else {
      const c1 = point(), c2 = point(), to = point();
      for (let k = 1; k <= 90; k++) pts.push(cubic(cur, c1, c2, to, k / 90));
      cur = to;
    }
    corners.push(pts.length - 1);
  }
  const len = [0];
  for (let k = 1; k < pts.length; k++) len.push(len[k - 1] + dist(pts[k - 1], pts[k]));
  return { pts, len, corners: corners.map(c => len[c]) };
}

function at(edge, s) {
  const { pts, len } = edge;
  let k = 1;
  while (k < pts.length - 1 && len[k] < s) k++;
  const t = (s - len[k - 1]) / (len[k] - len[k - 1] || 1);
  return lerpP(pts[k - 1], pts[k], Math.max(0, Math.min(1, t)));
}

function nearest(edge, p) {
  let best = 0;
  edge.pts.forEach((q, k) => { if (dist(p, q) < dist(p, edge.pts[best])) best = k; });
  return edge.len[best];
}

// Points of an edge between two lengths, thinned but keeping sharp corners.
function slice(edge, s0, s1) {
  const marks = [s0, ...edge.corners.filter(c => c > s0 + 0.5 && c < s1 - 0.5), s1];
  const out = [];
  for (let m = 0; m < marks.length - 1; m++) {
    const n = Math.max(1, Math.ceil((marks[m + 1] - marks[m]) / 10));
    for (let k = m === 0 ? 0 : 1; k <= n; k++) out.push(at(edge, lerp(marks[m], marks[m + 1], k / n)));
  }
  return out;
}

function area(poly) {
  let sum = 0;
  for (let k = 0; k < poly.length; k++) {
    const p = poly[k], q = poly[(k + 1) % poly.length];
    sum += p[0] * q[1] - q[0] * p[1];
  }
  return Math.abs(sum / 2);
}

function centroid(poly) {
  let x = 0, y = 0, sum = 0;
  for (let k = 0; k < poly.length; k++) {
    const p = poly[k], q = poly[(k + 1) % poly.length];
    const cross = p[0] * q[1] - q[0] * p[1];
    x += (p[0] + q[0]) * cross;
    y += (p[1] + q[1]) * cross;
    sum += cross;
  }
  return [x / (3 * sum), y / (3 * sum)];
}

const A = sample(EDGE_A), B = sample(EDGE_B);
const guides = GUIDES.map(([a, b]) => [nearest(A, a), nearest(B, b)]);

function cutAt(u) {
  const k = Math.min(Math.floor(u), guides.length - 2);
  const t = u - k;
  const sa = lerp(guides[k][0], guides[k + 1][0], t);
  const sb = lerp(guides[k][1], guides[k + 1][1], t);
  return { sa, sb, a: at(A, sa), b: at(B, sb) };
}
const areaUpTo = c => area([...slice(A, 0, c.sa), ...slice(B, 0, c.sb).reverse()]);
const total = areaUpTo(cutAt(guides.length - 1));

// A jigsaw edge from a to b, as three cubic curves. dir = +1 pushes the knob towards later pieces.
function knob(a, b, dir, seed) {
  const j = n => (((Math.sin(seed * 97.13 + n * 41.7) * 43758.5) % 1 + 1) % 1 - 0.5) * 0.06;
  const t = TAB, da = j(1), db = j(2), dc = j(3) * 0.5, dd = j(4);
  const local = [
    [0, 0], [0.2, da], [0.5 + db + dd, -dc], [0.5 - t + db, t + dc],
    [0.5 - 2 * t + db - dd, 3 * t + dc], [0.5 + 2 * t + db - dd, 3 * t + dc], [0.5 + t + db, t + dc],
    [0.5 + db + dd, -dc], [0.8, -da], [1, 0],
  ];
  const dx = b[0] - a[0], dy = b[1] - a[1];
  // The cut runs from edge A to edge B, so (dy, -dx) points forwards along the stroke.
  return local.map(([x, y]) => [a[0] + dx * x + dy * y * dir, a[1] + dy * x - dx * y * dir]);
}
function knobPoints(c) {
  const out = [];
  for (let s = 0; s < 3; s++) {
    for (let k = 1; k <= 20; k++) out.push(cubic(c[s * 3], c[s * 3 + 1], c[s * 3 + 2], c[s * 3 + 3], k / 20));
  }
  return out;
}

// Find the 8 cuts so that every piece, knobs included, has 1/9 of the area.
const cuts = [];
for (let n = 1; n <= 8; n++) {
  let knobArea = 0, cut, curve;
  for (let pass = 0; pass < 4; pass++) {
    const target = (total * n) / 9 - knobArea;
    let lo = 0, hi = guides.length - 1;
    for (let i = 0; i < 40; i++) {
      const mid = (lo + hi) / 2;
      if (areaUpTo(cutAt(mid)) < target) lo = mid; else hi = mid;
    }
    cut = cutAt(lo);
    curve = knob(cut.a, cut.b, KNOB_DIR[n - 1], n);
    knobArea = KNOB_DIR[n - 1] * area([cut.a, ...knobPoints(curve)]);
  }
  cuts.push({ ...cut, curve });
}

const f = v => Math.round(v * 10) / 10;
const xy = p => `${f(p[0])} ${f(p[1])}`;
const lines = pts => pts.map(p => `L${xy(p)}`).join('');
const curves = c => `C${xy(c[1])} ${xy(c[2])} ${xy(c[3])}C${xy(c[4])} ${xy(c[5])} ${xy(c[6])}C${xy(c[7])} ${xy(c[8])} ${xy(c[9])}`;

const two = [];
const ends = [{ sa: 0, sb: 0 }, ...cuts, { sa: A.len.at(-1), sb: B.len.at(-1) }];
for (let n = 0; n < 9; n++) {
  const from = ends[n], to = ends[n + 1];
  const edgeA = slice(A, from.sa, to.sa);
  const edgeB = slice(B, from.sb, to.sb).reverse();
  let d = `M${xy(edgeA[0])}` + lines(edgeA.slice(1));
  d += to.curve ? curves(to.curve) : lines([edgeB[0]]);          // cut towards the next piece
  d += lines(edgeB.slice(1));
  if (from.curve) d += curves([...from.curve].reverse());          // shared cut with the previous piece
  d += 'Z';
  const poly = [...edgeA, ...(to.curve ? knobPoints(to.curve) : []), ...edgeB,
    ...(from.curve ? knobPoints(from.curve).reverse() : [])];
  two.push({ kind: 'two', label: centroid(poly).map(f), area: Math.round(area(poly)), d });
}

function heart({ x, y, w, rot }) {
  const unit = [ // width 1, centred on 0,0
    [0, -0.24], [0.08, -0.46], [0.5, -0.5], [0.5, -0.14],
    [0.5, 0.16], [0.2, 0.3], [0, 0.45],
    [-0.2, 0.3], [-0.5, 0.16], [-0.5, -0.14],
    [-0.5, -0.5], [-0.08, -0.46], [0, -0.24],
  ];
  const r = (rot * Math.PI) / 180, cos = Math.cos(r), sin = Math.sin(r);
  const p = unit.map(([u, v]) => xy([x + w * (u * cos - v * sin), y + w * (u * sin + v * cos)]));
  let d = `M${p[0]}`;
  for (let i = 1; i < p.length; i += 3) d += `C${p[i]} ${p[i + 1]} ${p[i + 2]}`;
  return { kind: 'heart', label: [x, y], d: d + 'Z' };
}
const hearts = HEARTS.map(heart);

// Fill order: kept photo 1 gets the first entry, and so on. Reorder here if you like.
const pieces = [
  two[0], two[1], two[2], hearts[0],
  two[3], two[4], two[5], hearts[1],
  two[6], two[7], two[8], hearts[2],
];

fs.writeFileSync(
  path.join(__dirname, '..', 'shapes.json'),
  `{"width":${W},"height":${H},"pieces":[\n${pieces.map(p => JSON.stringify(p)).join(',\n')}\n]}\n`,
);
const areas = two.map(p => p.area);
console.log(`Wrote shapes.json. "2" piece areas: ${Math.min(...areas)} - ${Math.max(...areas)} px²`);
