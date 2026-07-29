"use client"

import { PanelAlertasRecientes } from "@/componentes/features/panel/panel-alertas-recientes"
import { PanelSolicitudesPacientes } from "@/componentes/features/panel/panel-solicitudes-pacientes"
import type { AlertaUI, SolicitudPanelUI } from "@/lib/features-hooks/panel-clinico/types"

type PanelActividadRecienteProps = {
  alertas: AlertaUI[]
  solicitudes: SolicitudPanelUI[]
}

export function PanelActividadReciente({ alertas, solicitudes }: PanelActividadRecienteProps) {
  return (
    <div className="grid min-h-0 grid-cols-1 gap-3 lg:grid-cols-2 lg:items-stretch">
      <PanelAlertasRecientes alertas={alertas} />
      <PanelSolicitudesPacientes solicitudes={solicitudes} />
    </div>
  )
}
