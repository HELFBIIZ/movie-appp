import { notFound, permanentRedirect } from 'next/navigation';
import { canonicalSlug } from '@/lib/catalog/identity';
import { getMovieBySlug } from '@/lib/movies';
import WatchMovie from './WatchMovie';

export default async function WatchPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  if (canonicalSlug(slug) !== slug) permanentRedirect(`/watch/${canonicalSlug(slug)}`);
  const movie = getMovieBySlug(slug);
  if (!movie) notFound();
  return <WatchMovie key={slug} slug={slug} movie={movie} />;
}
