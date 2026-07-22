import { fileURLToPath } from "node:url";
import { dirname } from "node:path";

const __dirname = dirname(fileURLToPath(import.meta.url));

/** @type {import('next').NextConfig} */

// On GitHub Pages this is served from https://<user>.github.io/bg-no-chords,
// so every asset must be prefixed with the repo name. Locally (dev / preview)
// we want no prefix. Toggle with the standard Pages env var.
const isGithubPages = process.env.GITHUB_PAGES === "true";
const repo = "bg-no-chords";
const basePath = isGithubPages ? `/${repo}` : "";

const nextConfig = {
  // Produce a fully static site in ./out — no server needed.
  output: "export",
  // Static hosts serve /foo/ -> /foo/index.html; trailing slash keeps links working.
  trailingSlash: true,
  basePath,
  assetPrefix: basePath || undefined,
  images: {
    // next/image optimization needs a server; disable it for static export.
    unoptimized: true,
  },
  // Expose the basePath to the client so we can prefix runtime asset URLs
  // (e.g. audio samples) correctly on GitHub Pages.
  env: {
    NEXT_PUBLIC_BASE_PATH: basePath,
  },
  reactStrictMode: true,
  // Pin the workspace root to this project. Without it, Next 16 walks up to the
  // home directory (where a stray lockfile lives) and mis-detects the root.
  turbopack: {
    root: __dirname,
  },
};

export default nextConfig;
