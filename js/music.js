// One looping song. Browsers only allow it to start from a tap.
G.music = (() => {
  const audio = new Audio();
  audio.loop = true;
  audio.preload = 'auto';
  let wanted = false;

  const ready = CONFIG.music
    ? G.assets.url(CONFIG.music).then(url => { audio.src = url; }).catch(() => {
      console.warn('No music file found at ' + CONFIG.music);
    })
    : Promise.resolve();

  function play() {
    if (!wanted || !audio.src || !audio.paused || document.hidden) return;
    const p = audio.play();
    if (p) p.catch(() => {}); // retried on the next tap
  }

  // Calls to play() must happen inside a tap, so any later tap retries too.
  document.addEventListener('click', play);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) audio.pause();
    else play();
  });

  return {
    ready,
    start: () => { wanted = true; play(); },
    toggleMute: () => {
      audio.muted = !audio.muted;
      play();
      return audio.muted;
    },
  };
})();
