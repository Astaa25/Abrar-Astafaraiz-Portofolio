import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  images: {
    remotePatterns: [
      {
        protocol: 'https',
        hostname: '**.supabase.co',
      },
    ],
  },
  devIndicators: false,
  cacheComponents: true,
  partialPrefetching: true,
  allowedDevOrigins: [
    '10.136.54.52',
    '192.168.137.1',
    'localhost',
    '127.0.0.1',
  ],
  experimental: {
    agentUpgrade: 'security',
    authInterrupts: true,
    ...(process.platform === 'win32'
      ? { turbopackPluginRuntimeStrategy: 'forceWorkerThreads' as const }
      : {}),
    instantInsights: {
      validationLevel: 'manual-warning',
    },
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
