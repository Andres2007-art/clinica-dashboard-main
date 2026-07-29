type TelemetryPrimitive = string | number | boolean | null
type TelemetryValue = TelemetryPrimitive | TelemetryValue[] | { [key: string]: TelemetryValue }
type TelemetryMetadataBase = Record<string, TelemetryValue>

type ForbiddenTelemetryKey =
  | "patient_id"
  | "patient_name"
  | "patientId"
  | "patientName"
  | "nombre"
  | "nombre_paciente"

type NoForbiddenKeys<T extends TelemetryMetadataBase> = T & {
  [K in ForbiddenTelemetryKey]?: never
}

const FORBIDDEN_KEYS = new Set(
  [
    "patient_id",
    "patient_name",
    "patientid",
    "patientname",
    "nombre",
    "nombre_paciente",
  ].map((key) => key.toLowerCase()),
)

export enum TelemetryEvent {
  FE_ALERTS_LOAD_ERROR = "FE_ALERTS_LOAD_ERROR",
  FE_ALERT_DETAIL_ERROR = "FE_ALERT_DETAIL_ERROR",
  FE_ALERT_RESOLVE_ERROR = "FE_ALERT_RESOLVE_ERROR",
  FE_ALERT_RESOLVE_SUCCESS = "FE_ALERT_RESOLVE_SUCCESS",
}

export type TelemetryErrorEvent =
  | TelemetryEvent.FE_ALERTS_LOAD_ERROR
  | TelemetryEvent.FE_ALERT_DETAIL_ERROR
  | TelemetryEvent.FE_ALERT_RESOLVE_ERROR

export type TelemetryMetricEvent = TelemetryEvent.FE_ALERT_RESOLVE_SUCCESS

function sanitizeMetadata(value: TelemetryValue): TelemetryValue {
  if (Array.isArray(value)) {
    return value.map((entry) => sanitizeMetadata(entry))
  }

  if (value && typeof value === "object") {
    const output: Record<string, TelemetryValue> = {}
    for (const [key, entry] of Object.entries(value)) {
      if (FORBIDDEN_KEYS.has(key.toLowerCase())) continue
      output[key] = sanitizeMetadata(entry as TelemetryValue)
    }
    return output
  }

  return value
}

function createCorrelationId() {
  return `${Date.now()}-${Math.random().toString(16).slice(2, 10)}`
}

function baseEnvelope<E extends TelemetryEvent, M extends TelemetryMetadataBase>(
  event: E,
  metadata?: NoForbiddenKeys<M>,
) {
  const sanitized = metadata ? (sanitizeMetadata(metadata) as TelemetryMetadataBase) : {}
  const correlationId =
    typeof sanitized.correlationId === "string" && sanitized.correlationId.length > 0
      ? sanitized.correlationId
      : createCorrelationId()

  return {
    event,
    timestamp: new Date().toISOString(),
    correlationId,
    metadata: sanitized,
  }
}

export function trackError<M extends TelemetryMetadataBase>(
  event: TelemetryErrorEvent,
  metadata?: NoForbiddenKeys<M>,
) {
  const payload = baseEnvelope(event, metadata)
  const { metadata: meta, ...rest } = payload
  console.error(`[telemetry] ${event}`, { ...rest, ...(meta as TelemetryMetadataBase) })
}

export function trackMetric<M extends TelemetryMetadataBase>(
  event: TelemetryMetricEvent,
  metadata?: NoForbiddenKeys<M>,
) {
  const payload = baseEnvelope(event, metadata)
  console.info(`[telemetry] ${event}`, payload)
}
