/**
 * DOURHAMI hub — hash-routed dashboard, settings and help.
 * Game documents are separate pages that share css/platform.css.
 */
const VIEW = document.getElementById('view');
const INSTALL_BTN = document.getElementById('installBtn');
const TOAST = document.getElementById('toast');

const APP_VERSION = '2.1.0';
const SETTINGS_KEY = 'dourhami.settings.v1';
const DEFAULT_SETTINGS = { sound: true };

const ICONS = {
  skyline: '<svg class="art-backdrop" viewBox="0 0 400 220" fill="none" aria-hidden="true"><defs><linearGradient id="moonG" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#F7F1EC" stop-opacity=".9"/><stop offset="1" stop-color="#D6AD67" stop-opacity=".25"/></linearGradient></defs><circle cx="318" cy="54" r="30" fill="url(#moonG)" opacity=".5"/><circle cx="318" cy="54" r="44" stroke="#D6AD67" stroke-opacity=".18"/><g fill="#100D16" opacity=".92"><path d="M0 220V132h28v-22h20v22h18v-40h14v-18h16v18h14v40h22v-28h20v28h26v-54h16v-20h14v20h18v54h24v-34h22v34h20v-16h16v16h20v88z"/></g><g fill="#D6AD67" opacity=".5"><rect x="34" y="150" width="8" height="10"/><rect x="52" y="166" width="8" height="10"/><rect x="132" y="146" width="8" height="10"/><rect x="150" y="170" width="8" height="10"/><rect x="236" y="146" width="8" height="10"/><rect x="254" y="162" width="8" height="10"/><rect x="322" y="152" width="8" height="10"/><rect x="342" y="168" width="8" height="10"/><rect x="364" y="146" width="8" height="10"/></g><path d="M0 220h400" stroke="#D6AD67" stroke-opacity=".4"/></svg>',
  radar: '<svg class="art-backdrop" viewBox="0 0 400 220" fill="none" aria-hidden="true"><g stroke="#25B7C5" stroke-opacity=".3"><circle cx="200" cy="110" r="38"/><circle cx="200" cy="110" r="72"/><circle cx="200" cy="110" r="108" stroke-dasharray="2 6"/><path d="M200 110V18M200 110l72 52M200 110H92M200 110l-58 66"/></g><path d="M200 110 296 170A108 108 0 0 0 308 110Z" fill="#25B7C5" opacity=".08"/><circle cx="200" cy="110" r="107" stroke="#25B7C5" stroke-opacity=".45" stroke-dasharray="3 9"/><g fill="#F2A541"><circle cx="244" cy="76" r="3"/><circle cx="158" cy="142" r="2.5"/><circle cx="272" cy="128" r="2"/></g><g fill="#F2A541" opacity=".55"><circle cx="244" cy="76" r="9"/><circle cx="158" cy="142" r="7"/></g><path d="M20 24h34M20 24v34M380 196h-34M380 196v-34" stroke="#A9BBC8" stroke-opacity=".35"/></svg>',
  geometry: '<svg class="art-backdrop" viewBox="0 0 400 220" fill="none" aria-hidden="true"><g opacity=".8"><path d="M52 44l14 14-14 14-14-14z" stroke="#FFB84D" stroke-width="1.5" fill="#FFB84D" fill-opacity=".14"/><circle cx="338" cy="46" r="17" stroke="#FF6F7D" stroke-opacity=".8"/><circle cx="338" cy="46" r="29" stroke="#FF6F7D" stroke-opacity=".3"/><path d="M300 178l34-58 34 58z" fill="#8C69E8" fill-opacity=".3" stroke="#8C69E8"/><path d="M64 174l28-48 28 48z" fill="#39C9B4" fill-opacity=".25" stroke="#39C9B4" stroke-dasharray="4 5"/><path d="M0 38 400 0M0 150 400 112" stroke="#FFB84D" stroke-opacity=".12"/><g fill="#FFB84D"><rect x="176" y="34" width="5" height="5" transform="rotate(25 178 36)"/><rect x="250" y="160" width="4" height="4" transform="rotate(40 252 162)"/><circle cx="120" cy="60" r="2" fill="#39C9B4"/></g></g></svg>',
  fedora: '<svg viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><ellipse cx="32" cy="44" rx="22" ry="5.4"/><path d="M16.5 44c0-15 3-24 15.5-24s15.5 9 15.5 24"/><path d="M16.8 36.4c4.2 2.2 26.2 2.2 30.4 0" stroke-width="3.2"/></svg>',
  spy: '<svg viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="27" cy="27" r="15.5" opacity=".7"/><path d="m38.5 38.5 11.5 11.5"/><path d="M27 18.5a8.5 8.5 0 0 0-4.6 15.6l-1.4 6.4a1 1 0 0 0 1 1.2h9.9a1 1 0 0 0 1-1.2l-1.4-6.4A8.5 8.5 0 0 0 27 18.5z" stroke-width="2.2"/></svg>',
  masks: '<svg viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M10 20c6-6.4 20-6.4 25 0 1.2 8-1.6 15.6-12.5 19C11.6 35.6 8.8 28 10 20z"/><path d="M32 24c5.4-5.6 17-5.6 21.5 0 1 7-1.4 13.6-10.8 16.6C33.4 37.6 31 31 32 24z" opacity=".75"/><ellipse cx="18.5" cy="25" rx="1.9" ry="2.6" fill="currentColor" stroke="none"/><ellipse cx="26.5" cy="25" rx="1.9" ry="2.6" fill="currentColor" stroke="none"/><path d="M18 32.5c2.6 2.2 5.6 2.2 8.2 0" stroke-width="2"/><ellipse cx="40.5" cy="28" rx="1.6" ry="2.2" fill="currentColor" stroke="none"/><ellipse cx="47" cy="28" rx="1.6" ry="2.2" fill="currentColor" stroke="none"/><path d="M41 34c2 1.6 4.4 1.6 6.4 0" stroke-width="1.9"/></svg>',
  install: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 4v10"/><path d="m8 10 4 4 4-4"/><path d="M5 19h14"/></svg>',
  arrow: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 12H5"/><path d="m11 18-6-6 6-6"/></svg>',
  users: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="9" cy="8.5" r="3.4"/><path d="M3.5 19.5c.6-3.2 2.8-4.8 5.5-4.8s4.9 1.6 5.5 4.8"/><path d="M15.5 5.4a3.2 3.2 0 0 1 0 6.2"/><path d="M17.2 14.9c2 .4 3.3 1.9 3.7 4.3"/></svg>',
  clock: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="8.8"/><path d="M12 7v5.3l3.2 1.9"/></svg>',
  offline: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 8.8a13 13 0 0 1 16 0"/><path d="M7 12.4a8.6 8.6 0 0 1 10 0"/><path d="M9.8 16a4.3 4.3 0 0 1 4.4 0"/><path d="M12 19.4h.01"/></svg>',
  shield: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3.4 19 6v6c0 4.1-3 6.9-7 8.6-4-1.7-7-4.5-7-8.6V6z"/><path d="m8.8 12.1 2.2 2.2 4.2-4.3"/></svg>',
  device: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="6.5" y="2.6" width="11" height="18.8" rx="2.6"/><path d="M10.5 18.6h3"/></svg>',
  spark: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m12 3 2.2 6.2L20.4 12l-6.2 2.2L12 20.4 9.8 14.2 3.6 12l6.2-2.8z"/></svg>'
};

let deferredPrompt = null;
let settings = loadSettings();

function loadSettings() {
  try {
    const raw = JSON.parse(localStorage.getItem(SETTINGS_KEY) || '{}');
    return { ...DEFAULT_SETTINGS, ...(raw && typeof raw === 'object' ? raw : {}) };
  } catch {
    return { ...DEFAULT_SETTINGS };
  }
}
function saveSettings() {
  try { localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings)); } catch { /* ignore */ }
}

function toast(message) {
  if (!TOAST) return;
  TOAST.textContent = message;
  TOAST.classList.add('is-visible');
  window.clearTimeout(toast._t);
  toast._t = window.setTimeout(() => TOAST.classList.remove('is-visible'), 2400);
}

/* ------------------------------------------------------------------ views */
const FA_DIGITS = '۰۱۲۳۴۵۶۷۸۹';
const faNum = value => String(value).replace(/\d/g, digit => FA_DIGITS[digit]);

const GAMES = [
  {
    cls: 'mafia',
    theme: 'mafia',
    backdrop: ICONS.skyline,
    art: ICONS.fedora,
    genre: 'معمایی · نقش مخفی · بقا',
    latin: 'MAFIA',
    meta: 'شب‌های پرونده',
    title: 'مافیا',
    players: '۶ تا ۱۲ نفر',
    desc: 'نقش پنهان بگیرید. مافیا در تاریکی می‌کشد، شهر در روز قضاوت می‌کند و پزشک و کارآگاه وسط معرکه‌اند.',
    time: '۳۰ تا ۶۰ دقیقه',
    href: 'mafia/',
    cta: 'باز کردن پرونده'
  },
  {
    cls: 'spy',
    theme: 'spy',
    backdrop: ICONS.radar,
    art: ICONS.spy,
    genre: 'جاسوسی · استدلال اجتماعی',
    latin: 'SPYFALL',
    meta: 'واژه‌ی مخفی',
    title: 'جاسوس',
    players: '۳ تا ۲۰ نفر',
    desc: 'همه یک واژه و موضوع را می‌دانند، جز جاسوس‌ها. با سؤال‌های غیرمستقیم واژه را پنهان نگه دارید و جاسوس‌ها را پیدا کنید.',
    time: '۱۵ تا ۳۰ دقیقه',
    href: 'spyfall/',
    cta: 'شروع پرس‌وجو'
  },
  {
    cls: 'pantomime',
    theme: 'pantomime',
    backdrop: ICONS.geometry,
    art: ICONS.masks,
    genre: 'مهمانی · نمایش · هیجان',
    latin: 'PANTOMIME',
    meta: 'نمایش بی‌صدا',
    title: 'پانتومیم',
    players: '۲ تا ۴ تیم',
    desc: 'بدون حرف زدن، با دست و بدن واژه را نشان بدهید و تیمتان را به امتیاز برسانید. مسابقه‌ی خنده و اشاره‌های عجیب.',
    time: '۱۵ دقیقه',
    href: 'pantomime/',
    cta: 'شروع نمایش'
  }
];

function gameCard({ cls, theme, backdrop, art, latin, title, genre, desc, players, time, href, cta, meta }) {
  return `
  <a class="game-card ${cls}" data-theme="${theme}" href="${href}">
    <div class="game-card-art">
      ${backdrop || ''}
      <span class="art-orb" aria-hidden="true"></span>
      <span class="art-orb small" aria-hidden="true"></span>
      <span class="art-emblem" aria-hidden="true">${art}</span>
      <span class="art-slab"><b>${latin}</b><span>${meta}</span></span>
    </div>
    <div class="game-card-body">
      <h2>${title} <span class="fa">${players}</span></h2>
      <span class="genre">${genre}</span>
      <p>${desc}</p>
      <div class="game-card-foot">
        <span class="meta">${ICONS.clock}${time}</span>
        <span class="game-card-cta">${cta} ${ICONS.arrow}</span>
      </div>
    </div>
  </a>`;
}

function gamesCarousel() {
  const slides = GAMES.map((game, index) => `
    <li class="game-slide ${index === 0 ? 'is-active' : ''}" data-title="${game.title}"
      role="group" aria-roledescription="اسلاید" aria-label="بازی ${faNum(index + 1)} از ${faNum(GAMES.length)}: ${game.title}">
      ${gameCard(game)}
    </li>`).join('');

  const dots = GAMES.map((game, index) => `
    <button type="button" class="game-dot ${index === 0 ? 'is-active' : ''}" data-action="games:goto" data-value="${index}"
      aria-label="نمایش بازی ${game.title}" ${index === 0 ? 'aria-current="true"' : ''}></button>`).join('');

  return `
  <section class="games-carousel" id="games" data-index="0" aria-label="انتخاب بازی">
    <div class="games-carousel-head">
      <h2>انتخاب بازی</h2>
      <p class="games-carousel-status" id="gamesStatus" aria-live="polite">${GAMES[0].title} · ${faNum(1)} از ${faNum(GAMES.length)}</p>
    </div>

    <div class="games-viewport">
      <ul class="games-track">${slides}</ul>
    </div>

    <div class="games-carousel-nav">
      <button type="button" class="carousel-btn" data-action="games:prev" aria-label="بازی قبلی" disabled>
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m9 18 6-6-6-6"/></svg>
        <span>بازی قبلی</span>
      </button>
      <div class="games-dots" role="group" aria-label="انتخاب مستقیم بازی">${dots}</div>
      <button type="button" class="carousel-btn" data-action="games:next" aria-label="بازی بعدی">
        <span>بازی بعدی</span>
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m15 18-6-6 6-6"/></svg>
      </button>
    </div>
  </section>`;
}

function viewHome() {
  return `
  <section class="view" id="view-root">
    <div class="hero">
      <div class="hero-grid">
        <div class="hero-copy">
          <span class="hero-kicker">${ICONS.spark} سه بازی گروهی · یک دستگاه · بدون اینترنت</span>
          <h1>یک شب، سه بازی،<br><em>یک گوشی.</em></h1>
          <p class="hero-lede">دورهمی جمعی از بازی‌های مافیای مخفی، جاسوس و پانتومیم است. نقش‌ها را مخفیانه ببینید، گوشی را دست‌به‌دست بدهید و بازی را روی همین دستگاه جلو ببرید.</p>
          <div class="hero-actions">
            <a class="btn btn-primary" href="#games">${ICONS.spark} انتخاب بازی</a>
            <a class="btn btn-ghost" href="#/help">راهنمای بازی‌ها</a>
          </div>
        </div>
        <div class="hero-visual" aria-hidden="true">
          <div class="hero-plate">
            <span class="plate-glow"></span>
            <span class="plate-ring"></span>
            <span class="plate-token token-a">${ICONS.fedora}</span>
            <span class="plate-token token-b">${ICONS.spy}</span>
            <span class="plate-token token-c">${ICONS.masks}</span>
            <span class="plate-caption">ONE PHONE · THREE GAMES</span>
          </div>
        </div>
      </div>
    </div>

    ${gamesCarousel()}

    <section class="section" aria-label="ویژگی‌های پلتفرم">
      <div class="section-head">
        <h2>یک پلتفرم، سه حالت بازی</h2>
        <p>طراحی‌شده برای گوشی، دورهمی و بدون اینترنت</p>
      </div>
      <div class="feature-grid">
        <div class="feature">
          <span class="feature-ico">${ICONS.shield}</span>
          <div><b>نقش‌ها مخفی می‌مانند</b><span>کارت‌ها فقط در نوبت خودشان نمایش داده می‌شوند و بعد پاک می‌شوند.</span></div>
        </div>
        <div class="feature">
          <span class="feature-ico">${ICONS.device}</span>
          <div><b>گوشی دست‌به‌دست</b><span>همه روی یک دستگاه بازی می‌کنند؛ صفحه‌ی تحویل، حریم بازی را حفظ می‌کند.</span></div>
        </div>
        <div class="feature">
          <span class="feature-ico">${ICONS.offline}</span>
          <div><b>بدون اینترنت</b><span>بعد از اولین بازدید نصب کنید؛ همه‌ی بازی‌ها آفلاین اجرا می‌شوند.</span></div>
        </div>
      </div>
    </section>

    <section class="section">
      <div class="panel" style="display:flex;align-items:center;justify-content:space-between;gap:20px;flex-wrap:wrap">
        <div>
          <h2 style="font-size:1.2rem">دورهمی را نصب کنید</h2>
          <p class="muted small" style="margin-top:4px">روی صفحه‌ی خانه‌تان بماند و بدون اینترنت باز شود.</p>
        </div>
        <div style="display:flex;gap:10px;flex-wrap:wrap">
          <button type="button" class="btn btn-primary" data-install>${ICONS.install} نصب برنامه</button>
          <a class="btn btn-ghost" href="#/help">راهنمای نصب</a>
        </div>
      </div>
    </section>
  </section>`;
}

function viewSettings() {
  return `
  <section class="view" id="view-root">
    <div class="page-head">
      <a class="btn btn-ghost btn-sm back" href="#/">${ICONS.arrow} بازگشت به خانه</a>
      <h1 style="font-size:clamp(1.7rem,3.6vw,2.4rem)">تنظیمات</h1>
      <p class="muted">تنظیمات مشترک پلتفرم. تنظیمات هر بازی داخل همان بازی هم قابل تغییر است.</p>
    </div>

    <div class="card-grid" style="grid-template-columns:1fr">
      <section class="panel" aria-labelledby="prefsTitle">
        <h2 id="prefsTitle" style="font-size:1.1rem;margin-bottom:6px">ترجیحات</h2>
        <div class="setting-row">
          <div class="copy"><b>صدای بازی‌ها</b><span>افکت‌های کوتاه مافیا و جاسوس. صدای پانتومیم جداگانه کنترل می‌شود.</span></div>
          <label class="switch">
            <input type="checkbox" id="soundSwitch" ${settings.sound ? 'checked' : ''}>
            <span class="switch-track" aria-hidden="true"></span>
            <span class="sr-only">صدای بازی‌ها</span>
          </label>
        </div>
        <div class="setting-row">
          <div class="copy"><b>نصب روی دستگاه</b><span>دورهمی را مثل یک برنامه نصب کنید و آفلاین باز کنید.</span></div>
          <button type="button" class="btn btn-primary btn-sm" data-install>${ICONS.install} نصب</button>
        </div>
      </section>

      <section class="panel" aria-labelledby="dataTitle">
        <h2 id="dataTitle" style="font-size:1.1rem;margin-bottom:6px">داده‌ها</h2>
        <div class="setting-row">
          <div class="copy"><b>پاک‌کردن داده‌های محلی</b><span>تنظیمات، بازی نیمه‌تمام مافیا و آخرین تنظیمات بازی‌ها پاک می‌شوند. نقش‌ها و واژه‌های جاسوس هرگز ذخیره نمی‌شوند.</span></div>
          <button type="button" class="btn btn-danger btn-sm" id="clearData">پاک کن</button>
        </div>
        <div class="setting-row">
          <div class="copy"><b>نسخه برنامه</b><span class="tiny" style="direction:ltr;display:block;color:var(--muted)">v${APP_VERSION}</span></div>
          <span class="chip chip-green">آفلاین آماده</span>
        </div>
      </section>
    </div>
  </section>`;
}

function viewHelp() {
  return `
  <section class="view" id="view-root">
    <div class="page-head">
      <a class="btn btn-ghost btn-sm back" href="#/">${ICONS.arrow} بازگشت به خانه</a>
      <h1 style="font-size:clamp(1.7rem,3.6vw,2.4rem)">راهنما و نصب</h1>
      <p class="muted">قواعد کوتاه هر بازی، نصب روی دستگاه و اجرای آفلاین.</p>
    </div>

    <section class="section" style="margin-top:0" aria-labelledby="gamesHelp">
      <div class="section-head"><h2 id="gamesHelp">قواعد کوتاه بازی‌ها</h2></div>
      <div class="help-grid">
        <article class="help-card">
          <h3>${ICONS.fedora} مافیا</h3>
          <p>۶ تا ۱۲ نفر. هر نفر مخفیانه یک نقش می‌گیرد: مافیا، پزشک، کارآگاه یا شهروند.</p>
          <ul>
            <li>شب: مافیا یک نفر را حذف می‌کند، پزشک نجات می‌دهد، کارآگاه بازجویی می‌کند.</li>
            <li>روز: نتیجه اعلام می‌شود، بحث می‌کنید و مخفیانه رأی می‌دهید.</li>
            <li>برد: مافیا با برابر شدن تعداد، شهر با حذف همه‌ی مافیاها برنده می‌شود.</li>
          </ul>
        </article>
        <article class="help-card">
          <h3>${ICONS.spy} جاسوس</h3>
          <p>۳ تا ۲۰ نفر با ۱ تا ۴ جاسوس. موضوع و واژه‌ی مخفی تصادفی انتخاب می‌شوند.</p>
          <ul>
            <li>مأمورها موضوع و واژه را می‌بینند؛ جاسوس‌ها هیچ‌کدام را نمی‌دانند.</li>
            <li>به نوبت سؤال غیرمستقیم بپرسید و جاسوس را پیدا کنید.</li>
            <li>جاسوس اگر واژه را شفاهی درست بگوید، دکمه‌ی «ثبت برد جاسوس» را بزنید.</li>
            <li>با اتمام زمان یا لو نرفتن جاسوس‌ها، جاسوس برنده است.</li>
          </ul>
        </article>
        <article class="help-card">
          <h3>${ICONS.masks} پانتومیم</h3>
          <p>۲ تا ۴ تیم. بازیکن نوبت‌دار واژه را تنها می‌بیند و با اشاره و حرکت نشان می‌دهد.</p>
          <ul>
            <li>حرف زدن و نوشتن ممنوع است؛ فقط دست و بدن.</li>
            <li>تیم در زمان مشخص حدس می‌زند؛ دکمه‌ی «درست» امتیاز می‌دهد.</li>
            <li>«رد کن» با محدودیت تعداد، به واژه‌ی بعدی می‌برد.</li>
            <li>بعد از دورهای تعیین‌شده، تیم با بیشترین امتیاز برنده است.</li>
          </ul>
        </article>
        <article class="help-card">
          <h3>${ICONS.shield} حریم بازی</h3>
          <p>همه روی یک گوشی بازی می‌کنید. صفحه‌ی تحویل قبل از هر نقش می‌گوید گوشی را به چه کسی بدهید.</p>
          <ul>
            <li>کارت هر بازیکن فقط بعد از لمس او باز می‌شود.</li>
            <li>با پنهان‌سازی یا رفتن به پس‌زمینه، اطلاعات پاک می‌شود.</li>
            <li>هیچ نقشی در حافظه یا آدرس صفحه ذخیره نمی‌شود.</li>
          </ul>
        </article>
      </div>
    </section>

    <section class="section" aria-labelledby="installHelp">
      <div class="section-head"><h2 id="installHelp">نصب روی دستگاه</h2><p>PWA بدون فروشگاه برنامه</p></div>
      <div class="help-grid">
        <article class="help-card">
          <h3>${ICONS.install} اندروید و رایانه</h3>
          <ol>
            <li>صفحه را در Chrome یا Edge باز کنید.</li>
            <li>دکمه‌ی «نصب برنامه» را در نوار بالا بزنید یا از منوی مرورگر «نصب برنامه» را انتخاب کنید.</li>
            <li>پس از نصب، دورهمی مثل یک برنامه باز می‌شود و آفلاین کار می‌کند.</li>
          </ol>
        </article>
        <article class="help-card">
          <h3>${ICONS.device} آیفون و آیپد</h3>
          <ol>
            <li>صفحه را در Safari باز کنید.</li>
            <li>دکمه‌ی اشتراک‌گذاری (مربع با فلش) را بزنید.</li>
            <li>«افزودن به صفحه خانه» را انتخاب کنید.</li>
            <li>سپس آیکن دورهمی را از صفحه‌ی خانه باز کنید؛ بازی‌ها آفلاین اجرا می‌شوند.</li>
          </ol>
        </article>
      </div>
    </section>

    <section class="section">
      <div class="panel">
        <h2 style="font-size:1.15rem">آفلاین و به‌روزرسانی</h2>
        <p class="muted small" style="margin-top:6px;max-width:64ch">همه‌ی دارایی‌های برنامه بعد از اولین بارگذاری در حافظه‌ی مرورگر ذخیره می‌شوند؛ به‌همین‌دلیل بدون اینترنت هم بازی‌ها باز می‌شوند. وقتی نسخه‌ی جدید منتشر شود، در بازدید بعدی به‌طور خودکار جایگزین می‌شود. برای دریافت مطمئن نسخه‌ی جدید، یک‌بار صفحه را ببندید و دوباره باز کنید.</p>
      </div>
    </section>
  </section>`;
}

const ROUTES = {
  '': { render: viewHome, title: 'دورهمی — پلتفرم بازی‌های مهمانی', nav: 'home' },
  '/': { render: viewHome, title: 'دورهمی — پلتفرم بازی‌های مهمانی', nav: 'home' },
  '/help': { render: viewHelp, title: 'راهنما و نصب — دورهمی', nav: 'help' },
  '/settings': { render: viewSettings, title: 'تنظیمات — دورهمی', nav: 'settings' }
};

function currentPath() {
  const hash = window.location.hash || '#/';
  const path = hash.replace(/^#/, '');
  return path === '' ? '/' : path;
}

function render() {
  const path = currentPath();
  const route = ROUTES[path] || ROUTES['/'];
  VIEW.innerHTML = route.render();
  document.title = route.title;
  document.querySelectorAll('[data-nav]').forEach(el => {
    const active = el.dataset.nav === route.nav;
    if (active) el.setAttribute('aria-current', 'page');
    else el.removeAttribute('aria-current');
  });
  VIEW.focus({ preventScroll: true });
  window.scrollTo({ top: 0, behavior: 'instant' in window ? 'instant' : 'auto' });
  if (window.location.hash === '#games') {
    window.setTimeout(() => document.getElementById('games')?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 60);
  }
  bindViewEvents();
}

/* ------------------------------------------------------------------ games carousel */
let gamesIndex = 0;

function updateGamesCarousel() {
  const carousel = document.getElementById('games');
  if (!carousel) return;
  const track = carousel.querySelector('.games-track');
  const viewport = carousel.querySelector('.games-viewport');
  const slides = [...carousel.querySelectorAll('.game-slide')];
  if (!track || !viewport || !slides.length) return;

  const last = slides.length - 1;
  gamesIndex = Math.min(last, Math.max(0, gamesIndex));

  // Slide the active card into view: centered between neighbours, flush at the ends.
  const rtl = getComputedStyle(track).direction === 'rtl';
  const slideWidth = slides[0].getBoundingClientRect().width;
  const gap = parseFloat(getComputedStyle(track).columnGap) || 0;
  const step = slideWidth + gap;
  const viewWidth = viewport.clientWidth;
  const trackWidth = slides.length * slideWidth + (slides.length - 1) * gap;
  const offset = Math.min(
    Math.max(0, trackWidth - viewWidth),
    Math.max(0, gamesIndex * step - (viewWidth - slideWidth) / 2)
  );
  track.style.transform = `translateX(${rtl ? offset : -offset}px)`;

  carousel.dataset.index = String(gamesIndex);
  slides.forEach((slide, index) => {
    const active = index === gamesIndex;
    slide.classList.toggle('is-active', active);
    const link = slide.querySelector('a.game-card');
    if (link) {
      if (active) link.removeAttribute('tabindex');
      else link.setAttribute('tabindex', '-1');
    }
    slide.classList.toggle('is-clickable', !active);
  });

  const prev = carousel.querySelector('[data-action="games:prev"]');
  const next = carousel.querySelector('[data-action="games:next"]');
  if (prev) prev.disabled = gamesIndex <= 0;
  if (next) next.disabled = gamesIndex >= last;

  carousel.querySelectorAll('[data-action="games:goto"]').forEach(dot => {
    const active = Number(dot.dataset.value) === gamesIndex;
    dot.classList.toggle('is-active', active);
    if (active) dot.setAttribute('aria-current', 'true');
    else dot.removeAttribute('aria-current');
  });

  const status = carousel.querySelector('.games-carousel-status');
  if (status) {
    status.textContent = `${slides[gamesIndex].dataset.title} · ${faNum(gamesIndex + 1)} از ${faNum(slides.length)}`;
  }
}

function bindGamesCarousel() {
  const carousel = document.getElementById('games');
  if (!carousel) return;

  carousel.querySelectorAll('[data-action]').forEach(button => {
    button.addEventListener('click', () => {
      const action = button.dataset.action;
      if (action === 'games:prev') gamesIndex -= 1;
      else if (action === 'games:next') gamesIndex += 1;
      else if (action === 'games:goto') gamesIndex = Number(button.dataset.value) || 0;
      else return;
      updateGamesCarousel();
    });
  });

  // A peeking side card jumps to its game instead of opening it.
  carousel.querySelectorAll('.game-slide').forEach((slide, index) => {
    slide.addEventListener('click', event => {
      if (index === gamesIndex) return;
      event.preventDefault();
      gamesIndex = index;
      updateGamesCarousel();
    });
  });

  carousel.addEventListener('keydown', event => {
    if (event.altKey || event.ctrlKey || event.metaKey) return;
    if (event.key === 'ArrowLeft') gamesIndex += 1;
    else if (event.key === 'ArrowRight') gamesIndex -= 1;
    else if (event.key === 'Home') gamesIndex = 0;
    else if (event.key === 'End') gamesIndex = GAMES.length - 1;
    else return;
    event.preventDefault();
    updateGamesCarousel();
  });

  updateGamesCarousel();
}

function bindViewEvents() {
  VIEW.querySelectorAll('[data-install]').forEach(button => {
    button.addEventListener('click', () => startInstall());
  });
  const sound = document.getElementById('soundSwitch');
  if (sound) {
    sound.addEventListener('change', () => {
      settings.sound = sound.checked;
      saveSettings();
      try {
        localStorage.setItem('mafia.sound', settings.sound ? '1' : '0');
        localStorage.setItem('spyfall.sound', settings.sound ? '1' : '0');
      } catch { /* ignore */ }
      toast(settings.sound ? 'صدای بازی‌ها روشن شد' : 'صدای بازی‌ها خاموش شد');
    });
  }
  const clear = document.getElementById('clearData');
  if (clear) clear.addEventListener('click', clearLocalData);
  bindGamesCarousel();
}

let carouselResizeTimer = 0;
window.addEventListener('resize', () => {
  window.clearTimeout(carouselResizeTimer);
  carouselResizeTimer = window.setTimeout(updateGamesCarousel, 120);
});

function clearLocalData() {
  const dialog = document.getElementById('confirmDialog');
  if (!dialog) return;
  const finish = () => {
    try {
      ['mafia.state.v1', 'mafia.sound', 'spyfall.state.v2', 'spyfall.sound',
        'dourhami.settings.v1', 'pantomime.config.v1', 'pantomime.wordHistory.v1']
        .forEach(key => localStorage.removeItem(key));
      settings = { ...DEFAULT_SETTINGS };
      saveSettings();
    } catch { /* ignore */ }
    dialog.close();
    render();
    toast('داده‌های محلی پاک شد');
  };
  const onClick = event => {
    const target = event.target.closest('[data-confirm]');
    if (!target) return;
    dialog.removeEventListener('click', onClick);
    if (target.dataset.confirm === 'yes') finish();
    else dialog.close();
  };
  dialog.addEventListener('click', onClick);
  dialog.showModal();
}

function startInstall() {
  const dialog = document.getElementById('installDialog');
  const now = document.getElementById('installNow');
  if (now) now.hidden = !deferredPrompt;
  if (dialog) dialog.showModal();
}

function runNativeInstall() {
  if (!deferredPrompt) return;
  const prompt = deferredPrompt;
  deferredPrompt = null;
  const now = document.getElementById('installNow');
  if (now) now.hidden = true;
  prompt.prompt();
  prompt.userChoice.finally(() => {
    document.getElementById('installDialog')?.close();
    INSTALL_BTN.hidden = true;
  });
}

/* ------------------------------------------------------------------ boot */
window.addEventListener('beforeinstallprompt', event => {
  event.preventDefault();
  deferredPrompt = event;
  INSTALL_BTN.hidden = false;
});

window.addEventListener('appinstalled', () => {
  INSTALL_BTN.hidden = true;
  toast('دورهمی روی دستگاه نصب شد');
});

INSTALL_BTN.addEventListener('click', startInstall);
document.getElementById('installNow')?.addEventListener('click', runNativeInstall);

document.querySelectorAll('dialog').forEach(dialog => {
  dialog.addEventListener('click', event => {
    if (event.target === dialog) dialog.close();
    if (event.target.closest('[data-close-dialog]')) dialog.close();
  });
});

if (window.matchMedia('(display-mode: standalone)').matches || navigator.standalone) {
  INSTALL_BTN.hidden = true;
}

if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('sw.js').catch(() => {});
  });
}

window.addEventListener('hashchange', render);
render();
