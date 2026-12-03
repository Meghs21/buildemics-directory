import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // The home folder has its own lockfile; pin the workspace root to this project.
  outputFileTracingRoot: __dirname,
  turbopack: {
    root: __dirname,
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
  experimental: {
    serverActions: {
      // Resumes are sent to the server as files; allow up to ~4MB PDFs.
      bodySizeLimit: "4mb",
    },
  },
};

export default nextConfig;
