const esDesarrollo = process.env.NODE_ENV === "development"

function leerFlagEntorno(nombre: string): boolean {
  return process.env[nombre]?.trim().toLowerCase() === "true"
}

/**
 * Acceso directo al dashboard sin pantalla de login.
 * Solo activo si NEXT_PUBLIC_DESARROLLO_SIN_LOGIN=true (opt-in).
 */
export const DESARROLLO_SIN_LOGIN =
  esDesarrollo && leerFlagEntorno("NEXT_PUBLIC_DESARROLLO_SIN_LOGIN")

/**
 * JWT opcional pegado manualmente (Swagger, Postman, etc.).
 * Si está vacío, la app obtiene un token fresco vía POST /auth/login con DEV_CREDENTIALS.
 */
export const MASTER_DEV_TOKEN =
  process.env.NEXT_PUBLIC_MASTER_DEV_TOKEN?.trim() || ""
