/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  images: {
    remotePatterns: [],
  },
  webpack: (config, { isServer }) => {
    // Exclude backend folder from Next.js compilation
    config.externals = config.externals || [];
    if (isServer) {
      config.externals.push({
        '@/backend/ml-model/predict-ml': 'commonjs @/backend/ml-model/predict-ml'
      });
    }
    return config;
  },
};

export default nextConfig;
