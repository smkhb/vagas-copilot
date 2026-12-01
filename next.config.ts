import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // O upload do CV passa por uma Server Action (padrão: 1 MB).
  // 4,5 MB é o máximo que a Vercel aceita no corpo de uma requisição.
  experimental: {
    serverActions: { bodySizeLimit: "4.5mb" },
  },
  cacheComponents: true,
  partialPrefetching: true,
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
