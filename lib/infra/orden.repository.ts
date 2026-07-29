import type { Paciente } from "@/lib/domain/paciente.model"
import type { OrdenMedicaPersistidaResponse } from "@/lib/domain/orden-medica.model"
import {
  mapearCamposClinicosDesdeOrden,
  mapOrdenMedicaToPaciente,
} from "@/lib/features-hooks/pacientes/mappers"
import { API_ENDPOINTS, requestBackend } from "@/lib/infra/api-client"
import { formatearErrorValidacionApi } from "@/lib/infra/api-errors"

function asRecord(value: unknown): Record<string, unknown> {
  return value && typeof value === "object" ? (value as Record<string, unknown>) : {}
}

function parseOrdenResponse(raw: unknown): OrdenMedicaPersistidaResponse {
  const root = asRecord(raw)
  const wrapped = asRecord(root.data ?? root.payload ?? raw)

  // `result` en /orders es el bloque clínico anidado, no un envoltorio genérico.
  const candidato =
    typeof root.patient_id === "number"
      ? (root as unknown as OrdenMedicaPersistidaResponse)
      : typeof wrapped.patient_id === "number"
        ? (wrapped as unknown as OrdenMedicaPersistidaResponse)
        : (root as unknown as OrdenMedicaPersistidaResponse)

  if (candidato.patient_id == null && (candidato.patient as { id?: number } | null)?.id == null) {
    throw new Error("Respuesta inválida al registrar la orden: no se recibió patient_id.")
  }

  return candidato
}

/**
 * Registra paciente nuevo + plan de cuidado desde una orden PDF.
 * Multipart: campo obligatorio `pdf` (+ opcional `contact_id`) hacia doctor/patients.
 */
export async function crearOrdenYRegistrarPaciente(
  file: File,
  opciones?: { contactId?: string },
): Promise<{ paciente: Paciente; orden: OrdenMedicaPersistidaResponse }> {
  const formData = new FormData()
  formData.append("pdf", file, file.name)

  const contactId = opciones?.contactId?.trim()
  if (contactId) {
    formData.append("contact_id", contactId)
  }

  const response = await requestBackend(API_ENDPOINTS.doctor.patients.create, {
    method: "POST",
    body: formData,
  })

  if (!response.ok) {
    let mensaje = `No se pudo registrar la orden médica (HTTP ${response.status}).`
    try {
      const raw = (await response.json()) as unknown
      mensaje = formatearErrorValidacionApi(raw, mensaje)
    } catch {
      // mantener mensaje por defecto
    }
    throw new Error(mensaje)
  }

  const raw = (await response.json()) as unknown
  const orden = parseOrdenResponse(raw)
  const paciente = mapOrdenMedicaToPaciente(orden)

  return { paciente, orden }
}

export { mapearCamposClinicosDesdeOrden }
