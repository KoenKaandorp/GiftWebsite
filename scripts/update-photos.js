// Rewrites the photo list in config.js from the photos/ folder.
// Placeholders are left out as soon as there is at least one real photo.
const fs = require('fs');
const path = require('path');

const root = path.join(__dirname, '..');
const all = fs.readdirSync(path.join(root, 'photos'))
  .filter(f => /\.(jpe?g|png|webp)$/i.test(f))
  .sort((a, b) => a.localeCompare(b, undefined, { numeric: true }));
const real = all.filter(f => !f.startsWith('placeholder-'));
const files = real.length ? real : all;

const skipped = fs.readdirSync(path.join(root, 'photos')).filter(f => /\.(heic|heif)$/i.test(f));
if (skipped.length) console.warn(`WARNING: ${skipped.length} HEIC file(s) skipped. Export them as JPG.`);

const configPath = path.join(root, 'config.js');
const config = fs.readFileSync(configPath, 'utf8');
const re = /([ \t]*)\/\/ PHOTOS-START[\s\S]*?\/\/ PHOTOS-END/;
if (!re.test(config)) {
  console.error('config.js is missing the // PHOTOS-START and // PHOTOS-END markers.');
  process.exit(1);
}
const updated = config.replace(re, (_, indent) => [
  `${indent}// PHOTOS-START`,
  ...files.map(f => `${indent}${JSON.stringify('photos/' + f)},`),
  `${indent}// PHOTOS-END`,
].join('\n'));
fs.writeFileSync(configPath, updated);
console.log(`config.js now lists ${files.length} photo(s).`);
if (files.length < 12) console.warn('Note: with fewer than 12 photos, some will appear twice.');
