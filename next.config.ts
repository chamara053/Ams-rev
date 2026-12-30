import type { NextConfig } from "next";

// Sent with every response. HSTS belongs on the web server that provides HTTPS: it covers every
// port of the host name, which other CEB systems may share.
const SECURITY_HEADERS = [
  // Other sites may not show AMS inside a frame.
  { key: "X-Frame-Options", value: "SAMEORIGIN" },
  {
    key: "Content-Security-Policy",
    value: "frame-ancestors 'self'; object-src 'none'; base-uri 'self'; form-action 'self'",
  },
  { key: "X-Content-Type-Options", value: "nosniff" },
  // Our own requests must keep the full address: the gateway reads it to name the original page.
  { key: "Referrer-Policy", value: "same-origin" },
];

const nextConfig: NextConfig = {
  /* config options here */
  experimental: {
    agentFeedback: true,
  },
  poweredByHeader: false,
  // Off on purpose: it keeps the last pages hidden in the document, so a report could export the
  // previous page's table and forms would reopen half filled. The original starts each page fresh.
  // (partialPrefetching needs it, so it goes too.)
  cacheComponents: false,
  // The original's server lets browsers keep its fonts, so the icon font is ready the moment a
  // table first measures its columns. With public's default max-age=0 it is still loading then,
  // and the icon columns come out narrower on the first View.
  async headers() {
    return [
      { source: "/:path*", headers: SECURITY_HEADERS },
      {
        source: "/ams/fonts/:file*",
        headers: [{ key: "Cache-Control", value: "public, max-age=604800" }],
      },
    ];
  },
  async redirects() {
    return [
      {
        source: "/",
        destination: "/login",
        permanent: false,
      },
    ];
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
