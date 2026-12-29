// Bilingual layer: one dictionary, one helper. Arabic is the source of truth
// (every view writes Arabic); the English view is produced from the same HTML by
// translating text nodes and attribute values with the map below.
export const LANGS = ['ar', 'en'];
export const DEFAULT_LANG = 'ar';

const TERMS = {
  // people
  'محمد': 'Mohamed', 'أحمد': 'Ahmed', 'محمود': 'Mahmoud', 'مصطفى': 'Mostafa', 'كريم': 'Karim',
  'عمر': 'Omar', 'حسن': 'Hassan', 'إبراهيم': 'Ibrahim', 'يوسف': 'Youssef', 'طارق': 'Tarek',
  'شريف': 'Sherif', 'أيمن': 'Ayman', 'هشام': 'Hesham', 'خالد': 'Khaled', 'سامح': 'Sameh',
  'علاء': 'Alaa', 'رامي': 'Rami', 'وليد': 'Walid', 'عادل': 'Adel', 'أشرف': 'Ashraf',
  'سارة': 'Sara', 'منى': 'Mona', 'هبة': 'Heba', 'نورهان': 'Nourhan', 'دينا': 'Dina',
  'ياسمين': 'Yasmine', 'مريم': 'Mariam', 'أمنية': 'Omnia', 'شيماء': 'Shaimaa', 'رانيا': 'Rania',
  'هند': 'Hend', 'سلمى': 'Salma', 'نهى': 'Noha', 'إيمان': 'Eman', 'فاطمة': 'Fatma',
  'علا': 'Ola', 'بسمة': 'Basma', 'غادة': 'Ghada',
  'علي': 'Ali', 'سعيد': 'Said', 'فؤاد': 'Fouad', 'مراد': 'Murad', 'شعبان': 'Shaban',
  'الشريف': 'El-Sherif', 'عبد الله': 'Abdallah', 'الحسيني': 'El-Husseini', 'متولي': 'Metwally',
  'رشدي': 'Roshdy', 'النجار': 'El-Naggar', 'عوض': 'Awad', 'زكي': 'Zaki', 'السيد': 'El-Sayed',
  'جابر': 'Gaber', 'قنديل': 'Kandil', 'البدري': 'El-Badry', 'سليمان': 'Soliman', 'منصور': 'Mansour',
  'رجب': 'Ragab', 'سامي': 'Samy',
  // places
  'القاهرة': 'Cairo', 'الجيزة': 'Giza', 'الإسكندرية': 'Alexandria', 'أسيوط': 'Assiut',
  'المنصورة': 'Mansoura', 'المحلة': 'Mahalla', 'القاهرة الجديدة': 'New Cairo',
  'التجمع الخامس': 'Fifth Settlement',
  // login page (the first page anyone sees)
  'فريقك وحضوره ومرتباته في نظام واحد': 'Your team, attendance and payroll in one system',
  'موظفين، حضور، إجازات، مرتبات وتقييم — كله في مكان واحد.': 'Employees, attendance, leave, payroll and reviews — all in one place.',
  'ادخل ببيانات حسابك في HR Cloud': 'Sign in with your HR Cloud account',
  'حسابات تجريبية للعرض': 'Demo accounts for display',
  'العودة للرئيسية': 'Back to home',
  'موظف على النظام': 'employees on the system',

  // landing chart and login demo block
  'حضور يومي': 'Daily attendance',
  'تسجيل دخول': 'Check-ins',
  'حاضرة': 'Present',
  'لسه في الشغل': 'Still working',
  'ظرف عائلي': 'Family circumstance',
  'ظرف خاص': 'Personal circumstance',
  'مفيش ملف موظف مرتبط بالحساب': 'No employee record is linked to this account',
  'لا توجد طلبات': 'No requests yet',
  'لا توجد قسيمة بعد': 'No payslip yet',
  'حضرت': 'Checked in',
  'البريد الإلكتروني أو كلمة المرور غير صحيحة': 'Wrong email or password',
  'املأ الحقول المطلوبة: الاسم، البريد، المسمى، الإدارة، تاريخ التعيين، الراتب': 'Fill in the required fields: name, email, title, department, hire date, salary',
  'حدث خطأ': 'Something went wrong',
  'خطأ': 'Error',
  'دخول إلى نظام HR Cloud': 'Sign in to HR Cloud',
  'حذف الموظف نهائياً؟ سيتم حذف حضوره وإجازاته وقسائمه.': 'Delete this employee? Their attendance, leave and payslips go with them.',
  'حذف هذا المستخدم؟': 'Delete this user?',
  'إدارة': 'departments',
  'قسيمة': 'payslips',
  'لم يسجّل': 'Not checked in',
  'حسابات تجريبية — اضغط لملء البيانات': 'Demo accounts — click to fill in the details',
  'كل النظام: موظفين، مرتبات، إعدادات': 'Full system: employees, payroll, settings',
  'تطبيق الموظف: حضور، إجازات، قسائم المرتب': 'Employee app: attendance, leave, payslips', 'حاضر النهاردة': 'present today',
  'صافي مرتبات الشهر': 'net payroll this month', 'حاضر اليوم': 'present today',
  'طلبات إجازة': 'leave requests', 'موظف': 'Employee', 'حضور': 'Attendance',
  'الصفحة غير موجودة': 'Page not found', 'غير موجود': 'Not found', 'الصفحة': 'Page', 'موجودة': 'found',
  'البريد الإلكتروني': 'Email', 'الإلكتروني': 'email',
  'موظفين': 'Employees', 'حضور': 'Attendance', 'إجازات': 'Leave', 'مرتبات': 'Payroll', 'تقييم': 'Reviews',
  'كله': 'all', 'واحد': 'one',
  // departments and jobs
  'الموارد البشرية': 'Human Resources', 'تقنية المعلومات': 'Information Technology',
  'المبيعات': 'Sales', 'المالية': 'Finance', 'التشغيل': 'Operations',
  'خدمة العملاء': 'Customer Service', 'التسويق': 'Marketing', 'المشتريات': 'Procurement',
  'الإنتاج': 'Production', 'الجودة': 'Quality',
  'محلل موارد بشرية': 'HR Analyst', 'أخصائي توظيف': 'Recruiter',
  'مهندس برمجيات': 'Software Engineer', 'مهندس شبكات': 'Network Engineer',
  'مندوب مبيعات': 'Sales Representative', 'مدير حسابات': 'Account Manager',
  'محاسب': 'Accountant', 'مراجع داخلي': 'Internal Auditor', 'مشرف تشغيل': 'Operations Supervisor',
  'فني صيانة': 'Maintenance Technician', 'ممثل خدمة عملاء': 'Customer Service Representative',
  'مسؤول تسويق رقمي': 'Digital Marketing Specialist', 'أخصائي مشتريات': 'Procurement Specialist',
  'مشرف إنتاج': 'Production Supervisor', 'فني جودة': 'Quality Technician',
  'مدير الموارد البشرية': 'HR Director',
  // leave kinds, reasons, stages, statuses
  'سنوية': 'Annual', 'مرضية': 'Sick', 'بدون أجر': 'Unpaid', 'طارئة': 'Emergency',
  'مراجعة طبية': 'Medical review', 'ظرف صحي': 'Health condition', 'سفر عائلي': 'Family travel',
  'إجازة سنوية': 'Annual leave', 'إجازة متبقية من العام الماضي': 'Carry-over leave',
  'مناسبة عائلية': 'Family occasion',
  'جديد': 'New', 'فرز': 'Screening', 'مقابلة': 'Interview', 'عرض عمل': 'Offer', 'مرفوض': 'Rejected',
  'حاضر': 'Present', 'عن بعد': 'Remote', 'إجازة': 'Leave', 'معلق': 'Pending',
  'موافق': 'Approved', 'مدفوع': 'Paid', 'نشط': 'Active', 'موقوف': 'Suspended',
  'مفتوح': 'Open', 'مغلق': 'Closed', 'مكتمل': 'Completed',
  'من المكتب': 'On-site', 'من البيت': 'From home', 'بصمة': 'Fingerprint', 'التطبيق': 'App',
  'بصمة أو تطبيق': 'Fingerprint or app',
  // months
  'يناير': 'January', 'فبراير': 'February', 'مارس': 'March', 'أبريل': 'April', 'مايو': 'May',
  'يونيو': 'June', 'يوليو': 'July', 'أغسطس': 'August', 'سبتمبر': 'September',
  'أكتوبر': 'October', 'نوفمبر': 'November', 'ديسمبر': 'December',
};

const EN = {
  'الرئيسية': 'Home', 'دليل الموظفين': 'Employees', 'الحضور': 'Attendance', 'الإجازات': 'Leave',
  'المرتبات': 'Payroll', 'قسائم المرتب': 'Payslips', 'الأداء': 'Performance',
  'التوظيف': 'Recruitment', 'التقارير': 'Reports', 'الإعدادات': 'Settings',
  'لوحة التحكم': 'Dashboard', 'ملخص الموارد البشرية — القاهرة الجديدة': 'HR summary — New Cairo',
  'الموظفون': 'Employees', 'الموظفين': 'Employees', 'حاضر اليوم': 'Present today',
  'حاضر': 'Present', 'عن بعد': 'Remote', 'إجازة': 'Leave',
  'طلبات إجازة': 'Leave requests', 'طلبات إجازة معلقة': 'Pending leave requests',
  'بانتظار الموافقة': 'Awaiting approval', 'صافي مرتبات الشهر': 'Net payroll this month',
  'من قسائم الشهر الماضي': 'From last month payslips', 'الأداء خلال 14 يوم': 'Performance, last 14 days',
  'الإدارات': 'Departments', 'الدليل': 'Directory', 'أكبر الإدارات': 'Largest departments',
  'آخر النشاط': 'Recent activity', 'سجل الحضور': 'Attendance log', 'الكل': 'All',
  'الموظف': 'Employee', 'الإدارة': 'Department', 'الوقت': 'Time', 'الحالة': 'Status',
  'الطريقة': 'Method', 'الدخول': 'Check-in', 'الخروج': 'Check-out',
  'حضور اليوم': 'Today attendance', 'حضور اليوم وساعات الدخول': 'Today attendance and check-in times',
  'في إجازة': 'On leave', 'شغّالين عن بعد النهاردة': 'Working remotely today',
  'شغّالين من البيت': 'Working from home', 'في إجازة معتمدة النهاردة': 'On approved leave today',
  'إجازة معتمدة النهاردة': 'On approved leave today',
  'توزيع الحضور على ساعات الصباح': 'Check-ins by morning hour', 'النهاردة': 'Today',
  'سجل حضور اليوم': 'Today attendance log', 'الاسم': 'Name', 'الكود': 'Code',
  'المسمى': 'Title', 'المدير المباشر': 'Line manager', 'التعيين': 'Hired', 'نوع العمل': 'Work type',
  'كل الإدارات': 'All departments', 'كل الموظفين والإدارات والمديرين': 'Every employee, department and manager',
  'دليل الموظفين مربوط بالهيكل': 'Employee directory wired to the org chart',
  'من': 'From', 'إلى': 'To', 'الأيام': 'Days', 'السبب': 'Reason', 'النوع': 'Type',
  'طلبات الإجازة ورصيد كل موظف': 'Leave requests and every employee balance',
  'موافقة': 'Approve', 'رفض': 'Reject', 'المرحلة': 'Stage', 'الدرجة': 'Score',
  'دورات الرواتب الشهرية': 'Monthly payroll runs', 'دورات المرتبات': 'Payroll runs',
  'الشهر': 'Month', 'عدد الموظفين': 'Employees', 'الإجمالي': 'Total', 'الصافي': 'Net',
  'تاريخ التنفيذ': 'Run date', 'صافي المرتبات': 'Net payroll', 'إجمالي الأساسي': 'Total basic',
  'البدلات والخصومات': 'Allowances and deductions', 'لكل الشهر': 'For the month',
  'قسائم الشهر': 'Payslips this month', 'قسيمة كل موظف لكل شهر': 'One payslip per employee per month',
  'الأساسي': 'Basic', 'البدلات': 'Allowances', 'الخصومات': 'Deductions',
  'بعد البدلات والخصومات': 'After allowances and deductions', 'تأمينات وضرائب': 'Insurance and tax',
  'صافي الشهر': 'Net for the month', 'مفردات المرتب': 'Salary breakdown',
  'تقييم الأداء': 'Performance review', 'متوسط التقييم': 'Average score', 'أعلى تقييم': 'Top score',
  'الأهداف المحققة': 'Goals met', 'ملاحظات': 'Notes', 'هذا الربع': 'This quarter',
  'الربع الأخير': 'Last quarter', 'تقييم الموظفين والأهداف': 'Reviews and goals',
  'الوظائف المفتوحة': 'Open roles', 'الوظائف المفتوحة والمتقدمون': 'Open roles and applicants',
  'الوظيفة': 'Role', 'المتقدمون': 'Applicants', 'عدد المطلوب': 'Openings',
  'تاريخ النشر': 'Posted', 'آخر المتقدمين': 'Latest applicants', 'مراحل التوظيف': 'Hiring stages',
  'وظائف مفتوحة': 'Open roles', 'وظيفة مفتوحة للتوظيف': 'Role open for hiring',
  'بيانات الشركة': 'Company details', 'بيانات الشركة والمستخدمين': 'Company details and users',
  'مستخدمو النظام': 'System users', 'اسم الشركة': 'Company name', 'البريد': 'Email',
  'التليفون': 'Phone', 'العنوان': 'Address', 'الفرع': 'Branch', 'مواعيد العمل': 'Working hours',
  'الدور': 'Role', 'المدير': 'Admin', 'موظف': 'Employee', 'حفظ': 'Save',
  'القاهرة الجديدة — التجمع الخامس — مبنى A2': 'New Cairo — Fifth Settlement — Building A2',
  'المقر الرئيسي — القاهرة الجديدة': 'Head office — New Cairo',
  '9:00 ص — 5:00 م، الأحد للخميس': '9:00 AM — 5:00 PM, Sunday to Thursday',
  'محلل موارد بشرية': 'HR Analyst',
  'ملخص سريع': 'Quick summary',
  'أداء الشركة خلال الفترة': 'Company performance for the period',
  'فريقك وحضوره ومرتباته': 'Your team, attendance and payroll', 'في نظام واحد': 'in one system',
  'نظام سهل وسريع على الكمبيوتر والموبايل، بالعربي والإنجليزي.':
    'A fast, simple system on desktop and mobile, in Arabic and English.',
  'جرّب دلوقتي': 'Open the system', 'شاهد العرض': 'See it in action', 'ابدأ': 'Start',
  'ابدأ مجانًا': 'Get started', 'اتصل بنا': 'Contact us', 'كلّمنا': 'Talk to us',
  'تسجيل الدخول': 'Sign in', 'حسابي': 'My account', 'خروج': 'Sign out', 'الموظف · عربي | EN': 'Employee',
  'سجل حضوري': 'My attendance', 'رصيد الإجازات 0 يوم': 'Leave balance 0 days',
  'طلب إجازة': 'Request leave', 'تسجيل حضور': 'Check in', 'آخر قسيمة مرتب': 'Last payslip',
  'لسه مسجّلتش حضور النهاردة': 'You have not checked in today',
  'إجازة معتمدة': 'Approved leave', 'رصيد الإجازة السنوية': 'Annual leave balance',
  'الحضور والإجازات والمرتبات والتقييم في مكان واحد، والمدير يشوف فريقه في لمحة.':
    'Attendance, leave, payroll and reviews in one place, and every manager sees their team at a glance.',
  'من أول تعيين لحد قسيمة المرتب': 'From first hire to payslip',
  'حضور بالبصمة والتطبيق': 'Attendance by fingerprint and app',
  'الموظف يسجّل من الموبايل أو من جهاز البصمة، والتقرير يتجمع لوحده.':
    'Employees check in from the app or the fingerprint device, and the report builds itself.',
  'أيام': 'Days', 'إجازات برصيد محسوب': 'Leave with a counted balance',
  'رصيد 21 يوم في السنة، وكل طلب بيمشي على موافقة المدير المباشر.':
    '21 days a year, and every request goes through the line manager.',
  'مرتبات وقسائم': 'Payroll and payslips', 'مرتبات بتتحسب مرة واحدة': 'Payroll calculated once',
  'الأساسي والبدلات والخصومات، وقسيمة لكل موظف، وإجمالي الشهر في تقرير واحد.':
    'Basic pay, allowances and deductions, a payslip for every employee, and the month total in one report.',
  'بدلات وخصومات وضرائب، وقسيمة مرتب لكل موظف كل شهر.':
    'Allowances, deductions and tax, with a payslip per employee per month.',
  'كل حاجة، مع تقييم أداء وتوظيف.': 'Everything, with performance reviews and recruitment.',
  'درجة لكل موظف مع الأهداف المحققة ورأي المدير المباشر.':
    'A score for every employee with goals met and the line manager note.',
  'من نحن': 'About', 'تواصل': 'Contact', 'الأسعار': 'Pricing',
  'قاد مشروع تسليم كبير': 'Led a major delivery project',
  'تجاوز المستهدف في المبيعات': 'Beat the sales target',
  'أداء ثابت ومرتفع': 'Consistent, high performance',
  'يحتاج تحسين مهارات التواصل': 'Needs better communication skills',
  'التزام بالحضور والتسليم': 'Reliable on attendance and delivery',
  'تحتاج قرار': 'Needs a decision', 'ملخص': 'Summary', 'م': 'M', 'معلق': 'Pending',
  'موافق': 'Approved', 'مرفوض': 'Rejected', 'مفتوح': 'Open', 'مغلق': 'Closed',
  'مكتمل': 'Completed', 'مدفوع': 'Paid', 'نشط': 'Active', 'موقوف': 'Suspended',
  'عربي | EN': 'عربي | EN', 'القائمة': 'Menu', 'التنبيهات': 'Notifications',
  'HR Cloud · فريقك وحضوره ومرتباته في نظام واحد': 'HR Cloud · Your team, attendance and payroll in one system',
  '© 2026 HR Cloud · كل الحقوق محفوظة': '© 2026 HR Cloud · All rights reserved',
  'نظام إدارة الموظفين بالعربي: حضور، إجازات، مرتبات، قسائم مرتب، أداء وتوظيف.':
    'An Arabic-first HR system: attendance, leave, payroll, payslips, reviews and recruitment.',
  '          تعرف مين حاضر النهاردة، ومين في إجازة، ومين محتاج متابعة، من غير ما تسأل حد.':
    'See who is in today, who is on leave and who needs a follow-up, without asking anyone.',
  'إدارة الموظفين والحضور والإجازات والمرتبات للشركات المصرية، من 20 موظف لحد 2,000.':
    'Employee management, attendance, leave and payroll for Egyptian companies, from 20 to 2,000 people.',
  'حضور، إجازات، وقسائم مرتب.': 'Attendance, leave and payslips.',
  'موظف واحد، حضور وإجازات.': 'One employee, attendance and leave.',
  'حتى 50 موظف، مع قسائم المرتب.': 'Up to 50 employees, with payslips.',
  'حتى 250 موظف، تقييم وتوظيف.': 'Up to 250 employees, reviews and recruitment.',
  'عرض مخصص وربط مع نظام الرواتب الحالي.': 'Custom plan and integration with your current payroll system.',
  'شركة صغيرة': 'Small company', 'شركة': 'Company', 'فردي': 'Individual',
  'حتى 50 موظف': 'Up to 50 employees', 'حتى 250 موظف': 'Up to 250 employees',
  'أكثر من 250': 'More than 250', 'على النظام': 'On the system',
  'كل الأسعار بالجنيه المصري، وشاملة الدعم على الواتساب.': 'All prices in EGP, support on WhatsApp included.',
  'أسعار واضحة لكل حجم شركة': 'Clear pricing for every company size',
  // lists: search, count lines, pager and empty states
  'بحث': 'Search', 'مسح': 'Clear', 'السابق': 'Previous', 'التالي': 'Next',
  'ابحث في كل الأعمدة — بالعربي أو الإنجليزي': 'Search every column — in Arabic or English',
  'ابحث في كل الأعمدة': 'Search every column',
  'مفيش صفوف مطابقة': 'No matching rows', 'طلبات الإجازة': 'Leave requests',
  'اللغة': 'Language', 'تطبيق الموظف': 'Employee app',
  // the four Arabic count forms, so a count line reads as English too
  'موظف واحد': 'one employee', 'موظفين': 'employees',
  'إدارة واحدة': 'one department', 'إدارتين': 'two departments', 'إدارات': 'departments',
  'قسيمة واحدة': 'one payslip', 'قسيمتين': 'two payslips',
  'تقييم واحد': 'one review', 'تقييمين': 'two reviews', 'تقييمات': 'reviews',
  'متقدم واحد': 'one applicant', 'متقدمين': 'applicants',
  'وظيفة واحدة': 'one role', 'وظيفتين': 'two roles', 'وظائف': 'roles',
  'طلب واحد': 'one request', 'طلبين': 'two requests',
  'يوم واحد': 'one day', 'يومين': 'two days',
  'تسجيل واحد': 'one record', 'تسجيلين': 'two records', 'تسجيلات': 'records',
  'يوم واحد حضور في آخر 30 يوم': 'day present in the last 30 days',
  'يومين حضور في آخر 30 يوم': 'days present in the last 30 days',
  'تعرف مين حاضر النهاردة، ومين في إجازة، ومين محتاج متابعة، من غير ما تسأل حد.':
    'See who is in today, who is on leave and who needs a follow-up, without asking anyone.',
  'عربي': 'عربي',
};

// Suffix forms the views append to numbers, so "6 طلبات إجازة" reads naturally.
const COUNT_NOUNS = {
  'موظف': 'employees', 'قسيمة': 'payslips', 'إدارة': 'departments', 'متقدم': 'applicants',
  'حضور': 'present', 'يوم': 'days', 'طلب': 'requests', 'وظيفة': 'roles', 'ساعة': 'hours',
  'دقيقة': 'minutes',
};

const MORE = {
  'الماضي': 'last', 'آخر': 'last', 'معتمدة': 'approved', 'في مرحلة': 'in stage',
  'تسجيل': 'records', 'تقييم': 'review', 'مقابلات': 'Interviews', 'موظفون': 'Employees',
  'الفترة': 'Period', 'في الصفحة': 'per page', 'طلبات': 'requests', 'قسائم': 'payslips',
  'أيام': 'days', 'يوم': 'days', 'ساعة': 'hours', 'شهر': 'month', 'الشهر الماضي': 'last month',
  'هذا الشهر': 'this month', 'النهارده': 'today', 'الآن': 'now', 'جديد': 'New',
  '10 إدارة، وكل موظف له مدير مباشر وقسم وطريقة عمل (من المكتب أو عن بعد). تعرف مين حاضر النهاردة، ومين في إجازة، ومين محتاج متابعة، من غير ما تسأل حد.':
    '10 departments, and every employee has a line manager, a department and a work type (on-site or remote). See who is in today, who is on leave and who needs a follow-up, without asking anyone.',
  '10 إدارة، وكل موظف له مدير مباشر وقسم وطريقة عمل (من المكتب أو عن بعد).':
    '10 departments, and every employee has a line manager, a department and a work type (on-site or remote).',
  'تقييم أداء': 'Performance review', 'إجازة سنوية معتمدة': 'Approved annual leave',
  'المنتج': 'Product', 'الشركة': 'Company', 'مسجّل': 'logged', 'تطبيق': 'App',
  'قسيمة المرتب': 'Payslip', 'أخصائي تسويق رقمي': 'Digital Marketing Specialist',
  'تطبيق الموظف · HR Cloud': 'Employee app · HR Cloud',
  'الراتب الأساسي': 'Basic salary', 'الأساسي والبدلات': 'Basic pay and allowances',
  'الخصومات والتأمينات': 'Deductions and insurance', 'إضافة موظف جديد': 'Add employee',
  'إضافة مستخدم': 'Add user', 'إضافة المستخدم': 'Add user', 'إضافة الموظف': 'Add employee',
  'اسم المدير': 'Manager name', 'تاريخ التعيين': 'Hire date', 'حذف': 'Delete',
  'حسابك': 'Your account', 'دخول': 'Sign in', 'دخول النظام': 'Open the system',
  'كلمة المرور': 'Password', 'مثال: منى عادل': 'e.g. Mona Adel', 'مدير': 'Admin',
  'نموذج': 'Form', 'قسيمة لكل موظف': 'A payslip for every employee',
  'كل موظف له راتب أساسي وبدلات ثابتة، والقيمة تتغير مع التعيين أو الترقية.':
    'Every employee has a basic salary and fixed allowances, updated on hire or promotion.',
  'الغياب والتأخير والتأمينات تتخصم تلقائيًا قبل ما القسيمة تطلع.':
    'Absence, lateness and insurance are deducted automatically before the payslip is issued.',
  'قسيمة شهرية جاهزة للطباعة، والموظف يشوفها من تطبيقه على الموبايل.':
    'A monthly payslip ready to print, and every employee sees theirs in the app.',
};


const PATTERNS = [
  [/\/شهر/g, '/month'],
  [/(\d{1,2}:\d{2})\s*ص/g, '$1 AM'],
  [/(\d{1,2}:\d{2})\s*م/g, '$1 PM'],
  [/([\d,]+)\s*ج(?![\u0600-\u06FF])/g, '$1 EGP'],
  [/^\s*شهر\s+/, ''],
  // count lines and the empty-search sentence are built in JS from a number, so
  // no word dictionary can reach them: they are translated as whole lines first.
  [/^عرض ([\d,]+) من ([\d,]+)$/, 'Showing $1 of $2'],
  [/^مفيش نتائج لـ (.+)$/, 'No matches for $1'],
  [/^(\d+) أيام حضور في آخر 30 يوم$/, '$1 days present in the last 30 days'],
  [/^(\d+) يوم حضور في آخر 30 يوم$/, '$1 days present in the last 30 days'],
  [/^رصيد الإجازات (.+)$/, 'Leave balance $1'],
  [/^([\d,]+) موظف$/, '$1 employees'],
  [/^([\d,]+) تقييم$/, '$1 reviews'],
  [
    /^(?:(\d+) إدارات|إدارة واحدة|إدارتين)، وكل موظف له مدير مباشر وقسم وطريقة عمل \(من المكتب أو عن بعد\)\.$/,
    (m, digits) => {
      const head = digits
        ? `${digits} departments`
        : m.startsWith('إدارتين')
          ? 'Two departments'
          : 'One department';
      return `${head}, and every employee has a line manager, a department and a work type (on-site or remote).`;
    },
  ],
];

const DICT = { ...TERMS, ...EN, ...MORE };
const KEYS = Object.keys(DICT).sort((a, b) => b.length - a.length);
const HAS_AR = /[\u0600-\u06FF]/;
const escapeRe = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const WORD_KEYS = KEYS.map((k) => ({ k, re: new RegExp(`(^|[^\\u0600-\\u06FF])(${escapeRe(k)})(?![\\u0600-\\u06FF])`, 'g') }));

const missing = new Set();

export function translateText(text) {
  if (!text || !HAS_AR.test(text)) return text;
  const trimmed = text.trim();
  if (EN[trimmed]) return text.replace(trimmed, EN[trimmed]);
  if (EN[text]) return EN[text];
  let out = text;
  for (const [re, rep] of PATTERNS) out = out.replace(re, rep);
  for (const { k, re } of WORD_KEYS) {
    if (!out.includes(k)) continue;
    out = out.replace(re, (m, pre) => pre + DICT[k]);
  }
  out = out.replace(/[\u0600-\u06FF]+/g, (word) => {
    if (!HAS_AR.test(word) || DICT[word]) return word;
    if (word.startsWith('و')) {
      const rest = word.slice(1);
      if (DICT[rest]) return 'and ' + DICT[rest];
    }
    if (word.startsWith('ال')) {
      const rest = word.slice(2);
      if (DICT[rest]) return DICT[rest];
    }
    return word;
  });

  // "6 طلبات إجازة" style leftovers: number followed by an Arabic count noun.
  out = out.replace(/([\d,]+)\s+([\u0600-\u06FF]+)/g, (m, n, word) => {
    const en = COUNT_NOUNS[word] || DICT[word];
    return en ? `${n} ${en}` : m;
  });
  if (HAS_AR.test(out)) missing.add(trimmed);
  return out;
}

export function translateHtml(html) {
  let out = html.replace(/>([^<]+)</g, (m, inner) => `>${translateText(inner)}<`);
  // Labels carry translation; a form field's value does not, because it holds what
  // the reader typed or what the system stores, and rewriting it would change the
  // search they ran or the record they are about to save.
  out = out.replace(/(placeholder|title|aria-label|alt|data-label|data-l|content|data-tip)="([^"]*)"/g, (m, attr, val) =>
    HAS_AR.test(val) ? `${attr}="${translateText(val)}"` : m
  );
  return out;
}


// Copy each table header into data-l on its cells so the phone layout can show
// every value as a labelled row instead of a sideways-scrolling table.
export function labelCells(html) {
  return html.replace(/<table class="data">([\s\S]*?)<\/table>/g, (whole, inner) => {
    const heads = [...inner.matchAll(/<th[^>]*>([\s\S]*?)<\/th>/g)].map((m) =>
      m[1].replace(/<[^>]+>/g, '').trim()
    );
    if (!heads.length) return whole;
    let row = 0;
    const body = inner.replace(/<tr>([\s\S]*?)<\/tr>/g, (tr) => {
      if (tr.includes('<th')) return tr;
      row += 1;
      let col = -1;
      return tr.replace(/<td([^>]*)>/g, (m, attrs) => {
        col += 1;
        const label = heads[col] || '';
        if (!label || /data-l=/.test(attrs)) return m;
        return `<td${attrs} data-l="${label.replace(/"/g, '&quot;')}">`;
      });
    });
    return `<table class="data">${body}</table>`;
  });
}

export function missingKeys() {
  return [...missing].sort();
}

export function langOf(req) {
  const url = new URL(req.url, 'http://x');
  const q = url.searchParams.get('lang');
  if (q && LANGS.includes(q)) return q;
  const cookie = (req.headers.cookie || '').split(';').map((c) => c.trim());
  const hit = cookie.find((c) => c.startsWith('lang='));
  const v = hit ? hit.slice(5) : '';
  return LANGS.includes(v) ? v : DEFAULT_LANG;
}

export const dirOf = (lang) => (lang === 'en' ? 'ltr' : 'rtl');

// Mark cells whose whole content is a money figure, so the stylesheet can keep
// them on one line wherever they land.
export function moneyCells(html) {
  return html.replace(/<td(?![^>]*class=)([^>]*)>\s*([\d,.\u00A0]+\s*(?:ج|EGP|%))\s*<\/td>/g,
    (m, attrs, value) => `<td${attrs} class="money">${value}</td>`);
}
