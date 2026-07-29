/**
 * Traducción de campos en inglés del endpoint GET /doctor/dashboard → pending_tasks[].
 * Punto único de localización por identificador de campo del backend.
 */
import {
  ETIQUETAS_ESTADO_SOLICITUD,
  normalizarEstadoSolicitud,
} from "@/lib/domain/solicitud.model"
import type { DashboardPendingTaskBackend } from "@/lib/features-hooks/panel-clinico/types"
import { traducirTextoClinico, traducirTipoSolicitud } from "@/lib/core/localizacion"

export type CampoPendingTaskDashboard =
  | "title"
  | "objective"
  | "task_type"
  | "status"
  | "priority"

/** Mapas exactos por campo (`campo` → texto backend → español). */
const TEXTO_EXACTO_POR_CAMPO: Record<CampoPendingTaskDashboard, Record<string, string>> = {
  title: {
    "Doctor contact request": "Solicitud de contacto con el médico",
    "Appointment request": "Solicitud de cita",
    "Awaiting patient response": "Esperando respuesta del paciente",
  },
  objective: {
    "Please confirm whether you have checked your blood sugar at home this week.":
      "Confirme si ha medido su glucosa en casa esta semana.",
    "Please share any changes in diet, exercise, or weight since your last lab test.":
      "Indique cambios en dieta, ejercicio o peso desde su último análisis de laboratorio.",
    "The patient needs to schedule a follow-up appointment.":
      "El paciente debe agendar una cita de seguimiento.",
    "Ask how her glucosa en sangre has been over the past 1–2 weeks, especially whether she has had any recent high readings if she checks at home.":
      "Preguntar cómo ha estado la glucosa en sangre durante las últimas 1–2 semanas, especialmente si la paciente ha tenido lecturas altas recientes al medirla en casa.",
    "Ask how her glucosa en sangre has been over the past 1-2 weeks, especially whether she has had any recent high readings if she checks at home.":
      "Preguntar cómo ha estado la glucosa en sangre durante las últimas 1–2 semanas, especialmente si la paciente ha tenido lecturas altas recientes al medirla en casa.",
    "Ask how her blood sugar has been over the past 1–2 weeks, especially whether she has had any recent high readings if she checks at home.":
      "Preguntar cómo ha estado la glucosa en sangre durante las últimas 1–2 semanas, especialmente si la paciente ha tenido lecturas altas recientes al medirla en casa.",
    "Ask how her blood sugar has been over the past 1-2 weeks, especially whether she has had any recent high readings if she checks at home.":
      "Preguntar cómo ha estado la glucosa en sangre durante las últimas 1–2 semanas, especialmente si la paciente ha tenido lecturas altas recientes al medirla en casa.",
  },
  task_type: {},
  status: {
    open: "Pendiente",
    pending: "Pendiente",
    in_progress: "En gestión",
    progress: "En gestión",
    approved: "Aprobado",
    resolved: "Aprobado",
    denied: "Denegado",
    rejected: "Denegado",
    completed: "Completado",
    closed: "Completado",
    cancelled: "Cancelado",
    canceled: "Cancelado",
  },
  priority: {
    urgent: "Urgente",
    high: "Alta",
    normal: "Normal",
    low: "Baja",
    medium: "Normal",
  },
}

const REEMPLAZOS_OBJETIVO_SOLICITUD: Array<[RegExp, string]> = [
  [
    /^Ask how (?:her|his|their) (?:blood sugar|glucosa en sangre) has been over the past 1[–-]2 weeks, especially whether (?:she|he|they) has(?: had)? any recent high readings if (?:she|he|they) checks at home\.?$/i,
    "Preguntar cómo ha estado la glucosa en sangre durante las últimas 1–2 semanas, especialmente si la paciente ha tenido lecturas altas recientes al medirla en casa.",
  ],
  [
    /^Ask how (?:her|his|their) (?:blood sugar|glucosa en sangre) has been over the past (\d+)[–-](\d+) weeks/i,
    "Preguntar cómo ha estado la glucosa en sangre durante las últimas $1–$2 semanas",
  ],
  [/^Ask how\b/i, "Preguntar cómo"],
  [/\bespecially whether\b/gi, "especialmente si"],
  [/\bhas had any recent high readings\b/gi, "ha tenido lecturas altas recientes"],
  [/\bif she checks at home\b/gi, "al medirla en casa"],
  [/\bif he checks at home\b/gi, "al medirla en casa"],
  [/\bover the past 1[–-]2 weeks\b/gi, "durante las últimas 1–2 semanas"],
  [/\bover the past\b/gi, "durante las últimas"],
  [/\brecent high readings\b/gi, "lecturas altas recientes"],
  [/\bhigh readings\b/gi, "lecturas altas"],
]

const REEMPLAZOS_TITULO_SOLICITUD: Array<[RegExp, string]> = [
  [/^doctor contact/i, "Contacto con el médico"],
  [/^appointment request/i, "Solicitud de cita"],
  [/^awaiting patient response$/i, "Esperando respuesta del paciente"],
]

function normalizarClaveCampo(valor: string): string {
  return valor.trim().toLowerCase()
}

function traducirPrioridadPendingTask(valor: string): string {
  const clave = normalizarClaveCampo(valor)
  if (TEXTO_EXACTO_POR_CAMPO.priority[clave]) return TEXTO_EXACTO_POR_CAMPO.priority[clave]
  if (clave.includes("urgent") || clave.includes("crit")) return "Urgente"
  if (clave.includes("high") || clave.includes("alta")) return "Alta"
  if (clave.includes("medium") || clave.includes("media")) return "Normal"
  if (clave.includes("low") || clave.includes("baja")) return "Baja"
  if (clave.includes("normal")) return "Normal"
  return traducirTextoClinico(valor)
}

function traducirEstadoPendingTask(valor: string): string {
  const clave = normalizarClaveCampo(valor)
  if (TEXTO_EXACTO_POR_CAMPO.status[clave]) return TEXTO_EXACTO_POR_CAMPO.status[clave]
  const normalizado = normalizarEstadoSolicitud(valor)
  return ETIQUETAS_ESTADO_SOLICITUD[normalizado]
}

function traducirTituloPendingTask(valor: string): string {
  const limpio = valor.trim()
  if (!limpio) return valor

  if (TEXTO_EXACTO_POR_CAMPO.title[limpio]) return TEXTO_EXACTO_POR_CAMPO.title[limpio]
  if (TEXTO_EXACTO_POR_CAMPO.objective[limpio]) return TEXTO_EXACTO_POR_CAMPO.objective[limpio]

  for (const [patron, reemplazo] of REEMPLAZOS_TITULO_SOLICITUD) {
    if (patron.test(limpio)) return reemplazo
  }

  const conPatrones = aplicarReemplazosObjetivo(limpio)
  if (conPatrones !== limpio) return conPatrones

  return traducirTextoClinico(limpio)
}

function aplicarReemplazosObjetivo(texto: string): string {
  let resultado = texto
  for (const [patron, reemplazo] of REEMPLAZOS_OBJETIVO_SOLICITUD) {
    resultado = resultado.replace(patron, reemplazo)
  }
  return resultado
}

function traducirObjectivePendingTask(valor: string): string {
  const limpio = valor.trim()
  if (!limpio) return valor

  if (TEXTO_EXACTO_POR_CAMPO.objective[limpio]) return TEXTO_EXACTO_POR_CAMPO.objective[limpio]

  const conPatrones = aplicarReemplazosObjetivo(limpio)
  if (conPatrones !== limpio) return conPatrones

  return traducirTextoClinico(limpio)
}

/** Traduce un campo de pending_tasks según su identificador en el contrato del dashboard. */
export function traducirCampoPendingTaskDashboard(
  campo: CampoPendingTaskDashboard,
  valor: string,
): string {
  if (!valor?.trim()) return valor ?? ""

  switch (campo) {
    case "task_type":
      return traducirTipoSolicitud(valor)
    case "status":
      return traducirEstadoPendingTask(valor)
    case "priority":
      return traducirPrioridadPendingTask(valor)
    case "title":
      return traducirTituloPendingTask(valor)
    case "objective":
      return traducirObjectivePendingTask(valor)
    default:
      return valor
  }
}

/** Etiqueta de estado visible en widgets del panel (status + bandera awaiting_response). */
export function traducirEtiquetaEstadoPendingTask(
  status: string,
  awaitingResponse = false,
): string {
  if (awaitingResponse) return "Pendiente respuesta"
  return traducirEstadoPendingTask(status)
}

export type PendingTaskLocalizado = {
  tipo: string
  titulo: string
  mensaje: string
  estado: string
  prioridad: string
}

/** Localiza todos los textos visibles de una solicitud del dashboard. */
export function localizarPendingTaskDashboard(
  task: DashboardPendingTaskBackend,
): PendingTaskLocalizado {
  const mensajeRaw = task.objective?.trim() || task.title?.trim() || ""

  return {
    tipo: traducirCampoPendingTaskDashboard("task_type", task.task_type),
    titulo: traducirCampoPendingTaskDashboard("title", task.title),
    mensaje: traducirCampoPendingTaskDashboard("objective", mensajeRaw),
    estado: traducirEtiquetaEstadoPendingTask(task.status, task.awaiting_response),
    prioridad: traducirCampoPendingTaskDashboard("priority", task.priority),
  }
}
