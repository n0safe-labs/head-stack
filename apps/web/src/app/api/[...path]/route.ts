export const dynamic = 'force-dynamic'

interface RouteContext {
    params: Promise<{ path: string[] }>
}

const REQUEST_HEADER_BLOCKLIST = new Set(['host', 'content-length'])

const RESPONSE_HEADER_BLOCKLIST = new Set([
    'content-encoding',
    'content-length',
    'transfer-encoding',
    'connection',
])

async function proxy(
    request: Request,
    context: RouteContext
): Promise<Response> {
    const { path } = await context.params
    const search = new URL(request.url).search
    const base = process.env.API_URL ?? 'http://localhost:3001'
    const target = `${base}/api/${path.map(encodeURIComponent).join('/')}${search}`

    const headers = new Headers()
    for (const [key, value] of request.headers) {
        if (!REQUEST_HEADER_BLOCKLIST.has(key.toLowerCase())) {
            headers.set(key, value)
        }
    }

    const method = request.method.toUpperCase()
    const hasBody = method !== 'GET' && method !== 'HEAD'
    const body = hasBody ? await request.arrayBuffer() : undefined

    let upstream: Response
    try {
        upstream = await fetch(target, {
            method,
            headers,
            body,
            cache: 'no-store',
            redirect: 'manual',
        })
    } catch {
        return Response.json({ error: 'API unavailable' }, { status: 502 })
    }

    const responseHeaders = new Headers()
    upstream.headers.forEach((value, key) => {
        const lower = key.toLowerCase()
        if (lower !== 'set-cookie' && !RESPONSE_HEADER_BLOCKLIST.has(lower)) {
            responseHeaders.append(key, value)
        }
    })
    for (const cookie of upstream.headers.getSetCookie()) {
        responseHeaders.append('set-cookie', cookie)
    }

    const responseBody = [204, 205, 304].includes(upstream.status)
        ? null
        : await upstream.arrayBuffer()
    return new Response(responseBody, {
        status: upstream.status,
        statusText: upstream.statusText,
        headers: responseHeaders,
    })
}

export const GET = proxy
export const POST = proxy
export const PUT = proxy
export const PATCH = proxy
export const DELETE = proxy
export const HEAD = proxy
export const OPTIONS = proxy
