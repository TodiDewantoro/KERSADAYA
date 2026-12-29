import type { NextConfig } from "next";

import { TRUSTED } from "./src/lib/guard";

// Browser-side safety net: even if something slipped through, no foreign script runs and photos come only from the partners.
// Inline scripts are Next.js's own. /embed may be framed by any site (host not decided); every other page may not.
const img = TRUSTED.flatMap((h) => [`https://${h}`, `https://*.${h}`]).join(" ");
const csp = (frame: string) =>
  [
    "default-src 'self'", `script-src 'self' 'unsafe-inline'${process.env.NODE_ENV === "development" ? " 'unsafe-eval'" : ""}`, "style-src 'self' 'unsafe-inline'",
    `img-src 'self' data: ${img}`, "font-src 'self'", "connect-src 'self'", "object-src 'none'", "base-uri 'self'",
    "form-action 'self' https://accounts.google.com", `frame-ancestors ${frame}`,
  ].join("; ");
const common = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
  { key: "Strict-Transport-Security", value: "max-age=31536000" },
];

const nextConfig: NextConfig = {
  // Self-hosted in Docker (deploy/): a small server bundle with only the files it needs.
  output: "standalone",
  poweredByHeader: false,
  headers: async () => [
    { source: "/((?!embed).*)", headers: [...common, { key: "Content-Security-Policy", value: csp("'self'") }] },
    { source: "/embed", headers: [...common, { key: "Content-Security-Policy", value: csp("*") }] },
  ],
  turbopack: {
    rules: {
      "*.css": { loaders: ["@tailwindcss/turbopack"], as: "*.css" },
    },
  },
};

export default nextConfig;
