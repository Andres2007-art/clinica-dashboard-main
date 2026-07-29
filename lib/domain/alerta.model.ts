export type EstadoRiesgo = "critico" | "riesgo" | "estable" | "informativo"
export type EstadoResolucionAlerta = "open" | "acknowledged" | "closed"
export type FiltroEstadoRiesgo = EstadoRiesgo | "todos"

/**
 * Valores exactos de `severity` en FastAPI.
 * Usar en conteos numéricos y filtros de API (`GET /doctor/alerts`, métricas del dashboard).
 */
export const SEVERIDAD_BACKEND = {
  critico: "critical",
  riesgo: "risk",
  informativo: "informational",
} as const

/** Convierte segmento UI de bandeja → query param `severity` del backend. */
export function segmentoAlertaASeveridadBackend(
  segmento: "todos" | "critico" | "riesgo" | "informativo",
): string | undefined {
  if (segmento === "critico") return SEVERIDAD_BACKEND.critico
  if (segmento === "riesgo") return SEVERIDAD_BACKEND.riesgo
  if (segmento === "informativo") return SEVERIDAD_BACKEND.informativo
  return undefined
}

/**
 * Convierte `severity` del backend → estado visual (badges, filtros de pacientes, etc.).
 * No usar para queries numéricas.
 */
export function severidadBackendAEstadoRiesgo(severityRaw: string): EstadoRiesgo {
  const gravedad = severityRaw.toLowerCase().trim()
  if (!gravedad) return "informativo"

  if (gravedad === "critical" || gravedad === "critico" || gravedad.includes("crit")) {
    return "critico"
  }

  if (
    gravedad === "risk" ||
    gravedad === "warning" ||
    gravedad === "riesgo" ||
    gravedad === "high" ||
    gravedad === "medium" ||
    gravedad.includes("risk") ||
    gravedad.includes("riesg") ||
    gravedad.includes("warn")
  ) {
    return "riesgo"
  }

  if (gravedad === "stable" || gravedad === "estable") return "estable"

  return "informativo"
}

export const configuracionEstado: Record<
  EstadoRiesgo,
  { etiqueta: string; punto: string; distintivo: string }
> = {
  critico: {
    etiqueta: "Crítico",
    punto: "bg-critical",
    distintivo: "bg-critical-muted text-critical border-critical/20",
  },
  riesgo: {
    etiqueta: "Riesgo",
    punto: "bg-warning",
    distintivo: "bg-warning-muted text-warning-foreground border-warning/30",
  },
  estable: {
    etiqueta: "Estable",
    punto: "bg-success",
    distintivo: "bg-success-muted text-success-foreground border-success/20",
  },
  informativo: {
    etiqueta: "Informativo",
    punto: "bg-blue-500",
    distintivo: "bg-blue-500/10 text-blue-600 border-blue-500/20",
  },
}

export const pestanasEstado: { valor: FiltroEstadoRiesgo; etiqueta: string }[] = [
  { valor: "todos", etiqueta: "Todos" },
  { valor: "critico", etiqueta: "Crítico" },
  { valor: "riesgo", etiqueta: "Riesgo" },
  { valor: "estable", etiqueta: "Estable" },
  { valor: "informativo", etiqueta: "Informativo" },
]

export function esAlertaUrgente(estado: EstadoRiesgo): boolean {
  return estado === "critico" || estado === "riesgo"
}

export function normalizarEstadoResolucionAlerta(statusRaw: string): EstadoResolucionAlerta {
  const status = statusRaw.toLowerCase()
  if (status === "closed" || status === "resolved") return "closed"
  if (status === "acknowledged") return "acknowledged"
  return "open"
}

export function obtenerEtiquetaEstadoResolucion(statusRaw: string): string {
  const estado = normalizarEstadoResolucionAlerta(statusRaw)
  if (estado === "closed") return "Cerrada"
  if (estado === "acknowledged") return "Reconocida"
  return "Abierta"
}

export function obtenerEtiquetaAlerta(estado: EstadoRiesgo, statusRaw: string): string {
  const estadoResolucion = normalizarEstadoResolucionAlerta(statusRaw)
  if (estadoResolucion === "closed") return "Resuelta"
  if (estadoResolucion === "acknowledged") return "Reconocida"
  return configuracionEstado[estado].etiqueta
}
