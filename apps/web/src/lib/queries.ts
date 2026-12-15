import { useQuery } from '@tanstack/react-query'

import { orpc } from './orpc'

export { errorMessage } from './errors'

export function useHealth() {
    return useQuery(orpc.health.check.queryOptions())
}
