'use client'

import { LogOut } from 'lucide-react'
import { useState } from 'react'
import { toast } from 'sonner'

import { Button } from '@head-stack/ui'

import { useAuth } from '@/components/providers/auth-provider'
import { errorMessage } from '@/lib/errors'

function initials(name: string, email: string): string {
    const source = name.trim() || email.trim()
    const [first = '', second = ''] = source.split(/\s+/).filter(Boolean)
    if (!first) return '?'
    if (!second) return first.slice(0, 2).toUpperCase()
    return `${first.slice(0, 1)}${second.slice(0, 1)}`.toUpperCase()
}

export function AccountSection() {
    const { user, signOut } = useAuth()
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

    const userInitials = initials(user?.name ?? '', user?.email ?? '')

    return (
        <section id="account" className="scroll-mt-24 space-y-4">
            <div className="space-y-1">
                <h2 className="font-display text-2xl tracking-tight text-ink">
                    Account
                </h2>
                <p className="text-sm text-muted">Manage your account.</p>
            </div>

            <div className="card flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex min-w-0 items-center gap-4">
                    <span
                        aria-hidden="true"
                        className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-teal-soft text-sm font-semibold text-teal"
                    >
                        {userInitials}
                    </span>
                    <div className="min-w-0">
                        <p className="truncate font-display text-xl tracking-tight text-ink">
                            {user?.name ?? 'Your account'}
                        </p>
                        <p className="truncate text-sm text-muted">
                            {user?.email ?? 'Not signed in'}
                        </p>
                    </div>
                </div>
                <Button
                    variant="secondary"
                    className="shrink-0 self-start sm:self-auto"
                    disabled={signingOut}
                    onClick={() => {
                        void handleSignOut()
                    }}
                >
                    <LogOut className="h-4 w-4" aria-hidden="true" />
                    {signingOut ? 'Signing out…' : 'Sign out'}
                </Button>
            </div>
        </section>
    )
}
