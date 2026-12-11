import path from "node:path";
import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Docker: build a self-contained server in .next/standalone (see apps/web/Dockerfile).
  output: "standalone",
  // npm workspaces hoist dependencies to the repo root, so trace files from there.
  outputFileTracingRoot: path.join(__dirname, "../../"),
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
