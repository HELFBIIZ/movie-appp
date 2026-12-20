'use client';

import Image from 'next/image';
import Link from 'next/link';
import { useEffect, useMemo, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { movies } from '@/lib/movies';
import type { Movie } from '@/types/movie';
import { uniqueFilms } from '@/lib/catalog/identity';
import { genreList } from '@/lib/i18n/mn';

const FEATURED_SLUGS = ['spider-man-brand-new-day', 'the-odyssey', 'avengers-doomsday'];
const SERIES_CATEGORIES = new Set(['kdrama', 'western', 'tv', 'series']);
const HERO_FALLBACK = '/hero-banner.jpg';

function resizeImage(url: string | null | undefined): string {
  if (!url || url.startsWith('data:')) return HERO_FALLBACK;
  return url.replace(/\/p\/w\d+/, '/p/w1280');
}

function movieRating(movie: Movie): number {
  return Number.isFinite(movie.rating) ? Number(movie.rating) : 0;
}

export default function Hero() {
  const [activeIndex, setActiveIndex] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const [prefersReducedMotion, setPrefersReducedMotion] = useState(false);
  const [failedBackdropSlug, setFailedBackdropSlug] = useState<string | null>(null);
  const touchStartX = useRef<number | null>(null);

  const featured = useMemo(() => {
    const bySlug = new Map(movies.map((movie) => [movie.slug, movie]));
    const priority = FEATURED_SLUGS.flatMap((slug) => {
      const movie = bySlug.get(slug);
      return movie?.banner ? [movie] : [];
    });
    const prioritySlugs = new Set(priority.map((movie) => movie.slug));
    const additional = movies
      .filter(
        (movie) =>
          movie.banner &&
          movie.tmdbId !== null &&
          movie.tmdbId !== undefined &&
          !prioritySlugs.has(movie.slug) &&
          !SERIES_CATEGORIES.has(movie.category) &&
          ['popular', 'top-rated', 'released', 'recently-released'].includes(movie.category),
      )
      .sort((a, b) => movieRating(b) - movieRating(a));

    return uniqueFilms([...priority, ...additional]).slice(0, 10);
  }, []);

  const item = featured[activeIndex];

  useEffect(() => {
    const preference = window.matchMedia('(prefers-reduced-motion: reduce)');
    // eslint-disable-next-line react-hooks/set-state-in-effect -- Read the user's runtime motion preference after hydration.
    setPrefersReducedMotion(preference.matches);
    const updatePreference = (event: MediaQueryListEvent) => setPrefersReducedMotion(event.matches);
    preference.addEventListener('change', updatePreference);
    return () => preference.removeEventListener('change', updatePreference);
  }, []);

  useEffect(() => {
    if (isPaused || prefersReducedMotion || featured.length < 2) return undefined;
    const timer = window.setTimeout(
      () => setActiveIndex((index) => (index + 1) % featured.length),
      6000,
    );
    return () => window.clearTimeout(timer);
  }, [activeIndex, featured.length, isPaused, prefersReducedMotion]);

  if (!item) {
    return (
      <section
        className="relative h-[65vh] min-h-[30rem] w-full overflow-hidden bg-[#0b0906]"
        aria-label="Онцлох кинонууд"
      >
        <div className="absolute inset-0 skeleton" />
      </section>
    );
  }

  const backdrop = failedBackdropSlug === item.slug ? HERO_FALLBACK : resizeImage(item.banner);
  const selectRelative = (offset: number) => {
    setActiveIndex((index) => (index + offset + featured.length) % featured.length);
  };
  const handleKeyDown = (event: React.KeyboardEvent<HTMLElement>) => {
    if (event.key === 'ArrowLeft') {
      event.preventDefault();
      selectRelative(-1);
    } else if (event.key === 'ArrowRight') {
      event.preventDefault();
      selectRelative(1);
    }
  };
  const handleTouchEnd = (event: React.TouchEvent<HTMLElement>) => {
    const startX = touchStartX.current;
    touchStartX.current = null;
    if (startX === null) return;
    const distance = event.changedTouches[0]?.clientX - startX;
    if (distance > 50) selectRelative(-1);
    else if (distance < -50) selectRelative(1);
  };

  return (
    <section
      className="relative h-[65vh] min-h-[30rem] w-full overflow-hidden bg-[#0b0906]"
      role="region"
      aria-roledescription="carousel"
      aria-label={`Онцлох кино: ${item.title}`}
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
      onFocusCapture={() => setIsPaused(true)}
      onBlurCapture={(event) => {
        const nextTarget = event.relatedTarget;
        if (!(nextTarget instanceof Node) || !event.currentTarget.contains(nextTarget))
          setIsPaused(false);
      }}
      onKeyDown={handleKeyDown}
      onTouchStart={(event) => {
        touchStartX.current = event.touches[0]?.clientX ?? null;
      }}
      onTouchEnd={handleTouchEnd}
    >
      <div className="absolute inset-0 transition-opacity duration-700">
        <Image
          key={item.slug}
          src={backdrop}
          alt=""
          fill
          sizes="100vw"
          className="object-cover opacity-80 motion-safe:animate-fade-in"
          quality={75}
          priority={activeIndex === 0}
          onError={() => setFailedBackdropSlug(item.slug)}
        />
      </div>

      <div className="absolute inset-0 bg-gradient-to-t from-[#0b0906] via-[#120d07]/55 to-transparent" />
      <div className="absolute inset-0 bg-gradient-to-r from-[#0b0906]/70 via-transparent to-transparent" />

      <div className="absolute bottom-0 left-0 right-0 p-6 md:p-12">
        <div className="container max-w-2xl space-y-3 text-[#e9e2d3]">
          <div className="mb-2 flex items-center gap-3">
            <span
              className="h-px w-8 bg-gradient-to-r from-transparent to-[#d6b456]"
              aria-hidden="true"
            />
            <span className="rounded-full border border-[#c9a227]/40 bg-[#c9a227]/10 px-3 py-1 font-display text-xs font-semibold uppercase tracking-[0.22em] text-gold-soft">
              {item.category === 'top-rated' ? 'Алдрын танхим' : 'Онцлох'}
            </span>
          </div>
          <h1 className="font-display text-5xl leading-[1.05] gradient-text md:text-6xl lg:text-7xl">
            {item.title}
          </h1>
          <div className="flex flex-wrap items-center gap-3 text-sm text-[#cdbf9c]">
            {item.rating !== null && Number.isFinite(item.rating) && (
              <span className="text-gold-soft">★ {Number(item.rating).toFixed(1)}/10</span>
            )}
            <span>{item.year}</span>
            {item.runtime && <span>{item.runtime}</span>}
            <span className="hidden sm:inline">{genreList(item.genres)}</span>
          </div>
          <p className="line-clamp-3 max-w-xl text-sm text-[#cdbf9c] md:text-base">{item.plot}</p>
          <div className="flex flex-wrap gap-3 pt-2">
            {item.trailerYouTubeId && (
              <Link
                href={`/movie/${item.slug}#trailer`}
                aria-label={`${item.title} — трейлер үзэх`}
              >
                <Button
                  size="lg"
                  className="mt-2 bg-gradient-to-r from-[#c9a227] via-[#e7c779] to-[#c9a227] font-semibold text-[#1a150b] hover:brightness-110"
                >
                  ▶ Трейлер үзэх
                </Button>
              </Link>
            )}
            <Link href={`/movie/${item.slug}`} aria-label={`${item.title} — дэлгэрэнгүй`}>
              <Button
                size="lg"
                variant="ghost"
                className="mt-2 border border-[#d6b456]/40 bg-transparent text-gold-soft hover:bg-[#d6b456]/10"
              >
                Дэлгэрэнгүй
              </Button>
            </Link>
          </div>
        </div>
      </div>

      <div className="absolute bottom-6 right-6 flex items-center gap-2">
        <button
          type="button"
          onClick={() => selectRelative(-1)}
          aria-label="Өмнөх онцлох кино"
          className="rounded-full border border-[#d6b456]/40 bg-black/50 p-2 text-gold-soft backdrop-blur transition hover:bg-[#c9a227]/20"
        >
          <ChevronLeft className="h-5 w-5" aria-hidden="true" />
        </button>
        <div className="flex items-center gap-1.5" aria-label="Онцлох кино сонгох">
          {featured.map((movie, index) => (
            <button
              key={movie.slug}
              type="button"
              onClick={() => setActiveIndex(index)}
              className={`h-2 rounded-full transition-all duration-300 ${
                index === activeIndex
                  ? 'w-8 bg-gradient-to-r from-[#e7c779] to-[#c9a227]'
                  : 'w-2 bg-[#d6b456]/40 hover:bg-[#d6b456]/70'
              }`}
              aria-label={`${movie.title} руу шилжих`}
              aria-pressed={index === activeIndex}
            />
          ))}
        </div>
        <button
          type="button"
          onClick={() => selectRelative(1)}
          aria-label="Дараагийн онцлох кино"
          className="rounded-full border border-[#d6b456]/40 bg-black/50 p-2 text-gold-soft backdrop-blur transition hover:bg-[#c9a227]/20"
        >
          <ChevronRight className="h-5 w-5" aria-hidden="true" />
        </button>
      </div>
    </section>
  );
}
