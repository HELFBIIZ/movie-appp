// Shared by the server page and the browser component.
export const CATALOG_PAGE_SIZE = 48;
export const URL_KEYS = ['category', 'kind', 'genre', 'year', 'language', 'sort', 'mn', 'q'];

/** Catalog query from the page URL (shared by the server page and the browser). */
export function catalogParamsFrom(search) {
  const value = (name) => (search.get(name) || '').trim();
  return {
    q: value('q'),
    category: value('category').toLowerCase(),
    kind: ['movie', 'series'].includes(value('kind')) ? value('kind') : '',
    genre: value('genre'),
    year: value('year'),
    language: value('language'),
    sort: value('sort'),
    mn: search.get('mn') === '1',
  };
}
