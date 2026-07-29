import type {
  AlertaApi,
  AlertaUI,
  CargaClinica,
  DashboardBackendResponse,
  DashboardPendingTaskBackend,
  DashboardPriorityPatientBackend,
  Engagement,
  EstadoGeneral,
  IndiceSalud,
  PacientePrioritarioUI,
  PanelDashboardUI,
  ResumenAlertasUI,
  SolicitudPanelUI,
} from "@/lib/features-hooks/panel-clinico/types"
import { severidadBackendAEstadoRiesgo } from "@/lib/domain/alerta.model"
import {
  esPendingTaskSolicitudPaciente,
  ETIQUETAS_ESTADO_SOLICITUD,
  normalizarEstadoSolicitud,
} from "@/lib/domain/solicitud.model"
import { localizarPendingTaskDashboard } from "@/lib/core/localizacion-dashboard"
import {
  formatearFechaEs,
  traducirTextoClinico,
  traducirTituloAlerta,
} from "@/lib/core/localizacion"
import {
  ENGAGEMENT_SIN_DATOS,
  INDICE_SALUD_SIN_DATOS,
} from "@/lib/features-hooks/panel-clinico/empty-states"
import {
  construirEstadoGeneralDesdeIndices,
  PESOS_ESTADO_GENERAL,
  type PesosEstadoGeneral,
} from "@/lib/features-hooks/panel-clinico/seguimiento-general.logic"
import type { SolicitudApi } from "@/lib/features-hooks/solicitudes/types"

function asRecord(value: unknown): Record<string, unknown> {
  return value && typeof value === "object" ? (value as Record<string, unknown>) : {}
}

function asNum(value: unknown, fallback = 0): number {
  const n = Number(value)
  return Number.isFinite(n) ? n : fallback
}

function asText(value: unknown, fallback = ""): string {
  return typeof value === "string" && value.trim() ? value.trim() : fallback
}

function obtenerIniciales(nombre: string): string {
  return nombre
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((parte) => parte[0]?.toUpperCase() ?? "")
    .join("")
}

export function formatearTiempoRelativo(isoDate: string): string {
  const diffMs = Date.now() - new Date(isoDate).getTime()
  const minutos = Math.max(1, Math.floor(diffMs / 60_000))

  if (minutos < 60) {
    return minutos === 1 ? "Hace 1 minuto" : `Hace ${minutos} minutos`
  }

  const horas = Math.floor(minutos / 60)
  if (horas < 24) {
    return horas === 1 ? "Hace 1 hora" : `Hace ${horas} horas`
  }

  const dias = Math.floor(horas / 24)
  return dias === 1 ? "Hace 1 día" : `Hace ${dias} días`
}

function formatearGenero(genero?: "H" | "M" | "F"): string | undefined {
  if (genero === "H" || genero === "M") return "Masculino"
  if (genero === "F") return "Femenino"
  return undefined
}

export function mapearAlertaAUI(api: Partial<AlertaApi>): AlertaUI {
  const estadoUI = severidadBackendAEstadoRiesgo(api.severity ?? "")
  const raw = asRecord(api)

  const nombre = api.patient_name ?? "Paciente No Identificado"
  const patientId = String(api.patient_id ?? "")
  const cedula = asText(
    raw.patient_cedula ?? raw.cedula ?? raw.document_id ?? raw.id_number ?? raw.identification,
  )

  return {
    id: api.id ?? Math.floor(Math.random() * 100000),
    patientId,
    codigoPaciente: cedula,
    nombre,
    edad: api.patient_age,
    genero: api.patient_gender,
    generoLabel: formatearGenero(api.patient_gender),
    titulo: traducirTituloAlerta(api.title ?? "Alerta general"),
    mensaje: traducirTextoClinico(api.description ?? "Sin descripción adicional."),
    estado: estadoUI,
    statusBackend: api.status ?? "OPEN",
    fecha: api.created_at ? formatearFechaEs(api.created_at) : "--/--/----",
    createdAt: api.created_at,
    tiempoRelativo: api.created_at ? formatearTiempoRelativo(api.created_at) : "—",
    iniciales: obtenerIniciales(nombre),
  }
}

export function mapearSolicitudPanelAUI(task: DashboardPendingTaskBackend): SolicitudPanelUI {
  const referenciaTemporal = task.due_at || task.created_at
  const localizado = localizarPendingTaskDashboard(task)

  return {
    id: String(task.id),
    tipo: localizado.tipo,
    taskTypeRaw: task.task_type,
    statusBackend: task.status,
    estado: localizado.estado,
    titulo: localizado.titulo,
    mensaje: localizado.mensaje,
    tiempo: referenciaTemporal ? formatearTiempoRelativo(referenciaTemporal) : "—",
    createdAt: task.created_at,
    pacienteNombre: task.patient_name,
    prioridad: localizado.prioridad,
    esperaRespuesta: task.awaiting_response,
    source: "dashboard",
  }
}

function mapearPrioridadSolicitudPanel(valor?: string | null): string {
  const prioridad = (valor ?? "").toLowerCase()
  if (prioridad.includes("urgent") || prioridad.includes("crit")) return "Urgente"
  if (prioridad.includes("high") || prioridad.includes("alta")) return "Alta"
  if (prioridad.includes("low") || prioridad.includes("baja")) return "Baja"
  return "Normal"
}

function humanizarTipoSolicitudPanel(valor?: string | null): string {
  const limpio = valor?.trim() ?? ""
  if (!limpio) return "Solicitud del paciente"

  return limpio
    .replace(/[_-]+/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .replace(/\b\w/g, (letra) => letra.toUpperCase())
}

export function mapearSolicitudApiAPanelUI(solicitud: SolicitudApi): SolicitudPanelUI {
  const status = normalizarEstadoSolicitud(solicitud.status ?? "pending")
  const referenciaTemporal = solicitud.created_at
  const taskTypeRaw = solicitud.request_type?.trim() || solicitud.title?.trim() || "patient_request"
  const mensaje =
    solicitud.reason?.trim() ||
    solicitud.patient_message?.trim() ||
    solicitud.message?.trim() ||
    solicitud.description?.trim() ||
    "Sin mensaje enviado por el paciente."

  return {
    id: String(solicitud.id),
    tipo: humanizarTipoSolicitudPanel(taskTypeRaw),
    taskTypeRaw,
    statusBackend: solicitud.status ?? "pending",
    estado: ETIQUETAS_ESTADO_SOLICITUD[status],
    titulo: humanizarTipoSolicitudPanel(taskTypeRaw),
    mensaje,
    tiempo: referenciaTemporal ? formatearTiempoRelativo(referenciaTemporal) : "—",
    createdAt: solicitud.created_at,
    pacienteNombre:
      solicitud.patient_full_name?.trim() ||
      solicitud.patient_name?.trim() ||
      "Paciente sin nombre",
    prioridad: mapearPrioridadSolicitudPanel(solicitud.urgency ?? solicitud.priority),
    esperaRespuesta: status === "pending" || status === "in_progress",
    source: "requests",
  }
}

function mapearResumenAlertas(backendData: DashboardBackendResponse): ResumenAlertasUI {
  return {
    severidad: backendData.alert_counts_by_severity,
    categoria: backendData.alert_counts_by_category,
  }
}

function mapearPacientePrioritarioAUI(
  patient: DashboardPriorityPatientBackend,
): PacientePrioritarioUI {
  return {
    patientId: patient.patient_id,
    nombre: patient.full_name,
    onboardingStatus: patient.onboarding_status,
    openAlertCount: patient.open_alert_count,
    highestOpenAlertSeverity: patient.highest_open_alert_severity,
    pendingTaskCount: patient.pending_task_count,
    awaitingPatientResponse: patient.awaiting_patient_response,
    lastPatientMessageAt: patient.last_patient_message_at,
    nextProactiveCheckAt: patient.next_proactive_check_at,
    priorityScore: patient.priority_score,
  }
}

function extraerValorIndice(raw: unknown): number | null {
  if (raw == null) return null
  if (typeof raw === "number") return Number.isFinite(raw) ? raw : null

  const obj = asRecord(raw)
  const candidato = obj.value ?? obj.percent ?? obj.score ?? obj.valor

  if (candidato == null) return null
  if (typeof candidato === "string" && candidato.trim() === "") return null

  const n = Number(candidato)
  return Number.isFinite(n) ? n : null
}

function extraerVariacionIndice(raw: unknown): number {
  if (typeof raw === "number") return 0
  const obj = asRecord(raw)
  return asNum(
    obj.weekly_change ?? obj.week_over_week_change ?? obj.variacion ?? obj.delta ?? obj.change,
    0,
  )
}

function mapearIndiceSalud(raw: unknown): IndiceSalud | null {
  const valorRaw = extraerValorIndice(raw)
  if (valorRaw == null) return null

  const variacion = extraerVariacionIndice(raw)
  const valor = Math.max(0, Math.min(100, Math.round(valorRaw)))

  return {
    valor,
    tieneDatos: true,
    variacion,
    esPositiva: variacion >= 0,
  }
}

function resolverIndiceDesdeBloque(
  bloque: Record<string, unknown>,
  claves: string[],
): IndiceSalud {
  for (const clave of claves) {
    const raw = bloque[clave]
    if (raw == null) continue

    const indice = mapearIndiceSalud(raw)
    if (indice?.tieneDatos) return indice
  }

  return INDICE_SALUD_SIN_DATOS
}

function extraerBloqueSaludPoblacional(backendData: DashboardBackendResponse): Record<string, unknown> {
  const root = backendData as unknown as Record<string, unknown>
  const candidatos = [
    backendData.population_health,
    backendData.health_tracking,
    root.health_indices,
    root.cohort_health,
    root.seguimiento,
    root.population_metrics,
  ]

  for (const candidato of candidatos) {
    if (candidato && typeof candidato === "object") {
      return candidato as Record<string, unknown>
    }
  }

  return root
}

function extraerPesosEstadoGeneral(bloque: Record<string, unknown>): PesosEstadoGeneral {
  return {
    adherencia: asNum(
      bloque.adherence_weight_percent ??
        bloque.adherence_weight ??
        bloque.adherencia_weight_percent ??
        PESOS_ESTADO_GENERAL.adherencia,
      PESOS_ESTADO_GENERAL.adherencia,
    ),
    saludMental: asNum(
      bloque.mental_health_weight_percent ??
        bloque.mental_health_weight ??
        bloque.salud_mental_weight_percent ??
        PESOS_ESTADO_GENERAL.saludMental,
      PESOS_ESTADO_GENERAL.saludMental,
    ),
  }
}

function mapearEngagementDesdeDashboard(backendData: DashboardBackendResponse): Engagement {
  const bloque = extraerBloqueSaludPoblacional(backendData)
  const raw =
    bloque.engagement ??
    bloque.cohort_engagement ??
    (backendData.engagement as unknown)

  if (!raw) return ENGAGEMENT_SIN_DATOS

  const valorRaw = extraerValorIndice(raw)
  if (valorRaw == null || valorRaw <= 0) return ENGAGEMENT_SIN_DATOS

  const valor = Math.max(0, Math.min(100, Math.round(valorRaw)))
  const variacion = extraerVariacionIndice(raw)

  return {
    valor,
    etiqueta: valor >= 80 ? "Participación alta" : valor >= 65 ? "Participación moderada" : "Participación baja",
    variacion,
    esPositiva: variacion >= 0,
    tieneDatos: true,
  }
}

function mapearSeguimientoDesdeDashboard(backendData: DashboardBackendResponse): {
  adherenciaTratamiento: IndiceSalud
  saludMental: IndiceSalud
  estadoGeneral: EstadoGeneral
} {
  const bloque = extraerBloqueSaludPoblacional(backendData)
  const metrics = backendData.metrics as unknown as Record<string, unknown>

  const adherenciaTratamiento = resolverIndiceDesdeBloque(
    { ...metrics, ...bloque },
    [
      "treatment_adherence",
      "adherence",
      "adherencia_tratamiento",
      "clinical_adherence",
      "adherence_percent",
      "treatment_adherence_percent",
    ],
  )

  const saludMental = resolverIndiceDesdeBloque(
    { ...metrics, ...bloque },
    [
      "mental_health",
      "salud_mental",
      "mental_health_index",
      "mental_health_percent",
    ],
  )

  const pesos = extraerPesosEstadoGeneral(bloque)

  return {
    adherenciaTratamiento,
    saludMental,
    estadoGeneral: construirEstadoGeneralDesdeIndices(adherenciaTratamiento, saludMental, pesos),
  }
}

export function mapearDashboardAPIaUI(backendData: DashboardBackendResponse): PanelDashboardUI {
  const {
    metrics,
    clinical_load,
    priority_patients,
    recent_alerts,
    pending_tasks,
  } = backendData
  const pendingTasksSolicitudes = pending_tasks.filter(esPendingTaskSolicitudPaciente)
  const seguimiento = mapearSeguimientoDesdeDashboard(backendData)

  return {
    kpis: {
      totalPacientes: metrics.active_patients,
      pacientesCriticos: metrics.critical_alerts,
      pacientesRiesgo: metrics.risk_alerts,
      alertasInformativas: metrics.informational_alerts,
    },
    cargaClinica: {
      total: clinical_load.open_alerts + clinical_load.pending_tasks,
      porcentajePacientes: clinical_load.affected_active_patient_percent,
      alertas: clinical_load.open_alerts,
      solicitudes: clinical_load.pending_tasks,
    },
    resumenAlertas: mapearResumenAlertas(backendData),
    pacientesPrioritarios: priority_patients.map(mapearPacientePrioritarioAUI),
    alertas: recent_alerts.map((alerta) => mapearAlertaAUI(alerta)),
    solicitudes: pendingTasksSolicitudes.map(mapearSolicitudPanelAUI),
    ...seguimiento,
    engagement: mapearEngagementDesdeDashboard(backendData),
  }
}
