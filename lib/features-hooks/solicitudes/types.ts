export type UrgenciaSolicitud = "urgent" | "high" | "normal" | "low"

export type EstadoSolicitud =
  | "pending"
  | "in_progress"
  | "approved"
  | "denied"
  | "completed"
  | "cancelled"

export type EstadoSolicitudResumen = "pending" | "approved" | "denied"

export type DecisionSolicitud = "approved" | "denied"

export interface SolicitudApi {
  id: number
  patient_id?: number | null
  patient_name?: string | null
  patient_full_name?: string | null
  request_type?: string | null
  title?: string | null
  reason?: string | null
  urgency?: string | null
  priority?: string | null
  status?: string | null
  patient_message?: string | null
  message?: string | null
  description?: string | null
  doctor_note?: string | null
  created_at: string
  updated_at?: string | null
}

export interface SolicitudUI {
  id: number
  patientId: number
  patientName: string
  /** Tipo crudo del backend (`task_type` / `request_type`). */
  requestTypeRaw: string
  requestType: string
  urgency: UrgenciaSolicitud
  status: EstadoSolicitud
  statusResumen: EstadoSolicitudResumen
  patientMessage: string
  doctorNote: string | null
  createdAt: string
  fechaFormateada: string
}

export type FiltroEstado = "todas" | EstadoSolicitudResumen

export type FiltroUrgencia = "todas" | UrgenciaSolicitud

export const ORDEN_URGENCIA: Record<UrgenciaSolicitud, number> = {
  urgent: 0,
  high: 1,
  normal: 2,
  low: 3,
}

export const ETIQUETAS_URGENCIA: Record<UrgenciaSolicitud, string> = {
  urgent: "Urgente",
  high: "Alto",
  normal: "Normal",
  low: "Bajo",
}

export const ETIQUETAS_ESTADO: Record<EstadoSolicitud, string> = {
  pending: "Pendiente",
  in_progress: "En gestión",
  approved: "Aprobado",
  denied: "Denegado",
  completed: "Completado",
  cancelled: "Cancelado",
}

export const ETIQUETAS_ESTADO_RESUMEN: Record<EstadoSolicitudResumen, string> = {
  pending: "Pendiente",
  approved: "Aprobada",
  denied: "Denegada",
}
