import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Keeps Next from guessing the workspace root from the parent folder's package.json.
  outputFileTracingRoot: __dirname,
  turbopack: {
    root: __dirname,
    rules: {
      "*.css": { loaders: ["@tailwindcss/turbopack"], as: "*.css" },
    },
  },
};

export default nextConfig;
