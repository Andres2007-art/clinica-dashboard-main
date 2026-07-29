import { Inbox, Users } from "lucide-react"
import type { CargaClinica, Engagement } from "@/lib/features-hooks/panel-clinico/types"
import { cn } from "@/lib/core/utilidades"

type PanelMetricasOperativasProps = {
  cargaClinica: CargaClinica
  engagement: Engagement
}

export function PanelMetricasOperativas({ cargaClinica, engagement }: PanelMetricasOperativasProps) {
  return (
    <div className="grid h-full w-full min-h-[240px] grid-cols-2 gap-3">
      <article className="flex h-full min-w-0 flex-col rounded-xl border border-[#d4a574] bg-white p-3.5 shadow-sm">
        <div className="mb-3 flex shrink-0 items-start justify-between gap-2">
          <h3 className="text-sm font-bold leading-tight text-[#0C3535]">
            Carga Clínica
            <br />
            Pendiente
          </h3>
          <div className="flex size-9 shrink-0 items-center justify-center rounded-lg border border-[#e8b08a]/50 bg-[#fff0e6] text-[#8b4513]">
            <Inbox className="size-[17px]" strokeWidth={2} />
          </div>
        </div>

        <div className="flex min-h-0 flex-1 items-center justify-center rounded-lg border border-[#e8b08a] bg-[#fff5ef] px-3 py-4">
          <div className="w-full space-y-2 text-center">
            <p className="text-[2.25rem] font-bold leading-none tabular-nums text-[#c4550a]">
              {cargaClinica.total}
            </p>
            <p className="text-xs leading-snug text-slate-600">
              {cargaClinica.porcentajePacientes}% de pacientes activos
            </p>
            <p className="text-xs leading-snug text-slate-700">
              <span className="font-bold text-[#c4550a]">{cargaClinica.solicitudes}</span> solicitudes •{" "}
              <span className="font-bold text-[#c4550a]">{cargaClinica.alertas}</span> alertas
            </p>
          </div>
        </div>
      </article>

      <article className="flex h-full min-w-0 flex-col rounded-xl border border-[#1a6b4a] bg-white p-3.5 shadow-sm">
        <div className="mb-3 flex shrink-0 items-start justify-between gap-2">
          <div className="min-w-0">
            <h3 className="text-sm font-bold leading-tight text-[#0C3535]">Engagement</h3>
            <p className="text-[11px] leading-snug text-slate-500">¿Responde vía chat / WhatsApp?</p>
          </div>
          <div className="flex size-9 shrink-0 items-center justify-center rounded-lg border border-[#1a6b4a]/30 bg-[#ecfdf5] text-[#1a6b4a]">
            <Users className="size-[17px]" strokeWidth={2} />
          </div>
        </div>

        <div className="flex min-h-0 flex-1 items-center justify-center rounded-lg border border-[#1a6b4a]/35 bg-[#ecfdf5] px-3 py-4">
          <div className="w-full space-y-2 text-center">
            <p className="text-[2.25rem] font-bold leading-none tabular-nums text-[#1a6b4a]">
              {engagement.valor}
              <span className="text-lg font-semibold text-[#1a6b4a]/75">/100</span>
            </p>
            <p className="text-sm font-medium text-[#1a6b4a]">{engagement.etiqueta}</p>
            <p
              className={cn(
                "text-xs font-semibold",
                engagement.esPositiva ? "text-emerald-600" : "text-red-500",
              )}
            >
              {engagement.variacion >= 0 ? "↑" : "↓"}{" "}
              {engagement.variacion >= 0 ? "+" : "-"}
              {Math.abs(engagement.variacion)} pts vs. semana anterior
            </p>
          </div>
        </div>
      </article>
    </div>
  )
}
