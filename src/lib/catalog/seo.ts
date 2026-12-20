import type { Metadata } from 'next';
import type { Movie } from '../../types/movie';
import { genreList } from '../i18n/mn.ts';
import { canonicalSlug } from './identity.ts';
import { mongolianSubtitleStatus } from './subtitles.ts';

function absoluteImage(url: string | undefined | null): string | undefined {
  if (!url || url.startsWith('data:')) return undefined;
  return url;
}

/** Mongolian title, description and share preview for a catalog title. */
export function movieMetadata(movie: Movie, route: 'movie' | 'watch' = 'movie'): Metadata {
  const subtitles = mongolianSubtitleStatus(movie.slug);
  const subtitleText =
    subtitles === 'full'
      ? 'Монгол хадмалтай.'
      : subtitles === 'partial'
        ? 'Монгол хадмал (хэсэгчлэн).'
        : '';
  const facts = [movie.year, genreList(movie.genres, 3), movie.runtime].filter(Boolean).join(' · ');
  const plot = (movie.plot || '').replace(/\s+/g, ' ').trim();
  const description = [facts, subtitleText, plot].filter(Boolean).join(' — ').slice(0, 300);
  const title = `${movie.title}${movie.year ? ` (${movie.year})` : ''}${
    route === 'watch' ? ' — үзэх' : ''
  }`;
  const images = [absoluteImage(movie.banner), absoluteImage(movie.poster)].filter(
    (url): url is string => Boolean(url),
  );
  const path = `/${route}/${canonicalSlug(movie.slug)}`;
  return {
    title: `${title} | Vxnta`,
    description,
    alternates: { canonical: path },
    openGraph: {
      type: 'video.movie',
      locale: 'mn_MN',
      siteName: 'Vxnta',
      title,
      description,
      url: path,
      images: images.slice(0, 1),
    },
    twitter: {
      card: images.length ? 'summary_large_image' : 'summary',
      title,
      description,
      images: images.slice(0, 1),
    },
  };
}
