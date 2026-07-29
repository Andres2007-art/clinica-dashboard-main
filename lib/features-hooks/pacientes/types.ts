export interface PacienteListApi {
  id: number
  display_id: string
  full_name: string
  cedula: string
  phone_number?: string
  phone?: string
  mobile?: string
  contact_id?: string
  age: number
  sex: string
  residence: string
  occupation: string
  condition: string
  alert_severity: string
  alert_label: string
  open_alert_count: number
  status: string
  onboarding_status: string
}

export interface BackendListResponse {
  count: number
  limit: number
  offset: number
  patients: PacienteListApi[]
}

export interface CreatePatientResponse {
  id: number
  display_id: string
  status?: string
  onboarding_status?: string
  created_records?: Record<string, unknown>
}

export interface ExtractPdfResponse {
  file_name?: string
  pages?: number
  extracted_text?: string
  fields?: Record<string, unknown>
  missing_fields?: string[]
  confidence?: Record<string, number>
  warnings?: string[]
  medical_order_pdf?: Record<string, unknown>
  extraction?: Record<string, unknown>
}

export interface IntakePreviewResponse {
  file_name?: string
  pages?: number
  extraction?: {
    file_name?: string
    pages?: number
    extracted_text?: string
    fields?: Record<string, unknown>
    missing_fields?: string[]
    confidence?: Record<string, number>
    warnings?: string[]
  }
  merged_fields?: Record<string, unknown>
  extracted_fields?: Record<string, unknown>
  missing_fields?: string[]
  confidence?: Record<string, number>
  warnings?: string[]
  ready_to_save?: boolean
}

export interface CamposClinicosOrden {
  diagnosticoPrincipal: string
  residence: string
  alergias: string
  resumenClinico: string
  tratamientoIndicado: string[]
  indicacionesGenerales: string[]
  seguimientoActivo: string
  nationality: string
  ocupacion: string
}

export interface DemograficosExtraidosOrden {
  nombre: string
  cedula: string
  phoneNumber: string
  fechaNacimiento: string
  edad: number | null
  sexo: "" | "F" | "M"
  nationality: string
  residence: string
  ocupacion: string
}

export interface PerfilDemographicItem {
  label: string
  value: string | number
  compact?: boolean
}

export interface PerfilRegistryItem {
  icon?: string
  title: string
  date?: string
  body: string
}

export interface PerfilAlertItem {
  id: number
  icon?: string
  title: string
  description: string
  severity: string
  severity_label: string
  status: string
  created_at: string
}

export interface PerfilAdherenceItem {
  icon?: string
  title: string
  value: string | number
  description: string
}

export interface PerfilNoteItem {
  icon?: string
  author: string
  priority: string
  summary: string
  items: string[]
}

export interface BackendPatientViewResponse {
  patient: Record<string, unknown>
  demographics?: PerfilDemographicItem[]
  care_plan?: {
    treatment?: string[]
    indications?: string[]
    follow_up?: string[]
    goals?: string[]
    medications?: string[]
    [key: string]: unknown
  }
  tabs?: {
    registry?: PerfilRegistryItem[]
    alerts?: PerfilAlertItem[]
    adherence?: PerfilAdherenceItem[]
    notes?: PerfilNoteItem[]
    measurements?: unknown[]
    timeline?: unknown[]
  }
}

export interface PatientViewUI {
  tabs: NonNullable<BackendPatientViewResponse["tabs"]>
  demographics: PerfilDemographicItem[]
}
