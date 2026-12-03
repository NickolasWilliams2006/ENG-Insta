import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Pages read per-user data from SQLite on every request, so we opt out of
  // Cache Components / partial prefetching and render dynamically.
  cacheComponents: false,
  partialPrefetching: false,
  serverExternalPackages: ["better-sqlite3"],
  // The floating dev-tools badge overlaps the mobile tab bar.
  devIndicators: false,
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
