import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  experimental: {
    turbopackPluginRuntimeStrategy: "workerThreads",
  },
  // ADR 0001: no marketing landing page. The proxy sends signed-out visitors on to /sign-in.
  async redirects() {
    return [
      {
        source: "/",
        destination: "/beranda",
        permanent: false,
      },
    ];
  },
};

export default nextConfig;
