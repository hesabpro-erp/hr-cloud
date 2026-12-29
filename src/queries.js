import { one, all, run } from './db.js';

export function localDay(offset = 0) {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  d.setDate(d.getDate() + offset);
  return d;
}

const isoOf = (d) => d.toISOString();
const DAY = 86400000;

export function kpis() {
  const today = localDay(0);
  const tomorrow = localDay(1);
  return {
    employees: one('SELECT count(*) AS n FROM employees').n,
    activeEmployees: one("SELECT count(*) AS n FROM employees WHERE status = 'نشط'").n,
    presentToday: one(
      "SELECT count(*) AS n FROM attendance WHERE checked_in_at >= ? AND checked_in_at < ? AND status IN ('حاضر','عن بعد')",
      isoOf(today),
      isoOf(tomorrow)
    ).n,
    remoteToday: one(
      "SELECT count(*) AS n FROM attendance WHERE checked_in_at >= ? AND checked_in_at < ? AND status = 'عن بعد'",
      isoOf(today),
      isoOf(tomorrow)
    ).n,
    pendingLeave: one("SELECT count(*) AS n FROM leave_requests WHERE status = 'معلق'").n,
    onLeaveToday: one("SELECT count(*) AS n FROM leave_requests WHERE status = 'موافق' AND from_date <= ? AND to_date >= ?", isoOf(today), isoOf(today)).n,
    departments: one('SELECT count(*) AS n FROM departments').n,
    openJobs: one("SELECT coalesce(sum(openings),0) AS n FROM jobs WHERE stage <> 'مغلق'").n,
    netThisMonth: one('SELECT coalesce(sum(net),0) AS s FROM payslips WHERE month = (SELECT max(month) FROM payslips)').s,
    attendanceRate: 0,
  };
}

export function monthKey(d) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
}

export function attendanceSeries(days = 14) {
  const rows = [];
  for (let i = days - 1; i >= 0; i -= 1) {
    const from = localDay(-i);
    const to = localDay(-i + 1);
    rows.push({
      date: from,
      count: one('SELECT count(*) AS n FROM attendance WHERE checked_in_at >= ? AND checked_in_at < ?', isoOf(from), isoOf(to)).n,
    });
  }
  return rows;
}

export function recentAttendance(limit = 8) {
  return all(
    `SELECT a.*, e.name AS employee_name, e.title, d.name AS department
     FROM attendance a JOIN employees e ON e.id = a.employee_id JOIN departments d ON d.id = e.department_id
     ORDER BY a.checked_in_at DESC LIMIT ?`,
    limit
  );
}

export function todayBoard(limit = 4) {
  const from = localDay(0);
  const to = localDay(1);
  return all(
    `SELECT a.*, e.name AS employee_name, e.title, e.work_mode
     FROM attendance a JOIN employees e ON e.id = a.employee_id
     WHERE a.checked_in_at >= ? AND a.checked_in_at < ? ORDER BY a.checked_in_at LIMIT ?`,
    isoOf(from),
    isoOf(to),
    limit
  );
}

function boardFor(names) {
  const from = isoOf(localDay(0));
  const to = isoOf(localDay(1));
  return names.map((name) => {
    const emp = one('SELECT e.id, e.name, e.title FROM employees e WHERE e.name = ? LIMIT 1', name);
    if (!emp) return null;
    const att = one('SELECT * FROM attendance WHERE employee_id = ? AND checked_in_at >= ? AND checked_in_at < ? ORDER BY checked_in_at DESC LIMIT 1', emp.id, from, to);
    const onLeave = one("SELECT * FROM leave_requests WHERE employee_id = ? AND status = 'موافق' AND from_date <= ? AND to_date >= ? LIMIT 1", emp.id, from, from);
    const status = att ? att.status : onLeave ? 'إجازة' : 'لم يسجّل';
    return { ...emp, status, checked_in_at: att ? att.checked_in_at : null };
  }).filter(Boolean);
}

// the four faces on the photo cards
export function landingBoard() {
  return boardFor(['محمد طارق', 'هبة حسن', 'كريم علي', 'سارة محمود']);
}

// a different four for the phone in the hero, so the page is not saying the same
// four names twice
export function landingPhone() {
  const board = ['محمد طارق', 'هبة حسن', 'كريم علي', 'سارة محمود'];
  const from = isoOf(localDay(0));
  const to = isoOf(localDay(1));
  // three who checked in today and one who has not, so the register looks like a
  // working morning rather than a wall of empty rows
  const present = all(
    `SELECT e.id, e.name, e.title FROM employees e
     WHERE e.name NOT IN (?,?,?,?)
       AND EXISTS (SELECT 1 FROM attendance a WHERE a.employee_id = e.id AND a.checked_in_at >= ? AND a.checked_in_at < ?)
     ORDER BY e.id DESC LIMIT 3`,
    ...board, from, to
  );
  const absent = all(
    `SELECT e.id, e.name, e.title FROM employees e
     WHERE e.name NOT IN (?,?,?,?)
       AND NOT EXISTS (SELECT 1 FROM attendance a WHERE a.employee_id = e.id AND a.checked_in_at >= ? AND a.checked_in_at < ?)
     ORDER BY e.id DESC LIMIT 1`,
    ...board, from, to
  );
  const rows = [...present, ...absent];
  return rows.map((emp) => {
    const att = one('SELECT * FROM attendance WHERE employee_id = ? AND checked_in_at >= ? AND checked_in_at < ? ORDER BY checked_in_at DESC LIMIT 1', emp.id, from, to);
    const onLeave = one("SELECT * FROM leave_requests WHERE employee_id = ? AND status = 'موافق' AND from_date <= ? AND to_date >= ? LIMIT 1", emp.id, from, from);
    const status = att ? att.status : onLeave ? 'إجازة' : 'لم يسجّل';
    return { ...emp, status, checked_in_at: att ? att.checked_in_at : null };
  });
}

// Every list here returns the whole filtered set, unfetched by a LIMIT: the list
// layer searches it and cuts the page, so the total a page states is the total it
// actually has.
export function employeesRows({ departmentId = 0, status = '' } = {}) {
  const where = [];
  const params = [];
  if (departmentId) {
    where.push('e.department_id = ?');
    params.push(departmentId);
  }
  if (status) {
    where.push('e.status = ?');
    params.push(status);
  }
  const clause = where.length ? `WHERE ${where.join(' AND ')}` : '';
  return all(
    `SELECT e.*, d.name AS department FROM employees e JOIN departments d ON d.id = e.department_id
     ${clause} ORDER BY e.id DESC`,
    ...params
  );
}

export function departmentById(id) {
  return one('SELECT * FROM departments WHERE id = ?', id);
}

export function departments() {
  return all(
    `SELECT d.*, (SELECT count(*) FROM employees e WHERE e.department_id = d.id) AS headcount,
       (SELECT coalesce(sum(salary),0) FROM employees e WHERE e.department_id = d.id) AS payroll
     FROM departments d ORDER BY headcount DESC`
  );
}

export function departmentBreakdown() {
  return all(
    `SELECT d.name, count(e.id) AS n, coalesce(sum(e.salary),0) AS payroll
     FROM departments d LEFT JOIN employees e ON e.department_id = d.id GROUP BY d.id ORDER BY n DESC`
  );
}

export function attendanceRows({ status = '' } = {}) {
  const from = localDay(0);
  const to = localDay(1);
  if (status) {
    return all(
      `SELECT a.*, e.name AS employee_name, e.title, d.name AS department
       FROM attendance a JOIN employees e ON e.id = a.employee_id JOIN departments d ON d.id = e.department_id
       WHERE a.checked_in_at >= ? AND a.checked_in_at < ? AND a.status = ? ORDER BY a.checked_in_at DESC`,
      isoOf(from),
      isoOf(to),
      status
    );
  }
  return all(
    `SELECT a.*, e.name AS employee_name, e.title, d.name AS department
     FROM attendance a JOIN employees e ON e.id = a.employee_id JOIN departments d ON d.id = e.department_id
     WHERE a.checked_in_at >= ? AND a.checked_in_at < ? ORDER BY a.checked_in_at DESC`,
    isoOf(from),
    isoOf(to)
  );
}

export function attendanceByHour() {
  const from = localDay(0);
  const to = localDay(1);
  const rows = all('SELECT checked_in_at FROM attendance WHERE checked_in_at >= ? AND checked_in_at < ?', isoOf(from), isoOf(to));
  const buckets = new Array(5).fill(0); // 8..12
  for (const r of rows) {
    const h = new Date(r.checked_in_at).getHours();
    if (h >= 8 && h <= 12) buckets[h - 8] += 1;
  }
  return buckets.map((n, i) => ({ hour: i + 8, n }));
}

export function leaveRows({ status = '' } = {}) {
  if (status) {
    return all(
      `SELECT l.*, e.name AS employee_name, d.name AS department
       FROM leave_requests l JOIN employees e ON e.id = l.employee_id JOIN departments d ON d.id = e.department_id
       WHERE l.status = ? ORDER BY l.created_at DESC`,
      status
    );
  }
  return all(
    `SELECT l.*, e.name AS employee_name, d.name AS department
     FROM leave_requests l JOIN employees e ON e.id = l.employee_id JOIN departments d ON d.id = e.department_id
     ORDER BY l.created_at DESC`
  );
}

// the dashboard's short panel still wants a handful, newest first
export function leaveList(limit = 40, status = '') {
  if (status) {
    return all(
      `SELECT l.*, e.name AS employee_name, d.name AS department
       FROM leave_requests l JOIN employees e ON e.id = l.employee_id JOIN departments d ON d.id = e.department_id
       WHERE l.status = ? ORDER BY l.created_at DESC LIMIT ?`,
      status,
      limit
    );
  }
  return all(
    `SELECT l.*, e.name AS employee_name, d.name AS department
     FROM leave_requests l JOIN employees e ON e.id = l.employee_id JOIN departments d ON d.id = e.department_id
     ORDER BY l.created_at DESC LIMIT ?`,
    limit
  );
}

export function leaveStatuses() {
  return all('SELECT status, count(*) AS n FROM leave_requests GROUP BY status ORDER BY n DESC');
}

export function payslipRows({ month = '' } = {}) {
  return all(
    `SELECT p.*, e.name AS employee_name, d.name AS department
     FROM payslips p JOIN employees e ON e.id = p.employee_id JOIN departments d ON d.id = e.department_id
     WHERE p.month = ? ORDER BY p.net DESC`,
    month
  );
}

export function payslipMonths() {
  return all('SELECT month, count(*) AS n, coalesce(sum(net),0) AS net FROM payslips GROUP BY month ORDER BY month DESC');
}

export function payrollRuns() {
  return all('SELECT * FROM payroll_runs ORDER BY month DESC');
}

export function payrollTotals(month) {
  return one('SELECT count(*) AS n, coalesce(sum(basic),0) AS basic, coalesce(sum(allowances),0) AS allowances, coalesce(sum(deductions),0) AS deductions, coalesce(sum(net),0) AS net FROM payslips WHERE month = ?', month);
}

export function performanceRows() {
  return all(
    `SELECT p.*, e.name AS employee_name, d.name AS department
     FROM performance p JOIN employees e ON e.id = p.employee_id JOIN departments d ON d.id = e.department_id
     ORDER BY p.score DESC`
  );
}

export function performanceAverage() {
  return one('SELECT round(avg(score), 1) AS avg, count(*) AS n FROM performance');
}

export function jobsList() {
  return all(
    `SELECT j.*, d.name AS department,
       (SELECT count(*) FROM applicants a WHERE a.job_id = j.id) AS applicants
     FROM jobs j JOIN departments d ON d.id = j.department_id ORDER BY j.id`
  );
}

export function applicantRows() {
  return all(
    `SELECT a.*, j.title AS job_title FROM applicants a JOIN jobs j ON j.id = a.job_id
     ORDER BY a.applied_at DESC`
  );
}

export function applicantStages() {
  return all('SELECT stage, count(*) AS n FROM applicants GROUP BY stage ORDER BY n DESC');
}

export function settingsAll() {
  return all('SELECT key, value FROM settings ORDER BY key');
}

export function employeeFor(user) {
  if (!user) return null;
  return one(
    `SELECT e.*, d.name AS department FROM employees e JOIN departments d ON d.id = e.department_id
     WHERE e.name = ? ORDER BY e.id LIMIT 1`,
    user.name
  );
}

export function myAttendanceToday(employeeId) {
  return one(
    'SELECT * FROM attendance WHERE employee_id = ? AND checked_in_at >= ? AND checked_in_at < ? ORDER BY checked_in_at DESC LIMIT 1',
    employeeId,
    isoOf(localDay(0)),
    isoOf(localDay(1))
  );
}

export function myLeaveBalance(employeeId) {
  const used = one("SELECT coalesce(sum(days),0) AS d FROM leave_requests WHERE employee_id = ? AND status = 'موافق' AND kind = 'سنوية'", employeeId).d;
  return Math.max(0, 21 - used);
}

export function myLeaveRequests(employeeId, limit = 5) {
  return all('SELECT * FROM leave_requests WHERE employee_id = ? ORDER BY created_at DESC LIMIT ?', employeeId, limit);
}

export function myPayslip(employeeId) {
  return one('SELECT * FROM payslips WHERE employee_id = ? ORDER BY month DESC LIMIT 1', employeeId);
}

export function myMonthAttendance(employeeId, days = 30) {
  return one(
    "SELECT count(*) AS n FROM attendance WHERE employee_id = ? AND checked_in_at >= ? AND status IN ('حاضر','عن بعد')",
    employeeId,
    isoOf(localDay(-days))
  ).n;
}

export function myDepartmentPeers(employeeId, limit = 4) {
  return all(
    `SELECT e.name, e.title FROM employees e
     WHERE e.department_id = (SELECT department_id FROM employees WHERE id = ?) AND e.id <> ? LIMIT ?`,
    employeeId,
    employeeId,
    limit
  );
}

export function checkIn(employeeId, method = 'التطبيق') {
  const now = new Date();
  const out = run(
    "INSERT INTO attendance (employee_id, checked_in_at, checked_out_at, status, method) VALUES (?, ?, NULL, 'حاضر', ?)",
    employeeId,
    now.toISOString(),
    method
  );
  return Number(out.lastInsertRowid);
}

export function requestLeave(employeeId, kind, days, reason) {
  const from = localDay(1);
  const to = localDay(days);
  const out = run(
    "INSERT INTO leave_requests (employee_id, kind, from_date, to_date, days, status, reason, created_at) VALUES (?, ?, ?, ?, ?, 'معلق', ?, ?)",
    employeeId,
    kind,
    isoOf(from),
    isoOf(to),
    days,
    reason,
    new Date().toISOString()
  );
  return Number(out.lastInsertRowid);
}

export function decideLeave(id, status) {
  run('UPDATE leave_requests SET status = ? WHERE id = ?', status, id);
}

// --- CRUD: employees -------------------------------------------------------
export function createEmployee({ name, email, phone, departmentId, title, hireDate, salary, manager, workMode }) {
  const n = one('SELECT count(*) AS n FROM employees').n + 1;
  const code = `HR-${String(1000 + n).slice(-4)}`;
  run(
    `INSERT INTO employees (name, code, email, phone, department_id, title, hire_date, status, salary, manager, work_mode)
     VALUES (?, ?, ?, ?, ?, ?, ?, 'نشط', ?, ?, ?)`,
    name, code, email, phone, departmentId, title, hireDate, salary, manager, workMode
  );
  return one('SELECT id FROM employees ORDER BY id DESC LIMIT 1').id;
}

export function deleteEmployee(id) {
  run('DELETE FROM payslips WHERE employee_id = ?', id);
  run('DELETE FROM attendance WHERE employee_id = ?', id);
  run('DELETE FROM leave_requests WHERE employee_id = ?', id);
  run('DELETE FROM performance WHERE employee_id = ?', id);
  run('DELETE FROM employees WHERE id = ?', id);
}

// --- CRUD: system users ----------------------------------------------------
export function createUser({ name, email, passwordHash, role, jobTitle }) {
  run(
    'INSERT INTO users (name, email, password_hash, role, job_title) VALUES (?, ?, ?, ?, ?)',
    name, email, passwordHash, role, jobTitle
  );
}

export function deleteUser(id) {
  run('DELETE FROM users WHERE id = ?', id);
}

export function adminCount() {
  return one("SELECT count(*) AS n FROM users WHERE role = 'admin'").n;
}

export function userById(id) {
  return one('SELECT * FROM users WHERE id = ?', id);
}
