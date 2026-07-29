import type { EstadoGeneral, IndiceSalud, IndiceSaludInput } from "@/lib/features-hooks/panel-clinico/types"

/** Textos fijos de la sección (copy de diseño, no dependen de datos). */
export const TITULOS_SEGUIMIENTO = {
  seccion: "Seguimiento general",
  adherencia: "Adherencia al Tratamiento Clínico",
  saludMental: "Salud Mental",
  estadoGeneral: "Estado General",
  notaPeriodo: "Los valores se calculan con datos de los últimos 7 días",
} as const

export const FORMULA_ESTADO_GENERAL = "(Adherencia 50% + Salud Mental 50%)" as const
export const ETIQUETA_SIN_DATOS = "Sin datos" as const

export const PESOS_ESTADO_GENERAL = {
  adherencia: 50,
  saludMental: 50,
} as const

export type PesosEstadoGeneral = {
  adherencia: number
  saludMental: number
}

/** Indica si el valor de entrada existe y es numérico (incluye 0 real). */
export function valorIndiceEsLegitimo(valor: unknown): boolean {
  if (valor == null) return false
  if (typeof valor === "string" && valor.trim() === "") return false
  const n = Number(valor)
  return Number.isFinite(n)
}

/** Determina presencia de datos analizados antes de evaluar rangos clínicos. */
export function indiceTieneDatosLegitimos(indice?: IndiceSaludInput): boolean {
  if (indice == null) return false
  if (typeof indice.tieneDatos === "boolean") return indice.tieneDatos
  return valorIndiceEsLegitimo(indice.valor)
}

/** Normaliza porcentajes clínicos cuando hay dato; null/undefined/NaN → 0 para display. */
export function sanitizarValorIndice(valor: unknown): number {
  if (!valorIndiceEsLegitimo(valor)) return 0
  const n = Number(valor)
  return Math.max(0, Math.min(100, Math.round(n)))
}

/** Normaliza delta semanal; null/undefined/NaN → 0 (admite negativos). */
export function sanitizarVariacion(valor: unknown): number {
  if (valor == null) return 0
  const n = Number(valor)
  return Number.isFinite(n) ? Math.round(n) : 0
}

/** Resuelve índice preservando ausencia de datos vs. puntaje real (incluido 0). */
export function resolverIndiceSalud(indice?: IndiceSaludInput): IndiceSalud {
  const tieneDatos = indiceTieneDatosLegitimos(indice)
  const valor = tieneDatos ? sanitizarValorIndice(indice?.valor) : 0
  const variacion = tieneDatos ? sanitizarVariacion(indice?.variacion) : 0

  return {
    valor,
    tieneDatos,
    variacion,
    esPositiva: indice?.esPositiva ?? variacion >= 0,
  }
}

/** @deprecated Usar resolverIndiceSalud */
export const normalizarIndiceSalud = resolverIndiceSalud

export function getAdherenciaLabel(valor: number, tieneDatos = true): string {
  if (!tieneDatos) return ETIQUETA_SIN_DATOS
  if (valor >= 85) return "Cumplimiento alto"
  if (valor >= 60) return "Cumplimiento moderado"
  return "Cumplimiento bajo"
}

export function getSaludMentalLabel(valor: number, tieneDatos = true): string {
  if (!tieneDatos) return ETIQUETA_SIN_DATOS
  if (valor >= 80) return "Vulnerabilidad baja"
  if (valor >= 60) return "Vulnerabilidad moderada"
  return "Vulnerabilidad alta"
}

export function getEstadoGeneralLabel(
  valor: number,
  adherenciaTieneDatos: boolean,
  saludMentalTieneDatos: boolean,
): string {
  if (!adherenciaTieneDatos || !saludMentalTieneDatos) return ETIQUETA_SIN_DATOS
  if (valor >= 80) return "Estable"
  if (valor >= 60) return "En observación"
  return "Crítico"
}

export function puedeCalcularEstadoGeneral(
  adherencia: Pick<IndiceSalud, "tieneDatos">,
  saludMental: Pick<IndiceSalud, "tieneDatos">,
): boolean {
  return adherencia.tieneDatos && saludMental.tieneDatos
}

export function construirFormulaEstadoGeneral(
  pesos: PesosEstadoGeneral = PESOS_ESTADO_GENERAL,
): string {
  if (
    pesos.adherencia === PESOS_ESTADO_GENERAL.adherencia &&
    pesos.saludMental === PESOS_ESTADO_GENERAL.saludMental
  ) {
    return FORMULA_ESTADO_GENERAL
  }

  return `(Adherencia ${pesos.adherencia}% + Salud Mental ${pesos.saludMental}%)`
}

/** Estado General = (Adherencia × peso) + (Salud Mental × peso), normalizado a /100. */
export function calcularEstadoGeneral(
  adherencia: number,
  saludMental: number,
  pesos: PesosEstadoGeneral = PESOS_ESTADO_GENERAL,
): number {
  return Math.round(
    (sanitizarValorIndice(adherencia) * pesos.adherencia +
      sanitizarValorIndice(saludMental) * pesos.saludMental) /
      100,
  )
}

export function formatearTendenciaSemanal(
  variacion: unknown,
  esPositiva?: boolean,
): { texto: string; esPositiva: boolean } | null {
  const delta = sanitizarVariacion(variacion)
  if (delta === 0) return null

  const positiva = esPositiva ?? delta >= 0
  const magnitud = Math.abs(delta)
  const signo = delta >= 0 ? "+" : "-"
  const flecha = delta >= 0 ? "↑" : "↓"

  return {
    texto: `${flecha} ${signo}${magnitud} pts vs. semana anterior`,
    esPositiva: positiva,
  }
}

export function construirEstadoGeneralDesdeIndices(
  adherencia: IndiceSaludInput,
  saludMental: IndiceSaludInput,
  pesos: PesosEstadoGeneral = PESOS_ESTADO_GENERAL,
): EstadoGeneral {
  const adherenciaResuelta = resolverIndiceSalud(adherencia)
  const saludMentalResuelta = resolverIndiceSalud(saludMental)
  const formulaTexto = construirFormulaEstadoGeneral(pesos)

  if (!puedeCalcularEstadoGeneral(adherenciaResuelta, saludMentalResuelta)) {
    return {
      valor: 0,
      etiqueta: ETIQUETA_SIN_DATOS,
      formulaTexto,
    }
  }

  const valor = calcularEstadoGeneral(
    adherenciaResuelta.valor,
    saludMentalResuelta.valor,
    pesos,
  )

  return {
    valor,
    etiqueta: getEstadoGeneralLabel(
      valor,
      adherenciaResuelta.tieneDatos,
      saludMentalResuelta.tieneDatos,
    ),
    formulaTexto,
  }
}

/** @deprecated Usar getAdherenciaLabel */
export const etiquetaAdherencia = getAdherenciaLabel

/** @deprecated Usar getSaludMentalLabel */
export const etiquetaSaludMental = getSaludMentalLabel

/** @deprecated Usar getEstadoGeneralLabel */
export const etiquetaEstadoGeneral = getEstadoGeneralLabel
