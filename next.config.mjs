/** @type {import('next').NextConfig} */
const securityHeaders = [
  { key: "Content-Security-Policy", value: "default-src 'self'; script-src 'self' 'unsafe-inline' 'unsafe-eval'; style-src 'self' 'unsafe-inline'; img-src 'self' data: https://res.cloudinary.com https://drive.google.com; font-src 'self' data:; connect-src 'self' https://*.upstash.io; media-src 'self' data:; frame-ancestors 'none';" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
  { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains; preload" },
];

const nextConfig = {
  images: {
    unoptimized: true,
    remotePatterns: [
      {
        protocol: "https",
        hostname: "res.cloudinary.com",
      },
    ],
  },
  async headers() {
    return [
      {
        source: "/(.*)",
        headers: securityHeaders,
      },
    ];
  },
  async redirects(){
    return [
      { source: "/tutor-upload", destination: "/tutor", permanent: true },
    ];
  },
  // Exclude client-only routes from static export
  async exportPathMap(defaultPathMap, { dev, dir, outDir, distDir, buildId }) {
    const paths = await defaultPathMap(dev, dir, outDir, distDir, buildId);
    // Exclude client-only routes from static export
    delete paths['/typing-game'];
    delete paths['/typing-game-dashboard'];
    return paths;
  },
};

export default nextConfig;
