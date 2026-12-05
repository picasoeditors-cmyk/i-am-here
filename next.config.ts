import type { NextConfig } from "next";

/**
 * The whole app runs in the browser (memories live in localStorage), so it is
 * exported as static files and can be hosted anywhere — GitHub Pages included.
 * On GitHub Pages the site lives under /<repo>/, which NEXT_PUBLIC_BASE_PATH sets.
 */
const basePath = process.env.NEXT_PUBLIC_BASE_PATH || undefined;

const nextConfig: NextConfig = {
  output: "export",
  basePath,
  trailingSlash: true,
  images: { unoptimized: true },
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
