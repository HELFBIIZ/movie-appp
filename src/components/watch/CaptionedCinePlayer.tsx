'use client';

import { useEffect, useLayoutEffect, useRef, useState, type RefObject } from 'react';
import { connectCineFrame } from '@/lib/learning/player-adapter/cine-bridge';
import { emptyCineState } from '@/lib/learning/player-adapter/cinesrc';
import { parseExistingVtt } from '@/lib/learning/movie';
import type { Cue } from '@/lib/learning/types';

type Props = {
  url: string;
  title: string;
  tmdbId: number | string;
  isTV: boolean;
  season: number;
  episode: number;
  iframeRef: RefObject<HTMLIFrameElement | null>;
  captionUrl: string | null;
  captionLabel: string;
  onFailure: () => void;
  onProgress?: (seconds: number) => void;
};
const clockLabel = (value: number | null) => {
  if (value === null) return '—';
  const seconds = Math.floor(value);
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;
};

export default function CaptionedCinePlayer({
  url,
  title,
  tmdbId,
  isTV,
  season,
  episode,
  iframeRef,
  captionUrl,
  captionLabel,
  onFailure,
  onProgress,
}: Props) {
  const [clock, setClock] = useState(emptyCineState);
  const [captions, setCaptions] = useState<{ url: string; cues: Cue[]; failed: boolean } | null>(
    null,
  );
  const [expanded, setExpanded] = useState(false);
  const container = useRef<HTMLDivElement>(null);
  const bridge = useRef<ReturnType<typeof connectCineFrame> | null>(null);
  const callbacks = useRef({ onFailure, onProgress });
  useLayoutEffect(() => {
    callbacks.current = { onFailure, onProgress };
  });
  useLayoutEffect(() => {
    const frame = iframeRef.current;
    if (!frame) return;
    let ready = false;
    let failed = false;
    const fail = () => {
      if (failed) return;
      failed = true;
      callbacks.current.onFailure();
    };
    let deadline = setTimeout(() => {
      if (!ready) fail();
    }, 45000);
    const connection = connectCineFrame(
      frame,
      tmdbId,
      (state) => {
        setClock(state);
        if (state.time !== null && state.duration !== null) {
          ready = true;
          clearTimeout(deadline);
          callbacks.current.onProgress?.(state.time);
        } else if (ready) {
          ready = false;
          deadline = setTimeout(() => {
            if (!ready) fail();
          }, 45000);
        }
        if (state.status === 'error') fail();
      },
      { mediaType: isTV ? 'tv' : 'movie', season, episode },
    );
    bridge.current = connection;
    return () => {
      clearTimeout(deadline);
      bridge.current = null;
      connection.dispose();
    };
  }, [url, tmdbId, isTV, season, episode, iframeRef]);
  useEffect(() => {
    if (!captionUrl) return;
    const abort = new AbortController();
    void fetch(captionUrl, { signal: abort.signal })
      .then(async (response) => {
        if (!response.ok) throw new Error('Caption unavailable');
        const cues = parseExistingVtt(await response.text());
        if (!abort.signal.aborted) setCaptions({ url: captionUrl, cues, failed: !cues.length });
      })
      .catch(() => {
        if (!abort.signal.aborted) setCaptions({ url: captionUrl, cues: [], failed: true });
      });
    return () => abort.abort();
  }, [captionUrl]);
  useEffect(() => {
    if (!expanded) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const escape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setExpanded(false);
    };
    window.addEventListener('keydown', escape);
    return () => {
      document.body.style.overflow = previous;
      window.removeEventListener('keydown', escape);
    };
  }, [expanded]);
  const fullscreen = async () => {
    if (document.fullscreenElement === container.current) {
      await document.exitFullscreen();
    } else if (expanded) {
      setExpanded(false);
    } else {
      try {
        if (!container.current?.requestFullscreen) throw new Error('Fullscreen unavailable');
        await container.current.requestFullscreen();
      } catch {
        setExpanded(true);
      }
    }
  };
  const current = captions?.url === captionUrl ? captions : null;
  const time = clock.pendingSeek === null && clock.status !== 'error' ? clock.time : null;
  const text =
    time === null
      ? ''
      : (current?.cues
          .filter((cue) => cue.start <= time && time < cue.end)
          .map((cue) => cue.text)
          .join('\n') ?? '');
  const button =
    'rounded-lg border border-white/15 px-3 py-2 text-xs text-slate-100 hover:border-amber-300 disabled:opacity-40';
  return (
    <div
      ref={container}
      className={`${expanded ? 'fixed inset-0 z-[100] h-dvh' : 'relative'} flex w-full flex-col bg-black fullscreen:h-screen`}
    >
      <div className="relative aspect-video min-h-0 w-full flex-1">
        <iframe
          ref={iframeRef}
          src={url}
          title={`${title} player`}
          className="absolute inset-0 h-full w-full"
          frameBorder="0"
          sandbox="allow-scripts allow-same-origin allow-forms allow-presentation"
          allow="autoplay *; fullscreen *; picture-in-picture *; encrypted-media *; clipboard-write *"
          onError={() => callbacks.current.onFailure()}
        />
        <div
          data-testid="movie-caption"
          lang={captionLabel === 'Mongolian' ? 'mn' : 'en'}
          className="pointer-events-none absolute inset-x-2 bottom-4 flex justify-center text-center text-sm sm:text-xl"
        >
          {text && (
            <span className="max-w-[90%] whitespace-pre-line rounded bg-black/85 px-3 py-1.5 text-white [text-shadow:0_1px_2px_black]">
              {text}
            </span>
          )}
        </div>
      </div>
      <div
        className="flex shrink-0 flex-wrap items-center gap-2 border-t border-white/10 bg-slate-950 p-2"
        role="group"
        aria-label="Киноны удирдлага"
      >
        <button className={button} onClick={() => bridge.current?.play()}>
          Тоглуулах
        </button>
        <button
          className={button}
          disabled={clock.time === null}
          onClick={() => bridge.current?.pause()}
        >
          Түр зогсоох
        </button>
        <span className="text-xs tabular-nums text-slate-300">
          {clockLabel(clock.time)} / {clockLabel(clock.duration)}
        </span>
        <input
          aria-label="Киноны хугацаа"
          type="range"
          min="0"
          max={clock.duration ?? 1}
          step="0.1"
          value={clock.pendingSeek ?? clock.time ?? 0}
          disabled={clock.time === null}
          onChange={(event) => bridge.current?.seek(Number(event.target.value))}
          className="min-w-20 flex-1 accent-amber-400"
        />
        <label className="flex items-center gap-1 text-xs text-slate-300">
          Дуу
          <input
            aria-label="Дууны хэмжээ"
            type="range"
            min="0"
            max="1"
            step="0.1"
            defaultValue="1"
            onChange={(event) => {
              bridge.current?.setMuted(false);
              bridge.current?.setVolume(Number(event.target.value));
            }}
            className="w-16 accent-amber-400"
          />
        </label>
        <button className={button} onClick={() => void fullscreen()}>
          Бүтэн дэлгэц
        </button>
        {expanded && (
          <button className={button} onClick={() => setExpanded(false)}>
            Хаах
          </button>
        )}
      </div>
      {current?.failed && (
        <p role="status" className="px-3 py-2 text-xs text-amber-200">
          Энэ хадмал ачаалсангүй. Доорх хэсгээс өөр хадмал сонгоорой.
        </p>
      )}
    </div>
  );
}
