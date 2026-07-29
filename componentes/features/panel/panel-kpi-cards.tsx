import {
  AlertTriangle,
  ClipboardList,
  Info,
  UserCheck,
  type LucideIcon,
} from "lucide-react"
import type { MetricasDashboardAlertas } from "@/lib/features-hooks/panel-clinico/dashboard-metricas.logic"
import type { KpiPanelState } from "@/lib/features-hooks/panel-clinico/types"
import { cn } from "@/lib/core/utilidades"

type KpiTone = "emerald" | "red" | "amber" | "teal"

type KpiCardProps = {
  label: string
  subtitle: string
  value: number
  icon: LucideIcon
  tone: KpiTone
}

const toneStyles: Record<
  KpiTone,
  { card: string; iconBox: string; value: string; subtitle: string }
> = {
  emerald: {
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
  teal: {
    card: "border-[#0f766e]",
    iconBox: "border-[#0f766e]/30 bg-[#ecfdf5] text-[#0f766e]",
    value: "text-[#0f766e]",
    subtitle: "text-[#0f766e]/70",
  },
}

function KpiCard({ label, subtitle, value, icon: Icon, tone }: KpiCardProps) {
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

type PanelKpiCardsProps = {
  kpis: KpiPanelState
  metricas: MetricasDashboardAlertas
}

export function PanelKpiCards({ kpis, metricas }: PanelKpiCardsProps) {
  return (
    <section className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
      <KpiCard
        label="Total de pacientes"
        subtitle="Monitoreo activo"
        value={kpis.totalPacientes}
        icon={UserCheck}
        tone="emerald"
      />
      <KpiCard
        label="Alertas críticas"
        subtitle="Requieren atención inmediata"
        value={metricas.alertasCriticas}
        icon={AlertTriangle}
        tone="red"
      />
      <KpiCard
        label="Alertas de riesgo"
        subtitle="Bajo observación"
        value={metricas.alertasRiesgo}
        icon={ClipboardList}
        tone="amber"
      />
      <KpiCard
        label="Alertas informativas"
        subtitle="Actualizaciones"
        value={metricas.alertasInformativas}
        icon={Info}
        tone="teal"
      />
    </section>
  )
}
