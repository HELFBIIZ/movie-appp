import { movies } from '@/lib/movies';
import { parseCatalogParams, queryCatalog } from '@/lib/catalog/query';

// Paged, searchable catalog for client pages: they load 48 small cards at a
// time instead of bundling all ~1700 titles into their JavaScript.
export function GET(request: Request) {
  const query = parseCatalogParams(new URL(request.url).searchParams);
  return Response.json(queryCatalog(movies, query), {
    headers: { 'Cache-Control': 'public, max-age=60, s-maxage=300' },
  });
}
