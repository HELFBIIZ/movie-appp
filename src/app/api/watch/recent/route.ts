import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import { requireUser, listWatchPositions, forgetWatchPosition } from '@/db/index.mjs';

type Position = {
  slug: string;
  seconds: number;
  season: number | null;
  episode: number | null;
  updatedAt: string;
};

async function signedInUser(request: NextRequest) {
  const { user, error } = await requireUser(request.cookies.get('mn_session')?.value);
  return error ? null : (user as { id: string });
}

/** The signed-in viewer's "continue watching" list, newest first. */
export async function GET(request: NextRequest) {
  const user = await signedInUser(request);
  if (!user) return NextResponse.json({ error: { code: 'UNAUTHORIZED' } }, { status: 401 });
  const rows = (await listWatchPositions(user.id, 12)) as Position[];
  return NextResponse.json(
    {
      items: rows.map((row) => ({
        slug: row.slug,
        seconds: Number(row.seconds) || undefined,
        season: row.season ?? undefined,
        episode: row.episode ?? undefined,
        // SQLite datetime('now') is UTC without a zone marker.
        at: Date.parse(`${row.updatedAt.replace(' ', 'T')}Z`) || 0,
      })),
    },
    { headers: { 'Cache-Control': 'private, no-store' } },
  );
}

const forgetSchema = z.object({ slug: z.string().regex(/^[a-z0-9-]{1,160}$/) });

export async function DELETE(request: NextRequest) {
  const user = await signedInUser(request);
  if (!user) return NextResponse.json({ error: { code: 'UNAUTHORIZED' } }, { status: 401 });
  const parsed = forgetSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success)
    return NextResponse.json({ error: { code: 'INVALID_BODY' } }, { status: 400 });
  await forgetWatchPosition(user.id, parsed.data.slug);
  return NextResponse.json({ ok: true });
}
