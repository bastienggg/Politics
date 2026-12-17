import type { NextConfig } from "next";

const isDev = process.env.NODE_ENV !== "production";

/**
 * Politique de sécurité du contenu. Next.js injecte des scripts en ligne
 * (hydratation), d'où 'unsafe-inline' pour script-src ; tout le reste est
 * limité au site lui-même et aux images Wikimedia.
 */
const csp = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${isDev ? " 'unsafe-eval'" : ""}`,
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob: https://upload.wikimedia.org",
  "font-src 'self'",
  `connect-src 'self'${isDev ? " ws:" : ""}`,
  "frame-ancestors 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "object-src 'none'",
  ...(isDev ? [] : ["upgrade-insecure-requests"]),
].join("; ");

const securityHeaders = [
  { key: "Content-Security-Policy", value: csp },
  { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains; preload" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), payment=(), usb=()" },
  { key: "Cross-Origin-Opener-Policy", value: "same-origin" },
];

const assetCache = [{ key: "Cache-Control", value: "public, max-age=604800, stale-while-revalidate=86400" }];

const nextConfig: NextConfig = {
  output: "standalone",
  // Les tests E2E tournent dans leur propre dossier, à côté du serveur de dev.
  distDir: process.env.NEXT_DIST_DIR || ".next",
  poweredByHeader: false,
  cacheComponents: true,
  partialPrefetching: true,
  images: {
    remotePatterns: [{ protocol: "https", hostname: "upload.wikimedia.org" }],
    // Les portraits Wikimedia ne changent pas : version optimisée gardée 30 jours.
    minimumCacheTTL: 60 * 60 * 24 * 30,
    // Tailles réellement affichées (mini 62 à 140 px, grande carte jusqu'à 300 px, en 2x et 3x).
    imageSizes: [64, 96, 128, 160, 256, 320, 384],
    deviceSizes: [640, 828, 1080],
  },
  experimental: {
    serverActions: { bodySizeLimit: "200kb" },
  },
  async headers() {
    return [
      { source: "/:path*", headers: securityHeaders },
      // Illustrations et icônes de l'interface : rarement modifiées, gardées une semaine.
      { source: "/ui/:path*", headers: assetCache },
      { source: "/:file(icon-192\\.png|icon-512\\.png|icon-maskable-512\\.png)", headers: assetCache },
      // Le service worker doit toujours être relu, pour que ses mises à jour arrivent.
      { source: "/sw.js", headers: [{ key: "Cache-Control", value: "no-cache, no-store, must-revalidate" }] },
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
