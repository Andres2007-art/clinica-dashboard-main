/**
 * Dominio de solicitudes de paciente (Patient Requests).
 * Referencia: docs/dominio-solicitudes-paciente.md
 */

export type EstadoSolicitudDominio =
  | "pending"
  | "in_progress"
  | "approved"
  | "denied"
  | "completed"
  | "cancelled"

export type EstadoSolicitudResumen = "pending" | "approved" | "denied"

export const NOTA_DEFAULT_APROBAR = "Aprobado por el médico."
export const NOTA_DEFAULT_DENEGAR = "Denegado por el médico."

const TIPOS_SOLICITUD_PACIENTE_DESDE_PENDING_TASK = new Set([
  "appointment_request",
  "care_plan_change",
  "doctor_contact",
  "lab_review",
  "patient_message",
  "patient_question",
  "patient_request",
  "refill_request",
  "symptom_report",
  "whatsapp_message",
])

const TIPOS_TAREA_CLINICA_NO_SOLICITUD = new Set([
  "care_instruction",
  "clinical_follow_up",
  "follow_up",
  "lab_follow_up",
  "medication_adherence",
])

function normalizarTipoBackend(valor: string): string {
  return valor.toLowerCase().trim().replace(/[\s-]+/g, "_")
}

export function normalizarEstadoSolicitud(statusRaw: string): EstadoSolicitudDominio {
  const valor = statusRaw.toLowerCase().trim()
  if (valor === "approved" || valor === "resolved") return "approved"
  if (valor === "denied" || valor === "rejected") return "denied"
  if (valor === "in_progress" || valor === "progress") return "in_progress"
  if (valor === "completed" || valor === "closed") return "completed"
  if (valor === "cancelled" || valor === "canceled") return "cancelled"
  return "pending"
}

/** Toda solicitud con resumen pendiente sigue abierta para revisión clínica. */
export function solicitudRequiereAtencion(status: EstadoSolicitudDominio): boolean {
  return resumirEstadoSolicitud(status) === "pending"
}

/** Toda solicitud pendiente debe poder aprobarse o denegarse desde la bandeja. */
export function solicitudRequiereDecisionMedica(status: EstadoSolicitudDominio): boolean {
  return solicitudRequiereAtencion(status)
}

export function esSolicitudContactoMedico(requestTypeRaw: string): boolean {
  return normalizarTipoBackend(requestTypeRaw) === "doctor_contact"
}

/**
 * `pending_tasks` es el proxy actual del backend, pero la bandeja solo debe
 * mostrar solicitudes iniciadas por paciente (chat/app/WhatsApp), no tareas del plan.
 */
export function esPendingTaskSolicitudPaciente(task: {
  task_type?: string
  title?: string
  objective?: string
}): boolean {
  const tipo = normalizarTipoBackend(task.task_type ?? "")

  if (TIPOS_TAREA_CLINICA_NO_SOLICITUD.has(tipo)) return false
  if (TIPOS_SOLICITUD_PACIENTE_DESDE_PENDING_TASK.has(tipo)) return true
  if (/(whatsapp|patient_message|patient_request|patient_question)/.test(tipo)) return true

  const contenido = `${task.title ?? ""} ${task.objective ?? ""}`.toLowerCase()
  if (/\b(care instruction|clinical follow.?up|follow up|medication adherence)\b/.test(contenido)) {
    return false
  }

  return /\b(whatsapp|patient message|patient request|paciente solicita|solicitud del paciente|consulta del paciente)\b/.test(
    contenido,
  )
}

export function resumirEstadoSolicitud(status: EstadoSolicitudDominio): EstadoSolicitudResumen {
  if (status === "approved" || status === "completed") return "approved"
  if (status === "denied" || status === "cancelled") return "denied"
  return "pending"
}

export function resolverNotaDecision(
  nota: string | undefined,
  decision: "approved" | "denied",
): string {
  const limpia = nota?.trim()
  if (limpia) return limpia
  return decision === "approved" ? NOTA_DEFAULT_APROBAR : NOTA_DEFAULT_DENEGAR
}

export const ETIQUETAS_ESTADO_SOLICITUD: Record<EstadoSolicitudDominio, string> = {
  pending: "Pendiente",
  in_progress: "En gestión",
  approved: "Aprobado",
  denied: "Denegado",
  completed: "Completado",
  cancelled: "Cancelado",
}

export const ETIQUETAS_ESTADO_SOLICITUD_RESUMEN: Record<EstadoSolicitudResumen, string> = {
  pending: "Pendiente",
  approved: "Aprobada",
  denied: "Denegada",
}
