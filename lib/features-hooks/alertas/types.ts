export type FiltrosAlertasClinicas = {
  status?: string
  severity?: string
  patient_id?: number
  limit: number
  offset: number
}

export interface AlertaBackend {
  id: number
  patient_id: number
  patient_name: string
  alert_type: string
  severity: string
  status: string
  title: string
  description: string
  open_task_count?: number
  created_at: string
  resolved_at?: string | null
}

export interface AlertasListadoBackendResponse {
  count: number
  limit: number
  offset: number
  alerts: AlertaBackend[]
}

export type AlertaBandejaUI = {
  id: number
  patientId: string
  codigoPaciente: string
  nombre: string
  titulo: string
  mensaje: string
  estado: "critico" | "riesgo" | "estable" | "informativo"
  statusBackend: "open" | "closed"
  fecha: string
  fechaImagen: string
}
