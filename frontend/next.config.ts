import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Static HTML/CSS/JS export for standalone desktop distribution
  output: "export",
  images: { unoptimized: true },
  trailingSlash: true,
};

export default nextConfig;
