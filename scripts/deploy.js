// Pushes ONLY the contents of dist/ to the gh-pages branch of the public repo.
// It works in a fresh temporary repository, so the source can't come along, and
// every deploy replaces the branch so old versions don't linger in its history.
//
//   npm run deploy                 (uses "deployRepo" in package.json)
//   npm run deploy -- owner/name
const fs = require('fs');
const os = require('os');
const path = require('path');
const { execFileSync } = require('child_process');

const root = path.join(__dirname, '..');
const dist = path.join(root, 'dist');
const fail = message => { console.error(message); process.exit(1); };

const target = process.argv[2] || process.env.DEPLOY_REPO || require('../package.json').deployRepo;
if (!target) fail('Which repo? Set "deployRepo": "owner/name" in package.json, or run `npm run deploy -- owner/name`.');
const url = /^(https?:|git@|ssh:)/.test(target) || fs.existsSync(target) ? target : `https://github.com/${target}.git`;

const index = path.join(dist, 'index.html');
if (!fs.existsSync(index)) fail('No dist/index.html. Run `npm run build` first.');
if (!fs.readFileSync(index, 'utf8').includes('staticryptEncryptedMsgUniqueVariableName')) {
  fail('dist/index.html is not encrypted. Not deploying.');
}
const allowed = ['index.html', 'robots.txt', '.nojekyll', 'm', 'f'];
const extra = fs.readdirSync(dist).filter(f => !allowed.includes(f));
if (extra.length) fail(`Unexpected files in dist/: ${extra.join(', ')}. Run \`npm run build\` again.`);

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'gift-deploy-'));
const git = (...args) => execFileSync('git', args, { cwd: tmp, stdio: 'inherit' });
try {
  fs.cpSync(dist, tmp, { recursive: true });
  git('init', '--quiet');
  git('checkout', '--quiet', '-b', 'gh-pages');
  git('config', 'core.autocrlf', 'false');
  git('config', 'user.name', 'gift');          // keeps your name and email out of the public repo
  git('config', 'user.email', 'gift@example.invalid');
  git('config', 'commit.gpgsign', 'false');
  git('add', '-A');
  git('commit', '--quiet', '-m', 'Deploy');
  git('push', '--force', url, 'gh-pages');
} catch (e) {
  process.exitCode = 1;
  console.error('\nDeploy failed. Check the repo name and that you are signed in to GitHub.');
} finally {
  fs.rmSync(tmp, { recursive: true, force: true });
}

if (!process.exitCode) {
  const match = url.match(/github\.com[/:]([^/]+)\/([^/]+?)(\.git)?$/);
  console.log('\nDeployed.');
  if (match) {
    console.log(`Link: https://${match[1].toLowerCase()}.github.io/${match[2]}/  (can take a minute or two)`);
    console.log('First time only: repo Settings > Pages > Deploy from a branch > gh-pages, / (root).');
  }
}
