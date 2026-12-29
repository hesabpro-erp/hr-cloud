import { doc, esc, I, logo, langSwitch } from './layout.js';
import { money, num, arShortDate, arMonth, clockTime, arCount } from '../format.js';

const clock = (d) => clockTime(d);

function shell({ title, subtitle, body, user, active = 'home', flash = '' }) {
  const tabs = [
    ['/m/employee', 'الرئيسية', I.home, active === 'home'],
    ['/m/employee?act=leave', 'الإجازات', I.leave, active === 'leave'],
    ['/m/employee?act=payslip', 'قسيمة المرتب', I.receipt, active === 'payslip'],
    ['/m/employee?act=me', 'حسابي', I.user, active === 'me'],
  ];
  return doc({
    title: `${title} · HR Cloud`,
    description: subtitle,
    body: `<div class="mobile-stage">
  <div class="device">
    <div class="device-screen">
      <header class="m-head">
        <div class="t">${logo({ size: 22, tone: 'light' })}</div>
        <div class="s">${esc(subtitle)}</div>
        ${langSwitch()}
      </header>
      <div class="m-body">${body}</div>
      <nav class="m-tabs">
        ${tabs.map(([href, label, icon, on]) => `<a href="${href}" class="${on ? 'on' : ''}" title="${esc(label)}">${icon}</a>`).join('')}
      </nav>
    </div>
  </div>
</div>
<p class="m-note" style="margin-top:14px">${esc(user.name)} · ${esc(user.job_title)} · <a href="/logout" style="color:#16a34a">خروج</a></p>`,
  });
}

export function employeeApp({ user, employee, today, balance, payslip, requests, monthCount, peers, flash = '', error = '', act = '' }) {
  const note = flash
    ? `<div class="alert alert-ok" style="margin:0">${esc(flash)}</div>`
    : error
      ? `<div class="alert alert-error" style="margin:0">${esc(error)}</div>`
      : '';

  let body;
  if (act === 'leave') {
    body = `${note}
      <form class="m-form" method="post" action="/m/employee/leave">
        <div><label>نوع الإجازة</label>
          <select name="kind">
            <option value="سنوية">سنوية</option>
            <option value="مرضية">مرضية</option>
            <option value="طارئة">طارئة</option>
          </select>
        </div>
        <div><label>عدد الأيام</label><input name="days" type="number" min="1" max="14" value="1" required /></div>
        <div><label>السبب</label><input name="reason" required placeholder="ظرف عائلي" /></div>
        <button class="m-btn" type="submit">أرسل الطلب</button>
        <a class="m-note" href="/m/employee">إلغاء</a>
      </form>
      <div class="m-row plain" style="background:#fff;border:1px solid #e3e9e1;display:block">
        <div style="font-size:12.5px;color:#6b7a90;margin-bottom:8px">آخر الطلبات</div>
        ${requests.length
          ? requests
              .map(
                (r) => `<div style="display:flex;justify-content:space-between;gap:8px;padding:6px 0;border-bottom:1px solid #eef2ef">
            <span style="font-size:13px">${esc(r.kind)} · ${arCount(r.days, 'يوم واحد', 'يومين', 'أيام', 'يوم')}</span>
            <span style="font-size:13px;color:${r.status === 'موافق' ? '#16a34a' : r.status === 'مرفوض' ? '#b42318' : '#b45309'};font-weight:700">${esc(r.status)}</span>
          </div>`
              )
              .join('')
          : '<div style="font-size:13px;color:#6b7a90">لا توجد طلبات</div>'}
      </div>`;
  } else if (act === 'payslip') {
    body = `${note}
      <div class="m-row plain" style="background:#fff;border:1px solid #e3e9e1;display:block">
        <div style="font-size:12.5px;color:#6b7a90;margin-bottom:10px">مفردات المرتب — ${payslip ? esc(arMonth(payslip.month)) : '—'}</div>
        ${payslip
          ? `<div style="display:flex;justify-content:space-between;padding:6px 0;border-bottom:1px solid #eef2ef"><span style="font-size:13px">الأساسي</span><span style="font-size:13px;font-weight:700">${money(payslip.basic)}</span></div>
             <div style="display:flex;justify-content:space-between;padding:6px 0;border-bottom:1px solid #eef2ef"><span style="font-size:13px">البدلات</span><span style="font-size:13px;font-weight:700;color:#16a34a">+ ${money(payslip.allowances)}</span></div>
             <div style="display:flex;justify-content:space-between;padding:6px 0;border-bottom:1px solid #eef2ef"><span style="font-size:13px">الخصومات</span><span style="font-size:13px;font-weight:700;color:#b42318">- ${money(payslip.deductions)}</span></div>
             <div style="display:flex;justify-content:space-between;padding:8px 0"><span style="font-size:13.5px;font-weight:700">الصافي</span><span style="font-size:14px;font-weight:800;color:#0b2540">${money(payslip.net)}</span></div>`
          : '<div style="font-size:13px;color:#6b7a90">لا توجد قسيمة بعد</div>'}
      </div>
      <div class="m-row"><span>صدرت ${payslip ? esc(arShortDate(payslip.issued_at)) : '—'}</span><span class="m-ic">${I.receipt}</span></div>`;
  } else if (act === 'me') {
    body = `${note}
      <div class="m-row"><span>${esc(employee ? employee.title : 'موظف')} — ${esc(employee ? employee.department : '')}</span><span class="m-ic">${I.badge}</span></div>
      <div class="m-row"><span>كود الموظف ${esc(employee ? employee.code : '—')}</span><span class="m-ic">${I.qr}</span></div>
      <div class="m-row"><span>المدير المباشر: ${esc(employee ? employee.manager : '—')}</span><span class="m-ic">${I.user}</span></div>
      <div class="m-row"><span>${arCount(monthCount, 'يوم واحد', 'يومين', 'أيام', 'يوم')} حضور في آخر 30 يوم</span><span class="m-ic">${I.clock}</span></div>
      <div class="m-row plain" style="background:#fff;border:1px solid #e3e9e1;display:block">
        <div style="font-size:12.5px;color:#6b7a90;margin-bottom:8px">زملاء في نفس الإدارة</div>
        ${peers.map((p) => `<div style="display:flex;justify-content:space-between;padding:5px 0"><span style="font-size:13px">${esc(p.name)}</span><span style="font-size:12.5px;color:#6b7a90">${esc(p.title)}</span></div>`).join('')}
      </div>`;
  } else {
    body = `${note}
      <div class="m-hero">
        <div class="m-hero-t">${today ? `حضرت ${esc(clock(today.checked_in_at))}` : 'لسه مسجّلتش حضور النهاردة'}</div>
        <div class="m-hero-s">${esc(employee ? employee.department : '')} · ${esc(employee ? employee.work_mode : '')}</div>
      </div>
      <div class="m-row"><span>رصيد الإجازات ${arCount(balance, 'يوم واحد', 'يومين', 'أيام', 'يوم')}</span><span class="m-ic">${I.leave}</span></div>
      <a class="m-row" href="/m/employee?act=leave"><span>طلب إجازة</span><span class="m-ic">${I.leave}</span></a>
      <a class="m-row" href="/m/employee?act=payslip"><span>مفردات المرتب${payslip ? ` — ${money(payslip.net)}` : ''}</span><span class="m-ic">${I.receipt}</span></a>
      <form method="post" action="/m/employee/checkin"><button class="m-btn" type="submit">تسجيل حضور</button></form>
      <div class="m-row plain" style="background:#fff;border:1px solid #e3e9e1;display:block">
        <div style="font-size:12.5px;color:#6b7a90;margin-bottom:6px">آخر قسيمة مرتب</div>
        <div style="font-weight:700;margin-bottom:4px">${payslip ? money(payslip.net) : '—'}</div>
        <div style="font-size:12px;color:#6b7a90">${payslip ? `شهر ${esc(arMonth(payslip.month))} · ${esc(payslip.status)}` : ''}</div>
      </div>`;
  }

  return shell({ title: 'تطبيق الموظف', subtitle: 'تطبيق الموظف', body, user, active: act || 'home' });
}
