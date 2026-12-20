'use client';

import { useEffect, useRef, useState } from 'react';
import { genreList } from '@/lib/i18n/mn';
import SubtitleBadge from '@/components/catalog/SubtitleBadge';
import Link from 'next/link';
import PosterImage from '@/components/catalog/PosterImage';
import {
  Carousel,
  CarouselContent,
  CarouselItem,
  CarouselNext,
  CarouselPrevious,
} from '@/components/ui/carousel';
import { Card, CardContent } from '@/components/ui/card';

function useIntersectionObserver() {
  const [isVisible, setIsVisible] = useState(false);
  const ref = useRef(null);

  useEffect(() => {
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setIsVisible(true);
          observer.disconnect();
        }
      },
      { threshold: 0.1 },
    );

    if (ref.current) {
      observer.observe(ref.current);
    }

    return () => observer.disconnect();
  }, []);

  return [ref, isVisible];
}

export default function MovieCarousel({ title, movies, categoryTag, seeAllHref }) {
  const [ref, isVisible] = useIntersectionObserver();

  if (!movies?.length) return null;

  const seeMoreHref =
    seeAllHref ||
    (categoryTag
      ? `/movies?category=${categoryTag}`
      : `/movies?category=${encodeURIComponent(title.toLowerCase().replace(/\s+/g, '-'))}`);
  const visibleMovies = movies.slice(0, 8);

  return (
    <section
      ref={ref}
      className={`py-8 transition-all duration-700 ${
        isVisible ? 'animate-fade-in-up opacity-100' : 'opacity-0 translate-y-8'
      }`}
    >
      <div className="container px-4">
        <div className="mb-5 flex items-center justify-between">
          <h2 className="font-display text-3xl font-semibold text-[#3d341f] transition-colors hover:text-[#8a6d1f] cursor-default dark:text-[#e9e2d3] dark:hover:text-amber-200">
            {title}
          </h2>
          <Link
            href={seeMoreHref}
            className="text-sm font-medium text-[#8a7540] transition-all hover:text-[#5c4a12] hover:translate-x-1 dark:text-[#b9a468] dark:hover:text-amber-200"
          >
            Бүгдийг үзэх →
          </Link>
        </div>

        <Carousel
          opts={{
            align: 'start',
            loop: true,
          }}
          className="w-full"
        >
          <CarouselContent className="-ml-3 md:-ml-4">
            {visibleMovies.map((movie, index) => (
              <CarouselItem
                key={movie.slug || movie.id}
                className="basis-1/2 pl-3 sm:basis-1/3 md:basis-1/4 lg:basis-1/5 xl:basis-1/6 md:pl-4"
                style={{
                  animationDelay: `${index * 0.05}s`,
                  opacity: isVisible ? 1 : 0,
                  animation: isVisible
                    ? `fadeInUp 0.5s ease-out ${index * 0.05}s forwards`
                    : 'none',
                }}
              >
                <Link href={`/movie/${movie.slug}`}>
                  <Card className="group/movie overflow-hidden rounded-xl !border-[#263247] !bg-[#141a23] !text-white shadow-md shadow-black/25 transition duration-300 hover:-translate-y-1 hover:!border-[#c9a227]/50 hover:shadow-[0_18px_42px_-18px_rgba(0,0,0,0.9),0_0_24px_-12px_rgba(214,180,86,0.35)]">
                    <CardContent className="p-2">
                      <div className="image-zoom relative aspect-[2/3] overflow-hidden rounded-lg bg-[#0b111a]">
                        <SubtitleBadge status={movie.subtitles} />
                        <PosterImage
                          src={movie.poster}
                          alt={`${movie.title} постер`}
                          sizes="(max-width: 640px) 44vw, (max-width: 768px) 30vw, (max-width: 1024px) 22vw, 180px"
                          className="object-cover transition-transform duration-500 group-hover/movie:scale-105"
                        />
                        <div className="absolute inset-0 flex flex-col justify-end bg-gradient-to-t from-black/85 via-black/20 to-transparent p-2 opacity-0 transition-opacity duration-300 group-hover/movie:opacity-100 group-focus-visible/movie:opacity-100">
                          <p className="text-[11px] font-medium text-amber-100">
                            {[movie.year, movie.runtime].filter(Boolean).join(' · ')}
                          </p>
                          <p className="line-clamp-1 text-[11px] text-slate-200">
                            {genreList(movie.genres, 2)}
                          </p>
                        </div>
                      </div>
                      <div className="px-1 pb-1 pt-2">
                        {movie.tmdbId !== null &&
                        movie.tmdbId !== undefined &&
                        movie.rating !== null &&
                        movie.rating !== undefined &&
                        Number.isFinite(Number(movie.rating)) ? (
                          <p className="flex items-center gap-1 text-xs text-[#e7c779]">
                            <span aria-hidden="true">★</span>
                            <span>TMDB үнэлгээ {Number(movie.rating).toFixed(1)}/10</span>
                          </p>
                        ) : (
                          <p className="text-xs text-slate-400">{movie.year}</p>
                        )}
                        <p className="mt-1 line-clamp-2 min-h-10 text-sm font-medium leading-snug text-white">
                          {movie.title}
                        </p>
                      </div>
                    </CardContent>
                  </Card>
                </Link>
              </CarouselItem>
            ))}
          </CarouselContent>
          <CarouselPrevious
            aria-label={`${title} — өмнөх`}
            className="-left-2 border-[#c9a227]/40 bg-[#111821] text-amber-200 transition-all hover:border-[#c9a227] hover:bg-[#c9a227] hover:text-[#1a150b] md:-left-3"
          />
          <CarouselNext
            aria-label={`${title} — дараах`}
            className="-right-2 border-[#c9a227]/40 bg-[#111821] text-amber-200 transition-all hover:border-[#c9a227] hover:bg-[#c9a227] hover:text-[#1a150b] md:-right-3"
          />
        </Carousel>
      </div>
    </section>
  );
}
