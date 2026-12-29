import { db } from './db.js';
import { hashPassword } from './auth.js';

function lcg(seed) {
  let s = seed;
  return () => {
    s = (s * 1103515245 + 12345) % 2147483648;
    return s / 2147483648;
  };
}

const rnd = lcg(20260601);
const pick = (arr) => arr[Math.floor(rnd() * arr.length) % arr.length];
const between = (a, b) => a + Math.floor(rnd() * (b - a + 1));

const USERS = [
  { name: 'محمد رجب', email: 'admin@hrcloud.app', password: 'admin1234', role: 'admin', job_title: 'مدير الموارد البشرية' },
  { name: 'سارة محمود', email: 'employee@hrcloud.app', password: 'employee1234', role: 'staff', job_title: 'محلل موارد بشرية' },
];

const FIRST_M = ['محمد', 'أحمد', 'محمود', 'مصطفى', 'كريم', 'عمر', 'حسن', 'إبراهيم', 'يوسف', 'طارق', 'شريف', 'أيمن', 'هشام', 'خالد', 'سامح', 'علاء', 'رامي', 'وليد', 'عادل', 'أشرف'];
const FIRST_F = ['سارة', 'منى', 'هبة', 'نورهان', 'دينا', 'ياسمين', 'مريم', 'أمنية', 'شيماء', 'رانيا', 'هند', 'سلمى', 'نهى', 'إيمان', 'فاطمة', 'علا', 'بسمة', 'غادة'];
const LAST = ['محمود', 'علي', 'حسن', 'طارق', 'سعيد', 'فؤاد', 'مراد', 'شعبان', 'الشريف', 'عبد الله', 'الحسيني', 'متولي', 'رشدي', 'النجار', 'عوض', 'زكي', 'السيد', 'جابر', 'قنديل', 'البدري', 'سليمان', 'منصور'];

const DEPARTMENTS = [
  ['الموارد البشرية', 'محمد رجب', 'القاهرة'],
  ['تقنية المعلومات', 'شريف منصور', 'القاهرة'],
  ['المبيعات', 'منى عادل', 'الجيزة'],
  ['المالية', 'عادل رشدي', 'القاهرة'],
  ['التشغيل', 'مصطفى جابر', 'الإسكندرية'],
  ['خدمة العملاء', 'هبة حسن', 'أسيوط'],
  ['التسويق', 'ياسمين مراد', 'القاهرة'],
  ['المشتريات', 'خالد النجار', 'المنصورة'],
  ['الإنتاج', 'أحمد سامي', 'المحلة'],
  ['الجودة', 'نورهان سعيد', 'المحلة'],
];

const TITLES = [
  ['محلل موارد بشرية', 'الموارد البشرية'],
  ['أخصائي توظيف', 'الموارد البشرية'],
  ['مهندس برمجيات', 'تقنية المعلومات'],
  ['مهندس شبكات', 'تقنية المعلومات'],
  ['مندوب مبيعات', 'المبيعات'],
  ['مدير حسابات', 'المبيعات'],
  ['محاسب', 'المالية'],
  ['مراجع داخلي', 'المالية'],
  ['مشرف تشغيل', 'التشغيل'],
  ['فني صيانة', 'التشغيل'],
  ['ممثل خدمة عملاء', 'خدمة العملاء'],
  ['مسؤول تسويق رقمي', 'التسويق'],
  ['أخصائي مشتريات', 'المشتريات'],
  ['مشرف إنتاج', 'الإنتاج'],
  ['فني جودة', 'الجودة'],
];

function dayStart(offsetDays = 0) {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  d.setDate(d.getDate() + offsetDays);
  return d;
}

const iso = (d) => d.toISOString();

export function seed() {
  const users = db.prepare('INSERT INTO users (name, email, password_hash, role, job_title) VALUES (?, ?, ?, ?, ?)');
  for (const u of USERS) users.run(u.name, u.email, hashPassword(u.password), u.role, u.job_title);

  const deptStmt = db.prepare('INSERT INTO departments (name, head, location) VALUES (?, ?, ?)');
  DEPARTMENTS.forEach((d) => deptStmt.run(d[0], d[1], d[2]));

  const empStmt = db.prepare(
    'INSERT INTO employees (name, code, email, phone, department_id, title, hire_date, status, salary, manager, work_mode) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)'
  );
  const attStmt = db.prepare('INSERT INTO attendance (employee_id, checked_in_at, checked_out_at, status, method) VALUES (?, ?, ?, ?, ?)');
  const leaveStmt = db.prepare('INSERT INTO leave_requests (employee_id, kind, from_date, to_date, days, status, reason, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)');

  const TOTAL = 128;
  const PRESENT_TODAY = 117;
  const PENDING_LEAVE = 6;
  const NAMED = [
    ['محمد طارق', 'مهندس برمجيات', 'تقنية المعلومات', 'حاضر', '09:05'],
    ['سارة محمود', 'محلل موارد بشرية', 'الموارد البشرية', 'حاضر', '08:55'],
    ['هبة حسن', 'ممثل خدمة عملاء', 'خدمة العملاء', 'إجازة', null],
    ['كريم علي', 'مندوب مبيعات', 'المبيعات', 'عن بعد', '09:20'],
  ];

  const today = dayStart(0);
  const departments = DEPARTMENTS.map((d, i) => ({ id: i + 1, name: d[0], head: d[1] }));

  for (let i = 1; i <= TOTAL; i += 1) {
    const named = NAMED[i - 1];
    const female = named ? ['سارة محمود', 'هبة حسن'].includes(named[0]) : rnd() < 0.44;
    const first = female ? pick(FIRST_F) : pick(FIRST_M);
    const last = pick(LAST);
    const name = named ? named[0] : `${first} ${last}`;
    const pair = named ? [named[1], named[2]] : pick(TITLES);
    const title = pair[0];
    const department = departments.find((d) => d.name === pair[1]) || departments[0];
    const hireDaysAgo = between(40, 2200);
    const salary = pick([7000, 8500, 9500, 11000, 12000, 13500, 15000, 18000, 21000, 24000, 28000, 32000]);
    const workMode = named ? (named[3] === 'عن بعد' ? 'عن بعد' : 'من المكتب') : pick(['من المكتب', 'من المكتب', 'من المكتب', 'عن بعد']);
    const status = rnd() < 0.04 ? 'موقوف' : 'نشط';

    empStmt.run(
      name,
      `HR-${1000 + i}`,
      `${['ahmed', 'mona', 'sara', 'karim', 'hoda', 'omar', 'dina', 'tarek'][i % 8]}.${i}@hrcloud.app`,
      `01${between(0, 2)}${String(between(10000000, 99999999)).slice(0, 8)}`,
      department.id,
      title,
      iso(dayStart(-hireDaysAgo)),
      status,
      salary,
      department.head,
      workMode
    );
  }

  // today's attendance: exactly 117 people in (present or remote)
  const todayStatuses = [];
  NAMED.forEach((n, idx) => {
    if (n[3] === 'إجازة') return;
    todayStatuses.push({ id: idx + 1, status: n[3], time: n[4] });
  });
  let remaining = PRESENT_TODAY - todayStatuses.length;
  for (let id = NAMED.length + 1; id <= TOTAL && remaining > 0; id += 1) {
    todayStatuses.push({ id, status: rnd() < 0.12 ? 'عن بعد' : 'حاضر', time: null });
    remaining -= 1;
  }
  for (const t of todayStatuses) {
    const [h, m] = (t.time || `${between(8, 10)}:${String(between(0, 59)).padStart(2, '0')}`).split(':').map(Number);
    const inAt = new Date(today);
    inAt.setHours(h, m, 0, 0);
    const outAt = new Date(inAt);
    outAt.setHours(17, between(0, 55), 0, 0);
    attStmt.run(t.id, iso(inAt), iso(outAt), t.status, pick(['بصمة', 'التطبيق', 'بصمة', 'بصمة', 'QR']));
  }

  // history: 60 working days with a real spread
  for (let d = 1; d <= 60; d += 1) {
    const weekday = new Date(dayStart(-d)).getDay();
    if (weekday === 5) continue; // الجمعة
    const base = weekday === 6 ? 74 : 112;
    const count = Math.max(60, base + between(-12, 10));
    for (let k = 0; k < count; k += 1) {
      const id = between(1, TOTAL);
      const inAt = new Date(dayStart(-d));
      inAt.setHours(between(8, 10), between(0, 59), 0, 0);
      const outAt = new Date(inAt);
      outAt.setHours(17, between(0, 59), 0, 0);
      attStmt.run(id, iso(inAt), iso(outAt), rnd() < 0.12 ? 'عن بعد' : 'حاضر', pick(['بصمة', 'التطبيق', 'QR']));
    }
  }

  const LEAVE_KINDS = ['سنوية', 'مرضية', 'طارئة', 'بدون أجر'];
  const REASONS = ['سفر عائلي', 'إجازة سنوية', 'ظرف صحي', 'مناسبة عائلية', 'مراجعة طبية', 'إجازة متبقية من العام الماضي'];
  for (let i = 0; i < 34; i += 1) {
    const status = i < PENDING_LEAVE ? 'معلق' : pick(['موافق', 'موافق', 'مرفوض']);
    // a request still waiting for approval starts around now, not two months ago
    const from = dayStart(status === 'معلق' ? between(-2, 12) : between(-40, 12));
    const days = between(1, 5);
    const to = new Date(from);
    to.setDate(to.getDate() + days - 1);
    const askedAt = status === 'معلق' ? -between(0, 3) : -between(1, 30);
    leaveStmt.run(between(1, TOTAL), pick(LEAVE_KINDS), iso(from), iso(to), days, status, pick(REASONS), iso(dayStart(askedAt)));
  }

  // the demo employee on leave today (هبة حسن, employee 3)
  leaveStmt.run(3, 'سنوية', iso(dayStart(-1)), iso(dayStart(2)), 4, 'موافق', 'إجازة سنوية معتمدة', iso(dayStart(-6)));

  // payslips for the last four months, for everyone
  const slipStmt = db.prepare('INSERT INTO payslips (employee_id, month, basic, allowances, deductions, net, issued_at, status) VALUES (?, ?, ?, ?, ?, ?, ?, ?)');
  const months = [];
  const now = new Date();
  for (let i = 1; i <= 4; i += 1) {
    const m = new Date(now.getFullYear(), now.getMonth() - i, 1);
    months.push(`${m.getFullYear()}-${String(m.getMonth() + 1).padStart(2, '0')}`);
  }
  for (let id = 1; id <= TOTAL; id += 1) {
    const emp = db.prepare('SELECT salary FROM employees WHERE id = ?').get(id);
    for (const month of months) {
      const basic = emp.salary;
      const allowances = Math.round(basic * (0.08 + rnd() * 0.06));
      const deductions = Math.round(basic * (0.11 + rnd() * 0.03));
      slipStmt.run(id, month, basic, allowances, deductions, basic + allowances - deductions, iso(dayStart(-between(5, 25))), 'مدفوع');
    }
  }

  const runStmt = db.prepare('INSERT INTO payroll_runs (month, employees, gross, net, status, run_at) VALUES (?, ?, ?, ?, ?, ?)');
  for (const month of months) {
    const row = db.prepare('SELECT count(*) AS n, coalesce(sum(basic + allowances),0) AS g, coalesce(sum(net),0) AS net FROM payslips WHERE month = ?').get(month);
    runStmt.run(month, row.n, row.g, row.net, 'مكتمل', iso(dayStart(-between(5, 25))));
  }

  const perfStmt = db.prepare('INSERT INTO performance (employee_id, period, score, goals_met, reviewer, notes) VALUES (?, ?, ?, ?, ?, ?)');
  const PERIODS = ['الربع الأخير', 'هذا الربع'];
  const NOTES = ['تجاوز المستهدف في المبيعات', 'التزام بالحضور والتسليم', 'يحتاج تحسين مهارات التواصل', 'أداء ثابت ومرتفع', 'قاد مشروع تسليم كبير'];
  for (let i = 0; i < 90; i += 1) {
    perfStmt.run(between(1, TOTAL), pick(PERIODS), Math.round((2.8 + rnd() * 2.1) * 10) / 10, between(2, 6), pick(DEPARTMENTS)[1], pick(NOTES));
  }

  const jobStmt = db.prepare('INSERT INTO jobs (title, department_id, openings, stage, posted_at) VALUES (?, ?, ?, ?, ?)');
  const JOBS = [
    ['مهندس برمجيات', 2, 3, 'مفتوح'],
    ['مندوب مبيعات', 3, 4, 'مفتوح'],
    ['محاسب', 4, 1, 'مقابلات'],
    ['ممثل خدمة عملاء', 6, 5, 'مفتوح'],
    ['فني جودة', 10, 2, 'عرض عمل'],
    ['أخصائي تسويق رقمي', 7, 1, 'مغلق'],
  ];
  JOBS.forEach((j, i) => jobStmt.run(j[0], j[1], j[2], j[3], iso(dayStart(-between(6, 60) - i))));

  const appStmt = db.prepare('INSERT INTO applicants (job_id, name, stage, applied_at, score) VALUES (?, ?, ?, ?, ?)');
  const STAGES = ['جديد', 'فرز', 'مقابلة', 'عرض عمل', 'مرفوض'];
  for (let i = 0; i < 46; i += 1) {
    const female = rnd() < 0.4;
    appStmt.run(between(1, JOBS.length), `${female ? pick(FIRST_F) : pick(FIRST_M)} ${pick(LAST)}`, pick(STAGES), iso(dayStart(-between(1, 45))), between(55, 96));
  }

  const settings = db.prepare('INSERT INTO settings (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value');
  settings.run('company_name', 'HR Cloud');
  settings.run('branch_name', 'المقر الرئيسي — القاهرة الجديدة');
  settings.run('phone', '02 2345 6789');
  settings.run('address', 'القاهرة الجديدة — التجمع الخامس — مبنى A2');
  settings.run('work_hours', '9:00 ص — 5:00 م، الأحد للخميس');
  settings.run('annual_leave', '21');
}
