'use client'

import { AccountSection } from './account-section'

export function SettingsPage() {
    return (
        <div className="mx-auto max-w-5xl space-y-8 px-4 py-6 md:px-8">
            <header className="space-y-1">
                <h1 className="font-display text-3xl tracking-tight text-ink">
                    Settings
                </h1>
                <p className="text-sm text-muted">
                    Manage your account and preferences.
                </p>
            </header>

            <AccountSection />
        </div>
    )
}
