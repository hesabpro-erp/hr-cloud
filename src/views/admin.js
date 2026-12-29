import { adminShell, esc, I, flashBlock, shellContext } from './layout.js';
import { money, num, arDate, arShortDate, arMonth, arCount, flashMsg } from '../format.js';
import { applyList, countLine, searchBox, pager, emptyNote } from './list.js';

function kpi(label, value, hint = '', tone = '') {
  return `<div class="kpi"><div class="l">${esc(label)}</div><div class="num ${tone}">${value}</div><div class="h">${esc(hint)}</div></div>`;
}

function clock(d) {
  const date = new Date(d);
  const h = date.getHours();
  const m = String(date.getMinutes()).padStart(2, '0');
  const suffix = h >= 12 ? 'م' : 'ص';
  const hh = h > 12 ? h - 12 : h === 0 ? 12 : h;
  return `${hh}:${m} ${suffix}`;
}

// A chart carries three labels - first, middle and last from its own series,
// formatted by the same helper the tooltip uses - plus a legend naming the series.
// No caption per bar: that turns a chart into a table.
function bars(series, { key = 'count', fmt = (v) => num(v), label = 'حضور', dateOf = (s) => s.date || s.from } = {}) {
  if (!series.length) return '';
  const max = Math.max(...series.map((s) => s[key]), 1);
  const mid = Math.floor((series.length - 1) / 2);
  const axis = [series[0], series[mid], series[series.length - 1]];
  return `<div class="chart">
    ${series
      .map((s) => {
        const d = dateOf(s);
        const tip = `${esc(arShortDate(d))} · ${esc(fmt(s[key]))}`;
        const h = s[key] === 0 ? 0 : Math.max(4, Math.round((s[key] / max) * 100));
        return `<div class="col" title="${tip}" data-tip="${tip}">
          <div class="bar${h ? '' : ' zero'}" style="height:${h}%"></div>
        </div>`;
      })
      .join('')}
  </div>
  <div class="chart-axis">
    ${axis.map((s) => `<span>${esc(arShortDate(dateOf(s)))}</span>`).join('')}
  </div>
  <div class="chart-legend"><span class="sw"></span>${esc(label)}</div>`;
}

function statusBadge(status) {
  if (status === 'حاضر' || status === 'حاضرة') return '<span class="badge badge-ok">حاضر</span>';
  if (status === 'عن بعد') return '<span class="badge badge-soft">عن بعد</span>';
  if (status === 'إجازة') return '<span class="badge badge-amber">إجازة</span>';
  return `<span class="badge badge-soft">${esc(status)}</span>`;
}

export function dashboardPage({ user, kpis, series, recent, pending, departments, flash }) {
  const body = `${flashBlock(flash)}
  <div class="kpi-grid four">
    ${kpi('الموظفون', num(kpis.employees), arCount(kpis.departments, 'إدارة واحدة', 'إدارتين', 'إدارات', 'إدارة'))}
    ${kpi('حاضر اليوم', num(kpis.presentToday), `${num(kpis.remoteToday)} عن بعد`, 'green')}
    ${kpi('طلبات إجازة', num(kpis.pendingLeave), 'بانتظار الموافقة', kpis.pendingLeave ? 'amber' : '')}
    ${kpi('صافي مرتبات الشهر', money(kpis.netThisMonth), 'من قسائم الشهر الماضي')}
  </div>

  <div class="grid-2" style="margin-top:16px;align-items:start">
    <div class="card">
      <div class="card-head"><h3>الأداء خلال 14 يوم</h3><span class="chip">${arCount(series.reduce((a, s) => a + s.count, 0), 'تسجيل واحد', 'تسجيلين', 'تسجيلات', 'تسجيل')}</span></div>
      ${bars(series)}
    </div>
    <div class="card">
      <div class="card-head"><h3>الإدارات</h3><a class="btn btn-sm btn-ghost" href="/app/employees">الدليل</a></div>
      ${departments
        .slice(0, 5)
        .map(
          (d) => `<div class="activity-row"><span class="cell-icon">${I.users}</span>
            <div><div class="cell-strong">${esc(d.name)}</div><div class="cell-muted">${esc(d.head)} · ${esc(d.location)}</div></div>
            <span class="chip" style="margin-inline-start:auto">${num(d.headcount)}</span></div>`
        )
        .join('')}
    </div>
  </div>

  <div class="grid-2" style="margin-top:16px;align-items:start">
    <div class="card">
      <div class="card-head"><h3>آخر النشاط</h3><a class="btn btn-sm btn-ghost" href="/app/attendance">سجل الحضور</a></div>
      <div class="mini-list">
        ${recent
          .map(
            (a) => `<div class="mini-row"><div class="m-main"><div class="u-name">${esc(a.employee_name)}</div><div class="u-meta">${esc(clock(a.checked_in_at))}</div></div>${statusBadge(a.status)}</div>`
          )
          .join('')}
      </div>
    </div>
    <div class="card">
      <div class="card-head"><h3>طلبات إجازة معلقة</h3><a class="btn btn-sm btn-ghost" href="/app/leave?status=${encodeURIComponent('معلق')}">الكل</a></div>
      <div class="mini-list">
        ${pending
          .map(
            (l) => `<div class="mini-row"><div class="m-main"><div class="u-name">${esc(l.employee_name)}</div><div class="u-meta">${esc(l.kind)}</div></div><span class="mini-date">${esc(arShortDate(l.from_date))}</span></div>`
          )
          .join('')}
      </div>
    </div>
  </div>`;
  return adminShell({ user, active: '/app', title: 'لوحة التحكم', subtitle: 'ملخص الموارد البشرية — القاهرة الجديدة', body });
}

export function employeesPage({ user, rows, departments, departmentId = 0, term = '', page = 1, link, flash, error = '', prefill = {} }) {
  const list = applyList({ rows, term, page, perPage: 60, cells: (e) => [e.name, e.code, e.title, e.department, e.manager, arDate(e.hire_date), e.work_mode, e.status] });
  const v = (k, d = '') => esc(prefill[k] ?? d);
  const body = `${flashBlock(flash, error)}
  <div class="filters">
    <a class="chip${departmentId ? '' : ' on'}" href="${esc(link({ department: '' }))}">كل الإدارات</a>
    ${departments
      .map((d) => `<a class="chip${departmentId === d.id ? ' on' : ''}" href="${esc(link({ department: d.id }))}">${esc(d.name)} · ${num(d.headcount)}</a>`)
      .join('')}
  </div>
  ${searchBox({ action: '/app/employees', term, hidden: { department: departmentId }, clearHref: link({ q: '' }) })}
  <details class="card add-card" open>
    <summary class="card-head"><h3>إضافة موظف جديد</h3><span class="chip">نموذج</span></summary>
    <form method="post" action="/app/employees" class="form-grid">
      <input type="hidden" name="action" value="create" />
      <div class="field"><label>الاسم</label><input name="name" required placeholder="مثال: منى عادل" value="${v('name')}" /></div>
      <div class="field"><label>البريد</label><input name="email" type="email" dir="ltr" required placeholder="mona@company.com" value="${v('email')}" /></div>
      <div class="field"><label>التليفون</label><input name="phone" dir="ltr" placeholder="01000000000" value="${v('phone')}" /></div>
      <div class="field"><label>المسمى</label><input name="title" required placeholder="محاسب" value="${v('title')}" /></div>
      <div class="field"><label>الإدارة</label>
        <select name="department_id" required>
          ${departments.map((d) => `<option value="${d.id}">${esc(d.name)}</option>`).join('')}
        </select>
      </div>
      <div class="field"><label>تاريخ التعيين</label><input name="hire_date" type="date" dir="ltr" required value="${new Date().toISOString().slice(0, 10)}" /></div>
      <div class="field"><label>الراتب الأساسي</label><input name="salary" type="number" min="3000" step="500" dir="ltr" required value="${v('salary', '18000')}" /></div>
      <div class="field"><label>المدير المباشر</label><input name="manager" placeholder="اسم المدير" value="${v('manager')}" /></div>
      <div class="field"><label>نوع العمل</label>
        <select name="work_mode">
          <option value="من المكتب">من المكتب</option>
          <option value="عن بعد">عن بعد</option>
        </select>
      </div>
      <div class="field" style="align-self:end"><button class="btn" type="submit">إضافة الموظف</button></div>
    </form>
  </details>
  <div class="card">
    <div class="card-head"><h3>دليل الموظفين</h3>${countLine(list)}</div>
    ${list.rows.length ? '' : `<div class="empty-note">${emptyNote(term)}</div>`}
    <div class="table-wrap">
      <table class="data">
        <thead><tr><th>الاسم</th><th>الكود</th><th>المسمى</th><th>الإدارة</th><th>المدير المباشر</th><th>التعيين</th><th>نوع العمل</th><th>الحالة</th><th></th></tr></thead>
        <tbody>
          ${list.rows
            .map(
              (e) => `<tr>
                <td class="cell-strong">${esc(e.name)}</td>
                <td dir="ltr" class="cell-muted">${esc(e.code)}</td>
                <td>${esc(e.title)}</td>
                <td>${esc(e.department)}</td>
                <td>${esc(e.manager)}</td>
                <td class="cell-muted">${esc(arDate(e.hire_date))}</td>
                <td><span class="badge badge-soft">${esc(e.work_mode)}</span></td>
                <td>${e.status === 'نشط' ? '<span class="badge badge-ok">نشط</span>' : '<span class="badge badge-red">موقوف</span>'}</td>
                <td>
                  <form method="post" action="/app/employees" class="inline-form" onsubmit="return confirm('${esc(flashMsg(shellContext().lang, 'confirmEmployeeDelete'))}');">
                    <input type="hidden" name="action" value="delete" />
                    <input type="hidden" name="id" value="${e.id}" />
                    <button class="btn btn-sm btn-ghost" type="submit">حذف</button>
                  </form>
                </td>
              </tr>`
            )
            .join('')}
        </tbody>
      </table>
    </div>
    ${pager({ page: list.page, pages: list.pages, hrefFor: (n) => link({ page: n }) })}
  </div>`;
  return adminShell({ user, active: '/app/employees', title: 'دليل الموظفين', subtitle: 'كل الموظفين والإدارات والمديرين', body });
}

export function attendancePage({ user, rows, hours, kpis, term = '', page = 1, link, flash, error = '' }) {
  const list = applyList({
    rows,
    term,
    page,
    perPage: 60,
    cells: (a) => [a.employee_name, a.department, clock(a.checked_in_at), a.checked_out_at ? clock(a.checked_out_at) : 'لسه في الشغل', a.method, a.status],
  });
  const maxHour = Math.max(...hours.map((h) => h.n), 1);
  const body = `${flashBlock(flash, error)}
  <div class="kpi-grid">
    ${kpi('حاضر اليوم', num(kpis.presentToday), 'بصمة أو تطبيق', 'green')}
    ${kpi('عن بعد', num(kpis.remoteToday), 'شغّالين من البيت')}
    ${kpi('في إجازة', num(kpis.onLeaveToday), 'إجازة معتمدة النهاردة')}
  </div>
  <div class="card" style="margin-top:16px">
    <div class="card-head"><h3>توزيع الحضور على ساعات الصباح</h3><span class="chip">النهاردة</span></div>
    <div class="chart hours">
      ${hours
        .map(
          (h) => { const hh = h.n === 0 ? 0 : Math.max(3, Math.round((h.n / maxHour) * 100)); return `<div class="col" title="${num(h.hour)}:00 · ${num(h.n)} حضور" data-tip="${num(h.hour)}:00 · ${num(h.n)} حضور"><div class="bar${hh ? '' : ' zero'}" style="height:${hh}%"></div></div>`; }
        )
        .join('')}
    </div>
    <div class="chart-axis">
      ${[hours[0], hours[Math.floor((hours.length - 1) / 2)], hours[hours.length - 1]]
        .filter(Boolean)
        .map((h) => `<span>${num(h.hour)}:00</span>`)
        .join('')}
    </div>
    <div class="chart-legend"><span class="sw"></span>تسجيل دخول</div>
  </div>
  ${searchBox({ action: '/app/attendance', term, clearHref: link({ q: '' }) })}
  <div class="card" style="margin-top:16px">
    <div class="card-head"><h3>سجل حضور اليوم</h3>${countLine(list)}</div>
    ${list.rows.length ? '' : `<div class="empty-note">${emptyNote(term)}</div>`}
    <div class="table-wrap">
      <table class="data">
        <thead><tr><th>الموظف</th><th>الإدارة</th><th>الدخول</th><th>الخروج</th><th>الطريقة</th><th>الحالة</th></tr></thead>
        <tbody>
          ${list.rows
            .map(
              (a) => `<tr>
                <td class="cell-strong">${esc(a.employee_name)}</td>
                <td>${esc(a.department)}</td>
                <td>${esc(clock(a.checked_in_at))}</td>
                <td class="cell-muted">${a.checked_out_at ? esc(clock(a.checked_out_at)) : 'لسه في الشغل'}</td>
                <td><span class="badge badge-soft">${esc(a.method)}</span></td>
                <td>${statusBadge(a.status)}</td>
              </tr>`
            )
            .join('')}
        </tbody>
      </table>
    </div>
    ${pager({ page: list.page, pages: list.pages, hrefFor: (n) => link({ page: n }) })}
  </div>`;
  return adminShell({ user, active: '/app/attendance', title: 'الحضور', subtitle: 'حضور اليوم وساعات الدخول', body });
}

export function leavePage({ user, rows, statuses, status = '', term = '', page = 1, link, flash, error = '' }) {
  const list = applyList({
    rows,
    term,
    page,
    perPage: 50,
    cells: (l) => [l.employee_name, l.department, l.kind, arShortDate(l.from_date), arShortDate(l.to_date), num(l.days), l.reason, l.status],
  });
  const body = `${flashBlock(flash, error)}
  <div class="filters">
    <a class="chip${status ? '' : ' on'}" href="${esc(link({ status: '' }))}">الكل</a>
    ${statuses
      .map((s) => `<a class="chip${status === s.status ? ' on' : ''}" href="${esc(link({ status: s.status }))}">${esc(s.status)} · ${num(s.n)}</a>`)
      .join('')}
  </div>
  ${searchBox({ action: '/app/leave', term, hidden: { status }, clearHref: link({ q: '' }) })}
  <div class="card">
    <div class="card-head"><h3>طلبات الإجازة</h3>${countLine(list)}</div>
    ${list.rows.length ? '' : `<div class="empty-note">${emptyNote(term)}</div>`}
    <div class="table-wrap">
      <table class="data">
        <thead><tr><th>الموظف</th><th>الإدارة</th><th>النوع</th><th>من</th><th>إلى</th><th>الأيام</th><th class="col-hide">السبب</th><th>الحالة</th><th></th></tr></thead>
        <tbody>
          ${list.rows
            .map(
              (l) => `<tr>
                <td class="cell-strong">${esc(l.employee_name)}</td>
                <td>${esc(l.department)}</td>
                <td>${esc(l.kind)}</td>
                <td class="cell-muted">${esc(arShortDate(l.from_date))}</td>
                <td class="cell-muted">${esc(arShortDate(l.to_date))}</td>
                <td>${num(l.days)}</td>
                <td class="cell-muted col-hide">${esc(l.reason)}</td>
                <td>${
                  l.status === 'معلق'
                    ? '<span class="badge badge-amber">معلق</span>'
                    : l.status === 'موافق'
                      ? '<span class="badge badge-ok">موافق</span>'
                      : '<span class="badge badge-red">مرفوض</span>'
                }</td>
                <td>${
                  l.status === 'معلق'
                    ? `<form method="post" action="/app/leave" class="inline-form">
                         <input type="hidden" name="id" value="${l.id}" />
                         <button class="btn btn-sm" name="action" value="approve" type="submit">موافقة</button>
                         <button class="btn btn-sm btn-ghost" name="action" value="reject" type="submit">رفض</button>
                       </form>`
                    : ''
                }</td>
              </tr>`
            )
            .join('')}
        </tbody>
      </table>
    </div>
    ${pager({ page: list.page, pages: list.pages, hrefFor: (n) => link({ page: n }) })}
  </div>`;
  return adminShell({ user, active: '/app/leave', title: 'الإجازات', subtitle: 'طلبات الإجازة ورصيد كل موظف', body });
}

export function payrollPage({ user, runs, totals, month, flash, error = '' }) {
  const body = `${flashBlock(flash, error)}
  <div class="kpi-grid">
    ${kpi('صافي المرتبات', money(totals.net), month ? `شهر ${esc(arMonth(month))}` : '—', 'green')}
    ${kpi('إجمالي الأساسي', money(totals.basic), arCount(totals.n, 'قسيمة واحدة', 'قسيمتين', 'قسائم', 'قسيمة'))}
    ${kpi('البدلات', money(totals.allowances), `الخصومات ${money(totals.deductions)}`)}
  </div>
  <div class="card" style="margin-top:16px">
    <div class="card-head"><h3>دورات المرتبات</h3><a class="btn btn-sm btn-ghost" href="/app/payslips">قسائم المرتب</a></div>
    <div class="table-wrap">
      <table class="data">
        <thead><tr><th>الشهر</th><th>عدد الموظفين</th><th>الإجمالي</th><th>الصافي</th><th>الحالة</th><th>تاريخ التنفيذ</th></tr></thead>
        <tbody>
          ${runs
            .map(
              (r) => `<tr>
                <td class="cell-strong">${esc(arMonth(r.month))}</td>
                <td>${num(r.employees)}</td>
                <td>${money(r.gross)}</td>
                <td>${money(r.net)}</td>
                <td><span class="badge badge-ok">${esc(r.status)}</span></td>
                <td class="cell-muted">${esc(arDate(r.run_at))}</td>
              </tr>`
            )
            .join('')}
        </tbody>
      </table>
    </div>
  </div>`;
  return adminShell({ user, active: '/app/payroll', title: 'المرتبات', subtitle: 'دورات الرواتب الشهرية', body });
}

export function payslipsPage({ user, rows, months, month, totals, term = '', page = 1, link, flash, error = '' }) {
  const list = applyList({
    rows,
    term,
    page,
    perPage: 60,
    cells: (p) => [p.employee_name, p.department, money(p.basic), money(p.allowances), money(p.deductions), money(p.net), p.status],
  });
  const body = `${flashBlock(flash, error)}
  <div class="filters">
    ${months
      .map((m) => `<a class="chip${m.month === month ? ' on' : ''}" href="${esc(link({ month: m.month }))}">${esc(arMonth(m.month))} · ${num(m.n)}</a>`)
      .join('')}
  </div>
  ${searchBox({ action: '/app/payslips', term, hidden: { month }, clearHref: link({ q: '' }) })}
  <div class="kpi-grid">
    ${kpi('قسائم الشهر', num(totals.n), esc(arMonth(month)))}
    ${kpi('الصافي', money(totals.net), 'بعد البدلات والخصومات', 'green')}
    ${kpi('الخصومات', money(totals.deductions), 'تأمينات وضرائب')}
  </div>
  <div class="card" style="margin-top:16px">
    <div class="card-head"><h3>قسائم المرتب</h3>${countLine(list)}</div>
    ${list.rows.length ? '' : `<div class="empty-note">${emptyNote(term)}</div>`}
    <div class="table-wrap">
      <table class="data">
        <thead><tr><th>الموظف</th><th>الإدارة</th><th>الأساسي</th><th>البدلات</th><th>الخصومات</th><th>الصافي</th><th>الحالة</th></tr></thead>
        <tbody>
          ${list.rows
            .map(
              (p) => `<tr>
                <td class="cell-strong">${esc(p.employee_name)}</td>
                <td>${esc(p.department)}</td>
                <td>${money(p.basic)}</td>
                <td>${money(p.allowances)}</td>
                <td>${money(p.deductions)}</td>
                <td><b>${money(p.net)}</b></td>
                <td><span class="badge badge-ok">${esc(p.status)}</span></td>
              </tr>`
            )
            .join('')}
        </tbody>
      </table>
    </div>
    ${pager({ page: list.page, pages: list.pages, hrefFor: (n) => link({ page: n }) })}
  </div>`;
  return adminShell({ user, active: '/app/payslips', title: 'قسائم المرتب', subtitle: 'قسيمة كل موظف لكل شهر', body });
}

export function performancePage({ user, rows, avg, term = '', page = 1, link, flash, error = '' }) {
  const list = applyList({
    rows,
    term,
    page,
    perPage: 50,
    cells: (p) => [p.employee_name, p.department, p.period, String(p.score), `${num(p.goals_met)} من 6`, p.reviewer, p.notes],
  });
  const body = `${flashBlock(flash, error)}
  <div class="kpi-grid">
    ${kpi('متوسط التقييم', `${avg.avg} / 5`, arCount(avg.n, 'تقييم واحد', 'تقييمين', 'تقييمات', 'تقييم'), 'green')}
    ${kpi('أعلى تقييم', rows[0] ? `${rows[0].score} / 5` : '—', rows[0] ? rows[0].employee_name : '')}
  </div>
  ${searchBox({ action: '/app/performance', term, clearHref: link({ q: '' }) })}
  <div class="card" style="margin-top:16px">
    <div class="card-head"><h3>تقييم الأداء</h3>${countLine(list)}</div>
    ${list.rows.length ? '' : `<div class="empty-note">${emptyNote(term)}</div>`}
    <div class="table-wrap">
      <table class="data">
        <thead><tr><th>الموظف</th><th>الإدارة</th><th>الفترة</th><th>الدرجة</th><th>الأهداف المحققة</th><th>المدير</th><th>ملاحظات</th></tr></thead>
        <tbody>
          ${list.rows
            .map(
              (p) => `<tr>
                <td class="cell-strong">${esc(p.employee_name)}</td>
                <td>${esc(p.department)}</td>
                <td>${esc(p.period)}</td>
                <td><span class="score">${esc(String(p.score))}</span></td>
                <td>${num(p.goals_met)} من 6</td>
                <td>${esc(p.reviewer)}</td>
                <td class="cell-muted">${esc(p.notes)}</td>
              </tr>`
            )
            .join('')}
        </tbody>
      </table>
    </div>
    ${pager({ page: list.page, pages: list.pages, hrefFor: (n) => link({ page: n }) })}
  </div>`;
  return adminShell({ user, active: '/app/performance', title: 'الأداء', subtitle: 'تقييم الموظفين والأهداف', body });
}

export function recruitmentPage({ user, jobs, applicants, stages, term = '', page = 1, link, flash, error = '' }) {
  const jobList = applyList({
    rows: jobs,
    term,
    page: 1,
    perPage: 50,
    cells: (j) => [j.title, j.department, num(j.openings), num(j.applicants), j.stage, arDate(j.posted_at)],
  });
  const applicantList = applyList({
    rows: applicants,
    term,
    page,
    perPage: 30,
    cells: (a) => [a.name, a.job_title, a.stage, String(a.score)],
  });
  const body = `${flashBlock(flash, error)}
  ${searchBox({ action: '/app/recruitment', term, clearHref: link({ q: '' }) })}
  <div class="card">
    <div class="card-head"><h3>الوظائف المفتوحة</h3>${countLine(jobList)}</div>
    ${jobList.rows.length ? '' : `<div class="empty-note">${emptyNote(term)}</div>`}
    <div class="table-wrap">
      <table class="data">
        <thead><tr><th>الوظيفة</th><th>الإدارة</th><th>عدد المطلوب</th><th>المتقدمون</th><th>المرحلة</th><th>تاريخ النشر</th></tr></thead>
        <tbody>
          ${jobList.rows
            .map(
              (j) => `<tr>
                <td class="cell-strong">${esc(j.title)}</td>
                <td>${esc(j.department)}</td>
                <td>${num(j.openings)}</td>
                <td>${num(j.applicants)}</td>
                <td><span class="badge ${j.stage === 'مغلق' ? 'badge-red' : 'badge-ok'}">${esc(j.stage)}</span></td>
                <td class="cell-muted">${esc(arDate(j.posted_at))}</td>
              </tr>`
            )
            .join('')}
        </tbody>
      </table>
    </div>
  </div>
  <div class="grid-2" style="margin-top:16px;align-items:start">
    <div class="card">
      <div class="card-head"><h3>آخر المتقدمين</h3>${countLine(applicantList)}</div>
      ${applicantList.rows.length ? '' : `<div class="empty-note">${emptyNote(term)}</div>`}
      <div class="table-wrap">
        <table class="data">
          <thead><tr><th>الاسم</th><th>الوظيفة</th><th>المرحلة</th></tr></thead>
          <tbody>
            ${applicantList.rows
              .map(
                (a) => `<tr>
                  <td class="cell-strong">${esc(a.name)}</td>
                  <td>${esc(a.job_title)}</td>
                  <td><span class="badge badge-soft">${esc(a.stage)} · ${num(a.score)}</span></td>
                </tr>`
              )
              .join('')}
          </tbody>
        </table>
      </div>
      ${pager({ page: applicantList.page, pages: applicantList.pages, hrefFor: (n) => link({ page: n }) })}
    </div>
    <div class="card">
      <div class="card-head"><h3>مراحل التوظيف</h3></div>
      ${stages
        .map(
          (s) => `<div class="activity-row"><span class="cell-icon">${I.recruit}</span>
            <div><div class="cell-strong">${esc(s.stage)}</div><div class="cell-muted">${arCount(s.n, 'متقدم واحد', 'متقدمين', 'متقدمين', 'متقدم')}</div></div></div>`
        )
        .join('')}
    </div>
  </div>`;
  return adminShell({ user, active: '/app/recruitment', title: 'التوظيف', subtitle: 'الوظائف المفتوحة والمتقدمون', body });
}

export function reportsPage({ user, kpis, series, departments, runs, stages, flash }) {
  const body = `${flashBlock(flash)}
  <div class="kpi-grid four">
    ${kpi('الموظفون', num(kpis.employees), arCount(kpis.departments, 'إدارة واحدة', 'إدارتين', 'إدارات', 'إدارة'))}
    ${kpi('حضور اليوم', num(kpis.presentToday), `${num(kpis.remoteToday)} عن بعد`, 'green')}
    ${kpi('صافي الشهر', money(kpis.netThisMonth), 'قسائم الشهر الماضي')}
    ${kpi('وظائف مفتوحة', num(kpis.openJobs), 'في مرحلة التوظيف')}
  </div>
  <div class="grid-2" style="margin-top:16px;align-items:start">
    <div class="card">
      <div class="card-head"><h3>الحضور — آخر 14 يوم</h3></div>
      ${bars(series)}
    </div>
    <div class="card">
      <div class="card-head"><h3>الإدارات</h3></div>
      <div class="table-wrap">
        <table class="data">
          <thead><tr><th>الإدارة</th><th>موظفون</th><th>إجمالي الأساسي</th></tr></thead>
          <tbody>
            ${departments
              .map((d) => `<tr><td class="cell-strong">${esc(d.name)}</td><td>${num(d.n)}</td><td>${money(d.payroll)}</td></tr>`)
              .join('')}
          </tbody>
        </table>
      </div>
    </div>
  </div>
  <div class="grid-2" style="margin-top:16px;align-items:start">
    <div class="card">
      <div class="card-head"><h3>دورات المرتبات</h3></div>
      <div class="table-wrap">
        <table class="data">
          <thead><tr><th>الشهر</th><th>موظفون</th><th>الصافي</th></tr></thead>
          <tbody>
            ${runs.map((r) => `<tr><td class="cell-strong">${esc(arMonth(r.month))}</td><td>${num(r.employees)}</td><td>${money(r.net)}</td></tr>`).join('')}
          </tbody>
        </table>
      </div>
    </div>
    <div class="card">
      <div class="card-head"><h3>مراحل التوظيف</h3></div>
      ${stages
        .map(
          (s) => `<div class="activity-row"><span class="cell-icon">${I.recruit}</span>
            <div><div class="cell-strong">${esc(s.stage)}</div><div class="cell-muted">${arCount(s.n, 'متقدم واحد', 'متقدمين', 'متقدمين', 'متقدم')}</div></div></div>`
        )
        .join('')}
    </div>
  </div>`;
  return adminShell({ user, active: '/app/reports', title: 'التقارير', subtitle: 'أداء الشركة خلال الفترة', body });
}

export function adminPage({ user, settings, kpis, users, flash }) {
  const map = Object.fromEntries(settings.map((s) => [s.key, s.value]));
  const body = `${flashBlock(flash)}
  <div class="grid-2" style="align-items:start">
    <div class="card">
      <div class="card-head"><h3>بيانات الشركة</h3></div>
      <form method="post" action="/app/admin" class="stack">
        <div class="field"><label>اسم الشركة</label><input name="company_name" value="${esc(map.company_name || '')}" /></div>
        <div class="field"><label>الفرع</label><input name="branch_name" value="${esc(map.branch_name || '')}" /></div>
        <div class="field"><label>التليفون</label><input name="phone" dir="ltr" value="${esc(map.phone || '')}" /></div>
        <div class="field"><label>العنوان</label><input name="address" value="${esc(map.address || '')}" /></div>
        <div class="field"><label>مواعيد العمل</label><input name="work_hours" value="${esc(map.work_hours || '')}" /></div>
        <div class="field"><label>رصيد الإجازة السنوية</label><input name="annual_leave" dir="ltr" value="${esc(map.annual_leave || '')}" /></div>
        <button class="btn" type="submit">حفظ</button>
      </form>
    </div>
    <div>
      <div class="card">
        <div class="card-head"><h3>مستخدمو النظام</h3></div>
        <div class="user-list">
              ${users
                .map(
                  (u) => `<div class="user-row">
                  <div class="u-main">
                    <div class="u-name">${esc(u.name)}</div>
                    <div class="u-meta">${esc(u.job_title)} · <span dir="ltr">${esc(u.email)}</span></div>
                  </div>
                  ${u.id === user.id ? '<span class="u-self">حسابك</span>' : `<form method="post" action="/app/admin/users" class="inline-form" onsubmit="return confirm('${esc(flashMsg(shellContext().lang, 'confirmUserDelete'))}');"><input type="hidden" name="action" value="delete" /><input type="hidden" name="id" value="${u.id}" /><button class="btn btn-sm btn-ghost" type="submit">حذف</button></form>`}
                </div>`
                )
                .join('')}
            </div>
      </div>
      <div class="card" style="margin-top:16px">
        <div class="card-head"><h3>إضافة مستخدم</h3></div>
        <form method="post" action="/app/admin/users" class="form-grid">
          <input type="hidden" name="action" value="create" />
          <div class="field"><label>الاسم</label><input name="name" required /></div>
          <div class="field"><label>البريد</label><input name="email" type="email" dir="ltr" required /></div>
          <div class="field"><label>كلمة المرور</label><input name="password" type="password" minlength="8" required /></div>
          <div class="field"><label>الدور</label><select name="role"><option value="admin">مدير</option><option value="staff">موظف</option></select></div>
          <div class="field"><label>المسمى</label><input name="job_title" value="مدير الموارد البشرية" required /></div>
          <div class="field" style="align-self:end"><button class="btn" type="submit">إضافة المستخدم</button></div>
        </form>
      </div>
      <div class="card" style="margin-top:16px">
        <div class="card-head"><h3>ملخص سريع</h3></div>
        ${kpi('موظفون', num(kpis.employees), 'على النظام')}
        ${kpi('طلبات إجازة معلقة', num(kpis.pendingLeave), 'تحتاج قرار')}
      </div>
    </div>
  </div>`;
  return adminShell({ user, active: '/app/admin', title: 'الإعدادات', subtitle: 'بيانات الشركة والمستخدمين', body });
}
