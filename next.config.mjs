/** @type {import('next').NextConfig}*/
const nextConfig = {
  output: 'standalone', // <-- Requerido: Crea el servidor autónomo para el contenedor Docker.
  typescript: {
    ignoreBuildErrors: false,
  },
  images: {
    unoptimized: true,
  },
}

export default nextConfig