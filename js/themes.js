// The four styles. Each one has colours/fonts, a game background, a collage background,
// a piece border, decorations and title lettering. All artwork is drawn here in code.
G.themes = (() => {
  const TAU = Math.PI * 2;

  // ---------- drawing helpers ----------
  function fill(ctx, color, w, h) {
    ctx.fillStyle = color;
    ctx.fillRect(0, 0, w, h);
  }

  function gradient(ctx, x0, y0, x1, y1, stops) {
    const g = ctx.createLinearGradient(x0, y0, x1, y1);
    stops.forEach((c, i) => g.addColorStop(i / (stops.length - 1), c));
    return g;
  }

  function grain(ctx, w, h, colors, size, seed) {
    const r = G.random(seed);
    const n = Math.min(16000, Math.round((w * h) / (size * size * 40)));
    for (let i = 0; i < n; i++) {
      ctx.fillStyle = colors[i % colors.length];
      const len = r() < 0.12 ? size * (3 + r() * 6) : size * (0.5 + r());
      ctx.save();
      ctx.translate(r() * w, r() * h);
      ctx.rotate(r() * TAU);
      ctx.fillRect(0, 0, len, size * 0.55);
      ctx.restore();
    }
  }

  function dot(ctx, x, y, radius, color) {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, TAU);
    ctx.fill();
  }

  function heartPath(ctx, x, y, s, angle = 0) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);
    ctx.beginPath();
    ctx.moveTo(0, -0.24 * s);
    ctx.bezierCurveTo(0.08 * s, -0.46 * s, 0.5 * s, -0.5 * s, 0.5 * s, -0.14 * s);
    ctx.bezierCurveTo(0.5 * s, 0.16 * s, 0.2 * s, 0.3 * s, 0, 0.45 * s);
    ctx.bezierCurveTo(-0.2 * s, 0.3 * s, -0.5 * s, 0.16 * s, -0.5 * s, -0.14 * s);
    ctx.bezierCurveTo(-0.5 * s, -0.5 * s, -0.08 * s, -0.46 * s, 0, -0.24 * s);
    ctx.closePath();
    ctx.restore();
  }

  function heart(ctx, x, y, s, color, angle) {
    heartPath(ctx, x, y, s, angle);
    ctx.fillStyle = color;
    ctx.fill();
  }

  function star(ctx, x, y, radius, color, points = 5, inner = 0.46, angle = 0) {
    ctx.beginPath();
    for (let i = 0; i < points * 2; i++) {
      const a = angle - Math.PI / 2 + (i * Math.PI) / points;
      const d = i % 2 ? radius * inner : radius;
      ctx[i ? 'lineTo' : 'moveTo'](x + Math.cos(a) * d, y + Math.sin(a) * d);
    }
    ctx.closePath();
    ctx.fillStyle = color;
    ctx.fill();
  }

  // washi tape with slightly torn ends
  function tape(ctx, x, y, w, h, angle, base, stripe, kind = 'stripes') {
    const r = G.random(Math.round(x + y));
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);
    ctx.beginPath();
    ctx.moveTo(-w / 2, -h / 2);
    ctx.lineTo(w / 2, -h / 2);
    for (let i = 1; i <= 6; i++) ctx.lineTo(w / 2 - (i % 2) * h * 0.14 * r(), -h / 2 + (h * i) / 6);
    ctx.lineTo(-w / 2, h / 2);
    for (let i = 1; i <= 6; i++) ctx.lineTo(-w / 2 + (i % 2) * h * 0.14 * r(), h / 2 - (h * i) / 6);
    ctx.closePath();
    ctx.globalAlpha *= 0.86;
    ctx.fillStyle = base;
    ctx.fill();
    ctx.clip();
    ctx.fillStyle = ctx.strokeStyle = stripe;
    if (kind === 'stripes') {
      ctx.lineWidth = h * 0.16;
      for (let i = -w; i < w; i += h * 0.42) {
        ctx.beginPath();
        ctx.moveTo(i, h);
        ctx.lineTo(i + h, -h);
        ctx.stroke();
      }
    } else {
      for (let i = -w / 2, row = 0; i < w / 2; i += h * 0.28, row++) {
        for (let j = -h / 2 + (row % 2) * h * 0.16; j < h / 2; j += h * 0.32) dot(ctx, i, j, h * 0.07, stripe);
      }
    }
    ctx.restore();
  }

  // little curl used as a flourish
  function curl(ctx, x, y, s, angle, flip = 1) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);
    ctx.scale(1, flip);
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.bezierCurveTo(s * 0.4, -s * 0.35, s * 0.9, -s * 0.2, s, s * 0.05);
    ctx.bezierCurveTo(s * 1.05, s * 0.25, s * 0.8, s * 0.3, s * 0.76, s * 0.12);
    ctx.stroke();
    ctx.restore();
  }

  const centre = p => [p.x + p.w / 2, p.y + p.h / 2];
  const ofKind = (pieces, kind) => pieces.filter(p => p.kind === kind);

  // ========== 1. Warm scrapbook ==========
  function kraft(ctx, w, h, u) {
    fill(ctx, '#d8bf98', w, h);
    grain(ctx, w, h, ['rgba(120,85,45,.2)', 'rgba(255,245,220,.35)', 'rgba(90,60,30,.12)'], 3 * u, 11);
  }

  function tornSheet(ctx, x, y, w, h, jag, seed) {
    const r = G.random(seed);
    const edge = (x0, y0, x1, y1) => {
      const n = Math.ceil(Math.hypot(x1 - x0, y1 - y0) / (jag * 2.5));
      for (let i = 1; i <= n; i++) {
        ctx.lineTo(x0 + ((x1 - x0) * i) / n + (r() - 0.5) * jag, y0 + ((y1 - y0) * i) / n + (r() - 0.5) * jag);
      }
    };
    ctx.beginPath();
    ctx.moveTo(x, y);
    edge(x, y, x + w, y);
    edge(x + w, y, x + w, y + h);
    edge(x + w, y + h, x, y + h);
    edge(x, y + h, x, y);
    ctx.closePath();
  }

  function doodles(ctx, spots, u, color) {
    ctx.save();
    ctx.strokeStyle = color;
    ctx.lineWidth = 5 * u;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    spots.forEach(([kind, x, y, s, a = 0]) => {
      if (kind === 'heart') {
        heartPath(ctx, x, y, s, a);
        ctx.stroke();
        heartPath(ctx, x + 4 * u, y - 3 * u, s * 0.97, a + 0.05);
        ctx.stroke();
      } else if (kind === 'star') {
        for (let i = 0; i < 4; i++) {
          const t = a + (i * Math.PI) / 4;
          ctx.beginPath();
          ctx.moveTo(x - Math.cos(t) * s * (i % 2 ? 0.3 : 0.5), y - Math.sin(t) * s * (i % 2 ? 0.3 : 0.5));
          ctx.lineTo(x + Math.cos(t) * s * (i % 2 ? 0.3 : 0.5), y + Math.sin(t) * s * (i % 2 ? 0.3 : 0.5));
          ctx.stroke();
        }
      } else if (kind === 'trail') {
        ctx.save();
        ctx.setLineDash([18 * u, 20 * u]);
        ctx.translate(x, y);
        ctx.rotate(a);
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.bezierCurveTo(s * 0.3, -s * 0.4, s * 0.55, s * 0.35, s, -s * 0.05);
        ctx.stroke();
        ctx.restore();
        heartPath(ctx, x + Math.cos(a) * s * 1.1, y + Math.sin(a) * s * 1.1, s * 0.16, a);
        ctx.stroke();
      }
    });
    ctx.restore();
  }

  const scrapbook = {
    id: 'scrapbook',
    name: 'Scrapbook',
    swatch: 'linear-gradient(135deg,#d8bf98 50%,#b5523b 50%)',
    vars: {
      '--ink': '#4a3527', '--soft-ink': '#7d6250', '--paper': '#fffaf0', '--accent': '#a8472f',
      '--accent-ink': '#fffaf0', '--page': '#d8bf98', '--radius': '12px',
      '--title-font': '"Caveat", cursive', '--body-font': '"Patrick Hand", cursive',
    },
    fonts: ['700 100px "Caveat"', '400 40px "Patrick Hand"'],
    frame: '#fffaf0',

    gameBackground(ctx, w, h) {
      kraft(ctx, w, h, 0.5);
      doodles(ctx, [
        ['heart', w * 0.09, h * 0.8, 34, -0.3], ['star', w * 0.9, h * 0.14, 40, 0.2],
        ['star', w * 0.07, h * 0.18, 28], ['heart', w * 0.92, h * 0.72, 26, 0.3],
        ['trail', w * 0.62, h * 0.965, 90, -0.1],
      ], 0.5, 'rgba(110,60,40,.45)');
      tape(ctx, w * 0.5, 6, 150, 34, -0.04, '#e3a183', '#f1c4ab');
      tape(ctx, 8, h - 40, 130, 32, 0.8, '#9fb59a', '#c6d6c0', 'dots');
      tape(ctx, w - 6, h * 0.52, 110, 30, 1.5, '#e8c56a', '#f6dfa0', 'dots');
    },

    collageBackground(ctx, W, H) {
      kraft(ctx, W, H, 1);
      ctx.save();
      ctx.shadowColor = 'rgba(80,50,20,.3)';
      ctx.shadowBlur = 20;
      ctx.shadowOffsetY = 8;
      tornSheet(ctx, 85, 85, W - 170, H - 170, 22, 5);
      ctx.fillStyle = '#f7ecd7';
      ctx.fill();
      ctx.restore();
      ctx.save();
      tornSheet(ctx, 85, 85, W - 170, H - 170, 22, 5);
      ctx.clip();
      for (let y = 130; y < H; y += 62) {
        for (let x = 130; x < W; x += 62) dot(ctx, x, y, 3, 'rgba(140,105,70,.2)');
      }
      grain(ctx, W, H, ['rgba(150,115,75,.14)', 'rgba(255,255,255,.4)'], 3, 23);
      // coffee ring
      ctx.strokeStyle = 'rgba(150,95,45,.13)';
      ctx.lineWidth = 16;
      ctx.beginPath();
      ctx.arc(1850, 2450, 190, 0.4, 5.9);
      ctx.stroke();
      ctx.restore();

      doodles(ctx, [
        ['heart', 250, 590, 90, -0.25], ['star', 440, 520, 62, 0.3],
        ['heart', 200, 2180, 76, 0.2], ['heart', 300, 2290, 46, -0.3],
        ['star', 1930, 2120, 96, 0.1], ['star', 1960, 1250, 60],
        ['trail', 380, 2565, 520, -0.05], ['star', 160, 1060, 70, 0.4],
        ['heart', 1950, 990, 56, 0.3],
      ], 1, 'rgba(130,70,45,.55)');

      tape(ctx, 165, 150, 370, 88, -0.74, '#e3a183', '#f1c4ab');
      tape(ctx, W - 165, 150, 370, 88, 0.74, '#9fb59a', '#c6d6c0', 'dots');
      tape(ctx, W - 165, H - 150, 370, 88, -0.74, '#e3a183', '#f1c4ab');
      tape(ctx, 165, H - 150, 370, 88, 0.74, '#e8c56a', '#f6dfa0', 'dots');

      // underline under the title
      ctx.strokeStyle = 'rgba(168,71,47,.75)';
      ctx.lineWidth = 9;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(660, 352);
      ctx.bezierCurveTo(900, 335, 1250, 368, 1500, 340);
      ctx.stroke();
    },

    piece: {
      width: 22,
      base: '#fffaf0',
      shadow: { color: 'rgba(75,45,18,.45)', blur: 30, x: 6, y: 14 },
      border(ctx, p) {
        ctx.strokeStyle = '#fffaf0';
        ctx.lineWidth = 20;
        ctx.stroke(p.path);
        ctx.strokeStyle = 'rgba(150,100,65,.5)';
        ctx.lineWidth = 3;
        ctx.setLineDash([14, 12]);
        ctx.stroke(p.path);
      },
    },

    decorate(ctx, pieces) {
      tape(ctx, 1090, 568, 250, 66, -0.07, '#e8c56a', '#f6dfa0', 'dots');
      tape(ctx, 668, 1095, 230, 62, 0.19, '#9fb59a', '#c6d6c0');
      tape(ctx, 1690, 2235, 240, 66, 1.65, '#e3a183', '#f1c4ab');
      const colours = [['#9fb59a', '#c6d6c0', 'dots'], ['#e3a183', '#f1c4ab', 'stripes'], ['#e8c56a', '#f6dfa0', 'stripes']];
      ofKind(pieces, 'heart').forEach((p, i) => {
        const [x] = centre(p);
        tape(ctx, x, p.y + p.h * 0.13, p.w * 0.42, 52, (i - 1) * 0.16, ...colours[i % 3]);
      });
    },

    title: {
      font: '700 %px "Caveat"', size: 250, color: '#5a3524',
      subFont: '400 %px "Patrick Hand"', subSize: 76, subColor: '#8a5a43',
    },
  };

  // ========== 2. Valentine ==========
  function blush(ctx, w, h, u) {
    ctx.fillStyle = gradient(ctx, 0, 0, w * 0.4, h, ['#fff0f2', '#fbd3dc', '#f2a9bc']);
    ctx.fillRect(0, 0, w, h);
    const r = G.random(3);
    for (let i = 0; i < 38; i++) {
      dot(ctx, r() * w, r() * h, (30 + r() * 110) * u, `rgba(255,255,255,${0.1 + r() * 0.22})`);
    }
  }

  function sprinkle(ctx, w, h, u, seed, count) {
    const r = G.random(seed);
    const colours = ['rgba(201,42,85,.38)', 'rgba(232,110,140,.45)', 'rgba(255,255,255,.75)', 'rgba(158,19,56,.25)'];
    for (let i = 0; i < count; i++) {
      // keep most of them near the sides
      const side = r() < 0.5 ? r() * 0.22 : 0.78 + r() * 0.22;
      const x = (r() < 0.75 ? side : r()) * w;
      heart(ctx, x, r() * h, (22 + r() * 56) * u, colours[i % colours.length], (r() - 0.5) * 0.9);
    }
  }

  const valentine = {
    id: 'valentine',
    name: 'Valentine',
    swatch: 'linear-gradient(135deg,#fbd3dc 50%,#c92a55 50%)',
    vars: {
      '--ink': '#7a1535', '--soft-ink': '#a3496a', '--paper': '#fff8f9', '--accent': '#c0224e',
      '--accent-ink': '#fff', '--page': '#fbd3dc', '--radius': '30px',
      '--title-font': '"Great Vibes", cursive', '--body-font': '"Cormorant Garamond", serif',
    },
    fonts: ['400 100px "Great Vibes"', '600 40px "Cormorant Garamond"'],
    frame: '#fff',

    gameBackground(ctx, w, h) {
      blush(ctx, w, h, 0.6);
      sprinkle(ctx, w, h, 0.55, 9, 34);
    },

    collageBackground(ctx, W, H) {
      blush(ctx, W, H, 1.6);
      sprinkle(ctx, W, H, 1.35, 21, 70);
      ctx.strokeStyle = 'rgba(176,60,95,.75)';
      ctx.lineWidth = 7;
      ctx.strokeRect(62, 62, W - 124, H - 124);
      ctx.lineWidth = 2.5;
      ctx.strokeRect(88, 88, W - 176, H - 176);
      ctx.lineWidth = 6;
      ctx.lineCap = 'round';
      [[110, 110, 1, 1], [W - 110, 110, -1, 1], [110, H - 110, 1, -1], [W - 110, H - 110, -1, -1]].forEach(([x, y, sx, sy]) => {
        ctx.save();
        ctx.translate(x, y);
        ctx.scale(sx, sy);
        curl(ctx, 0, 0, 220, 0.1, -1);
        curl(ctx, 0, 0, 220, Math.PI / 2 - 0.1, 1);
        heart(ctx, 52, 52, 66, '#c0224e', -Math.PI / 4);
        ctx.restore();
      });
      // flourish under the subtitle
      curl(ctx, 1080, 492, 190, 0.03, 1);
      curl(ctx, 1080, 492, 190, Math.PI - 0.03, -1);
      heart(ctx, 1080, 492, 38, '#c0224e');
    },

    piece: {
      width: 22,
      base: '#fff',
      shadow: { color: 'rgba(140,20,65,.42)', blur: 36, x: 0, y: 16 },
      border(ctx, p) {
        ctx.strokeStyle = '#fff';
        ctx.lineWidth = 20;
        ctx.stroke(p.path);
        ctx.strokeStyle = '#d2486c';
        ctx.lineWidth = 4;
        ctx.stroke(p.path);
      },
    },

    decorate(ctx) {
      ctx.save();
      ctx.shadowColor = 'rgba(120,10,50,.3)';
      ctx.shadowBlur = 8;
      [
        [610, 560, 105, -0.35], [520, 640, 58, -0.6], [265, 1990, 125, -0.2], [385, 2080, 62, 0.3],
        [1880, 1330, 80, 0.25], [1790, 1230, 46, -0.2], [1900, 2300, 120, 0.2], [1800, 2420, 56, -0.3],
      ].forEach(([x, y, s, a], i) => heart(ctx, x, y, s, i % 2 ? '#ee7d9a' : '#c0224e', a));
      ctx.restore();
    },

    title: {
      font: '400 %px "Great Vibes"', size: 230, color: '#9e1338', glow: 'rgba(255,255,255,.95)',
      subFont: '600 %px "Cormorant Garamond"', subSize: 72, subColor: '#a3345c',
    },
  };

  // ========== 3. Christmas ==========
  function evergreen(ctx, w, h) {
    const g = ctx.createRadialGradient(w / 2, h * 0.42, 0, w / 2, h * 0.42, Math.hypot(w, h) * 0.62);
    g.addColorStop(0, '#256046');
    g.addColorStop(1, '#0a241a');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
    grain(ctx, w, h, ['rgba(255,255,255,.045)', 'rgba(0,0,0,.14)'], Math.max(1.5, w / 700), 31);
  }

  function bough(ctx, x, y, len, angle, seed) {
    const r = G.random(seed);
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);
    ctx.lineCap = 'round';
    ctx.strokeStyle = '#4a3320';
    ctx.lineWidth = len * 0.022;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(len * 0.5, -len * 0.07, len, len * 0.02);
    ctx.stroke();
    for (let i = 0; i < 90; i++) {
      const t = i / 90;
      const px = len * t;
      const py = -len * 0.14 * t * (1 - t) + len * 0.02 * t * t;
      const side = i % 2 ? 1 : -1;
      const n = len * 0.17 * (1 - t * 0.55) * (0.75 + r() * 0.5);
      ctx.strokeStyle = ['#2f7a4d', '#3f8f5a', '#1f5f3e', '#5aa06a'][i % 4];
      ctx.lineWidth = len * 0.008;
      ctx.beginPath();
      ctx.moveTo(px, py);
      ctx.lineTo(px + n * 0.72, py + side * n * (0.55 + r() * 0.3));
      ctx.stroke();
    }
    ctx.restore();
  }

  function holly(ctx, x, y, s, angle) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);
    [-0.28, Math.PI + 0.28].forEach(a => {
      ctx.save();
      ctx.rotate(a);
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.quadraticCurveTo(s * 0.18, -s * 0.18, s * 0.3, -s * 0.3);
      ctx.quadraticCurveTo(s * 0.42, -s * 0.12, s * 0.6, -s * 0.26);
      ctx.quadraticCurveTo(s * 0.7, -s * 0.06, s, 0);
      ctx.quadraticCurveTo(s * 0.7, s * 0.06, s * 0.6, s * 0.26);
      ctx.quadraticCurveTo(s * 0.42, s * 0.12, s * 0.3, s * 0.3);
      ctx.quadraticCurveTo(s * 0.18, s * 0.18, 0, 0);
      ctx.fillStyle = '#2c7a45';
      ctx.fill();
      ctx.strokeStyle = '#d9ad4c';
      ctx.lineWidth = s * 0.03;
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(s * 0.82, 0);
      ctx.stroke();
      ctx.restore();
    });
    [[0, -0.13], [-0.13, 0.08], [0.13, 0.09]].forEach(([bx, by]) => {
      dot(ctx, bx * s, by * s, s * 0.13, '#c4242f');
      dot(ctx, bx * s - s * 0.04, by * s - s * 0.045, s * 0.034, 'rgba(255,255,255,.8)');
    });
    ctx.restore();
  }

  function lights(ctx, w, y, sag, spans, bulb) {
    const colours = ['#ffd266', '#ff6b5e', '#8fd694', '#f6f0dd'];
    const span = w / spans;
    let n = 0;
    for (let s = 0; s < spans; s++) {
      const x0 = s * span, x1 = x0 + span;
      ctx.strokeStyle = '#0b1a12';
      ctx.lineWidth = bulb * 0.22;
      ctx.beginPath();
      ctx.moveTo(x0, y);
      ctx.quadraticCurveTo(x0 + span / 2, y + sag * 2, x1, y);
      ctx.stroke();
      for (let i = 1; i < 5; i++) {
        const t = i / 5;
        const x = x0 + span * t, yy = y + sag * 4 * t * (1 - t);
        const c = colours[n++ % colours.length];
        const glow = ctx.createRadialGradient(x, yy + bulb, 0, x, yy + bulb, bulb * 3.2);
        glow.addColorStop(0, c + '88');
        glow.addColorStop(1, c + '00');
        ctx.fillStyle = glow;
        ctx.fillRect(x - bulb * 3.2, yy - bulb * 2.2, bulb * 6.4, bulb * 6.4);
        ctx.fillStyle = '#b8944a';
        ctx.fillRect(x - bulb * 0.3, yy, bulb * 0.6, bulb * 0.45);
        ctx.fillStyle = c;
        ctx.beginPath();
        ctx.ellipse(x, yy + bulb * 1.15, bulb * 0.55, bulb * 0.8, 0, 0, TAU);
        ctx.fill();
      }
    }
  }

  function snowBank(ctx, w, h, rise) {
    ctx.fillStyle = '#e8eef2';
    ctx.beginPath();
    ctx.moveTo(0, h - rise);
    ctx.bezierCurveTo(w * 0.2, h - rise * 1.7, w * 0.35, h - rise * 0.4, w * 0.55, h - rise * 0.7);
    ctx.bezierCurveTo(w * 0.75, h - rise * 1.1, w * 0.85, h - rise * 1.5, w, h - rise);
    ctx.lineTo(w, h);
    ctx.lineTo(0, h);
    ctx.fill();
  }

  const christmas = {
    id: 'christmas',
    name: 'Christmas',
    swatch: 'linear-gradient(135deg,#1f5a40 50%,#b3232f 50%)',
    snow: true,
    vars: {
      '--ink': '#173a2a', '--soft-ink': '#4d6a58', '--paper': '#fbf4e4', '--accent': '#a8222c',
      '--accent-ink': '#fff6e0', '--page': '#0f3325', '--radius': '16px',
      '--title-font': '"Mountains of Christmas", cursive', '--body-font': '"Lora", serif',
    },
    fonts: ['700 100px "Mountains of Christmas"', '500 40px "Lora"'],
    frame: '#d9ad4c',

    gameBackground(ctx, w, h) {
      evergreen(ctx, w, h);
      lights(ctx, w, 2, 22, Math.max(2, Math.round(w / 200)), 9);
      bough(ctx, -10, h - 20, 170, -0.5, 4);
      bough(ctx, w + 10, h - 14, 170, Math.PI + 0.5, 8);
      holly(ctx, 26, h - 26, 52, -0.3);
      holly(ctx, w - 26, h - 24, 52, 0.4);
    },

    collageBackground(ctx, W, H) {
      evergreen(ctx, W, H);
      const r = G.random(44);
      for (let i = 0; i < 260; i++) dot(ctx, r() * W, r() * H, 2 + r() * 8, `rgba(255,255,255,${0.2 + r() * 0.55})`);
      for (let i = 0; i < 26; i++) star(ctx, r() * W, r() * H, 10 + r() * 20, 'rgba(231,193,100,.75)', 4, 0.28);
      ctx.strokeStyle = '#c9a14a';
      ctx.lineWidth = 8;
      ctx.strokeRect(52, 52, W - 104, H - 104);
      ctx.lineWidth = 3;
      ctx.strokeRect(76, 76, W - 152, H - 152);
      snowBank(ctx, W, H, 130);
      bough(ctx, -40, H - 60, 640, -0.42, 4);
      bough(ctx, -40, H - 130, 460, -1.0, 6);
      bough(ctx, W + 40, H - 60, 640, Math.PI + 0.42, 8);
      bough(ctx, W + 40, H - 130, 460, Math.PI + 1.0, 10);
      holly(ctx, 150, H - 140, 150, -0.4);
      holly(ctx, W - 150, H - 140, 150, 0.4);
      lights(ctx, W, 40, 55, 5, 26);
    },

    piece: {
      width: 22,
      base: '#d9ad4c',
      shadow: { color: 'rgba(0,0,0,.6)', blur: 34, x: 4, y: 16 },
      border(ctx, p) {
        ctx.strokeStyle = gradient(ctx, p.x, p.y, p.x + p.w, p.y + p.h, ['#fbe6a2', '#c8962f', '#f7da86', '#a9781f']);
        ctx.lineWidth = 20;
        ctx.stroke(p.path);
        ctx.strokeStyle = 'rgba(140,22,32,.8)';
        ctx.lineWidth = 3;
        ctx.stroke(p.path);
      },
    },

    decorate(ctx, pieces) {
      ctx.save();
      ctx.shadowColor = 'rgba(255,214,110,.9)';
      ctx.shadowBlur = 24;
      star(ctx, 1090, 548, 100, '#f6d675', 5, 0.46);
      ctx.restore();
      holly(ctx, 668, 1095, 125, 0.2);
      holly(ctx, 1690, 2235, 120, 1.4);
      ofKind(pieces, 'heart').forEach((p, i) => {
        const [x] = centre(p);
        holly(ctx, x, p.y + p.h * 0.14, 90, (i - 1) * 0.25);
      });
    },

    title: {
      font: '700 %px "Mountains of Christmas"', size: 210, color: '#fbe7b0', glow: 'rgba(255,196,80,.85)',
      subFont: '500 %px "Lora"', subSize: 66, subColor: '#f4efe0',
    },
  };

  // ========== 4. Japanese ocean woodblock print ==========
  const INDIGO = '#1d2c55';
  const CREAM = '#f2e8cf';

  function washi(ctx, w, h, u) {
    fill(ctx, CREAM, w, h);
    grain(ctx, w, h, ['rgba(120,95,55,.13)', 'rgba(255,255,255,.45)', 'rgba(29,44,85,.06)'], 3 * u, 57);
  }

  // An original curling wave. (x, y) is the foot on the left, s the width.
  function wave(ctx, x, y, s, colour) {
    const p = (a, b) => [x + s * a, y - s * b];
    ctx.beginPath();
    ctx.moveTo(...p(-0.12, 0));
    ctx.bezierCurveTo(...p(0.25, 0.04), ...p(0.3, 0.6), ...p(0.68, 0.64));
    ctx.bezierCurveTo(...p(0.96, 0.66), ...p(1.1, 0.48), ...p(1.0, 0.28));
    ctx.bezierCurveTo(...p(0.95, 0.46), ...p(0.74, 0.46), ...p(0.71, 0.32));
    ctx.bezierCurveTo(...p(0.68, 0.16), ...p(0.88, 0.02), ...p(1.28, 0));
    ctx.closePath();
    ctx.fillStyle = colour;
    ctx.fill();

    ctx.lineCap = 'round';
    ctx.strokeStyle = 'rgba(242,232,207,.75)';
    for (let k = 1; k <= 3; k++) {
      ctx.lineWidth = s * (0.022 - k * 0.003);
      ctx.beginPath();
      ctx.moveTo(...p(0.02 + k * 0.13, 0));
      ctx.bezierCurveTo(...p(0.3 + k * 0.07, 0.12), ...p(0.36 + k * 0.05, 0.57 - k * 0.1), ...p(0.69, 0.63 - k * 0.105));
      ctx.stroke();
    }

    // foam along the crest, with little fingers reaching forward
    const crest = [[0.44, 0.52], [0.53, 0.6], [0.63, 0.645], [0.74, 0.655], [0.85, 0.63], [0.94, 0.575], [1.0, 0.5], [1.025, 0.4], [1.0, 0.3]];
    crest.forEach(([a, b], i) => {
      const [cx, cy] = p(a, b);
      dot(ctx, cx, cy, s * (0.038 - Math.abs(i - 4) * 0.003), '#fbf6e8');
      if (i > 2) {
        const [fx, fy] = p(a + 0.07 + i * 0.004, b - 0.015 * i);
        dot(ctx, fx, fy, s * 0.016, '#fbf6e8');
      }
    });
  }

  function swell(ctx, w, y, s, offset, colour, depth) {
    ctx.fillStyle = colour;
    ctx.fillRect(0, y - 1, w, depth);
    for (let x = offset - s; x < w + s * 0.2; x += s * 1.02) wave(ctx, x, y, s, colour);
  }

  // overlapping scale pattern (a traditional geometric motif)
  function scales(ctx, x0, y0, w, h, r, line, ground) {
    ctx.save();
    ctx.beginPath();
    ctx.rect(x0, y0, w, h);
    ctx.clip();
    for (let row = 0, y = y0 + r * 0.5; y < y0 + h + r; y += r * 0.5, row++) {
      for (let x = x0 + (row % 2) * r; x < x0 + w + r; x += r * 2) {
        dot(ctx, x, y, r, ground);
        ctx.strokeStyle = line;
        ctx.lineWidth = r * 0.07;
        for (let k = 0; k < 3; k++) {
          ctx.beginPath();
          ctx.arc(x, y, r * (0.95 - k * 0.27), 0, TAU);
          ctx.stroke();
        }
      }
    }
    ctx.restore();
  }

  function mist(ctx, x, y, w, h, colour) {
    ctx.fillStyle = colour;
    [[0, 0, 1], [w * 0.18, h * 0.9, 0.72], [-w * 0.1, h * 1.8, 0.5]].forEach(([dx, dy, f]) => {
      ctx.beginPath();
      const left = x + dx, top = y + dy, width = w * f, rad = h / 2;
      ctx.arc(left + rad, top + rad, rad, Math.PI / 2, (Math.PI * 3) / 2);
      ctx.arc(left + width - rad, top + rad, rad, -Math.PI / 2, Math.PI / 2);
      ctx.fill();
    });
  }

  const ocean = {
    id: 'ocean',
    name: 'Ocean',
    swatch: 'linear-gradient(135deg,#f2e8cf 50%,#1d2c55 50%)',
    vars: {
      '--ink': INDIGO, '--soft-ink': '#4c5a80', '--paper': '#f8f1de', '--accent': '#27477a',
      '--accent-ink': '#f8f1de', '--page': CREAM, '--radius': '6px',
      '--title-font': '"Kaushan Script", serif', '--body-font': '"Shippori Mincho", serif',
    },
    fonts: ['400 100px "Kaushan Script"', '600 40px "Shippori Mincho"'],
    frame: '#f8f1de',

    gameBackground(ctx, w, h) {
      washi(ctx, w, h, 0.5);
      ctx.fillStyle = gradient(ctx, 0, 0, 0, h * 0.16, ['rgba(29,44,85,.75)', 'rgba(29,44,85,0)']);
      ctx.fillRect(0, 0, w, h * 0.16);
      dot(ctx, w * 0.78, h * 0.17, Math.min(w, h) * 0.12, 'rgba(200,69,45,.85)');
      mist(ctx, -20, h * 0.2, w * 0.55, 20, 'rgba(248,241,222,.92)');
      const s = G.clamp(w * 0.3, 100, 220);
      swell(ctx, w, h - s * 0.42, s, s * 0.45, '#8398b8', h);
      swell(ctx, w, h - s * 0.2, s * 0.92, 0, '#42598a', h);
      swell(ctx, w, h - 6, s * 0.8, s * 0.5, INDIGO, h);
    },

    collageBackground(ctx, W, H) {
      washi(ctx, W, H, 1);
      ctx.fillStyle = gradient(ctx, 0, 0, 0, 340, ['rgba(29,44,85,.8)', 'rgba(29,44,85,.18)', 'rgba(29,44,85,0)']);
      ctx.fillRect(0, 0, W, 340);
      dot(ctx, 1610, 720, 330, '#cc4b31');
      mist(ctx, -60, 720, 760, 66, 'rgba(250,244,228,.95)');
      mist(ctx, 1500, 1030, 780, 60, 'rgba(250,244,228,.95)');
      mist(ctx, 40, 1930, 620, 54, 'rgba(135,157,190,.4)');
      scales(ctx, 0, 2200, W, 500, 90, '#7f94b8', '#d8dcd8');
      swell(ctx, W, 2420, 520, 260, '#7288ac', H);
      swell(ctx, W, 2540, 470, 0, '#41598a', H);
      swell(ctx, W, 2660, 400, 210, INDIGO, H);
      const r = G.random(71);
      for (let i = 0; i < 90; i++) dot(ctx, r() * W, 2050 + r() * 420, 3 + r() * 9, 'rgba(65,89,138,.4)');
      ctx.strokeStyle = INDIGO;
      ctx.lineWidth = 12;
      ctx.strokeRect(46, 46, W - 92, H - 92);
      ctx.lineWidth = 3;
      ctx.strokeRect(70, 70, W - 140, H - 140);
    },

    piece: {
      width: 22,
      base: '#f8f1de',
      shadow: { color: 'rgba(20,32,70,.5)', blur: 4, x: 14, y: 16 },
      border(ctx, p) {
        ctx.strokeStyle = '#f8f1de';
        ctx.lineWidth = 20;
        ctx.stroke(p.path);
        ctx.strokeStyle = INDIGO;
        ctx.lineWidth = 5;
        ctx.stroke(p.path);
      },
    },

    decorate(ctx) {
      // red seal with a heart and a 2
      ctx.save();
      ctx.translate(1905, 2250);
      ctx.rotate(-0.05);
      ctx.fillStyle = '#b93a26';
      ctx.fillRect(-85, -125, 170, 250);
      ctx.strokeStyle = CREAM;
      ctx.lineWidth = 6;
      ctx.strokeRect(-68, -108, 136, 216);
      heart(ctx, 0, -45, 92, CREAM);
      ctx.fillStyle = CREAM;
      ctx.font = '400 110px "Kaushan Script", serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('2', 0, 55);
      ctx.restore();
    },

    title: {
      font: '400 %px "Kaushan Script"', size: 205, color: INDIGO, glow: 'rgba(242,232,207,1)',
      subFont: '600 %px "Shippori Mincho"', subSize: 62, subColor: '#2f4270',
    },
  };

  // ---------- switching ----------
  const list = [scrapbook, valentine, christmas, ocean];
  let active = scrapbook;

  const bg = G.$('bg');
  const fx = G.$('fx');

  async function paintBackground() {
    const theme = active;
    const d = G.dpr();
    const w = window.innerWidth, h = window.innerHeight;
    const override = ((CONFIG.themes || {})[theme.id] || {}).gameBackground;
    const img = override ? await G.assets.image(override).catch(() => null) : null;
    if (theme !== active) return;
    bg.width = Math.round(w * d);
    bg.height = Math.round(h * d);
    const ctx = bg.getContext('2d');
    ctx.setTransform(d, 0, 0, d, 0, 0);
    if (!img) return theme.gameBackground(ctx, w, h);
    const s = Math.max(w / img.naturalWidth, h / img.naturalHeight);
    ctx.drawImage(img, (w - img.naturalWidth * s) / 2, (h - img.naturalHeight * s) / 2, img.naturalWidth * s, img.naturalHeight * s);
  }

  // ---------- snowfall ----------
  let snowFrame;
  function snow() {
    cancelAnimationFrame(snowFrame);
    const ctx = fx.getContext('2d');
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, fx.width, fx.height);
    if (!active.snow) return;
    const d = G.dpr();
    const w = window.innerWidth, h = window.innerHeight;
    fx.width = Math.round(w * d);
    fx.height = Math.round(h * d);
    const flakes = Array.from({ length: Math.round(G.clamp((w * h) / 9000, 25, 110)) }, () => ({
      x: Math.random() * w, y: Math.random() * h, r: 1 + Math.random() * 2.4,
      v: 12 + Math.random() * 28, p: Math.random() * TAU,
    }));
    let last = performance.now();
    const step = now => {
      const dt = Math.min((now - last) / 1000, 0.05);
      last = now;
      ctx.setTransform(d, 0, 0, d, 0, 0);
      ctx.clearRect(0, 0, w, h);
      ctx.fillStyle = 'rgba(255,255,255,.78)';
      ctx.beginPath();
      for (const f of flakes) {
        f.y += f.v * dt;
        f.x += Math.sin(now / 1400 + f.p) * 12 * dt;
        if (f.y > h + 4) { f.y = -4; f.x = Math.random() * w; }
        ctx.moveTo(f.x + f.r, f.y);
        ctx.arc(f.x, f.y, f.r, 0, TAU);
      }
      ctx.fill();
      snowFrame = requestAnimationFrame(step);
    };
    snowFrame = requestAnimationFrame(step);
  }

  function apply(id) {
    active = list.find(t => t.id === id) || scrapbook;
    const root = document.documentElement.style;
    Object.entries(active.vars).forEach(([k, v]) => root.setProperty(k, v));
    document.body.dataset.theme = active.id;
    document.querySelector('meta[name="theme-color"]').content = active.vars['--page'];
    paintBackground();
    snow();
  }

  let resizeTimer;
  window.addEventListener('resize', () => {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(() => { paintBackground(); snow(); }, 150);
  });

  const loadFonts = theme => Promise.all(theme.fonts.map(f => document.fonts.load(f))).catch(() => {});

  return { list, apply, loadFonts, current: () => active };
})();
