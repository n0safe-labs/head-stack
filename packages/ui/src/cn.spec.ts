import { describe, expect, it } from 'vitest'

import { cn } from './cn'

describe('cn', () => {
    it('merges conditional classes', () => {
        expect(cn('flex', false, undefined, 'gap-2')).toBe('flex gap-2')
    })

    it('resolves tailwind conflicts by keeping the later class', () => {
        expect(cn('px-2', 'px-4')).toBe('px-4')
        expect(cn('bg-surface text-ink', 'bg-paper')).toBe('text-ink bg-paper')
    })
})
