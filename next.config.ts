import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Dev only: allow opening the dev server via the LAN IP (HMR is blocked cross-origin otherwise).
  allowedDevOrigins: ["192.168.*.*"],
};

export default nextConfig;
