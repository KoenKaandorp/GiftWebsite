// Builds dist/: one password-encrypted index.html, plus photos, music and fonts
// under random names. Photos, music and background images are encrypted too, so they
// can't be viewed by browsing the public repository.
const fs = require('fs');
const os = require('os');
const path = require('path');
const vm = require('vm');
const crypto = require('crypto');
const readline = require('readline');
const { execFileSync } = require('child_process');

const root = path.join(__dirname, '..');
const dist = path.join(root, 'dist');
const read = rel => fs.readFileSync(path.join(root, rel), 'utf8');
const random = () => crypto.randomBytes(12).toString('hex');
const MIME = { '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.png': 'image/png', '.webp': 'image/webp', '.mp3': 'audio/mpeg', '.m4a': 'audio/mp4' };
const warnings = [];

function ask(question) {
  return new Promise(resolve => {
    const rl = readline.createInterface({ input: process.stdin, output: process.stdout, terminal: true });
    let muted = false;
    rl._writeToOutput = s => { if (!muted) rl.output.write(s); };
    rl.question(question, answer => { rl.close(); process.stdout.write('\n'); resolve(answer); });
    muted = true;
  });
}

async function getPassword() {
  let password = (process.env.STATICRYPT_PASSWORD || '').trim();
  if (!password) {
    if (!process.stdin.isTTY) throw new Error('Set STATICRYPT_PASSWORD or run the build in a terminal.');
    password = (await ask('Password for the site: ')).trim();
    if ((await ask('Same password again:   ')).trim() !== password) throw new Error('The passwords do not match.');
  }
  if (!password) throw new Error('The password is empty.');
  if (password.length < 10) {
    warnings.push('Short password. Anyone can download the encrypted page and guess offline; a few words together is much safer.');
  }
  return password;
}

async function main() {
  const sandbox = { window: {} };
  vm.runInNewContext(read('config.js'), sandbox);
  const config = JSON.parse(JSON.stringify(sandbox.window.CONFIG));
  const password = await getPassword();

  fs.rmSync(dist, { recursive: true, force: true });
  fs.mkdirSync(path.join(dist, 'm'), { recursive: true });
  fs.mkdirSync(path.join(dist, 'f'), { recursive: true });

  // ---------- media ----------
  const key = crypto.randomBytes(32);
  const types = {};
  const done = new Map();
  function media(rel) {
    if (done.has(rel)) return done.get(rel);
    const data = fs.readFileSync(path.join(root, rel));
    const ext = path.extname(rel).toLowerCase();
    if (/\.jpe?g$/.test(ext) && data.subarray(0, 65536).includes('Exif\0\0')) {
      warnings.push(`${rel} still contains EXIF metadata (it may include the location).`);
    }
    const iv = crypto.randomBytes(12);
    const cipher = crypto.createCipheriv('aes-256-gcm', key, iv);
    const out = Buffer.concat([iv, cipher.update(data), cipher.final(), cipher.getAuthTag()]);
    const name = `m/${random()}.bin`;
    fs.writeFileSync(path.join(dist, name), out);
    types[name] = MIME[ext] || 'application/octet-stream';
    done.set(rel, name);
    return name;
  }

  if (!config.photos.length) throw new Error('No photos in config.js. Run `npm run photos`.');
  if (config.photos.some(p => p.includes('placeholder-'))) warnings.push('Placeholder photos are still in the list.');
  if ((config.messages || []).some(m =>/lorem|ut enim|duis aute|sed do/i.test(m.text))) warnings.push('Lorem ipsum messages are still in config.js.');
  config.photos = config.photos.map(media);

  if (config.music) {
    if (fs.existsSync(path.join(root, config.music))) config.music = media(config.music);
    else {
      warnings.push(`No song at ${config.music}: this build has no music.`);
      config.music = '';
    }
  }
  for (const theme of Object.values(config.themes || {})) {
    for (const slot of ['gameBackground', 'collageBackground']) {
      if (theme[slot]) theme[slot] = media(theme[slot]);
    }
  }
  config.mediaKey = key.toString('base64');
  config.mediaTypes = types;

  // ---------- one HTML file ----------
  const fontNames = new Map();
  const fontsCss = read('css/fonts.css').replace(/url\("\.\.\/(fonts\/[^"]+)"\)/g, (_, rel) => {
    if (!fontNames.has(rel)) {
      const name = `f/${random()}${path.extname(rel)}`;
      fs.copyFileSync(path.join(root, rel), path.join(dist, name));
      fontNames.set(rel, name);
    }
    return `url("${fontNames.get(rel)}")`;
  });

  const json = value => JSON.stringify(value).replace(/</g, '\\u003c');
  const inline = code => `<script>\n${code.replace(/<\/script/gi, '<\\/script')}\n</script>`;

  const html = read('index.html')
    .replace('<link rel="stylesheet" href="css/fonts.css">', () => `<style>\n${fontsCss}</style>`)
    .replace('<link rel="stylesheet" href="css/style.css">', () => `<style>\n${read('css/style.css')}</style>`)
    .replace('<script src="config.js"></script>', () =>
      inline(`window.CONFIG = ${json(config)};\nwindow.SHAPES = ${json(JSON.parse(read('shapes.json')))};`))
    .replace(/<script src="([^"]+)"><\/script>/g, (_, src) => inline(read(src)));
  if (/<script src=|<link rel="stylesheet"/.test(html)) throw new Error('Something in index.html was not inlined.');

  // ---------- encrypt ----------
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'gift-'));
  try {
    const font = rel => `data:font/woff2;base64,${fs.readFileSync(path.join(root, rel)).toString('base64')}`;
    const template = read('scripts/password-template.html').replace('/*GIFT_FONTS*/', () =>
      `@font-face { font-family: "Caveat"; font-weight: 700; src: url("${font('fonts/caveat-latin-700-normal.woff2')}"); }\n` +
      `@font-face { font-family: "Patrick Hand"; src: url("${font('fonts/patrick-hand-latin-400-normal.woff2')}"); }`);
    fs.writeFileSync(path.join(tmp, 'template.html'), template);
    fs.writeFileSync(path.join(tmp, 'index.html'), html);

    execFileSync(process.execPath, [
      require.resolve('staticrypt/cli/index.js'),
      path.join(tmp, 'index.html'),
      '-d', dist,
      '-t', path.join(tmp, 'template.html'),
      '--short',
      '--template-title', 'For you ♥',
      '--template-instructions', 'Enter the password, love',
      '--template-placeholder', 'password',
      '--template-button', 'Open ♥',
      '--template-remember', 'Remember me',
      '--template-error', 'Not quite, love. Try again?',
    ], { cwd: root, stdio: 'inherit', env: { ...process.env, STATICRYPT_PASSWORD: password } });
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true }); // the unencrypted page
  }

  const result = fs.existsSync(path.join(dist, 'index.html')) ? fs.readFileSync(path.join(dist, 'index.html'), 'utf8') : '';
  if (!result.includes('staticryptEncryptedMsgUniqueVariableName') || result.includes('mediaKey":')) {
    fs.rmSync(dist, { recursive: true, force: true });
    throw new Error('Encryption failed; dist/ was removed.');
  }

  fs.writeFileSync(path.join(dist, 'robots.txt'), 'User-agent: *\nDisallow: /\n');
  fs.writeFileSync(path.join(dist, '.nojekyll'), '');

  warnings.forEach(w => console.warn('WARNING: ' + w));
  console.log(`\nBuilt dist/ (${config.photos.length} photos). Check it with \`npm run preview\`.`);
}

main().catch(e => {
  console.error('\nBuild failed: ' + e.message);
  process.exit(1);
});
