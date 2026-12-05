/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  productionBrowserSourceMaps: false,
  images: {
    domains: ['images.unsplash.com', 'images.pexels.com', 'raw.githubusercontent.com'],
  },
};

export default nextConfig;
