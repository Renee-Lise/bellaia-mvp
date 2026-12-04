/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  // Version notée avec chaque incident de diagnostic (7 premiers caractères du commit).
  env: { NEXT_PUBLIC_VERSION_APP: (process.env.VERCEL_GIT_COMMIT_SHA || "").slice(0, 7) || "locale" },
  typescript: {
    ignoreBuildErrors: true,
  },
  eslint: {
    ignoreDuringBuilds: true,
  },
};

module.exports = nextConfig;
