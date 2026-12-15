import { cn } from '@head-stack/ui'

import type { ComponentPropsWithRef, ReactNode } from 'react'

const CONTROL_CLASSES =
    'w-full rounded-xl border border-line bg-surface px-3 text-sm text-ink placeholder:text-muted/60 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-coral disabled:cursor-not-allowed disabled:opacity-50'

export function FormError({
    message,
    className,
}: {
    message?: string | null
    className?: string
}) {
    if (!message) return null
    return (
        <p
            role="alert"
            className={cn('text-xs font-medium text-danger', className)}
        >
            {message}
        </p>
    )
}

export const FieldError = FormError

export interface FieldProps {
    label: string
    htmlFor: string
    hint?: string
    error?: string | null
    required?: boolean
    children: ReactNode
    className?: string
}

export function Field({
    label,
    htmlFor,
    hint,
    error,
    required = false,
    children,
    className,
}: FieldProps) {
    return (
        <div className={cn('space-y-1.5', className)}>
            <label
                htmlFor={htmlFor}
                className="block text-sm font-medium text-ink"
            >
                {label}
                {required && (
                    <span className="ml-0.5 text-danger" aria-hidden="true">
                        *
                    </span>
                )}
            </label>
            {children}
            {hint && !error && <p className="text-xs text-muted">{hint}</p>}
            <FormError message={error} />
        </div>
    )
}

export type InputProps = ComponentPropsWithRef<'input'>

export function Input({ className, ref, ...props }: InputProps) {
    return (
        <input
            ref={ref}
            className={cn(CONTROL_CLASSES, 'h-10', className)}
            {...props}
        />
    )
}

export type TextareaProps = ComponentPropsWithRef<'textarea'>

export function Textarea({ className, ref, ...props }: TextareaProps) {
    return (
        <textarea
            ref={ref}
            className={cn(CONTROL_CLASSES, 'min-h-24 py-2', className)}
            {...props}
        />
    )
}

export type SelectProps = ComponentPropsWithRef<'select'>

export function Select({ className, ref, ...props }: SelectProps) {
    return (
        <select
            ref={ref}
            className={cn(CONTROL_CLASSES, 'h-10 pr-8', className)}
            {...props}
        />
    )
}

export interface CheckboxProps extends Omit<
    ComponentPropsWithRef<'input'>,
    'type'
> {
    label: ReactNode
}

export function Checkbox({ label, className, ref, ...props }: CheckboxProps) {
    return (
        <label
            className={cn(
                'inline-flex cursor-pointer items-start gap-2.5 text-sm text-ink',
                className
            )}
        >
            <input
                ref={ref}
                type="checkbox"
                className="mt-0.5 h-4 w-4 shrink-0 rounded border-line accent-coral focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-coral focus-visible:ring-offset-2 focus-visible:ring-offset-paper disabled:cursor-not-allowed disabled:opacity-50"
                {...props}
            />
            <span>{label}</span>
        </label>
    )
}
