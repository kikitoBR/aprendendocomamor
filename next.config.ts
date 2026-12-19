import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Permite abrir o servidor de desenvolvimento pelo celular via Tailscale
  // (IP do PC na tailnet e nomes MagicDNS). Só vale em `next dev`.
  allowedDevOrigins: ["100.119.182.92", "kikito-pc", "*.ts.net"],
};

export default nextConfig;
