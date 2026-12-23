import Link from 'next/link';
import Image from 'next/image';
import { notFound, permanentRedirect } from 'next/navigation';
import { canonicalSlug } from '@/lib/catalog/identity';
import { isSeries, relatedTitles } from '@/lib/catalog/related';
import { SUBTITLE_STATUS_TEXT, subtitleAudit, subtitleStatus } from '@/lib/catalog/subtitle-review';
import { getSubtitleReview } from '@/db/index.mjs';
import { genreLabel, languageLabel } from '@/lib/i18n/mn';
import { getMovieBySlug, movies } from '@/lib/movies';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import WatchlistButton from '@/components/WatchlistButton';
import UserReviews from '@/components/UserReviews';
import WhereToWatch from '@/components/WhereToWatch';
import { BookOpen } from 'lucide-react';

export default async function MoviePage({ params }) {
  const { slug } = await params;
  if (canonicalSlug(slug) !== slug) permanentRedirect(`/movie/${canonicalSlug(slug)}`);
  const movie = getMovieBySlug(slug);

  if (!movie) {
    notFound();
  }
  // An admin decision (if any) overrides the audit status; the page still
  // renders if the database is unreachable.
  const review = await getSubtitleReview(movie.slug).catch(() => null);
  const audit = subtitleAudit(movie.slug);
  const status = subtitleStatus(movie.slug, review);
  const statusText = SUBTITLE_STATUS_TEXT[status];
  const series = isSeries(movie);
  const released = movie.releaseDate
    ? new Date(`${movie.releaseDate}T00:00:00Z`).toLocaleDateString('mn-MN', {
        year: 'numeric',
        month: 'long',
        day: 'numeric',
        timeZone: 'UTC',
      })
    : null;

  return (
    <main className="min-h-screen bg-white text-slate-900 dark:bg-slate-950 dark:text-white page-enter">
      <Header />

      <div className="relative h-[32rem] overflow-hidden">
        <Image
          src={movie.banner}
          alt={movie.title}
          fill
          priority
          sizes="100vw"
          className="object-cover brightness-50 hero-animate"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-slate-950/60 to-transparent" />

        <div className="absolute inset-x-0 bottom-0 mx-auto max-w-6xl px-4 pb-12">
          <div className="flex flex-col gap-8 md:flex-row md:items-end">
            <div className="animate-fade-in-left">
              <Image
                src={movie.poster}
                alt={movie.title}
                width={208}
                height={288}
                className="h-72 w-52 rounded-xl border border-white/20 object-cover shadow-2xl transition-transform duration-500 hover:scale-105"
              />
            </div>
            <div className="max-w-3xl space-y-4 animate-fade-in-right">
              <p className="text-sm uppercase tracking-[0.25em] text-[#c9a227]">
                {movie.mediaType === 'tv' || (movie.episodes ?? 0) > 1 ? 'Цуврал' : 'Кино'}
              </p>
              <h1 className="text-4xl font-black md:text-6xl gradient-text">{movie.title}</h1>
              <div className="flex flex-wrap items-center gap-3 text-sm text-slate-200">
                <span>{movie.year}</span>
                <span>•</span>
                <span>{movie.runtime}</span>
                <span>•</span>
                <span>{languageLabel(movie.language)}</span>
                <span>•</span>
                <span
                  title={statusText.detail}
                  className={
                    status === 'MISSING_MONGOLIAN'
                      ? 'text-slate-400'
                      : 'rounded-md bg-[#c9a227]/20 px-2 py-0.5 font-semibold text-amber-200'
                  }
                >
                  {statusText.label}
                </span>
                <span>•</span>
                <span className="flex items-center gap-1 text-gold-soft">
                  <span>★</span> {movie.rating}/10
                </span>
              </div>
              <div className="flex flex-wrap gap-3">
                {movie.tmdbId ? (
                  <Link
                    href={`/watch/${movie.slug}`}
                    className="relative inline-flex items-center justify-center overflow-hidden rounded-lg bg-gradient-to-r from-[#c9a227] via-[#e7c779] to-[#c9a227] px-5 py-3 font-bold text-[#1a150b] transition-all duration-300 hover:brightness-110 hover:shadow-[0_10px_32px_-8px_rgba(214,180,86,0.5)]"
                  >
                    ▶ Одоо үзэх
                  </Link>
                ) : (
                  <span className="rounded-lg bg-slate-800 px-5 py-3 font-semibold text-slate-400">
                    Үзэх боломжгүй
                  </span>
                )}
                <WatchlistButton movie={movie} />
                {
                  <Link
                    href={`/watch/${movie.slug}?learn=1${movie.tmdbId ? '' : '&media=local'}`}
                    className="inline-flex items-center gap-2 rounded-lg border border-[#d6b456]/50 bg-[#d6b456]/10 px-5 py-3 font-semibold text-gold-soft transition-all duration-300 hover:bg-[#d6b456]/20 hover:border-[#e7c779] hover:shadow-[0_8px_24px_-8px_rgba(214,180,86,0.4)]"
                  >
                    <BookOpen className="h-4 w-4" />
                    {movie.tmdbId ? 'Үзэнгээ үг сурах' : 'Өөрийн видеогоор сурах'}
                  </Link>
                }
                <Link
                  href="/"
                  className="rounded-lg border border-white/30 px-5 py-3 font-semibold text-white transition-all duration-300 hover:bg-white/10"
                >
                  Нүүр хуудас
                </Link>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="mx-auto max-w-6xl px-4 py-12">
        <div className="grid gap-10 md:grid-cols-[1.4fr_0.6fr]">
          <div className="space-y-6 animate-fade-in-up">
            <div>
              <h2 className="mb-3 text-2xl font-bold">Трейлер</h2>
              {movie.trailerYouTubeId ? (
                <div className="overflow-hidden rounded-2xl border border-slate-200 bg-black shadow-lg transition-all hover:shadow-xl dark:border-slate-800">
                  <div className="aspect-video w-full">
                    <iframe
                      className="h-full w-full"
                      src={`https://www.youtube.com/embed/${movie.trailerYouTubeId}?rel=0`}
                      title={`${movie.title} трейлер`}
                      allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                      referrerPolicy="strict-origin-when-cross-origin"
                      allowFullScreen
                    />
                  </div>
                </div>
              ) : (
                <div className="rounded-2xl border border-dashed border-slate-300 bg-slate-50 p-8 text-center text-sm text-slate-500 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-400">
                  Трейлер удахгүй нэмэгдэнэ
                </div>
              )}
            </div>

            <div className="animate-fade-in-up delay-100">
              <h2 className="mb-3 text-2xl font-bold">Агуулга</h2>
              <p className="text-slate-600 dark:text-slate-300">{movie.plot}</p>
            </div>

            <div className="animate-fade-in-up delay-200">
              <h3 className="mb-3 text-xl font-semibold">Төрөл</h3>
              <div className="flex flex-wrap gap-2">
                {movie.genres.map((genre) => (
                  <Link
                    key={genre}
                    href={`/genre/${genre.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`}
                    className="rounded-full bg-[#e7dcb8] px-3 py-1 text-sm font-medium text-[#7a6118] transition-all hover:bg-[#dfd19e] hover:shadow-[0_4px_14px_-4px_rgba(214,180,86,0.5)] dark:bg-[#c9a227]/15 dark:text-[#eeddae] dark:hover:bg-[#c9a227]/25"
                  >
                    {genreLabel(genre)}
                  </Link>
                ))}
              </div>
            </div>

            {/* Recommendations */}
            <div className="animate-fade-in-up delay-300">
              <h2 className="mb-4 text-2xl font-bold">
                {series ? 'Төстэй цувралууд' : 'Төстэй кинонууд'}
              </h2>
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6 gap-4">
                {(() => {
                  const recommended = relatedTitles(movie, movies, 6);
                  return recommended.map((m) => (
                    <Link key={m.slug} href={`/movie/${m.slug}`} className="group">
                      <div className="image-zoom relative aspect-[2/3] overflow-hidden rounded-xl">
                        {/* eslint-disable-next-line @next/next/no-img-element -- Preserve existing external/receipt image sizing and loading behavior. */}
                        <img src={m.poster} alt={m.title} className="h-full w-full object-cover" />
                        <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent opacity-0 transition-opacity group-hover:opacity-100" />
                      </div>
                      <div className="mt-2 space-y-0.5">
                        <p className="text-sm font-medium leading-tight line-clamp-1 group-hover:text-[#8a6d1f] dark:group-hover:text-amber-200 transition-colors">
                          {m.title}
                        </p>
                        <p className="flex items-center gap-1 text-xs text-yellow-400">
                          ★ {m.rating} · {m.year}
                        </p>
                      </div>
                    </Link>
                  ));
                })()}
              </div>
            </div>
          </div>

          <aside className="animate-fade-in-right delay-300">
            <div className="rounded-2xl border border-slate-200 bg-slate-50 p-6 transition-all hover:shadow-lg dark:border-slate-800 dark:bg-slate-900">
              <h3 className="mb-4 text-xl font-bold">Мэдээлэл</h3>
              <ul className="space-y-3 text-sm text-slate-600 dark:text-slate-300">
                {movie.director && (
                  <li className="flex justify-between">
                    <span className="font-semibold text-slate-900 dark:text-white">
                      Найруулагч:
                    </span>
                    <span className="text-right">{movie.director}</span>
                  </li>
                )}
                {movie.cast?.length > 0 && (
                  <li className="flex justify-between">
                    <span className="font-semibold text-slate-900 dark:text-white">Жүжигчид:</span>
                    <span className="max-w-[200px] text-right">
                      {movie.cast.slice(0, 8).join(', ')}
                    </span>
                  </li>
                )}
                {released && (
                  <li className="flex justify-between gap-4">
                    <span className="font-semibold text-slate-900 dark:text-white">Нээлт:</span>
                    <span className="text-right">{released}</span>
                  </li>
                )}
                {series && (movie.seasons ?? 0) > 0 && (
                  <li className="flex justify-between">
                    <span className="font-semibold text-slate-900 dark:text-white">Улирал:</span>
                    <span>{movie.seasons}</span>
                  </li>
                )}
                {typeof movie.episodes === 'number' && (
                  <li className="flex justify-between">
                    <span className="font-semibold text-slate-900 dark:text-white">Анги:</span>
                    <span>{movie.episodes}</span>
                  </li>
                )}
                <li className="flex justify-between">
                  <span className="font-semibold text-slate-900 dark:text-white">Үнэлгээ:</span>
                  <span className="text-yellow-400">
                    ★ {movie.rating ?? '—'}
                    {movie.rating ? '/10' : ''}
                  </span>
                </li>
                <li className="flex justify-between">
                  <span className="font-semibold text-slate-900 dark:text-white">
                    Үргэлжлэх хугацаа:
                  </span>
                  <span>{movie.runtime}</span>
                </li>
                <li className="flex justify-between">
                  <span className="font-semibold text-slate-900 dark:text-white">Хэл:</span>
                  <span>{languageLabel(movie.language)}</span>
                </li>
              </ul>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-slate-50 p-6 dark:border-slate-800 dark:bg-slate-900">
              <h3 className="mb-3 text-xl font-bold">Хадмал</h3>
              <p className="font-semibold">{statusText.label}</p>
              <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">{statusText.detail}</p>
              {audit && (
                <ul className="mt-3 space-y-1 text-sm text-slate-600 dark:text-slate-300">
                  <li>
                    Хамрах хүрээ: {audit.coverage === 'full' ? 'бүтэн' : 'зарим мөр орчуулагдаагүй'}
                  </li>
                  <li>
                    Эх сурвалж: {audit.origin === 'human' ? 'хүний орчуулга' : 'машин орчуулга'}
                  </li>
                  <li>Мөрийн тоо: {audit.cues}</li>
                </ul>
              )}
              <p className="mt-3 text-xs text-slate-500">
                Хадмалын цаг тоглуулагчаас хамаарч зөрж болно — үзэх хуудсан дээр тохируулна уу.
              </p>
            </div>

            {movie.tmdbId && <WhereToWatch tmdbId={movie.tmdbId} />}
          </aside>
        </div>

        <div className="mt-12">
          <UserReviews movieSlug={movie.slug} />
        </div>
      </div>

      <Footer />
    </main>
  );
}
