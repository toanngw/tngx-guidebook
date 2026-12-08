import type { NextConfig } from "next";

const securityHeaders = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Referrer-Policy", value: "no-referrer" },
  {
    key: "Permissions-Policy",
    value: "camera=(), microphone=(), geolocation=()",
  },
  {
    key: "Content-Security-Policy",
    value: [
      "frame-ancestors 'none'",
      "object-src 'none'",
      "base-uri 'self'",
      "form-action 'self'",
      "img-src 'self' blob: data:",
    ].join("; "),
  },
];

const nextConfig: NextConfig = {
  // Keep the repository's hand-maintained agent instructions intact.
  agentRules: false,
  devIndicators: false,
  pageExtensions:
    process.env.NODE_ENV === "development"
      ? ["dev.ts", "tsx", "ts", "jsx", "js"]
      : ["tsx", "ts", "jsx", "js"],
  poweredByHeader: false,
  async headers() {
    return [{ source: "/:path*", headers: securityHeaders }];
  },
  experimental: {
    agentUpgrade: false,
    serverActions: { bodySizeLimit: "4mb" },
  },
};

export default nextConfig;
