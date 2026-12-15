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
    fetchSession,
    loadAuthToken,
    signInEmail,
    signOut as signOutRequest,
    signUpEmail,
    type AuthUser,
} from '../lib/auth'
import { queryClient } from '../lib/query'

export interface AuthContextValue {
    user: AuthUser | null
    loading: boolean
    signIn(email: string, password: string): Promise<AuthUser>
    signUp(name: string, email: string, password: string): Promise<AuthUser>
    signOut(): Promise<void>
    refresh(): Promise<void>
}

const AuthContext = createContext<AuthContextValue | null>(null)

export function AuthProvider({ children }: { children: ReactNode }) {
    const [user, setUser] = useState<AuthUser | null>(null)
    const [loading, setLoading] = useState(true)

    useEffect(() => {
        let cancelled = false

        async function hydrate(): Promise<void> {
            try {
                await loadAuthToken()
                const sessionUser = await fetchSession()
                if (!cancelled) setUser(sessionUser)
            } catch {
                if (!cancelled) setUser(null)
            } finally {
                if (!cancelled) setLoading(false)
            }
        }

        void hydrate()
        return () => {
            cancelled = true
        }
    }, [])

    const refresh = useCallback(async () => {
        await loadAuthToken()
        const sessionUser = await fetchSession()
        setUser(sessionUser)
    }, [])

    const signIn = useCallback(
        async (email: string, password: string): Promise<AuthUser> => {
            const sessionUser = await signInEmail(email, password)
            queryClient.clear()
            setUser(sessionUser)
            return sessionUser
        },
        []
    )

    const signUp = useCallback(
        async (
            name: string,
            email: string,
            password: string
        ): Promise<AuthUser> => {
            const sessionUser = await signUpEmail(name, email, password)
            queryClient.clear()
            setUser(sessionUser)
            return sessionUser
        },
        []
    )

    const signOut = useCallback(async () => {
        try {
            await signOutRequest()
        } finally {
            setUser(null)
            queryClient.clear()
        }
    }, [])

    const value = useMemo<AuthContextValue>(
        () => ({ user, loading, signIn, signUp, signOut, refresh }),
        [user, loading, signIn, signUp, signOut, refresh]
    )

    return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth(): AuthContextValue {
    const context = useContext(AuthContext)
    if (context === null) {
        throw new Error('useAuth must be used within an AuthProvider')
    }
    return context
}
