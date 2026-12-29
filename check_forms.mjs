// Every select in every form must post the stored code, not the label it shows.
// An option without a value attribute sends its text, so an English page used to
// write "Remote" into a column whose other rows hold «عن بعد».
//   node check_forms.mjs
import { spawn } from 'node:child_process';

const PORT = Number(process.env.PORT || 3231);
const BASE = `http://127.0.0.1:${PORT}`;
const results = [];
const jar = new Map();
const record = (name, pass, detail = '') => results.push({ name, pass: !!pass, detail });

async function req(path, { method = 'GET', body, lang, as } = {}) {
  if (lang) jar.set('lang', lang);
  if (as) jar.set('hr_session', as);
  const headers = {};
  if (jar.size) headers.cookie = [...jar].map(([k, v]) => `${k}=${v}`).join('; ');
  if (body) headers['content-type'] = 'application/x-www-form-urlencoded';
  const res = await fetch(BASE + path, { method, headers, body, redirect: 'manual' });
  for (const raw of res.headers.getSetCookie()) {
    const [pair] = raw.split(';');
    const i = pair.indexOf('=');
    const name = pair.slice(0, i).trim();
    const value = pair.slice(i + 1).trim();
    if (value === '' || /Max-Age=0/i.test(raw)) jar.delete(name);
    else jar.set(name, value);
  }
  return { status: res.status, location: res.headers.get('location') || '', text: await res.text() };
}

// name -> [{value, text}] for every select on the page, in document order
function selectsOf(html) {
  const out = [];
  for (const m of html.matchAll(/<select[^>]*name="([^"]+)"[^>]*>([\s\S]*?)<\/select>/g)) {
    const options = [...m[2].matchAll(/<option([^>]*)>([\s\S]*?)<\/option>/g)].map((o) => {
      const value = /value="([^"]*)"/.exec(o[1]);
      return { value: value ? value[1] : null, text: o[2].replace(/<[^>]+>/g, '').trim() };
    });
    out.push({ name: m[1], options });
  }
  return out;
}

async function main() {
  const server = spawn(process.execPath, ['server.js'], { env: { ...process.env, PORT: String(PORT) }, stdio: ['ignore', 'pipe', 'pipe'] });
  server.stderr.on('data', (d) => { const t = String(d); if (!/Experimental|trace-warnings/.test(t)) process.stderr.write(t); });
  await Promise.race([
    new Promise((r) => server.stdout.on('data', (d) => { if (/running on/.test(String(d))) r(); })),
    new Promise((r) => setTimeout(r, 8000)),
  ]);

  try {
    // ---- 1. every select in every form, both languages -------------------
    const admin = await req('/login', { method: 'POST', body: 'email=admin%40hrcloud.app&password=admin1234' });
    record('admin login', admin.status === 302, `${admin.status} ${admin.location}`);

    for (const route of ['/app/employees', '/app/admin']) {
      const ar = await req(route, { lang: 'ar' });
      const en = await req(route + '?lang=en', { lang: 'en' });
      const arSelects = selectsOf(ar.text);
      const enSelects = selectsOf(en.text);
      record(`${route} has selects to check`, arSelects.length > 0, String(arSelects.length));
      for (const select of arSelects) {
        const missing = select.options.filter((o) => !o.value).map((o) => o.text);
        record(`${route} select ${select.name} posts a value`, missing.length === 0, missing.join(' | '));
      }
      for (const select of arSelects) {
        const twin = enSelects.find((s) => s.name === select.name);
        const sameValues = twin && JSON.stringify(twin.options.map((o) => o.value)) === JSON.stringify(select.options.map((o) => o.value));
        record(`${route} select ${select.name} posts the same values in English`, sameValues, twin ? JSON.stringify(twin.options.map((o) => o.value)) : 'missing');
        const labelChanged = twin && twin.options.some((o, i) => o.text !== select.options[i].text);
        record(`${route} select ${select.name} shows a translated label in English`, labelChanged, twin ? twin.options.map((o) => o.text).join(' | ') : 'missing');
      }
    }

    // ---- 2. create from the English console, read in the Arabic one -------
    const enForm = await req('/app/employees?lang=en', { lang: 'en' });
    const workModeEn = selectsOf(enForm.text).find((s) => s.name === 'work_mode');
    const remote = workModeEn && workModeEn.options.find((o) => /Remote/i.test(o.text));
    record('the English form offers Remote with a code behind it', !!remote && !!remote.value, JSON.stringify(remote));

    const name = 'سلمى عبد الرحمن';
    const email = `salma.remote.${Date.now()}@hrcloud.app`;
    const created = await req('/app/employees', {
      method: 'POST',
      lang: 'en',
      body: new URLSearchParams({
        action: 'create',
        name,
        email,
        phone: '01000000001',
        title: 'مهندس برمجيات',
        department_id: '2',
        hire_date: '2026-12-29',
        salary: '21000',
        manager: 'شريف منصور',
        work_mode: remote ? remote.value : 'Remote',
      }).toString(),
    });
    record('the employee is created from the English console', created.status === 302 && /msg=/.test(created.location), `${created.status} ${created.location}`);

    // read it back in Arabic: the work mode cell must hold the Arabic code
    const arList = await req('/app/employees?q=' + encodeURIComponent(name), { lang: 'ar' });
    const row = /<tr>([\s\S]*?)<\/tr>/g;
    let rowHtml = '';
    for (const m of arList.text.matchAll(row)) if (m[1].includes(name)) rowHtml = m[1];
    const tds = [...rowHtml.matchAll(/<td[^>]*>([\s\S]*?)<\/td>/g)].map((m) => m[1].replace(/<[^>]+>/g, '').trim());
    record('the row is in the Arabic list', !!rowHtml, tds.slice(0, 2).join(' · '));
    record('its work mode reads «عن بعد» in Arabic', tds[6] === 'عن بعد', JSON.stringify(tds[6]));

    const enList = await req('/app/employees?q=' + encodeURIComponent(name) + '&lang=en', { lang: 'en' });
    let enRow = '';
    for (const m of enList.text.matchAll(row)) if (m[1].includes(name) || m[1].includes('Salma')) enRow = m[1];
    const enTds = [...enRow.matchAll(/<td[^>]*>([\s\S]*?)<\/td>/g)].map((m) => m[1].replace(/<[^>]+>/g, '').trim());
    record('the same row reads Remote in English', enTds[6] === 'Remote', JSON.stringify(enTds[6]));

    // ---- 3. a stale page that posts a label cannot split the column -------
    const stale = await req('/app/employees', {
      method: 'POST',
      lang: 'en',
      body: new URLSearchParams({
        action: 'create',
        name: 'نهى عبد الرحمن',
        email: `basma.stale.${Date.now()}@hrcloud.app`,
        phone: '01000000002',
        title: 'محاسب',
        department_id: '4',
        hire_date: '2026-12-29',
        salary: '13500',
        manager: 'عادل رشدي',
        work_mode: 'Remote',
      }).toString(),
    });
    record('a post carrying the label is accepted', stale.status === 302, String(stale.status));
    const staleList = await req('/app/employees?q=' + encodeURIComponent('نهى عبد الرحمن'), { lang: 'ar' });
    let staleRow = '';
    for (const m of staleList.text.matchAll(row)) if (m[1].includes('نهى عبد الرحمن')) staleRow = m[1];
    const staleTds = [...staleRow.matchAll(/<td[^>]*>([\s\S]*?)<\/td>/g)].map((m) => m[1].replace(/<[^>]+>/g, '').trim());
    record('a label posted from a stale page is stored as its code', staleTds[6] === 'عن بعد', JSON.stringify(staleTds[6]));

    // the employee app's leave form, as a staff account
    const staffLogin = await req('/login', { method: 'POST', body: 'email=employee%40hrcloud.app&password=employee1234' });
    record('staff login', staffLogin.status === 302, `${staffLogin.status} ${staffLogin.location}`);
    const leaveAr = await req('/m/employee?act=leave', { lang: 'ar' });
    const leaveEn = await req('/m/employee?act=leave&lang=en', { lang: 'en' });
    const kindAr = selectsOf(leaveAr.text).find((s) => s.name === 'kind');
    const kindEn = selectsOf(leaveEn.text).find((s) => s.name === 'kind');
    record('leave form kind posts a value', kindAr && kindAr.options.every((o) => o.value), kindAr ? JSON.stringify(kindAr.options) : 'missing');
    record('leave form kind posts the same values in English', kindAr && kindEn && JSON.stringify(kindEn.options.map((o) => o.value)) === JSON.stringify(kindAr.options.map((o) => o.value)), kindEn ? JSON.stringify(kindEn.options) : 'missing');

    // ---- 4. the leave form posts the code, not the label ------------------
    const staffForm = await req('/m/employee?act=leave&lang=en', { lang: 'en' });
    const kindEn2 = selectsOf(staffForm.text).find((s) => s.name === 'kind');
    const sick = kindEn2 && kindEn2.options.find((o) => /Sick/i.test(o.text));
    const sent = await req('/m/employee/leave', {
      method: 'POST',
      lang: 'en',
      body: new URLSearchParams({ kind: sick ? sick.value : 'Sick', days: '2', reason: 'Personal circumstance' }).toString(),
    });
    record('the leave request is accepted from the English app', sent.status === 302, `${sent.status} ${sent.location}`);
    const requests = await req('/m/employee?act=leave', { lang: 'ar' });
    record('the request reads «مرضية» in Arabic', /مرضية/.test(requests.text), (requests.text.match(/مرضية[^<]*/) || ['not found'])[0]);
  } finally {
    server.kill('SIGKILL');
  }

  const failed = results.filter((r) => !r.pass);
  if (process.env.VERBOSE) for (const r of results) console.log(`${r.pass ? 'ok  ' : 'FAIL'}  ${r.name}  ${r.detail}`);
  else for (const r of failed) console.log(`FAIL  ${r.name}  ${r.detail}`);
  console.log(`\n${results.length - failed.length}/${results.length} checks passed`);
  if (failed.length) process.exitCode = 1;
}

main().catch((e) => { console.error(e); process.exitCode = 1; });
