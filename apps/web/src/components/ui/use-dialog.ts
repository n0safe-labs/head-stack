'use client'

import { useEffect, useRef, type RefObject } from 'react'

const FOCUSABLE_SELECTOR = [
    'a[href]',
    'button:not([disabled])',
    'textarea:not([disabled])',
    'input:not([disabled])',
    'select:not([disabled])',
    '[tabindex]:not([tabindex="-1"])',
].join(',')

function getFocusable(container: HTMLElement): HTMLElement[] {
    return Array.from(
        container.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR)
    )
}

export function useDialog(
    open: boolean,
    onClose: () => void
): RefObject<HTMLDivElement | null> {
    const dialogRef = useRef<HTMLDivElement | null>(null)
    const onCloseRef = useRef(onClose)

    useEffect(() => {
        onCloseRef.current = onClose
    }, [onClose])

    useEffect(() => {
        if (!open) return

        const dialog = dialogRef.current
        const previousActive =
            document.activeElement instanceof HTMLElement
                ? document.activeElement
                : null
        const previousOverflow = document.body.style.overflow
        document.body.style.overflow = 'hidden'

        if (dialog) {
            const focusable = getFocusable(dialog)
            const first = focusable[0]
            if (first) {
                first.focus()
            } else {
                dialog.focus()
            }
        }

        function handleKeyDown(event: KeyboardEvent) {
            if (event.key === 'Escape') {
                event.preventDefault()
                onCloseRef.current()
                return
            }
            if (event.key !== 'Tab' || !dialog) return

            const focusable = getFocusable(dialog)
            if (focusable.length === 0) {
                event.preventDefault()
                dialog.focus()
                return
            }
            const first = focusable[0]
            const last = focusable[focusable.length - 1]
            if (!first || !last) return
            const active = document.activeElement

            if (event.shiftKey) {
                if (active === first || !dialog.contains(active)) {
                    event.preventDefault()
                    last.focus()
                }
            } else if (active === last || !dialog.contains(active)) {
                event.preventDefault()
                first.focus()
            }
        }

        document.addEventListener('keydown', handleKeyDown)
        return () => {
            document.removeEventListener('keydown', handleKeyDown)
            document.body.style.overflow = previousOverflow
            if (previousActive?.isConnected) {
                previousActive.focus()
            }
        }
    }, [open])

    return dialogRef
}
