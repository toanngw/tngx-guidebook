import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Keep the repository's hand-maintained agent instructions intact.
  agentRules: false,
  devIndicators: false,
  experimental: {
    agentUpgrade: false,
    serverActions: { bodySizeLimit: "4mb" },
  },
};

export default nextConfig;
