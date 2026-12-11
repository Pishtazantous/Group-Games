# SPYFALL — بازی جاسوس

> بخشی از **پلتفرم دورهمی** (`../`). این سند جزئیات بازی جاسوس را نگه می‌دارد؛
> طراحی فعلی، تم تیره‌ی سه‌بعدی مشترک پلتفرم است (`css/platform-theme-v2.css`)
> و از خانه‌ی پلتفرم یا دکمه‌ی «بازگشت به دورهمی» قابل دسترسی است.

A complete, presentation-ready **Persian pass-and-play social deduction game** delivered as a
single-device Progressive Web App. Vanilla HTML/CSS/JS with native ES modules, no framework,
no build step, no external assets or services.

- **Players:** 3–20, numbered only (بازیکن ۱ … بازیکن ۲۰ — no names, no avatars)
- **Mode:** pass-and-play on one shared phone
- **Language / direction:** Persian, RTL
- **Randomised:** category, secret word, spy players
- **Spies know neither** the category nor the secret word; agents know both
- **Chosen by the user:** player count, duration (5–10 minutes), spy count (1–4; four spies from 15 players)
- **Word bank:** 16 categories × 50 words = 800 unique words, no repeats within a session
- **Offline:** installable PWA with a local service worker; works offline after the first visit

---

## Screens

| # | Screen | File / view |
| --- | --- | --- |
| 01 | خانه | `home` |
| 02 | تنظیم بازی | `setup` |
| 03 | خلاصه‌ی آماده‌سازی | `summary` |
| 04 | تحویل دستگاه | `handoff` |
| 05 | نمایش نقش | `reveal` |
| 06 | بازی | `play` |
| 07 | اتهام | `accuse` |
| 08 | رأی‌گیری | `vote` (handoff / ballot / result) |
| 09 | ثبت برد جاسوس | تأیید شفاهی (`spywin:declare` dialog — no dedicated screen) |
| 10 | پایان بازی | `end` |
| 11 | قوانین | `rules` |

Plus one private sub-flow on top of the play screen:

- **یادآوری واژه** for agents, gated by a player-number confirmation (`remind`). It shows the
  category and the word only to an agent number.

The old dedicated spy-guess screen was removed by request. The spy now announces the word
verbally; the table registers a correct guess with «ثبت برد جاسوس» on the play screen.

## Folder structure

```
spyfall/
├── index.html                  app shell (only markup, no logic)
├── manifest.webmanifest        installable PWA manifest
├── service-worker.js           app-shell cache, offline fallback, cache cleanup
├── README.md
├── css/
│   ├── tokens.css              colour, type, space, shape, motion tokens
│   ├── base.css                reset, typography, app shell, utilities
│   ├── components.css          buttons, cards, tiles, chips, dialogs, privacy
│   └── screens.css             per-screen composition + responsive rules
├── data/
│   └── word-bank.js            16 categories × 50 words with stable ids
├── icons/
│   ├── icon-192.png
│   ├── icon-512.png
│   ├── icon-maskable-512.png
│   └── apple-touch-icon.png
└── js/
    ├── app.js                  controller: state, navigation, actions, privacy, PWA boot
    ├── ui.js                   pure view templates + icon set
    ├── game-engine.js          roles, turns, votes, elimination, results
    ├── game-config.js          user configuration + validation
    ├── random-engine.js        crypto-backed random ints, Fisher–Yates, sampling
    ├── word-history.js         session Set, no-repeat draw, exhaustion
    ├── timer.js                countdown with pause/resume and state callbacks
    ├── format.js               time formatting
    └── word-bank.js (in data/) 800-word dataset
```

## Design system

- **Palette (shared platform tokens, overridden in `css/platform-theme-v2.css`):**
  ground `#070B14`, surfaces `#0F1727`/`#142034`/`#1B2A44`, interactive cyan `#54D6E8`,
  violet `#9B87F5`, amber `#F3B455`, coral `#F06A5B`, success `#48D99A`, text `#EDF3FF`,
  muted `#93A4BD`. Cream dossier paper (`#F4ECD9`) is kept as the physical-object accent.
- **Type:** Vazirmatn → Vazir → IRANSans → Segoe UI → Tahoma → Arial. Body 16px/1.85,
  headings 800. Persian text never receives letter-spacing; Latin digits are used for the
  timer and numeric controls, with tabular numerals.
- **Shape:** pill buttons, 20–24px card radii; layered gradients, inset highlights and soft
  shadows create one clear depth hierarchy (no WebGL).
- **Space:** 4/8/12/16/24/32/40/48 px tokens; content column `min(100% − 32px, 560px)`.
- **Touch:** every interactive control is at least 44×44 px.
- **Motion:** 140–340ms, one screen-in transition, one card-open moment, a timer pulse only
  for the critical state; all disabled under `prefers-reduced-motion`.
- **Contrast:** high-contrast tokens (cyan/violet on navy, cream dossier with dark ink);
  focus rings are always visible and color is never the only state signal.

## Game rules implemented

- **Agents** see the category and the secret word. **Spies** see neither: no category, no word.
- **Agent reminder code:** each game generates a private four-digit code shown only on agent cards. During play, «یادآوری واژه» opens a code entry; a correct code privately shows the category and word, a wrong code shows nothing. The code is a convenience/social check, not encryption.
- Spies are teammates but never learn each other's identities.
- **Turn indicator:** the current player advances with «بازیکن بعدی»; a new round starts when the
  turn wraps back to the first living player.
- **Accusation:** choose a living player → confirm → every living player votes secretly,
  one device handoff per voter. Majority is a strict majority of living players.
- **Elimination:** the most-voted player is removed; their role is revealed. Agents win only
  when every spy is eliminated; eliminating one spy never ends a multi-spy game.
- **Verbal spy guess:** a spy announces the secret word out loud. If it is correct, any player
  presses «ثبت برد جاسوس» on the play screen and confirms; the game ends with a spies win.
  A wrong spoken guess has no effect. No word list is shown on any public screen.
- **Timer:** the selected 5–10 minutes. Warning at 60s, critical at 15s, expiry → spies win
  (only possible while a spy remains, because the game ends as soon as the last spy is caught).
- The timer pauses during accusations, voting and private handoffs so pass-and-play
  bookkeeping does not burn the discussion time.

## Word bank & session history

`data/word-bank.js` exports `CATEGORIES` (16 × 50) and a flat `WORD_INDEX`.
`js/word-history.js` keeps a `Set` of used word ids for the session:

The sixteen categories are: مکان‌ها، غذاها، اشیا، شغل‌ها، حیوانات، ورزش و تفریح، کشورها،
شهرهای ایران، خودرو و حمل‌ونقل، موسیقی و سازها، پوشاک و اکسسوری، لوازم خانه، میوه و سبزی،
موقعیت‌ها و مناسبت‌ها، مشاهیر و اشخاص، و شخصیت‌های انیمیشن و فیلم.

1. categories that still have unused words are considered,
2. one category is picked at random,
3. one unused word from it is picked,
4. its id is added to the set.

Play Again keeps the set; New Session clears it. When all 800 words are used, setup replaces the
start button with a clear message and a «شروع نشست جدید» action.

## Privacy model

- Roles and words live **only** in the page module state. Nothing secret is written to
  `localStorage`, `IndexedDB`, cookies, the URL, the service-worker cache or the console.
- Closed role cards contain no secret in the DOM; the secret is injected only after the tap.
- After «پنهان‌سازی و تحویل دستگاه» the secret is removed from the DOM before the next handoff.
- On `visibilitychange` to hidden: the timer pauses, the open secret is cleared from state,
  the screen DOM is emptied, and on return a full-screen privacy overlay requires an explicit
  «ادامه». If the app was on a role reveal, continuing returns to the handoff screen.
- The category is withheld from spies and from the public play/summary screens; only agent
  reveal cards and the private agent reminder show it.
- This is a local prototype, not a tamper-proof system; the phone stays in the players' hands.

## PWA / offline

- Manifest: `name`, `short_name: SPYFALL`, `start_url: ./`, `scope: ./`, `display: standalone`,
  `theme_color: #28594D`, `background_color: #F5F3EC`, `dir: rtl`, 192/512/maskable icons.
- `service-worker.js` precaches the app shell (HTML, 4 CSS files, 8 JS modules, word bank,
  manifest, icons), uses network-first navigation with a cached fallback, cache-first static
  assets, versioned cache names, cleanup of old `spyfall-*` caches.
- The install button appears on Home when the browser fires `beforeinstallprompt`.
- **Android/desktop:** install button or browser menu → «نصب برنامه / افزودن به صفحه اصلی».
- **iOS Safari:** Share → «افزودن به صفحه خانه» (documented here; iOS has no install prompt).

## Run locally

ES modules require an HTTP origin (not `file://`). From the repository root:

```bash
python -m http.server 8787
# http://127.0.0.1:8787/spyfall/
```

Deploying on GitHub Pages works unchanged; the site root service worker and this game's own
service worker both cache the app, and all paths are relative.

## QA

Requires Node 22+ and Chrome/Edge (override with `CHROME=/path/to/chrome`).

```bash
node tools/v3-tests.mjs     # 68 scenario checks against http://127.0.0.1:8787/spyfall/
node tools/v3-drive.mjs     # walks every screen and writes shots/v3/*.png
```

The tests drive the real UI for configuration, reveal, play, accusation, voting, the agent word
reminder, verbal spy-win registration, Play Again/New Session and privacy; they import the modules for state assertions and
for the timer-expiry and exhausted-session cases. Latest run: **60/60 checks passed, zero
console errors**, including offline navigation, no horizontal overflow at 360/375/390/430/768/1280,
and one accessible name on every button.

## Known limitations

- **Single device only.** No backend, so no online multiplayer; pass-and-play is the mode.
- **Session history is in memory.** A refresh ends the session and word history (deliberate:
  persisting it would persist game metadata; roles/words are never persisted).
- **Social secrecy.** The app hides secrets between turns but cannot stop a neighbour looking
  over a shoulder; handoff screens ask players to close their eyes.
- **Verbal guess adjudication is social.** The app cannot hear the spoken guess; the table
  confirms a correct one with «ثبت برد جاسوس». A dishonest table can register a false win.
- **The category is secret from spies**, so the play and summary screens do not show it; agents
  can review it (with the word) through the private agent reminder.
- **No image-generation tool was available**, so the visual target was built directly from the
  brief's palette and typography and verified from real screenshots at the reference widths
  rather than from a generated comp. See `../shots/v3/`.
- The service worker caches only public app-shell assets; no secret is ever cached.

## Definition-of-done checklist

| Requirement | Status |
| --- | --- |
| All 11 screen flows implemented and consistent (09 is now the win-confirmation dialog) | **PASS** |
| Persian + RTL throughout | **PASS** |
| No name/nickname fields; numbered players only | **PASS** |
| Player count 3–20 chosen by user | **PASS** |
| Duration 5–10 chosen by user | **PASS** |
| Spy count 1–3, dynamic by player count, chosen by user | **PASS** |
| Only category, word and spies randomised (crypto + Fisher–Yates) | **PASS** |
| Exactly 16 categories × 50 unique words = 800 | **PASS** (asserted by test) |
| Spies see neither the topic nor the word on any public screen | **PASS** |
| No repeated word within a session | **PASS** |
| Multiple spies, no mutual identities, one escape does not end game | **PASS** |
| Pass-and-play handoff, secrets cleared between turns | **PASS** |
| Every button functional; end-to-end flow tested | **PASS** |
| PWA install, manifest, icons, offline, cache cleanup | **PASS** |
| Responsive at 360/375/390/430/768/1280 | **PASS** |
| No critical JS errors | **PASS** |
| README complete | **PASS** |
| Full 60-check scenario suite | **PASS** |
