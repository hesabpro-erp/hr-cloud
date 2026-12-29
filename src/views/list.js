import { esc } from './layout.js';
import { num } from '../format.js';
import { tokensOf, matchesQuery, rowIndex } from '../search.js';

// One place that cuts a filtered row set into a page. The search runs over the
// same cells the row prints, and the total is the length of the set the page was
// cut from, so the count line, the table and the pager cannot disagree.
export function paginate(rows, page, perPage) {
  const total = rows.length;
  const pages = Math.max(1, Math.ceil(total / perPage));
  const asked = Math.trunc(Number(page));
  const current = Math.min(Math.max(Number.isFinite(asked) && asked > 0 ? asked : 1, 1), pages);
  const start = (current - 1) * perPage;
  return {
    rows: rows.slice(start, start + perPage),
    total,
    pages,
    page: current,
    perPage,
    from: total ? start + 1 : 0,
    to: Math.min(start + perPage, total),
  };
}

export function applyList({ rows, term = '', page = 1, perPage = 50, cells }) {
  const tokens = tokensOf(term);
  const matched = tokens.length ? rows.filter((row) => matchesQuery(rowIndex(cells(row)), tokens)) : rows;
  return paginate(matched, page, perPage);
}

// "عرض 60 من 128": numbers only, because the card title already names the thing.
export function countLine(list) {
  return `<span class="chip">عرض ${num(list.rows.length)} من ${num(list.total)}</span>`;
}

export function searchBox({ action, term = '', hidden = {}, clearHref = '' }) {
  const carried = Object.entries(hidden)
    .filter(([, value]) => value !== '' && value !== 0 && value !== null && value !== undefined)
    .map(([name, value]) => `<input type="hidden" name="${esc(name)}" value="${esc(value)}" />`)
    .join('');
  return `<form class="list-tools" method="get" action="${esc(action)}" role="search">
    <input class="search-input" type="search" name="q" value="${esc(term)}" placeholder="ابحث في كل الأعمدة — بالعربي أو الإنجليزي" aria-label="ابحث في كل الأعمدة" />
    ${carried}
    <button class="btn btn-sm" type="submit">بحث</button>
    ${term ? `<a class="btn btn-sm btn-ghost" href="${esc(clearHref)}">مسح</a>` : ''}
  </form>`;
}

// Every link the page hands out carries the filters, the search and the language,
// so a page change never quietly drops what the reader had narrowed down to.
export function pager({ page, pages, hrefFor }) {
  if (pages <= 1) return '';
  const step = (target, label, off, rel) =>
    off
      ? `<span class="page-step is-off" aria-disabled="true">${esc(label)}</span>`
      : `<a class="page-step" href="${esc(hrefFor(target))}" rel="${rel}">${esc(label)}</a>`;
  const numbers = [];
  for (let n = 1; n <= pages; n += 1) {
    const gap = pages > 7 && n > 2 && n < pages - 1 && Math.abs(n - page) > 1;
    if (gap) {
      if (numbers[numbers.length - 1] !== '…') numbers.push('…');
      continue;
    }
    numbers.push(n);
  }
  return `<nav class="pager" aria-label="pagination">
    ${step(page - 1, 'السابق', page <= 1, 'prev')}
    ${numbers
      .map((n) =>
        n === '…'
          ? '<span class="page-gap">…</span>'
          : n === page
            ? `<span class="page-num is-current" aria-current="page">${num(n)}</span>`
            : `<a class="page-num" href="${esc(hrefFor(n))}">${num(n)}</a>`
      )
      .join('')}
    ${step(page + 1, 'التالي', page >= pages, 'next')}
  </nav>`;
}

export function emptyNote(term = '') {
  return term ? `مفيش نتائج لـ ${esc(term)}` : 'مفيش صفوف مطابقة';
}
