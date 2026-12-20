import type { MetadataRoute } from 'next';

// Lets phones add VXNTA to the home screen as an app-like shortcut.
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'Vxnta — Кино, цуврал, англи хэл',
    short_name: 'Vxnta',
    description: 'Кино, цуврал хайж, монгол хадмалтай үзэж, англи хэл сур.',
    lang: 'mn',
    start_url: '/',
    scope: '/',
    display: 'standalone',
    orientation: 'any',
    background_color: '#0b0906',
    theme_color: '#0b0906',
    categories: ['entertainment', 'education'],
    icons: [
      { src: '/icon-192.png', sizes: '192x192', type: 'image/png' },
      { src: '/icon-512.png', sizes: '512x512', type: 'image/png' },
      { src: '/icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
    ],
    shortcuts: [
      { name: 'Кино хайх', url: '/movies?focus=search' },
      { name: 'Миний англи хэл', url: '/learning' },
      { name: 'Жагсаалт', url: '/watchlist' },
    ],
  };
}
