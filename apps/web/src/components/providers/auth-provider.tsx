'use client'

import { useQueryClient } from '@tanstack/react-query'
import {
    createContext,
    useCallback,
    useContext,
    useEffect,
    useMemo,
    useState,
    type ReactNode,
} from 'react'

import {
    getSession,
    signInEmail,
    signOut as signOutRequest,
    signUpEmail,
    type SessionUser,
    type SignInInput,
    type SignUpInput,
} from '@/lib/auth'

interface AuthContextValue {
    user: SessionUser | null
    loading: boolean
    signIn: (input: SignInInput) => Promise<void>
    signUp: (input: SignUpInput) => Promise<void>
    signOut: () => Promise<void>
    refresh: () => Promise<void>
}

const AuthContext = createContext<AuthContextValue | null>(null)

export function AuthProvider({ children }: { children: ReactNode }) {
    const queryClient = useQueryClient()
    const [user, setUser] = useState<SessionUser | null>(null)
    const [loading, setLoading] = useState(true)

    useEffect(() => {
        const controller = new AbortController()
        void (async () => {
            try {
                const sessionUser = await getSession()
                if (!controller.signal.aborted) setUser(sessionUser)
            } catch {
                if (!controller.signal.aborted) setUser(null)
            } finally {
                if (!controller.signal.aborted) setLoading(false)
            }
        })()
        return () => {
            controller.abort()
        }
    }, [])

    const refresh = useCallback(async () => {
        const sessionUser = await getSession()
        setUser(sessionUser)
    }, [])

    const signIn = useCallback(
        async (input: SignInInput) => {
            const sessionUser = await signInEmail(input)
            setUser(sessionUser)
            await queryClient.invalidateQueries()
        },
        [queryClient]
    )

    const signUp = useCallback(
        async (input: SignUpInput) => {
            const sessionUser = await signUpEmail(input)
            setUser(sessionUser)
            await queryClient.invalidateQueries()
        },
        [queryClient]
    )

    const signOut = useCallback(async () => {
        await signOutRequest()
        setUser(null)
        queryClient.clear()
    }, [queryClient])

    const value = useMemo<AuthContextValue>(
        () => ({ user, loading, signIn, signUp, signOut, refresh }),
        [user, loading, signIn, signUp, signOut, refresh]
    )

    return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth(): AuthContextValue {
    const context = useContext(AuthContext)
    if (!context) {
        throw new Error('useAuth must be used within an AuthProvider')
    }
    return context
}
