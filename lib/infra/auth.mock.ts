// ============================================================================
// CONFIGURACIÓN DE DESARROLLO
// MOCK_ACTIVO: sesión simulada sin backend (solo para UI offline).
// ACCESO_RAPIDO_HABILITADO: botón en login que autentica contra el backend real.
// MASTER_USER_DATA: perfil inyectado cuando se usa MASTER_DEV_TOKEN manual.
// ============================================================================

function leerFlagEntorno(nombre: string): boolean {
  return process.env[nombre]?.trim().toLowerCase() === "true"
}

/** Cambie a `true` solo si el backend de auth no está disponible. */
export const MOCK_ACTIVO = leerFlagEntorno("NEXT_PUBLIC_MOCK_AUTH")

/** Muestra el botón "Entrar sin credenciales" en la pantalla de login. */
export const ACCESO_RAPIDO_HABILITADO = false

/** Usuario de prueba registrado en el backend (POST /auth/login). */
export const DEV_CREDENTIALS = {
  identifier: "medico.prueba@maxia.clinical",
  password: "TemporalPassword2026",
}

/** Perfil local cuando se usa NEXT_PUBLIC_MASTER_DEV_TOKEN sin llamar al backend. */
export const MASTER_USER_DATA = {
  id: "dev",
  nombre: "Desarrollador Maxia (Sin Login)",
  rol: "administrador" as const,
  email: "dev@maxia.local",
  username: "dev_maxia",
}

/** @deprecated Use DEV_CREDENTIALS */
export const MOCK_CREDENTIALS = DEV_CREDENTIALS

type LoginResponseMock = {
  access_token: string
  token_type: string
  expires_in: number
  user: {
    id: number
    name: string
    last_name: string
    email: string
    username: string
    role: string
    created_at: string
  }
}

export function obtenerRespuestaMockBackend(): LoginResponseMock {
  return {
    access_token: "mock_jwt_secure_token_development_2026_clinical_dashboard",
    token_type: "bearer",
    expires_in: 86_400,
    user: {
      id: 999,
      name: "Dr. Carlos",
      last_name: "Prueba (Entorno Local)",
      email: "medico.prueba@maxia.clinical",
      username: "medico_prueba",
      role: "MEDICO_ADMIN",
      created_at: new Date().toISOString(),
    },
  }
}
