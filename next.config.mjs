/** @type {import('next').NextConfig} */
const nextConfig = {
  // Reduce dev-time module bloat from barrel packages by rewriting imports to direct paths.
  // framer-motion added so Turbopack only compiles the specific exports used per page.
  experimental: {
    optimizePackageImports: ["lucide-react", "@heroicons/react", "framer-motion"],
  },
  // Tell Turbopack not to bundle these heavy server-only packages — load them via Node require() instead.
  // This cuts compilation time for API routes on first load.
  serverExternalPackages: ["mongodb", "bcryptjs", "nodemailer"],
  // Allow local network access from other devices (e.g. mobile on same Wi-Fi)
  allowedDevOrigins: ["192.168.18.211", "192.168.10.12"],
  compress: true,
  poweredByHeader: false,
  images: {
    formats: ['image/avif', 'image/webp'],
    minimumCacheTTL: 60,
  },
  reactStrictMode: true,
};

export default nextConfig;
