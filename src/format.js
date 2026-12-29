const MONTHS = [
  'يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو',
  'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر',
];

const DAYS = ['الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'];

const nf = new Intl.NumberFormat('en-US', { maximumFractionDigits: 0 });
const nf2 = new Intl.NumberFormat('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

export function money(value, currency = 'ج') {
  const n = Number(value || 0);
  // non-breaking space: the figure and its currency never split across lines
  return `${nf.format(n)} ${currency}`;
}

export function money2(value, currency = 'ج') {
  const n = Number(value || 0);
  return `${nf2.format(n)} ${currency}`;
}

export function num(value) {
  return nf.format(Number(value || 0));
}

export function pct(value) {
  return `${nf.format(Number(value || 0))}%`;
}

export function isoDate(date) {
  const d = new Date(date);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function arDate(input) {
  const d = new Date(input);
  return `${d.getDate()} ${MONTHS[d.getMonth()]} ${d.getFullYear()}`;
}

export function arShortDate(input) {
  const d = new Date(input);
  return `${d.getDate()} ${MONTHS[d.getMonth()]}`;
}

export function arDay(input) {
  return DAYS[new Date(input).getDay()];
}

export function arDateTime(input) {
  const d = new Date(input);
  const hh = String(d.getHours()).padStart(2, '0');
  const mm = String(d.getMinutes()).padStart(2, '0');
  return `${arShortDate(d)} · ${hh}:${mm}`;
}

const AR_MONTHS = ['يناير','فبراير','مارس','أبريل','مايو','يونيو','يوليو','أغسطس','سبتمبر','أكتوبر','نوفمبر','ديسمبر'];

export function arMonth(key) {
  const m = /^(\d{4})-(\d{2})$/.exec(String(key || ''));
  if (!m) return String(key || '');
  const i = Number(m[2]) - 1;
  return `${AR_MONTHS[i] || m[2]} ${m[1]}`;
}

export function daysAgo(n) {
  const d = new Date();
  d.setHours(9, 0, 0, 0);
  d.setDate(d.getDate() - n);
  return d;
}

export { MONTHS, DAYS };

// the label for a count: one word for one, another for everything else
export function plural(n, one, many) {
  return Number(n) === 1 ? one : many;
}

// Arabic counts a noun by its number: one, two, a few (3-10), many (11 and up). A
// count line that prints "2 صف" instead of "صفّان" is wrong to a reader even
// though both words are spelled right, so every number that sits next to a noun
// goes through here. Ported from the other apps so all of them agree.
export function arCount(n, one, two, few, many) {
  const v = Number(n) || 0;
  if (v === 1) return one;
  if (v === 2) return two;
  if (v >= 3 && v <= 10) return `${v} ${few}`;
  return `${v} ${many}`;
}

// Success messages are written once per language, so a value lands in the right
// place in the sentence instead of being pushed through the dictionary.
export function flashMsg(lang, key, a = '') {
  const en = lang === 'en';
  const table = {
    employeeDeleted: () => (en ? 'Employee deleted' : 'تم حذف الموظف'),
    added: () => (en ? `Added ${a}` : `تمت إضافة ${a}`),
    selfDelete: () =>
      en ? 'You cannot delete the account you are signed in with' : 'لا يمكن حذف الحساب الذي تسجل به الدخول',
    lastAdmin: () => (en ? 'The last admin cannot be deleted' : 'لا يمكن حذف آخر مدير في النظام'),
    userDeleted: () => (en ? 'User deleted' : 'تم حذف المستخدم'),
    userNeeds: () =>
      en ? 'Fill in the name, the email and a password of at least 8 characters' : 'املأ الاسم والبريد وكلمة مرور من 8 أحرف على الأقل',
    emailTaken: () => (en ? 'That email is already in use' : 'البريد مستخدم بالفعل'),
    leaveApproved: () => (en ? 'Request approved' : 'تمت الموافقة على الطلب'),
    leaveRejected: () => (en ? 'Request rejected' : 'تم رفض الطلب'),
    settingsSaved: () => (en ? 'Settings saved' : 'تم حفظ الإعدادات'),
    checkedIn: () => (en ? 'Your attendance is recorded for today' : 'تم تسجيل حضورك النهاردة'),
    leaveSent: () => (en ? 'Leave request sent to your manager' : 'تم إرسال طلب الإجازة للمدير'),
    // a filter or a month that does not exist has to say so, not show an empty
    // page that looks like an answer
    noDepartment: () =>
      en ? `No department with that number: ${a}` : `لا توجد إدارة بهذا الرقم: ${a}`,
    noStatus: () => (en ? `No leave status by that name: ${a}` : `لا توجد حالة إجازة بهذا الاسم: ${a}`),
    noMonth: () => (en ? `No payslips for that month: ${a}` : `لا توجد قسائم لهذا الشهر: ${a}`),
    noRun: () => (en ? `No payroll run for that month: ${a}` : `لا توجد دورة مرتبات لهذا الشهر: ${a}`),
    confirmEmployeeDelete: () =>
      en
        ? 'Delete this employee? Their attendance, leave and payslips go with them.'
        : 'حذف الموظف نهائياً؟ سيتم حذف حضوره وإجازاته وقسائمه.',
    confirmUserDelete: () => (en ? 'Delete this user?' : 'حذف هذا المستخدم؟'),
    badPage: () => (en ? 'That page number is not a number, so page 1 is shown' : 'رقم الصفحة ليس رقماً، فتم عرض الصفحة الأولى'),
  };
  return table[key] ? table[key]() : '';
}

// Times are stored as UTC instants; show them on the company's clock so the same
// row reads the same on any server, and in 24-hour form so no AM/PM can lie.
export function clockTime(input) {
  if (!input) return '';
  return new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Africa/Cairo',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).format(new Date(input));
}
