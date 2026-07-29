import { ShieldAlert } from "lucide-react"
import type { ResumenAlertasUI } from "@/lib/features-hooks/panel-clinico/types"

type PanelResumenAlertasProps = {
  resumen: ResumenAlertasUI
}

type RowProps = {
  label: string
  value: number
  tone: string
}

function ResumenRow({ label, value, tone }: RowProps) {
  return (
    <div className="flex items-center justify-between rounded-lg border border-slate-200 bg-slate-50/70 px-3 py-2.5">
      <span className="text-sm text-slate-600">{label}</span>
      <span className={`text-base font-bold tabular-nums ${tone}`}>{value}</span>
    </div>
  )
}

export function PanelResumenAlertas({ resumen }: PanelResumenAlertasProps) {
  return (
    <article className="flex h-full min-w-0 flex-col rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
      <div className="mb-4 flex items-start justify-between gap-3">
        <div>
          <h2 className="text-base font-semibold text-[#0C3535]">Resumen de alertas</h2>
          <p className="mt-1 text-sm text-slate-500">
            Distribución real de `alert_counts_by_severity` y `alert_counts_by_category`.
          </p>
        </div>
        <ShieldAlert className="size-5 text-slate-400" strokeWidth={2} />
      </div>

      <div className="grid flex-1 grid-cols-1 gap-4 lg:grid-cols-2">
        <section className="space-y-2.5">
          <h3 className="text-xs font-semibold uppercase tracking-[0.08em] text-slate-500">Por severidad</h3>
          <ResumenRow label="Critical" value={resumen.severidad.critical} tone="text-rose-700" />
          <ResumenRow label="High" value={resumen.severidad.high} tone="text-rose-600" />
          <ResumenRow label="Risk" value={resumen.severidad.risk} tone="text-amber-600" />
          <ResumenRow label="Medium" value={resumen.severidad.medium} tone="text-amber-500" />
          <ResumenRow label="Low" value={resumen.severidad.low} tone="text-sky-600" />
          <ResumenRow
            label="Informational"
            value={resumen.severidad.informational}
            tone="text-teal-600"
          />
          <ResumenRow label="Unknown" value={resumen.severidad.unknown} tone="text-slate-500" />
        </section>

        <section className="space-y-2.5">
          <h3 className="text-xs font-semibold uppercase tracking-[0.08em] text-slate-500">Por categoría</h3>
          <ResumenRow label="Críticas" value={resumen.categoria.critical} tone="text-rose-700" />
          <ResumenRow label="Riesgo" value={resumen.categoria.risk} tone="text-amber-600" />
          <ResumenRow
            label="Informativas"
            value={resumen.categoria.informational}
            tone="text-teal-600"
          />
          <ResumenRow label="Desconocidas" value={resumen.categoria.unknown} tone="text-slate-500" />
        </section>
      </div>
    </article>
  )
}
