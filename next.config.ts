import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  experimental: {
    // Las fotos se comprimen en el navegador (~300 KB c/u); 10 MB deja margen para varias por envío
    serverActions: { bodySizeLimit: "10mb" },
  },
};

export default nextConfig;
