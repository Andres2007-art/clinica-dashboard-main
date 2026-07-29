import { API_BASE } from "@/lib/infra/api-client"

type RouteContext = {
  params: Promise<{ path: string[] }> | { path: string[] }
}

async function resolvePath(context: RouteContext): Promise<string> {
  const resolved = await context.params
  const segments = Array.isArray(resolved.path) ? resolved.path : []
  return segments.join("/")
}

function buildTargetUrl(pathname: string, requestUrl: string): string {
  const upstreamBase = API_BASE.endsWith("/") ? API_BASE.slice(0, -1) : API_BASE
  const normalizedPath = pathname.startsWith("/") ? pathname.slice(1) : pathname
  const upstreamPath =
    normalizedPath === "orders" ? "/doctor/patients" : `/${normalizedPath}`
  const incoming = new URL(requestUrl)
  return `${upstreamBase}${upstreamPath}${incoming.search}`
}

function extraerTokenSesion(request: Request): string | null {
  const cookieHeader = request.headers.get("cookie") ?? ""
  const match = cookieHeader.match(/(?:^|;\s*)maxia_session_token=([^;]+)/)
  return match ? decodeURIComponent(match[1]) : null
}

function prepararHeaders(request: Request): Headers {
  const outgoingHeaders = new Headers(request.headers)
  outgoingHeaders.delete("host")
  outgoingHeaders.delete("connection")
  outgoingHeaders.delete("content-length")

  const token = extraerTokenSesion(request)
  if (token && !outgoingHeaders.has("authorization")) {
    outgoingHeaders.set("authorization", `Bearer ${token}`)
  }

  return outgoingHeaders
}

async function proxyRequest(request: Request, context: RouteContext): Promise<Response> {
  const joinedPath = await resolvePath(context)
  if (!joinedPath) {
    return Response.json({ error: "ORDERS_PATH_REQUIRED" }, { status: 400 })
  }

  const targetUrl = buildTargetUrl(joinedPath, request.url)
  const outgoingHeaders = prepararHeaders(request)

  const method = request.method.toUpperCase()
  const hasBody = !["GET", "HEAD"].includes(method)
  const contentType = request.headers.get("content-type") ?? ""
  const isMultipart = contentType.toLowerCase().includes("multipart/form-data")
  const body = hasBody
    ? isMultipart
      ? await request.arrayBuffer()
      : await request.text()
    : undefined

  let upstreamResponse: Response

  try {
    upstreamResponse = await fetch(targetUrl, {
      method,
      headers: outgoingHeaders,
      body,
      cache: "no-store",
    })
  } catch {
    return Response.json(
      {
        error: "ORDERS_BACKEND_UNAVAILABLE",
        message: `No se pudo conectar con la API clinica (${API_BASE}).`,
      },
      { status: 503 },
    )
  }

  const responseHeaders = new Headers(upstreamResponse.headers)
  responseHeaders.delete("content-encoding")
  responseHeaders.delete("content-length")
  responseHeaders.set("x-proxy-target", targetUrl)

  return new Response(upstreamResponse.body, {
    status: upstreamResponse.status,
    statusText: upstreamResponse.statusText,
    headers: responseHeaders,
  })
}

export async function GET(request: Request, context: RouteContext) {
  return proxyRequest(request, context)
}

export async function POST(request: Request, context: RouteContext) {
  return proxyRequest(request, context)
}

export async function PUT(request: Request, context: RouteContext) {
  return proxyRequest(request, context)
}

export async function PATCH(request: Request, context: RouteContext) {
  return proxyRequest(request, context)
}

export async function DELETE(request: Request, context: RouteContext) {
  return proxyRequest(request, context)
}
