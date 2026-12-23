import { movies } from '@/lib/movies';
import { uniqueFilms } from '@/lib/catalog/identity';
import { SITE_URL } from '@/lib/site';

const base = SITE_URL;

const staticRoutes = [
  '',
  '/movies',
  '/movies?category=top-rated',
  '/movies?category=upcoming',
  '/movies?category=kdrama',
  '/movies?category=western',
  '/movies?category=western-modern',
  '/pricing',
  '/help',
  '/login',
  '/streaming',
  '/watchlist',
];

export default function sitemap() {
  const movieRoutes = uniqueFilms(movies)
    .slice(0, 2000)
    .map((m) => ({
      url: `${base}/movie/${m.slug}`,
      lastModified: new Date(),
      priority: 0.6,
    }));

  return [
    ...staticRoutes.map((r) => ({
      url: `${base}${r}`,
      lastModified: new Date(),
      priority: r === '' ? 1 : 0.8,
    })),
    ...movieRoutes,
  ];
}
