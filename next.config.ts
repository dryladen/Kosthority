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
  // ADR 0015: the service worker must never be cached, or a fix to it would not reach installed apps.
  async headers() {
    return [
      {
        source: "/sw.js",
        headers: [
          { key: "Content-Type", value: "application/javascript; charset=utf-8" },
          { key: "Cache-Control", value: "no-cache, no-store, must-revalidate" },
          { key: "Content-Security-Policy", value: "default-src 'self'; script-src 'self'" },
        ],
      },
    ];
  },
};

export default nextConfig;
