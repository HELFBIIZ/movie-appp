import { createCineSession, emptyCineState, type CineState } from './cinesrc.ts';

type Subscriber = (state: CineState) => void;
type Connection = {
  key: string;
  session: ReturnType<typeof createCineSession>;
  subscribers: Set<Subscriber>;
  snapshot: () => CineState;
  destroy: () => void;
};
const connections = new WeakMap<HTMLIFrameElement, Connection>();
const copy = (state: CineState): CineState => ({
  ...state,
  capabilities: { ...state.capabilities },
});

// Captions, controls and learning share the same observed clock. Opening the
// learning sidebar mid-film must not discard the player's metadata event.
export function connectCineFrame(
  frame: HTMLIFrameElement,
  id: number | string,
  publish: Subscriber,
  identity: { mediaType: 'movie' | 'tv'; season: number; episode: number },
) {
  const key = JSON.stringify([frame.src, String(id), identity]);
  let connection = connections.get(frame);
  if (connection && connection.key !== key) {
    connection.destroy();
    connection = undefined;
  }
  if (!connection) {
    let state = emptyCineState();
    const subscribers = new Set<Subscriber>();
    const session = createCineSession(
      frame,
      id,
      (value) => {
        state = copy(value);
        for (const subscriber of subscribers) subscriber(copy(state));
      },
      identity,
    );
    const onLoad = () => {
      session.reset();
      session.requestClock();
    };
    const created: Connection = {
      key,
      session,
      subscribers,
      snapshot: () => copy(state),
      destroy() {
        session.dispose();
        window.removeEventListener('message', session.receive);
        frame.removeEventListener('load', onLoad);
        if (connections.get(frame) === created) connections.delete(frame);
        for (const subscriber of subscribers) subscriber(emptyCineState());
        subscribers.clear();
      },
    };
    connection = created;
    connections.set(frame, created);
    window.addEventListener('message', session.receive);
    frame.addEventListener('load', onLoad);
    session.requestClock();
  }
  const current = connection;
  current.subscribers.add(publish);
  publish(current.snapshot());
  let disposed = false;
  return {
    seek: current.session.seek,
    play: current.session.play,
    pause: current.session.pause,
    replay: current.session.replay,
    cancelReplay: current.session.cancelReplay,
    setVolume: current.session.setVolume,
    setMuted: current.session.setMuted,
    dispose() {
      if (disposed) return;
      disposed = true;
      current.session.cancelReplay();
      current.subscribers.delete(publish);
      if (!current.subscribers.size) current.destroy();
    },
  };
}
