import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import {
  requireUser,
  rateLimit,
  listSubtitleReviews,
  setSubtitleReview,
  viewerCountsBySlug,
} from '@/db/index.mjs';
import { getMovieBySlug } from '@/lib/movies';
import { subtitleAuditEntries, subtitleStatus } from '@/lib/catalog/subtitle-review';

type Review = { slug: string; status: string; note: string | null; updatedAt: string };

async function admin(request: NextRequest) {
  const { user, error } = await requireUser(request.cookies.get('mn_session')?.value);
  if (error) return { response: NextResponse.json({ error }, { status: 401 }) };
  if (!['ADMIN', 'SUPER_ADMIN'].includes(user.roleCode))
    return {
      response: NextResponse.json({ error: { code: 'ADMIN_REQUIRED' } }, { status: 403 }),
    };
  return { user: user as { id: string } };
}

const listQuery = z.object({
  status: z.enum(['ALL', 'VERIFIED', 'NEEDS_REVIEW', 'DRAFT_TRANSLATION']).default('ALL'),
  q: z.string().max(80).default(''),
  offset: z.coerce.number().int().min(0).default(0),
  sort: z.enum(['views', 'title']).default('views'),
});

/** Bundled subtitles with their audit and review status, for the admin panel. */
export async function GET(request: NextRequest) {
  const auth = await admin(request);
  if (auth.response) return auth.response;
  const query = listQuery.safeParse(Object.fromEntries(new URL(request.url).searchParams));
  if (!query.success)
    return NextResponse.json({ error: { code: 'INVALID_QUERY' } }, { status: 400 });
  const reviews = new Map(
    ((await listSubtitleReviews()) as Review[]).map((review) => [review.slug, review]),
  );
  const viewers = (await viewerCountsBySlug().catch(() => new Map())) as Map<string, number>;
  const term = query.data.q.trim().toLowerCase();
  const rows = subtitleAuditEntries().map(([slug, audit]) => {
    const review = reviews.get(slug) ?? null;
    return {
      slug,
      title: getMovieBySlug(slug)?.title ?? slug,
      status: subtitleStatus(slug, review),
      origin: audit.origin,
      coverage: audit.coverage,
      cues: audit.cues,
      source: audit.source,
      issues: audit.issues,
      note: review?.note ?? null,
      reviewedAt: review?.updatedAt ?? null,
      viewers: viewers.get(slug) ?? 0,
    };
  });
  const counts = rows.reduce<Record<string, number>>((all, row) => {
    all[row.status] = (all[row.status] ?? 0) + 1;
    return all;
  }, {});
  // Most-watched first, so reviewers check the subtitles people actually see.
  const filtered = rows
    .filter(
      (row) =>
        (query.data.status === 'ALL' || row.status === query.data.status) &&
        (!term || row.title.toLowerCase().includes(term) || row.slug.includes(term)),
    )
    .sort((a, b) =>
      query.data.sort === 'views'
        ? b.viewers - a.viewers || a.title.localeCompare(b.title)
        : a.title.localeCompare(b.title),
    );
  return NextResponse.json(
    {
      counts,
      total: filtered.length,
      items: filtered.slice(query.data.offset, query.data.offset + 50),
    },
    { headers: { 'Cache-Control': 'private, no-store' } },
  );
}

const reviewBody = z.object({
  slug: z.string().regex(/^[a-z0-9-]{1,160}$/),
  status: z.enum(['VERIFIED', 'NEEDS_REVIEW', 'DRAFT_TRANSLATION']),
  note: z.string().max(500).optional(),
});

/** Record an admin decision. Only bundled subtitles can be reviewed. */
export async function POST(request: NextRequest) {
  const auth = await admin(request);
  if (auth.response) return auth.response;
  if (rateLimit(`subtitle-review:${auth.user.id}`, { max: 120 }).limited)
    return NextResponse.json({ error: { code: 'RATE_LIMITED' } }, { status: 429 });
  const body = reviewBody.safeParse(await request.json().catch(() => null));
  if (!body.success) return NextResponse.json({ error: { code: 'INVALID_BODY' } }, { status: 400 });
  if (!subtitleAuditEntries().some(([slug]) => slug === body.data.slug))
    return NextResponse.json({ error: { code: 'NO_SUBTITLE' } }, { status: 404 });
  await setSubtitleReview({
    ...body.data,
    note: body.data.note?.trim() || null,
    reviewerId: auth.user.id,
  });
  return NextResponse.json({ ok: true });
}
