"use client"

import { useCallback, useEffect, useMemo, useState } from "react"
import {
  AlertTriangle,
  ChevronLeft,
  ChevronRight,
  ClipboardList,
  Eye,
  Info,
  User,
  CheckCircle2,
  type LucideIcon,
} from "lucide-react"
import Link from "next/link"
import { Badge } from "@/componentes/ui/indicador"
import { Card } from "@/componentes/ui/tarjeta"
import {
  configuracionEstado,
  normalizarEstadoResolucionAlerta,
  obtenerEtiquetaAlerta,
  obtenerEtiquetaEstadoResolucion,
  SEVERIDAD_BACKEND,
  type EstadoRiesgo,
} from "@/lib/domain/alerta.model"
import { cn } from "@/lib/core/utilidades"
import { notificarAlertasActualizadas } from "@/lib/core/eventos-alertas"
import { AlertsService } from "@/lib/infra/api-client"
import {
  mapearAlertaBandejaAUI,
  parsearListadoAlertas,
  segmentoASeveridadBackend,
} from "@/lib/features-hooks/alertas/mappers"
import type { AlertaBandejaUI } from "@/lib/features-hooks/alertas/types"
import { TelemetryEvent, trackError, trackMetric } from "@/lib/infra/telemetry"

type FiltroSegmento = "todos" | "critico" | "riesgo" | "informativo"

const segmentos: { valor: FiltroSegmento; etiqueta: string }[] = [
  { valor: "todos", etiqueta: "Todas" },
  { valor: "critico", etiqueta: "Críticas" },
  { valor: "riesgo", etiqueta: "Riesgo" },
  { valor: "informativo", etiqueta: "Informativas" },
]

const ALERTAS_POR_PAGINA = 6

type KpiTone = "teal" | "red" | "amber" | "blue"

type KpiCardProps = {
  label: string
  subtitle: string
  value: number
  icon: LucideIcon
  tone: KpiTone
}

type KpisAlertas = {
  cargaClinicaPendiente: number
  criticas: number
  riesgo: number
  informativas: number
  visibles: number
}

const toneStyles: Record<KpiTone, { card: string; iconBox: string; value: string; subtitle: string }> = {
  teal: {
    card: "border-[#1a6b4a]",
    iconBox: "border-[#1a6b4a]/30 bg-[#ecfdf5] text-[#1a6b4a]",
    value: "text-[#1a6b4a]",
    subtitle: "text-[#1a6b4a]/70",
  },
  red: {
    card: "border-[#9f1239]",
    iconBox: "border-[#9f1239]/30 bg-[#fff1f2] text-[#9f1239]",
    value: "text-[#9f1239]",
    subtitle: "text-[#9f1239]/70",
  },
  amber: {
    card: "border-[#b45309]",
    iconBox: "border-[#b45309]/30 bg-[#fffbeb] text-[#b45309]",
    value: "text-[#b45309]",
    subtitle: "text-[#b45309]/70",
  },
  blue: {
    card: "border-[#1e3a8a]",
    iconBox: "border-[#1e3a8a]/30 bg-[#eff6ff] text-[#1e3a8a]",
    value: "text-[#1e3a8a]",
    subtitle: "text-[#1e3a8a]/70",
  },
}

function KpiCardAlertas({ label, subtitle, value, icon: Icon, tone }: KpiCardProps) {
  const styles = toneStyles[tone]

  return (
    <article className={cn("rounded-xl border bg-white px-3.5 py-3 shadow-sm", styles.card)}>
      <div className="flex items-center gap-3">
        <div
          className={cn(
            "flex size-10 shrink-0 items-center justify-center rounded-lg border",
            styles.iconBox,
          )}
        >
          <Icon className="size-[18px]" strokeWidth={2} />
        </div>
        <p className={cn("shrink-0 text-[1.75rem] font-bold leading-none tabular-nums", styles.value)}>
          {value}
        </p>
        <div className="min-w-0">
          <p className="text-sm font-bold leading-tight text-[#0C3535]">{label}</p>
          <p className={cn("mt-0.5 text-xs leading-snug", styles.subtitle)}>{subtitle}</p>
        </div>
      </div>
    </article>
  )
}

async function esperarConAbort(ms: number, signal?: AbortSignal) {
  await new Promise<void>((resolve, reject) => {
    const timer = setTimeout(resolve, ms)
    if (!signal) return
    const onAbort = () => {
      clearTimeout(timer)
      reject(new DOMException("Aborted", "AbortError"))
    }
    signal.addEventListener("abort", onAbort, { once: true })
  })
}

function extraerPayloadJwt(token: string): Record<string, unknown> | null {
  try {
    const [, payload] = token.split(".")
    if (!payload) return null
    const base64 = payload.replace(/-/g, "+").replace(/_/g, "/")
    const decoded = atob(base64)
    const parsed = JSON.parse(decoded) as unknown
    return parsed && typeof parsed === "object" ? (parsed as Record<string, unknown>) : null
  } catch {
    return null
  }
}

function puedeEscribirAlertas(payload: Record<string, unknown> | null): boolean {
  if (!payload) return false

  const permisosPlano = payload.permissions
  if (Array.isArray(permisosPlano)) {
    const normalizados = permisosPlano.filter((p): p is string => typeof p === "string").map((p) => p.toLowerCase())
    if (normalizados.some((p) => ["alerts:write", "doctor:alerts:write", "alerts.write", "write:alerts"].includes(p))) {
      return true
    }
  }

  const scopes = payload.scopes
  if (Array.isArray(scopes)) {
    const normalizados = scopes.filter((s): s is string => typeof s === "string").map((s) => s.toLowerCase())
    if (normalizados.some((s) => ["alerts:write", "doctor:alerts:write", "alerts.write", "write:alerts"].includes(s))) {
      return true
    }
  }

  const permisosObjeto = payload.permissions
  if (permisosObjeto && typeof permisosObjeto === "object") {
    const obj = permisosObjeto as Record<string, unknown>
    const alertsObj = obj.alerts
    if (alertsObj && typeof alertsObj === "object") {
      const alertas = alertsObj as Record<string, unknown>
      if (alertas.write === true || alertas.resolve === true) return true
    }
  }

  return false
}

function esAlertaAbierta(alerta: AlertaBandejaUI): boolean {
  return normalizarEstadoResolucionAlerta(alerta.statusBackend) === "open"
}

async function obtenerConteoAlertas(filtros: {
  status?: string
  severity?: string
}): Promise<number> {
  const response = await AlertsService.obtenerAlertasClinicas({
    ...filtros,
    limit: 1,
    offset: 0,
  })

  if (!response.ok) return 0

  const raw = (await response.json()) as unknown
  return parsearListadoAlertas(raw).count
}

export function AdministradorDeAlertas() {
  const [segmento, setSegmento] = useState<FiltroSegmento>("todos")
  const [paginaActual, setPaginaActual] = useState(1)
  const [refrescando, setRefrescando] = useState(false)

  const [alertasReales, setAlertasReales] = useState<AlertaBandejaUI[]>([])
  const [totalCount, setTotalCount] = useState(0)
  const [kpis, setKpis] = useState<KpisAlertas>({
    cargaClinicaPendiente: 0,
    criticas: 0,
    riesgo: 0,
    informativas: 0,
    visibles: 0,
  })

  const [fetchStatus, setFetchStatus] = useState<"idle" | "loading" | "success" | "error">("loading")
  const [fetchError, setFetchError] = useState<string | null>(null)
  const [errorPatch, setErrorPatch] = useState<string | null>(null)
  const [alertasResolviendo, setAlertasResolviendo] = useState<number[]>([])
  const [puedeResolver, setPuedeResolver] = useState(false)
  const [sesionActivaUI, setSesionActivaUI] = useState(true)

  const cargarKpis = useCallback(async (signal?: AbortSignal, visiblesActuales?: number) => {
    try {
      const [criticas, riesgo, informativas] = await Promise.all([
        obtenerConteoAlertas({ status: "open", severity: SEVERIDAD_BACKEND.critico }),
        obtenerConteoAlertas({ status: "open", severity: SEVERIDAD_BACKEND.riesgo }),
        obtenerConteoAlertas({ status: "open", severity: SEVERIDAD_BACKEND.informativo }),
      ])

      if (signal?.aborted) return
      setKpis((prev) => ({
        cargaClinicaPendiente: criticas + riesgo + informativas,
        criticas,
        riesgo,
        informativas,
        visibles: visiblesActuales ?? prev.visibles,
      }))
    } catch {
      if (signal?.aborted) return
    }
  }, [])

  const cargarAlertas = useCallback(
    async (signal?: AbortSignal, silencioso = false, segmentoActual = segmento, pagina = paginaActual) => {
      if (!silencioso) {
        setFetchStatus("loading")
      } else {
        setRefrescando(true)
      }
      setFetchError(null)
      setErrorPatch(null)

      const offset = (pagina - 1) * ALERTAS_POR_PAGINA
      const severity = segmentoASeveridadBackend(segmentoActual)
      let ultimoError = "UNKNOWN"
      let ultimoStatus: number | undefined

      for (let intento = 0; intento < 3; intento++) {
        const correlationId = `${Date.now()}-${intento}-${Math.random().toString(16).slice(2, 10)}`
        try {
          const response = await AlertsService.obtenerAlertasClinicas(
            {
              limit: ALERTAS_POR_PAGINA,
              offset,
              status: "open",
              severity,
            },
            { signal },
          )
          ultimoStatus = response.status

          if (!response.ok) {
            ultimoError = `HTTP_${response.status}`
            throw new Error(ultimoError)
          }

          const raw = (await response.json()) as unknown
          const listado = parsearListadoAlertas(raw)
          setAlertasReales(listado.alerts.map(mapearAlertaBandejaAUI))
          setTotalCount(listado.count)
          setFetchStatus("success")
          setRefrescando(false)
          void cargarKpis(signal, listado.count)
          return
        } catch (error) {
          if (signal?.aborted) return
          if (error instanceof Error && error.message) ultimoError = error.message

          if (intento < 2) {
            try {
              await esperarConAbort(400 * 2 ** intento, signal)
            } catch {
              setRefrescando(false)
              return
            }
          continue
        }

        trackError(TelemetryEvent.FE_ALERTS_LOAD_ERROR, {
            errorCode: ultimoError,
            httpStatus: ultimoStatus ?? null,
            correlationId,
          })
          setFetchStatus("error")
          setFetchError("Error de conexión con el servidor. La ausencia de alertas no garantiza que no existan.")
          setRefrescando(false)
        }
      }
    },
    [cargarKpis, paginaActual, segmento],
  )

  useEffect(() => {
    const controller = new AbortController()
    void cargarAlertas(controller.signal, false, segmento, paginaActual)
    return () => controller.abort()
  }, [segmento, paginaActual, cargarAlertas])

  useEffect(() => {
    if (typeof document === "undefined") return
    const tokenCookie = document.cookie
      .split("; ")
      .find((cookie) => cookie.startsWith("maxia_session_token="))
    const token = tokenCookie ? decodeURIComponent(tokenCookie.split("=")[1] ?? "") : ""
    const claims = extraerPayloadJwt(token)
    setPuedeResolver(puedeEscribirAlertas(claims))
  }, [])

  useEffect(() => {
    if (typeof window === "undefined") return
    const TIMEOUT_INACTIVIDAD_MS = 15 * 60 * 1000
    let timeoutId: ReturnType<typeof setTimeout> | null = null

    const activarTemporizador = () => {
      setSesionActivaUI(true)
      if (timeoutId) clearTimeout(timeoutId)
      timeoutId = setTimeout(() => setSesionActivaUI(false), TIMEOUT_INACTIVIDAD_MS)
    }

    const eventos: Array<keyof WindowEventMap> = ["mousemove", "keydown", "click", "scroll", "touchstart"]
    for (const evento of eventos) {
      window.addEventListener(evento, activarTemporizador, { passive: true })
    }
    activarTemporizador()

    return () => {
      if (timeoutId) clearTimeout(timeoutId)
      for (const evento of eventos) {
        window.removeEventListener(evento, activarTemporizador)
      }
    }
  }, [])

  useEffect(() => {
    setPaginaActual(1)
  }, [segmento])

  const resolverAlerta = async (e: React.MouseEvent, id: number) => {
    e.preventDefault()
    if (!puedeResolver) return

    setErrorPatch(null)
    setAlertasResolviendo((prev) => [...prev, id])
    const inicioMutacion = performance.now()
    const alertaOriginal = alertasReales.find((alerta) => alerta.id === id) ?? null

    setAlertasReales((prev) =>
      prev.map((alerta) => (alerta.id === id ? { ...alerta, statusBackend: "closed" } : alerta)),
    )

    try {
      const response = await AlertsService.actualizarEstadoAlerta(id, "closed")

      if (!response.ok) {
        throw new Error(`HTTP_${response.status}`)
      }

      trackMetric(TelemetryEvent.FE_ALERT_RESOLVE_SUCCESS, {
        alertType: alertaOriginal?.estado ?? "unknown",
        responseTimeMs: Math.round(performance.now() - inicioMutacion),
        timestamp: new Date().toISOString(),
      })

      void cargarKpis()
      notificarAlertasActualizadas()
    } catch (error) {
      if (alertaOriginal) {
        setAlertasReales((prev) =>
          prev.map((alerta) =>
            alerta.id === alertaOriginal.id ? { ...alerta, statusBackend: alertaOriginal.statusBackend } : alerta,
          ),
        )
      }

      trackError(TelemetryEvent.FE_ALERT_RESOLVE_ERROR, {
        errorCode: error instanceof Error ? error.message : "UNKNOWN",
        timestamp: new Date().toISOString(),
      })
      setErrorPatch(`No se pudo resolver la alerta ${id}. Intenta nuevamente.`)
    } finally {
      setAlertasResolviendo((prev) => prev.filter((alertId) => alertId !== id))
    }
  }

  const totalPaginas = Math.max(1, Math.ceil(totalCount / ALERTAS_POR_PAGINA))
  const paginaSegura = Math.min(paginaActual, totalPaginas)
  const indiceInicial = totalCount === 0 ? 0 : (paginaSegura - 1) * ALERTAS_POR_PAGINA + 1
  const indiceFinal = Math.min(paginaSegura * ALERTAS_POR_PAGINA, totalCount)

  const kpisVisibles = useMemo(() => kpis, [kpis])

  if (fetchStatus === "loading") {
    return (
      <div className="flex h-64 items-center justify-center font-semibold text-[#0C3535] animate-pulse">
        Sincronizando flujos y alertas médicas...
      </div>
    )
  }

  if (fetchStatus === "error") {
    return (
      <Card className="border border-orange-200 bg-orange-50 p-5">
        <div className="space-y-3">
          <h2 className="text-base font-semibold text-orange-900">Error de sincronización clínica</h2>
          <p className="text-sm text-orange-800">{fetchError}</p>
          <button
            type="button"
            onClick={() => void cargarAlertas()}
            className="inline-flex rounded-md bg-orange-600 px-3 py-1.5 text-sm font-medium text-white transition-colors hover:bg-orange-700"
          >
            Reintentar
          </button>
        </div>
      </Card>
    )
  }

  return (
    <div className="space-y-5">
      {!sesionActivaUI && (
        <div className="min-w-0 space-y-1">
          <p className="text-xs font-medium text-red-700">
            Sesión bloqueada por inactividad. Interactúa nuevamente con la pantalla para reactivar acciones.
          </p>
        </div>
      )}

      <section className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <KpiCardAlertas
          label="Carga clínica pendiente"
          subtitle="Requieren revisión inmediata"
          value={kpisVisibles.cargaClinicaPendiente}
          icon={ClipboardList}
          tone="teal"
        />
        <KpiCardAlertas
          label="Alertas críticas"
          subtitle="Atención inmediata"
          value={kpisVisibles.criticas}
          icon={AlertTriangle}
          tone="red"
        />
        <KpiCardAlertas
          label="Alertas de riesgo"
          subtitle="Seguimiento prioritario"
          value={kpisVisibles.riesgo}
          icon={Eye}
          tone="amber"
        />
        <KpiCardAlertas
          label="Alertas informativas"
          subtitle="Seguimiento rutinario"
          value={kpisVisibles.informativas}
          icon={Info}
          tone="blue"
        />
      </section>

      <div className="inline-flex flex-wrap gap-2">
        {segmentos.map((segmentoActual) => (
          <button
            key={segmentoActual.valor}
            type="button"
            onClick={() => setSegmento(segmentoActual.valor)}
            className={cn(
              "rounded-lg border px-5 py-2 text-sm font-medium transition-colors",
              segmento === segmentoActual.valor
                ? "border-slate-300 bg-white text-[#0C3535] shadow-xs"
                : "border-transparent bg-transparent text-slate-500 hover:border-slate-200 hover:bg-white hover:text-[#0C3535]",
            )}
          >
            {segmentoActual.etiqueta}
          </button>
        ))}
      </div>

      {errorPatch && (
        <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-2.5 text-xs text-red-700">
          {errorPatch}
        </div>
      )}

      <div className="flex flex-col gap-4">
        {alertasReales.map((alerta) => {
          const cfg = configuracionEstado[alerta.estado as EstadoRiesgo] || configuracionEstado.estable
          const rutaPerfilPaciente = `/pacientes/${alerta.patientId}?origen=alertas`
          const abierta = esAlertaAbierta(alerta)

          return (
            <article
              key={alerta.id}
              className="rounded-xl border border-slate-200/80 bg-white p-4 shadow-sm sm:p-5"
            >
              <div className="flex flex-col gap-4 lg:flex-row lg:items-stretch lg:gap-6">
                <div className="min-w-0 flex-1 lg:basis-[72%]">
                  <div className="flex flex-wrap items-start gap-x-4 gap-y-3">
                    <div className="flex min-w-0 items-start gap-2.5">
                      <div className="flex size-9 shrink-0 items-center justify-center rounded-full bg-slate-100 text-slate-400">
                        <User className="size-4" strokeWidth={1.75} />
                      </div>
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-[#00A8A8]">{alerta.nombre}</p>
                        {alerta.codigoPaciente ? (
                          <p className="text-xs text-slate-400">{alerta.codigoPaciente}</p>
                        ) : null}
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <Badge
                        variant="outline"
                        className={cn("rounded-full px-2.5 py-0.5 text-xs font-semibold", cfg.distintivo)}
                      >
                        {obtenerEtiquetaAlerta(alerta.estado, alerta.statusBackend)}
                      </Badge>
                      <Badge
                        variant="outline"
                        className="rounded-full border-slate-200 bg-slate-50 px-2.5 py-0.5 text-xs font-medium text-slate-600"
                      >
                        {obtenerEtiquetaEstadoResolucion(alerta.statusBackend)}
                      </Badge>
                      <span className="text-xs text-[#00A8A8]/80">{alerta.fechaImagen}</span>
                    </div>
                  </div>

                  <p className="mt-3 text-sm leading-relaxed text-slate-600">• {alerta.mensaje}</p>
                </div>

                <div className="flex shrink-0 flex-col justify-between rounded-lg border border-slate-100 bg-slate-50/30 p-3 lg:basis-[28%] lg:min-w-[200px]">
                  <div>
                    <p className="text-xs text-slate-400">Tipo de reporte</p>
                    <p className="mt-1 text-sm font-semibold leading-snug text-slate-800">{alerta.titulo}</p>
                  </div>

                  <div className="mt-4 flex flex-col gap-2">
                    <Link
                      href={rutaPerfilPaciente}
                      className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50"
                    >
                      <Eye className="size-3.5" />
                      Ver perfil
                    </Link>

                    {abierta && (
                      <button
                        type="button"
                        onClick={(e) => resolverAlerta(e, alerta.id)}
                        disabled={alertasResolviendo.includes(alerta.id) || !puedeResolver || !sesionActivaUI}
                        className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs font-medium text-emerald-700 transition-colors hover:bg-emerald-100 disabled:cursor-not-allowed disabled:opacity-50"
                        title={
                          !sesionActivaUI
                            ? "Sesión bloqueada por inactividad"
                            : puedeResolver
                              ? "Marcar como Resuelta"
                              : "Sesión sin permisos de escritura"
                        }
                      >
                        <CheckCircle2 className="size-3.5" />
                        {alertasResolviendo.includes(alerta.id) ? "Resolviendo..." : "Resolver"}
                      </button>
                    )}
                  </div>
                </div>
              </div>
            </article>
          )
        })}

        {fetchStatus === "success" && totalCount === 0 && (
          <div className="rounded-xl border border-slate-200 bg-white px-5 py-12 text-center text-sm text-slate-500">
            No hay alertas clínicas activas bajo los filtros actuales.
          </div>
        )}
      </div>

      {totalCount > 0 && (
        <div className="select-none rounded-xl border border-slate-200 bg-white px-5 py-4 shadow-sm">
          <div className="flex flex-col items-center justify-between gap-4 sm:flex-row">
            <p className="order-2 text-xs font-medium text-muted-foreground sm:order-1">
              Mostrando <span className="font-semibold text-foreground">{indiceInicial}</span> al{" "}
              <span className="font-semibold text-foreground">{indiceFinal}</span> de{" "}
              <span className="font-semibold text-foreground">{totalCount}</span> alertas
            </p>

            <div className="order-1 flex items-center gap-1.5 sm:order-2">
              <button
                type="button"
                onClick={() => setPaginaActual((prev) => Math.max(prev - 1, 1))}
                disabled={paginaSegura === 1}
                className="inline-flex size-8 cursor-pointer items-center justify-center rounded-lg border border-border bg-background text-muted-foreground shadow-xs transition-all hover:bg-accent hover:text-foreground disabled:pointer-events-none disabled:opacity-40"
                aria-label="Página anterior"
              >
                <ChevronLeft className="size-4" />
              </button>

              {Array.from({ length: totalPaginas }, (_, i) => i + 1).map((pagina) => (
                <button
                  key={pagina}
                  type="button"
                  onClick={() => setPaginaActual(pagina)}
                  className={cn(
                    "size-8 cursor-pointer rounded-lg text-xs font-semibold transition-all",
                    pagina === paginaSegura
                      ? "bg-[#00A8A8] text-white shadow-xs"
                      : "border border-transparent text-muted-foreground hover:border-border hover:bg-accent hover:text-foreground",
                  )}
                >
                  {pagina}
                </button>
              ))}

              <button
                type="button"
                onClick={() => setPaginaActual((prev) => Math.min(prev + 1, totalPaginas))}
                disabled={paginaSegura === totalPaginas}
                className="inline-flex size-8 cursor-pointer items-center justify-center rounded-lg border border-border bg-background text-muted-foreground shadow-xs transition-all hover:bg-accent hover:text-foreground disabled:pointer-events-none disabled:opacity-40"
                aria-label="Página siguiente"
              >
                <ChevronRight className="size-4" />
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
