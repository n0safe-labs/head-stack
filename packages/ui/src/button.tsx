import { cn } from './cn'

import type { ComponentPropsWithRef } from 'react'

export type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'danger'
export type ButtonSize = 'sm' | 'md' | 'icon'

export type ButtonProps = ComponentPropsWithRef<'button'> & {
    variant?: ButtonVariant
    size?: ButtonSize
}

const variantClasses: Record<ButtonVariant, string> = {
    primary:
        'bg-coral text-white hover:bg-coral/90 border border-transparent shadow-sm',
    secondary:
        'bg-surface text-ink border border-line hover:bg-paper shadow-sm',
    ghost: 'bg-transparent text-ink border border-transparent hover:bg-ink/5',
    danger: 'bg-danger text-white hover:bg-danger/90 border border-transparent shadow-sm',
}

const sizeClasses: Record<ButtonSize, string> = {
    sm: 'h-8 px-3 text-xs gap-1.5',
    md: 'h-10 px-4 text-sm gap-2',
    icon: 'h-9 w-9 p-0 text-sm',
}

export function Button({
    type = 'button',
    variant = 'primary',
    size = 'md',
    className,
    ...props
}: ButtonProps) {
    return (
        <button
            type={type}
            className={cn(
                'inline-flex items-center justify-center rounded-xl font-medium transition-colors',
                'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-coral focus-visible:ring-offset-2 focus-visible:ring-offset-paper',
                'disabled:pointer-events-none disabled:opacity-50',
                variantClasses[variant],
                sizeClasses[size],
                className
            )}
            {...props}
        />
    )
}
