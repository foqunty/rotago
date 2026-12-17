import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  turbopack: {
    rules: { "*.css": { loaders: ["@tailwindcss/turbopack"], as: "*.css" } },
  },
  // iyzipay is CommonJS with dynamic requires; keep it out of the bundle.
  serverExternalPackages: ["iyzipay"],
  // Dev only: lets a second test browser profile use 127.0.0.1 (its own cookies, so its own plan quota).
  allowedDevOrigins: ["127.0.0.1"],
  // Hide the dev-only "N" badge; it covers the bottom menu on phones.
  devIndicators: false,
  // places.json / fares.json are read with fs at request time.
  // iyzipay loads its resources with dynamic require(), which the tracer can't see: ship the whole package (502 on Vercel otherwise).
  outputFileTracingIncludes: { "/**": ["./src/data/**/*.json", "./node_modules/iyzipay/**/*"] },
  async headers() {
    return [{
      source: "/:path*",
      headers: [
        { key: "X-Content-Type-Options", value: "nosniff" },
        { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains" },
        // Only directives that can't break Next's inline scripts, iyzico or the map; a script-src policy needs nonces first.
        { key: "Content-Security-Policy", value: "frame-ancestors 'none'; object-src 'none'; base-uri 'self'" },
        { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
        { key: "X-Frame-Options", value: "DENY" },
        { key: "Permissions-Policy", value: "geolocation=(self), camera=(), microphone=()" },
      ],
    }];
  },
};

export default nextConfig;
