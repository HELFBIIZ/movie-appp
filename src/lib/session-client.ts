// One shared /api/auth/me request per page view. Header, watchlist buttons,
// the learning account and the notification bell all ask at mount; without
// this each of them (and both header variants) sent its own request.
export type SessionResponse = { ok: boolean; status: number; data: unknown };

const REUSE_MS = 5_000;
let pending: { at: number; promise: Promise<SessionResponse> } | null = null;

export function invalidateSession() {
  pending = null;
}

if (typeof window !== 'undefined')
  window.addEventListener('vxnta:session-change', invalidateSession);

export function fetchSession(): Promise<SessionResponse> {
  const now = Date.now();
  if (pending && now - pending.at < REUSE_MS) return pending.promise;
  const promise = fetch('/api/auth/me', { cache: 'no-store' })
    .then(async (response) => ({
      ok: response.ok,
      status: response.status,
      data: await response.json().catch(() => null),
    }))
    .catch((error: unknown) => {
      // A network failure is not cached: the next caller retries.
      if (pending?.promise === promise) pending = null;
      throw error;
    });
  pending = { at: now, promise };
  return promise;
}

/** True when the shared session check says nobody is signed in. */
export async function isGuest(): Promise<boolean> {
  try {
    const session = await fetchSession();
    return session.status === 401;
  } catch {
    return false;
  }
}
