// Checks for the console lists: search in both languages, one control per filter,
// counts, pagers, plurals, and English mode showing no Arabic. Run against a real
// server:
//   node check_lists.mjs            (all checks)
//   VERBOSE=1 node check_lists.mjs  (every check, pass or fail)
import { spawn } from 'node:child_process';

const PORT = Number(process.env.PORT || 3199);
const BASE = `http://127.0.0.1:${PORT}`;
const results = [];
const jar = new Map();

function record(name, pass, detail = '') {
  results.push({ name, pass: !!pass, detail });
}

async function req(path, { method = 'GET', body, lang } = {}) {
  // the language cookie is set before the request, so a check that asks for Arabic
  // cannot inherit English from the request before it
  if (lang) jar.set('lang', lang);
  const headers = {};
  if (jar.size) headers.cookie = [...jar].map(([k, v]) => `${k}=${v}`).join('; ');
  if (body) headers['content-type'] = 'application/x-www-form-urlencoded';
  const res = await fetch(BASE + path, { method, headers, body, redirect: 'manual' });
  for (const raw of res.headers.getSetCookie ? res.headers.getSetCookie() : []) {
    const [pair] = raw.split(';');
    const idx = pair.indexOf('=');
    const name = pair.slice(0, idx).trim();
    const value = pair.slice(idx + 1).trim();
    if (value === '' || /Max-Age=0/i.test(raw)) jar.delete(name);
    else jar.set(name, value);
  }
  return { status: res.status, location: res.headers.get('location') || '', text: await res.text() };
}

const bodyOf = (html) => (/<tbody>([\s\S]*?)<\/tbody>/.exec(html) || ['', ''])[1];
const rowCount = (html) => (bodyOf(html).match(/<tr>/g) || []).length;
const countChips = (html) => [...html.matchAll(/class="chip">(?:عرض|Showing) ([\d,]+) (?:من|of) ([\d,]+)</g)].map((m) => ({
  shown: Number(m[1].replace(/,/g, '')),
  total: Number(m[2].replace(/,/g, '')),
}));
const countChip = (html) => countChips(html)[0] || null;
const pagerOf = (html) => {
  const m = /<nav class="pager"[\s\S]*?<\/nav>/.exec(html);
  if (!m) return null;
  const current = /class="page-num is-current"[^>]*>([\d,]+)</.exec(m[0]);
  const nums = [...m[0].matchAll(/class="page-num(?! is-current)"[^>]*>([\d,]+)</g)].map((x) => Number(x[1]));
  const links = [...m[0].matchAll(/href="([^"]*)"/g)].map((x) => x[1].replace(/&amp;/g, '&'));
  return {
    current: current ? Number(current[1]) : null,
    numbers: nums,
    links,
    prevOff: /page-step is-off[^>]*>السابق/.test(m[0]),
    nextOff: /page-step is-off[^>]*>التالي/.test(m[0]),
  };
};
const stripPill = (html) => html.replace(/<span class="lang-pill"[\s\S]*?<\/a>\s*<\/span>/g, '');
// a form field's value is the record itself (a company name, an address), so it is
// allowed to stay in Arabic; labels and text the reader sees are not.
const stripValues = (html) => html.replace(/value="[^"]*"/g, 'value=""');
const arabicIn = (html) => (stripValues(stripPill(html)).match(/[\u0600-\u06FF]+/g) || []).slice(0, 8);

// Arabic counts a noun by its number, so a count line is checked against the rule
// rather than against one expected string.
const NOUNS = {
  'موظف': { few: 'موظفين', many: 'موظف' },
  'إدارة': { few: 'إدارات', many: 'إدارة' },
  'قسيمة': { few: 'قسائم', many: 'قسيمة' },
  'تقييم': { few: 'تقييمات', many: 'تقييم' },
  'متقدم': { few: 'متقدمين', many: 'متقدم' },
  'وظيفة': { few: 'وظائف', many: 'وظيفة' },
  'يوم': { few: 'أيام', many: 'يوم' },
  'طلب': { few: 'طلبات', many: 'طلب' },
  'تسجيل': { few: 'تسجيلات', many: 'تسجيل' },
};
function pluralProblems(html) {
  const text = html
    .replace(/<script[\s\S]*?<\/script>/g, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/g, ' ')
    .replace(/\s+/g, ' ');
  const problems = [];
  for (const [many, forms] of Object.entries(NOUNS)) {
    const words = [forms.few, forms.many];
    for (const word of words) {
      const re = new RegExp(`(?<![:.\\d])(\\d[\\d,]*)\\s+${word}(?![\\u0600-\\u06FF])`, 'g');
      for (const m of text.matchAll(re)) {
        const n = Number(m[1].replace(/,/g, ''));
        if (n >= 3 && n <= 10 && word !== forms.few) problems.push(`${m[0]} (3-10 needs ${forms.few})`);
        if (n >= 11 && word !== forms.many) problems.push(`${m[0]} (11+ needs ${forms.many})`);
        if (n === 1 || n === 2) problems.push(`${m[0]} (1 and 2 do not take a digit and a noun)`);
      }
    }
  }
  return problems;
}

async function main() {
  const server = spawn(process.execPath, ['server.js'], { env: { ...process.env, PORT: String(PORT) }, stdio: ['ignore', 'pipe', 'pipe'] });
  server.stderr.on('data', (d) => {
    const text = String(d);
    if (!/ExperimentalWarning|trace-warnings/.test(text)) process.stderr.write(text);
  });
  await Promise.race([
    new Promise((resolve) => server.stdout.on('data', (d) => { if (/running on/.test(String(d))) resolve(); })),
    new Promise((r) => setTimeout(r, 8000)),
  ]);

  try {
    const login = await req('/login', { method: 'POST', body: 'email=admin%40hrcloud.app&password=admin1234' });
    record('login redirects into the console', login.status === 302 && login.location === '/app', `${login.status} ${login.location}`);

    const routes = ['/app', '/app/employees', '/app/attendance', '/app/leave', '/app/payroll', '/app/payslips', '/app/performance', '/app/recruitment', '/app/reports', '/app/admin'];

    // ---- 1. both languages, no Arabic in English, no placeholder text ------
    for (const route of routes) {
      const ar = await req(route, { lang: 'ar' });
      record(`AR ${route} 200`, ar.status === 200, String(ar.status));
      const en = await req(route + (route.includes('?') ? '&' : '?') + 'lang=en', { lang: 'en' });
      const leaks = arabicIn(en.text);
      record(`EN ${route} no Arabic`, leaks.length === 0, leaks.join(' | '));
      const bad = ['undefined', 'NaN', '[object Object]'].filter((s) => en.text.includes(s) || ar.text.includes(s));
      record(`${route} no placeholder text`, bad.length === 0, bad.join(','));
    }
    for (const route of ['/', '/login', '/m/employee']) {
      const en = await req(route + (route.includes('?') ? '&' : '?') + 'lang=en', { lang: 'en' });
      const leaks = arabicIn(en.text);
      record(`EN ${route} no Arabic`, leaks.length === 0, leaks.join(' | '));
    }

    // ---- 2. the language switch is in the console header -------------------
    for (const route of routes) {
      const page = await req(route, { lang: 'ar' });
      const inTopbar = /<div class="topbar-actions">[\s\S]*?lang-pill[\s\S]*?<\/header>/.test(page.text);
      record(`${route} header language switch`, inTopbar);
    }
    const sw = await req('/lang/en?next=%2Fapp%2Femployees%3Fq%3DMohamed');
    record('language switch keeps the query', sw.status === 302 && sw.location === '/app/employees?q=Mohamed', `${sw.status} ${sw.location}`);

    // ---- 3. one control per filter, one search box -------------------------
    for (const route of ['/app/employees', '/app/attendance', '/app/leave', '/app/payslips', '/app/performance', '/app/recruitment']) {
      const page = await req(route, { lang: 'ar' });
      const filters = /<div class="filters">([\s\S]*?)<\/div>/.exec(page.text);
      const selectsInFilters = filters ? (filters[1].match(/<select/g) || []).length : 0;
      const searchBoxes = (page.text.match(/class="list-tools"/g) || []).length;
      record(`${route} filters are chips only`, selectsInFilters === 0, String(selectsInFilters));
      record(`${route} has one search box`, searchBoxes === 1, String(searchBoxes));
    }

    // ---- 4. counts, rows and pagers agree ---------------------------------
    const listCases = [
      { route: '/app/employees', perPage: 60, total: 128 },
      { route: '/app/attendance', perPage: 60, total: 117 },
      { route: '/app/payslips', perPage: 60, total: 128 },
      { route: '/app/performance', perPage: 50, total: 90 },
      { route: '/app/leave', perPage: 50, total: 35 },
      { route: '/app/recruitment', perPage: 30, total: 46, chipIndex: 1 },
    ];
    for (const c of listCases) {
      const page = await req(c.route, { lang: 'ar' });
      const chips = countChips(page.text);
      const chip = chips[c.chipIndex || 0];
      const pages = Math.max(1, Math.ceil(c.total / c.perPage));
      record(`${c.route} states its total ${c.total}`, chip && chip.total === c.total, JSON.stringify(chips));
      record(`${c.route} states showing ${Math.min(c.perPage, c.total)} of ${c.total}`, chip && chip.shown === Math.min(c.perPage, c.total), JSON.stringify(chip));
      if (c.chipIndex === 1) {
        record(`${c.route} first list states its own total`, chips[0] && chips[0].total === 6, JSON.stringify(chips[0]));
      }
      const pager = pagerOf(page.text);
      if (pages > 1) {
        record(`${c.route} pager present`, !!pager);
        record(`${c.route} pager shows all ${pages} pages`, pager && pager.current === 1 && pager.numbers.length === pages - 1, JSON.stringify(pager && { current: pager.current, numbers: pager.numbers }));
        record(`${c.route} previous is off on page 1`, pager && pager.prevOff);
        const last = await req(`${c.route}?page=${pages}`, { lang: 'ar' });
        const lastChip = countChips(last.text)[c.chipIndex || 0];
        record(`${c.route} last page holds the rest`, lastChip && lastChip.shown === c.total - c.perPage * (pages - 1), JSON.stringify(lastChip));
        record(`${c.route} next is off on the last page`, pagerOf(last.text) && pagerOf(last.text).nextOff);
        const past = await req(`${c.route}?page=999`, { lang: 'ar' });
        record(`${c.route} page 999 clamps to ${pages}`, pagerOf(past.text) && pagerOf(past.text).current === pages, JSON.stringify(pagerOf(past.text) && pagerOf(past.text).current));
        for (const zero of ['0', '-4', 'abc']) {
          const first = await req(`${c.route}?page=${zero}`, { lang: 'ar' });
          record(`${c.route} page=${zero} lands on page 1`, pagerOf(first.text) && pagerOf(first.text).current === 1, JSON.stringify(pagerOf(first.text) && pagerOf(first.text).current));
        }
      } else {
        record(`${c.route} no pager when it fits`, !pager);
      }
    }

    // ---- 5. search: stored, folded, English, numeric ----------------------
    const searchCases = [
      { route: '/app/employees', q: 'محمد طارق', expect: (h) => bodyOf(h).includes('محمد طارق') },
      { route: '/app/employees', q: 'احمد', expect: (h) => rowCount(h) > 0 && rowCount(h) < 128 },
      { route: '/app/employees', q: 'أحمد', expect: (h) => rowCount(h) > 0 },
      { route: '/app/employees', q: 'Mohamed', expect: (h) => rowCount(h) > 0 },
      { route: '/app/employees', q: 'HR-1001', expect: (h) => rowCount(h) === 1 },
      { route: '/app/employees', q: '1001', expect: (h) => rowCount(h) === 1 },
      { route: '/app/employees', q: 'مهندس برمجيات', expect: (h) => rowCount(h) > 0 },
      { route: '/app/employees', q: 'Software Engineer', expect: (h) => rowCount(h) > 0 },
      { route: '/app/employees', q: 'zzzznothing', expect: (h) => rowCount(h) === 0 && /مفيش نتائج/.test(h) },
      { route: '/app/attendance', q: 'بصمة', expect: (h) => rowCount(h) > 0 },
      { route: '/app/attendance', q: 'Fingerprint', expect: (h) => rowCount(h) > 0 },
      { route: '/app/attendance', q: 'Mohamed', expect: (h) => rowCount(h) > 0 },
      { route: '/app/leave', q: 'سفر عائلي', expect: (h) => rowCount(h) > 0 },
      { route: '/app/leave', q: 'Family travel', expect: (h) => rowCount(h) > 0 },
      { route: '/app/leave', q: 'معلق', expect: (h) => rowCount(h) > 0 },
      { route: '/app/payslips', q: '18000', expect: (h) => rowCount(h) > 0 },
      { route: '/app/payslips', q: '18,000', expect: (h) => rowCount(h) > 0 },
      { route: '/app/payslips', q: 'Mohamed', expect: (h) => rowCount(h) > 0 },
      { route: '/app/performance', q: 'هذا الربع', expect: (h) => rowCount(h) > 0 },
      { route: '/app/performance', q: 'This quarter', expect: (h) => rowCount(h) > 0 },
      { route: '/app/performance', q: 'Needs better communication skills', expect: (h) => rowCount(h) > 0 },
      { route: '/app/recruitment', q: 'مهندس برمجيات', expect: (h) => countChips(h)[0] && countChips(h)[0].total > 0 },
      { route: '/app/recruitment', q: 'Software Engineer', expect: (h) => countChips(h)[0] && countChips(h)[0].total > 0 },
    ];
    for (const c of searchCases) {
      const page = await req(`${c.route}?q=${encodeURIComponent(c.q)}`, { lang: 'ar' });
      let ok = false;
      try { ok = c.expect(page.text); } catch { ok = false; }
      record(`${c.route} search "${c.q}"`, ok, JSON.stringify(countChips(page.text)));
    }

    // the same rows in either language
    const ar = await req('/app/employees?q=' + encodeURIComponent('مهندس برمجيات'), { lang: 'ar' });
    const en = await req('/app/employees?q=' + encodeURIComponent('Software Engineer'), { lang: 'ar' });
    record('Arabic and English search find the same rows', countChip(ar.text) && countChip(en.text) && countChip(ar.text).total === countChip(en.text).total, `${JSON.stringify(countChip(ar.text))} vs ${JSON.stringify(countChip(en.text))}`);

    // a search inside a filter, and links that keep both
    const combo = await req('/app/employees?department=3&q=Mohamed', { lang: 'ar' });
    record('search runs inside the department filter', countChip(combo.text) && countChip(combo.text).total > 0 && countChip(combo.text).total <= 21, JSON.stringify(countChip(combo.text)));
    record('search box keeps the filter it was run in', /name="department" value="3"/.test(combo.text));
    record('search box shows the term that ran', /name="q" value="Mohamed"/.test(combo.text));
    const chipLinks = [...combo.text.matchAll(/<a class="chip[^"]*" href="([^"]*)"/g)].map((m) => m[1].replace(/&amp;/g, '&'));
    record('filter chips keep the search', chipLinks.length > 0 && chipLinks.every((l) => l.includes('q=Mohamed')), chipLinks.join(' '));

    // a pager that carries both a filter and a search
    const paysMonth = (await req('/app/payslips', { lang: 'ar' })).text;
    const monthKey = /month=(\d{4}-\d{2})/.exec(paysMonth)[1];
    const paysPage2 = await req(`/app/payslips?month=${monthKey}&page=2`, { lang: 'ar' });
    const paysPager = pagerOf(paysPage2.text);
    record('pager links carry the month filter', paysPager && paysPager.links.every((l) => l.includes(`month=${monthKey}`)), paysPager ? paysPager.links.join(' ') : 'no pager');
    const broad = await req('/app/attendance?q=' + encodeURIComponent('حاضر'), { lang: 'ar' });
    const broadPager = pagerOf(broad.text);
    record('pager links carry the search', broadPager && broadPager.links.every((l) => l.includes('q=')), broadPager ? broadPager.links.join(' ') : 'no pager');
    const enPage = await req(`/app/payslips?month=${monthKey}&page=1&lang=en`, { lang: 'en' });
    const enPager = pagerOf(enPage.text);
    record('pager links carry the language', enPager && enPager.links.every((l) => l.includes('lang=en')), enPager ? enPager.links.join(' ') : 'no pager');
    record('English pager still states its total', countChip(enPage.text) && countChip(enPage.text).total === 128, JSON.stringify(countChip(enPage.text)));

    // ---- 6. a filter value that does not exist says so --------------------
    const bads = [
      { route: '/app/employees?department=99', expect: /لا توجد إدارة بهذا الرقم: 99/, rows: 0 },
      { route: '/app/employees?department=abc', expect: /لا توجد إدارة بهذا الرقم: abc/, rows: 0 },
      { route: '/app/leave?status=bogus', expect: /لا توجد حالة إجازة بهذا الاسم: bogus/, rows: 0 },
      { route: '/app/payslips?month=1999-01', expect: /لا توجد قسائم لهذا الشهر: 1999-01/, rows: 0 },
      { route: '/app/payroll?month=1999-01', expect: /لا توجد دورة مرتبات لهذا الشهر: 1999-01/, rows: 4 },
    ];
    for (const c of bads) {
      const page = await req(c.route, { lang: 'ar' });
      record(`${c.route} fails loudly`, c.expect.test(page.text), (page.text.match(/alert alert-error">([^<]*)</) || [])[1] || 'no alert');
      record(`${c.route} shows no rows for it`, rowCount(page.text) === c.rows, String(rowCount(page.text)));
      const enPage = await req(c.route + (c.route.includes('?') ? '&' : '?') + 'lang=en', { lang: 'en' });
      record(`${c.route} fails loudly in English`, /No (department|leave status|payslips|payroll run)/.test(enPage.text), (enPage.text.match(/alert alert-error">([^<]*)</) || [])[1] || 'no alert');
    }

    // ---- 7. plurals agree with their numbers ------------------------------
    for (const route of [...routes, '/', '/m/employee']) {
      const page = await req(route, { lang: 'ar' });
      const problems = pluralProblems(page.text);
      record(`${route} count lines agree with their numbers`, problems.length === 0, problems.slice(0, 5).join(' | '));
    }

    // ---- 8. error pages in both languages --------------------------------
    const missingAr = await req('/nope-nothing-here', { lang: 'ar' });
    const missingEn = await req('/nope-nothing-here?lang=en', { lang: 'en' });
    record('404 in Arabic', missingAr.status === 404 && /الصفحة غير موجودة/.test(missingAr.text), String(missingAr.status));
    record('404 in English', missingEn.status === 404 && /Page not found/.test(missingEn.text), String(missingEn.status));
    const appMissingAr = await req('/app/nope', { lang: 'ar' });
    const appMissingEn = await req('/app/nope?lang=en', { lang: 'en' });
    record('console 404 in Arabic', appMissingAr.status === 404 && /الصفحة غير موجودة/.test(appMissingAr.text), String(appMissingAr.status));
    record('console 404 in English', appMissingEn.status === 404 && /Page not found/.test(appMissingEn.text), String(appMissingEn.status));
  } finally {
    server.kill('SIGKILL');
  }

  const failed = results.filter((r) => !r.pass);
  if (process.env.VERBOSE) for (const r of results) console.log(`${r.pass ? 'ok  ' : 'FAIL'}  ${r.name}  ${r.detail}`);
  else for (const r of failed) console.log(`FAIL  ${r.name}  ${r.detail}`);
  console.log(`\n${results.length - failed.length}/${results.length} checks passed`);
  if (failed.length) process.exitCode = 1;
}

main().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
