import { Geist, Geist_Mono } from 'next/font/google';
import './globals.css';
import { ThemeProvider } from '@/components/ThemeProvider';
import HelpButton from '@/components/HelpButton';
import { ClerkProvider } from '@clerk/nextjs';
import { LearningAccount } from '@/components/learning/LearningAccount';
import LevelCheck from '@/components/learning/LevelCheck';
import { ClerkAvailabilityProvider } from '@/components/ClerkAvailability';
import EntrySplash from '@/components/EntrySplash';
import StudyReminder from '@/components/learning/StudyReminder';
import ServiceWorkerRegister from '@/components/ServiceWorkerRegister';
import MobileTabBar from '@/components/MobileTabBar';
import WatchHistorySync from '@/components/watch/WatchHistorySync';
import { SITE_URL } from '@/lib/site';

const geistSans = Geist({
  variable: '--font-geist-sans',
  subsets: ['latin'],
});

const geistMono = Geist_Mono({
  variable: '--font-geist-mono',
  subsets: ['latin'],
});

// OAuth (Google/Apple) only works once both Clerk keys exist. Guarding here
// means the site keeps running - password login included - if they are absent
// on an environment that has not been configured yet.
const clerkEnabled = Boolean(
  process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY && process.env.CLERK_SECRET_KEY,
);

export const viewport = {
  themeColor: '#0b0906',
};

export const metadata = {
  metadataBase: new URL(SITE_URL),
  appleWebApp: { capable: true, title: 'Vxnta', statusBarStyle: 'black-translucent' },
  icons: { apple: '/apple-touch-icon.png' },
  title: 'Vxnta — Кино, цуврал, трейлер',
  description:
    'Vxnta: олон мянган кино, цувралын мэдээлэл, албан ёсны трейлер, үнэлгээ, өөрийн жагсаалт болон кино үзэж англи хэл сурах SceneChain.',
  openGraph: { type: 'website', locale: 'mn_MN', siteName: 'Vxnta' },
};

export default function RootLayout({ children }) {
  return (
    <html
      lang="mn"
      suppressHydrationWarning
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col pb-16 md:pb-0 bg-[#faf7f1] dark:bg-transparent text-stone-900 dark:text-[#e9e2d3]">
        <EntrySplash />
        <div aria-hidden="true" className="aurora" />
        <ThemeProvider>
          <LearningAccount>
            <ClerkAvailabilityProvider enabled={clerkEnabled}>
              {clerkEnabled ? <ClerkProvider>{children}</ClerkProvider> : children}
            </ClerkAvailabilityProvider>
            <LevelCheck />
          </LearningAccount>
        </ThemeProvider>
        <HelpButton />
        <MobileTabBar />
        <WatchHistorySync />
        <StudyReminder />
        <ServiceWorkerRegister />
      </body>
    </html>
  );
}
