export type EstadoClinico = "critico" | "riesgo" | "estable" | "informativo"
export type FiltroEstadoClinico = EstadoClinico | "todos"

export type EstadoAdherencia = "estable" | "en mejora" | "irregular" | "en deterioro" | "critica"

export type Paciente = {
  id: string
  nombre: string
  fechaNacimiento: string
  edad: number
  sexo: "M" | "F"
  cedula: string
  phoneNumber?: string
  /** Identificador visible en listado (API `display_id`, ej. P147859). */
  codigoDisplay: string
  /** Médico responsable; el listado API aún no lo expone — UI muestra «-» como placeholder. */
  personalACargo: string
  nationality?: string
  diagnosticoPrincipal: string
  residence: string
  ocupacion: string
  alergias: string
  antecedentesPersonalesPatologicos: string
  antecedentesFamiliares: string
  resumenClinico: string
  tratamientoIndicado: string[]
  monitoreoYControl: string
  laboratoriosReferencia: string[]
  indicacionesGenerales: string[]
  seguimiento: string
  seguimientoActivo: string[]
  generarAlertaSi: string[]
  /** Texto narrativo de la alerta activa (API `alert_label`); no es el nivel de riesgo. */
  descripcionAlertaActiva: string
  openAlertCount?: number
  statusBackend?: string
  onboardingStatus?: string
  estado: EstadoClinico
  ultimaInteraccion: string
}

export const etiquetasEstadoAdherencia: Record<EstadoAdherencia, string> = {
  estable: "Estable",
  "en mejora": "En mejora",
  irregular: "Irregular",
  "en deterioro": "En deterioro",
  critica: "Crítica",
}

/** Normaliza valores de adherencia del API (incluye alias legacy en inglés). */
export function normalizarEstadoAdherencia(raw: string): EstadoAdherencia | null {
  const value = raw.toLowerCase().trim()
  if (!value) return null

  if (value.includes("estable") || value.includes("stable") || value.includes("complete")) {
    return "estable"
  }
  if (value.includes("mejora") || value.includes("progress") || value.includes("progreso")) {
    return "en mejora"
  }
  if (value.includes("irreg") || value.includes("pending") || value.includes("pend")) {
    return "irregular"
  }
  if (value.includes("deterior")) {
    return "en deterioro"
  }
  if (value.includes("crit") || value.includes("fail") || value.includes("baja")) {
    return "critica"
  }

  return null
}

export function etiquetaEstadoAdherencia(raw: string): string {
  const estado = normalizarEstadoAdherencia(raw)
  return estado ? etiquetasEstadoAdherencia[estado] : raw
}

export function etiquetaSexo(sexo: Paciente["sexo"]): string {
  return sexo === "F" ? "Femenino" : "Masculino"
}

export function esPacienteActivo(statusBackend?: string): boolean {
  const status = (statusBackend ?? "active").toLowerCase()
  return status === "active" || status === "activo" || status.includes("activ")
}

export type FiltroAlertaLista = EstadoClinico | "sin alerta" | "todos"
export type FiltroEstadoOperativo = "todos" | "activo" | "inactivo"

export function clasificarAlertaLista(paciente: Paciente): FiltroAlertaLista {
  if ((paciente.openAlertCount ?? 0) === 0 && paciente.estado === "estable") {
    return "sin alerta"
  }
  return paciente.estado
}

export const pestanasEstadoClinico: { valor: FiltroEstadoClinico; etiqueta: string }[] = [
  { valor: "todos", etiqueta: "Todos" },
  { valor: "critico", etiqueta: "Crítico" },
  { valor: "riesgo", etiqueta: "Riesgo" },
  { valor: "estable", etiqueta: "Estable" },
  { valor: "informativo", etiqueta: "Informativo" },
]

export function iniciales(nombre: string) {
  const parts = nombre.trim().split(" ")
  return (parts[0]?.[0] ?? "") + (parts[1]?.[0] ?? "")
}
