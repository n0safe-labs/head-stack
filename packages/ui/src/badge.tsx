import { cn } from './cn'

import type { ComponentPropsWithRef } from 'react'

export type BadgeTone =
    'neutral' | 'accent' | 'success' | 'warning' | 'danger' | 'info'

export type BadgeProps = ComponentPropsWithRef<'span'> & {
    tone?: BadgeTone
}

const toneClasses: Record<BadgeTone, string> = {
    neutral: 'bg-paper text-muted border-line',
    accent: 'bg-coral-soft text-coral border-coral/20',
    success: 'bg-teal-soft text-teal border-teal/20',
    warning: 'bg-amber-soft text-amber border-amber/20',
    danger: 'bg-danger-soft text-danger border-danger/20',
    info: 'bg-teal-soft text-teal border-teal/20',
}

export function Badge({ tone = 'neutral', className, ...props }: BadgeProps) {
    return (
        <span
            className={cn(
                'inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-xs font-medium whitespace-nowrap',
                toneClasses[tone],
                className
            )}
            {...props}
        />
    )
}
