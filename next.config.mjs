/** @type {import('next').NextConfig} */
const nextConfig = {
  experimental: {
    serverComponentsExternalPackages: ['neo4j-driver'],
  },
};

export default nextConfig;
