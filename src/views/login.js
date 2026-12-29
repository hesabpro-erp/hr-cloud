import { doc, esc, I, logo } from './layout.js';
import { num, money } from '../format.js';

export function loginPage({ kpis, error = '', next = '' }) {
  const body = `<div class="auth-wrap">
  <div class="auth-side">
    <div>
      <div class="brand">${logo({ size: 30, tone: 'light' })}</div>
      <h2 style="font-size:30px;line-height:1.5;margin:26px 0 12px">فريقك وحضوره ومرتباته في نظام واحد</h2>
      <p style="color:#b6e3c6;line-height:2;margin:0 0 26px">موظفين، حضور، إجازات، مرتبات وتقييم — كله في مكان واحد.</p>
      <div class="stat-line" style="border-color:#15803d;color:#fff"><b>${num(kpis.employees)}</b><span style="color:#cdebd8">موظف على النظام</span></div>
      <div class="stat-line" style="border-color:#15803d;color:#fff"><b>${num(kpis.presentToday)}</b><span style="color:#cdebd8">حاضر النهاردة</span></div>
      <div class="stat-line" style="border-color:#15803d;color:#fff"><b>${money(kpis.netThisMonth)}</b><span style="color:#cdebd8">صافي مرتبات الشهر</span></div>
    </div>
  </div>
  <div class="auth-main">
    <div class="auth-card">
      <h1 style="font-size:26px;margin:0 0 6px">تسجيل الدخول</h1>
      <p style="color:var(--muted);margin:0 0 22px">ادخل ببيانات حسابك في HR Cloud</p>
      ${error ? `<div class="alert alert-error">${esc(error)}</div>` : ''}
      <form method="post" action="/login">
        <input type="hidden" name="next" value="${esc(next)}" />
        <div class="field"><label>البريد الإلكتروني</label><input name="email" type="email" dir="ltr" required placeholder="admin@hrcloud.app" /></div>
        <div class="field"><label>كلمة المرور</label><input name="password" type="password" required placeholder="••••••••" /></div>
        <button class="btn btn-block" type="submit">دخول</button>
      </form>
      <div class="demo-accounts">
        <div class="cell-muted" style="font-size:13px;margin-bottom:8px">حسابات تجريبية للعرض</div>
        <a class="demo-btn" href="/login/demo/admin">${I.user}<span>مدير الموارد البشرية</span></a>
        <a class="demo-btn" href="/login/demo/staff">${I.badge}<span>موظف</span></a>
      </div>
      <p style="margin:18px 0 0;font-size:13px;color:var(--muted);display:flex;align-items:center;justify-content:space-between;gap:10px"><a href="/" style="color:#16a34a">العودة للرئيسية</a><span class="lang-pill"><a href="/lang/ar" class="lang-opt">عربي</a><span class="lang-sep">|</span><a href="/lang/en" class="lang-opt">EN</a></span></p>
    </div>
  </div>
</div>`;
  return doc({ title: 'تسجيل الدخول · HR Cloud', description: 'دخول إلى نظام HR Cloud', body });
}
