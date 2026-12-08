// Loads photos, music and background images into memory, so the site keeps working offline.
// In the built site the files are encrypted; CONFIG.mediaKey (only readable after the
// password) unlocks them.
G.assets = (() => {
  const urls = new Map();
  const images = new Map();
  let keyPromise;

  const bytes = b64 => Uint8Array.from(atob(b64), c => c.charCodeAt(0));

  async function decrypt(buffer) {
    keyPromise = keyPromise ||
      crypto.subtle.importKey('raw', bytes(CONFIG.mediaKey), 'AES-GCM', false, ['decrypt']);
    const data = new Uint8Array(buffer);
    return crypto.subtle.decrypt({ name: 'AES-GCM', iv: data.subarray(0, 12) }, await keyPromise, data.subarray(12));
  }

  async function fetchUrl(path) {
    let res;
    try {
      res = await fetch(path);
    } catch (e) {
      if (CONFIG.mediaKey) throw e;
      return path; // opened straight from disk
    }
    if (!res.ok) throw new Error(`${path}: ${res.status}`);
    if (!CONFIG.mediaKey) return URL.createObjectURL(await res.blob());
    const type = (CONFIG.mediaTypes || {})[path] || '';
    return URL.createObjectURL(new Blob([await decrypt(await res.arrayBuffer())], { type }));
  }

  function remember(map, key, make) {
    if (!map.has(key)) {
      const p = make();
      p.catch(() => map.delete(key)); // allow a retry later
      map.set(key, p);
    }
    return map.get(key);
  }

  const url = path => remember(urls, path, () => fetchUrl(path));

  const image = path => remember(images, path, async () => {
    const src = await url(path);
    return new Promise((resolve, reject) => {
      const img = new Image();
      img.onload = () => resolve(img);
      img.onerror = () => reject(new Error(`Could not read ${path}`));
      img.src = src;
    });
  });

  // Fetch everything in the background, three at a time.
  function preload(paths) {
    const queue = [...paths];
    const next = () => {
      const path = queue.shift();
      if (path) url(path).catch(() => {}).then(next);
    };
    next(); next(); next();
  }

  return { url, image, preload };
})();
