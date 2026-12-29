import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { one, all, run, isSeeded } from './src/db.js';
import { seed } from './src/seed.js';
import { verifyPassword, signSession, readSession, hashPassword } from './src/auth.js';
import * as q from './src/queries.js';
import { landingPage } from './src/views/landing.js';
import { loginPage } from './src/views/login.js';
import { doc, setShellContext } from './src/views/layout.js';
import { LANGS, langOf, translateHtml, labelCells, moneyCells, missingKeys } from './src/i18n.js';
import * as admin from './src/views/admin.js';
import { employeeApp } from './src/views/mobile.js';
import { flashMsg } from './src/format.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PUBLIC_DIR = path.join(__dirname, 'public');
const PORT = Number(process.env.PORT || 3000);

if (!isSeeded()) {
  seed();
  console.log('seeded demo database');
}

const MIME = {
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.woff2': 'font/woff2',
  '.jpg': 'image/jpeg',
  '.png': 'image/png',
  '.ico': 'image/x-icon',
};

function parseCookies(header = '') {
  const out = {};
  for (const part of header.split(';')) {
    const idx = part.indexOf('=');
    if (idx > -1) out[part.slice(0, idx).trim()] = decodeURIComponent(part.slice(idx + 1).trim());
  }
  return out;
}

function currentUser(req) {
  const token = parseCookies(req.headers.cookie || '').hr_session;
  const session = readSession(token);
  if (!session) return null;
  return one('SELECT * FROM users WHERE id = ?', session.uid) || null;
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    let raw = '';
    req.on('data', (c) => {
      raw += c;
      if (raw.length > 1e6) req.destroy();
    });
    req.on('end', () => resolve(new URLSearchParams(raw)));
    req.on('error', reject);
  });
}

function redirect(res, location, headers = {}) {
  res.writeHead(302, { Location: location, ...headers });
  res.end();
}

function sendHtml(res, html, status = 200) {
  let body = moneyCells(labelCells(html));
  if (res.lang === 'en') {
    body = translateHtml(body).replace('<html lang="ar" dir="rtl">', '<html lang="en" dir="ltr">');
  }
  res.writeHead(status, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' });
  res.end(body);
}

function serveStatic(req, res, pathname) {
  const file = path.join(PUBLIC_DIR, pathname.replace(/^\/+/, ''));
  if (!file.startsWith(PUBLIC_DIR) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) return false;
  const ext = path.extname(file);
  const body = fs.readFileSync(file);
  res.writeHead(200, {
    'Content-Type': MIME[ext] || 'application/octet-stream',
    'Cache-Control': ext === '.woff2' ? 'public, max-age=31536000, immutable' : 'public, max-age=60',
    'Content-Length': body.length,
  });
  res.end(body);
  return true;
}


// --- list helpers -----------------------------------------------------------
// A search term is trimmed and capped so a pasted page cannot become the query.
function cleanTerm(value) {
  return String(value || '').trim().slice(0, 80);
}

// Page 0, a negative page and a page that is not a number all mean the first
// page; a page past the end is clamped to the last one by the list layer.
function pageParam(value) {
  const n = Math.trunc(Number(value));
  return Number.isFinite(n) && n > 0 ? n : 1;
}

// Every link a page hands out is built here, so the filters, the search, the
// page number and the language travel together and none of them can be dropped.
function linker(base, params, lang) {
  return (over = {}) => {
    const merged = { ...params, ...over };
    const search = new URLSearchParams();
    for (const [key, value] of Object.entries(merged)) {
      if (value === '' || value === null || value === undefined || value === 0) continue;
      if (key === 'page' && Number(value) <= 1) continue;
      search.set(key, String(value));
    }
    if (lang === 'en') search.set('lang', 'en');
    const query = search.toString();
    return query ? `${base}?${query}` : base;
  };
}


// A form posts the stored code, never the label it shows. An option without a
// value attribute sends its text, so an English page would have written "Remote"
// into a column whose other rows hold «عن بعد» and split the column in two.
const WORK_MODES = ['من المكتب', 'عن بعد'];
const LEAVE_KINDS = ['سنوية', 'مرضية', 'طارئة'];
const WORK_MODE_ALIASES = { 'On-site': 'من المكتب', Remote: 'عن بعد' };
const LEAVE_KIND_ALIASES = { Annual: 'سنوية', Sick: 'مرضية', Emergency: 'طارئة' };

function storedCode(value, codes, aliases, fallback) {
  const raw = String(value || '').trim();
  if (codes.includes(raw)) return raw;
  if (aliases[raw]) return aliases[raw];
  return fallback;
}

function homeFor(user) {
  if (!user) return '/login';
  if (user.role === 'staff') return '/m/employee';
  return '/app';
}

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, `http://${req.headers.host || 'localhost'}`);
  const pathname = decodeURIComponent(url.pathname);
  const msg = url.searchParams.get('msg') || '';
  const err = url.searchParams.get('err') || '';

  if (pathname === '/api/i18n-missing') {
    res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8' });
    res.end(JSON.stringify(missingKeys()));
    return;
  }

  if (pathname === '/api/health') {
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ ok: true, employees: one('SELECT count(*) AS n FROM employees').n }));
    return;
  }

  res.lang = langOf(req);
  setShellContext(res.lang, url.pathname + url.search);

  if (pathname.startsWith('/lang/')) {
    const code = pathname.slice(6);
    if (LANGS.includes(code)) {
      // the switch names the page to come back to, so filters, search and page
      // number survive a language change; the referer is the fallback
      let back = '';
      const next = url.searchParams.get('next') || '';
      if (next.startsWith('/') && !next.startsWith('//')) back = next;
      if (!back) {
        try { if (req.headers.referer) back = new URL(req.headers.referer).pathname + new URL(req.headers.referer).search; } catch {}
      }
      if (!back) back = '/';
      redirect(res, back, { 'Set-Cookie': `lang=${code}; Path=/; Max-Age=31536000; SameSite=Lax` });
      return;
    }
  }

  if (serveStatic(req, res, pathname)) return;

  const user = currentUser(req);

  try {
    if (pathname === '/' && req.method === 'GET') {
      sendHtml(res, landingPage({
        kpis: q.kpis(),
        series: q.attendanceSeries(14),
        board: q.landingBoard(),
        phone: q.landingPhone(),
        departments: q.departments(),
      }));
      return;
    }

    if (pathname === '/login' && req.method === 'GET') {
      if (user) return redirect(res, homeFor(user));
      sendHtml(res, loginPage({ kpis: q.kpis(), next: url.searchParams.get('next') || '' }));
      return;
    }

    if (pathname === '/login' && req.method === 'POST') {
      const body = await readBody(req);
      const email = String(body.get('email') || '').trim().toLowerCase();
      const found = one('SELECT * FROM users WHERE lower(email) = ?', email);
      if (!found || !verifyPassword(String(body.get('password') || ''), found.password_hash)) {
        sendHtml(res, loginPage({ error: 'البريد الإلكتروني أو كلمة المرور غير صحيحة', kpis: q.kpis() }), 401);
        return;
      }
      const token = signSession({ uid: found.id, exp: Date.now() + 7 * 86400000 });
      redirect(res, body.get('next') || homeFor(found), {
        'Set-Cookie': `hr_session=${token}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${7 * 86400}`,
      });
      return;
    }

    if (pathname.startsWith('/login/demo/') && req.method === 'GET') {
      if (process.env.DISABLE_QUICK_LOGIN === '1') return redirect(res, '/login');
      const target = one('SELECT * FROM users WHERE role = ?', pathname.split('/').pop());
      if (!target) return redirect(res, '/login');
      const token = signSession({ uid: target.id, exp: Date.now() + 7 * 86400000 });
      redirect(res, homeFor(target), {
        'Set-Cookie': `hr_session=${token}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${7 * 86400}`,
      });
      return;
    }

    if (pathname === '/logout') {
      redirect(res, '/', { 'Set-Cookie': 'hr_session=; Path=/; HttpOnly; Max-Age=0' });
      return;
    }

    if (pathname.startsWith('/app')) {
      if (!user) return redirect(res, `/login?next=${encodeURIComponent(pathname)}`);
      if (user.role !== 'admin') return redirect(res, homeFor(user));

      if (pathname === '/app') {
        sendHtml(res, admin.dashboardPage({
          user,
          kpis: q.kpis(),
          series: q.attendanceSeries(14),
          recent: q.recentAttendance(7),
          pending: q.leaveList(6, 'معلق'),
          departments: q.departments(),
          flash: msg,
        }));
        return;
      }

      if (pathname === '/app/employees' && req.method === 'POST') {
        const body = await readBody(req);
        const action = String(body.get('action') || 'create');
        if (action === 'delete') {
          const id = Number(body.get('id') || 0);
          if (id) q.deleteEmployee(id);
          redirect(res, `/app/employees?msg=${encodeURIComponent(flashMsg(res.lang, 'employeeDeleted'))}`);
          return;
        }
        const name = String(body.get('name') || '').trim();
        const email = String(body.get('email') || '').trim();
        const title = String(body.get('title') || '').trim();
        const departmentId = Number(body.get('department_id') || 0);
        const hireDate = String(body.get('hire_date') || '').slice(0, 10);
        const salary = Number(body.get('salary') || 0);
        if (!name || !email || !title || !departmentId || !hireDate || !salary) {
          const keep = new URLSearchParams({
            err: 'املأ الحقول المطلوبة: الاسم، البريد، المسمى، الإدارة، تاريخ التعيين، الراتب',
            name, email, phone: String(body.get('phone') || '').trim(),
            title, salary: String(body.get('salary') || ''), manager: String(body.get('manager') || '').trim(),
          });
          redirect(res, `/app/employees?${keep.toString()}`);
          return;
        }
        const newId = q.createEmployee({
          name,
          email,
          phone: String(body.get('phone') || '').trim() || '—',
          departmentId,
          title,
          hireDate,
          salary,
          manager: String(body.get('manager') || '').trim() || '—',
          workMode: storedCode(body.get('work_mode'), WORK_MODES, WORK_MODE_ALIASES, WORK_MODES[0]),
        });
        redirect(res, `/app/employees?msg=${encodeURIComponent(flashMsg(res.lang, 'added', name))}&new=${newId}`);
        return;
      }

      if (pathname === '/app/admin/users' && req.method === 'POST') {
        const body = await readBody(req);
        const action = String(body.get('action') || 'create');
        const id = Number(body.get('id') || 0);
        if (action === 'delete') {
          if (id === user.id) {
            redirect(res, `/app/admin?msg=${encodeURIComponent(flashMsg(res.lang, 'selfDelete'))}`);
            return;
          }
          const target = q.userById(id);
          if (target && target.role === 'admin' && q.adminCount() <= 1) {
            redirect(res, `/app/admin?msg=${encodeURIComponent(flashMsg(res.lang, 'lastAdmin'))}`);
            return;
          }
          if (target) q.deleteUser(id);
          redirect(res, `/app/admin?msg=${encodeURIComponent(flashMsg(res.lang, 'userDeleted'))}`);
          return;
        }
        const name = String(body.get('name') || '').trim();
        const email = String(body.get('email') || '').trim().toLowerCase();
        const password = String(body.get('password') || '');
        const role = String(body.get('role') || 'staff') === 'admin' ? 'admin' : 'staff';
        const jobTitle = String(body.get('job_title') || '').trim() || (role === 'admin' ? 'مدير الموارد البشرية' : 'موظف');
        if (!name || !email || password.length < 8) {
          redirect(res, `/app/admin?msg=${encodeURIComponent(flashMsg(res.lang, 'userNeeds'))}`);
          return;
        }
        if (one('SELECT id FROM users WHERE email = ?', email)) {
          redirect(res, `/app/admin?msg=${encodeURIComponent(flashMsg(res.lang, 'emailTaken'))}`);
          return;
        }
        q.createUser({ name, email, passwordHash: hashPassword(password), role, jobTitle });
        redirect(res, `/app/admin?msg=${encodeURIComponent(flashMsg(res.lang, 'added', name))}`);
        return;
      }

      if (pathname === '/app/employees') {
        const departments = q.departments();
        const asked = (url.searchParams.get('department') || '').trim();
        const wanted = Number(asked);
        const known = Number.isInteger(wanted) && departments.some((d) => d.id === wanted);
        const badDepartment = asked !== '' && !known;
        const term = cleanTerm(url.searchParams.get('q'));
        sendHtml(res, admin.employeesPage({
          user,
          rows: badDepartment ? [] : q.employeesRows({ departmentId: known ? wanted : 0 }),
          departments,
          departmentId: known ? wanted : 0,
          term,
          page: pageParam(url.searchParams.get('page')),
          link: linker('/app/employees', { department: known ? wanted : '', q: term }, res.lang),
          flash: msg,
          error: url.searchParams.get('err') || (badDepartment ? flashMsg(res.lang, 'noDepartment', asked.slice(0, 24)) : ''),
          prefill: {
            name: url.searchParams.get('name') || '',
            email: url.searchParams.get('email') || '',
            phone: url.searchParams.get('phone') || '',
            title: url.searchParams.get('title') || '',
            salary: url.searchParams.get('salary') || '',
            manager: url.searchParams.get('manager') || '',
          },
        }));
        return;
      }

      if (pathname === '/app/attendance') {
        const term = cleanTerm(url.searchParams.get('q'));
        sendHtml(res, admin.attendancePage({
          user,
          rows: q.attendanceRows(),
          hours: q.attendanceByHour(),
          kpis: q.kpis(),
          term,
          page: pageParam(url.searchParams.get('page')),
          link: linker('/app/attendance', { q: term }, res.lang),
          flash: msg,
        }));
        return;
      }

      if (pathname === '/app/leave') {
        if (req.method === 'POST') {
          const body = await readBody(req);
          const id = Number(body.get('id'));
          const status = body.get('action') === 'approve' ? 'موافق' : 'مرفوض';
          q.decideLeave(id, status);
          redirect(res, `/app/leave?msg=${encodeURIComponent(flashMsg(res.lang, status === 'موافق' ? 'leaveApproved' : 'leaveRejected'))}`);
          return;
        }
        const statuses = q.leaveStatuses();
        const asked = (url.searchParams.get('status') || '').trim();
        const known = asked === '' || statuses.some((s) => s.status === asked);
        const status = known ? asked : '';
        const term = cleanTerm(url.searchParams.get('q'));
        sendHtml(res, admin.leavePage({
          user,
          rows: known ? q.leaveRows({ status }) : [],
          statuses,
          status,
          term,
          page: pageParam(url.searchParams.get('page')),
          link: linker('/app/leave', { status, q: term }, res.lang),
          flash: msg,
          error: known ? '' : flashMsg(res.lang, 'noStatus', asked.slice(0, 24)),
        }));
        return;
      }

      if (pathname === '/app/payroll') {
        const runs = q.payrollRuns();
        const asked = (url.searchParams.get('month') || '').trim();
        const known = asked === '' || runs.some((r) => r.month === asked);
        // a month that does not exist must say so: showing the newest run under
        // an old link is a wrong answer that looks like a right one
        const month = known ? asked || (runs[0] ? runs[0].month : q.monthKey(q.localDay(-30))) : '';
        sendHtml(res, admin.payrollPage({
          user,
          runs,
          totals: known ? q.payrollTotals(month) : { n: 0, basic: 0, allowances: 0, deductions: 0, net: 0 },
          month,
          link: linker('/app/payroll', {}, res.lang),
          flash: msg,
          error: known ? '' : flashMsg(res.lang, 'noRun', asked.slice(0, 24)),
        }));
        return;
      }

      if (pathname === '/app/payslips') {
        const months = q.payslipMonths();
        const asked = (url.searchParams.get('month') || '').trim();
        const known = asked === '' || months.some((m) => m.month === asked);
        const month = known ? asked || (months[0] ? months[0].month : q.monthKey(q.localDay(-30))) : '';
        const term = cleanTerm(url.searchParams.get('q'));
        sendHtml(res, admin.payslipsPage({
          user,
          rows: known ? q.payslipRows({ month }) : [],
          months,
          month,
          totals: known ? q.payrollTotals(month) : { n: 0, basic: 0, allowances: 0, deductions: 0, net: 0 },
          term,
          page: pageParam(url.searchParams.get('page')),
          link: linker('/app/payslips', { month, q: term }, res.lang),
          flash: msg,
          error: known ? '' : flashMsg(res.lang, 'noMonth', asked.slice(0, 24)),
        }));
        return;
      }

      if (pathname === '/app/performance') {
        const term = cleanTerm(url.searchParams.get('q'));
        sendHtml(res, admin.performancePage({
          user,
          rows: q.performanceRows(),
          avg: q.performanceAverage(),
          term,
          page: pageParam(url.searchParams.get('page')),
          link: linker('/app/performance', { q: term }, res.lang),
          flash: msg,
        }));
        return;
      }

      if (pathname === '/app/recruitment') {
        const term = cleanTerm(url.searchParams.get('q'));
        sendHtml(res, admin.recruitmentPage({
          user,
          jobs: q.jobsList(),
          applicants: q.applicantRows(),
          stages: q.applicantStages(),
          term,
          page: pageParam(url.searchParams.get('page')),
          link: linker('/app/recruitment', { q: term }, res.lang),
          flash: msg,
        }));
        return;
      }

      if (pathname === '/app/reports') {
        sendHtml(res, admin.reportsPage({
          user,
          kpis: q.kpis(),
          series: q.attendanceSeries(14),
          departments: q.departmentBreakdown(),
          runs: q.payrollRuns(),
          stages: q.applicantStages(),
        }));
        return;
      }

      if (pathname === '/app/admin') {
        if (req.method === 'POST') {
          const body = await readBody(req);
          for (const key of ['company_name', 'branch_name', 'phone', 'address', 'work_hours', 'annual_leave']) {
            const value = String(body.get(key) || '').trim();
            if (value) run('INSERT INTO settings (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value', key, value);
          }
          redirect(res, `/app/admin?msg=${encodeURIComponent(flashMsg(res.lang, 'settingsSaved'))}`);
          return;
        }
        sendHtml(res, admin.adminPage({
          user,
          settings: q.settingsAll(),
          kpis: q.kpis(),
          users: all('SELECT * FROM users ORDER BY id'),
          flash: msg,
        }));
        return;
      }

      sendHtml(res, doc({ title: 'غير موجود', body: '<p style="padding:40px">الصفحة غير موجودة</p>' }), 404);
      return;
    }

    if (pathname.startsWith('/m/employee')) {
      if (!user) return redirect(res, '/login?next=/m/employee');
      if (user.role !== 'staff' && user.role !== 'admin') return redirect(res, homeFor(user));
      const employee = q.employeeFor(user);

      if (pathname === '/m/employee/checkin' && req.method === 'POST') {
        if (!employee) return redirect(res, '/m/employee?err=' + encodeURIComponent('مفيش ملف موظف مرتبط بالحساب'));
        q.checkIn(employee.id, 'التطبيق');
        redirect(res, `/m/employee?msg=${encodeURIComponent(flashMsg(res.lang, 'checkedIn'))}`);
        return;
      }

      if (pathname === '/m/employee/leave' && req.method === 'POST') {
        if (!employee) return redirect(res, '/m/employee?err=' + encodeURIComponent('مفيش ملف موظف مرتبط بالحساب'));
        const body = await readBody(req);
        const days = Math.max(1, Math.min(14, Number(body.get('days') || 1)));
        q.requestLeave(employee.id, storedCode(body.get('kind'), LEAVE_KINDS, LEAVE_KIND_ALIASES, LEAVE_KINDS[0]), days, String(body.get('reason') || 'ظرف خاص'));
        redirect(res, `/m/employee?msg=${encodeURIComponent(flashMsg(res.lang, 'leaveSent'))}`);
        return;
      }

      sendHtml(res, employeeApp({
        user,
        employee,
        today: employee ? q.myAttendanceToday(employee.id) : null,
        balance: employee ? q.myLeaveBalance(employee.id) : 0,
        payslip: employee ? q.myPayslip(employee.id) : null,
        requests: employee ? q.myLeaveRequests(employee.id, 4) : [],
        monthCount: employee ? q.myMonthAttendance(employee.id, 30) : 0,
        peers: employee ? q.myDepartmentPeers(employee.id, 4) : [],
        act: url.searchParams.get('act') || '',
        flash: msg,
        error: err,
      }));
      return;
    }

    sendHtml(res, doc({
      title: 'غير موجود · HR Cloud',
      body: `<div style="min-height:100vh;display:grid;place-items:center;text-align:center;padding:30px">
        <div><h1 style="font-size:34px">404</h1><p style="color:#6b7a90;margin:8px 0 18px">الصفحة غير موجودة</p>
        <a class="btn" href="/">الرئيسية</a></div></div>`,
    }), 404);
  } catch (error) {
    console.error(error);
    sendHtml(res, doc({
      title: 'خطأ',
      body: `<div style="padding:40px"><h1>حدث خطأ</h1><p style="color:#6b7a90">${String(error.message)}</p><a class="btn" href="/">الرئيسية</a></div>`,
    }), 500);
  }
});

server.listen(PORT, () => console.log(`HR Cloud running on http://localhost:${PORT}`));
