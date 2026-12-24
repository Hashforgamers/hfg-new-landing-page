/** @type {import('next').NextConfig} */
const FIREBASE_AUTH_HOST = 'https://hash-ee6fc.firebaseapp.com';

const nextConfig = {
  async rewrites() {
    // Serve Firebase's sign-in helper pages from our own domain. Safari, Firefox
    // and newer Chrome block the cross-site storage that redirect sign-in needs
    // when the handler lives on firebaseapp.com, so on iPhones the redirect
    // fallback would silently come back signed out. With this proxy in place,
    // NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN can point at our own host.
    return [
      { source: '/__/auth/:path*', destination: `${FIREBASE_AUTH_HOST}/__/auth/:path*` },
      { source: '/__/firebase/:path*', destination: `${FIREBASE_AUTH_HOST}/__/firebase/:path*` },
    ];
  },
  async redirects() {
    // The "coming soon" shop page is now the live Hash Marketplace.
    return [
      { source: '/shop', destination: '/marketplace', permanent: true },
      // Cafe tournaments live at /cup/<id>. The Hash app shares /tournaments/<id>?team_id=... and
      // /team/join?event_id=...&team_id=...; these open them in a browser. Temporary (307), because the
      // app may take these paths over once it shows cafe tournaments.
      { source: '/tournaments/:id([0-9a-f]{8}-[0-9a-f-]{27})', destination: '/cup/:id', permanent: false },
      {
        source: '/team/join',
        has: [{ type: 'query', key: 'event_id', value: '(?<event>[0-9a-fA-F-]{36})' }],
        destination: '/cup/:event',
        permanent: false,
      },
    ];
  },
  async headers() {
    // Files in public/ are otherwise re-checked with the CDN on every page view.
    // Names aren't hashed, so a replaced file can take up to a day to show.
    const headers = [{ key: 'Cache-Control', value: 'public, max-age=86400, stale-while-revalidate=604800' }];
    return [
      { source: '/apple-icon.png', headers },
      { source: '/:dir(images|videos)/:path*', headers },
    ];
  },
  images: {
    localPatterns: [
      {
        pathname: '/images/hash-logo.png',
        search: '?v=20260311-0146',
      },
      {
        pathname: '/images/characters.png',
        search: '?v=20260311-0203',
      },
      {
        pathname: '/**',
      },
    ],
  },
};

export default nextConfig;
