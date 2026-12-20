import { mongolianSubtitleStatus, SUBTITLE_BADGE } from '@/lib/catalog/subtitles';

// Small poster corner badge: shown only when a Mongolian track is bundled.
export default function SubtitleBadge({
  slug,
  className = '',
}: {
  slug: string;
  className?: string;
}) {
  const status = mongolianSubtitleStatus(slug);
  if (status === 'none') return null;
  return (
    <span
      className={`pointer-events-none absolute left-1.5 top-1.5 z-10 rounded-md px-1.5 py-0.5 text-[10px] font-bold leading-none shadow ${
        status === 'full' ? 'bg-[#c9a227] text-[#17130b]' : 'bg-black/75 text-amber-100'
      } ${className}`}
    >
      {SUBTITLE_BADGE[status]}
    </span>
  );
}
