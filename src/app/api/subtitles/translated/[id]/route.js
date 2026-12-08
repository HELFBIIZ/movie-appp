import { NextResponse } from 'next/server';
import { getTranslatedSubtitle } from '@/lib/subtitle-store';
import { translatedContent } from '@/db/translation-jobs.mjs';
import { getDb } from '@/db/index.mjs';
import { readCaptionOffset, retimeVtt } from '@/lib/watch/caption-timing';

export async function GET(request, { params }) {
  const { id: pathId } = await params;
  const id = pathId.replace(/\.vtt$/, '');
  if (!/^[a-f0-9-]{36}$/i.test(id)) return new NextResponse('Not found', { status: 404 });
  const offset = readCaptionOffset(request.url);
  if (offset === null) return new NextResponse('Invalid subtitle offset', { status: 400 });
  const entry = getTranslatedSubtitle(id);
  const content = entry?.content ?? (await translatedContent(await getDb(), id));
  if (!content) {
    return new NextResponse('Not found', { status: 404 });
  }

  return new NextResponse(retimeVtt(content, offset), {
    headers: {
      'Content-Type': 'text/vtt; charset=utf-8',
      'Cache-Control': 'no-store',
      'Access-Control-Allow-Origin': '*',
    },
  });
}
