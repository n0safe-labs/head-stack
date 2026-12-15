import { QueryClient, useQuery } from '@tanstack/react-query'

import { api } from './api'

export { api } from './api'

export const queryClient = new QueryClient({
    defaultOptions: {
        queries: {
            retry: 1,
            staleTime: 30_000,
            refetchOnWindowFocus: false,
        },
        mutations: {
            retry: 0,
        },
    },
})

export const queryKeys = {
    health: ['health'] as const,
}

export function useHealthQuery() {
    return useQuery({
        queryKey: queryKeys.health,
        queryFn: () => api.health.check(),
    })
}
