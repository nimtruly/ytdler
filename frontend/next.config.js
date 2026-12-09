/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  swcMinify: true,
  compress: true,
  poweredByHeader: false,
  experimental: {
    optimizePackageImports: ["lucide-react"],
  },
  async redirects() {
    return [
      {
        source: "/youtube-video-downloader",
        destination: "/video-downloader",
        permanent: true,
      },
      {
        source: "/youtube-to-mp3",
        destination: "/audio-converter",
        permanent: true,
      },
      {
        source: "/youtube-shorts-downloader",
        destination: "/shorts-downloader",
        permanent: true,
      },
      {
        source: "/youtube-clip-trimmer",
        destination: "/clip-trimmer",
        permanent: true,
      },
      {
        source: "/youtube-subtitle-downloader",
        destination: "/subtitle-downloader",
        permanent: true,
      },
      {
        source: "/youtube-thumbnail-downloader",
        destination: "/thumbnail-downloader",
        permanent: true,
      },
      {
        source: "/youtube-batch-downloader",
        destination: "/batch-downloader",
        permanent: true,
      },
    ];
  },
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "X-Frame-Options", value: "SAMEORIGIN" },
          {
            key: "Referrer-Policy",
            value: "strict-origin-when-cross-origin",
          },
          {
            key: "Permissions-Policy",
            value: "camera=(), microphone=(), geolocation=()",
          },
          { key: "X-DNS-Prefetch-Control", value: "on" },
        ],
      },
      {
        source: "/:path(icon\\.svg|apple-icon\\.svg|favicon\\.ico)",
        headers: [
          {
            key: "Cache-Control",
            value: "public, max-age=31536000, immutable",
          },
        ],
      },
      {
        source: "/:path(manifest\\.webmanifest|robots\\.txt|sitemap\\.xml)",
        headers: [
          {
            key: "Cache-Control",
            value: "public, max-age=86400, stale-while-revalidate=604800",
          },
        ],
      },
    ];
  },
};

module.exports = nextConfig;
