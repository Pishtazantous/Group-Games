# دورهمی — Mafia & Spyfall

Two pass-and-play social-deduction games for a single phone, fully in Persian (RTL).
Vanilla HTML/CSS/JS, no build step, no dependencies, no backend, installable as a PWA and
playable offline after the first visit.

| Game | Players | Entry point |
| --- | --- | --- |
| مافیا (Mafia) | 6–12 | [`mafia/index.html`](mafia/index.html) |
| جاسوس (Spyfall) | 3–12 | [`spyfall/index.html`](spyfall/index.html) |
| Hub / launcher | — | [`index.html`](index.html) |

## What is in here

```
.
├── index.html                  hub: game picker, install instructions
├── manifest.webmanifest        hub manifest
├── sw.js                       one service worker for the whole site (scope ./)
├── .nojekyll                   keeps GitHub Pages from running Jekyll
├── icons/                      hub icons (192, 512, maskable, apple-touch)
├── mafia/
│   ├── index.html              complete game: markup + CSS + JS in one file
│   ├── manifest.webmanifest
│   └── icons/
├── spyfall/
│   ├── index.html              complete game: markup + CSS + JS in one file
│   ├── manifest.webmanifest
│   └── icons/
├── .github/workflows/deploy.yml
└── tools/                      local verification only (not shipped behaviour)
    ├── icons.html              SVG icon masters, rendered with headless Chrome
    ├── make_icons.py           resizes masters into the PWA icon set
    ├── browser.mjs             tiny CDP driver (Node 22+, no dependencies)
    ├── check-data.mjs          asserts 10 categories × 50 unique words
    ├── check-pwa.mjs           offline + service-worker assertions
    ├── check-layout.mjs        overflow check at 390 / 768 / 1280
    ├── check-spyfall-flow.mjs  reveal → accuse → guess → end, no console errors
    ├── e2e-mafia.mjs           full Mafia game, including a reload
    ├── shots-mafia.mjs         screenshots for Mafia
    └── shots-spyfall.mjs       screenshots + flow walk-through for Spyfall
```

## Run locally

Service workers need a secure context; `localhost` counts.

```bash
python -m http.server 8787
# open http://127.0.0.1:8787/
```

Opening `index.html` via `file://` still plays both games, but the service worker and the
install prompt will not be available (browser restriction).

## Deploy on GitHub Pages

### Option A — GitHub Actions (recommended)

1. Create a repository and push this folder to `main`.
2. **Settings → Pages → Build and deployment → Source: GitHub Actions.**
3. Push to `main`. `.github/workflows/deploy.yml` verifies the static files, uploads the whole
   repository as the Pages artifact and deploys it.
4. The site lands at `https://<user>.github.io/<repo>/`. All asset paths in the pages are
   relative, so the subpath works without changes.

### Option B — manual deployment

```bash
git subtree push --prefix . origin gh-pages
```

or copy the folder to a `gh-pages` branch and enable Pages from that branch. Keep `.nojekyll`
in the published root.

### After deploying

Open the site once on each device. The service worker precaches the hub, both games, all three
manifests and the icon set, so later visits work offline. Bump `VERSION` in `sw.js` whenever
you change shipped files, otherwise devices keep the old cache.

## PWA configuration

- Each game has its own manifest (`start_url: "./"`, `scope: "./"`, `display: standalone`,
  `dir: rtl`, `lang: fa`, theme/background colours matching the game) so it can be installed
  as its own app.
- One service worker at the site root is registered from the hub and from both games:
  `register('../sw.js', { scope: '../' })`. The scope stays inside the worker's directory, so
  no `Service-Worker-Allowed` header is needed.
- Navigations are network-first with a cached fallback per game; other GET requests are
  cache-first with a background refresh.
- Icons: 192×192 and 512×512 `any`, plus a 512×512 `maskable` with the artwork inside the
  safe zone.

### Regenerating icons

```bash
# masters are rendered from tools/icons.html with headless Chrome; see commands in git history
python tools/make_icons.py
```

## Game rules as implemented

### Mafia

- 6–8 players → 2 mafia, 9–11 → 3, 12 → 4. Doctor and detective are always present, the rest
  are villagers.
- **Night order:** mafia choose a victim → doctor saves one player (self-save allowed) →
  detective investigates one player privately. Dead special roles are skipped.
- **Dawn:** a save is announced anonymously ("nobody died"); a kill reveals the victim's role.
- **Day:** discussion timer (1/2/3 minutes), then every living player votes secretly in turn.
  The most-voted player is eliminated; a tie eliminates nobody.
- **Win:** mafia win when their count is greater than or equal to the remaining players;
  villagers win when every mafia is out.

### Spyfall

- One spy, the rest are agents who see the secret **word** and its **category**.
- Ten categories with **50 words each** (places, food, objects, jobs, animals, sports,
  countries, cities, clothes, vehicles). Players pick any combination in setup; each round draws
  one category from that selection and one word from it.
- The word list is never shown on the shared play screen. It appears only inside the spy's private
  guess screen (behind a hand-off), where the 50 words of the round's category are searchable.
- The play screen is deliberately minimal: a large timer, a pause control, the accusation and
  private-action buttons, and an end link. No chat log, no turn tracker, no location grid.
- Timer 4/6/8/10 minutes, default 8 (the usual length for the tabletop game). Accusations pause
  the clock; the clock resumes after the vote.
- Optional **spy hint**: the spy's card shows only the category name («غذاها»), never the word.
- **Accusation:** pick a suspect, every player votes yes/no in turn. A majority reveals the
  suspect. If it is the spy, agents win; if not, 60 seconds are removed and play continues.
- **Private action:** the spy guesses the word from the round's category list. A correct guess wins
  immediately; a wrong guess loses. Guarded by a hand-off screen and a confirmation.
- **Timeout:** if the clock reaches zero, the spy wins.

## State and privacy

- State is persisted in `localStorage` under `mafia.state.v1` and `spyfall.state.v1`; a refresh
  or an accidental tab close resumes the same screen. Timers store an absolute `endsAt`, so
  they keep running across reloads.
- Role cards are only rendered when revealed, so a screen reader cannot read a hidden role, and
  there is no back navigation into a previous player's reveal.
- Everything is client-side. No requests are made after the first load except fetching the
  page itself.

## Known limitations (by design)

- **No online multiplayer.** There is no backend and no external API, so true remote play is
  impossible. The closest feasible mode is the implemented pass-and-play on one device.
- **Single-file delivery has a hard limit.** All markup, CSS and game logic live inside each
  game's `index.html`, but a browser will not install a PWA from a `data:` manifest or register
  a `blob:` service worker. The three small companion files (`manifest.webmanifest`, `sw.js`,
  icons) are therefore required for installability and offline play. Without them the game
  still runs, just not offline or installable.
- **Pass-and-play secrecy is social.** The app hides every card between turns, but it cannot
  stop a neighbour from looking at the screen. Night hand-off screens ask everyone to close
  their eyes.
- **Spyfall offers one category per round.** The word list in the guess screen is the round's
  category (50 words), not all 500, so the spy cannot browse every category at once.
- The advanced **Sheriff / Joker** variants described in some Persian rules articles are not
  implemented. The game follows the base rules: one spy, a majority accusation, and the spy's
  one-shot word guess.

## Accessibility

- Every screen is reachable by keyboard; focus moves to the new screen on navigation and is
  restored to the pressed control when the same screen re-renders.
- Real `<button>`/`<form>`/`<dialog>` elements, visible focus rings, 44–52 px touch targets,
  ARIA labels on icon-only controls, `aria-pressed` on selections, `aria-expanded` on role
  cards, live regions for screen changes and toasts.
- Contrast: body text on the dark grounds is above 7:1; muted text stays above 4.5:1.
- `prefers-reduced-motion` removes entrance and card animations.
- The layout uses `env(safe-area-inset-bottom)` and does not disable pinch-zoom.

## Verification tools

The `tools/` scripts are development aids, not part of the games. They need Node 22+ and a
Chrome/Edge binary (override with `CHROME=/path/to/chrome`).

```bash
node tools/shots-mafia.mjs      # walks a full Mafia round, writes shots/*.png
node tools/shots-spyfall.mjs    # walks reveal → play → accusation → guess → end
```

Both fail loudly on missing controls and print any console errors.

## License

MIT — do whatever you want with it, attribution appreciated.
