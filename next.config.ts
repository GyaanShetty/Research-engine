import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  images: {
    remotePatterns: [
      { protocol: "https", hostname: "icons.llama.fi" },
      { protocol: "https", hostname: "assets.coingecko.com" },
    ],
  },
  experimental: {
    // Server Actions are stable; keep body limit small for safety.
    serverActions: { bodySizeLimit: "1mb" },
  },
};

export default nextConfig;
