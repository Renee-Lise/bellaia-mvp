/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  // Version affichée et comparée à /api/version ; environnement réellement servi (production, preview, local).
  env: {
    NEXT_PUBLIC_VERSION_APP: (process.env.VERCEL_GIT_COMMIT_SHA || "").slice(0, 7) || "locale",
    NEXT_PUBLIC_VERSION_DATE: new Date().toISOString(),
    NEXT_PUBLIC_ENVIRONNEMENT: process.env.VERCEL_ENV || "developpement",
    NEXT_PUBLIC_BRANCHE: process.env.VERCEL_GIT_COMMIT_REF || "",
  },
  typescript: {
    ignoreBuildErrors: true,
  },
  eslint: {
    ignoreDuringBuilds: true,
  },
};

module.exports = nextConfig;
