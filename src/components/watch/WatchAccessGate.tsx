import Link from 'next/link';
import type { WatchGate } from '@/types/api';
type Props = { showMoviePlayer: boolean; gate: WatchGate; returnTo?: string };
export default function WatchAccessGate({ showMoviePlayer, gate, returnTo = '/learning' }: Props) {
  if (
    showMoviePlayer &&
    gate.status === 'blocked' &&
    (gate.code === 'NETWORK' || gate.statusCode === 429 || (gate.statusCode ?? 0) >= 500)
  )
    return (
      <div
        role="status"
        className="flex aspect-video flex-col items-center justify-center gap-4 rounded-2xl border border-slate-800 bg-slate-900 p-6 text-center"
      >
        <p className="text-slate-300">
          {gate.statusCode === 429
            ? 'Түр хүлээгээд дахин оролдоорой.'
            : 'Холболт тасарлаа. Киноны эрхийг шалгаж чадсангүй.'}
        </p>
        <button
          type="button"
          onClick={() => window.location.reload()}
          className="rounded-xl border border-amber-300/40 px-5 py-2 text-amber-200"
        >
          Дахин оролдох
        </button>
      </div>
    );
  return (
    <>
      {showMoviePlayer && gate.status === 'loading' && (
        <div className="flex aspect-video w-full items-center justify-center rounded-2xl border border-slate-800 bg-slate-900 animate-scale-in">
          <p className="animate-pulse text-slate-400">Эрхийг шалгаж байна…</p>
        </div>
      )}
      {showMoviePlayer && gate.status === 'blocked' && (
        <div className="flex aspect-video w-full flex-col items-center justify-center rounded-2xl border border-slate-800 bg-slate-900 px-6 text-center animate-scale-in">
          <p className="text-2xl">🔒</p>
          <h2 className="mt-2 text-xl font-semibold">
            {gate.statusCode === 401
              ? 'Кино үзэхийн тулд нэвтэрнэ үү'
              : 'Кино үзэхэд VIP эрх хэрэгтэй'}
          </h2>
          <p className="mt-2 max-w-md text-sm text-slate-400">
            {gate.statusCode === 401
              ? 'Үргэлжлүүлэхийн тулд бүртгэлдээ нэвтэрнэ үү.'
              : 'Энэ киног үзэхийн тулд идэвхтэй VIP эрх хэрэгтэй.'}
          </p>
          <div className="mt-5 flex gap-3">
            {gate.statusCode === 401 ? (
              <Link
                href={`/login?next=${encodeURIComponent(returnTo)}`}
                className="rounded-xl bg-gradient-to-r from-[#c9a227] to-[#e7c779] px-5 py-2.5 text-sm font-bold text-[#1a150b] transition-all hover:brightness-110"
              >
                Нэвтрэх
              </Link>
            ) : (
              <Link
                href={`/pricing?returnTo=${encodeURIComponent(returnTo)}`}
                className="rounded-xl bg-gradient-to-r from-[#c9a227] to-[#e7c779] px-5 py-2.5 text-sm font-bold text-[#1a150b] transition-all hover:brightness-110"
              >
                VIP эрх авах
              </Link>
            )}
          </div>
        </div>
      )}
    </>
  );
}
