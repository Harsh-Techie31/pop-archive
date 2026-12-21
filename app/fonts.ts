import localFont from 'next/font/local';

export const figtree = localFont({
  variable: '--font-figtree',
  display: 'swap',
  src: [
    { path: './fonts/figtree_regular.woff2', weight: '400', style: 'normal' },
    { path: './fonts/figtree_medium.woff2', weight: '500', style: 'normal' },
    { path: './fonts/figtree_semibold.woff2', weight: '600', style: 'normal' },
    { path: './fonts/figtree_bold.woff2', weight: '700', style: 'normal' },
  ],
});

export const awesomeSerif = localFont({
  variable: '--font-serif',
  display: 'block',
  src: [{ path: './fonts/awesome-serif-italic-bold-extratall.woff2', weight: '700', style: 'italic' }],
});
