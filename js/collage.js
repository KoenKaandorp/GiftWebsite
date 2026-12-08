// The collage: drawing, the animated reveal, and saving it as a PNG.
G.collage = (() => {
  let shapes;
  const W = () => shapes.width;
  const H = () => shapes.height;

  // ---------- single pieces (also used by the game's preview) ----------
  function drawShadow(ctx, theme, piece) {
    const m = ctx.getTransform();
    const s = Math.hypot(m.a, m.b); // canvas shadows ignore transforms
    const sh = theme.piece.shadow;
    ctx.save();
    ctx.shadowColor = sh.color;
    ctx.shadowBlur = sh.blur * s;
    ctx.shadowOffsetX = sh.x * s;
    ctx.shadowOffsetY = sh.y * s;
    ctx.lineJoin = 'round';
    ctx.lineWidth = theme.piece.width;
    ctx.strokeStyle = ctx.fillStyle = theme.piece.base;
    ctx.stroke(piece.path);
    ctx.fill(piece.path);
    ctx.restore();
  }

  function drawPiece(ctx, theme, piece, img, crop) {
    ctx.save();
    ctx.clip(piece.path);
    ctx.drawImage(img,
      crop.x, crop.y, piece.w * crop.scale, piece.h * crop.scale,
      piece.x, piece.y, piece.w, piece.h);
    ctx.restore();
    ctx.save();
    ctx.lineJoin = 'round';
    theme.piece.border(ctx, piece);
    ctx.restore();
  }

  // ---------- layers ----------
  async function loadAll(theme, crops) {
    const override = ((CONFIG.themes || {})[theme.id] || {}).collageBackground;
    const [images, background] = await Promise.all([
      Promise.all(crops.map(c => G.assets.image(c.photo))),
      override ? G.assets.image(override).catch(() => null) : null,
      G.themes.loadFonts(theme),
    ]);
    return { images, background };
  }

  function drawBackground(ctx, theme, background) {
    if (!background) return theme.collageBackground(ctx, W(), H());
    const s = Math.max(W() / background.naturalWidth, H() / background.naturalHeight);
    const w = background.naturalWidth * s, h = background.naturalHeight * s;
    ctx.drawImage(background, (W() - w) / 2, (H() - h) / 2, w, h);
  }

  function drawTitle(ctx, theme) {
    const fit = (text, font, size, max) => {
      ctx.font = font.replace('%', size);
      const width = ctx.measureText(text).width;
      if (width > max) ctx.font = font.replace('%', Math.floor((size * max) / width));
    };
    const t = theme.title;
    ctx.save();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'alphabetic';
    fit(CONFIG.title, t.font, t.size, W() * 0.84);
    if (t.glow) {
      ctx.save();
      const s = Math.hypot(ctx.getTransform().a, ctx.getTransform().b);
      ctx.shadowColor = t.glow;
      ctx.shadowBlur = 40 * s;
      ctx.fillStyle = t.color;
      ctx.fillText(CONFIG.title, W() / 2, 305);
      ctx.restore();
    }
    ctx.fillStyle = t.color;
    ctx.fillText(CONFIG.title, W() / 2, 305);
    if (CONFIG.subtitle) {
      fit(CONFIG.subtitle, t.subFont, t.subSize, W() * 0.6);
      ctx.fillStyle = t.subColor;
      ctx.fillText(CONFIG.subtitle, W() / 2, 430);
    }
    ctx.restore();
  }

  function draw(ctx, theme, crops, assets) {
    drawBackground(ctx, theme, assets.background);
    crops.forEach(c => drawShadow(ctx, theme, shapes.pieces[c.piece]));
    crops.forEach((c, i) => drawPiece(ctx, theme, shapes.pieces[c.piece], assets.images[i], c));
    theme.decorate(ctx, shapes.pieces);
    drawTitle(ctx, theme);
  }

  async function render(canvas, theme, crops) {
    const assets = await loadAll(theme, crops);
    const ctx = canvas.getContext('2d');
    ctx.setTransform(canvas.width / W(), 0, 0, canvas.height / H(), 0, 0);
    draw(ctx, theme, crops, assets);
  }

  // ---------- reveal ----------
  // Pieces fly in one by one, then decorations and title fade in.
  // Resolves when done; tapping the canvas skips ahead.
  async function reveal(canvas, theme, crops) {
    const assets = await loadAll(theme, crops);
    const box = canvas.getBoundingClientRect();
    const full = canvas.width;
    const scale = G.clamp((box.width * G.dpr()) / W(), 0.2, 0.6); // smaller canvas = smooth animation
    canvas.width = Math.round(W() * scale);
    canvas.height = Math.round(H() * scale);
    const ctx = canvas.getContext('2d');

    const layer = paint => {
      const c = G.canvas(canvas.width, canvas.height);
      const x = c.getContext('2d');
      x.scale(scale, scale);
      paint(x);
      return c;
    };
    const bg = layer(x => drawBackground(x, theme, assets.background));
    const decor = layer(x => theme.decorate(x, shapes.pieces));
    const title = layer(x => drawTitle(x, theme));

    const rand = G.random(7);
    const PAD = 60;
    const sprites = crops.map((c, i) => {
      const p = shapes.pieces[c.piece];
      const s = G.canvas((p.w + PAD * 2) * scale, (p.h + PAD * 2) * scale);
      const x = s.getContext('2d');
      x.scale(scale, scale);
      x.translate(PAD - p.x, PAD - p.y);
      drawShadow(x, theme, p);
      drawPiece(x, theme, p, assets.images[i], c);
      const cx = p.x + p.w / 2, cy = p.y + p.h / 2;
      const angle = Math.atan2(cy - H() / 2, cx - W() / 2) + (rand() - 0.5);
      return { s, cx, cy, w: p.w + PAD * 2, h: p.h + PAD * 2, dx: Math.cos(angle) * 700, dy: Math.sin(angle) * 700, spin: (rand() - 0.5) * 1.4 };
    });

    const START = 600, STAGGER = 430, FLY = 900;
    const decorAt = START + STAGGER * (sprites.length - 1) + FLY;
    const titleAt = decorAt + 300;
    const end = titleAt + 1100;
    let skip = false;
    const onTap = () => { skip = true; };
    canvas.addEventListener('pointerdown', onTap);

    await new Promise(resolve => {
      const began = performance.now();
      const step = now => {
        const t = skip ? end : now - began;
        ctx.setTransform(1, 0, 0, 1, 0, 0);
        ctx.globalAlpha = 1;
        ctx.drawImage(bg, 0, 0);
        sprites.forEach((sp, i) => {
          const k = G.clamp((t - START - i * STAGGER) / FLY);
          if (!k) return;
          const e = G.easeOut(k);
          ctx.save();
          ctx.globalAlpha = G.clamp(k * 2.5);
          ctx.scale(scale, scale);
          ctx.translate(sp.cx + sp.dx * (1 - e), sp.cy + sp.dy * (1 - e));
          ctx.rotate(sp.spin * (1 - e));
          const grow = 1 + 0.5 * (1 - e);
          ctx.scale(grow, grow);
          ctx.drawImage(sp.s, -sp.w / 2, -sp.h / 2, sp.w, sp.h);
          ctx.restore();
        });
        ctx.globalAlpha = G.clamp((t - decorAt) / 600);
        ctx.drawImage(decor, 0, 0);
        const k = G.easeOut(G.clamp((t - titleAt) / 900));
        ctx.globalAlpha = k;
        ctx.drawImage(title, 0, 40 * scale * (1 - k));
        ctx.globalAlpha = 1;
        if (t < end) requestAnimationFrame(step);
        else resolve();
      };
      requestAnimationFrame(step);
    });

    canvas.removeEventListener('pointerdown', onTap);
    canvas.width = full;
    canvas.height = Math.round((full * H()) / W());
  }

  // ---------- saving ----------
  async function toBlob(theme, crops) {
    const canvas = G.canvas(W(), H());
    await render(canvas, theme, crops);
    return new Promise((resolve, reject) => {
      canvas.toBlob(blob => {
        canvas.width = canvas.height = 1; // release memory right away
        if (blob) resolve(blob);
        else reject(new Error('Could not create the image'));
      }, 'image/png');
    });
  }

  const isIOS = () => /iPad|iPhone|iPod/.test(navigator.userAgent) ||
    (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);

  let saverUrl;
  function showSaver(blob) {
    if (saverUrl) URL.revokeObjectURL(saverUrl);
    saverUrl = URL.createObjectURL(blob);
    G.$('saver-image').src = saverUrl;
    G.$('saver').hidden = false;
  }

  async function save(blob) {
    const name = 'happy-anniversary.png';
    if (isIOS()) {
      const file = new File([blob], name, { type: 'image/png' });
      if (navigator.canShare && navigator.canShare({ files: [file] })) {
        try {
          await navigator.share({ files: [file] });
          return;
        } catch (e) {
          if (e.name === 'AbortError') return; // she closed the share sheet
        }
      }
      showSaver(blob);
      return;
    }
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = name;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 30000);
  }

  return {
    init: data => { shapes = data; },
    drawShadow, drawPiece, render, reveal, toBlob, save,
  };
})();
