// One photo at a time: the shape drifts, a tap stamps it, the cut-out lifts off.
// A crop is { photo, piece, x, y, scale }: x/y are source-image pixels of the piece's
// bounding box, scale is source pixels per collage unit.
G.game = (() => {
  const SIZE = 0.52; // shape size relative to the photo's shorter side

  let canvas, ctx, stage, onState;
  let img, photo, piece, index;
  let state = 'idle'; // idle | drift | result
  let crop, wave, shownAt, stampedAt, frame;
  let view = { w: 0, h: 0 };

  const setState = s => { state = s; onState(s); };

  function resize() {
    const r = stage.getBoundingClientRect();
    if (!r.width) return;
    const d = G.dpr();
    view = { w: r.width, h: r.height };
    canvas.width = Math.round(r.width * d);
    canvas.height = Math.round(r.height * d);
  }

  function photoRect() {
    const pad = 10;
    const s = Math.min((view.w - pad * 2) / img.naturalWidth, (view.h - pad * 2) / img.naturalHeight);
    const w = img.naturalWidth * s, h = img.naturalHeight * s;
    return { x: (view.w - w) / 2, y: (view.h - h) / 2, w, h, s };
  }

  function newWave() {
    const r = () => Math.random() * Math.PI * 2;
    wave = { a: r(), b: r(), c: r(), d: r() };
  }

  // Smooth Lissajous drift, always inside the photo.
  function driftTo(now) {
    const t = (now - shownAt) / 1000;
    const mix = (p1, p2, T1, T2) =>
      0.5 + 0.5 * (0.8 * Math.sin((t * 2 * Math.PI) / T1 + p1) + 0.2 * Math.sin((t * 2 * Math.PI) / T2 + p2));
    crop.x = (img.naturalWidth - piece.w * crop.scale) * mix(wave.a, wave.b, 8.6, 3.7);
    crop.y = (img.naturalHeight - piece.h * crop.scale) * mix(wave.c, wave.d, 11.9, 4.9);
  }

  // Collage coordinates -> screen coordinates for the shape lying on the photo.
  function shapeMatrix(rect, grow = 1) {
    const k = crop.scale * rect.s;
    const cx = piece.x + piece.w / 2, cy = piece.y + piece.h / 2;
    const sx = rect.x + (crop.x + (piece.w * crop.scale) / 2) * rect.s;
    const sy = rect.y + (crop.y + (piece.h * crop.scale) / 2) * rect.s;
    return new DOMMatrix([k * grow, 0, 0, k * grow, sx - cx * k * grow, sy - cy * k * grow]);
  }

  function drawPhoto(rect) {
    const theme = G.themes.current();
    ctx.save();
    ctx.shadowColor = 'rgba(0,0,0,.28)';
    ctx.shadowBlur = 18 * G.dpr();
    ctx.shadowOffsetY = 6 * G.dpr();
    ctx.fillStyle = theme.frame;
    ctx.fillRect(rect.x - 6, rect.y - 6, rect.w + 12, rect.h + 12);
    ctx.restore();
    ctx.drawImage(img, rect.x, rect.y, rect.w, rect.h);
  }

  function dim(rect, matrix, alpha) {
    const hole = new Path2D();
    hole.rect(rect.x, rect.y, rect.w, rect.h);
    if (matrix) hole.addPath(piece.path, matrix);
    ctx.fillStyle = `rgba(20,12,8,${alpha})`;
    ctx.fill(hole, 'evenodd');
  }

  function draw(now) {
    frame = requestAnimationFrame(draw);
    if (!img || !view.w) return;
    const d = G.dpr();
    ctx.setTransform(d, 0, 0, d, 0, 0);
    ctx.clearRect(0, 0, view.w, view.h);
    const rect = photoRect();
    drawPhoto(rect);

    if (state === 'drift') {
      driftTo(now);
      const m = shapeMatrix(rect);
      dim(rect, m, 0.42);
      const outline = new Path2D();
      outline.addPath(piece.path, m);
      ctx.lineJoin = 'round';
      ctx.strokeStyle = '#fff';
      ctx.lineWidth = 3.5;
      ctx.stroke(outline);
      ctx.strokeStyle = G.themes.current().vars['--accent'];
      ctx.lineWidth = 1.5;
      ctx.setLineDash([7, 7]);
      ctx.lineDashOffset = -now / 60;
      ctx.stroke(outline);
      ctx.setLineDash([]);
      return;
    }

    if (state === 'result') {
      const since = now - stampedAt;
      const press = G.clamp(since / 170);
      const lift = G.clamp((since - 230) / 520);
      dim(rect, lift > 0 ? null : shapeMatrix(rect), 0.42 + 0.3 * lift);

      // from the spot on the photo to large and centred
      const from = shapeMatrix(rect, 1 + 0.12 * (1 - G.easeOut(press)));
      const k = Math.min((view.w * 0.86) / piece.w, (view.h * 0.82) / piece.h);
      const to = [k, 0, 0, k, view.w / 2 - (piece.x + piece.w / 2) * k, view.h / 2 - (piece.y + piece.h / 2) * k];
      const e = lift > 0 ? G.easeBack(lift) : 0;
      const m = [from.a, from.b, from.c, from.d, from.e, from.f].map((v, i) => v + (to[i] - v) * e);
      ctx.save();
      ctx.transform(...m);
      G.collage.drawShadow(ctx, G.themes.current(), piece);
      G.collage.drawPiece(ctx, G.themes.current(), piece, img, crop);
      ctx.restore();

      if (since > 170 && since < 420) { // little flash
        ctx.fillStyle = `rgba(255,255,255,${0.55 * (1 - (since - 170) / 250)})`;
        ctx.fillRect(rect.x, rect.y, rect.w, rect.h);
      }
    }
  }

  function drift() {
    newWave();
    shownAt = performance.now();
    driftTo(shownAt);
    setState('drift');
  }

  async function show(photoPath, pieceData, pieceIndex) {
    setState('idle');
    img = null;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    const loaded = await G.assets.image(photoPath);
    photo = photoPath;
    piece = pieceData;
    index = pieceIndex;
    img = loaded;
    const scale = (SIZE * Math.min(img.naturalWidth, img.naturalHeight)) / Math.max(piece.w, piece.h);
    crop = { photo, piece: index, scale, x: 0, y: 0 };
    resize();
    drift();
  }

  function stamp() {
    // the short delay stops a double tap from stamping the next photo by accident
    if (state !== 'drift' || performance.now() - shownAt < 350) return;
    driftTo(performance.now());
    stampedAt = performance.now();
    if (navigator.vibrate) navigator.vibrate(18);
    setState('result');
  }

  function init(opts) {
    canvas = opts.canvas;
    stage = opts.stage;
    onState = opts.onState;
    ctx = canvas.getContext('2d');
    canvas.addEventListener('pointerdown', e => {
      if (e.button) return;
      e.preventDefault();
      stamp();
    });
    new ResizeObserver(resize).observe(stage);
  }

  return {
    init,
    show,
    stamp,
    retry: () => { if (state === 'result') drift(); },
    crop: () => (state === 'result' ? { ...crop } : null),
    start: () => { cancelAnimationFrame(frame); resize(); frame = requestAnimationFrame(draw); },
    stop: () => { cancelAnimationFrame(frame); state = 'idle'; },
  };
})();
