import type { Metadata } from 'next';
import { getMovieBySlug } from '@/lib/movies';
import { movieMetadata } from '@/lib/catalog/seo';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const movie = getMovieBySlug((await params).slug);
  return movie
    ? { ...movieMetadata(movie, 'watch'), robots: { index: false } }
    : { title: 'Кино олдсонгүй | Vxnta' };
}

export default function WatchLayout({ children }: { children: React.ReactNode }) {
  return children;
}
