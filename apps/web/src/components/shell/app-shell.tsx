'use client'

import { Boxes, House, LogOut, Settings } from 'lucide-react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useState, type ReactNode } from 'react'
import { toast } from 'sonner'

import { AuthScreen } from '@/components/auth/auth-screen'
import { useAuth } from '@/components/providers/auth-provider'
import { errorMessage } from '@/lib/errors'

interface NavItem {
    href: string
    label: string
    icon: typeof House
}

const NAV_ITEMS: NavItem[] = [
    { href: '/', label: 'Home', icon: House },
    { href: '/settings', label: 'Settings', icon: Settings },
]

function isActivePath(pathname: string, href: string): boolean {
    if (href === '/') return pathname === '/'
    return pathname === href || pathname.startsWith(`${href}/`)
}

function initials(name: string, email: string): string {
    const source = name.trim() || email.trim()
    const [first = '', second = ''] = source.split(/\s+/).filter(Boolean)
    if (!first) return '?'
    if (!second) return first.slice(0, 2).toUpperCase()
    return `${first.slice(0, 1)}${second.slice(0, 1)}`.toUpperCase()
}

export function AppShell({ children }: { children: ReactNode }) {
    const { user, loading, signOut } = useAuth()
    const pathname = usePathname()
    const [signingOut, setSigningOut] = useState(false)

    async function handleSignOut() {
        setSigningOut(true)
        try {
            await signOut()
        } catch (caught) {
            toast.error(errorMessage(caught))
        } finally {
            setSigningOut(false)
        }
    }

    if (loading) {
        return (
            <div className="flex min-h-screen flex-col items-center justify-center gap-4 bg-paper">
                <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-coral text-white shadow-soft">
                    <Boxes className="h-7 w-7" aria-hidden="true" />
                </span>
                <div className="flex items-center gap-2 text-sm text-muted">
                    <span
                        aria-hidden="true"
                        className="h-4 w-4 animate-spin rounded-full border-2 border-line border-t-coral"
                    />
                    Loading Head Stack…
                </div>
            </div>
        )
    }

    if (!user) {
        return <AuthScreen />
    }

    const userInitials = initials(user.name, user.email)

    return (
        <div className="min-h-screen bg-paper md:flex">
            <aside className="sticky top-0 hidden h-screen w-60 shrink-0 flex-col border-r border-line bg-surface/90 backdrop-blur md:flex">
                <div className="flex items-center gap-3 px-5 py-5">
                    <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-coral text-white shadow-sm">
                        <Boxes className="h-5 w-5" aria-hidden="true" />
                    </span>
                    <span className="font-display text-xl tracking-tight text-ink">
                        Head Stack
                    </span>
                </div>

                <nav
                    aria-label="Main navigation"
                    className="flex-1 space-y-1 px-3 py-2"
                >
                    {NAV_ITEMS.map((item) => {
                        const active = isActivePath(pathname, item.href)
                        const Icon = item.icon
                        return (
                            <Link
                                key={item.href}
                                href={item.href}
                                aria-current={active ? 'page' : undefined}
                                className={
                                    active
                                        ? 'flex items-center gap-3 rounded-xl bg-coral-soft px-3 py-2.5 text-sm font-medium text-coral focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-coral'
                                        : 'flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-muted transition-colors hover:bg-paper hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-coral'
                                }
                            >
                                <Icon
                                    className="h-4 w-4 shrink-0"
                                    aria-hidden="true"
                                />
                                {item.label}
                            </Link>
                        )
                    })}
                </nav>

                <div className="border-t border-line p-3">
                    <div className="flex items-center gap-3 rounded-xl px-2 py-2">
                        <span
                            aria-hidden="true"
                            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-teal-soft text-xs font-semibold text-teal"
                        >
                            {userInitials}
                        </span>
                        <div className="min-w-0 flex-1">
                            <p className="truncate text-sm font-medium text-ink">
                                {user.name}
                            </p>
                            <p className="truncate text-xs text-muted">
                                {user.email}
                            </p>
                        </div>
                        <button
                            type="button"
                            onClick={() => {
                                void handleSignOut()
                            }}
                            disabled={signingOut}
                            aria-label="Sign out"
                            title="Sign out"
                            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-muted transition-colors hover:bg-paper hover:text-danger focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-coral disabled:opacity-50"
                        >
                            <LogOut className="h-4 w-4" aria-hidden="true" />
                        </button>
                    </div>
                </div>
            </aside>

            <div className="flex min-w-0 flex-1 flex-col">
                <header className="sticky top-0 z-30 flex items-center justify-between border-b border-line bg-surface/90 px-4 py-3 backdrop-blur md:hidden">
                    <div className="flex items-center gap-2.5">
                        <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-coral text-white">
                            <Boxes className="h-4 w-4" aria-hidden="true" />
                        </span>
                        <span className="font-display text-lg tracking-tight text-ink">
                            Head Stack
                        </span>
                    </div>
                    <span
                        aria-hidden="true"
                        className="flex h-8 w-8 items-center justify-center rounded-full bg-teal-soft text-xs font-semibold text-teal"
                    >
                        {userInitials}
                    </span>
                </header>

                <main className="min-w-0 flex-1 pb-20 md:pb-0">{children}</main>
            </div>

            <nav
                aria-label="Main navigation"
                className="fixed inset-x-0 bottom-0 z-30 grid grid-cols-2 border-t border-line bg-surface/95 pb-[env(safe-area-inset-bottom)] backdrop-blur md:hidden"
            >
                {NAV_ITEMS.map((item) => {
                    const active = isActivePath(pathname, item.href)
                    const Icon = item.icon
                    return (
                        <Link
                            key={item.href}
                            href={item.href}
                            aria-current={active ? 'page' : undefined}
                            className={
                                active
                                    ? 'flex flex-col items-center gap-0.5 py-2.5 text-xs font-medium text-coral focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-coral'
                                    : 'flex flex-col items-center gap-0.5 py-2.5 text-xs font-medium text-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-coral'
                            }
                        >
                            <Icon className="h-5 w-5" aria-hidden="true" />
                            {item.label}
                        </Link>
                    )
                })}
            </nav>
        </div>
    )
}
