"use client"

import { PanelActividadReciente } from "@/componentes/features/panel/panel-actividad-reciente"
import { PanelClinicoError, PanelClinicoLoading } from "@/componentes/features/panel/panel-clinico-estados"
import { PanelClinicoHeader } from "@/componentes/features/panel/panel-clinico-header"
import { PanelKpiCards } from "@/componentes/features/panel/panel-kpi-cards"
import { PanelMetricasOperativas } from "@/componentes/features/panel/panel-metricas-operativas"
import { PanelSeguimientoGeneral } from "@/componentes/features/panel/panel-seguimiento-general"
import {
  calcularMetricasDashboard,
  formatearHeadlineRevision,
} from "@/lib/features-hooks/panel-clinico/dashboard-metricas.logic"
import { usePanelClinicoData } from "@/lib/features-hooks/panel-clinico"

export function PanelClinicoMain() {
  const {
    cargando,
    error,
    refrescar,
    kpis,
    adherenciaTratamiento,
    saludMental,
    cargaClinica,
    engagement,
    alertas,
    solicitudes,
  } = usePanelClinicoData()

  if (cargando) return <PanelClinicoLoading />
  if (error) return <PanelClinicoError onReintentar={() => void refrescar()} />

  const metricas = calcularMetricasDashboard(kpis, cargaClinica)
  const sinUrgencias = metricas.requierenRevisionHoy === 0

  return (
    <div className="flex min-h-[calc(100dvh-7.5rem)] flex-col gap-3">
      <PanelClinicoHeader
        headline={formatearHeadlineRevision(metricas.requierenRevisionHoy)}
        sinUrgencias={sinUrgencias}
      />

      <PanelKpiCards kpis={kpis} metricas={metricas} />

      <section className="grid min-h-0 flex-1 grid-cols-1 gap-3 lg:grid-cols-12 lg:grid-rows-[max-content_minmax(0,1fr)] lg:items-stretch lg:gap-4">
        <div className="lg:col-span-8 lg:row-start-1">
          <PanelSeguimientoGeneral
            adherenciaTratamiento={adherenciaTratamiento}
            saludMental={saludMental}
          />
        </div>

        <div className="flex min-w-0 w-full self-stretch lg:col-span-4 lg:row-start-1">
          <PanelMetricasOperativas cargaClinica={cargaClinica} engagement={engagement} />
        </div>

        <div className="min-h-0 lg:col-span-12 lg:row-start-2">
          <PanelActividadReciente alertas={alertas} solicitudes={solicitudes} />
        </div>
      </section>
    </div>
  )
}
