/**
 * Tipos de instrucción del agente según dominio de órdenes (CareNet).
 * Registro de paciente nuevo: POST {API}/doctor/patients con multipart field `pdf`.
 */
export const ORDERS_API_ESTIMATED_BASE = "http://172.20.12.23:8002/api/v1"
export const ORDERS_API_ESTIMATED_ENDPOINTS = {
  create: `${ORDERS_API_ESTIMATED_BASE}/doctor/patients`,
  createForPatient: (patientId: number | string) =>
    `${ORDERS_API_ESTIMATED_BASE}/patients/${patientId}/orders`,
  instructions: (patientId: number | string) =>
    `${ORDERS_API_ESTIMATED_BASE}/patients/${patientId}/instructions`,
  updateInstructionPriority: (
    patientId: number | string,
    orderId: number | string,
    instructionId: number | string,
  ) =>
    `${ORDERS_API_ESTIMATED_BASE}/patients/${patientId}/orders/${orderId}/instructions/${instructionId}`,
  updateInstructionStatus: (
    patientId: number | string,
    orderId: number | string,
    instructionId: number | string,
  ) =>
    `${ORDERS_API_ESTIMATED_BASE}/patients/${patientId}/orders/${orderId}/instructions/${instructionId}/status`,
} as const

export const TIPOS_INSTRUCCION_ORDEN = [
  "medication_adherence",
  "symptom_monitoring",
  "lifestyle_guidance",
  "lab_follow_up",
  "appointment_follow_up",
  "preventive_care",
  "seek_care_guidance",
  "general_check_in",
] as const

export type TipoInstruccionOrden = (typeof TIPOS_INSTRUCCION_ORDEN)[number]

export const MODOS_INTERACCION_INSTRUCCION = [
  "ask",
  "remind",
  "verify",
  "monitor",
  "educate",
  "schedule",
] as const

export type ModoInteraccionInstruccion = (typeof MODOS_INTERACCION_INSTRUCCION)[number]

export type OrdenPacienteCreado = {
  id: number
  contact_id?: string | null
  full_name?: string | null
  cedula?: string | null
  date_of_birth?: string | null
  age?: number | null
  sex?: string | null
  residence?: string | null
  occupation?: string | null
}

export type OrdenStructuredPaciente = {
  nombre?: string | null
  edad?: number | null
  sexo?: string | null
  fecha_nacimiento?: string | null
  cedula?: string | null
  telefono?: string | null
  residencia?: string | null
  ocupacion?: string | null
}

export type OrdenStructuredDomains = {
  paciente?: OrdenStructuredPaciente | null
  diagnostico_principal?: string | null
  alergias?: { tiene_alergias?: boolean; detalle?: string | null } | null
  antecedentes?: {
    personales_patologicos?: string | null
    familiares?: string | null
  } | null
  resumen_clinico?: string | null
  tratamiento_indicado?: {
    medicamentos?: Array<{
      nombre_generico?: string | null
      dosis?: string | null
      frecuencia?: string | null
      via_administracion?: string | null
      presentacion?: string | null
      indicacion_adicional?: string | null
    }>
    tratamientos_no_farmacologicos?: string[]
  } | null
  monitoreo_y_control?: string | null
  indicaciones_generales?: string[] | null
  seguimiento?: string | null
  seguimiento_activo?: string | string[] | null
}

export type OrdenResultBlock = {
  structured_domains?: OrdenStructuredDomains | null
  patient_context?: {
    full_name?: string | null
    cedula?: string | null
    phone_number?: string | null
    date_of_birth?: string | null
    sex?: string | null
    residence?: string | null
    occupation?: string | null
  } | null
  primary_diagnosis?: string | null
  clinical_summary?: string | null
  instructions?: Array<Record<string, unknown>>
}

/** Respuesta de POST /orders (crear paciente + plan desde PDF). */
export type OrdenMedicaPersistidaResponse = {
  patient_id: number
  patient_created?: boolean
  patient?: OrdenPacienteCreado | null
  instruction_set_id?: number
  instructions_created?: number
  measurements_created?: number
  measurement_ids?: number[]
  clinical_order_url?: string | null
  structured_domains?: OrdenStructuredDomains | null
  result?: OrdenResultBlock | null
  clinical_adherence?: Record<string, unknown>
  lab_analysis_job_id?: string | null
  lab_alert_analysis_enqueued?: boolean
  projection_warnings?: string[]
}
