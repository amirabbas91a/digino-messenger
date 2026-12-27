import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  output: process.env.DIGINO_DOCKER === "1" ? "standalone" : undefined,
  images: {
    unoptimized: true,
  },
  experimental: {
    serverActions: {
      bodySizeLimit: "20mb",
    },
  },
};

export default nextConfig;
