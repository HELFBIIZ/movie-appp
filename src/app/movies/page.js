import { movies } from '@/lib/movies';
import { catalogFacets, catalogUrl, parseCatalogParams, queryCatalog } from '@/lib/catalog/query';
import { genreLabel, languageLabel } from '@/lib/i18n/mn';
import CatalogBrowser from './CatalogBrowser';
import { CATALOG_PAGE_SIZE, catalogParamsFrom } from './params';

const facets = catalogFacets(movies);

export async function generateMetadata({ searchParams }) {
  const params = new URLSearchParams(await searchParams);
  const parts = [
    params.get('category') === 'family' && 'Гэр бүлийн',
    params.get('genre') && genreLabel(params.get('genre')),
    params.get('language') && languageLabel(params.get('language')),
    params.get('year') && `${params.get('year')} оны`,
  ].filter(Boolean);
  const kind = params.get('kind');
  const noun = kind === 'series' ? 'цувралууд' : 'кинонууд';
  const title = parts.length
    ? `${parts.join(' · ')} ${noun}`
    : kind === 'series'
      ? 'Бүх цуврал'
      : kind === 'movie'
        ? 'Бүх кино (цувралгүй)'
        : 'Бүх кино';
  return {
    title: `${title} | Vxnta`,
    description: `${title} — Vxnta каталог. Монгол хадмалтай кинонуудыг шүүж үзээрэй.`,
  };
}

// The first page is rendered here; later pages and searches come from /api/catalog.
export default async function MoviesPage({ searchParams }) {
  const params = catalogParamsFrom(new URLSearchParams(await searchParams));
  const key = catalogUrl(params, 0, CATALOG_PAGE_SIZE);
  const initial = {
    key,
    ...queryCatalog(movies, parseCatalogParams(new URL(key, 'http://local').searchParams)),
  };
  return <CatalogBrowser facets={facets} initialParams={params} initial={initial} />;
}
