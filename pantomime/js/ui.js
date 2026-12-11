/** Pantomime view templates — pure functions of the app state. */
import { CATEGORIES, DIFFICULTY_LABELS } from './data.js';
import { LIMITS, currentTurn, teamColors, totalTurns, turnsPlayed } from './engine.js';

export const esc = value => String(value).replace(/[&<>"']/g, ch => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
}[ch]));

const I = {
  masks: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3.5 7.5c2.6-2.6 8.4-2.6 11 0 .5 3.6-.7 6.8-5.5 8.3-4.8-1.5-6-4.7-5.5-8.3z"/><path d="M13 9c2.3-2.2 7.3-2.2 9 0 .4 3-.7 5.8-4.5 7.1-2.7-.9-4.1-2.8-4.5-5.3"/></svg>',
  users: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="9" cy="8.5" r="3.4"/><path d="M3.5 19.5c.6-3.2 2.8-4.8 5.5-4.8s4.9 1.6 5.5 4.8"/><path d="M15.5 5.4a3.2 3.2 0 0 1 0 6.2"/><path d="M17.2 14.9c2 .4 3.3 1.9 3.7 4.3"/></svg>',
  clock: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="8.8"/><path d="M12 7v5.3l3.2 1.9"/></svg>',
  check: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m5 12.5 4.6 4.6L19 7.6"/></svg>',
  skip: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m5 6 6 6-6 6"/><path d="m13 6 6 6-6 6"/></svg>',
  arrow: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 12H5"/><path d="m11 18-6-6 6-6"/></svg>',
  plus: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>',
  minus: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M5 12h14"/></svg>',
  trash: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 7h16"/><path d="M9 7V5h6v2"/><path d="m6 7 .8 12.2a1 1 0 0 0 1 .8h8.4a1 1 0 0 0 1-.8L18 7"/></svg>',
  play: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M8 5.4c0-.7.8-1.1 1.4-.8l9 6.2c.6.4.6 1.2 0 1.6l-9 6.2c-.6.4-1.4 0-1.4-.8z"/></svg>',
  trophy: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M8 4h8v5a4 4 0 0 1-8 0z"/><path d="M8 5H5v2a3 3 0 0 0 3 3M16 5h3v2a3 3 0 0 1-3 3"/><path d="M12 13v4M9 20h6"/></svg>',
  lock: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="4.5" y="10.5" width="15" height="10" rx="2.5"/><path d="M8 10.5V8a4 4 0 0 1 8 0v2.5"/></svg>',
  eye: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2.8 12S6.2 6.4 12 6.4 21.2 12 21.2 12 17.8 17.6 12 17.6 2.8 12 2.8 12z"/><circle cx="12" cy="12" r="2.8"/></svg>',
  home: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m4 10.6 8-6.4 8 6.4V19a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1z"/><path d="M9.6 20v-5.4h4.8V20"/></svg>',
  rules: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="8.8"/><path d="M9.6 9.4a2.5 2.5 0 1 1 3.4 2.4c-.7.3-1 .9-1 1.7"/><path d="M12 16.8h.01"/></svg>',
  star: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m12 3.4 2.6 5.3 5.9.8-4.3 4.1 1 5.8-5.2-2.7-5.2 2.7 1-5.8L3.5 9.5l5.9-.8z"/></svg>',
  zap: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M13.2 2.8 4.8 13.4h6l-1.1 7.8 9.4-11.2h-6.2z"/></svg>',
  heart: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 20.2S4 15.4 4 9.8a4.3 4.3 0 0 1 8-2.4 4.3 4.3 0 0 1 8 2.4c0 5.6-8 10.4-8 10.4z"/></svg>',
  refresh: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 11a8 8 0 1 0-2.3 5.7"/><path d="M20 4v7h-7"/></svg>'
};

export const icon = name => I[name] || '';

const btn = ({ action, value = '', label, variant = 'btn-primary', iconName = '', disabled = false, extra = '' }) => `
  <button type="button" class="btn ${variant}" data-action="${action}"${value !== '' ? ` data-value="${esc(value)}"` : ''}${disabled ? ' disabled' : ''}${extra}>
    ${iconName ? icon(iconName) : ''}<span>${label}</span>
  </button>`;

const TEAM_SYMBOLS = ['star', 'zap', 'heart', 'masks'];
const teamSymbol = index => icon(TEAM_SYMBOLS[index % TEAM_SYMBOLS.length]);

const teamColor = index => teamColors(index);

function timerText(ms) {
  const total = Math.max(0, Math.ceil(ms / 1000));
  return `${String(Math.floor(total / 60)).padStart(2, '0')}:${String(total % 60).padStart(2, '0')}`;
}

const settingStepper = ({ setting, label, meta, action, display, unit, index, total }) => {
  const canDec = index > 0;
  const canInc = index < total - 1;
  const ticks = Array.from({ length: total }, (_, tick) =>
    `<span class="${tick <= index ? 'is-on' : ''}"></span>`).join('');
  return `
    <div class="setting-block setting-stepper-block" data-setting="${setting}">
      <div class="setting-head">
        <span class="setting-label">${label}</span>
        <span class="setting-meta">${meta}</span>
      </div>
      <div class="setting-stepper" role="group" aria-label="${label}">
        <button type="button" class="step-btn" data-action="${action}:dec" aria-label="کاهش ${label}" ${canDec ? '' : 'disabled'}>${I.minus}</button>
        <output class="step-value" aria-live="polite" aria-atomic="true"><b>${display}</b><span>${unit}</span></output>
        <button type="button" class="step-btn" data-action="${action}:inc" aria-label="افزایش ${label}" ${canInc ? '' : 'disabled'}>${I.plus}</button>
      </div>
      <div class="step-track" aria-hidden="true">${ticks}</div>
    </div>`;
};

export const CATEGORY_PAGE_SIZE = 6;

const categoryPageWindow = (total, page) => {
  const pages = Math.max(1, Math.ceil(total / CATEGORY_PAGE_SIZE));
  const current = Math.min(Math.max(0, Number(page) || 0), pages - 1);
  const start = current * CATEGORY_PAGE_SIZE;
  return { pages, current, start, end: Math.min(total, start + CATEGORY_PAGE_SIZE) };
};

const categoryPager = ({ action, pages, current, start, end, total, label }) => pages > 1 ? `
  <div class="category-pager" role="group" aria-label="${label}">
    <button type="button" class="pager-btn" data-action="${action}" data-value="-1" ${current <= 0 ? 'disabled' : ''}>قبلی</button>
    <span class="pager-copy">${start + 1}–${end} از ${total} · صفحه ${current + 1} از ${pages}</span>
    <button type="button" class="pager-btn" data-action="${action}" data-value="1" ${current >= pages - 1 ? 'disabled' : ''}>بعدی</button>
  </div>` : '';

function scoreboard(state, { compact = false } = {}) {
  const turn = currentTurn(state.game);
  return `
  <div class="panto-scores ${compact ? 'compact' : ''}">
    ${state.game.config.teams.map((team, index) => `
      <div class="score-chip ${turn && turn.teamIndex === index ? 'active' : ''}" style="--team:${teamColor(index)}">
        <span class="score-symbol" aria-hidden="true">${teamSymbol(index)}</span><span class="score-name">${esc(team.name)}</span>
        <span class="score-value">${state.game.scores[index]}</span>
      </div>`).join('')}
  </div>`;
}

/* ------------------------------------------------------------------ setup */
function setup(state) {
  const { config, errors } = state;
  const step = state.setupStep || 1;
  const activeTeam = Math.min(state.activeTeam || 0, config.teams.length - 1);
  const team = config.teams[activeTeam];
  const mode = config.categoryMode === 'turn' ? 'turn' : 'all';
  const totalWords = CATEGORIES.reduce((sum, category) => sum + category.words.length, 0);

  const teamTabs = config.teams.map((entry, index) => `
    <button type="button" class="team-tab ${index === activeTeam ? 'is-active' : ''}" style="--team:${teamColor(index)}"
      data-action="team:focus" data-value="${index}" aria-pressed="${index === activeTeam}">
      <span class="team-symbol" aria-hidden="true">${teamSymbol(index)}</span>
      <span class="team-tab-copy"><b>${esc(entry.name)}</b><small>${entry.players.length} بازیکن</small></span>
    </button>`).join('');

  const categoryWindow = categoryPageWindow(CATEGORIES.length, state.categoryPage);
  const categories = CATEGORIES.slice(categoryWindow.start, categoryWindow.end).map(category => `
    <button type="button" class="cat-chip" data-action="config:category" data-value="${category.id}" aria-pressed="${config.categories.includes(category.id)}">
      ${esc(category.name)} <small>${category.words.length}</small>
    </button>`).join('');

  const teamsStep = `
    <section class="panel wizard-panel" aria-labelledby="teamsTitle">
      <div class="panel-head">
        <h2 id="teamsTitle">تیم‌ها و بازیکنان</h2>
        <div class="mini-stepper" role="group" aria-label="تعداد تیم‌ها">
          <button type="button" class="mini-btn" data-action="teams:less" aria-label="حذف تیم" ${config.teams.length <= LIMITS.minTeams ? 'disabled' : ''}>${I.minus}</button>
          <span class="num">${config.teams.length}</span>
          <button type="button" class="mini-btn" data-action="teams:more" aria-label="افزودن تیم" ${config.teams.length >= LIMITS.maxTeams ? 'disabled' : ''}>${I.plus}</button>
        </div>
      </div>

      <div class="team-tabs" data-count="${config.teams.length}" role="group" aria-label="انتخاب تیم">${teamTabs}</div>

      <section class="team-editor wizard-team" style="--team:${teamColor(activeTeam)}" aria-label="ویرایش ${esc(team.name)}">
        <div class="team-editor-head">
          <span class="team-dot" aria-hidden="true"></span>
          <label class="sr-only" for="team-name-${activeTeam}">نام تیم ${activeTeam + 1}</label>
          <input class="input team-name" id="team-name-${activeTeam}" data-action="team:name" data-team="${activeTeam}" value="${esc(team.name)}" maxlength="18" placeholder="نام تیم">
          <span class="chip chip-cyan">${team.players.length} بازیکن</span>
        </div>
        <div class="player-editor-list">
          ${team.players.map((name, playerIndex) => `
            <div class="player-editor">
              <label class="sr-only" for="player-${activeTeam}-${playerIndex}">نام بازیکن ${playerIndex + 1} ${esc(team.name)}</label>
              <input class="input" id="player-${activeTeam}-${playerIndex}" data-action="team:player" data-team="${activeTeam}" data-player="${playerIndex}" value="${esc(name)}" maxlength="18" placeholder="نام بازیکن">
              <button type="button" class="mini-btn" data-action="team:removePlayer" data-team="${activeTeam}" data-player="${playerIndex}" aria-label="حذف بازیکن" ${team.players.length <= LIMITS.minPlayersPerTeam ? 'disabled' : ''}>${I.trash}</button>
            </div>`).join('')}
        </div>
        <button type="button" class="mini-btn add-player" data-action="team:addPlayer" data-team="${activeTeam}" ${team.players.length >= LIMITS.maxPlayersPerTeam ? 'disabled' : ''}>${I.plus}<span>افزودن بازیکن</span></button>
      </section>

      <p class="wizard-note">با تب‌های بالا بین تیم‌ها جابه‌جا شوید. هر تیم دست‌کم یک بازیکن دارد.</p>
    </section>`;

  const durationIndex = Math.max(0, LIMITS.durations.indexOf(config.duration));
  const roundIndex = Math.max(0, LIMITS.rounds.indexOf(config.rounds));
  const difficultyIndex = Math.max(0, LIMITS.difficultyOptions.indexOf(config.difficulty));
  const difficultyLabel = config.difficulty === 'all' ? 'همه' : DIFFICULTY_LABELS[config.difficulty];

  const timeStep = `
    <section class="panel wizard-panel" aria-labelledby="timeTitle">
      <div class="panel-head"><h2 id="timeTitle">زمان و دورها</h2><span class="note">با دکمه‌های کم و زیاد تنظیم کن</span></div>
      ${settingStepper({
        setting: 'duration',
        label: 'زمان هر نوبت',
        meta: 'هر فشار ۳۰ ثانیه',
        action: 'config:duration',
        display: config.duration,
        unit: 'ثانیه',
        index: durationIndex,
        total: LIMITS.durations.length
      })}
      ${settingStepper({
        setting: 'rounds',
        label: 'تعداد دورها',
        meta: 'هر فشار یک دور',
        action: 'config:rounds',
        display: config.rounds,
        unit: 'دور',
        index: roundIndex,
        total: LIMITS.rounds.length
      })}
      <p class="wizard-note">در هر دور، هر تیم یک نوبت دارد و بازیکنِ نمایش بین اعضای تیم می‌چرخد.</p>
    </section>`;

  const scoreStep = `
    <section class="panel wizard-panel" aria-labelledby="scoreTitle">
      <div class="panel-head"><h2 id="scoreTitle">سختی و امتیاز</h2><span class="note">قواعد امتیازدهی</span></div>
      ${settingStepper({
        setting: 'difficulty',
        label: 'سطح سختی',
        meta: '۴ گزینه',
        action: 'config:difficulty',
        display: difficultyLabel,
        unit: 'سطح',
        index: difficultyIndex,
        total: LIMITS.difficultyOptions.length
      })}
      ${settingStepper({
        setting: 'skips',
        label: 'رد کردن واژه',
        meta: config.skips === 0 ? 'غیرفعال' : 'در هر نوبت',
        action: 'config:skips',
        display: config.skips,
        unit: 'بار',
        index: config.skips,
        total: LIMITS.maxSkips + 1
      })}
      <label class="switch-row">
        <span class="switch"><input type="checkbox" data-action="config:penalty" ${config.penalty ? 'checked' : ''}><span class="switch-track" aria-hidden="true"></span></span>
        <span><b>جریمه‌ی رد</b><small>هر رد، یک امتیاز کم می‌کند</small></span>
      </label>
    </section>`;

  const wordsStep = `
    <section class="panel wizard-panel" aria-labelledby="wordsTitle">
      <div class="panel-head"><h2 id="wordsTitle">واژه‌ها</h2><span class="note">${totalWords} واژه در ${CATEGORIES.length} دسته</span></div>

      <div class="setting-block">
        <span class="setting-label">نحوه‌ی انتخاب دسته</span>
        <div class="seg-row mode-row" role="group" aria-label="نحوه‌ی انتخاب دسته">
          <button type="button" class="seg" data-action="config:categoryMode" data-value="all" aria-pressed="${mode === 'all'}">همه‌ی دسته‌ها</button>
          <button type="button" class="seg" data-action="config:categoryMode" data-value="turn" aria-pressed="${mode === 'turn'}">انتخاب در نوبت</button>
        </div>
        <p class="wizard-note">${mode === 'all'
          ? `در هر نوبت دسته به‌صورت تصادفی از میان همه‌ی ${CATEGORIES.length} دسته انتخاب می‌شود و واژه از همان دسته می‌آید.`
          : 'بازیکنِ نوبت، پیش از دیدن واژه یکی از دسته‌های انتخابی زیر را انتخاب می‌کند.'}</p>
      </div>

      ${mode === 'turn' ? `
        <div class="setting-block">
          <span class="setting-label">دسته‌های قابل انتخاب در نوبت</span>
          <div class="cat-grid" role="group" aria-label="دسته‌های قابل انتخاب">${categories}</div>
          ${categoryPager({
            action: 'config:categoryPage',
            pages: categoryWindow.pages,
            current: categoryWindow.current,
            start: categoryWindow.start,
            end: categoryWindow.end,
            total: CATEGORIES.length,
            label: 'صفحه‌بندی دسته‌های واژه'
          })}
          <p class="wizard-note">دست‌کم یک دسته باید فعال بماند؛ انتخاب نهایی را بازیکنِ نوبت انجام می‌دهد.</p>
        </div>` : `
        <div class="mode-summary">
          <span class="chip mode-chip">${I.star} تصادفی از همه‌ی دسته‌ها</span>
          <span class="chip">${CATEGORIES.length} دسته · ${totalWords} واژه</span>
        </div>`}

      ${errors.length ? `<div class="form-errors" role="alert">${errors.map(message => `<p>${esc(message)}</p>`).join('')}</div>` : ''}
    </section>`;

  const stepLabels = ['تیم‌ها', 'زمان', 'امتیاز', 'واژه‌ها'];
  const progress = stepLabels.map((label, index) => {
    const number = index + 1;
    return `<button type="button" class="setup-step ${number === step ? 'is-active' : ''} ${number < step ? 'is-done' : ''}"
      data-action="setup:step" data-value="${number}" aria-current="${number === step ? 'step' : 'false'}">
      <span class="setup-step-num">${number}</span><span>${label}</span>
    </button>`;
  }).join('');

  return `
  <section class="view setup-wizard" id="view-root">
    <div class="page-head wizard-head">
      <h1>تنظیمات پانتومیم</h1>
      <p class="muted small">چهار مرحله‌ی کوتاه؛ بدون اسکرول بین بخش‌ها. همه‌چیز تا شروع قابل تغییر است.</p>
    </div>

    <nav class="setup-steps" aria-label="مراحل تنظیمات">${progress}</nav>

    <div class="setup-stage" data-step="${step}">
      ${step === 1 ? teamsStep : step === 2 ? timeStep : step === 3 ? scoreStep : wordsStep}
    </div>

    <div class="setup-nav">
      <button type="button" class="btn btn-ghost btn-sm" data-action="setup:step" data-value="${step - 1}" ${step === 1 ? 'disabled' : ''}>${I.arrow} مرحله قبل</button>
      <span class="setup-nav-copy">مرحله ${step} از ${stepLabels.length}</span>
      ${step < stepLabels.length
        ? `<button type="button" class="btn btn-primary btn-sm" data-action="setup:step" data-value="${step + 1}">مرحله بعد ${I.arrow}</button>`
        : btn({ action: 'game:start', label: 'شروع نمایش', iconName: 'play' })}
    </div>
  </section>`;
}

/* ------------------------------------------------------------------ intro */
function intro(state) {
  const { game } = state;
  const { config, order } = game;
  return `
  <section class="view" id="view-root">
    <div class="page-head center">
      <span class="chip chip-green">${I.users} همه آماده‌اند</span>
      <h1>تیم‌ها را بشناسید</h1>
      <p class="lede" style="margin-inline:auto">${config.rounds} دور، ${config.teams.length} تیم و هر نوبت ${config.duration} ثانیه. نوبتِ اول با تیم ${esc(config.teams[0].name)} است.</p>
    </div>

    <div class="intro-grid">
      ${config.teams.map((team, index) => `
        <article class="panel team-intro" style="--team:${teamColor(index)}">
          <span class="team-dot" aria-hidden="true"></span>
          <span class="team-symbol" aria-hidden="true">${teamSymbol(index)}</span>
          <h2>${esc(team.name)}</h2>
          <p class="tiny muted">${team.players.length} بازیکن</p>
          <div class="chips">${team.players.map(name => `<span class="chip">${esc(name)}</span>`).join('')}</div>
        </article>`).join('')}
    </div>

    <div class="panel" style="margin-top:16px">
      <h2 style="font-size:1.05rem">ترتیب نوبت‌ها</h2>
      <ol class="order-list">
        ${order.slice(0, 12).map((turn, index) => `
          <li><span class="order-num">${index + 1}</span><span class="order-team" style="--team:${teamColor(turn.teamIndex)}">${esc(config.teams[turn.teamIndex].name)}</span><span class="order-player">${esc(turn.playerName)}</span></li>`).join('')}
        ${order.length > 12 ? `<li class="order-more">و ${order.length - 12} نوبت دیگر…</li>` : ''}
      </ol>
    </div>

    <div class="panto-start">
      ${btn({ action: 'game:begin', label: 'شروع نوبت اول', iconName: 'play' })}
      ${btn({ action: 'game:backSetup', label: 'تغییر تنظیمات', variant: 'btn-ghost' })}
    </div>
  </section>`;
}

/* ------------------------------------------------------------------ handoff */
function handoff(state) {
  const turn = currentTurn(state.game);
  const team = state.game.config.teams[turn.teamIndex];
  return `
  <section class="view handoff" id="view-root">
    <p class="kicker">پیش از نمایش واژه</p>
    <div class="actor-seal" style="--team:${teamColor(turn.teamIndex)}">
      <span class="actor-initials">${esc(turn.playerName.charAt(0))}</span>
    </div>
    <h1>نوبت ${esc(turn.playerName)}</h1>
    <p class="lede center">گوشی را فقط به ${esc(turn.playerName)} از ${esc(team.name)} بده.</p>
    <ul class="handoff-list">
      <li>${I.eye}<span>واژه را فقط بازیکنِ نوبت می‌بیند؛ تیمت به صفحه نگاه نکند.</span></li>
      <li>${I.lock}<span>بعد از دیدن، صفحه پنهان می‌شود و بعد تایمر شروع می‌شود.</span></li>
    </ul>
    <div class="panto-start">
      ${btn({ action: 'game:ready', label: 'واژه را ببینم', iconName: 'eye' })}
      <p class="tiny muted">دور ${turn.round} از ${state.game.config.rounds} · تیم ${turn.teamIndex + 1} از ${state.game.config.teams.length}</p>
    </div>
  </section>`;
}

/* ------------------------------------------------------------------ category choice */
function category(state) {
  const { game } = state;
  const turn = currentTurn(game);
  const team = game.config.teams[turn.teamIndex];
  const options = state.categoryChoices || [];
  const choiceWindow = categoryPageWindow(options.length, state.choicePage);
  const visibleOptions = options.slice(choiceWindow.start, choiceWindow.end);
  return `
  <section class="view category-view" id="view-root">
    <div class="page-head center wizard-head">
      <h1>دسته را انتخاب کن</h1>
      <p class="lede" style="margin-inline:auto">${esc(team.name)} · ${esc(turn.playerName)}</p>
      <p class="muted small">واژه به‌صورت تصادفی از دسته‌ی انتخابی و بدون تکرار در این بازی انتخاب می‌شود.</p>
    </div>

    <div class="category-picker" role="group" aria-label="انتخاب دسته">
      ${visibleOptions.map(entry => `
        <button type="button" class="category-option" data-action="category:choose" data-value="${entry.id}">
          <span class="category-option-mark" aria-hidden="true">${I.star}</span>
          <span class="category-option-name">${esc(entry.name)}</span>
          <small>${entry.count} واژه</small>
        </button>`).join('')}
    </div>

    ${categoryPager({
      action: 'category:page',
      pages: choiceWindow.pages,
      current: choiceWindow.current,
      start: choiceWindow.start,
      end: choiceWindow.end,
      total: options.length,
      label: 'صفحه‌بندی انتخاب دسته'
    })}

    <p class="tiny muted center category-privacy">بعد از انتخاب، واژه فقط در صفحه‌یخصوصی بازیکن نمایش داده می‌شود.</p>
  </section>`;
}

/* ------------------------------------------------------------------ reveal */
function reveal(state) {
  const { game } = state;
  const turn = currentTurn(game);
  const word = game.currentWord;
  return `
  <section class="view" id="view-root">
    <div class="page-head center" style="padding-bottom:8px">
      <span class="chip chip-amber">${I.lock} خصوصی</span>
      <h1 style="font-size:1.35rem">واژه‌ی نوبت ${esc(turn.playerName)}</h1>
      <p class="tiny muted">فقط بازیکنِ نوبت، صفحه را ببیند.</p>
    </div>

    ${word ? `
      <div class="word-card" id="secretWord">
        <span class="word-cat">${esc(CATEGORY_NAME(word.category))} · ${DIFFICULTY_LABELS[word.difficulty]}</span>
        <strong class="word-text">${esc(word.text)}</strong>
        <span class="word-hint">با دست و بدن نشان بده؛ حرف نزن!</span>
      </div>` : `
      <div class="word-card"><strong class="word-text" style="font-size:1.2rem">واژه‌ای باقی نمانده است</strong></div>`}

    <div class="panto-start">
      ${btn({ action: 'game:beginTurn', label: 'آماده‌ام · شروع تایمر', iconName: 'play' })}
      <p class="tiny muted">${esc(game.config.teams[turn.teamIndex].name)} · نوبت ${game.orderIndex + 1} از ${totalTurns(game)}</p>
    </div>
  </section>`;
}

const CATEGORY_NAME = id => (CATEGORIES.find(category => category.id === id) || { name: '' }).name;

/* ------------------------------------------------------------------ active */
function active(state) {
  const { game, timerRemainingMs, timerTotalMs, busy } = state;
  const turn = currentTurn(game);
  const word = game.currentWord;
  const low = timerRemainingMs <= 10000;
  const timerState = timerRemainingMs <= 5000 ? 'critical' : low ? 'warning' : 'normal';
  const skipsLeft = Math.max(0, game.config.skips - game.turn.skipped);

  return `
  <section class="view active-turn" id="view-root">
    <div class="turn-top">
      <div>
        <span class="kicker">دور ${turn.round} · نوبت ${game.orderIndex + 1} از ${totalTurns(game)}</span>
        <h1 style="font-size:1.25rem">${esc(game.config.teams[turn.teamIndex].name)} · ${esc(turn.playerName)}</h1>
      </div>
      <span class="chip chip-green">${I.users} ${game.turn.correct} درست</span>
    </div>

    <div class="timer-block" id="timerBlock" data-state="${timerState}">
      <div class="timer-value" id="timerValue" aria-live="off">${timerText(timerRemainingMs)}</div>
      <div class="timer-bar" aria-hidden="true"><i id="timerBar" style="width:${Math.max(0, Math.min(100, (timerRemainingMs / Math.max(1, timerTotalMs)) * 100))}%"></i></div>
    </div>

    ${word ? `
      <div class="word-card active ${state.feedback ? `feedback-${state.feedback}` : ''}" id="secretWord">
        <span class="word-cat">${esc(CATEGORY_NAME(word.category))} · ${DIFFICULTY_LABELS[word.difficulty]}</span>
        <strong class="word-text">${esc(word.text)}</strong>
        <span class="word-hint">فقط بازیکنِ نوبت ببیند</span>
      </div>` : `
      <div class="word-card"><strong class="word-text" style="font-size:1.1rem">واژه‌ای برای نمایش نیست</strong></div>`}

    <div class="turn-actions">
      <button type="button" class="btn btn-primary turn-correct" data-action="turn:correct" ${busy ? 'disabled' : ''}>${I.check}<span>درست</span></button>
      <button type="button" class="btn btn-amber" data-action="turn:skip" ${busy || skipsLeft === 0 ? 'disabled' : ''}>${I.skip}<span>رد کن <small>${skipsLeft} باقی</small></span></button>
    </div>
    <div class="turn-foot">
      <button type="button" class="btn btn-ghost btn-sm" data-action="turn:end">پایان نوبت</button>
      <span class="tiny muted">${game.config.penalty ? 'جریمه‌ی رد فعال است' : 'رد کردن بدون جریمه'}</span>
    </div>
  </section>`;
}

/* ------------------------------------------------------------------ turn end */
function turnEnd(state) {
  const { game } = state;
  const turn = currentTurn(game);
  const isLast = game.orderIndex + 1 >= totalTurns(game);
  return `
  <section class="view" id="view-root">
    <div class="page-head center">
      <span class="chip" style="--team:${teamColor(turn.teamIndex)};border-color:${teamColor(turn.teamIndex)}">${I.clock} نوبت تمام شد</span>
      <h1 style="font-size:clamp(1.5rem,4vw,2rem)">${esc(game.config.teams[turn.teamIndex].name)}</h1>
      <p class="lede" style="margin-inline:auto">${esc(turn.playerName)} این نوبت ${game.turn.correct} واژه را درست نشان داد.</p>
    </div>

    <div class="turn-stats">
      <div class="stat"><span>درست</span><b class="num">${game.turn.correct}</b></div>
      <div class="stat"><span>رد</span><b class="num">${game.turn.skipped}</b></div>
      <div class="stat ${game.turn.points >= 0 ? 'good' : 'bad'}"><span>امتیاز نوبت</span><b class="num">${game.turn.points >= 0 ? '+' : ''}${game.turn.points}</b></div>
    </div>

    ${scoreboard(state)}

    <div class="panto-start">
      ${isLast ? btn({ action: 'turn:toEnd', label: 'دیدن نتیجه‌ی نهایی', iconName: 'trophy' }) : btn({ action: 'turn:next', label: 'نوبت بعد', iconName: 'arrow' })}
      <p class="tiny muted">${isLast ? 'همه‌ی نوبت‌ها انجام شد.' : 'گوشی را به تیم بعدی بدهید.'}</p>
    </div>
  </section>`;
}

/* ------------------------------------------------------------------ end */
function end(state) {
  const { game } = state;
  const result = game.result;
  const winners = result.winners.map(index => game.config.teams[index].name);
  const ranked = game.config.teams
    .map((team, index) => ({ team, index, score: game.scores[index] }))
    .sort((a, b) => b.score - a.score);
  const winnerLabel = result.tie ? 'مساوی شد!' : `${esc(winners[0])} برنده شد!`;

  return `
  <section class="view" id="view-root">
    <div class="end-hero">
      <div class="confetti" aria-hidden="true">
        ${Array.from({ length: 18 }, (_, i) => `<i style="--x:${(i * 37 + 11) % 100}%;--d:${(i % 9) * 0.28}s;--r:${(i * 47) % 360}deg;--c:${['var(--theme-primary)', 'var(--theme-accent)', 'var(--theme-secondary)', 'var(--theme-tertiary)'][i % 4]}"></i>`).join('')}
      </div>
      <div class="trophy">${I.trophy}</div>
      <h1>${winnerLabel}</h1>
      <p class="lede" style="margin-inline:auto">${result.tie ? 'امتیاز تیم‌ها برابر شد؛ بازی مساوی تمام شد.' : `با ${result.max} امتیاز بعد از ${game.config.rounds} دور.`}</p>
    </div>

    <div class="final-board">
      ${ranked.map(({ team, index, score }, rank) => `
        <div class="final-row ${result.winners.includes(index) ? 'winner' : ''}" style="--team:${teamColor(index)}">
          <span class="rank">${rank + 1}</span>
          <span class="team-name">${esc(team.name)}</span>
          <span class="final-score num">${score}</span>
        </div>`).join('')}
    </div>

    <div class="end-meta">
      <span class="chip">${I.users} ${game.config.teams.reduce((n, t) => n + t.players.length, 0)} بازیکن</span>
      <span class="chip">${I.clock} ${game.config.rounds} دور · ${game.config.duration} ثانیه</span>
    </div>

    <div class="panto-start">
      ${btn({ action: 'game:restart', label: 'بازی دوباره', iconName: 'refresh' })}
      ${btn({ action: 'game:backSetup', label: 'تنظیمات جدید', variant: 'btn-ghost' })}
      <a class="btn btn-ghost" href="../">${I.home} بازگشت به خانه</a>
    </div>
  </section>`;
}

export const views = { setup, intro, handoff, category, reveal, active, turnEnd, end };
