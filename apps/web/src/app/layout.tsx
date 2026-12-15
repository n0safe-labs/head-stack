import { Providers } from '@/components/providers/providers'

import type { Metadata, Viewport } from 'next'
import type { ReactNode } from 'react'

import './globals.css'

export const metadata: Metadata = {
    title: 'Head Stack',
    description: 'Head Stack — a product base with API, web and mobile apps.',
}

export const viewport: Viewport = {
    themeColor: '#f5f1e8',
}

export default function RootLayout({ children }: { children: ReactNode }) {
    return (
        <html lang="en">
            <body className="min-h-screen bg-paper font-sans text-ink antialiased">
                <Providers>{children}</Providers>
            </body>
        </html>
    )
}
