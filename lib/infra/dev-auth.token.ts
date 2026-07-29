import { DESARROLLO_SIN_LOGIN, MASTER_DEV_TOKEN } from "@/lib/core/dev.config"

let tokenDesarrolloEnMemoria: string | null = null

export function setTokenDesarrolloEnMemoria(token: string | null): void {
  tokenDesarrolloEnMemoria = token
}

export function obtenerTokenDesarrolloEnMemoria(): string | null {
  return tokenDesarrolloEnMemoria
}

export function resolverTokenBearer(cookieToken: string | null): string | null {
  if (cookieToken) return cookieToken

  if (!DESARROLLO_SIN_LOGIN) return null

  if (MASTER_DEV_TOKEN) return MASTER_DEV_TOKEN

  return tokenDesarrolloEnMemoria
}
