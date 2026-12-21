import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { ImageResponse } from 'next/og';
import { getMovieBySlug } from '@/lib/movies';
import { mongolianSubtitleStatus } from '@/lib/catalog/subtitles';
import { genreList } from '@/lib/i18n/mn';

// Share card for Facebook / Messenger / Telegram: poster, title and whether the
// title has Mongolian subtitles, in the site's black-and-gold look.
export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';
export const alt = 'Vxnta киноны карт';

const fontFile = path.join(
  process.cwd(),
  'node_modules/next/dist/compiled/@vercel/og/Geist-Regular.ttf',
);

export default async function MovieShareImage({ params }: { params: Promise<{ slug: string }> }) {
  const movie = getMovieBySlug((await params).slug);
  const font = await readFile(fontFile).catch(() => null);
  const subtitles = movie ? mongolianSubtitleStatus(movie.slug) : 'none';
  const badge =
    subtitles === 'full'
      ? 'Монгол хадмалтай'
      : subtitles === 'partial'
        ? 'Монгол хадмал (хэсэгчлэн)'
        : null;
  const facts = movie
    ? [movie.year, genreList(movie.genres, 2), movie.rating ? `Үнэлгээ ${movie.rating}/10` : '']
        .filter(Boolean)
        .join('  ·  ')
    : '';
  const poster = movie?.poster && movie.poster.startsWith('https://') ? movie.poster : null;
  return new ImageResponse(
    <div
      style={{
        width: '100%',
        height: '100%',
        display: 'flex',
        background: 'linear-gradient(135deg, #0b0906 0%, #1d1810 60%, #0b0906 100%)',
        color: '#f5efe0',
        fontFamily: 'Geist',
        padding: 56,
        gap: 56,
      }}
    >
      {poster && (
        // eslint-disable-next-line @next/next/no-img-element -- Rendered to PNG, not a page.
        <img
          src={poster}
          alt=""
          width={346}
          height={518}
          style={{ borderRadius: 24, objectFit: 'cover', border: '2px solid #c9a22755' }}
        />
      )}
      <div style={{ display: 'flex', flexDirection: 'column', flex: 1, justifyContent: 'center' }}>
        <div style={{ fontSize: 30, letterSpacing: 10, color: '#c9a227' }}>VXNTA</div>
        <div
          style={{
            marginTop: 24,
            fontSize: (movie?.title.length ?? 0) > 28 ? 58 : 74,
            lineHeight: 1.05,
            color: '#e7c779',
          }}
        >
          {movie?.title ?? 'Vxnta'}
        </div>
        {facts && <div style={{ marginTop: 22, fontSize: 30, color: '#cbd5e1' }}>{facts}</div>}
        {badge && (
          <div
            style={{
              marginTop: 34,
              display: 'flex',
              alignSelf: 'flex-start',
              padding: '12px 26px',
              borderRadius: 999,
              background: '#c9a227',
              color: '#1a150b',
              fontSize: 30,
            }}
          >
            {badge}
          </div>
        )}
        <div style={{ marginTop: 'auto', fontSize: 26, color: '#94a3b8' }}>
          Кино үзэж, англи хэл сур
        </div>
      </div>
    </div>,
    {
      ...size,
      fonts: font ? [{ name: 'Geist', data: font, style: 'normal', weight: 400 }] : undefined,
    },
  );
}
