# دورهمی — Mafia & SPYFALL

Two Persian pass-and-play social-deduction games on one shared phone. Vanilla HTML/CSS/JS,
no build step, no backend, installable as PWAs and playable offline after the first visit.

| Game | Players | Entry point | Implementation |
| --- | --- | --- | --- |
| مافیا (Mafia) | 6–12 | [`mafia/index.html`](mafia/index.html) | single self-contained HTML file |
| اسپایفال (SPYFALL) | 3–12 | [`spyfall/index.html`](spyfall/index.html) | modular ES modules + CSS files |
| Hub / launcher | — | [`index.html`](index.html) | single HTML file |

SPYFALL has its own detailed documentation, QA results and definition-of-done checklist:
[`spyfall/README.md`](spyfall/README.md).

## Structure

```
.
├── index.html                  hub / launcher
├── manifest.webmanifest        hub manifest
├── sw.js                       site service worker (hub + Mafia + SPYFALL shell)
├── .nojekyll                   keeps GitHub Pages from running Jekyll
├── icons/                      hub icons
├── mafia/
│   ├── index.html              complete Mafia game (markup + CSS + JS in one file)
│   ├── manifest.webmanifest
│   └── icons/
├── spyfall/
│   ├── index.html              app shell
│   ├── manifest.webmanifest
│   ├── service-worker.js       app-shell cache, offline fallback, cleanup
│   ├── README.md
│   ├── css/                    tokens, base, components, screens
│   ├── data/word-bank.js       10 categories × 50 words with stable ids
│   ├── icons/                  192 / 512 / maskable / apple-touch
│   └── js/                     app, ui, game-engine, config, random, history, timer, format
├── .github/workflows/deploy.yml
└── tools/                      local verification only (not shipped behaviour)
    ├── browser.mjs             tiny CDP driver, Node 22+, no dependencies
    ├── v3-tests.mjs            44 SPYFALL scenario checks
    ├── v3-drive.mjs            screenshots for every SPYFALL screen
    ├── e2e-mafia.mjs           full Mafia game including a reload
    ├── shots-mafia.mjs         Mafia screenshots
    ├── check-layout.mjs        overflow check at 360–1280
    ├── icons.html              icon masters (Mafia / hub)
    ├── spyfall-icon.html       icon masters (SPYFALL)
    └── make_icons.py           resizes masters into the PWA icon sets
```

## Run locally

SPYFALL uses native ES modules, so it must be served over HTTP; `localhost` is a secure
context, which also satisfies the service worker.

```bash
python -m http.server 8787
# hub:      http://127.0.0.1:8787/
# Mafia:    http://127.0.0.1:8787/mafia/
# SPYFALL:  http://127.0.0.1:8787/spyfall/
```

## Deploy on GitHub Pages

1. Push this repository to `main`.
2. **Settings → Pages → Build and deployment → Source: GitHub Actions.**
3. `.github/workflows/deploy.yml` verifies the static files, uploads the repository as the
   Pages artifact and deploys it. `.nojekyll` is included.
4. Everything is relative-path based, so it works under `https://<user>.github.io/<repo>/`.

Manual alternative: push the folder to a `gh-pages` branch and enable Pages from that branch.

## PWA configuration

- Each app has its own manifest (`start_url ./`, `scope ./`, `display standalone`, `dir rtl`,
  matching theme/background colours, 192 + 512 + maskable icons), so each can be installed
  separately from its own page.
- The site root `sw.js` precaches the hub, Mafia and the SPYFALL shell. SPYFALL additionally
  registers its own `spyfall/service-worker.js` with a `/spyfall/` scope and its own versioned
  cache. Both are safe to coexist; the nested worker takes over inside its scope.
- Bump the cache version in either worker after changing shipped files.
- Icons are regenerated from the masters in `tools/` (headless Chrome → Pillow).

## Mafia (خلاصه)

- 6–8 players → 2 mafia, 9–11 → 3, 12 → 4; doctor and detective always present, rest villagers.
- Night: mafia kill → doctor save (self-save allowed) → detective investigation (private).
- Dawn announces a save anonymously or reveals the victim's role; day has a discussion timer
  (1/2/3 minutes) and a secret sequential vote; ties eliminate nobody.
- Mafia win at parity; villagers win when every mafia is out.
- Single file, all state in `localStorage['mafia.state.v1']` so a refresh resumes the game.

## SPYFALL (خلاصه)

- Users pick player count (3–12), duration (5–10 min) and spy count (1–3, dynamic by player count).
  Category, secret word and spy identities are the only randomised values.
- Agents see category + word; spies see neither and never learn each other's identities.
- 500 words in 10 categories, no repeats within a session; Play Again keeps history,
  New Session clears it.
- Accusation → secret sequential vote → majority eliminates and reveals a role. Agents win when
  all spies are caught. A spy announces the word verbally; any player can then register a correct
  guess with «ثبت برد جاسوس». Wrong spoken guesses have no effect. Timer expiry wins for the spies.
- Privacy: secrets are never persisted, closed cards contain no secret in the DOM, the screen
  is wiped and overlaid when the app goes to the background, and handoffs require an explicit
  continue. This is a local prototype, not tamper-proof.
- Full details: [`spyfall/README.md`](spyfall/README.md).

## Verification

```bash
node tools/v3-tests.mjs      # SPYFALL: 47/47 checks, drives the real UI
node tools/v3-drive.mjs      # screenshots → shots/v3/
node tools/e2e-mafia.mjs     # full Mafia game + reload persistence
node tools/check-layout.mjs  # hub pages: no horizontal overflow
```

Latest SPYFALL run: **47/47 checks passed, zero console errors**, including 3- and 12-player
setups, spy-count rules, role secrecy, no-repeat words, Play Again/New Session, majority and
no-majority votes, multi-spy elimination, correct/incorrect guesses, timer expiry, privacy
overlay, exhausted session, offline load, responsive widths and accessible names.

## Known limitations

- **Single-device only.** No backend and no external services, so online multiplayer is out of
  scope by design.
- **Pass-and-play secrecy is social.** The app hides every card between turns but cannot stop a
  neighbour from looking over a shoulder.
- **SPYFALL session history is in memory.** A refresh ends the session (roles and words are
  never persisted, by design).
- **SPYFALL has no online adjudication.** The spy's guess is spoken; the table presses
  «ثبت برد جاسوس» to register a correct one, so honesty is social.
- **Mafia** keeps its state in `localStorage`; clearing site data resets a game in progress.
- No external fonts or icon libraries; the Persian stack falls back to Tahoma/Arial if Vazir
  is not installed.

## License

MIT.
