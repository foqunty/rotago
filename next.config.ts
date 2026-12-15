import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  turbopack: {
    rules: { "*.css": { loaders: ["@tailwindcss/turbopack"], as: "*.css" } },
  },
  // iyzipay is CommonJS with dynamic requires; keep it out of the bundle.
  serverExternalPackages: ["iyzipay"],
  // places.json / fares.json are read with fs at request time.
  outputFileTracingIncludes: { "/**": ["./src/data/**/*.json"] },
  async headers() {
    return [{
      source: "/:path*",
      headers: [
        { key: "X-Content-Type-Options", value: "nosniff" },
        { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
        { key: "X-Frame-Options", value: "DENY" },
        { key: "Permissions-Policy", value: "geolocation=(self), camera=(), microphone=()" },
      ],
    }];
  },
};

export default nextConfig;
