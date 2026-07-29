import { localizarPendingTaskDashboard } from "@/lib/core/localizacion-dashboard"
import { normalizarEstadoSolicitud, resumirEstadoSolicitud } from "@/lib/domain/solicitud.model"
import type { DashboardPendingTaskBackend } from "@/lib/features-hooks/panel-clinico/types"
import type { SolicitudApi, SolicitudUI, UrgenciaSolicitud } from "@/lib/features-hooks/solicitudes/types"
import { formatearFechaSolicitud } from "@/lib/features-hooks/solicitudes/utils"

function mapearPrioridadAUrgencia(priority: string): UrgenciaSolicitud {
  const valor = priority.toLowerCase()
  if (valor.includes("urgent") || valor.includes("crit")) return "urgent"
  if (valor.includes("high") || valor.includes("alta")) return "high"
  if (valor.includes("low") || valor.includes("baja")) return "low"
  return "normal"
}

function humanizarTipoSolicitud(valor: string): string {
  const limpio = valor.trim()
  if (!limpio) return "Solicitud del paciente"

  return limpio
    .replace(/[_-]+/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .replace(/\b\w/g, (letra) => letra.toUpperCase())
}

export function mapearPendingTaskASolicitudUI(task: DashboardPendingTaskBackend): SolicitudUI {
  const taskType = task.task_type ?? ""
  const localizado = localizarPendingTaskDashboard(task)

  return {
    id: task.id,
    patientId: task.patient_id,
    patientName: task.patient_name,
    requestTypeRaw: taskType,
    requestType: localizado.tipo,
    urgency: mapearPrioridadAUrgencia(task.priority),
    status: normalizarEstadoSolicitud(task.status),
    statusResumen: resumirEstadoSolicitud(normalizarEstadoSolicitud(task.status)),
    patientMessage: localizado.mensaje,
    doctorNote: null,
    createdAt: task.created_at,
    fechaFormateada: formatearFechaSolicitud(task.created_at),
  }
}

export function mapearSolicitudApiAUI(solicitud: SolicitudApi): SolicitudUI {
  const requestTypeRaw = solicitud.request_type?.trim() || solicitud.title?.trim() || "patient_request"
  const mensaje =
    solicitud.reason?.trim() ||
    solicitud.patient_message?.trim() ||
    solicitud.message?.trim() ||
    solicitud.description?.trim() ||
    "Sin mensaje enviado por el paciente."
  const status = normalizarEstadoSolicitud(solicitud.status ?? "pending")
  const prioridad = solicitud.urgency ?? solicitud.priority ?? "normal"

  return {
    id: solicitud.id,
    patientId: solicitud.patient_id ?? 0,
    patientName:
      solicitud.patient_full_name?.trim() ||
      solicitud.patient_name?.trim() ||
      "Paciente sin nombre",
    requestTypeRaw,
    requestType: humanizarTipoSolicitud(requestTypeRaw),
    urgency: mapearPrioridadAUrgencia(prioridad),
    status,
    statusResumen: resumirEstadoSolicitud(status),
    patientMessage: mensaje,
    doctorNote: solicitud.doctor_note?.trim() || null,
    createdAt: solicitud.created_at,
    fechaFormateada: formatearFechaSolicitud(solicitud.created_at),
  }
}
