'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import AdminCaptionUpload from '@/components/learning/AdminCaptionUpload';
import AdminSubtitleReview from '@/components/admin/AdminSubtitleReview';

const fmtMnt = (mnt) => `₮${Number(mnt || 0).toLocaleString('mn-MN')}`;
const fmtDate = (iso) =>
  iso
    ? new Date(iso + (iso.includes('T') ? '' : 'Z')).toLocaleString('mn-MN', {
        month: 'numeric',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      })
    : '—';
const STATUS = {
  PENDING: ['Хүлээгдэж буй', 'bg-amber-500/15 text-amber-300'],
  APPROVED: ['Баталсан', 'bg-emerald-500/15 text-emerald-300'],
  SUCCESSFUL: ['Амжилттай', 'bg-emerald-500/15 text-emerald-300'],
  REJECTED: ['Татгалзсан', 'bg-rose-500/15 text-rose-300'],
  FAILED: ['Амжилтгүй', 'bg-rose-500/15 text-rose-300'],
  CANCELLED: ['Цуцалсан', 'bg-slate-500/15 text-slate-300'],
};
const SECTIONS = [
  ['#overview', 'Тойм'],
  ['/admin/payments', 'Төлбөр батлах'],
  ['/admin/users', 'Хэрэглэгчид'],
  ['/admin/movie-requests', 'Киноны хүсэлт'],
  ['#subtitles', 'Хадмал'],
];

function Status({ value }) {
  const [label, tone] = STATUS[value] ?? [value, 'bg-slate-500/15 text-slate-300'];
  return <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${tone}`}>{label}</span>;
}

function Stat({ label, value, hint }) {
  return (
    <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-4">
      <div className="text-xs text-slate-400">{label}</div>
      <div className="mt-1 text-2xl font-bold text-white">{value}</div>
      {hint && <div className="mt-1 text-xs text-slate-500">{hint}</div>}
    </div>
  );
}

function Group({ title, children }) {
  return (
    <section className="mt-8">
      <h2 className="mb-3 text-sm font-semibold uppercase tracking-wider text-[#c9a227]">
        {title}
      </h2>
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">{children}</div>
    </section>
  );
}

function List({ title, empty, children, action }) {
  const items = [children].flat().filter(Boolean);
  return (
    <div className="rounded-2xl border border-slate-800 bg-slate-900/70">
      <div className="flex items-center justify-between border-b border-slate-800 px-4 py-3">
        <h3 className="text-sm font-semibold">{title}</h3>
        {action}
      </div>
      {items.length ? (
        <ul className="divide-y divide-slate-800/70 text-sm">{items}</ul>
      ) : (
        <p className="px-4 py-6 text-center text-sm text-slate-500">{empty}</p>
      )}
    </div>
  );
}

function Row({ left, sub, right }) {
  return (
    <li className="flex items-center justify-between gap-3 px-4 py-2.5">
      <div className="min-w-0">
        <div className="truncate">{left}</div>
        {sub && <div className="truncate text-xs text-slate-500">{sub}</div>}
      </div>
      <div className="shrink-0 text-right">{right}</div>
    </li>
  );
}

// New sign-ups per day for the last 14 days (days without sign-ups shown as 0).
function SignupChart({ rows, now }) {
  const byDay = new Map(rows.map((row) => [row.day, Number(row.c)]));
  const days = Array.from({ length: 14 }, (_, index) => {
    const date = new Date(now - (13 - index) * 86_400_000).toISOString().slice(0, 10);
    return [date, byDay.get(date) ?? 0];
  });
  const max = Math.max(1, ...days.map(([, count]) => count));
  const total = days.reduce((sum, [, count]) => sum + count, 0);
  return (
    <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-4">
      <div className="flex items-baseline justify-between">
        <h3 className="text-sm font-semibold">Шинэ хэрэглэгч · 14 хоног</h3>
        <span className="text-sm text-slate-400">нийт {total}</span>
      </div>
      <div
        className="mt-4 flex h-24 items-end gap-1"
        role="img"
        aria-label={`14 хоногт ${total} шинэ хэрэглэгч`}
      >
        {days.map(([day, count]) => (
          <div
            key={day}
            title={`${day}: ${count}`}
            className="flex-1 rounded-t bg-[#c9a227]/70"
            style={{ height: `${Math.max(4, (count / max) * 100)}%`, opacity: count ? 1 : 0.25 }}
          />
        ))}
      </div>
    </div>
  );
}

export default function AdminPage() {
  const [data, setData] = useState(null);
  const [error, setError] = useState(null);

  useEffect(() => {
    fetch('/api/admin/overview')
      .then(async (res) => {
        if (!res.ok)
          throw Object.assign(
            new Error(
              (await res.json().catch(() => ({ error: { code: `HTTP ${res.status}` } }))).error
                ?.code ?? `HTTP ${res.status}`,
            ),
            { isAuth: res.status === 401 || res.status === 403 },
          );
        return res.json();
      })
      .then((overview) => setData({ ...overview, loadedAt: Date.now() }))
      .catch((e) => setError({ message: e.message, isAuth: e.isAuth }));
  }, []);

  const s = data?.stats;
  const r = data?.recent;
  return (
    <main className="min-h-screen bg-slate-950 text-white page-enter">
      <Header />
      <div className="mx-auto max-w-6xl px-4 py-10">
        <p className="text-sm uppercase tracking-[0.25em] text-[#c9a227]">Админ</p>
        <h1 className="mt-1 text-3xl font-bold md:text-4xl gradient-text">Удирдлагын самбар</h1>
        <nav aria-label="Админы хэсгүүд" className="mt-5 flex flex-wrap gap-2">
          {SECTIONS.map(([href, label]) => (
            <Link
              key={href}
              href={href}
              className="rounded-full border border-slate-700 px-4 py-2 text-sm text-slate-300 transition-colors hover:border-[#c9a227] hover:text-white"
            >
              {label}
            </Link>
          ))}
        </nav>

        {error && (
          <div
            role="alert"
            className="mt-6 rounded-2xl border border-red-700 bg-red-950/40 p-4 text-sm text-red-300"
          >
            {error.isAuth ? (
              <>
                Энэ хуудсыг зөвхөн админ үзнэ.{' '}
                <Link href="/login?next=%2Fadmin" className="underline">
                  Админ эрхээр нэвтрэх
                </Link>
              </>
            ) : (
              <>Мэдээлэл ачаалж чадсангүй ({error.message}). Хуудсаа дахин ачаална уу.</>
            )}
          </div>
        )}

        {!data && !error && (
          <div className="mt-8 grid grid-cols-2 gap-3 md:grid-cols-4" aria-hidden="true">
            {Array.from({ length: 8 }).map((_, i) => (
              <div key={i} className="skeleton h-24 rounded-xl" />
            ))}
          </div>
        )}

        {data && (
          <>
            {/* What needs doing now */}
            <section aria-label="Хийх ажил" className="mt-6 grid gap-3 sm:grid-cols-2">
              <Link
                href="/admin/payments"
                className={`rounded-2xl border p-4 transition-colors ${
                  s.pendingReceipts
                    ? 'border-amber-500/50 bg-amber-500/10 hover:bg-amber-500/15'
                    : 'border-slate-800 bg-slate-900/70'
                }`}
              >
                <div className="text-2xl font-bold">{s.pendingReceipts}</div>
                <div className="text-sm text-slate-300">
                  {s.pendingReceipts
                    ? 'баримт батлахыг хүлээж байна →'
                    : 'Хүлээгдэж буй баримт алга'}
                </div>
              </Link>
              <a
                href="#subtitles"
                className="rounded-2xl border border-slate-800 bg-slate-900/70 p-4 transition-colors hover:border-[#c9a227]/50"
              >
                <div className="text-2xl font-bold">Хадмал шалгах</div>
                <div className="text-sm text-slate-300">
                  Хамгийн их үздэг киноныхоос эхлэн шалгана →
                </div>
              </a>
            </section>

            <div id="overview">
              <Group title="Хэрэглэгчид">
                <Stat label="Нийт хэрэглэгч" value={s.users.toLocaleString('mn-MN')} />
                <Stat label="Идэвхтэй (30 хоног)" value={s.activeUsers30d} hint="кино үзсэн" />
                <Stat label="VIP хэрэглэгч" value={s.vipUsers} />
                <Stat label="Сунгалтын хувь" value={`${s.renewalRate}%`} hint="VIP-ээ сунгасан" />
              </Group>
              <Group title="Орлого">
                <Stat label="Өнөөдөр" value={fmtMnt(s.revenueTodayMnt)} />
                <Stat label="Сүүлийн 30 хоног" value={fmtMnt(s.revenueMonthMnt)} />
                <Stat label="Нийт" value={fmtMnt(s.revenueMnt)} />
                <Stat label="Амжилттай төлбөр" value={s.successfulPayments} />
              </Group>
              <Group title="Контент">
                <Stat label="Кино" value={data.catalog.movies} />
                <Stat label="Солонгос цуврал" value={data.catalog.kdramas} />
                <Stat label="Өрнөдийн цуврал" value={data.catalog.western} />
                <Stat label="Үнэлгээ, сэтгэгдэл" value={s.reviews} />
              </Group>
            </div>

            <div className="mt-8 grid gap-5 lg:grid-cols-2">
              <SignupChart rows={r.signupsByDay ?? []} now={data.loadedAt} />
              <List title="Хамгийн их үзсэн" empty="Үзэлт хараахан алга.">
                {(r.topMovies ?? []).map((m) => (
                  <Row
                    key={m.slug}
                    left={
                      <Link href={`/movie/${m.slug}`} className="hover:underline">
                        {m.title}
                      </Link>
                    }
                    right={<span className="text-slate-300">{m.viewers ?? m.views} үзэгч</span>}
                  />
                ))}
              </List>
              <List
                title="Сүүлийн баримтууд"
                empty="Баримт ирээгүй."
                action={
                  <Link href="/admin/payments" className="text-xs text-[#e7c779] hover:underline">
                    Бүгдийг харах
                  </Link>
                }
              >
                {r.receipts.map((x) => (
                  <Row
                    key={x.txnId}
                    left={`@${x.username} · ${fmtMnt(x.amountMnt)}`}
                    sub={fmtDate(x.createdAt)}
                    right={<Status value={x.status} />}
                  />
                ))}
              </List>
              <List title="Сүүлийн төлбөрүүд" empty="Төлбөр алга.">
                {r.payments.map((p) => (
                  <Row
                    key={p.txnId}
                    left={`${fmtMnt(p.amountMnt)} · ${p.provider}`}
                    sub={`${fmtDate(p.createdAt)} · ${p.txnId.slice(0, 10)}…`}
                    right={<Status value={p.status} />}
                  />
                ))}
              </List>
              <List
                title="Шинэ хэрэглэгчид"
                empty="Хэрэглэгч алга."
                action={
                  <Link href="/admin/users" className="text-xs text-[#e7c779] hover:underline">
                    Бүгдийг харах
                  </Link>
                }
              >
                {r.users.map((u) => (
                  <Row
                    key={u.id}
                    left={`@${u.username}`}
                    sub={u.email}
                    right={<span className="text-xs text-slate-400">{fmtDate(u.createdAt)}</span>}
                  />
                ))}
              </List>
              <List title="Сүүлийн сэтгэгдлүүд" empty="Сэтгэгдэл алга.">
                {(r.reviews ?? []).map((v) => (
                  <Row
                    key={`${v.username}-${v.slug}`}
                    left={
                      <Link href={`/movie/${v.slug}`} className="hover:underline">
                        {v.title ?? v.slug}
                      </Link>
                    }
                    sub={`@${v.username}${v.text ? ` · ${v.text}` : ''}`}
                    right={
                      <span className="text-yellow-400">{'★'.repeat(Math.min(5, v.rating))}</span>
                    }
                  />
                ))}
              </List>
            </div>

            <section id="subtitles" className="mt-12 scroll-mt-24">
              <h2 className="text-2xl font-bold">Хадмал</h2>
              <p className="mt-1 text-sm text-slate-400">
                Шинэ хадмал оруулах, байгаа хадмалын чанарыг шалгаж төлөв тавих.
              </p>
              <AdminSubtitleReview />
              <AdminCaptionUpload />
            </section>
          </>
        )}
      </div>
      <Footer />
    </main>
  );
}
