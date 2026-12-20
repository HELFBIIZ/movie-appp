import { movies } from '@/lib/movies';
import { toCard } from '@/lib/catalog/query';
import streamingMap from '@/lib/streaming.json';
import StreamingGuide from './StreamingGuide';

export const metadata = {
  title: 'Хууль ёсоор хаана үзэх вэ | Vxnta',
  description: 'Кинонуудыг Netflix, Disney+, Max зэрэг албан ёсны платформоор нь шүүж үзээрэй.',
};

export default function StreamingPage() {
  const titles = movies.filter((movie) => (streamingMap[movie.slug] || []).length > 0).map(toCard);
  return <StreamingGuide titles={titles} />;
}
