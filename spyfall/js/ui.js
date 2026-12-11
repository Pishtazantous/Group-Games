/**
 * All markup for the eleven screens, plus the shared little components.
 * Templates are pure: they receive the app state and return an HTML string.
 * Secret data is only interpolated for the screen currently allowed to show it.
 */
import { allowedSpyCounts, DURATION_OPTIONS, MAX_PLAYERS, MIN_PLAYERS } from './game-config.js';
import { TOTAL_WORDS } from '../data/word-bank.js';
import { alivePlayers, getPlayer, spiesInGame } from './game-engine.js';
import { formatTime } from './format.js';

/* ---------- tiny helpers ---------- */
export const esc = value => String(value).replace(/[&<>"']/g, ch => ({
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
  "'": '&#39;'
}[ch]));

const ICONS = {
  keyhole: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 2.6a6.6 6.6 0 0 0-3.6 12.1l-1 5.1a1 1 0 0 0 1 1.2h7.2a1 1 0 0 0 1-1.2l-1-5.1A6.6 6.6 0 0 0 12 2.6zm0 3a3.6 3.6 0 1 1 0 7.1 3.6 3.6 0 0 1 0-7.1z"/></svg>',
  lock: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="4.5" y="10.5" width="15" height="10" rx="2.5"/><path d="M8 10.5V8a4 4 0 0 1 8 0v2.5"/></svg>',
  eye: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2.8 12S6.2 6.4 12 6.4 21.2 12 21.2 12 17.8 17.6 12 17.6 2.8 12 2.8 12z"/><circle cx="12" cy="12" r="2.8"/></svg>',
  eyeOff: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 4l16 16"/><path d="M9.9 5.2A9.7 9.7 0 0 1 12 5c5.8 0 9.2 7 9.2 7a17 17 0 0 1-3.2 3.9"/><path d="M6.1 6.9A16.6 16.6 0 0 0 2.8 12S6.2 19 12 19a9.3 9.3 0 0 0 3.9-.8"/><path d="M9.9 9.9a3 3 0 0 0 4.2 4.2"/></svg>',
  check: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m5 12.5 4.6 4.6L19 7.6"/></svg>',
  x: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="m6 6 12 12M18 6 6 18"/></svg>',
  alert: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 4.5 20 19.5H4z"/><path d="M12 10v4M12 17h.01"/></svg>',
  info: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="8.8"/><path d="M12 11v5M12 8h.01"/></svg>',
  back: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 12h15"/><path d="m13 6 6 6-6 6"/></svg>',
  chevron: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg>',
  search: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="11" cy="11" r="6.4"/><path d="m16 16 4 4"/></svg>',
  users: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="9" cy="8.5" r="3.4"/><path d="M3.5 19.5c.6-3.2 2.8-4.8 5.5-4.8s4.9 1.6 5.5 4.8"/><path d="M15.5 5.4a3.2 3.2 0 0 1 0 6.2"/><path d="M17.2 14.9c2 .4 3.3 1.9 3.7 4.3"/></svg>',
  clock: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="8.8"/><path d="M12 7v5.3l3.2 1.9"/></svg>',
  mask: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3.5 7.5c3.2-1.8 5.6-1.8 8.5 0 2.9-1.8 5.3-1.8 8.5 0-.4 3.9-1.7 6.7-4.3 8.1-1.4.8-3 .8-4.2.1-.7-.4-1.2-.4-1.9 0-1.2.7-2.8.7-4.2-.1-2.6-1.4-3.9-4.2-4.3-8.1z"/><path d="M7.3 10.5c1-.6 2.1-.6 3.1 0"/><path d="M13.6 10.5c1-.6 2.1-.6 3.1 0"/></svg>',
  install: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 4v10"/><path d="m8 10 4 4 4-4"/><path d="M5 19h14"/></svg>',
  plus: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>',
  minus: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><path d="M5 12h14"/></svg>',
  keypad: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3.4" y="3.4" width="17.2" height="17.2" rx="3"/><circle cx="8.4" cy="8.4" r="1"/><circle cx="12" cy="8.4" r="1"/><circle cx="15.6" cy="8.4" r="1"/><circle cx="8.4" cy="12" r="1"/><circle cx="12" cy="12" r="1"/><circle cx="15.6" cy="12" r="1"/><circle cx="8.4" cy="15.6" r="1"/><circle cx="12" cy="15.6" r="1"/><circle cx="15.6" cy="15.6" r="1"/></svg>'
};

const fa = value => String(value).replace(/\d/g, digit => '۰۱۲۳۴۵۶۷۸۹'[digit]);
const spyRangeLabel = (min, max) => (min === max ? `فقط ${fa(min)} جاسوس` : `${fa(min)} تا ${fa(max)} جاسوس`);

const numberStepper = ({ action, value, unit, min, max, label, stepLabel }) => {
  const decDisabled = value <= min;
  const incDisabled = value >= max;
  return `
  <div class="number-stepper" role="group" aria-label="${label}">
    <button type="button" class="step-btn" data-action="${action}:dec" aria-label="${stepLabel} کمتر" ${decDisabled ? 'disabled' : ''}>${ICONS.minus}</button>
    <output class="step-value" aria-live="polite"><b class="num">${value}</b><span>${unit}</span></output>
    <button type="button" class="step-btn" data-action="${action}:inc" aria-label="${stepLabel} بیشتر" ${incDisabled ? 'disabled' : ''}>${ICONS.plus}</button>
  </div>`;
};

export const icon = (name, cls = '') => (ICONS[name] || '').replace('<svg ', `<svg class="${cls}" `);

export const btn = ({ action, value = '', label, variant = 'btn-primary', block = true, iconName = '', disabled = false, extra = '' }) => {
  const iconMarkup = iconName ? icon(iconName) : '';
  return `<button type="button" class="btn ${variant} ${block ? 'btn-block' : ''}" data-action="${action}"${value !== '' ? ` data-value="${esc(value)}"` : ''}${disabled ? ' disabled' : ''}${extra}>${iconMarkup}<span>${label}</span></button>`;
};

const chip = (label, tone = '', iconName = '') => `<span class="chip ${tone}">${iconName ? icon(iconName) : ''}${label}</span>`;

const playerNumber = id => `<span class="num">${id}</span>`;

const screenHead = ({ title, backAction = 'nav:back', kicker = '', right = '' }) => `
  <div class="screen-head">
    ${backAction ? `<button type="button" class="back-btn" data-action="${backAction}" aria-label="بازگشت">${ICONS.back}</button>` : ''}
    <div class="grow">
      ${kicker ? `<span class="kicker">${kicker}</span>` : ''}
      <h1>${title}</h1>
    </div>
    ${right}
  </div>`;

const playerGrid = ({ players, action, selectedId, disabledIds = [], label = 'بازیکن' }) => `
  <div class="player-grid" role="group" aria-label="انتخاب ${label}">
    ${players.map(player => `
      <button type="button" class="player-tile" data-action="${action}" data-value="${player.id}"
        aria-pressed="${selectedId === player.id}" ${disabledIds.includes(player.id) ? 'disabled' : ''}>
        <span class="p-num">${player.id}</span>
        <span class="p-label">${label} ${player.id}</span>
      </button>`).join('')}
  </div>`;

/* ---------- home ---------- */
const home = state => {
  const session = state.session;
  const used = session.gamesPlayed;
  const remaining = state.remainingWords;
  return `
  <div class="home">
    <div class="home-brand">
      <div class="brand-mark">${ICONS.keyhole}</div>
      <span class="brand-word">SPYFALL</span>
    </div>

    <h1>همه یک راز را می‌دانند…<br>به‌جز جاسوس!</h1>
    <p class="lede">یک گوشی، ۳ تا ۲۰ بازیکن. سؤال بپرسید، به هم شک کنید و جاسوس‌ها را قبل از پایان زمان پیدا کنید.</p>

    <div class="home-actions">
      ${btn({ action: 'nav:setup', label: 'شروع بازی', iconName: 'keyhole' })}
      ${btn({ action: 'nav:rules', label: 'قوانین بازی', variant: 'btn-secondary' })}
    </div>

    <div class="home-meta">
      ${chip('۳ تا ۲۰ بازیکن', 'chip-green', 'users')}
      ${chip('بدون ثبت‌نام', '', 'lock')}
      ${chip('روی همین گوشی')}
    </div>

    <div class="card how-card">
      <div class="card-head"><h2>چطور بازی می‌کنیم؟</h2></div>
      <ol class="how-list">
        <li class="how-item"><span class="how-num">1</span><div><b>یک نفر گوشی را می‌گیرد</b><p>تعداد بازیکن‌ها، زمان و تعداد جاسوس‌ها را انتخاب می‌کند.</p></div></li>
        <li class="how-item"><span class="how-num">2</span><div><b>هرکس نقشش را مخفیانه می‌بیند</b><p>گوشی دست‌به‌دست می‌شود؛ صفحه بعد از هر نفر پاک می‌شود.</p></div></li>
        <li class="how-item"><span class="how-num">3</span><div><b>بحث کنید و رأی بدهید</b><p>جاسوس‌ها را پیدا کنید؛ اگر زمان تمام شود، آن‌ها برنده‌اند.</p></div></li>
      </ol>
    </div>

    ${used > 0 ? `
      <div class="card card-tight session-card">
        <div class="session-copy">
          <b>نشست فعال</b>
          <span>${used} بازی انجام شده · ${remaining} واژه باقی مانده</span>
        </div>
        <div class="chips">
          ${btn({ action: 'session:end', label: 'پایان نشست', variant: 'btn-ghost btn-sm', block: false })}
        </div>
      </div>` : ''}

    <div class="home-foot">
      ${state.installAvailable ? `<button type="button" class="install-btn" data-action="app:install">${icon('install')}<span>نصب برنامه</span></button>` : ''}
      <span class="tiny muted">همه‌چیز روی همین دستگاه اجرا می‌شود</span>
      <a class="link-btn" href="../">بازگشت به دورهمی</a>
    </div>
  </div>`;
};

/* ---------- setup ---------- */
const setup = state => {
  const { config } = state;
  const allowed = allowedSpyCounts(config.playerCount);
  const exhausted = state.remainingWords <= 0;
  const durationMin = DURATION_OPTIONS[0];
  const durationMax = DURATION_OPTIONS[DURATION_OPTIONS.length - 1];
  const spyMin = allowed[0];
  const spyMax = allowed[allowed.length - 1];

  return `
  ${screenHead({ title: 'تنظیم بازی', kicker: 'قبل از شروع' })}

  <div class="card">
    <div class="setup-block">
      <div class="setup-label"><h2>تعداد بازیکنان</h2><span class="note">${fa(MIN_PLAYERS)} تا ${fa(MAX_PLAYERS)} نفر</span></div>
      ${numberStepper({
        action: 'config:players',
        value: config.playerCount,
        unit: 'نفر',
        min: MIN_PLAYERS,
        max: MAX_PLAYERS,
        label: 'تعداد بازیکنان',
        stepLabel: 'تعداد بازیکنان'
      })}
      <div class="step-hint"><span>از ${fa(MIN_PLAYERS)} تا ${fa(MAX_PLAYERS)} نفر</span></div>
    </div>

    <div class="setup-block">
      <div class="setup-label"><h2>زمان بازی</h2><span class="note">دقیقه</span></div>
      ${numberStepper({
        action: 'config:duration',
        value: config.duration,
        unit: 'دقیقه',
        min: durationMin,
        max: durationMax,
        label: 'زمان بازی',
        stepLabel: 'زمان بازی'
      })}
      <div class="step-hint"><span>از ${fa(durationMin)} تا ${fa(durationMax)} دقیقه</span></div>
    </div>

    <div class="setup-block">
      <div class="setup-label"><h2>تعداد جاسوس‌ها</h2><span class="note">حداقل دو مأمور می‌مانند</span></div>
      ${numberStepper({
        action: 'config:spies',
        value: config.spyCount,
        unit: 'جاسوس',
        min: spyMin,
        max: spyMax,
        label: 'تعداد جاسوس‌ها',
        stepLabel: 'تعداد جاسوس‌ها'
      })}
      <div class="step-hint"><span>برای ${fa(config.playerCount)} بازیکن</span><span>${spyRangeLabel(spyMin, spyMax)}</span></div>
      <p class="tiny muted mt-3">تعداد مجاز جاسوس با تغییر تعداد بازیکن‌ها خودکار به‌روز می‌شود.</p>
    </div>

    <div class="setup-summary">
      ${chip(`${fa(config.playerCount)} بازیکن`, 'chip-green', 'users')}
      ${chip(`${fa(config.duration)} دقیقه`, '', 'clock')}
      ${chip(`${fa(config.spyCount)} جاسوس`, 'chip-amber', 'mask')}
    </div>
  </div>

  ${exhausted ? `
    <div class="notice notice-coral mt-4">${ICONS.alert}<span>همه‌ی ${TOTAL_WORDS} واژه‌ی این نشست استفاده شده است. برای ادامه، نشست جدید بساز.</span></div>
    <div class="mt-4">${btn({ action: 'session:new', label: 'شروع نشست جدید', variant: 'btn-danger' })}</div>
  ` : `
    <div class="notice notice-green mt-4">${ICONS.info}<span>موضوع، واژه و جاسوس‌ها به‌صورت تصادفی و امن انتخاب می‌شوند.</span></div>
    <div class="setup-cta">
      ${btn({ action: 'game:start', label: 'شروع بازی' })}
      ${btn({ action: 'nav:home', label: 'بازگشت', variant: 'btn-ghost' })}
    </div>
  `}`;
};

/* ---------- summary ---------- */
const summary = state => {
  const { config } = state.game;
  return `
  <div class="summary-hero">
    <div class="check-seal">${ICONS.check}</div>
    <h1>همه‌چیز آماده است!</h1>
    <p>موضوع و واژه انتخاب شدند. حالا نقش‌ها را مخفیانه دریافت کنید.</p>
  </div>

  <div class="card">
    <dl class="stat-grid">
      <div class="stat"><dt>بازیکنان</dt><dd>${config.playerCount} نفر</dd></div>
      <div class="stat"><dt>زمان</dt><dd>${config.duration} دقیقه</dd></div>
      <div class="stat"><dt>جاسوس‌ها</dt><dd>${config.spyCount} نفر</dd></div>
      <div class="stat"><dt>نقش‌ها</dt><dd>مخفی</dd></div>
    </dl>
    <div class="notice mt-4">${ICONS.eyeOff}<span>واژه‌ی مخفی و نقش‌ها تا لحظه‌ی دیدن کارت پنهان می‌مانند.</span></div>
  </div>

  <div class="summary-cta">
    ${btn({ action: 'distribution:begin', label: 'دریافت نقش‌ها' })}
    <p class="tiny muted center mt-3">گوشی را به بازیکن ۱ بدهید.</p>
  </div>`;
};

/* ---------- handoff ---------- */
const handoff = state => {
  const game = state.game;
  const player = game.players[game.handoffIndex];
  return `
  <div class="handoff">
    <p class="kicker">پخش نقش‌ها</p>
    <div class="seal" aria-hidden="true">${player.id}</div>
    <h1>نوبت بازیکن ${player.id}</h1>
    <p class="lede">دستگاه را فقط به بازیکن ${player.id} بده.</p>
    <ul class="handoff-rules">
      <li>${ICONS.eyeOff}<span>مطمئن شو دیگران صفحه را نمی‌بینند.</span></li>
      <li>${ICONS.lock}<span>بعد از دیدن نقش، کارت را بپوشان و گوشی را تحویل بده.</span></li>
    </ul>
    <button type="button" class="btn btn-primary btn-block" data-action="reveal:open">آماده‌ام</button>
    <div class="handoff-progress">
      <div class="dots" aria-hidden="true">
        ${game.players.map((p, i) => `<i class="${i <= game.handoffIndex ? 'on' : ''}"></i>`).join('')}
      </div>
      <span>نقش ${game.handoffIndex + 1} از ${game.players.length}</span>
    </div>
  </div>`;
};

/* ---------- reveal ---------- */
const reveal = state => {
  const game = state.game;
  const player = game.players[game.handoffIndex];
  const isSpy = player.role === 'spy';
  const open = game.revealed;

  return `
  ${screenHead({ title: 'نقش محرمانه', kicker: `بازیکن ${player.id}`, backAction: null })}

  <div class="reveal-head">
    <p class="lede">این صفحه فقط برای بازیکن ${player.id} است.</p>
  </div>

  <div class="secret-stage">
    <button type="button" class="secret-card ${open ? 'opened' : 'closed'}" data-action="${open ? 'noop' : 'reveal:flip'}" aria-label="${open ? 'نقش نمایش داده شده است' : 'برای مشاهده نقش لمس کن'}">
      ${open ? `
        <span class="secret-top">
          <span class="file num">کارت بازیکن ${player.id}</span>
          <span class="tag ${isSpy ? 'tag-spy' : 'tag-agent'}">${isSpy ? 'جاسوس' : 'مأمور'}</span>
        </span>
        <span class="secret-body">
          ${isSpy
            ? `<span class="secret-label">موضوع و واژه</span>
               <span class="secret-category">${ICONS.eyeOff} برای تو ناشناخته است</span>
               <span class="secret-note">نه موضوع را می‌دانی، نه واژه را. با دقت به سؤال‌ها و جواب‌ها گوش کن و حدس بزن. نقش دیگر جاسوس‌ها را هم نمی‌دانی.</span>`
            : `<span class="secret-label">موضوع بازی</span>
               <span class="secret-category">${ICONS.mask}${esc(game.category.name)}</span>
               <span class="secret-label mt-2">واژه‌ی مخفی</span>
               <span class="secret-word">${esc(game.word.value)}</span>
               <span class="reminder-code" data-reminder-code>
                 <span class="reminder-code-head">${ICONS.keypad}<span>کد یادآوری واژه</span></span>
                 <strong class="reminder-code-value" dir="ltr">${esc(game.reminderCode || '—')}</strong>
                 <span class="reminder-code-hint">اگر واژه یادت رفت، در جریان بازی «یادآوری واژه» را بزن و این کد را وارد کن.</span>
               </span>
               <span class="secret-note">این واژه و موضوع را مستقیم نگو؛ با سؤال‌های دقیق از جاسوس‌ها پنهانشان کن.</span>`}
        </span>
        <span class="secret-foot">${isSpy ? 'اگر لو بروی، مأموران برنده می‌شوند' : 'تباه نکن؛ واژه را برای جاسوس لو نده'}</span>
      ` : `
        <span class="closed-mark">${ICONS.keyhole}</span>
        <b>نقش محرمانه‌ی تو</b>
        <span>برای مشاهده، لمس کن</span>
        <span class="secret-foot" style="margin-top:8px">دور از دید بقیه</span>
      `}
    </button>
  </div>

  <div class="reveal-actions">
    ${open
      ? btn({ action: 'reveal:hide', label: 'پنهان‌سازی و تحویل دستگاه', iconName: 'lock' })
      : btn({ action: 'reveal:flip', label: 'برای مشاهده لمس کن' })}
    <p class="reveal-privacy">${ICONS.eyeOff}<span>با رفتن به پس‌زمینه، این کارت خودکار پنهان می‌شود.</span></p>
  </div>`;
};

/* ---------- play ---------- */
const play = state => {
  const game = state.game;
  const player = game.players[game.turnIndex];
  const remaining = state.timerRemainingMs;
  const timerState = remaining <= 15000 ? 'critical' : remaining <= 60000 ? 'warning' : 'normal';

  return `
  <div class="play-wrap">
  <h1 class="sr-only">بازی در جریان است</h1>
  <div class="play-top">
    <div class="play-context">
      <div class="chips">
        ${chip(`دور ${game.round}`, '', 'clock')}
        ${chip(`${alivePlayers(game).length} بازیکن فعال`)}
      </div>
    </div>
    <button type="button" class="icon-btn" data-action="nav:rules" aria-label="قوانین بازی">${ICONS.info}</button>
  </div>

  <div class="timer-block" id="timerBlock" data-state="${timerState}">
    <p class="timer-label">زمان باقی‌مانده</p>
    <div class="timer-value" id="timerValue" aria-live="off">${formatTime(remaining)}</div>
    <div class="progress" aria-hidden="true"><i id="timerBar" style="width:${Math.max(0, Math.min(100, (remaining / (game.config.duration * 60000)) * 100))}%"></i></div>
  </div>

  <div class="play-bottom">
  <div class="turn-row">
    <div class="turn-copy">
      <b>نوبت بازیکن ${player.id}</b>
      <span>سؤال بپرس یا جواب بده</span>
    </div>
    <button type="button" class="btn btn-secondary btn-sm" data-action="play:nextTurn">بازیکن بعدی</button>
  </div>

  <div class="play-actions">
    <button type="button" class="btn btn-danger" data-action="accuse:open">${ICONS.alert}<span>اتهام<small>یک بازیکن مشکوک</small></span></button>
    <button type="button" class="btn btn-amber" data-action="spywin:declare">${ICONS.mask}<span>ثبت برد جاسوس<small>پس از اعلام شفاهی</small></span></button>
  </div>

  <div class="play-links">
    <button type="button" class="link-btn" data-action="remind:open">یادآوری واژه</button>
    <button type="button" class="link-btn" data-action="play:endSession">پایان بازی</button>
  </div>
  </div>
  </div>`;
};

/* ---------- accuse ---------- */
const accuse = state => {
  const game = state.game;
  const selected = state.ui.accusePick;
  return `
  ${screenHead({ title: 'اتهام', kicker: 'یک نفر را انتخاب کن' })}
  <div class="accuse-head">
    <h2>چه کسی را متهم می‌کنید؟</h2>
    <p>همه‌ی بازیکنان فعال را می‌بینی. رأی‌گیری بعد از ثبت اتهام شروع می‌شود.</p>
  </div>
  ${playerGrid({ players: alivePlayers(game), action: 'accuse:pick', selectedId: selected, label: 'بازیکن' })}
  <div class="accuse-actions">
    ${btn({ action: 'accuse:confirm', label: selected ? `ثبت اتهام به بازیکن ${selected}` : 'ثبت اتهام', disabled: !selected })}
    ${btn({ action: 'nav:play', label: 'بازگشت به بازی', variant: 'btn-ghost' })}
  </div>`;
};

/* ---------- vote ---------- */
const vote = state => {
  const game = state.game;
  const phase = state.ui.votePhase;
  const targetId = game.accusationTarget;
  const voters = alivePlayers(game);
  const voter = voters[game.voteIndex] || null;
  const progress = `${Math.min(game.voteIndex + 1, voters.length)} از ${voters.length}`;

  if (phase === 'handoff') {
    return `
    ${screenHead({ title: 'رأی‌گیری', kicker: 'رأی مخفی', backAction: null })}
    <div class="vote-wrap"><div class="vote-card card">
      <div class="seal seal-sm" aria-hidden="true">${voter ? voter.id : '?'}</div>
      <h2 class="vote-question">نوبت رأی بازیکن <b class="num">${voter ? voter.id : '?'}</b></h2>
      <p class="vote-sub">گوشی را به این بازیکن بده. رأی او تا پایان شمارش مخفی می‌ماند.</p>
      <div class="vote-progress">
        <div class="dots" aria-hidden="true">${voters.map((v, i) => `<i class="${i < game.voteIndex ? 'on' : ''}"></i>`).join('')}</div>
        <span>رأی ${progress}</span>
      </div>
      <div class="mt-5">${btn({ action: 'vote:ballot', label: 'رأی می‌دهم' })}</div>
    </div></div>`;
  }

  if (phase === 'ballot') {
    return `
    ${screenHead({ title: 'رأی مخفی', kicker: `رأی بازیکن ${voter.id}`, backAction: null })}
    <div class="vote-wrap"><div class="vote-card card">
      <h2 class="vote-question">آیا بازیکن <b class="num">${targetId}</b> جاسوس است؟</h2>
      <p class="vote-sub">رأی تو به کسی نشان داده نمی‌شود.</p>
      <div class="vote-actions">
        <button type="button" class="btn btn-danger" data-action="vote:cast" data-value="yes">${ICONS.check}<span>موافقم</span></button>
        <button type="button" class="btn btn-secondary" data-action="vote:cast" data-value="no">${ICONS.x}<span>مخالفم</span></button>
      </div>
      <div class="vote-progress"><span>رأی ${progress}</span></div>
    </div></div>`;
  }

  /* result */
  const result = state.ui.voteResult;
  const target = getPlayer(game, result.targetId);
  return `
  ${screenHead({ title: 'نتیجه رأی‌گیری', kicker: 'شمارش آرا', backAction: null })}
  <div class="card">
    <div class="vote-result">
      <div class="seal seal-sm ${result.passed ? (result.role === 'spy' ? 'seal-coral' : 'seal-amber') : ''}" aria-hidden="true">${target.id}</div>
      <h2>${result.passed ? `بازیکن ${target.id} حذف شد` : 'رأی کافی نبود'}</h2>
      ${result.passed
        ? `<span class="role-reveal tag ${result.role === 'spy' ? 'tag-spy' : 'tag-agent'}">${result.role === 'spy' ? 'او جاسوس بود' : 'او مأمور بود'}</span>`
        : `<p>بازیکن ${target.id} در بازی می‌ماند و بحث ادامه پیدا می‌کند.</p>`}
      <p>${result.yes} رأی موافق از ${result.total} رأی · ${result.needed} رأی لازم بود</p>
    </div>
    <div class="vote-result-actions">
      ${btn({ action: 'vote:done', label: result.gameOver ? 'دیدن نتیجه' : 'ادامه بازی' })}
    </div>
  </div>`;
};

/* ---------- private flows (shared handoff / pick / denied) ---------- */
const remind = state => {
  const { remindPhase, remindError } = state.ui;
  const game = state.game;

  if (remindPhase === 'handoff') {
    return `
    ${screenHead({ title: 'یادآوری واژه', kicker: 'خصوصی' })}
    <div class="handoff" style="padding-top:var(--s4)">
      <div class="seal seal-sm" aria-hidden="true">${ICONS.eye}</div>
      <h2>یادآوری واژه</h2>
      <p class="lede">گوشی را به بازیکنی بده که می‌خواهد واژه را ببیند. بقیه به صفحه نگاه نکنند.</p>
      ${btn({ action: 'remind:ready', label: 'ادامه' })}
      <p class="tiny muted mt-4">این اطلاعات فقط برای مأموران است.</p>
    </div>`;
  }

  if (remindPhase === 'code') {
    return `
    ${screenHead({ title: 'یادآوری واژه', kicker: 'کد دسترسی' })}
    <div class="card code-entry">
      <span class="check-seal" aria-hidden="true">${ICONS.keypad}</span>
      <h2>کد یادآوری را وارد کن</h2>
      <p class="tiny muted">کد ۴ رقمی روی کارت مأمورها نوشته شده بود تا اگر واژه یادت رفت، بتوانی خصوصی ببینی‌اش.</p>
      <label class="sr-only" for="reminderCode">کد یادآوری واژه</label>
      <input class="input code-input" id="reminderCode" data-remind-code inputmode="numeric" autocomplete="off" maxlength="4" dir="ltr" placeholder="••••" aria-describedby="codeHelp">
      <p class="tiny muted" id="codeHelp">ارقام را با اعداد انگلیسی یا فارسی وارد کن؛ کد فقط برای مأمورهاست.</p>
      ${remindError ? `<p class="notice notice-coral mt-3" role="alert">${ICONS.alert}<span>${esc(remindError)}</span></p>` : ''}
      <div class="mt-4">${btn({ action: 'remind:verify', label: 'نمایش یادآوری', iconName: 'eye' })}</div>
      <div class="mt-3">${btn({ action: 'nav:play', label: 'بازگشت به بازی', variant: 'btn-ghost' })}</div>
    </div>`;
  }

  if (remindPhase === 'show') {
    return `
    ${screenHead({ title: 'واژه‌ی مخفی', kicker: 'یادآوری خصوصی', backAction: null })}
    <div class="card" style="text-align:center;padding:var(--s6) var(--s5)">
      <span class="kicker">موضوع: ${esc(game.category.name)}</span>
      <div class="secret-word" style="margin-top:var(--s2)">${esc(game.word.value)}</div>
      <p class="tiny muted mt-4">این صفحه را فوراً ببند و گوشی را تحویل بده.</p>
    </div>
    <div class="mt-4">${btn({ action: 'remind:hide', label: 'پنهان‌سازی', iconName: 'lock' })}</div>`;
  }

  return `
  ${screenHead({ title: 'یادآوری واژه', backAction: null })}
  <div class="summary-hero" style="padding-top:var(--s5)">
    <div class="check-seal" style="background:var(--coral-soft);color:var(--coral-ink)">${ICONS.eyeOff}</div>
    <h2>برای این بازیکن در دسترس نیست</h2>
    <p>این اطلاعات فقط برای مأموران است.</p>
  </div>
  ${btn({ action: 'nav:play', label: 'بازگشت به بازی' })}`;
};

/* ---------- end ---------- */
const end = state => {
  const game = state.game;
  const agentsWon = game.result.winner === 'agents';
  const reasonText = {
    caught: 'همه‌ی جاسوس‌ها شناسایی شدند.',
    timeout: 'زمان تمام شد و جاسوس‌ها لو نرفتند.',
    guess: 'جاسوس واژه را شفاهی و درست اعلام کرد.'
  }[game.result.reason] || '';

  return `
  <div class="end-hero">
    <div class="end-seal ${agentsWon ? 'agents' : 'spies'}">${agentsWon ? ICONS.check : ICONS.mask}</div>
    <h1>${agentsWon ? 'مأموران پیروز شدند!' : 'جاسوس‌ها موفق شدند!'}</h1>
    <p>${reasonText}</p>
  </div>

  <div class="card">
    <dl class="stat-grid">
      <div class="stat"><dt>زمان انتخابی</dt><dd>${game.config.duration} دقیقه</dd></div>
      <div class="stat"><dt>زمان سپری‌شده</dt><dd>${formatTime(state.elapsedMs)}</dd></div>
      <div class="stat"><dt>دورهای رأی‌گیری</dt><dd>${game.votingRounds}</dd></div>
      <div class="stat"><dt>بازیکنان</dt><dd>${game.players.length} نفر</dd></div>
    </dl>
    <div class="word-reveal">
      <span>موضوع</span><b>${esc(game.category.name)}</b>
      <span class="mt-2">واژه‌ی مخفی</span><b>${esc(game.word.value)}</b>
    </div>
    <p class="tiny muted mt-4">جاسوس‌ها</p>
    <div class="spy-list">
      ${spiesInGame(game).map(player => `<span class="chip chip-coral">بازیکن ${player.id}${player.eliminated ? ' (حذف‌شده)' : ''}</span>`).join('')}
    </div>
  </div>

  <div class="end-actions">
    ${btn({ action: 'end:playAgain', label: 'بازی دوباره' })}
    ${btn({ action: 'end:newSession', label: 'نشست جدید', variant: 'btn-secondary' })}
    ${btn({ action: 'nav:home', label: 'بازگشت به خانه', variant: 'btn-ghost' })}
  </div>`;
};

/* ---------- rules ---------- */
const ruleSections = [
  ['هدف بازی', 'مأموران باید همه‌ی جاسوس‌ها را پیدا کنند. جاسوس‌ها باید لو نروند، واژه را شفاهی حدس بزنند یا تا پایان زمان دوام بیاورند.'],
  ['نقش مأمور', 'مأمورها موضوع و واژه‌ی مخفی را می‌بینند. با سؤال‌های غیرمستقیم از هم جواب می‌گیرند و نباید واژه را لو بدهند.'],
  ['نقش جاسوس', 'جاسوس نه موضوع را می‌داند نه واژه را. باید با دقت به سؤال‌ها و جواب‌ها گوش کند و وانمود کند می‌داند. اگر چند جاسوس باشید، همدیگر را نمی‌شناسید.'],
  ['سؤال و جواب', 'به نوبت از هم سؤال بپرسید. سؤال باید درباره‌ی موضوع و واژه باشد، اما آن‌قدر واضح نباشد که جاسوس واژه را بفهمد.'],
  ['اتهام و رأی‌گیری', 'هر زمان خواستید یک بازیکن را متهم کنید. همه‌ی بازیکنان فعال مخفیانه رأی می‌دهند؛ اگر اکثریت موافق باشند، متهم حذف می‌شود.'],
  ['حدس واژه', 'جاسوس حدسش را شفاهی اعلام می‌کند. اگر واژه درست باشد، یکی از بازیکنان دکمه‌ی «ثبت برد جاسوس» را می‌زند و بازی با برد جاسوس‌ها تمام می‌شود. حدس اشتباه چیزی را تغییر نمی‌دهد و بازی ادامه پیدا می‌کند.'],
  ['پایان زمان', 'اگر زمان تمام شود و دست‌کم یک جاسوس در بازی مانده باشد، جاسوس‌ها برنده می‌شوند.'],
  ['شرایط برد', 'مأموران وقتی برنده‌اند که همه‌ی جاسوس‌ها حذف شوند. جاسوس‌ها با اعلام درست واژه یا اتمام زمان برنده می‌شوند.']
];

const rules = () => `
  ${screenHead({ title: 'قوانین بازی', kicker: 'راهنمای سریع' })}
  <p class="lede rules-intro">همه یک راز را می‌دانند، به‌جز جاسوس‌ها. این هشت بخش، کل بازی را توضیح می‌دهد.</p>
  ${ruleSections.map(([title, body], index) => `
    <details class="rule" ${index === 0 ? 'open' : ''}>
      <summary><span class="rule-index">${index + 1}</span><span>${title}</span>${icon('chevron', 'chev')}</summary>
      <div class="rule-body"><p>${body}</p></div>
    </details>`).join('')}
  <div class="mt-5">${btn({ action: 'nav:home', label: 'بازگشت', variant: 'btn-secondary' })}</div>`;

/* ---------- privacy overlay ---------- */
export const privacyOverlay = () => `
  <div class="privacy" role="alertdialog" aria-labelledby="privacyTitle" aria-describedby="privacyText">
    <div class="privacy-inner">
      <div class="seal" aria-hidden="true">${ICONS.lock}</div>
      <h2 id="privacyTitle">صفحه پنهان شد</h2>
      <p id="privacyText">برای ادامه، گوشی را به بازیکن مربوطه بده و مطمئن شو کسی به صفحه نگاه نمی‌کند.</p>
      <button type="button" class="btn btn-primary btn-block" data-action="privacy:continue">ادامه</button>
    </div>
  </div>`;

export const views = { home, setup, summary, handoff, reveal, play, accuse, vote, remind, end, rules };
