import type { NextConfig } from "next";

const backend = (process.env.API_BASE_URL || process.env.NEXT_PUBLIC_API_BASE_URL || "http://localhost:8080").replace(/\/$/, "");

const nextConfig: NextConfig = {
  reactStrictMode: true,
  async rewrites() {
    return [{ source: "/audio/:file*", destination: backend + "/audio/:file*" }];
  },
};

export default nextConfig;
