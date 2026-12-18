import type { NextConfig } from "next";
import path from "path";

/**
 * GitHub Pages project sites need a basePath of `/<repo>`.
 * Set NEXT_PUBLIC_BASE_PATH in CI (see .github/workflows/deploy.yml).
 * Leave empty for local `npm run dev` or a custom domain / username.github.io root repo.
 */
const basePath = process.env.NEXT_PUBLIC_BASE_PATH?.replace(/\/$/, "") || "";

const nextConfig: NextConfig = {
  output: "export",
  trailingSlash: true,
  images: { unoptimized: true },
  basePath: basePath || undefined,
  assetPrefix: basePath || undefined,
  turbopack: {
    root: path.join(__dirname),
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
