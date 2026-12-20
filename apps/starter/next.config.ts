import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  transpilePackages: ["@fde/ui"],
  poweredByHeader: false,
  reactStrictMode: true,
};

export default nextConfig;
