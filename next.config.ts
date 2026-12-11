import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Self-hosted in Docker (deploy/): a small server bundle with only the files it needs.
  output: "standalone",
  turbopack: {
    rules: {
      "*.css": { loaders: ["@tailwindcss/turbopack"], as: "*.css" },
    },
  },
};

export default nextConfig;
