import { NextResponse } from "next/server"
import type { NextRequest } from "next/server"
import { DESARROLLO_SIN_LOGIN } from "@/lib/core/dev.config"

export function proxy(request: NextRequest) {
  const { pathname, search } = request.nextUrl

  // Excluir archivos estáticos, assets y APIs internas de Next.js
  if (
    pathname.startsWith("/_next") ||
    pathname.startsWith("/api") ||
    pathname.includes(".")
  ) {
    return NextResponse.next()
  }

  // Desarrollo sin login: acceso directo al dashboard, /login obsoleto
  if (DESARROLLO_SIN_LOGIN) {
    if (pathname.startsWith("/login")) {
      return NextResponse.redirect(new URL("/", request.url))
    }
    return NextResponse.next()
  }

  const token = request.cookies.get("maxia_session_token")?.value
  const esRutaDeAutenticacion = pathname.startsWith("/login")

  // Caso 1: El usuario no está autenticado y trata de ingresar al sistema
  if (!token && !esRutaDeAutenticacion) {
    const urlLogin = new URL("/login", request.url)
    urlLogin.searchParams.set("callbackUrl", `${pathname}${search}`)
    return NextResponse.redirect(urlLogin)
  }

  // Caso 2: El usuario ya está autenticado e intenta ir al login
  if (token && esRutaDeAutenticacion) {
    return NextResponse.redirect(new URL("/", request.url))
  }

  return NextResponse.next()
}

// Configuración del alcance del proxy para optimizar rendimiento
export const config = {
  matcher: [
    /*
     * Coincide con todas las rutas excepto las indicadas explícitamente.
     */
    "/((?!api|_next/static|_next/image|favicon.ico).*)",
  ],
}
