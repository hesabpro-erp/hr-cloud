import { doc, esc, publicNav, publicFooter, I } from './layout.js';
import { money, num, arShortDate } from '../format.js';

const PHOTO_BY_NAME = {
  'محمد طارق': 'desk',
  'سارة محمود': 'headset',
  'كريم علي': 'remote-man',
  'هبة حسن': 'leave',
};

const PHOTO_FALLBACK = ['desk', 'headset', 'remote-man', 'leave', 'meeting', 'workshop'];

function clock(d) {
  const date = new Date(d);
  const h = date.getHours();
  const m = String(date.getMinutes()).padStart(2, '0');
  const suffix = h >= 12 ? 'م' : 'ص';
  const hh = h > 12 ? h - 12 : h === 0 ? 12 : h;
  return `${hh}:${m} ${suffix}`;
}

function heroBars(series) {
  const max = Math.max(...series.map((s) => s.count), 1);
  return `<div class="mini-bars">
      ${series
        .map((s) => `<span style="height:${Math.max(8, Math.round((s.count / max) * 100))}%" title="${esc(arShortDate(s.date))} · ${num(s.count)} حضور"></span>`)
        .join('\n      ')}
    </div>`;
}

export function landingPage({ kpis, series, board, plans, departments }) {
  const cards = board.map((b, i) => ({
    name: b.name,
    status: b.status,
    note:
      b.status === 'إجازة'
        ? 'إجازة معتمدة'
        : b.checked_in_at
          ? `${b.status} ${clock(b.checked_in_at)}`
          : 'لم يسجّل حضور',
    title: b.title,
    photo: PHOTO_BY_NAME[b.name] || PHOTO_FALLBACK[i % PHOTO_FALLBACK.length],
  }));

  const body = `${publicNav({ active: 'الرئيسية' })}
<main>
  <section class="hero">
    <div class="hero-inner">
      <div class="hero-copy">
        <h1>فريقك وحضوره ومرتباته<br />في نظام واحد</h1>
        <p>نظام سهل وسريع على الكمبيوتر والموبايل، بالعربي والإنجليزي.</p>
        <div class="hero-actions">
          <a class="btn" href="/login">جرّب دلوقتي</a>
          <a class="btn btn-ghost" href="#attendance">شاهد العرض</a>
        </div>
      </div>
      <div class="hero-card">
        <div class="mini-grid">
          <div class="mini-kpi"><div class="v">${num(kpis.employees)}</div><div class="l">موظف</div></div>
          <div class="mini-kpi"><div class="v">${num(kpis.presentToday)}</div><div class="l">حاضر اليوم</div></div>
          <div class="mini-kpi"><div class="v">${num(kpis.pendingLeave)}</div><div class="l">طلبات إجازة</div></div>
        </div>
        ${heroBars(series.slice(-12))}
      </div>
    </div>
    <div class="hero-phone">
      <div class="phone-mock">
        <div class="phone-screen">
          <div class="phone-head">سجل حضوري</div>
          <div class="phone-rows">
            ${cards
              .slice()
              .reverse()
              .map((c) => `<div class="phone-row"><span>${esc(c.name)}</span><span class="q">${esc(c.status)}</span></div>`)
              .join('\n            ')}
          </div>
        </div>
      </div>
    </div>
  </section>

  <section class="products-strip" id="attendance">
    <div class="strip-inner">
      <div class="strip-cards">
        ${cards
          .map(
            (c) => `<div class="product-card">
          <div class="product-thumb"><img src="/img/${c.photo}.jpg" alt="${esc(c.name)}" width="800" height="600" loading="lazy" /></div>
          <h4>${esc(c.name)}</h4>
          <span>${esc(c.note)}</span>
        </div>`
          )
          .join('\n        ')}
      </div>
    </div>
  </section>

  <section class="section" id="features">
    <div class="section-head">
      <h2>من أول تعيين لحد قسيمة المرتب</h2>
      <p>الحضور والإجازات والمرتبات والتقييم في مكان واحد، والمدير يشوف فريقه في لمحة.</p>
    </div>
    <div class="feature-grid">
      <div class="feature"><div class="ico">${I.clock}</div><h3>حضور بالبصمة والتطبيق</h3><p>الموظف يسجّل من الموبايل أو من جهاز البصمة، والتقرير يتجمع لوحده.</p></div>
      <div class="feature"><div class="ico">${I.leave}</div><h3>إجازات برصيد محسوب</h3><p>رصيد 21 يوم في السنة، وكل طلب بيمشي على موافقة المدير المباشر.</p></div>
      <div class="feature"><div class="ico">${I.wallet}</div><h3>مرتبات وقسائم</h3><p>بدلات وخصومات وضرائب، وقسيمة مرتب لكل موظف كل شهر.</p></div>
      <div class="feature"><div class="ico">${I.star}</div><h3>تقييم أداء</h3><p>درجة لكل موظف مع الأهداف المحققة ورأي المدير المباشر.</p></div>
    </div>
  </section>

  <section class="section" id="employees" style="background:#fff">
    <div class="split-2-1">
      <div>
        <h2 style="font-size:28px;margin:0 0 10px">دليل الموظفين مربوط بالهيكل</h2>
        <p style="color:var(--muted);line-height:2;margin:0 0 16px">
          ${num(kpis.departments)} إدارة، وكل موظف له مدير مباشر وقسم وطريقة عمل (من المكتب أو عن بعد).
          تعرف مين حاضر النهاردة، ومين في إجازة، ومين محتاج متابعة، من غير ما تسأل حد.
        </p>
        <div class="grid-2">
          <div class="stat-line"><b>${num(kpis.remoteToday)}</b><span>شغّالين عن بعد النهاردة</span></div>
          <div class="stat-line"><b>${num(kpis.openJobs)}</b><span>وظيفة مفتوحة للتوظيف</span></div>
        </div>
      </div>
      <div class="card" style="padding:18px">
        <h4 style="margin:0 0 12px;font-size:15px">أكبر الإدارات</h4>
        ${departments
          .slice(0, 4)
          .map(
            (d) => `<div class="activity-row"><span class="cell-icon">${I.users}</span>
            <div><div class="cell-strong">${esc(d.name)}</div><div class="cell-muted">${esc(d.head)} · ${esc(d.location)}</div></div>
            <span class="chip" style="margin-inline-start:auto">${num(d.headcount)} موظف</span></div>`
          )
          .join('')}
      </div>
    </div>
  </section>

  <section class="section" id="payroll">
    <div class="section-head"><h2>مرتبات بتتحسب مرة واحدة</h2><p>الأساسي والبدلات والخصومات، وقسيمة لكل موظف، وإجمالي الشهر في تقرير واحد.</p></div>
    <div class="plans">
      ${plans
        .map(
          (p, i) => `<div class="plan${i === 1 ? ' featured' : ''}"><h3>${esc(p.name)}</h3><div class="price">${money(p.price)}<span>/شهر</span></div><p>${esc(p.note)}</p><a class="btn${i === 1 ? '' : ' btn-ghost'}" href="/login">ابدأ</a></div>`
        )
        .join('\n      ')}
    </div>
  </section>

  <section class="section" id="pricing" style="background:#fff">
    <div class="section-head"><h2>أسعار واضحة لكل حجم شركة</h2><p>كل الأسعار بالجنيه المصري، وشاملة الدعم على الواتساب.</p></div>
    <div class="plans">
      <div class="plan"><h3>حتى 50 موظف</h3><div class="price">1,200 ج<span>/شهر</span></div><p>حضور، إجازات، وقسائم مرتب.</p><a class="btn btn-ghost" href="/login">ابدأ</a></div>
      <div class="plan"><h3>حتى 250 موظف</h3><div class="price">3,500 ج<span>/شهر</span></div><p>كل حاجة، مع تقييم أداء وتوظيف.</p><a class="btn btn-ghost" href="/login">ابدأ</a></div>
      <div class="plan"><h3>أكثر من 250</h3><div class="price">كلّمنا<span></span></div><p>عرض مخصص وربط مع نظام الرواتب الحالي.</p><a class="btn btn-ghost" href="/login">كلّمنا</a></div>
    </div>
  </section>
</main>
${publicFooter()}`;

  return doc({
    title: 'HR Cloud · فريقك وحضوره ومرتباته في نظام واحد',
    description: 'نظام إدارة الموظفين بالعربي: حضور، إجازات، مرتبات، قسائم مرتب، أداء وتوظيف.',
    body,
  });
}
