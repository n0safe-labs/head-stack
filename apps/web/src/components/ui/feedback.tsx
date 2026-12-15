import { CircleAlert, LoaderCircle, RefreshCw } from 'lucide-react'

import { Button, cn } from '@head-stack/ui'

import type { ReactNode } from 'react'

export function Spinner({
    className,
    label = 'Loading',
}: {
    className?: string
    label?: string
}) {
    return (
        <LoaderCircle
            role="status"
            aria-label={label}
            className={cn('h-5 w-5 animate-spin text-muted', className)}
        />
    )
}

export interface EmptyStateProps {
    icon?: ReactNode
    title: string
    description?: string
    action?: ReactNode
    className?: string
}

export function EmptyState({
    icon,
    title,
    description,
    action,
    className,
}: EmptyStateProps) {
    return (
        <div
            className={cn(
                'flex flex-col items-center justify-center rounded-card border border-dashed border-line bg-surface/60 px-6 py-10 text-center',
                className
            )}
        >
            {icon && (
                <div className="mb-3 flex h-11 w-11 items-center justify-center rounded-xl bg-paper text-muted">
                    {icon}
                </div>
            )}
            <p className="font-medium text-ink">{title}</p>
            {description && (
                <p className="mt-1 max-w-sm text-sm text-muted">
                    {description}
                </p>
            )}
            {action && <div className="mt-4">{action}</div>}
        </div>
    )
}

export interface ErrorNoteProps {
    message: string
    onRetry?: () => void
    className?: string
}

export function ErrorNote({ message, onRetry, className }: ErrorNoteProps) {
    return (
        <div
            role="alert"
            className={cn(
                'flex flex-wrap items-center justify-between gap-3 rounded-xl border border-danger/20 bg-danger-soft px-4 py-3 text-sm text-danger',
                className
            )}
        >
            <span className="flex min-w-0 items-center gap-2">
                <CircleAlert className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span className="min-w-0">{message}</span>
            </span>
            {onRetry && (
                <Button variant="secondary" size="sm" onClick={onRetry}>
                    <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                    Retry
                </Button>
            )}
        </div>
    )
}
