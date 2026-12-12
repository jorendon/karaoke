import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "i.ytimg.com",
      },
      {
        protocol: "https",
        hostname: "img.youtube.com",
      },
      {
        protocol: "https",
        hostname: "i9.ytimg.com",
      },
    ],
  },
  async headers() {
    return [
      {
        // Playlist HLS nativo para iOS Safari / Chrome iOS (sin depender de Range 206)
        source: "/landing-video/index.m3u8",
        headers: [
          {
            key: "Content-Type",
            value: "application/vnd.apple.mpegurl",
          },
          {
            key: "Cache-Control",
            value: "public, max-age=3600, stale-while-revalidate=86400",
          },
        ],
      },
      {
        // Segmentos MPEG-TS del HLS (peticiones GET 200 limpias e inmutables)
        source: "/landing-video/:segment(.*\\.ts)",
        headers: [
          {
            key: "Content-Type",
            value: "video/mp2t",
          },
          {
            key: "Cache-Control",
            value: "public, max-age=31536000, immutable",
          },
        ],
      },
      {
        // Solo Cache-Control: Vercel ya envía Content-Type y un único Accept-Ranges: bytes
        source: "/landing-video-ios.mp4",
        headers: [
          {
            key: "Cache-Control",
            value: "public, max-age=31536000, immutable",
          },
        ],
      },
      {
        source: "/:file(landing-poster\\.jpg|landing-subs-es\\.vtt|landing-subs-en\\.vtt)",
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

export default nextConfig;
