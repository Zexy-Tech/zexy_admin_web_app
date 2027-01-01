import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  poweredByHeader: false,
  headers: async () => [{
    source: "/:path*",
    headers: [
      { key: "X-Content-Type-Options", value: "nosniff" },
      { key: "X-Frame-Options", value: "DENY" },
      { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
    ],
  }],
  // Dev only: allow opening the dev server via the LAN IP (HMR is blocked cross-origin otherwise).
  allowedDevOrigins: ["192.168.*.*"],
};

export default nextConfig;
