'use client'

import {
    Boxes,
    Database,
    FileCode,
    MonitorSmartphone,
    ShieldCheck,
    Waypoints,
} from 'lucide-react'

import { Badge } from '@head-stack/ui'

import { ErrorNote, Spinner } from '@/components/ui/feedback'
import { errorMessage } from '@/lib/errors'
import { useHealth } from '@/lib/queries'

const CAPABILITIES = [
    {
        icon: ShieldCheck,
        title: 'Auth & sessions',
        description: 'Email sign-in, sign-up and session handling.',
    },
    {
        icon: Waypoints,
        title: 'Typed API contracts',
        description: 'Shared oRPC contracts between API and clients.',
    },
    {
        icon: Database,
        title: 'PostgreSQL + migrations',
        description: 'Drizzle schema and checked SQL migrations.',
    },
    {
        icon: MonitorSmartphone,
        title: 'Web + mobile shells',
        description: 'Next.js web app and Expo mobile app.',
    },
    {
        icon: FileCode,
        title: 'Managers & docs',
        description: 'Product guides, conventions and manager flows.',
    },
] as const

export default function HomePage() {
    const health = useHealth()

    return (
        <div className="mx-auto max-w-5xl space-y-8 px-4 py-6 md:px-8">
            <header className="space-y-2">
                <div className="flex flex-wrap items-center gap-2">
                    <h1 className="font-display text-3xl tracking-tight text-ink">
                        Head Stack
                    </h1>
                    <Badge tone="accent">Product base</Badge>
                </div>
                <p className="text-sm text-muted">Your product starts here.</p>
            </header>

            <section className="card space-y-4 p-5">
                <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="space-y-1">
                        <h2 className="font-display text-xl tracking-tight text-ink">
                            API status
                        </h2>
                        <p className="text-sm text-muted">
                            Live response from the API health endpoint.
                        </p>
                    </div>
                    {health.isPending ? (
                        <Spinner label="Checking API health" />
                    ) : health.isError ? (
                        <Badge tone="danger">Unavailable</Badge>
                    ) : (
                        <Badge tone="success">{health.data.status}</Badge>
                    )}
                </div>
                {health.isError && (
                    <ErrorNote
                        message={errorMessage(health.error)}
                        onRetry={() => {
                            void health.refetch()
                        }}
                    />
                )}
            </section>

            <section className="space-y-3">
                <h2 className="font-display text-xl tracking-tight text-ink">
                    Base capabilities
                </h2>
                <ul className="grid gap-3 sm:grid-cols-2">
                    {CAPABILITIES.map((capability) => {
                        const Icon = capability.icon
                        return (
                            <li
                                key={capability.title}
                                className="card flex items-start gap-3 p-4"
                            >
                                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-coral-soft text-coral">
                                    <Icon
                                        className="h-4 w-4"
                                        aria-hidden="true"
                                    />
                                </span>
                                <div className="space-y-0.5">
                                    <p className="font-medium text-ink">
                                        {capability.title}
                                    </p>
                                    <p className="text-sm text-muted">
                                        {capability.description}
                                    </p>
                                </div>
                            </li>
                        )
                    })}
                </ul>
            </section>

            <section className="card space-y-4 p-5">
                <div className="flex items-start gap-3">
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-teal-soft text-teal">
                        <Boxes className="h-4 w-4" aria-hidden="true" />
                    </span>
                    <div className="space-y-1">
                        <h2 className="font-display text-xl tracking-tight text-ink">
                            Next steps
                        </h2>
                        <p className="text-sm text-muted">
                            Read{' '}
                            <code className="rounded bg-paper px-1.5 py-0.5 text-xs">
                                docs/guides/create-product.md
                            </code>
                            , define your domain, then add your first module.
                        </p>
                    </div>
                </div>
            </section>
        </div>
    )
}
