/** @type {import('next').NextConfig} */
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
  async redirects(){
    return [
      { source: "/tutor-upload", destination: "https://drive.google.com/drive/folders/1LnfiyKLC-vF0r18NYKVZdfyzeFvxSrTm", permanent: false },
    ];
  },
};

export default nextConfig;
