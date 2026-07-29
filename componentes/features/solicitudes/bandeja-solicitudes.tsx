"use client"

import { useCallback, useEffect, useMemo, useState } from "react"
import { CheckCircle2, Clock, Eye, XCircle, type LucideIcon } from "lucide-react"
import { TarjetaSolicitud } from "@/componentes/features/solicitudes/tarjeta-solicitud"
import { solicitudRequiereAtencion } from "@/lib/domain/solicitud.model"
import {
  ETIQUETAS_URGENCIA,
  ORDEN_URGENCIA,
  type DecisionSolicitud,
  type FiltroEstado,
  type FiltroUrgencia,
  type SolicitudUI,
} from "@/lib/features-hooks/solicitudes/types"
import { decidirSolicitud, obtenerSolicitudes } from "@/lib/infra/solicitud.repository"
import { cn } from "@/lib/core/utilidades"

const filtrosEstado: { valor: FiltroEstado; etiqueta: string }[] = [
  { valor: "todas", etiqueta: "Todas" },
  { valor: "pending", etiqueta: "Pendientes" },
  { valor: "approved", etiqueta: "Aprobadas" },
  { valor: "denied", etiqueta: "Denegadas" },
]

const filtrosUrgencia: { valor: FiltroUrgencia; etiqueta: string }[] = [
  { valor: "todas", etiqueta: "Todas" },
  { valor: "high", etiqueta: "Alto" },
  { valor: "low", etiqueta: "Bajo" },
  { valor: "normal", etiqueta: "Normal" },
  { valor: "urgent", etiqueta: "Urgente" },
]

type KpiCardProps = {
  label: string
  value: number
  icon: LucideIcon
  tone: "red" | "green" | "slate" | "amber"
}

const toneStyles: Record<KpiCardProps["tone"], { card: string; iconBox: string; value: string; label: string }> = {
  red: {
    card: "border-red-200",
    iconBox: "bg-red-50 text-red-500",
    value: "text-red-500",
    label: "text-red-500",
  },
  green: {
    card: "border-emerald-200",
    iconBox: "bg-emerald-50 text-emerald-500",
    value: "text-emerald-500",
    label: "text-emerald-500",
  },
  amber: {
    card: "border-amber-200",
    iconBox: "bg-amber-50 text-amber-600",
    value: "text-amber-600",
    label: "text-amber-600",
  },
  slate: {
    card: "border-slate-200",
    iconBox: "bg-slate-50 text-slate-500",
    value: "text-[#0C3535]",
    label: "text-slate-600",
  },
}

function KpiCardSolicitudes({ label, value, icon: Icon, tone }: KpiCardProps) {
  const styles = toneStyles[tone]

  return (
    <article
      className={cn(
        "flex items-center justify-between rounded-xl border bg-white px-5 py-3.5 shadow-sm",
        styles.card,
      )}
    >
      <div className="flex items-center gap-3">
        <div className={cn("flex size-9 shrink-0 items-center justify-center rounded-full", styles.iconBox)}>
          <Icon className="size-[17px]" strokeWidth={2} />
        </div>
        <p className={cn("text-sm font-semibold", styles.label)}>{label}</p>
      </div>
      <p className={cn("text-[1.65rem] font-bold leading-none tabular-nums", styles.value)}>{value}</p>
    </article>
  )
}

function ordenarSolicitudes(lista: SolicitudUI[]): SolicitudUI[] {
  return [...lista].sort((a, b) => {
    const diffUrgencia = ORDEN_URGENCIA[a.urgency] - ORDEN_URGENCIA[b.urgency]
    if (diffUrgencia !== 0) return diffUrgencia
    return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
  })
}

function coincideFiltroEstado(solicitud: SolicitudUI, filtro: FiltroEstado): boolean {
  if (filtro === "todas") return true
  return solicitud.statusResumen === filtro
}

export function BandejaSolicitudes() {
  const [solicitudes, setSolicitudes] = useState<SolicitudUI[]>([])
  const [totalPendientesBackend, setTotalPendientesBackend] = useState(0)
  const [filtroEstado, setFiltroEstado] = useState<FiltroEstado>("todas")
  const [filtroUrgencia, setFiltroUrgencia] = useState<FiltroUrgencia>("todas")
  const [cargando, setCargando] = useState(true)
  const [errorCarga, setErrorCarga] = useState<string | null>(null)
  const [refrescando, setRefrescando] = useState(false)

  const cargarSolicitudes = useCallback(async (silencioso = false) => {
    if (!silencioso) setCargando(true)
    else setRefrescando(true)
    setErrorCarga(null)

    try {
      const listado = await obtenerSolicitudes()
      setSolicitudes(listado.solicitudes)
      setTotalPendientesBackend(listado.totalPendientes)
    } catch (error) {
      console.error("Error cargando solicitudes:", error)
      setSolicitudes([])
      setTotalPendientesBackend(0)
      setErrorCarga("No se pudieron cargar las solicitudes desde el servidor clínico.")
    } finally {
      setCargando(false)
      setRefrescando(false)
    }
  }, [])

  useEffect(() => {
    void cargarSolicitudes()
  }, [cargarSolicitudes])

  const kpis = useMemo(() => {
    const pendientesEnLista = solicitudes.filter((s) => solicitudRequiereAtencion(s.status)).length
    return {
      pendientes: solicitudes.length > 0 ? pendientesEnLista : totalPendientesBackend,
      aprobadas: solicitudes.filter((s) => s.statusResumen === "approved").length,
      denegadas: solicitudes.filter((s) => s.statusResumen === "denied").length,
    }
  }, [solicitudes, totalPendientesBackend])

  const solicitudesFiltradas = useMemo(() => {
    const filtradas = solicitudes.filter((s) => {
      const coincideEstado = coincideFiltroEstado(s, filtroEstado)
      const coincideUrgencia = filtroUrgencia === "todas" || s.urgency === filtroUrgencia
      return coincideEstado && coincideUrgencia
    })
    return ordenarSolicitudes(filtradas)
  }, [solicitudes, filtroEstado, filtroUrgencia])

  const handleDecidir = async (id: number, decision: DecisionSolicitud, nota: string) => {
    const notaPersistida = await decidirSolicitud(id, decision, nota)

    setSolicitudes((prev) =>
      ordenarSolicitudes(
        prev.map((s) =>
          s.id === id ? { ...s, status: decision, statusResumen: decision, doctorNote: notaPersistida } : s,
        ),
      ),
    )

    setTotalPendientesBackend((prev) => Math.max(0, prev - 1))
  }

  if (cargando) {
    return (
      <div className="rounded-xl border border-slate-200 bg-white px-6 py-16 text-center text-sm text-slate-500">
        Cargando solicitudes pendientes...
      </div>
    )
  }

  return (
    <div className="space-y-5">
      {errorCarga ? (
        <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {errorCarga}
        </div>
      ) : null}

      <section className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <KpiCardSolicitudes label="Pendientes" value={kpis.pendientes} icon={Clock} tone="red" />
        <KpiCardSolicitudes label="Aprobadas" value={kpis.aprobadas} icon={CheckCircle2} tone="green" />
        <KpiCardSolicitudes label="Denegadas" value={kpis.denegadas} icon={XCircle} tone="amber" />
        <KpiCardSolicitudes label="Visibles" value={solicitudesFiltradas.length} icon={Eye} tone="slate" />
      </section>

      <div className="space-y-2.5">
        <div className="flex flex-wrap items-center gap-2">
          <span className="mr-1 text-sm font-medium text-slate-500">Estado</span>
          {filtrosEstado.map((filtro) => (
            <button
              key={filtro.valor}
              type="button"
              onClick={() => setFiltroEstado(filtro.valor)}
              className={cn(
                "rounded-full border px-4 py-1 text-sm font-medium transition-colors",
                filtroEstado === filtro.valor
                  ? filtro.valor === "pending"
                    ? "border-red-300 bg-white text-red-500 shadow-xs"
                    : "border-slate-300 bg-white text-[#0C3535] shadow-xs"
                  : "border-slate-200 bg-white text-slate-500 hover:border-slate-300 hover:text-slate-700",
              )}
            >
              {filtro.etiqueta}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span className="mr-1 text-sm font-medium text-slate-500">Urgencia</span>
          {filtrosUrgencia.map((filtro) => (
            <button
              key={filtro.valor}
              type="button"
              onClick={() => setFiltroUrgencia(filtro.valor)}
              className={cn(
                "rounded-full border px-4 py-1 text-sm font-medium transition-colors",
                filtroUrgencia === filtro.valor
                  ? "border-slate-300 bg-white text-[#0C3535] shadow-xs"
                  : "border-slate-200 bg-white text-slate-500 hover:border-slate-300 hover:text-slate-700",
              )}
            >
              {filtro.valor === "todas" ? filtro.etiqueta : ETIQUETAS_URGENCIA[filtro.valor]}
            </button>
          ))}
        </div>
      </div>

      <div className="flex flex-col gap-3">
        {solicitudesFiltradas.map((solicitud) => (
          <TarjetaSolicitud key={solicitud.id} solicitud={solicitud} onDecidir={handleDecidir} />
        ))}

        {solicitudesFiltradas.length === 0 && (
          <div className="rounded-xl border border-slate-200 bg-white px-5 py-12 text-center text-sm text-slate-500">
            {solicitudes.length === 0
              ? "No hay solicitudes pendientes en el servidor clínico."
              : "No hay solicitudes que coincidan con los filtros seleccionados."}
          </div>
        )}
      </div>
    </div>
  )
}
