import { NextResponse } from 'next/server';
import { getGenerated } from '@/lib/generated-store';
import { readCaptionCache } from '@/db/learning';
import { mongolianTrack } from '@/lib/learning/captions';
import { readCaptionOffset, retimeVtt } from '@/lib/watch/caption-timing';
import { automaticMongolianTiming } from '@/lib/watch/mongolian-timing';

export async function GET(request, { params }) {
  const { slug: pathSlug } = await params;
  const slug = pathSlug.replace(/\.vtt$/, '');
  const offset = readCaptionOffset(request.url);
  if (offset === null) return new NextResponse('Invalid subtitle offset', { status: 400 });
  let entry = getGenerated(slug);
  try {
    const uploaded = await readCaptionCache(`uploaded:${slug}`);
    const cached =
      uploaded?.mongolian && mongolianTrack(uploaded.mongolian)
        ? uploaded
        : await readCaptionCache(slug);
    if (cached?.mongolian && mongolianTrack(cached.mongolian))
      entry = {
        content: cached.mongolian,
        meta: { language: 'mn', partial: cached.partial !== false, sourceDetail: cached.notice },
      };
  } catch {
    /* Existing file subtitles remain available during database outages. */
  }
  if (!entry) {
    return new NextResponse('Not found', { status: 404 });
  }

  const track = mongolianTrack(entry.content);
  if (!track) return new NextResponse('Mongolian subtitles unavailable', { status: 404 });
  const automatic = automaticMongolianTiming(slug, track.content);
  const meta = {
    ...entry.meta,
    cueCount: track.cueCount,
    partial: Boolean(entry.meta.partial || track.partial),
    automaticDelaySeconds: automatic.delay,
  };

  const wantsMeta = new URL(request.url).searchParams.get('meta') === '1';
  if (wantsMeta) {
    return NextResponse.json(meta);
  }

  return new NextResponse(retimeVtt(automatic.content, offset), {
    headers: {
      'Content-Type': 'text/vtt; charset=utf-8',
      'Cache-Control': 'public, max-age=300',
      'Access-Control-Allow-Origin': '*',
      'X-Subtitle-Partial': meta.partial ? 'true' : 'false',
      'X-Subtitle-Automatic-Delay': String(automatic.delay),
    },
  });
}
