import { NextResponse } from 'next/server';
import { z } from 'zod';
import {
  addFavorites,
  getUserBySessionToken,
  listFavorites,
  setFavorite,
  toggleFavorite,
} from '../../../db/index.mjs';
import { getMovieBySlug } from '@/lib/movies';

const COOKIE_NAME = 'mn_session';
const slug = z.string().regex(/^[a-z0-9-]{1,160}$/);
// `saved` sets the state; without it the old toggle behaviour is kept for
// pages still open from an earlier version of the site.
const saveSchema = z.object({ slug, saved: z.boolean().optional() });
const mergeSchema = z.object({ slugs: z.array(slug).max(500) });

async function getUser(request) {
  const token = request.cookies.get(COOKIE_NAME)?.value;
  if (!token) return null;
  return getUserBySessionToken(token);
}

const failed = (where, err) => {
  console.error(`[${where} /api/favorites]`, err?.message || err);
  return NextResponse.json({ error: { code: 'FAVORITES_FAILED' } }, { status: 500 });
};
const noStore = { headers: { 'Cache-Control': 'private, no-store' } };

export async function GET(request) {
  try {
    const user = await getUser(request);
    if (!user) return NextResponse.json({ favorites: [] }, noStore);
    return NextResponse.json({ favorites: await listFavorites(user.id) }, noStore);
  } catch (err) {
    return failed('GET', err);
  }
}

export async function POST(request) {
  try {
    const user = await getUser(request);
    if (!user) return NextResponse.json({ error: { code: 'UNAUTHENTICATED' } }, { status: 401 });
    const parsed = saveSchema.safeParse(await request.json().catch(() => null));
    if (!parsed.success)
      return NextResponse.json({ error: { code: 'INVALID_INPUT' } }, { status: 400 });
    const { slug: movieSlug, saved } = parsed.data;
    if (saved !== false && !getMovieBySlug(movieSlug))
      return NextResponse.json({ error: { code: 'NOT_FOUND' } }, { status: 404 });
    const result =
      saved === undefined
        ? await toggleFavorite(user.id, movieSlug)
        : await setFavorite(user.id, movieSlug, saved);
    if (result.error)
      return NextResponse.json({ error: result.error }, { status: result.error.status ?? 400 });
    return NextResponse.json({ ok: true, favorited: result.favorited });
  } catch (err) {
    return failed('POST', err);
  }
}

/** Moves a guest's on-device list into the account after signing in. */
export async function PUT(request) {
  try {
    const user = await getUser(request);
    if (!user) return NextResponse.json({ error: { code: 'UNAUTHENTICATED' } }, { status: 401 });
    const parsed = mergeSchema.safeParse(await request.json().catch(() => null));
    if (!parsed.success)
      return NextResponse.json({ error: { code: 'INVALID_INPUT' } }, { status: 400 });
    const known = [...new Set(parsed.data.slugs)].filter((s) => getMovieBySlug(s));
    return NextResponse.json({ favorites: await addFavorites(user.id, known) }, noStore);
  } catch (err) {
    return failed('PUT', err);
  }
}
