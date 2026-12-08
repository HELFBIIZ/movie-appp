import { z } from 'zod';
import { emptyCineState, type CineState } from './cinesrc.ts';

export const BINGE_ORIGIN = 'https://bingeapi.st';
export const BINGE_DOCS = 'https://bingeapi.com/docs/';
type Frame = Pick<HTMLIFrameElement, 'src' | 'contentWindow' | 'isConnected'>;
export type BingeIdentity = { mediaType: 'movie' | 'tv'; season: number; episode: number };
const messageSchema = z.discriminatedUnion('event', [
  z.object({
    source: z.literal('bingeapi_player'),
    event: z.enum(['time', 'seek']),
    info: z.number().finite().nonnegative().max(86400),
  }),
  z.object({
    source: z.literal('bingeapi_player'),
    event: z.literal('duration'),
    info: z.number().finite().positive().max(86400),
  }),
  z.object({
    source: z.literal('bingeapi_player'),
    event: z.enum(['play', 'pause', 'ended']),
    info: z.null(),
  }),
  z.object({
    source: z.literal('bingeapi_player'),
    event: z.enum(['serverchange', 'error']),
    info: z.string().max(1000),
  }),
]);
function bound(frame: Frame, id: number | string, identity: BingeIdentity) {
  if (!frame.isConnected || !frame.contentWindow || !Number.isSafeInteger(Number(id))) return false;
  try {
    const url = new URL(frame.src);
    const path =
      identity.mediaType === 'tv'
        ? `/embed/tv/${id}/${identity.season}/${identity.episode}`
        : `/embed/movie/${id}`;
    return (
      Number(id) > 0 &&
      url.origin === BINGE_ORIGIN &&
      url.pathname === path &&
      !url.hash &&
      !url.username &&
      !url.password &&
      (identity.mediaType !== 'tv' ||
        (Number.isSafeInteger(identity.season) &&
          identity.season > 0 &&
          Number.isSafeInteger(identity.episode) &&
          identity.episode > 0 &&
          ['episodes', 'next', 'autonext'].every((key) => url.searchParams.get(key) === '0')))
    );
  } catch {
    return false;
  }
}

// Only documented, origin/window-bound events promote capabilities. A provider
// clock does not verify the film edition, its audio or the meaning of a CC track.
export function createBingeSession(
  frame: Frame,
  id: number | string,
  emit: (state: CineState) => void,
  identity: BingeIdentity = { mediaType: 'movie', season: 1, episode: 1 },
) {
  let state = emptyCineState();
  let disposed = false;
  let reportedTime: number | null = null;
  let timer: ReturnType<typeof setTimeout> | undefined;
  let range: { start: number; end: number; loop: boolean; waiting: boolean } | null = null;
  const publish = () => {
    if (!disposed) emit({ ...state, capabilities: { ...state.capabilities } });
  };
  function reset() {
    clearTimeout(timer);
    range = null;
    reportedTime = null;
    state = emptyCineState();
    publish();
  }
  function send(command: 'play' | 'pause' | 'seek', value?: number) {
    if (disposed || state.time === null || !bound(frame, id, identity)) return false;
    frame.contentWindow!.postMessage(
      { source: 'bingeapi_player_command', command, ...(value === undefined ? {} : { value }) },
      BINGE_ORIGIN,
    );
    return true;
  }
  function seek(seconds: number) {
    if (
      !Number.isFinite(seconds) ||
      seconds < 0 ||
      state.duration === null ||
      seconds > state.duration ||
      !send('seek', seconds)
    )
      return false;
    clearTimeout(timer);
    state.pendingSeek = seconds;
    state.capabilities.seek = false;
    state.status = 'seek-pending';
    publish();
    timer = setTimeout(() => {
      range = null;
      state.pendingSeek = null;
      state.status = 'seek-unconfirmed';
      publish();
    }, 5000);
    return true;
  }
  function receive(event: Pick<MessageEvent, 'origin' | 'source' | 'data'>) {
    if (
      disposed ||
      !bound(frame, id, identity) ||
      event.origin !== BINGE_ORIGIN ||
      event.source !== frame.contentWindow
    )
      return;
    const parsed = messageSchema.safeParse(event.data);
    if (!parsed.success) return;
    const data = parsed.data;
    if (data.event === 'serverchange' || data.event === 'error') {
      reset();
      if (data.event === 'error') state.status = 'error';
    } else if (data.event === 'duration' || data.event === 'time' || data.event === 'seek') {
      if (data.event === 'duration') {
        if (state.duration !== null && Math.abs(state.duration - data.info) > 1) reset();
        state.duration = data.info;
      } else reportedTime = data.info;
      if (reportedTime !== null && state.duration !== null) {
        if (reportedTime > state.duration) return reset();
        state.time = reportedTime;
        state.capabilities.getCurrentTime = true;
        if (state.pendingSeek === null) state.status = 'connected';
        if (
          data.event === 'seek' &&
          state.pendingSeek !== null &&
          Math.abs(data.info - state.pendingSeek) <= 0.75
        ) {
          clearTimeout(timer);
          state.pendingSeek = null;
          state.capabilities.seek = true;
          state.status = 'connected';
          if (range?.waiting) {
            range.waiting = false;
            send('play');
          }
        }
        if (range && !range.waiting && state.time >= range.end) {
          if (range.loop) {
            range.waiting = true;
            seek(range.start);
          } else {
            range = null;
            send('pause');
          }
        }
      }
    } else {
      if (data.event === 'play') state.capabilities.play = true;
      if (data.event === 'pause') state.capabilities.pause = true;
      if (data.event !== 'play') range = null;
    }
    publish();
  }
  return {
    receive,
    reset,
    cancelReplay: () => {
      range = null;
    },
    play: () => send('play'),
    pause() {
      range = null;
      return send('pause');
    },
    seek(seconds: number) {
      range = null;
      return seek(seconds);
    },
    replay(start: number, end: number, loop = false) {
      if (!Number.isFinite(end) || end <= start || state.duration === null || end > state.duration)
        return false;
      range = { start, end, loop, waiting: true };
      if (seek(start)) return true;
      range = null;
      return false;
    },
    dispose() {
      disposed = true;
      range = null;
      clearTimeout(timer);
    },
  };
}
