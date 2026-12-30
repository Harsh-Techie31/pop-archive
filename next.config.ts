import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  reactStrictMode: true,
  /* Files in public/ are served "max-age=0" by default, so the browser asked
     about every picture again on every visit before drawing it. An hour covers
     a visit; for a day after that the saved copy is used while a fresh one is
     fetched. The names carry no hash, so a file swapped under the same name
     can take that long to reach someone who already has the old one. */
  async headers() {
    return [
      {
        source: '/assets/:path*',
        headers: [{ key: 'Cache-Control', value: 'public, max-age=3600, stale-while-revalidate=86400' }],
      },
    ];
  },
};

export default nextConfig;
