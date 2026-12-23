import Link from 'next/link';
import Image from 'next/image';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import { getMovieBySlug } from '@/lib/movies';
import { topRatedByViewers } from '@/db/index.mjs';

// Ratings change often and the query is small: always show the current list.
export const dynamic = 'force-dynamic';
export const metadata = {
  title: 'Үзэгчдийн шилдэг кинонууд | Vxnta',
  description: 'Vxnta-гийн үзэгчдийн хамгийн өндөр үнэлсэн кино, цувралууд.',
};

export default async function TopRatedPage() {
  const ranked = (await topRatedByViewers(60, 2).catch(() => []))
    .map((entry) => ({ ...entry, movie: getMovieBySlug(entry.slug) }))
    .filter((entry) => entry.movie);
  return (
    <main className="min-h-screen bg-white text-slate-900 dark:bg-slate-950 dark:text-white">
      <Header />
      <div className="mx-auto max-w-6xl px-4 py-12">
        <p className="text-sm uppercase tracking-[0.25em] text-[#c9a227]">Үзэгчдийн сонголт</p>
        <h1 className="mt-2 text-3xl font-bold md:text-4xl">Vxnta-гийн шилдэг</h1>
        <p className="mt-3 max-w-2xl text-slate-500 dark:text-slate-400">
          Vxnta-д үзэгчдийн өгсөн одны дунджаар эрэмбэлэв (дор хаяж 2 үнэлгээтэй). Киногоо үнэлэхийн
          тулд киноны хуудасны доод хэсэгт од дарна уу.
        </p>
        {ranked.length ? (
          <ol className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {ranked.map(({ movie, average, votes }, index) => (
              <li key={movie.slug}>
                <Link
                  href={`/movie/${movie.slug}`}
                  className="group block overflow-hidden rounded-2xl border border-slate-200 bg-slate-50 transition-all hover:-translate-y-1 hover:shadow-lg dark:border-slate-800 dark:bg-slate-900"
                >
                  <div className="relative aspect-[2/3] w-full">
                    <Image
                      src={movie.poster}
                      alt={movie.title}
                      fill
                      className="object-cover"
                      sizes="(max-width: 640px) 50vw, 300px"
                    />
                    <span className="absolute left-2 top-2 rounded-full bg-black/75 px-2.5 py-1 text-sm font-bold text-[#e7c779]">
                      #{index + 1}
                    </span>
                  </div>
                  <div className="space-y-1 p-4">
                    <h2 className="text-lg font-semibold group-hover:text-[#8a6d1f] dark:group-hover:text-amber-200">
                      {movie.title}
                    </h2>
                    <p className="text-sm text-slate-500 dark:text-slate-400">
                      <span className="font-semibold text-yellow-500">★ {average}/5</span> · {votes}{' '}
                      үнэлгээ · {movie.year}
                    </p>
                  </div>
                </Link>
              </li>
            ))}
          </ol>
        ) : (
          <div className="mt-8 rounded-2xl border border-dashed border-slate-300 p-8 text-center text-slate-500 dark:border-slate-700">
            Үзэгчдийн үнэлгээ хараахан цөөн байна. Кино үзээд үнэлгээгээ өгөөрэй!
          </div>
        )}
        <p className="mt-10 text-sm">
          <Link href="/movies?category=top-rated" className="text-[#c9a227] underline">
            Олон улсын (TMDB) үнэлгээгээр шилдэг кинонуудыг үзэх →
          </Link>
        </p>
      </div>
      <Footer />
    </main>
  );
}
