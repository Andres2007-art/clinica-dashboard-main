import { API_ENDPOINTS, buildApiUrl, esBackendNoDisponible, requestBackend } from "@/lib/infra/api-client"
import { loginConfig } from "@/lib/core/login.config"
import { DESARROLLO_SIN_LOGIN, MASTER_DEV_TOKEN } from "@/lib/core/dev.config"
import { setTokenDesarrolloEnMemoria } from "@/lib/infra/dev-auth.token"
import {
  DEV_CREDENTIALS,
  MASTER_USER_DATA,
  MOCK_ACTIVO,
  MOCK_CREDENTIALS,
  obtenerRespuestaMockBackend,
} from "@/lib/infra/auth.mock"

export interface Usuario {
  id: string
  nombre: string
  rol: "medico" | "administrador" | "enfermero"
  email: string
  username?: string
  licenciaMedica?: string
}

export interface RespuestaAuth {
  exito: boolean
  usuario?: Usuario
  error?: string
}

type UsuarioBackend = {
  id: number
  name: string
  last_name: string
  email: string
  username: string
  role: string
  created_at: string
}

type LoginResponseBackend = {
  access_token: string
  token_type: string
  expires_in: number
  user: UsuarioBackend
}

const COOKIE_USUARIO = "maxia_user_data"

function setCookie(name: string, value: string, maxAgeSeconds: number) {
  if (typeof window === "undefined") return
  const maxAge = Math.max(60, maxAgeSeconds)
  document.cookie = `${name}=${encodeURIComponent(value)};Max-Age=${maxAge};path=/;SameSite=Strict`
}

function deleteCookie(name: string) {
  if (typeof window === "undefined") return
  document.cookie = `${name}=;Max-Age=0;path=/;SameSite=Strict`
  document.cookie = `${name}=;expires=Thu, 01 Jan 1970 00:00:00 UTC;path=/`
}

function mapRol(roleRaw: string): Usuario["rol"] {
  const role = roleRaw.toLowerCase()
  if (role.includes("admin")) return "administrador"
  if (role.includes("nurs") || role.includes("enferm")) return "enfermero"
  return "medico"
}

function limpiarNombreVisible(nombre: string): string {
  return nombre.replace(/\s*\([^)]*\)/g, "").replace(/\s+/g, " ").trim()
}

function mapUsuarioBackend(api: UsuarioBackend): Usuario {
  const nombreCompleto = limpiarNombreVisible(
    [api.name, api.last_name].filter(Boolean).join(" ").trim(),
  )

  return {
    id: String(api.id),
    nombre: nombreCompleto || api.username || api.email,
    rol: mapRol(api.role),
    email: api.email,
    username: api.username,
  }
}

async function parseErrorAuth(response: Response): Promise<string> {
  try {
    const body = (await response.json()) as unknown
    if (body && typeof body === "object") {
      const obj = body as Record<string, unknown>
      const detail = obj.detail

      if (Array.isArray(detail) && detail.length > 0) {
        const first = detail[0] as Record<string, unknown>
        if (typeof first.msg === "string" && first.msg.trim()) {
          return first.msg
        }
      }

      if (typeof detail === "string" && detail.trim()) {
        return detail
      }

      if (typeof obj.message === "string" && obj.message.trim()) {
        return obj.message
      }
    }
  } catch {
    // Ignorar parseo de error
  }

  if (response.status === 401 || response.status === 422) {
    return "Credenciales incorrectas. Verifique su correo o contraseña."
  }

  if (response.status === 429) {
    return "Demasiados intentos fallidos. Espere unos minutos o reinicie el backend e intente de nuevo."
  }

  if (esBackendNoDisponible(response.status)) {
    return "Servicio de autenticación no disponible. Intente más tarde."
  }

  return `No fue posible iniciar sesión (HTTP ${response.status}).`
}

function construirPayloadLogin(identificador: string, contrasenia: string) {
  const esEmail = identificador.includes("@")

  return esEmail
    ? { email: identificador, password: contrasenia }
    : { username: identificador, password: contrasenia }
}

function persistirSesion(data: LoginResponseBackend): Usuario {
  const usuario = mapUsuarioBackend(data.user)
  const maxAge = data.expires_in > 0 ? data.expires_in : 86_400

  setCookie(loginConfig.cookieName, data.access_token, maxAge)
  setCookie(COOKIE_USUARIO, JSON.stringify(usuario), maxAge)
  setTokenDesarrolloEnMemoria(data.access_token)

  return usuario
}

async function autenticarConBackend(
  identificador: string,
  contrasenia: string,
): Promise<RespuestaAuth> {
  try {
    const payload = construirPayloadLogin(identificador, contrasenia)

    const response = await fetch(buildApiUrl(API_ENDPOINTS.auth.login), {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      cache: "no-store",
      body: JSON.stringify(payload),
    })

    if (!response.ok) {
      return { exito: false, error: await parseErrorAuth(response) }
    }

    const data = (await response.json()) as LoginResponseBackend

    if (!data.access_token || !data.user) {
      return { exito: false, error: "Respuesta inválida del servidor de autenticación." }
    }

    const usuario = persistirSesion(data)
    return { exito: true, usuario }
  } catch {
    return {
      exito: false,
      error: "Error de conexión con el servicio de autenticación.",
    }
  }
}

export const AuthService = {
  ensureSesionDesarrollo: async (): Promise<RespuestaAuth> => {
    if (!DESARROLLO_SIN_LOGIN) {
      return { exito: false, error: "Modo sin login no está activo." }
    }

    const usuarioLocal = AuthService.obtenerUsuarioActual()
    if (typeof document !== "undefined") {
      const match = document.cookie.match(
        new RegExp(`(?:^|;\\s*)${loginConfig.cookieName}=([^;]+)`),
      )
      if (match && usuarioLocal) {
        setTokenDesarrolloEnMemoria(decodeURIComponent(match[1]))
        return { exito: true, usuario: usuarioLocal }
      }
    }

    if (MASTER_DEV_TOKEN) {
      const maxAge = 86_400
      setCookie(loginConfig.cookieName, MASTER_DEV_TOKEN, maxAge)
      setCookie(COOKIE_USUARIO, JSON.stringify(MASTER_USER_DATA), maxAge)
      setTokenDesarrolloEnMemoria(MASTER_DEV_TOKEN)
      return { exito: true, usuario: MASTER_USER_DATA }
    }

    if (MOCK_ACTIVO) {
      const data = obtenerRespuestaMockBackend()
      const usuario = persistirSesion(data)
      return { exito: true, usuario }
    }

    return autenticarConBackend(DEV_CREDENTIALS.identifier, DEV_CREDENTIALS.password)
  },

  login: async (email: string, contrasenia: string): Promise<RespuestaAuth> => {
    const identificador = email.trim()

    if (!identificador || !contrasenia) {
      return {
        exito: false,
        error: "Por favor complete todos los campos obligatorios.",
      }
    }

    if (MOCK_ACTIVO) {
      if (
        identificador === MOCK_CREDENTIALS.identifier &&
        contrasenia === MOCK_CREDENTIALS.password
      ) {
        const data = obtenerRespuestaMockBackend()
        const usuario = persistirSesion(data)
        return { exito: true, usuario }
      }

      return {
        exito: false,
        error: "Credenciales locales incorrectas. Copie los datos que se muestran abajo.",
      }
    }

    return autenticarConBackend(identificador, contrasenia)
  },

  logout: (): void => {
    deleteCookie(loginConfig.cookieName)
    deleteCookie(COOKIE_USUARIO)
    setTokenDesarrolloEnMemoria(null)
    if (typeof window !== "undefined") {
      window.location.replace("/login")
    }
  },

  obtenerUsuarioActual: (): Usuario | null => {
    if (typeof window === "undefined") return null
    const match = document.cookie.match(new RegExp(`(?:^|;\\s*)${COOKIE_USUARIO}=([^;]+)`))
    if (!match) return null

    try {
      return JSON.parse(decodeURIComponent(match[1])) as Usuario
    } catch {
      return null
    }
  },

  obtenerUsuarioDesdeBackend: async (): Promise<Usuario | null> => {
    try {
      const response = await requestBackend(API_ENDPOINTS.auth.me)

      if (response.status === 401) {
        deleteCookie(loginConfig.cookieName)
        deleteCookie(COOKIE_USUARIO)
        setTokenDesarrolloEnMemoria(null)
        return null
      }

      if (!response.ok) return null

      const data = (await response.json()) as UsuarioBackend
      const usuario = mapUsuarioBackend(data)
      setCookie(COOKIE_USUARIO, JSON.stringify(usuario), 86_400)
      return usuario
    } catch {
      return null
    }
  },
}
