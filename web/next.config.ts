import type { NextConfig } from "next";

const isDev = process.env.NODE_ENV !== "production";

/**
 * Content-Security-Policy. Next.js injects small inline scripts for hydration, so script-src needs
 * 'unsafe-inline' (a nonce-based policy would force every page to render dynamically).
 * Everything else is locked down: no plugins, no framing by other sites, forms and base URI only to us,
 * network calls only to this site (which includes Vercel Analytics and BotID) and the Sanity APIs.
 */
const csp = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline' https://vercel.live${isDev ? " 'unsafe-eval' https://va.vercel-scripts.com" : ""}`,
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob: https:",
  "font-src 'self' data:",
  `connect-src 'self' https://*.api.sanity.io https://*.apicdn.sanity.io wss://*.api.sanity.io https://vercel.live wss://*.pusher.com${isDev ? " ws: http://localhost:*" : ""}`,
  "frame-src https://vercel.live",
  "media-src 'self' https:",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'self'",
  ...(isDev ? [] : ["upgrade-insecure-requests"]),
].join("; ");

const securityHeaders = [
  { key: "Content-Security-Policy", value: csp },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "SAMEORIGIN" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), payment=()" },
  { key: "Strict-Transport-Security", value: "max-age=31536000; includeSubDomains" },
];

const nextConfig: NextConfig = {
  // Lets a second server (e.g. a staging preview) run next to the main one: NEXT_DIST_DIR=.next-staging
  distDir: process.env.NEXT_DIST_DIR || ".next",
  poweredByHeader: false,
  // Profile photos are resized in the browser to under 4 MB; Vercel itself caps request bodies at 4.5 MB.
  experimental: { serverActions: { bodySizeLimit: "5mb" } },
  // The report PDF is printed by Chromium on the function (features/reports). Its binary is loaded at run time,
  // so it is kept out of the bundle and traced into the route instead.
  serverExternalPackages: ["@sparticuz/chromium", "puppeteer-core"],
  outputFileTracingIncludes: {
    "/api/reports": ["./node_modules/@sparticuz/chromium/bin/**"],
  },
  async headers() {
    return [{ source: "/:path*", headers: securityHeaders }];
  },
  images: {
    remotePatterns: [{ protocol: "https", hostname: "framerusercontent.com" },
      { protocol: "https", hostname: "cdn.sanity.io" },
    ],
  },
  // URLs from the old Google Sites site. They are printed on QR codes and shared elsewhere, so they must
  // keep working. Order matters: exceptions come before the general rules. Do not remove entries.
  async redirects() {
    return [
      { source: "/home", destination: "/", permanent: true },
      { source: "/membership/structure", destination: "/about/organization", permanent: true },
      // Each Great Elephant Migration artwork had its own page; they are now all on the event page.
      { source: "/events/great-elephant-migration/:artwork", destination: "/events/great-elephant-migration", permanent: true },
      { source: "/events/2025-members-exhibit", destination: "/events/unity-in-diversity-2025-members-exhibit", permanent: true },
      { source: "/events/iaaa-online-exhibition-2024", destination: "/events/kala-confluence-of-art-2024-online-exhibition", permanent: true },
      { source: "/member-bios", destination: "/members", permanent: true },
      { source: "/member-bios/members/hetal-anjaria_1", destination: "/members/hetal-anjaria", permanent: true },
      { source: "/member-bios/:group(founding-members|founding-officers|members)/:slug", destination: "/members/:slug", permanent: true },
      { source: "/members/founding-members/:slug", destination: "/members/:slug", permanent: true },
    ];
  },
};

export default nextConfig;
