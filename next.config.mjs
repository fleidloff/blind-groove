import { fileURLToPath } from "node:url";
import { dirname } from "node:path";

const __dirname = dirname(fileURLToPath(import.meta.url));

/** @type {import('next').NextConfig} */

// On GitHub Pages a project site is served from https://<user>.github.io/<repo>,
// so every asset must be prefixed with the repo name. Locally (dev / preview) we
// want no prefix. Toggle with the standard Pages env var.
//
// The repo name is read from GitHub Actions' built-in GITHUB_REPOSITORY
// ("owner/repo") so the basePath always matches the actual repo — no hardcoded
// name to get out of sync. REPO_NAME can override it; the fallback is for local
// `GITHUB_PAGES=true` builds outside CI.
const isGithubPages = process.env.GITHUB_PAGES === "true";
const repo =
  process.env.REPO_NAME ||
  process.env.GITHUB_REPOSITORY?.split("/")[1] ||
  "blind-groove";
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
