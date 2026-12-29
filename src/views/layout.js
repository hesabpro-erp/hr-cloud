import { getSetting } from '../db.js';

// The shell draws the language switch, so it needs to know which language is
// showing and which URL to come back to. The server sets both before a render;
// rendering is synchronous, so the value cannot belong to another request.
let SHELL = { lang: 'ar', path: '/app' };
export function setShellContext(lang, path) {
  SHELL = { lang: lang === 'en' ? 'en' : 'ar', path: path || '/app' };
}
export function shellContext() {
  return SHELL;
}

// «عربي | EN» in the header: the language a reader is in is not a link, the other
// one is, and both carry the page they are on so the switch does not lose the
// filters, the search or the page number.
export function langSwitch() {
  const { lang, path } = SHELL;
  const href = (code) => `/lang/${code}?next=${encodeURIComponent(path)}`;
  return `<span class="lang-pill" role="group" aria-label="اللغة">
      ${I.globe}
      <a class="lang-opt${lang === 'ar' ? ' is-on' : ''}" href="${esc(href('ar'))}"${lang === 'ar' ? ' aria-current="true"' : ''}>عربي</a>
      <span class="lang-sep" aria-hidden="true">|</span>
      <a class="lang-opt${lang === 'en' ? ' is-on' : ''}" href="${esc(href('en'))}"${lang === 'en' ? ' aria-current="true"' : ''}>EN</a>
    </span>`;
}

export function esc(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function logo({ tone = 'dark', size = 26 } = {}) {
  const ink = tone === 'light' ? '#fff' : '#0b2540';
  return `<span class="logo"><svg width="${size}" height="${size}" viewBox="0 0 32 32" aria-hidden="true"><rect width="32" height="32" rx="9" fill="#16a34a"/><path d="M11 9.6v12.8M21 9.6v12.8M11 16h10" stroke="#fff" stroke-width="2.8" stroke-linecap="round" fill="none"/></svg><b style="color:${ink}">HR Cloud</b></span>`;
}

export function doc({ title, description = '', body, bodyClass = '', head = '' }) {
  return `<!doctype html>
<html lang="ar" dir="rtl">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<title>${esc(title)}</title>
<meta name="description" content="${esc(description)}" />
<link rel="preload" href="/fonts/Tajawal-700.woff2" as="font" type="font/woff2" crossorigin />
<link rel="stylesheet" href="/styles.css" />
<link rel="stylesheet" href="/overhaul.css" />
<link rel="stylesheet" href="/hr.css" />
<link rel="stylesheet" href="/guards.css" />
<link rel="icon" href="/favicon.svg" type="image/svg+xml" />
${head}
</head>
<body class="${esc(bodyClass)}">
${body}
</body>
</html>`;
}

export const I = {
  globe: '<svg class="globe" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c2.5 2.6 2.5 15.4 0 18M12 3c-2.5 2.6-2.5 15.4 0 18"/></svg>',
  home: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 10.6 12 3.4l9 7.2"/><path d="M5.4 9.4V20.6h13.2V9.4"/></svg>',
  users: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="9.4" cy="8.6" r="3.2"/><path d="M3.6 19.4c.8-3 3.2-4.6 5.8-4.6s5 1.6 5.8 4.6"/><path d="M16 5.9a3 3 0 0 1 0 5.6M17.4 15.2c1.7.5 2.8 1.9 3.2 3.9"/></svg>',
  badge: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3.4" y="5" width="17.2" height="14" rx="2.4"/><circle cx="9" cy="11" r="2.2"/><path d="M5.8 16.6c.5-1.6 1.7-2.4 3.2-2.4s2.7.8 3.2 2.4M15 10.4h3.2M15 13.6h3.2"/></svg>',
  clock: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="8.4"/><path d="M12 7.6V12l3.2 2"/></svg>',
  leave: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="4" y="5.4" width="16" height="14.6" rx="2.2"/><path d="M4 10h16M8.6 3.4v3.6M15.4 3.4v3.6M9.4 14.2l1.8 1.8 3.4-3.6"/></svg>',
  wallet: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 8.4h13.6A2.4 2.4 0 0 1 20 10.8v6.8a2.4 2.4 0 0 1-2.4 2.4H5.6A1.6 1.6 0 0 1 4 18.4z"/><path d="M4 8.4V6.6A1.6 1.6 0 0 1 5.6 5h10"/><circle cx="16" cy="14" r="1.2"/></svg>',
  receipt: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 3.6h12v16.8l-3-2-3 2-3-2-3 2z"/><path d="M9 8.4h6M9 12h6M9 15.6h3.4"/></svg>',
  star: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 4.2l2.4 4.9 5.4.8-3.9 3.8.9 5.3-4.8-2.5-4.8 2.5.9-5.3L4.2 9.9l5.4-.8z"/></svg>',
  recruit: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="9.6" cy="8.6" r="3.2"/><path d="M3.8 19.4c.8-3 3.2-4.6 5.8-4.6s5 1.6 5.8 4.6"/><path d="M17.4 8.2v5.6M14.6 11h5.6"/></svg>',
  chart: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 20V4"/><path d="M4 20h16"/><rect x="7" y="12" width="3" height="5"/><rect x="12" y="8.5" width="3" height="8.5"/><rect x="17" y="5.5" width="3" height="11.5"/></svg>',
  gear: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="3.2"/><path d="M12 3.6v2.2M12 18.2v2.2M4.6 12H6.8M17.2 12h2.2M6.8 6.8l1.6 1.6M15.6 15.6l1.6 1.6M17.2 6.8l-1.6 1.6M8.4 15.6l-1.6 1.6"/></svg>',
  bell: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6.5 10a5.5 5.5 0 0 1 11 0c0 4 1.4 5.4 2 6H4.5c.6-.6 2-2 2-6Z"/><path d="M10 19a2 2 0 0 0 4 0"/></svg>',
  qr: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="4" y="4" width="6" height="6" rx="1"/><rect x="14" y="4" width="6" height="6" rx="1"/><rect x="4" y="14" width="6" height="6" rx="1"/><path d="M14 14h2.6v2.6H14zM19 14h1M14 19h1M17.6 19H20v1.2"/></svg>',
  check: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="4.6" y="4.6" width="14.8" height="14.8" rx="3"/><path d="M8.4 12.2l2.6 2.6 4.6-5"/></svg>',
  user: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="8.4" r="3.6"/><path d="M4.8 20.2c1-3.6 3.8-5.4 7.2-5.4s6.2 1.8 7.2 5.4"/></svg>',
  building: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 20.4V5.6A1.6 1.6 0 0 1 5.6 4h6.8a1.6 1.6 0 0 1 1.6 1.6v14.8"/><path d="M14 10h4.4A1.6 1.6 0 0 1 20 11.6v8.8"/><path d="M3 20.6h18"/></svg>',
  pin: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 21s6.4-6 6.4-11A6.4 6.4 0 0 0 5.6 10c0 5 6.4 11 6.4 11Z"/><circle cx="12" cy="10" r="2.4"/></svg>',
};

export function publicNav({ active = '' } = {}) {
  const links = [
    ['/', 'الرئيسية'],
    ['/#employees', 'الموظفين'],
    ['/#attendance', 'الحضور'],
    ['/#payroll', 'المرتبات'],
  ];
  return `<header class="nav">
  <div class="nav-inner">
    <a class="brand" href="/">${logo({ size: 26 })}</a>
    <nav class="nav-links">
      ${links
        .map(([href, label]) => `<a href="${href}"${active === label ? ' class="nav-on"' : ''}>${label}</a>`)
        .join('\n      ')}
    </nav>
    <details class="nav-toggle">
      <summary aria-label="القائمة"><span class="burger"></span></summary>
      <nav class="nav-links-mobile">
        ${links.map(([href, label]) => `<a href="${href}">${label}</a>`).join('')}
      </nav>
    </details>
    <div class="nav-actions">
      <span class="lang-pill">${I.globe}<a href="/lang/ar" class="lang-opt">عربي</a><span class="lang-sep">|</span><a href="/lang/en" class="lang-opt">EN</a></span>
      <a class="btn" href="/login">دخول</a>
    </div>
  </div>
</header>`;
}

export function publicFooter() {
  const company = getSetting('company_name', 'HR Cloud');
  return `<footer class="footer">
  <div class="footer-inner">
    <div>
      <div class="brand" style="font-size:20px;margin-bottom:8px">${esc(company)}</div>
      <p style="color:#94a3b8;font-size:14px;line-height:1.9">إدارة الموظفين والحضور والإجازات والمرتبات للشركات المصرية، من 20 موظف لحد 2,000.</p>
    </div>
    <div>
      <h4>المنتج</h4>
      <a href="#attendance">الحضور</a>
      <a href="#payroll">المرتبات</a>
          </div>
    <div>
      <h4>الشركة</h4>
      <a href="/login">تسجيل الدخول</a>
      <a href="/">من نحن</a>
      <a href="/">اتصل بنا</a>
    </div>
    <div>
      <h4>تواصل</h4>
      <p style="color:#94a3b8;font-size:14px;line-height:2">${esc(getSetting('phone', '02 2345 6789'))}<br />${esc(getSetting('address', 'القاهرة الجديدة — التجمع الخامس'))}</p>
    </div>
  </div>
  <div class="footer-bottom">© ${new Date().getFullYear()} ${esc(company)} · كل الحقوق محفوظة</div>
</footer>`;
}

const NAV = [
  ['/app', 'الرئيسية', 'home'],
  ['/app/employees', 'دليل الموظفين', 'users'],
  ['/app/attendance', 'الحضور', 'clock'],
  ['/app/leave', 'الإجازات', 'leave'],
  ['/app/payroll', 'المرتبات', 'wallet'],
  ['/app/payslips', 'قسائم المرتب', 'receipt'],
  ['/app/performance', 'الأداء', 'star'],
  ['/app/recruitment', 'التوظيف', 'recruit'],
  ['/app/reports', 'التقارير', 'chart'],
  ['/app/admin', 'الإعدادات', 'gear'],
];

export function adminShell({ user, active, title, subtitle = '', body, actions = '' }) {
  const nav = NAV.map(
    ([href, label, icon]) =>
      `<a href="${href}"${active === href ? ' class="on"' : ''}>${I[icon]}<span>${esc(label)}</span></a>`
  ).join('\n        ');
  return doc({
    title: `${title} · HR Cloud`,
    description: subtitle,
    body: `<div class="shell">
  <aside class="sidebar">
    <div class="side-brand">${logo({ size: 26, tone: 'light' })}</div>
    <nav class="side-nav">
        ${nav}
    </nav>
    <div class="side-foot">
      <div class="avatar">${esc(user.name.slice(0, 1))}</div>
      <div>
        <div style="font-weight:700">${esc(user.name)}</div>
        <div style="font-size:12.5px;color:#a9d6ba">${esc(user.job_title)}</div>
      </div>
      <a href="/logout" class="btn btn-sm" style="margin-inline-start:auto;background:transparent;color:#d7f5e2;border:1px solid rgba(255,255,255,0.28)">خروج</a>
    </div>
  </aside>
  <div class="main">
    <header class="topbar">
      <div>
        <h1>${esc(title)}</h1>
        ${subtitle ? `<div class="cell-muted" style="font-size:13px;margin-top:2px">${esc(subtitle)}</div>` : ''}
      </div>
      <div class="topbar-actions">
        ${actions}
        <button class="icon-btn" type="button" title="التنبيهات">${I.bell}<span class="dot">5</span></button>
        ${langSwitch()}
        <div class="user-chip"><span class="avatar">${esc(user.name.slice(0, 1))}</span><span>${esc(user.name)}</span></div>
      </div>
    </header>
    <div class="content">
      ${body}
    </div>
  </div>
</div>`,
  });
}

export function flashBlock(flash = '', error = '') {
  if (error) return `<div class="alert alert-error">${esc(error)}</div>`;
  if (flash) return `<div class="alert alert-ok">${esc(flash)}</div>`;
  return '';
}
