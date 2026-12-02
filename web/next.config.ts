import path from 'node:path'
import type { NextConfig } from 'next'

const nextConfig: NextConfig = {
  reactStrictMode: true,
  typedRoutes: true,
  // Docker: a self-contained server (.next/standalone), traced from the
  // workspace root so the hoisted node_modules are included.
  output: 'standalone',
  outputFileTracingRoot: path.join(__dirname, '..'),
}

export default nextConfig
