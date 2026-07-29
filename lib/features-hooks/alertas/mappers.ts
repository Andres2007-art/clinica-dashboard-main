import {
  formatearFechaHoraEs,
  traducirTextoClinico,
  traducirTituloAlerta,
} from "@/lib/core/localizacion"
import { segmentoAlertaASeveridadBackend } from "@/lib/domain/alerta.model"
import type { AlertaApi } from "@/lib/features-hooks/panel-clinico/types"
import { mapearAlertaAUI } from "@/lib/features-hooks/panel-clinico/mappers"
import type {
  AlertaBackend,
  AlertaBandejaUI,
  AlertasListadoBackendResponse,
} from "@/lib/features-hooks/alertas/types"

function asRecord(value: unknown): Record<string, unknown> {
  return value && typeof value === "object" ? (value as Record<string, unknown>) : {}
}

function asNum(value: unknown, fallback = 0): number {
  const n = Number(value)
  return Number.isFinite(n) ? n : fallback
}

function normalizarStatusBackend(status: string): "open" | "closed" {
  const value = status.toLowerCase()
  if (value === "closed" || value === "resolved") return "closed"
  return "open"
}

export function segmentoASeveridadBackend(
  segmento: "todos" | "critico" | "riesgo" | "informativo",
): string | undefined {
  return segmentoAlertaASeveridadBackend(segmento)
}

export function parsearListadoAlertas(raw: unknown): AlertasListadoBackendResponse {
  const obj = asRecord(raw)
  const wrapped = obj.data ?? obj.result ?? obj.payload ?? raw
  const root = asRecord(wrapped)

  const alertsRaw = root.alerts ?? root.items ?? root.rows
  const alerts = Array.isArray(alertsRaw) ? (alertsRaw as AlertaBackend[]) : []

  return {
    count: asNum(root.count, alerts.length),
    limit: asNum(root.limit, alerts.length),
    offset: asNum(root.offset),
    alerts,
  }
}

export function mapearAlertaBandejaAUI(item: AlertaBackend | AlertaApi): AlertaBandejaUI {
  const base = mapearAlertaAUI(item)
  const statusBackend = normalizarStatusBackend(item.status ?? "open")
  const patientIdNum = item.patient_id ?? base.patientId.replace(/^p/i, "")

  return {
    id: base.id,
    patientId: `p${patientIdNum}`,
    codigoPaciente: base.codigoPaciente,
    nombre: base.nombre,
    titulo: traducirTituloAlerta(base.titulo),
    mensaje: traducirTextoClinico(base.mensaje),
    estado: base.estado,
    statusBackend,
    fecha: base.fecha,
    fechaImagen: formatearFechaHoraEs(item.created_at ?? ""),
  }
}
