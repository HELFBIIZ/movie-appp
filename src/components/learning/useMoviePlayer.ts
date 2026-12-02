'use client';
import { useCallback, useLayoutEffect, useRef, useState, type RefObject } from 'react';
import { createCineSession, emptyCineState } from '@/lib/learning/player-adapter/cinesrc';
import { createHtmlVideoSession } from '@/lib/learning/player-adapter/html-video';
import { connectBingeFrame } from '@/lib/learning/player-adapter/binge-bridge';

export type MoviePlayerContext = {
  tmdbId: number | string | null | undefined;
  provider: string;
  allowed: boolean;
  iframeRef: RefObject<HTMLIFrameElement | null>;
  embedUrl?: string | null;
  nativeVideoNode?: HTMLVideoElement | null;
  onSelectProvider: (provider: string) => void;
  englishSubtitleUrl?: string | null;
  mongolianSubtitleUrl?: string | null;
  subtitleSelectionSource?: 'automatic' | 'manual';
  mediaType?: 'movie' | 'tv';
  season?: number;
  episode?: number;
  subtitleKey?: string;
  subtitleDelay?: number;
  onCaptionOffsetsChange?: (offsets: { enOffset: number; mnOffset: number }) => void;
};
export function useMoviePlayer(enabled: boolean, context?: MoviePlayerContext) {
  const [observed, setObserved] = useState({ key: '', state: emptyCineState() });
  const session = useRef<Pick<
    ReturnType<typeof createCineSession>,
    'seek' | 'play' | 'pause' | 'replay' | 'cancelReplay' | 'dispose'
  > | null>(null);
  const cancelReplay = useCallback(() => {
    session.current?.cancelReplay();
  }, []);
  const frameRef = context?.iframeRef;
  const nativeVideo = context?.nativeVideoNode ?? null;
  const tmdbId = context?.tmdbId;
  const provider = context?.provider;
  const allowed = context?.allowed;
  const mediaType = context?.mediaType ?? 'movie';
  const season = context?.season ?? 1;
  const episode = context?.episode ?? 1;
  const embedUrl = context?.embedUrl ?? '';
  const key = `${enabled}:${allowed}:${provider}:${tmdbId}:${mediaType}:${season}:${episode}:${embedUrl}`;
  // Install before a fast iframe can send its one-time duration event.
  useLayoutEffect(() => {
    const publish = (state: ReturnType<typeof emptyCineState>) => setObserved({ key, state });
    publish(emptyCineState());
    if (enabled && allowed && provider === 'hls' && nativeVideo) {
      const adapter = createHtmlVideoSession(nativeVideo, publish);
      session.current = adapter;
      return () => {
        adapter.dispose();
        session.current = null;
      };
    }
    const frame = frameRef?.current;
    if (!enabled || !allowed || !['cine', 'vidsrc'].includes(provider ?? '') || !frame || !tmdbId)
      return;
    const identity = { mediaType, season, episode };
    if (provider === 'vidsrc') {
      const connection = connectBingeFrame(frame, tmdbId, publish, identity);
      session.current = connection;
      return () => {
        connection.dispose();
        session.current = null;
      };
    }
    const adapter = createCineSession(frame, tmdbId, publish, identity);
    session.current = adapter;
    const onLoad = () => {
      adapter.reset();
      adapter.requestClock();
    };
    window.addEventListener('message', adapter.receive);
    frame.addEventListener('load', onLoad);
    adapter.requestClock();
    return () => {
      adapter.dispose();
      session.current = null;
      window.removeEventListener('message', adapter.receive);
      frame.removeEventListener('load', onLoad);
    };
  }, [enabled, allowed, provider, tmdbId, frameRef, nativeVideo, key, mediaType, season, episode]);
  return {
    ...(observed.key === key ? observed.state : emptyCineState()),
    seek: (seconds: number) => session.current?.seek(seconds) ?? false,
    pause: () => session.current?.pause() ?? false,
    play: () => session.current?.play() ?? false,
    replay: (start: number, end: number, loop = false) =>
      session.current?.replay(start, end, loop) ?? false,
    cancelReplay,
  };
}
