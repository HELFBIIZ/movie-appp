'use client';

import Link from 'next/link';
import { notFound, useParams, permanentRedirect } from 'next/navigation';
import { useCallback, useEffect, useRef, useState } from 'react';
import dynamic from 'next/dynamic';
import { getMovieBySlug } from '@/lib/movies';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import SubtitlePanel from '@/components/SubtitlePanel';
import LearningModeToggle from '@/components/learning/LearningModeToggle';
import WatchAccessGate from '@/components/watch/WatchAccessGate';
import MoviePlayer from '@/components/watch/MoviePlayer';
import MovieComments from '@/components/MovieComments';
import EpisodeSelector from '@/components/watch/EpisodeSelector';
import SubtitleTimingControls from '@/components/watch/SubtitleTimingControls';
import { useSubtitleTiming } from '@/components/watch/useSubtitleTiming';
import { rememberWatch } from '@/lib/watch/recent';
import { canonicalSlug } from '@/lib/catalog/identity';
import { useWatchAccess } from '@/components/watch/useWatchAccess';
import { getPlayerTabs } from '@/lib/watch/providers';
import type { LearningSource } from '@/components/learning/useLearningController';

const LearningDock = dynamic(() => import('@/components/learning/LearningDock'), {
  ssr: false,
  loading: () => (
    <p className="py-6 text-slate-400" role="status">
      SceneChain ачаалж байна…
    </p>
  ),
});

const SERIES_CATEGORIES = new Set(['kdrama', 'western', 'tv', 'series']);

export default function WatchPage() {
  const { slug } = useParams<{ slug: string }>();
  if (canonicalSlug(slug) !== slug) permanentRedirect(`/watch/${canonicalSlug(slug)}`);
  return <WatchMovie key={slug} slug={slug} />;
}

function WatchMovie({ slug }: { slug: string }) {
  const movie = getMovieBySlug(slug);

  const isTV = SERIES_CATEGORIES.has(movie?.category ?? '') && (movie?.episodes ?? 0) > 1;
  const totalEpisodes = isTV ? (movie?.episodes ?? 0) : 0;
  const totalSeasons = isTV ? movie?.seasons || Math.ceil(totalEpisodes / 16) || 1 : 1;
  const [season, setSeason] = useState(1);
  const [episode, setEpisode] = useState(1);
  const gate = useWatchAccess(slug);
  // Continue-watching links carry ?s=&e=; restore them within this title's range.
  useEffect(() => {
    if (!isTV) return;
    const query = new URLSearchParams(window.location.search);
    const s = Number(query.get('s'));
    const e = Number(query.get('e'));
    // eslint-disable-next-line react-hooks/set-state-in-effect -- Restore the episode named in the URL after hydration.
    if (Number.isInteger(s) && s >= 1 && s <= totalSeasons) setSeason(s);
    if (Number.isInteger(e) && e >= 1 && e <= Math.max(totalEpisodes, 1)) setEpisode(e);
  }, [slug, isTV, totalSeasons, totalEpisodes]);
  const episodeRef = useRef<{ season?: number; episode?: number }>({});
  useEffect(() => {
    episodeRef.current = isTV ? { season, episode } : {};
    if (!movie || gate.status !== 'allowed') return;
    rememberWatch({ slug, ...episodeRef.current });
  }, [movie, gate.status, slug, isTV, season, episode]);
  const lastProgressRef = useRef(0);

  const [subtitleUrl, setSubtitleUrl] = useState<string | null>(null);
  const [subtitleLabel, setSubtitleLabel] = useState('Mongolian');
  const [subtitleEnabled, setSubtitleEnabled] = useState(true);
  const [subtitleSelectionSource, setSubtitleSelectionSource] = useState<'automatic' | 'manual'>(
    'automatic',
  );
  const handleSubtitleChange = useCallback(
    (
      url: string | null,
      label?: string,
      enabled = true,
      source: 'automatic' | 'manual' = 'manual',
    ) => {
      setSubtitleUrl(url);
      setSubtitleEnabled(enabled);
      setSubtitleSelectionSource(source);
      if (label) setSubtitleLabel(label);
      if (url && enabled && label === 'Mongolian' && source === 'manual') {
        void fetch('/api/actions/xp', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ activity: 'SUBTITLE_HELP', key: `subtitle:${slug}` }),
        }).catch(() => {});
      }
    },
    [slug],
  );
  const handleProgress = useCallback(
    (seconds: number) => {
      if (!slug) return;
      const now = Date.now();
      if (now - lastProgressRef.current < 30_000) return;
      lastProgressRef.current = now;
      rememberWatch({ slug, ...episodeRef.current, seconds: Math.floor(seconds) });
      void fetch(`/api/watch/${encodeURIComponent(slug)}/progress`, {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ watchedSeconds: Math.floor(seconds) }),
      }).catch(() => {});
    },
    [slug],
  );
  const [source, setSource] = useState('vidsrc');
  const [streamVariant, setStreamVariant] = useState(0);
  const [learning, setLearning] = useState(false);
  useEffect(() => {
    const start = () => {
      setLearning(true);
      setSource((current) => (['vidsrc', 'cine', 'hls'].includes(current) ? current : 'cine'));
    };
    window.addEventListener('vxnta:start-learning', start);
    return () => window.removeEventListener('vxnta:start-learning', start);
  }, []);
  useEffect(() => {
    if (new URLSearchParams(window.location.search).get('learn') === '1') {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- Restore learning mode from the existing watch URL after hydration.
      setLearning(true);
      setSource('cine');
    }
  }, [slug]);
  const [learningSource, setLearningSource] = useState<LearningSource>('movie');
  const movieIframeRef = useRef<HTMLIFrameElement>(null);
  const [nativeVideoNode, setNativeVideoNode] = useState<HTMLVideoElement | null>(null);
  const handleNativeVideo = useCallback((node: HTMLVideoElement | null) => {
    setNativeVideoNode(node);
  }, []);
  const showMoviePlayer = !learning || learningSource === 'movie';
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- Preserve production mount/source-reset timing; covered by browser regression.
    setLearningSource(
      new URLSearchParams(window.location.search).get('media') === 'local' ? 'local' : 'movie',
    );
    setSubtitleUrl(null);
    setSubtitleLabel('Mongolian');
  }, [slug]);

  const subSlug = isTV
    ? `${slug}-S${String(season).padStart(2, '0')}E${String(episode).padStart(2, '0')}`
    : slug;
  // The viewer's own correction (per title, episode and player) is added on top
  // of any server-side release correction already baked into the VTT.
  const timing = useSubtitleTiming(subSlug, source, source === 'hls' ? streamVariant : 0);
  const playerSubtitleOffset = timing.delay;
  // Binge (1, MN track), CineSrc (2), SuperEmbed (3), EmbedMaster (4, MN
  // track), Embed API Stream (5) and a first-party HLS resolver (6).
  const visibleTabs = getPlayerTabs(movie, isTV, season, episode, subSlug, {
    url: subtitleUrl,
    label: subtitleLabel,
    enabled: subtitleEnabled,
    offset: playerSubtitleOffset,
  });
  const activeEmbed = visibleTabs.find((t) => t.id === source)?.url || null;

  const sourceAvailable = visibleTabs.some((tab) => tab.id === source);

  // If the available player list shrinks (or title/episode changes), fall back
  // to the first player instead of a stale tab.
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- Preserve production mount/source-reset timing; covered by browser regression.
    if (!sourceAvailable) setSource(visibleTabs[0]?.id ?? 'vidsrc');
  }, [sourceAvailable, visibleTabs]);

  const handlePlayerFailure = useCallback(() => {
    setSource((current) => {
      const index = visibleTabs.findIndex((tab) => tab.id === current);
      return visibleTabs[index + 1]?.id ?? current;
    });
  }, [visibleTabs, setSource]);

  if (!movie) {
    notFound();
  }

  return (
    <main className="min-h-screen bg-slate-950 text-white page-enter">
      <Header />

      <div
        className={`mx-auto px-4 py-8 ${learning && showMoviePlayer ? 'max-w-[1600px]' : 'max-w-6xl'}`}
      >
        <Link
          href={`/movie/${movie.slug}`}
          className="mb-6 inline-block text-sm text-[#c9a227] transition-all hover:text-amber-300 hover:-translate-x-1"
        >
          ← Back to movie details
        </Link>

        <div className="mb-6 flex items-center justify-between gap-4 animate-fade-in-down">
          <div>
            <p className="text-sm uppercase tracking-[0.25em] text-[#c9a227]">Одоо үзэж байна</p>
            <h1 className="text-3xl font-bold md:text-4xl gradient-text">{movie.title}</h1>
          </div>
          <div className="rounded-full border border-white/10 bg-white/5 px-3 py-1 text-sm text-slate-200 animate-fade-in delay-100">
            ★ {movie.rating ?? '—'}
            {movie.rating ? '/10' : ''}
          </div>
        </div>

        <LearningModeToggle
          enabled={learning}
          onChange={(next) => {
            setLearning(next);
            if (next && learningSource === 'movie' && !['vidsrc', 'cine', 'hls'].includes(source))
              setSource('cine');
          }}
        />

        <div
          className={
            learning && showMoviePlayer
              ? 'grid min-w-0 items-start gap-5 lg:grid-cols-[minmax(0,1fr)_24rem]'
              : 'min-w-0'
          }
        >
          <div className="min-w-0">
            <WatchAccessGate
              showMoviePlayer={showMoviePlayer}
              gate={gate}
              returnTo={`/watch/${slug}${learning ? '?learn=1' : ''}`}
            />

            {gate.status === 'allowed' && (
              <>
                <MoviePlayer
                  key={subSlug}
                  showMoviePlayer={showMoviePlayer}
                  movie={movie}
                  source={source}
                  season={season}
                  episode={episode}
                  isTV={isTV}
                  subtitleUrl={subtitleUrl}
                  subtitleLabel={subtitleLabel}
                  subtitleOffset={playerSubtitleOffset}
                  setSource={setSource}
                  visibleTabs={visibleTabs}
                  activeEmbed={activeEmbed}
                  xp={gate.xp}
                  movieIframeRef={movieIframeRef}
                  nativeVideoRef={handleNativeVideo}
                  onPlayerFailure={handlePlayerFailure}
                  onProgress={handleProgress}
                  onVariantChange={setStreamVariant}
                />

                {showMoviePlayer && (
                  <SubtitleTimingControls
                    key={`${subSlug}:${source}:${source === 'hls' ? streamVariant : 0}`}
                    provider={source}
                    delay={timing.delay}
                    onChange={timing.setDelay}
                    error={timing.error}
                  />
                )}

                {showMoviePlayer && (
                  <div id="watch-subtitle-panel" className="mt-4">
                    <SubtitlePanel
                      tmdbId={movie.tmdbId}
                      isTV={isTV}
                      season={season}
                      episode={episode}
                      title={movie.title}
                      year={movie.year}
                      slug={movie.slug}
                      onSubtitleChange={handleSubtitleChange}
                    />
                  </div>
                )}

                <EpisodeSelector
                  isTV={isTV}
                  totalEpisodes={totalEpisodes}
                  totalSeasons={totalSeasons}
                  season={season}
                  episode={episode}
                  setSeason={setSeason}
                  setEpisode={setEpisode}
                />
              </>
            )}
          </div>
          {learning && (
            <aside className={showMoviePlayer ? 'min-w-0 lg:sticky lg:top-20' : 'min-w-0'}>
              <LearningDock
                key={subSlug}
                movieId={slug}
                movieTitle={movie.title}
                source={learningSource}
                onSource={setLearningSource}
                sidebar={showMoviePlayer}
                movieContext={{
                  tmdbId: movie.tmdbId,
                  provider: source,
                  allowed: gate.status === 'allowed' && showMoviePlayer,
                  iframeRef: movieIframeRef,
                  embedUrl: activeEmbed,
                  nativeVideoNode,
                  onSelectProvider: setSource,
                  englishSubtitleUrl: subtitleLabel === 'English' ? subtitleUrl : undefined,
                  mongolianSubtitleUrl: subtitleLabel === 'Mongolian' ? subtitleUrl : undefined,
                  subtitleSelectionSource,
                  mediaType: isTV ? 'tv' : 'movie',
                  season,
                  episode,
                  subtitleKey: subSlug,
                  subtitleDelay: timing.delay,
                }}
              />
            </aside>
          )}
        </div>
        {gate.status === 'allowed' && (
          <>
            <details className="mt-6 text-sm text-slate-400">
              <summary className="w-fit cursor-pointer">
                {isTV ? 'Цувралын тухай' : 'Киноны тухай'}
              </summary>
              <p className="mt-3 leading-6">{movie.plot}</p>
            </details>
            <MovieComments slug={movie.slug} title={movie.title} />
          </>
        )}
      </div>

      <Footer />
    </main>
  );
}
