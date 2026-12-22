import NextLink from 'next/link';

// next/link, but without preloading every link that scrolls into view. Each preload is a
// billed Vercel CDN request, and the footer alone has about 20 links on every page.
// Pass prefetch on a single link to opt back in.
export default function SiteLink({ prefetch = false, ...props }) {
  return <NextLink prefetch={prefetch} {...props} />;
}
