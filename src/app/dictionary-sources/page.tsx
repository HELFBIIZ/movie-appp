import Link from 'next/link';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

export const metadata = { title: 'Үгийн тайлбарын эх сурвалж | VXNTA' };

export default function DictionarySourcesPage() {
  return (
    <main className="mx-auto max-w-3xl px-5 py-16 text-slate-200">
      <Link href="/learning" className="text-sm text-amber-200">
        ← Миний үг
      </Link>
      <h1 className="mt-6 text-2xl font-semibold">Үгийн тайлбарын эх сурвалж</h1>
      <p className="mt-5 leading-7">
        Монгол утга: Mongolian WordNet (MonWN). Бүтээгчид: Altangerel Chagnaa, Amarsanaa Ganbold,
        Khuyagbaatar Batsuren, Oyundari Nyamdavaa, Zoljargal Munkhjargal, Erdenebileg Batbaatar. CC
        BY-SA 4.0.
      </p>
      <p className="mt-4 leading-7">
        Англи тайлбар: Princeton WordNet 3.0. Copyright 2006 Princeton University. Бид хоёр толийн
        ижил утгыг холбож, үгийн хувирсан хэлбэрээр хайх боломж нэмсэн. Өгүүлбэрээс хамааран үгийн
        утга өөр байж болно.
      </p>
      <p className="mt-4 leading-7">
        <a href="https://github.com/kbatsuren/monwn" className="text-amber-200 underline">
          MonWN
        </a>
        {' · '}
        <a href="https://wordnet.princeton.edu/" className="text-amber-200 underline">
          WordNet
        </a>
        {' · '}
        <a
          href="https://github.com/HELFBIIZ/movie-appp/tree/vercel-turso/data/learning"
          className="text-amber-200 underline"
        >
          Ашигласан өгөгдөл, өөрчлөлтүүд
        </a>
      </p>
      {['WORDNET-LICENSE.txt', 'MONWN-LICENSE.txt'].map((file) => (
        <details key={file} className="mt-6 rounded-xl border border-white/10 p-4">
          <summary className="cursor-pointer">
            {file === 'WORDNET-LICENSE.txt'
              ? 'WordNet — лиценз, мэдэгдэл'
              : 'MonWN — CC BY-SA 4.0 лиценз'}
          </summary>
          <pre className="mt-4 whitespace-pre-wrap break-words text-xs leading-6" lang="en">
            {readFileSync(join(process.cwd(), 'data/learning', file), 'utf8')}
          </pre>
        </details>
      ))}
    </main>
  );
}
