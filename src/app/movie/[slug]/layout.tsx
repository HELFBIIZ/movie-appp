import type { Metadata } from 'next';
import { getMovieBySlug } from '@/lib/movies';
import { movieMetadata } from '@/lib/catalog/seo';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const movie = getMovieBySlug((await params).slug);
  return movie ? movieMetadata(movie) : { title: 'Кино олдсонгүй | Vxnta' };
}

export default function MovieLayout({ children }: { children: React.ReactNode }) {
  return children;
}
