// Tiny static server. `npm start` serves the source, `npm run preview` serves dist/.
const http = require('http');
const fs = require('fs');
const path = require('path');
const os = require('os');

const root = path.resolve(__dirname, '..', process.argv[2] || '.');
const port = Number(process.env.PORT) || 8080;
const types = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8', '.json': 'application/json', '.png': 'image/png',
  '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp', '.svg': 'image/svg+xml',
  '.woff2': 'font/woff2', '.mp3': 'audio/mpeg', '.txt': 'text/plain',
};

http.createServer((req, res) => {
  let rel;
  try { rel = decodeURIComponent(req.url.split('?')[0]); } catch { rel = '/'; }
  if (rel.endsWith('/')) rel += 'index.html';
  const file = path.join(root, path.normalize(rel));
  const inside = path.relative(root, file);
  if (inside.startsWith('..') || /(^|[\\/])(\.git|node_modules)([\\/]|$)/.test(inside)) {
    res.writeHead(403); return res.end();
  }
  fs.readFile(file, (err, data) => {
    if (err) { res.writeHead(404); return res.end('Not found'); }
    const type = types[path.extname(file).toLowerCase()] || 'application/octet-stream';
    const headers = { 'Content-Type': type, 'Cache-Control': 'no-store', 'Accept-Ranges': 'bytes' };
    const range = /bytes=(\d+)-(\d*)/.exec(req.headers.range || '');
    if (range) { // Safari needs range requests for audio
      const start = Number(range[1]);
      const end = range[2] ? Math.min(Number(range[2]), data.length - 1) : data.length - 1;
      headers['Content-Range'] = `bytes ${start}-${end}/${data.length}`;
      res.writeHead(206, headers);
      return res.end(data.subarray(start, end + 1));
    }
    res.writeHead(200, headers);
    res.end(data);
  });
}).listen(port, () => {
  console.log(`\nOn this computer:  http://localhost:${port}`);
  for (const list of Object.values(os.networkInterfaces())) {
    for (const a of list) {
      if (a.family === 'IPv4' && !a.internal) console.log(`On your phone:     http://${a.address}:${port}  (same Wi-Fi)`);
    }
  }
  console.log('\nCtrl+C to stop.');
});
