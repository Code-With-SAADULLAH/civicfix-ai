import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  experimental: {
    agentFeedback: true,
    // Photos are shrunk in the browser first; this leaves room for a 4 MB file plus form fields.
    serverActions: { bodySizeLimit: "4400kb" },
  },
  cacheComponents: true,
  partialPrefetching: true,
  poweredByHeader: false,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
  headers: async () => [
    {
      // Next.js sets its own headers on /_next assets.
      source: "/((?!_next/).*)",
      headers: [
        { key: "X-Content-Type-Options", value: "nosniff" },
        { key: "X-Frame-Options", value: "DENY" },
        // OpenStreetMap's tile servers need to see which site is asking.
        { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
        { key: "Permissions-Policy", value: "geolocation=(self), camera=(self), microphone=()" },
      ],
    },
  ],
};

export default nextConfig;
