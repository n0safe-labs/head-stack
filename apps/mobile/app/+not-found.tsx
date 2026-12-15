import { Redirect } from 'expo-router'

import { useAuth } from '@/auth/auth-provider'

export default function NotFoundRedirect() {
    const { user } = useAuth()
    return <Redirect href={user !== null ? '/' : '/sign-in'} />
}
