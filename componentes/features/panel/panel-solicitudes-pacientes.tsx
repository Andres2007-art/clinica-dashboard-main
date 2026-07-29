import { ChevronRight } from "lucide-react"
import Link from "next/link"
import { Badge } from "@/componentes/ui/indicador"
import { normalizarEstadoSolicitud } from "@/lib/domain/solicitud.model"
import type { SolicitudPanelUI } from "@/lib/features-hooks/panel-clinico/types"

function estilosEstadoSolicitud(statusBackend?: string) {
  const estado = normalizarEstadoSolicitud(statusBackend ?? "")
  if (estado === "pending") return "border-red-200 bg-red-50 text-red-600"
  if (estado === "in_progress") return "border-amber-200 bg-amber-50 text-amber-700"
  if (estado === "approved" || estado === "completed") return "border-emerald-200 bg-emerald-50 text-emerald-600"
  return "border-slate-200 bg-slate-100 text-slate-500"
}

export function PanelSolicitudesPacientes({ solicitudes }: { solicitudes: SolicitudPanelUI[] }) {
  return (
    <div className="flex h-full min-h-[220px] flex-col rounded-xl border border-slate-200 bg-white shadow-sm">
      <div className="flex shrink-0 items-center justify-between gap-2 border-b border-slate-100 px-5 py-3">
        <h2 className="text-lg font-semibold text-slate-800">Solicitudes de pacientes</h2>
        <Link href="/solicitudes" className="shrink-0 text-sm font-medium text-[#00A8A8] hover:text-[#008A8A]">
          Ver todas
        </Link>
      </div>

      <div className="flex min-h-0 flex-1 flex-col divide-y divide-slate-100">
        {solicitudes.map((solicitud) => (
          <article
            key={solicitud.id}
            className="group flex flex-1 cursor-pointer items-start justify-between gap-2 px-5 py-3.5 transition-colors hover:bg-slate-50/80"
          >
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <Badge
                  variant="outline"
                  className="h-6 rounded-full border-slate-200 bg-white px-2.5 text-xs font-medium text-slate-600"
                >
                  {solicitud.tipo}
                </Badge>
                <Badge
                  variant="outline"
                  className={`h-6 rounded-full px-2.5 text-xs font-medium ${estilosEstadoSolicitud(solicitud.statusBackend)}`}
                >
                  {solicitud.estado}
                </Badge>
                <span className="text-sm text-slate-500">{solicitud.tiempo}</span>
              </div>

              <p className="mt-2 text-base font-semibold text-slate-800">{solicitud.titulo}</p>
              {solicitud.pacienteNombre ? (
                <p className="mt-0.5 text-sm font-medium text-[#00A8A8]">{solicitud.pacienteNombre}</p>
              ) : null}
              <p className="mt-1 line-clamp-2 text-sm leading-relaxed text-slate-600">{solicitud.mensaje}</p>
            </div>

            <ChevronRight className="mt-0.5 size-4 shrink-0 text-slate-300 transition-transform group-hover:translate-x-0.5 group-hover:text-slate-400" />
          </article>
        ))}
      </div>
    </div>
  )
}
