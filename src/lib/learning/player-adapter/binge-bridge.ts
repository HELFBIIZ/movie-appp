import { createBingeSession, type BingeIdentity } from './binge.ts';
import { emptyCineState, type CineState } from './cinesrc.ts';

type Subscriber = (state: CineState) => void;
type Connection = {
  key: string;
  session: ReturnType<typeof createBingeSession>;
  subscribers: Set<Subscriber>;
  snapshot: () => CineState;
  destroy: () => void;
};
const connections = new WeakMap<HTMLIFrameElement, Connection>();
const copy = (state: CineState): CineState => ({
  ...state,
  capabilities: { ...state.capabilities },
});

// The movie player observes from its first render. Learning can then subscribe
// mid-film without losing Binge's one-time duration event or reloading the movie.
// State is scoped to this exact iframe and never written to browser/DB storage.
export function connectBingeFrame(
  frame: HTMLIFrameElement,
  id: number | string,
  publish: Subscriber,
  identity: BingeIdentity = { mediaType: 'movie', season: 1, episode: 1 },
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
    const session = createBingeSession(
      frame,
      id,
      (value) => {
        state = copy(value);
        for (const subscriber of subscribers) subscriber(copy(state));
      },
      identity,
    );
    let initialLoad = frame.dataset.loadedSrc !== frame.src;
    const onLoad = () => {
      if (initialLoad) {
        initialLoad = false;
        return;
      }
      session.reset();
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
    dispose() {
      if (disposed) return;
      disposed = true;
      current.session.cancelReplay();
      current.subscribers.delete(publish);
      if (!current.subscribers.size) current.destroy();
    },
  };
}
