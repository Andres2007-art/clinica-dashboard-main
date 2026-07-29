import type { Paciente } from "@/lib/domain/paciente.model"
import {
  aplicarCamposExtraidosPdf,
  mapCreateResponseToPaciente,
  mapearDemograficosDesdePdf,
  mapOrdenMedicaPacienteToUpdatePayload,
  mapPacienteListApiToPaciente,
  mapPacienteToCreatePayload,
  mapPacienteToUpdatePayload,
  mapearCamposClinicosDesdePdf,
  esCedulaPanamaValida,
  esTelefonoPanamaValido,
  camposClinicosCompletos,
  edadAFechaNacimiento,
  normalizarCedulaPanama,
  normalizarTelefonoPanama,
  resolverCamposDesdeIntakePreview,
  transformarViewResponseAPaciente,
} from "@/lib/features-hooks/pacientes/mappers"
import type {
  BackendListResponse,
  BackendPatientViewResponse,
  CreatePatientResponse,
  ExtractPdfResponse,
  IntakePreviewResponse,
  PatientViewUI,
} from "@/lib/features-hooks/pacientes/types"
import { API_ENDPOINTS, requestBackend } from "@/lib/infra/api-client"
import { formatearErrorValidacionApi } from "@/lib/infra/api-errors"

function asNum(value: unknown): number | null {
  if (typeof value === "number" && Number.isFinite(value)) return value
  if (typeof value === "string") {
    const n = parseInt(value.replace(/^p/i, ""), 10)
    if (Number.isFinite(n)) return n
  }
  return null
}

function parseJsonResponse<T>(raw: unknown): T {
  if (!raw || typeof raw !== "object") {
    throw new Error("Respuesta inválida del servidor clínico.")
  }
  const obj = raw as Record<string, unknown>
  return (obj.data ?? obj.result ?? obj.payload ?? raw) as T
}

export async function listarPacientesDoctor(query: string): Promise<BackendListResponse> {
  const response = await requestBackend(`${API_ENDPOINTS.doctor.patients.list}?${query}`)

  if (!response.ok) {
    throw new Error(`Error al listar pacientes: HTTP_${response.status}`)
  }

  const raw = (await response.json()) as unknown
  const payload = parseJsonResponse<BackendListResponse>(raw)

  return {
    count: payload.count ?? 0,
    limit: payload.limit ?? 0,
    offset: payload.offset ?? 0,
    patients: Array.isArray(payload.patients) ? payload.patients : [],
  }
}

export async function obtenerVistaPaciente(
  id: string,
): Promise<{ paciente: Paciente; meta: PatientViewUI } | null> {
  const numericId = asNum(id)
  if (numericId === null) return null

  const [response, listado] = await Promise.all([
    requestBackend(API_ENDPOINTS.doctor.patients.detail(numericId)),
    listarPacientesDoctor("limit=200&offset=0").catch(() => null),
  ])

  if (!response.ok) {
    throw new Error(`Error al cargar perfil de paciente: HTTP_${response.status}`)
  }

  const raw = (await response.json()) as unknown
  const payload = parseJsonResponse<BackendPatientViewResponse>(raw)
  const pacienteListado = listado?.patients.find((item) => item.id === numericId)

  return {
    paciente: transformarViewResponseAPaciente(payload, id, pacienteListado?.condition),
    meta: {
      tabs: payload.tabs ?? {},
      demographics: payload.demographics ?? [],
    },
  }
}

export async function extraerDatosDesdePdf(file: File): Promise<ExtractPdfResponse> {
  const formData = new FormData()
  formData.append("file", file)

  const response = await requestBackend(API_ENDPOINTS.doctor.patients.extractPdf, {
    method: "POST",
    body: formData,
  })

  if (!response.ok) {
    throw new Error(`Fallo en la extracción analítica del PDF: HTTP_${response.status}`)
  }

  const raw = (await response.json()) as unknown
  return parseJsonResponse<ExtractPdfResponse>(raw)
}

export async function obtenerPreviewIntakePaciente(
  file: File,
  payload: Record<string, unknown> = {},
): Promise<IntakePreviewResponse> {
  const formData = new FormData()
  formData.append("payload", JSON.stringify(payload))
  formData.append("file", file)

  const response = await requestBackend(API_ENDPOINTS.doctor.patients.intakePreview, {
    method: "POST",
    body: formData,
  })

  if (!response.ok) {
    throw new Error(`Fallo en el preview de intake del PDF: HTTP_${response.status}`)
  }

  const raw = (await response.json()) as unknown
  return parseJsonResponse<IntakePreviewResponse>(raw)
}

function extraerMensajeErrorApi(raw: unknown, fallback: string): string {
  return formatearErrorValidacionApi(raw, fallback)
}

export async function registrarPaciente(
  nuevo: Omit<Paciente, "id" | "ultimaInteraccion">,
  fileData?: ExtractPdfResponse | IntakePreviewResponse | null,
): Promise<Paciente> {
  const response = await requestBackend(API_ENDPOINTS.doctor.patients.create, {
    method: "POST",
    body: JSON.stringify(mapPacienteToCreatePayload(nuevo, fileData)),
  })

  if (!response.ok) {
    let mensaje = `Error al registrar paciente: HTTP_${response.status}`
    try {
      const raw = (await response.json()) as unknown
      mensaje = extraerMensajeErrorApi(raw, mensaje)
    } catch {
      // mantener mensaje por defecto
    }
    throw new Error(mensaje)
  }

  const raw = (await response.json()) as unknown
  const data = parseJsonResponse<CreatePatientResponse>(raw)

  if (!data?.id) {
    throw new Error("Respuesta inválida al registrar paciente.")
  }

  return mapCreateResponseToPaciente(data, nuevo)
}

export async function actualizarDatosPaciente(id: string, parcial: Partial<Paciente>): Promise<boolean> {
  const numericId = asNum(id)
  if (numericId === null) return false

  const body = JSON.stringify(mapPacienteToUpdatePayload(parcial))

  const patchResponse = await requestBackend(API_ENDPOINTS.doctor.patients.update(numericId), {
    method: "PATCH",
    body,
  })

  if (patchResponse.ok) return true

  const putResponse = await requestBackend(API_ENDPOINTS.doctor.patients.update(numericId), {
    method: "PUT",
    body,
  })

  return putResponse.ok
}

export async function actualizarOrdenMedicaPaciente(id: string, parcial: Partial<Paciente>): Promise<boolean> {
  const numericId = asNum(id)
  if (numericId === null) return false

  const bodyOrden = JSON.stringify(mapOrdenMedicaPacienteToUpdatePayload(parcial))

  const patchOrdenResponse = await requestBackend(API_ENDPOINTS.doctor.patients.update(numericId), {
    method: "PATCH",
    body: bodyOrden,
  })

  if (patchOrdenResponse.ok) return true

  const putOrdenResponse = await requestBackend(API_ENDPOINTS.doctor.patients.update(numericId), {
    method: "PUT",
    body: bodyOrden,
  })

  if (putOrdenResponse.ok) return true

  return actualizarDatosPaciente(id, parcial)
}

/** @deprecated Usar listarPacientesDoctor */
export async function obtenerPacientesDoctor(): Promise<Paciente[]> {
  const listado = await listarPacientesDoctor("limit=100&offset=0")
  return listado.patients.map(mapPacienteListApiToPaciente)
}

/** @deprecated Usar obtenerVistaPaciente */
export async function obtenerPacientePorId(id: string): Promise<Paciente | null> {
  const vista = await obtenerVistaPaciente(id)
  return vista?.paciente ?? null
}

export {
  aplicarCamposExtraidosPdf,
  mapPacienteListApiToPaciente,
  mapearDemograficosDesdePdf,
  mapearCamposClinicosDesdePdf,
  esCedulaPanamaValida,
  esTelefonoPanamaValido,
  camposClinicosCompletos,
  edadAFechaNacimiento,
  normalizarCedulaPanama,
  normalizarTelefonoPanama,
  resolverCamposDesdeIntakePreview,
}
