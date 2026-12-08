// Screen flow, photo pool, message cards, style switcher.
(async () => {
  const $ = G.$;
  const screens = ['start', 'game', 'message', 'end'];
  const show = name => screens.forEach(s => { $(s).hidden = s !== name; });

  $('start-title').textContent = CONFIG.title;
  $('start-subtitle').textContent = CONFIG.subtitle || '';

  // ---------- style switcher ----------
  let saved;
  try { saved = localStorage.getItem('gift-theme'); } catch (e) { /* private mode */ }
  G.themes.apply(saved || CONFIG.defaultTheme);

  function buildPicker(holder, after) {
    G.themes.list.forEach(theme => {
      const b = document.createElement('button');
      b.type = 'button';
      b.dataset.id = theme.id;
      const dot = document.createElement('span');
      dot.className = 'swatch';
      dot.style.background = theme.swatch;
      b.append(dot, theme.name);
      b.addEventListener('click', () => {
        G.themes.apply(theme.id);
        try { localStorage.setItem('gift-theme', theme.id); } catch (e) { /* ignore */ }
        markPickers();
        if (after) after();
      });
      holder.appendChild(b);
    });
  }
  function markPickers() {
    document.querySelectorAll('.theme-row button').forEach(b => {
      b.setAttribute('aria-pressed', b.dataset.id === G.themes.current().id);
    });
  }
  const menu = $('theme-menu');
  const toggleMenu = open => {
    menu.hidden = !open;
    $('theme-button').setAttribute('aria-expanded', open);
  };
  buildPicker(menu, () => { toggleMenu(false); if (!$('end').hidden && finished) refreshEnd(); });
  buildPicker($('end-themes'), () => refreshEnd());
  markPickers();
  $('theme-button').addEventListener('click', () => toggleMenu(menu.hidden));
  document.addEventListener('pointerdown', e => {
    if (!menu.hidden && !menu.contains(e.target) && !$('theme-button').contains(e.target)) {
      toggleMenu(false);
      e.stopPropagation(); // closing the menu must not stamp
      e.preventDefault();
    }
  }, true);

  $('mute').addEventListener('click', () => {
    $('mute').setAttribute('aria-pressed', G.music.toggleMute());
  });

  // ---------- loading ----------
  let shapes;
  try {
    shapes = await G.loadShapes();
  } catch (e) {
    $('start-button').textContent = 'Please reload';
    $('start-button').disabled = false;
    $('start-button').onclick = () => location.reload();
    return;
  }
  G.collage.init(shapes);
  const TOTAL = shapes.pieces.length;

  // ---------- photo pool ----------
  let queue = G.shuffle(CONFIG.photos);
  let skipped = [];
  const broken = new Set();
  const kept = [];
  let current = null;

  function takePhoto() {
    if (!queue.length) {
      queue = G.shuffle(skipped);
      skipped = [];
      // fewer than 12 photos in total: reuse them
      if (!queue.length) queue = G.shuffle(CONFIG.photos.filter(p => !broken.has(p)));
      if (queue.length > 1 && queue[0] === current) queue.push(queue.shift());
    }
    return queue.shift();
  }

  async function nextPhoto() {
    current = takePhoto();
    if (!current) {
      $('hint').textContent = 'No photos found';
      $('controls').dataset.state = 'drift';
      return;
    }
    const wanted = current;
    try {
      await G.game.show(wanted, shapes.pieces[kept.length], kept.length);
    } catch (e) {
      console.warn(e);
      // offline hiccup or a broken file: move on, and give up on it after that
      broken.add(wanted);
      if (broken.size < CONFIG.photos.length) {
        skipped = skipped.filter(p => !broken.has(p));
        await nextPhoto();
      }
    }
  }

  G.game.init({
    canvas: $('play'),
    stage: $('stage'),
    onState: state => { $('controls').dataset.state = state; },
  });

  $('retry').addEventListener('click', () => G.game.retry());
  $('skip').addEventListener('click', () => {
    if ($('controls').dataset.state === 'idle') return;
    skipped.push(current);
    nextPhoto();
  });
  $('keep').addEventListener('click', () => {
    const crop = G.game.crop();
    if (!crop || kept.length >= TOTAL) return;
    kept.push(crop);
    G.game.stop();
    const cards = (CONFIG.messages || []).filter(m => m.after === kept.length);
    showMessages(cards, () => {
      if (kept.length >= TOTAL) return startReveal();
      show('game');
      G.game.start();
      nextPhoto();
    });
  });

  document.addEventListener('keydown', e => {
    if ($('game').hidden || (e.key !== ' ' && e.key !== 'Enter') || e.target.tagName === 'BUTTON') return;
    e.preventDefault();
    G.game.stamp();
  });

  // ---------- message cards ----------
  let dismiss = null;
  function showMessages(cards, done) {
    if (!cards.length) return done();
    const [card, ...rest] = cards;
    $('message-text').textContent = card.text;
    show('message');
    $('message').style.animation = 'none';
    void $('message').offsetWidth;
    $('message').style.animation = '';
    const openedAt = performance.now();
    dismiss = () => {
      if (performance.now() - openedAt < 700) return; // avoid skipping it by accident
      dismiss = null;
      showMessages(rest, done);
    };
  }
  $('message').addEventListener('click', () => dismiss && dismiss());
  document.addEventListener('keydown', e => {
    if (!$('message').hidden && (e.key === ' ' || e.key === 'Enter') && dismiss) {
      e.preventDefault();
      dismiss();
    }
  });

  // ---------- reveal and end screen ----------
  let finished = false;
  let png = null; // { id, promise }
  let renderRun = 0;

  // Prepare the PNG ahead of time: iOS only allows sharing right after a tap.
  function preparePng() {
    const theme = G.themes.current();
    if (!png || png.id !== theme.id) {
      const promise = G.collage.toBlob(theme, kept);
      png = { id: theme.id, promise };
      promise.catch(() => { png = null; });
    }
    return png.promise;
  }

  async function refreshEnd() {
    if (!finished) return;
    const run = ++renderRun;
    const buffer = G.canvas($('collage').width, $('collage').height);
    await G.collage.render(buffer, G.themes.current(), kept);
    if (run !== renderRun) return; // she picked another style meanwhile
    $('collage').getContext('2d').setTransform(1, 0, 0, 1, 0, 0);
    $('collage').getContext('2d').drawImage(buffer, 0, 0);
    buffer.width = buffer.height = 1;
    preparePng().catch(() => {});
  }

  async function startReveal() {
    show('end');
    toggleMenu(false);
    $('theme-button').hidden = true; // the end screen has its own picker
    $('end-controls').classList.add('waiting');
    try {
      await G.collage.reveal($('collage'), G.themes.current(), kept);
    } catch (e) {
      console.warn(e);
    }
    finished = true;
    markPickers();
    await refreshEnd().catch(e => console.warn(e));
    $('end-controls').classList.remove('waiting');
  }

  $('download').addEventListener('click', async () => {
    const button = $('download');
    button.disabled = true;
    button.textContent = 'Preparing…';
    try {
      await G.collage.save(await preparePng());
      button.textContent = 'Download';
    } catch (e) {
      console.warn(e);
      button.textContent = 'Try again';
    }
    button.disabled = false;
  });
  $('saver-close').addEventListener('click', () => { $('saver').hidden = true; });

  // ---------- start ----------
  const overrides = Object.values(CONFIG.themes || {})
    .flatMap(t => [t.gameBackground, t.collageBackground])
    .filter(Boolean);
  G.assets.preload([...overrides, ...CONFIG.photos]);

  const timeout = ms => new Promise(r => setTimeout(r, ms));
  await Promise.race([
    Promise.all([G.music.ready, ...G.themes.list.map(G.themes.loadFonts)]),
    timeout(8000),
  ]);
  const startButton = $('start-button');
  startButton.textContent = CONFIG.startLabel || 'Tap to start';
  startButton.disabled = false;
  $('start').addEventListener('click', () => {
    if (startButton.disabled || $('start').hidden) return;
    G.music.start();
    show('game');
    G.game.start();
    nextPhoto();
  });
})();
