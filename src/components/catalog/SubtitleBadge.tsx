import { mongolianSubtitleStatus, type MongolianSubtitleStatus } from '@/lib/catalog/subtitles';

const LABEL = { full: 'МН хадмал', partial: 'МН хадмал (хэсэгчлэн)' } as const;

// Poster corner badge, shown only when a Mongolian track is bundled. Pages
// that receive catalog cards pass `status`; older callers pass `slug`.
export default function SubtitleBadge({
  status,
  slug,
  className = '',
}: {
  status?: MongolianSubtitleStatus;
  slug?: string;
  className?: string;
}) {
  const value = status ?? (slug ? mongolianSubtitleStatus(slug) : 'none');
  if (value !== 'full' && value !== 'partial') return null;
  return (
    <span
      className={`pointer-events-none absolute left-1.5 top-1.5 z-10 rounded-md px-1.5 py-0.5 text-[10px] font-bold leading-none shadow ${
        value === 'full' ? 'bg-[#c9a227] text-[#17130b]' : 'bg-black/75 text-amber-100'
      } ${className}`}
    >
      {LABEL[value]}
    </span>
  );
}
