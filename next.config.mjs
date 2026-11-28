/** @type {import('next').NextConfig} */
const nextConfig = {
  /* configures Tailwind CSS globally */
  experimental: {
    mdxRsDefault: true,
    turboPack: true,
  },
  // Enable Image Optimization
  images: {
    domains: ['localhost', '127.0.0.1'],
    formats: ['image/webp', 'image/avif'],
    deviceSizes: [640, 768, 1024, 1200, 1536, 1920],
    imageSizes: [16, 32, 48, 64, 96, 128, 256, 384, 512],
  },
  // Powered by header disabled
  poweredByHeader: false,
  // compress HTML output
  compress: true,
  // Generate sitemap
  // eslint-disable-next-line @typescript-eslint/ban-ts-comment
  // @ts-expect-error
  output: 'export',
  // trailingSlash: true,
};

export default nextConfig;