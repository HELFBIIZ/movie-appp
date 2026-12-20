import Link from 'next/link';
import Header from '@/components/Header';
import Footer from '@/components/Footer';

export const metadata = { title: 'Хуудас олдсонгүй | Vxnta' };

export default function NotFound() {
  return (
    <main className="min-h-screen bg-slate-950 text-white">
      <Header />
      <section className="mx-auto flex max-w-xl flex-col items-center px-4 py-24 text-center">
        <p className="text-sm uppercase tracking-[0.25em] text-[#c9a227]">404</p>
        <h1 className="mt-3 text-3xl font-black">Хуудас олдсонгүй</h1>
        <p className="mt-3 text-slate-400">
          Энэ хаяг буруу эсвэл кино каталогоос хасагдсан байж магадгүй.
        </p>
        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <Link
            href="/movies?focus=search"
            className="rounded-lg bg-[#c9a227] px-5 py-3 font-semibold text-[#1a150b]"
          >
            Кино хайх
          </Link>
          <Link href="/" className="rounded-lg border border-white/20 px-5 py-3 font-semibold">
            Нүүр хуудас
          </Link>
        </div>
      </section>
      <Footer />
    </main>
  );
}
