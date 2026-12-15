import path from 'node:path'

import type { NextConfig } from 'next'

const nextConfig: NextConfig = {
    reactStrictMode: true,
    turbopack: {
        // Bun's isolated linker symlinks packages into the global store
        // (~/.bun/install/cache), outside the repo; Turbopack must be allowed
        // to resolve those realpaths.
        root: path.parse(process.cwd()).root,
    },
    transpilePackages: ['@head-stack/api-contracts', '@head-stack/ui'],
}

export default nextConfig
