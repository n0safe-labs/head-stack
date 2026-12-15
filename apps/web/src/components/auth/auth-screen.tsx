'use client'

import { Boxes, Eye, EyeOff, Layers, ShieldCheck } from 'lucide-react'
import { useState, type SubmitEvent } from 'react'

import { Badge, Button } from '@head-stack/ui'

import { useAuth } from '@/components/providers/auth-provider'
import { errorMessage } from '@/lib/errors'

type AuthMode = 'sign-in' | 'sign-up'

const FEATURES = [
    {
        icon: ShieldCheck,
        title: 'Auth & sessions',
        description: 'Email sign-in, sign-up and session management built in.',
    },
    {
        icon: Layers,
        title: 'Typed API contracts',
        description: 'End-to-end types between the API and every client.',
    },
    {
        icon: Boxes,
        title: 'Extensible by design',
        description: 'Clean package boundaries ready for your product.',
    },
]

export function AuthScreen() {
    const { signIn, signUp } = useAuth()
    const [mode, setMode] = useState<AuthMode>('sign-in')
    const [name, setName] = useState('')
    const [email, setEmail] = useState('')
    const [password, setPassword] = useState('')
    const [showPassword, setShowPassword] = useState(false)
    const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({})
    const [error, setError] = useState<string | null>(null)
    const [pending, setPending] = useState(false)

    function switchMode(next: AuthMode) {
        setMode(next)
        setError(null)
        setFieldErrors({})
    }

    function validate(): boolean {
        const errors: Record<string, string> = {}
        if (mode === 'sign-up' && name.trim().length === 0) {
            errors.name = 'Enter your name.'
        }
        if (email.trim().length === 0) {
            errors.email = 'Enter your email address.'
        } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
            errors.email = 'Enter a valid email address.'
        }
        if (password.length === 0) {
            errors.password = 'Enter your password.'
        } else if (mode === 'sign-up' && password.length < 8) {
            errors.password = 'Use at least 8 characters.'
        }
        setFieldErrors(errors)
        return Object.keys(errors).length === 0
    }

    async function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
        event.preventDefault()
        setError(null)
        if (!validate()) return

        setPending(true)
        try {
            if (mode === 'sign-in') {
                await signIn({ email: email.trim(), password })
            } else {
                await signUp({
                    email: email.trim(),
                    password,
                    name: name.trim(),
                })
            }
        } catch (caught) {
            setError(errorMessage(caught))
        } finally {
            setPending(false)
        }
    }

    const title = mode === 'sign-in' ? 'Welcome back' : 'Create your account'
    const subtitle =
        mode === 'sign-in'
            ? 'Sign in to open your Head Stack workspace.'
            : 'Create an account to get started.'

    return (
        <div className="grid min-h-screen bg-paper md:grid-cols-[minmax(0,1.05fr)_minmax(0,1fr)]">
            <section className="relative hidden overflow-hidden bg-ink text-paper md:flex md:flex-col md:justify-between md:p-12 lg:p-16">
                <div
                    aria-hidden="true"
                    className="absolute -right-24 -top-24 h-96 w-96 rounded-full bg-coral/25 blur-3xl"
                />
                <div
                    aria-hidden="true"
                    className="absolute -bottom-32 -left-20 h-80 w-80 rounded-full bg-teal/20 blur-3xl"
                />

                <div className="relative flex items-center gap-3">
                    <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-coral text-white shadow-lg">
                        <Boxes className="h-6 w-6" aria-hidden="true" />
                    </span>
                    <span className="font-display text-2xl tracking-tight">
                        Head Stack
                    </span>
                </div>

                <div className="relative max-w-lg space-y-8">
                    <div className="space-y-4">
                        <Badge tone="accent">Product base</Badge>
                        <h1 className="font-display text-4xl leading-tight tracking-tight lg:text-5xl">
                            Start from a clean base.
                        </h1>
                        <p className="text-base leading-relaxed text-paper/75">
                            A ready-to-build product foundation with auth, typed
                            APIs, web and mobile shells — ready for your domain.
                        </p>
                    </div>

                    <ul className="space-y-5">
                        {FEATURES.map((feature) => {
                            const Icon = feature.icon
                            return (
                                <li
                                    key={feature.title}
                                    className="flex items-start gap-4"
                                >
                                    <span className="mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-paper/10 text-coral-soft ring-1 ring-paper/15">
                                        <Icon
                                            className="h-5 w-5"
                                            aria-hidden="true"
                                        />
                                    </span>
                                    <div>
                                        <p className="font-medium text-paper">
                                            {feature.title}
                                        </p>
                                        <p className="text-sm leading-relaxed text-paper/65">
                                            {feature.description}
                                        </p>
                                    </div>
                                </li>
                            )
                        })}
                    </ul>
                </div>

                <p className="relative text-xs text-paper/45">
                    Head Stack gives you a clean, extensible starting point.
                </p>
            </section>

            <section className="flex items-center justify-center px-5 py-10 sm:px-8">
                <div className="w-full max-w-md">
                    <div className="mb-8 flex items-center gap-3 md:hidden">
                        <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-coral text-white shadow-sm">
                            <Boxes className="h-5 w-5" aria-hidden="true" />
                        </span>
                        <span className="font-display text-xl tracking-tight">
                            Head Stack
                        </span>
                    </div>

                    <div className="card p-6 sm:p-8">
                        <div className="mb-6 grid grid-cols-2 gap-1 rounded-xl bg-paper p-1">
                            <button
                                type="button"
                                onClick={() => {
                                    switchMode('sign-in')
                                }}
                                aria-pressed={mode === 'sign-in'}
                                className={
                                    mode === 'sign-in'
                                        ? 'rounded-lg bg-surface px-3 py-2 text-sm font-medium text-ink shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-coral'
                                        : 'rounded-lg px-3 py-2 text-sm font-medium text-muted transition-colors hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-coral'
                                }
                            >
                                Sign in
                            </button>
                            <button
                                type="button"
                                onClick={() => {
                                    switchMode('sign-up')
                                }}
                                aria-pressed={mode === 'sign-up'}
                                className={
                                    mode === 'sign-up'
                                        ? 'rounded-lg bg-surface px-3 py-2 text-sm font-medium text-ink shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-coral'
                                        : 'rounded-lg px-3 py-2 text-sm font-medium text-muted transition-colors hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-coral'
                                }
                            >
                                Create account
                            </button>
                        </div>

                        <div className="mb-6">
                            <h2 className="font-display text-2xl tracking-tight text-ink">
                                {title}
                            </h2>
                            <p className="mt-1 text-sm text-muted">
                                {subtitle}
                            </p>
                        </div>

                        {error && (
                            <div
                                role="alert"
                                className="mb-5 rounded-xl border border-danger/20 bg-danger-soft px-3.5 py-2.5 text-sm text-danger"
                            >
                                {error}
                            </div>
                        )}

                        <form
                            onSubmit={(event) => {
                                void handleSubmit(event)
                            }}
                            noValidate
                            className="space-y-4"
                        >
                            {mode === 'sign-up' && (
                                <div className="space-y-1.5">
                                    <label
                                        htmlFor="auth-name"
                                        className="block text-sm font-medium text-ink"
                                    >
                                        Name
                                    </label>
                                    <input
                                        id="auth-name"
                                        name="name"
                                        type="text"
                                        autoComplete="name"
                                        value={name}
                                        onChange={(event) => {
                                            setName(event.target.value)
                                        }}
                                        aria-invalid={Boolean(fieldErrors.name)}
                                        aria-describedby={
                                            fieldErrors.name
                                                ? 'auth-name-error'
                                                : undefined
                                        }
                                        className="h-11 w-full rounded-xl border border-line bg-surface px-3.5 text-sm text-ink placeholder:text-muted/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-coral"
                                        placeholder="Ada Lovelace"
                                    />
                                    {fieldErrors.name && (
                                        <p
                                            id="auth-name-error"
                                            className="text-xs text-danger"
                                        >
                                            {fieldErrors.name}
                                        </p>
                                    )}
                                </div>
                            )}

                            <div className="space-y-1.5">
                                <label
                                    htmlFor="auth-email"
                                    className="block text-sm font-medium text-ink"
                                >
                                    Email
                                </label>
                                <input
                                    id="auth-email"
                                    name="email"
                                    type="email"
                                    autoComplete="email"
                                    value={email}
                                    onChange={(event) => {
                                        setEmail(event.target.value)
                                    }}
                                    aria-invalid={Boolean(fieldErrors.email)}
                                    aria-describedby={
                                        fieldErrors.email
                                            ? 'auth-email-error'
                                            : undefined
                                    }
                                    className="h-11 w-full rounded-xl border border-line bg-surface px-3.5 text-sm text-ink placeholder:text-muted/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-coral"
                                    placeholder="you@example.com"
                                />
                                {fieldErrors.email && (
                                    <p
                                        id="auth-email-error"
                                        className="text-xs text-danger"
                                    >
                                        {fieldErrors.email}
                                    </p>
                                )}
                            </div>

                            <div className="space-y-1.5">
                                <label
                                    htmlFor="auth-password"
                                    className="block text-sm font-medium text-ink"
                                >
                                    Password
                                </label>
                                <div className="relative">
                                    <input
                                        id="auth-password"
                                        name="password"
                                        type={
                                            showPassword ? 'text' : 'password'
                                        }
                                        autoComplete={
                                            mode === 'sign-in'
                                                ? 'current-password'
                                                : 'new-password'
                                        }
                                        value={password}
                                        onChange={(event) => {
                                            setPassword(event.target.value)
                                        }}
                                        aria-invalid={Boolean(
                                            fieldErrors.password
                                        )}
                                        aria-describedby={
                                            fieldErrors.password
                                                ? 'auth-password-error'
                                                : undefined
                                        }
                                        className="h-11 w-full rounded-xl border border-line bg-surface px-3.5 pr-11 text-sm text-ink placeholder:text-muted/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-coral"
                                        placeholder="••••••••"
                                    />
                                    <button
                                        type="button"
                                        onClick={() => {
                                            setShowPassword((value) => !value)
                                        }}
                                        aria-label={
                                            showPassword
                                                ? 'Hide password'
                                                : 'Show password'
                                        }
                                        className="absolute inset-y-0 right-0 flex w-11 items-center justify-center rounded-r-xl text-muted hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-coral"
                                    >
                                        {showPassword ? (
                                            <EyeOff
                                                className="h-4 w-4"
                                                aria-hidden="true"
                                            />
                                        ) : (
                                            <Eye
                                                className="h-4 w-4"
                                                aria-hidden="true"
                                            />
                                        )}
                                    </button>
                                </div>
                                {fieldErrors.password && (
                                    <p
                                        id="auth-password-error"
                                        className="text-xs text-danger"
                                    >
                                        {fieldErrors.password}
                                    </p>
                                )}
                            </div>

                            <Button
                                type="submit"
                                disabled={pending}
                                className="mt-2 h-11 w-full"
                            >
                                {pending
                                    ? mode === 'sign-in'
                                        ? 'Signing in…'
                                        : 'Creating account…'
                                    : mode === 'sign-in'
                                      ? 'Sign in'
                                      : 'Create account'}
                            </Button>
                        </form>
                    </div>
                </div>
            </section>
        </div>
    )
}
