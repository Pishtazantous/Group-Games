# IMPLEMENTATION_AUDIT — Unified Persian Party Games Platform

Date: 2026-12-11 · Repository: `Group Games` · Commit at audit start: `8cf28b7`

## 1. Summary

The repository already contains two complete, working Persian party games and a launcher:
**Mafia** (single self-contained HTML file) and **Spyfall/Spy** (modular ES-module PWA).
There is **no Pantomime implementation**.

The two existing games are functionally sound and heavily tested, but they use two different
visual systems (Mafia: dark amber detective theme; Spy: light paper/emerald theme; hub: warm
dark editorial). The task is to turn them into one coherent, dark, dimensional product with a
shared shell, redesign the Mafia and Spy presentation without rewriting their engines, and build
Pantomime from scratch.

This document is the audit + the implementation decisions taken on top of it.

## 2. Application architecture (before)

| Area | Finding |
|---|---|
| Entry points | `/index.html` hub, `/mafia/index.html`, `/spyfall/index.html` |
| Stack | HTML5, CSS3, vanilla JS. Mafia: one inline IIFE. Spy: native ES modules. No frameworks, no dependencies. |
| Navigation | Separate pages linked from the hub. Spy has its own screen-state controller; Mafia renders screens from one state object. No hash routing, no shared shell. |
| Shared code | Nothing besides duplicated button/panel styles between the hub and Mafia. |
| Build | None. Static files only. |
| Deployment | GitHub Actions → Pages artifact; `.nojekyll`; all paths relative; root service worker + nested Spy service worker. |

## 3. Mafia — existing implementation

| Area | Status | Notes |
|---|---|---|
| Game engine (roles, night actions, win checks) | **Already implemented** | Inline in `mafia/index.html`: `ROLES`, `roleDeck`, `beginNight`, `resolveNight`, `viewNight`, `viewDawn`, `beginVote`, `checkWin`, `endGame`. Logic must not be rewritten. |
| Configuration | **Already implemented** | Player count 6–12, per-player names, discussion length 60/120/180 s, automatic role distribution. |
| Screens | **Already implemented** | `setup`, `reveal` (card, hand-off, secrecy), `night` (mafia/doctor/detective), `dawn`, `day` (timer), `vote` (secret sequential votes + tally), `end` (winner + roster). |
| Persistence | **Already implemented** | `localStorage['mafia.state.v1']` persists the whole game so refresh resumes; sound preference in `mafia.sound`. |
| Shared components | **Implemented but isolated** | Own tokens/components inside the single file. |
| UI design | **Implemented, to be redesigned** | Dark amber "detective parlour" system; no relationship to the hub or Spy. |
| Accessibility | **Implemented** | Focus management, ARIA on cards/selections, 44 px targets, reduced motion, contrast audited previously. |
| PWA | **Already implemented** | Own manifest + icons, registered root SW with `scope '../'`. |
| Automated tests | **Already implemented** | `tools/e2e-mafia.mjs` plays a full game + reload persistence. |

**Decision:** keep `mafia/index.html`'s markup generator and game engine untouched. The redesign is
a presentation-layer theme (`mafia/theme-v2.css`) loaded after the game's own style block, mapping
the existing CSS tokens onto the new platform tokens and adding dimensional surfaces, 3-D cards and
the new chrome. Only non-logic markup (a back-to-hub link) may be added.

## 4. Spy — existing implementation

| Area | Status | Notes |
|---|---|---|
| Game engine | **Already implemented** | `spyfall/js/game-engine.js` (roles, turns, votes, elimination, results), `game-config.js` (3–12 players, 5–10 min, 1–3 spies by table), `word-history.js` (session Set, no-repeat draw), `timer.js` (timestamp-based countdown with pause), `random-engine.js` (crypto + Fisher–Yates). |
| Controller/state | **Already implemented** | `spyfall/js/app.js` — one state object, screen transitions, handoff, privacy overlay, PWA registration. |
| UI templates | **Already implemented, to be redesigned** | `spyfall/js/ui.js` returns pure HTML; CSS in `spyfall/css/*`. |
| Data | **Implemented — differs from the new brief** | `spyfall/data/word-bank.js` contains **16 categories × 50 words = 800 items** (the previous request explicitly expanded it to 16). The new brief asks for "10 categories × 50 questions = 500". |
| Discovery: category/question model | **Implemented** | Each round randomly picks a category and a secret word; agents see both, spies see neither; word history prevents repeats. |
| Player identification | **Implemented as numbered players** (no names) | The new brief lists "player names, where supported"; the existing game deliberately uses numbers only (earlier requirement). No change without approval. |
| Spy guess | **Already implemented (verbal)** | Dedicated guess screen was removed in the previous iteration; the spy announces verbally and the table presses «ثبت برد جاسوس». |
| Privacy | **Already implemented** | Secrets only in memory, hidden card content not in DOM, privacy overlay on `visibilitychange`, handoff screens. |
| PWA | **Already implemented** | Own manifest, icons, `service-worker.js` (versioned cache). |
| Automated tests | **Already implemented** | `tools/v3-tests.mjs` — 49 checks; `tools/v3-drive.mjs` screenshots. |

**Decision:** keep every engine/data/controller module unchanged. Redesign = new dark
tokens/components/screens CSS + small presentation-only markup adjustments in `ui.js`.
Data conflict: the brief's "10 question categories × 50" is a **regression** against the current
800-word bank requested one iteration earlier. To satisfy "preserve existing data" and "do not
remove functionality", the audit keeps **16 categories × 50 = 800 prompts** and reports the
superset. A separate note in the final report flags the mismatch explicitly.

## 5. Pantomime — existing implementation

None. No files, no data, no logic. Must be built from scratch: configuration, teams, player
rotation, secret words, charades timer, correct/skip scoring, round progression, results, restart.

## 6. UI / UX (before)

- Three unrelated visual systems; no shared header, cards or buttons.
- Hub uses a warm paper/dark editorial style; Spy is light cream/emerald; Mafia is dark amber.
- No installation guidance on the hub (install button exists but no per-platform help).
- No application settings screen; sound is per game.
- No hash routing or browser-back handling.
- Card depth is minimal; no 3-D/dimensional language; no glass surfaces or layered lighting.

## 7. Data inventory

| Dataset | File | Size | Status |
|---|---|---|---|
| Mafia roles/rules copy | inline in `mafia/index.html` | 4 roles | complete |
| Spy word bank | `spyfall/data/word-bank.js` | 16 × 50 = 800 | complete, no duplicate values, stable ids |
| Spy rules copy | `spyfall/js/ui.js` | 8 sections | complete |
| Pantomime words | — | 0 | **missing — must be created** |

## 8. Persistence inventory

| Key | Owner | Content | Concern |
|---|---|---|---|
| `mafia.state.v1` | Mafia | full game state incl. roles | acceptable (resume feature); roles are local-only |
| `mafia.sound` | Mafia | boolean | fine |
| `spyfall.state.v2` | Spy | full game state incl. roles/word | **previously agreed to be memory-only**; current Spy does not use it, legacy key remains harmless |
| `spyfall.*` sound/theme | Spy | preferences | fine; do not persist secrets |
| (planned) `dourhami.settings.v1` | Platform | sound/motion/help flags | new |
| (planned) `pantomime.config.v1` | Pantomime | last configuration only | new, no secrets |

## 9. PWA inventory

- Root `manifest.webmanifest` + root icons (192/512/maskable/apple-touch).
- Root `sw.js` caches hub, Mafia (all inline assets), Spy shell (HTML/CSS/JS/data) and icons; network-first navigation with cached fallback; versioned cache.
- `mafia/manifest.webmanifest`, `spyfall/manifest.webmanifest`, nested `spyfall/service-worker.js`.
- GitHub Actions deploy workflow verified statically; relative paths only.
- **Missing:** Pantomime assets in caches, unified hub design/icons, install instructions UI.

## 10. Deployment compatibility

All paths are relative; no absolute `/` references in shipped code except service-worker scope
computation from `self.location` (correct). Static-first architecture is retained. No server-side
features are needed for the redesign or Pantomime.

## 11. Implementation plan and decisions

1. **Phase 1 — audit** (this file).
2. **Phase 2 — platform**: new dark 3-D design system (`css/platform.css`) + new hub SPA with hash
   routes for Home, Settings, Help; three dimensional game cards; install guidance; three-language
   (well, Persian-only) content.
3. **Phase 3 — Mafia redesign**: `mafia/theme-v2.css` presentation overlay over the untouched
   engine; verify the full flow with the existing e2e harness.
4. **Phase 4 — Spy redesign**: new dark tokens/screens CSS for the unchanged Spy modules; keep
   every `data-action`/selector so the 49-check suite still drives the real app; verify and
   screenshot.
5. **Phase 5 — Pantomime**: new module + data + engine + UI:
   - `pantomime/index.html`, `pantomime/css/pantomime.css`, `pantomime/js/{data,engine,timer,ui,app}.js`
   - 10 categories, 20 words each (200 total), each word with id/category/difficulty;
   - teams 2–4, editable names, player names, duration 30/45/60/90 s, rounds 1–5, difficulty
     filter, category filter, skip limit, +1 per correct / −1 optional penalty for skips;
   - timestamp-based timer, one-shot scoring guard, fair rotation, round winner, restart.
6. **Phase 6 — PWA**: root manifest/branding icons, root SW precache for the new shell + all three
   games, per-game manifests updated to the new theme, installation guide.
7. **Phase 7 — QA**: existing Mafia e2e + Spy 49 checks (must stay green), new Pantomime e2e,
   hub routing/settings/back-navigation checks, PWA offline, responsive at 360/390/768/1024/1440,
   screenshots; final report.

## 12. Assumptions recorded (not blocking)

- The brief's "10 × 50 question bank" conflicts with the already-delivered 16 × 50 word bank;
  existing data is preserved (the 16-category bank is a superset of the requested target) and this
  is reported.
- Spy keeps numbered players rather than names, because that was an explicit earlier requirement
  and the new brief only asks for names "where supported".
- Pantomime word/phrase bank will be authored in Persian at a family-friendly level; counts are
  documented and validated (ids, categories, difficulties, no duplicates).
- "Unified application" means one product shell/design language and one hub, implemented as a
  static multi-page PWA (hash-routed hub + game documents) rather than merging the two existing
  engines into one risky bundle; this preserves working game logic as instructed.
- No image-generation tool is available in this environment, so no generated visual comp exists;
  the 3-D look is authored in CSS and verified from real screenshots (no 1:1 target claim).

## 13. Implementation addendum (post-audit, completed)

The audit above was written before implementation. Final facts:

| Planned | Shipped |
|---|---|
| Unified dark hub with hash routes, settings, help/install guide | `index.html` + `js/hub.js` + `css/platform.css`; routes `#/`, `#/settings`, `#/help`; install guidance for Android/desktop/iOS |
| Mafia UI redesign without engine changes | Original `mafia/index.html` engine and screens untouched; new `mafia/theme-v2.css` presentation layer; full-play e2e passed |
| Spy UI redesign without engine changes | Original engine/controller/data modules untouched; new `spyfall/css/platform-theme-v2.css`; 49/49 checks passed at that time |
| Spy 10 × 50 question bank | Existing 16 × 50 = 800-word bank preserved (superset); the mismatch with the brief's 10-category target is documented in the README |
| Pantomime from scratch | Pure engine, 10 × 20 = 200-word bank at that time, full setup (teams/players/duration/rounds/difficulty/categories/skips/penalty), reveal, timer, turn flow, scoring guard, results, restart; 13 engine + 31 browser checks |
| PWA / offline | Root manifest and icons regenerated, root `sw.js` v6 precaches the hub and all three games, nested Spy SW v4; 14/14 PWA checks including offline startup of all four pages |
| Responsive | Verified at 360/375/390/430/768/1024/1280/1440 across suites |
| Honest limits | Single-device play, local privacy (not cryptographic), no bundled webfont, Mafia restyled through a theme overlay rather than a markup rewrite |

**Automated verification at delivery:** Mafia full playthrough PASS · Spy 49/49 · Pantomime engine
13/13 · Pantomime browser 31/31 · Hub 20/20 · PWA 14/14 = **127 explicit checks plus one full
Mafia game, zero console errors**. Screenshots are produced in `shots/` (gitignored).




## 14. Genre-identity pass (post-delivery redesign)

The first unified pass used one dark cyan/violet language for all three games. The follow-up
brief required three **distinct genre identities** on a shared foundation. What changed:

- **Central theme layer:** new `css/themes.css` defines `[data-theme="mafia"]`,
  `[data-theme="spy"]` and `[data-theme="pantomime"]` token sets (background, surfaces, primary,
  secondary, accent, text, muted, border, glows, gradients) plus semantic `--theme-*` aliases.
  Shared components in `css/platform.css` consume only those aliases; no full stylesheet is
  duplicated per game.
- **Theme activation:** the hub is `data-theme="platform"`; every game document declares its own
  theme on `<html>`; each dashboard game card is scoped with its own `data-theme` so its preview,
  buttons and illustration already carry the genre palette.
- **Mafia:** noir cinematic re-skin with the burgundy/crimson/gold palette, night skyline and red
  ambient light; four visually distinct role-card identities (mafia, doctor, detective, villager)
  driven by a presentation-only `role-*` class; day/night/dawn atmospheres via a presentation-only
  `body[data-scene]` hook; crimson/gold voting and tally states; gold timer.
- **Spy:** intelligence-thriller re-skin with the navy/cyan/amber palette, blueprint grid, radar
  tint, classified dossier corners and a short scan transition on the random-assignment summary;
  agent reveal is cyan, spy reveal is an amber caution card with no category/word; horizontal
  timer turns amber near the end.
- **Pantomime:** stage/party re-skin with the indigo/violet/coral/yellow palette, spotlight beams
  and geometric decorations, predefined accessible team accents and team symbols, turquoise
  correct action, coral/yellow skip and timer, one-shot correct feedback animation, score pop and
  a lightweight confetti celebration on the result screen.
- **PWA:** root cache bumped to `group-games-v8` (includes `css/themes.css`), nested Spy cache to
  `spyfall-v6`; per-game manifests now use their genre ground colour.

**Verification after the genre pass:** hub 22/22 (including genre-theme wiring checks), Spy 49/49,
Mafia full playthrough PASS, Pantomime engine 13/13 and browser 31/31, PWA 14/14 offline —
**129 explicit checks + one full Mafia game, zero console errors**. Fresh screenshots:
`shots/theme/` (hub, Mafia role cards, night/day, Spy agent/spy reveal, Pantomime stage and end).


## 15. Spy configuration + retrieval-code pass

Follow-up changes to the Spy game only (engine/rules otherwise untouched):

- **Configuration controls:** the three option grids (players 3–12, duration 5–10, spies 1–3)
  were replaced with accessible increment/decrement number steppers. The spy stepper range is
  derived from `allowedSpyCounts(playerCount)`, so it is clamped automatically when the player
  count moves between the 3–6 / 7–9 / 10–12 bands. Buttons carry Persian aria-labels, `output`
  is live, and limits disable the relevant direction. New actions:
  `config:players:inc|dec`, `config:duration:inc|dec`, `config:spies:inc|dec`.
- **Agent retrieval code:** every game generates a crypto-random 4-digit code (1000–9999) stored
  only in memory on the game state. Agent reveal cards show it next to the category/word; spy
  cards never contain it. During play, «یادآوری واژه» opens a private code-entry screen instead of
  a player picker. A correct code reveals the category + word; a wrong code reveals nothing and
  shows an inline error. The timer stays paused while reminding and resumes when returning to play.
  Persian/Arabic digits are accepted, and Enter submits.
- **Tests:** Spy scenario suite extended from 49 to **60 checks** (stepper wiring and limits,
  agent-only code presence, spy code absence, play-screen code absence, wrong-code rejection,
  correct-code retrieval via keyboard, return-to-play). All green.
- **Verification totals after this pass:** Spy 60/60 · Pantomime engine 13/13 · Pantomime browser
  31/31 · Hub 22/22 · PWA 14/14 = **140 explicit checks** + one full Mafia playthrough.


## 16. Pantomime content, per-turn categories and paginated setup

Follow-up Pantomime work:

- **Word bank:** each of the ten categories was expanded from 20 to **40 words** — 10 × 40 = **400**
  unique Persian words/phrases, still with stable ids, category and difficulty 1–3. No extra
  category was needed; the existing ten each reached the requested 40. Automated integrity checks
  assert 40 per category, 400 total and unique text across the whole bank. The turn-mode chooser
  is difficulty-aware: it only lists categories that still have matching available words, and an
  exhausted turn ends safely through the normal turn-end screen. Legacy saved configs with a
  narrowed category pool normalize to turn mode so their selection is not silently discarded.
- **Category selection mode:** new `categoryMode` config (`all` | `turn`).
  - `all` (default): a category is picked randomly from all ten for every word; manual category
    selection is hidden in setup and any saved subset is ignored at draw time.
  - `turn`: setup exposes the category pool, and the acting player chooses one of the selected
    categories after the handoff and before the private word reveal. The engine defers the word
    draw (`beginChoice` / `chooseCategory`), draws from the chosen category, and keeps every answer
    in that turn inside it (`recordCorrect` / `recordSkip`). The chosen-category pool must contain
    at least one category.
- **Paginated settings:** the single long settings screen was replaced by a four-step mobile-first
  wizard — تیم‌ها → زمان → امتیاز → واژه‌ها — with progress tabs, back/next controls, a sticky
  action bar and team tabs so only one team is edited at a time. All four steps were measured to
  fit **360×640** and **390×844** with no page scroll and no horizontal overflow; the app footer is
  hidden during setup. Start only exists on the last step.
- **Tests:** Pantomime engine checks 13 → **17** (400-word integrity, normalized category mode,
  deferred draw, chosen-category draw, all-mode ignoring subset, legacy narrowed-config migration,
  difficulty-aware available categories and safe empty-turn finishing); browser checks 31 → **44**
  (four-step pagination, vertical fit at 360×640 and 390×844 including 4 teams × 6 players,
  team tabs, mode switching, category-pool enforcement, per-turn chooser fitted to 360×640,
  chosen-category draw, and difficulty-filtered chooser/word). All green.
- **Final verification totals:** Spy 60/60 · Pantomime engine 17/17 · Pantomime browser 42/42 ·
  Hub 22/22 · PWA 14/14 = **155 explicit checks** + one full Mafia playthrough.



## 17. Pantomime setting steppers

Follow-up Pantomime settings refinement:

- **Stepper controls instead of option grids:** duration, rounds, difficulty and skip allowance are
  now adjusted with large increase/decrease buttons. Duration advances in **30-second steps** from
  30 to 180 s; rounds and skips advance by one; difficulty steps through all **four options**
  (همه / آسان / متوسط / سخت) with the same two buttons. Controls expose an aria-live value,
  disabled limits and a visual step track. The four-option difficulty stepper is bounded at both ends.
- **Layout:** each control is a stage-styled card with a big value, unit and step count; the wizard
  still fits 360×640 and 390×844 without page scroll. Category pools and the per-turn chooser are
  paginated in pages of six with previous/next controls so longer banks and long Persian category
  names never force vertical or horizontal scrolling.
- **Tests:** Pantomime engine checks 17 → **18** (30-second duration step, four difficulty options,
  legacy 45-second config normalization); browser checks 44 → **50** (duration +30 press, rounds
  −1 press, difficulty four-option stepping, skip allowance stepping, persistence, paginated
  category pool/chooser, paginated full-pool restoration). All green.
- **Final verification totals:** Spy 60/60 · Pantomime engine 18/18 · Pantomime browser 50/50 ·
  Hub 22/22 · PWA 14/14 = **164 explicit checks** + one full Mafia playthrough. Final root cache
  `group-games-v19`, nested Spy cache `spyfall-v8`.


## 18. Horizontal game selector on the hub

Follow-up hub refinement:

- **Horizontal layout:** the three game cards now live in one horizontal sliding row
  (\`.games-track\`) inside a clipped viewport instead of a static 3-column grid. The active card
  is centred between its neighbours — with a peek of the adjacent card on the free side — and
  snaps flush to the edge at the first and last game.
- **Next / previous controls:** «بازی قبلی» and «بازی بعدی» step through the row and disable at
  the ends; dot buttons jump straight to a game (44 px targets, `aria-current`), the arrow keys
  (and Home/End) move through the row, and the status pill announces «بازی · ۱ از ۳» live.
- **Interaction:** only the visible card is in the tab order (the others are `tabindex="-1"`);
  clicking a peeking card brings it to the centre instead of opening it, so the peek is a real
  control, not decoration. Sliding uses a transform with the RTL direction taken from the
  computed style, and re-centres on resize.
- **Tests:** hub checks 22 → **33** (horizontal ordering, one active game, previous/next stepping
  and end stops, dot jumps, keyboard arrows, tab order, peek click, plus the existing route/theme/
  settings/install/manifest/overflow checks). All green.
- **Final verification totals:** Spy 60/60 · Pantomime engine 18/18 · Pantomime browser 50/50 ·
  Hub 33/33 · PWA 14/14 = **175 explicit checks** + one full Mafia playthrough. Root cache
  `group-games-v19`.


## 19. Spy player ceiling raised to 20

Follow-up Spy capacity change:

- **Player range:** 3–20 (was 3–12). The setup stepper ceiling, validation, role numbering and
  the handoff dot row all follow the constant, so the whole flow scales without new screens.
- **Spy bands extended:** 3–6 → 1 · 7–9 → 1–2 · 10–14 → 1–3 · 15–20 → 1–4 spies, always keeping
  at least two agents (20 − 4 = 16). The spy stepper still derives its range from the player
  count, so the fourth spy appears only from 15 players.
- **Persian digits on the setup card:** the range hints, spy-range label and summary chips now
  render Persian numerals (`۳ تا ۲۰ نفر`, `۲۰ بازیکن`), matching the rest of the copy.
- **Copy/metadata:** Spy home lede/chip, hub game card and help line, root README, Spy README,
  document meta description and the PWA manifest all state 3–20 players / 1–4 spies.
- **Tests:** Spy suite 60 → **68 checks** — new validation cases (13 accepted, 13+4 rejected,
  15/20 with four spies, above-20 rejected) and a full 20-player browser scenario (stepper
  ceiling copy, 20 players and 4 unique spies, 20 handoff dots without horizontal overflow,
  one-by-one role handover). All green.
- **Final verification totals:** Spy 68/68 · Pantomime engine 18/18 · Pantomime browser 50/50 ·
  Hub 33/33 · PWA 14/14 = **183 explicit checks** + one full Mafia playthrough. Root cache
  `group-games-v19`, nested Spy cache `spyfall-v9`.
