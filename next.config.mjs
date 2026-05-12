/** @type {import('next').NextConfig} */
const nextConfig = {
  serverExternalPackages: [
    '@mastra/core',
    '@mastra/memory',
    '@mastra/libsql',
    '@mastra/duckdb',
    '@mastra/observability',
    '@mastra/editor',
    '@mastra/loggers',
    '@libsql/client',
  ],
};

export default nextConfig;
