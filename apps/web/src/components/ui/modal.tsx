'use client'

import { X } from 'lucide-react'
import { useId, type ReactNode } from 'react'

import { cn } from '@head-stack/ui'

import { useDialog } from './use-dialog'

export interface ModalProps {
    open: boolean
    onClose: () => void
    title: string
    description?: string
    children: ReactNode
    footer?: ReactNode
    size?: 'sm' | 'md' | 'lg' | 'xl'
    className?: string
}

const SIZE_CLASSES: Record<NonNullable<ModalProps['size']>, string> = {
    sm: 'max-w-md',
    md: 'max-w-lg',
    lg: 'max-w-2xl',
    xl: 'max-w-4xl',
}

export function Modal({
    open,
    onClose,
    title,
    description,
    children,
    footer,
    size = 'md',
    className,
}: ModalProps) {
    const dialogRef = useDialog(open, onClose)
    const titleId = useId()
    const descriptionId = useId()

    if (!open) return null

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <div
                aria-hidden="true"
                className="absolute inset-0 bg-ink/40 backdrop-blur-[2px]"
                onClick={onClose}
            />
            <div
                ref={dialogRef}
                role="dialog"
                aria-modal="true"
                aria-labelledby={titleId}
                aria-describedby={description ? descriptionId : undefined}
                tabIndex={-1}
                className={cn(
                    'relative z-10 flex max-h-[calc(100vh-2rem)] w-full flex-col rounded-card border border-line bg-surface shadow-lift outline-none',
                    'motion-safe:animate-fade-in',
                    SIZE_CLASSES[size],
                    className
                )}
            >
                <div className="flex items-start justify-between gap-4 border-b border-line px-5 py-4">
                    <div className="min-w-0">
                        <h2
                            id={titleId}
                            className="font-display text-lg tracking-tight text-ink"
                        >
                            {title}
                        </h2>
                        {description && (
                            <p
                                id={descriptionId}
                                className="mt-1 text-sm text-muted"
                            >
                                {description}
                            </p>
                        )}
                    </div>
                    <button
                        type="button"
                        onClick={onClose}
                        aria-label="Close"
                        className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-muted transition-colors hover:bg-paper hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-coral"
                    >
                        <X className="h-4 w-4" aria-hidden="true" />
                    </button>
                </div>

                <div className="min-h-0 flex-1 overflow-y-auto px-5 py-4">
                    {children}
                </div>

                {footer && (
                    <div className="flex flex-wrap items-center justify-end gap-2 border-t border-line px-5 py-4">
                        {footer}
                    </div>
                )}
            </div>
        </div>
    )
}
