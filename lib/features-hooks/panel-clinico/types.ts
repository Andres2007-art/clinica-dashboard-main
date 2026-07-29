// Contrato de datos del panel clínico (API ↔ UI)

export interface AlertaApi {
  id: number
  patient_id: number
  patient_name: string
  patient_age?: number
  patient_gender?: "H" | "M" | "F"
  alert_type: string
  severity: string
  status: "open" | "closed" | "OPEN" | "RESOLVED" | "CLOSED" | string
  title: string
  description: string
  open_task_count?: number
  created_at: string
}

export interface AlertaUI {
  id: number
  patientId: string
  codigoPaciente: string
  nombre: string
  edad?: number
  genero?: "H" | "M" | "F"
  titulo: string
  mensaje: string
  estado: "critico" | "riesgo" | "estable" | "informativo"
  statusBackend: string
  fecha: string
  createdAt?: string
  tiempoRelativo: string
  iniciales: string
  generoLabel?: string
}

export interface KpiPanelState {
  totalPacientes: number
  pacientesCriticos: number
  pacientesRiesgo: number
  alertasInformativas: number
}

export interface IndiceSalud {
  valor: number
  /** true cuando el backend entregó un valor numérico evaluable (incluye 0 real). */
  tieneDatos: boolean
  /** @deprecated Derivado en UI con getAdherenciaLabel / getSaludMentalLabel */
  etiqueta?: string
  variacion: number
  esPositiva: boolean
}

/** Entrada tolerante para índices clínicos (parcial, null o indefinida). */
export type IndiceSaludInput = Partial<IndiceSalud> | null | undefined

export interface EstadoGeneral {
  valor: number
  etiqueta: string
  formulaTexto: string
}

export interface CargaClinica {
  total: number
  porcentajePacientes: number
  solicitudes: number
  alertas: number
}

export interface DashboardMetricsBackend {
  active_patients: number
  open_alerts: number
  critical_alerts: number
  risk_alerts: number
  informational_alerts: number
  pending_tasks: number
  awaiting_patient_response: number
  high_priority_tasks: number
}

export interface DashboardClinicalLoadBackend {
  open_alerts: number
  pending_tasks: number
  high_priority_tasks: number
  awaiting_patient_response: number
  patients_with_open_alerts: number
  patients_with_pending_tasks: number
  affected_active_patient_percent: number
}

export interface DashboardAlertCountsBySeverityBackend {
  critical: number
  high: number
  risk: number
  medium: number
  low: number
  informational: number
  unknown: number
}

export interface DashboardAlertCountsByCategoryBackend {
  critical: number
  risk: number
  informational: number
  unknown: number
}

export interface DashboardRecentAlertBackend {
  id: number
  patient_id: number
  patient_name: string
  alert_type: string
  severity: string
  status: string
  title: string
  description: string
  created_at: string
}

export interface DashboardPendingTaskBackend {
  id: number
  patient_id: number
  patient_name: string
  task_type: string
  status: string
  priority: string
  title: string
  objective: string
  due_at: string
  awaiting_response: boolean
  attempts: number
  max_attempts: number
  created_at: string
}

export interface DashboardPriorityPatientBackend {
  patient_id: number
  full_name: string
  onboarding_status: string
  open_alert_count: number
  highest_open_alert_severity: string | null
  pending_task_count: number
  awaiting_patient_response: boolean
  last_patient_message_at: string | null
  next_proactive_check_at: string | null
  priority_score: number
}

export interface DashboardBackendResponse {
  generated_at: string
  metrics: DashboardMetricsBackend
  alert_counts_by_severity: DashboardAlertCountsBySeverityBackend
  alert_counts_by_category: DashboardAlertCountsByCategoryBackend
  clinical_load: DashboardClinicalLoadBackend
  priority_patients: DashboardPriorityPatientBackend[]
  recent_alerts: DashboardRecentAlertBackend[]
  pending_tasks: DashboardPendingTaskBackend[]
  /** Campos opcionales no tipados estrictamente en OpenAPI v1. */
  population_health?: Record<string, unknown>
  health_tracking?: Record<string, unknown>
  engagement?: Record<string, unknown>
}

export interface ResumenAlertasUI {
  severidad: DashboardAlertCountsBySeverityBackend
  categoria: DashboardAlertCountsByCategoryBackend
}

export interface PacientePrioritarioUI {
  patientId: number
  nombre: string
  onboardingStatus: string
  openAlertCount: number
  highestOpenAlertSeverity: string | null
  pendingTaskCount: number
  awaitingPatientResponse: boolean
  lastPatientMessageAt: string | null
  nextProactiveCheckAt: string | null
  priorityScore: number
}

export interface PanelDashboardUI {
  kpis: KpiPanelState
  cargaClinica: CargaClinica
  resumenAlertas: ResumenAlertasUI
  pacientesPrioritarios: PacientePrioritarioUI[]
  alertas: AlertaUI[]
  solicitudes: SolicitudPanelUI[]
  adherenciaTratamiento: IndiceSalud
  saludMental: IndiceSalud
  estadoGeneral: EstadoGeneral
  engagement: Engagement
}

export interface SolicitudPanelUI {
  id: string
  tipo: string
  taskTypeRaw?: string
  statusBackend?: string
  estado: string
  titulo: string
  mensaje: string
  tiempo: string
  createdAt?: string
  pacienteNombre?: string
  prioridad?: string
  esperaRespuesta?: boolean
  source?: "dashboard" | "requests"
}

export interface Engagement {
  valor: number
  etiqueta: string
  variacion: number
  esPositiva: boolean
  /** false cuando no hay métrica real del backend (placeholder 1 / "-"). */
  tieneDatos?: boolean
}

/** @deprecated Usar SolicitudPanelUI */
export type SolicitudWhatsappUI = SolicitudPanelUI

export interface PanelClinicoData {
  kpis: KpiPanelState
  adherenciaTratamiento: IndiceSalud
  saludMental: IndiceSalud
  estadoGeneral: EstadoGeneral
  cargaClinica: CargaClinica
  engagement: Engagement
  alertas: AlertaApi[]
  solicitudesWhatsApp: SolicitudPanelUI[]
}
