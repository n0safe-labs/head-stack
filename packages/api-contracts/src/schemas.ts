import { z } from 'zod'

export const healthOutputSchema = z.object({
    status: z.literal('ok'),
    timestamp: z.string(),
    service: z.literal('head-stack-api'),
})

export const authMeOutputSchema = z.object({
    user: z.object({
        id: z.string(),
        email: z.string(),
        name: z.string(),
    }),
})
