/** @type {import('next').NextConfig} */
// distDir is set to ".next-build" instead of the default ".next" because:
//  (1) the original .next path was junctioned to AppData earlier in this session
//      and OneDrive is holding handles to the dangling reparse-point so we
//      can't delete it cleanly without restarting OneDrive,
//  (2) avoiding ".next" also reduces OneDrive's sync chatter for build output.
// Once OneDrive releases the junction (or you restart it), you can delete the
// stale .next folder and either keep ".next-build" or revert to defaults.
const nextConfig = {
  reactStrictMode: true,
  distDir: ".next-build",
  poweredByHeader: false,
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Frame-Options", value: "DENY" },
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
        ],
      },
    ];
  },
  experimental: {
    serverActions: { bodySizeLimit: "10mb" },
  },
  // Builds type-check the project (tsc is clean). ESLint is not configured
  // in this repo, so lint is still skipped during builds.
  typescript: { ignoreBuildErrors: false },
  eslint: { ignoreDuringBuilds: true },
};

export default nextConfig;
