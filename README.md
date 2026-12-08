# Anniversary photo game

## Once

1. Install Node.js (LTS): `winget install OpenJS.NodeJS.LTS`, then open a new terminal.
2. In this folder: `npm install`

If PowerShell says running scripts is disabled, type `npm.cmd` instead of `npm`.

## Try it

`npm start`, then open <http://localhost:8080>. The terminal also shows an address for your phone (same Wi-Fi; allow Node through the Windows firewall if asked). Don't open `index.html` by double-clicking; it needs the server.

## Add photos

1. Put JPG, PNG or WebP files in `photos/` (about 20; no HEIC). Roughly 1500–2500 px on the long side, metadata removed.
2. `npm run photos`

The placeholders drop out of the list as soon as there is one real photo. You can delete them.

## Edit messages and titles

Open `config.js`. Each message is `{ after: 3, text: "..." }`: it appears after that many kept photos (1–12). `\n` makes a new line.

Custom backgrounds: put images in `images/` and set `gameBackground` / `collageBackground` for a theme.

## Change the song

Save it as `music/song.mp3` (or change `music` in `config.js`).

## Shapes

Open <http://localhost:8080/debug.html> to see the 12 pieces in fill order. Edit `scripts/make-shapes.js` (outline, cuts, hearts) and run `npm run shapes`, or edit `shapes.json` directly (running the script overwrites those edits).

## Build and deploy

```
npm run build      # asks for the password, writes dist/
npm run preview    # test the built site at http://localhost:8080
npm run deploy     # pushes dist/ to the gh-pages branch
```

- Set the repo once in `package.json`: `"deployRepo": "owner/name"`.
- The password is never saved. To skip the prompt: `$env:STATICRYPT_PASSWORD = "..."` in PowerShell.
- First deploy only: on GitHub, Settings → Pages → Deploy from a branch → `gh-pages`, `/ (root)`.
- Test the password page on `localhost` or the real `https` link. It does not work over the `http://192.168…` phone address.

## Privacy

- **Never `git push` this folder to a public repo.** It holds your messages and photos in plain form. `npm run deploy` sends only `dist/`.
- In `dist/` the page, photos, music and background images are encrypted. Fonts are not.
- The password is the only lock, so use a few words together rather than a short word or date.
