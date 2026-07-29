import { resolverNotaDecision } from "@/lib/domain/solicitud.model"
import { mapearSolicitudApiAUI } from "@/lib/features-hooks/solicitudes/mappers"
import type { DecisionSolicitud, SolicitudApi, SolicitudUI } from "@/lib/features-hooks/solicitudes/types"
import { RequestsService } from "@/lib/infra/api-client"

export interface ListadoSolicitudes {
  solicitudes: SolicitudUI[]
  totalPendientes: number
}

function intentarParseJsonString(payload: unknown): unknown {
  if (typeof payload !== "string") return payload

  const text = payload.trim()
  if (!text) return payload

  if (!(text.startsWith("[") || text.startsWith("{"))) return payload

  try {
    return JSON.parse(text) as unknown
  } catch {
    return payload
  }
}

function intentarParseTextoJson(texto: string): unknown {
  const limpio = texto.trim()
  if (!limpio) return ""

  try {
    return JSON.parse(limpio) as unknown
  } catch {
    return limpio
  }
}

function extraerListaSolicitudes(payload: unknown): SolicitudApi[] {
  const normalizado = intentarParseJsonString(payload)
  if (Array.isArray(normalizado)) return normalizado as SolicitudApi[]
  if (!normalizado || typeof normalizado !== "object") return []

  const obj = normalizado as Record<string, unknown>
  const candidatos = [obj.data, obj.result, obj.payload, obj.items, obj.requests, normalizado]

  for (const candidatoCrudo of candidatos) {
    const candidato = intentarParseJsonString(candidatoCrudo)

    if (Array.isArray(candidato)) return candidato as SolicitudApi[]

    if (candidato && typeof candidato === "object") {
      const nested = candidato as Record<string, unknown>
      const nestedCandidates = [nested.items, nested.requests, nested.data, nested.payload, nested.result]

      for (const nestedCandidateCrudo of nestedCandidates) {
        const nestedCandidate = intentarParseJsonString(nestedCandidateCrudo)
        if (Array.isArray(nestedCandidate)) return nestedCandidate as SolicitudApi[]
      }
    }
  }

  return []
}

export async function obtenerSolicitudesCrudas(): Promise<SolicitudApi[]> {
  const response = await RequestsService.obtenerSolicitudes()

  if (!response.ok) {
    throw new Error("No se pudieron consultar las solicitudes del servidor clínico.")
  }

  const payload = intentarParseTextoJson(await response.text())
  return extraerListaSolicitudes(payload)
}

function extraerMensajeError(payload: unknown): string | null {
  if (!payload || typeof payload !== "object") return null

  const obj = payload as Record<string, unknown>
  const detail = obj.detail

  if (typeof detail === "string" && detail.trim()) return detail
  if (Array.isArray(detail)) {
    const mensajes = detail
      .map((item) => {
        if (!item || typeof item !== "object") return null
        const mensaje = (item as Record<string, unknown>).msg
        return typeof mensaje === "string" ? mensaje : null
      })
      .filter(Boolean)

    if (mensajes.length > 0) return mensajes.join(". ")
  }

  const message = obj.message
  return typeof message === "string" && message.trim() ? message : null
}

export async function obtenerSolicitudes(): Promise<ListadoSolicitudes> {
  const solicitudes = (await obtenerSolicitudesCrudas()).map(mapearSolicitudApiAUI)
  const totalPendientes = solicitudes.filter((solicitud) => solicitud.statusResumen === "pending").length

  return { solicitudes, totalPendientes }
}

export async function decidirSolicitud(
  id: number,
  decision: DecisionSolicitud,
  nota: string | undefined,
): Promise<string> {
  const doctorNote = resolverNotaDecision(nota, decision)
  const response =
    decision === "approved"
      ? await RequestsService.aprobarSolicitud(id, doctorNote)
      : await RequestsService.denegarSolicitud(id, doctorNote)

  if (response.ok) return doctorNote

  let mensaje = "No se pudo registrar la decisi\u00f3n en el servidor cl\u00ednico."

  try {
    const payload = (await response.json()) as unknown
    mensaje = extraerMensajeError(payload) ?? mensaje
  } catch {
    // Respuesta no JSON; se conserva el mensaje gen\u00e9rico.
  }

  throw new Error(mensaje)
}
