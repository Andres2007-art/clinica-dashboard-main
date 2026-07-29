"use client"

import { useCallback, useEffect, useMemo, useState } from "react"
import { mapearDashboardAPIaUI, mapearSolicitudApiAPanelUI } from "@/lib/features-hooks/panel-clinico/mappers"
import {
  CARGA_CLINICA_VACIA,
  ENGAGEMENT_SIN_DATOS,
  ESTADO_GENERAL_SIN_DATOS,
  INDICE_SALUD_SIN_DATOS,
  KPIS_PANEL_VACIOS,
} from "@/lib/features-hooks/panel-clinico/empty-states"
import type {
  AlertaUI,
  DashboardBackendResponse,
  Engagement,
  EstadoGeneral,
  IndiceSalud,
  SolicitudPanelUI,
} from "@/lib/features-hooks/panel-clinico/types"
import { DashboardService } from "@/lib/infra/api-client"
import { obtenerSolicitudesCrudas } from "@/lib/infra/solicitud.repository"

function ordenPrioridadSolicitud(prioridad?: string): number {
  const value = (prioridad ?? "").toLowerCase()
  if (value.includes("urg")) return 0
  if (value.includes("alta")) return 1
  if (value.includes("baja")) return 3
  return 2
}

function ordenarSolicitudesPanel(solicitudes: SolicitudPanelUI[]): SolicitudPanelUI[] {
  return [...solicitudes].sort((a, b) => {
    const prioridad = ordenPrioridadSolicitud(a.prioridad) - ordenPrioridadSolicitud(b.prioridad)
    if (prioridad !== 0) return prioridad
    return new Date(b.createdAt ?? 0).getTime() - new Date(a.createdAt ?? 0).getTime()
  })
}

export function usePanelClinicoData() {
  const [cargando, setCargando] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [kpis, setKpis] = useState(KPIS_PANEL_VACIOS)
  const [cargaClinica, setCargaClinica] = useState(CARGA_CLINICA_VACIA)
  const [alertas, setAlertas] = useState<AlertaUI[]>([])
  const [solicitudes, setSolicitudes] = useState<SolicitudPanelUI[]>([])
  const [adherenciaTratamiento, setAdherenciaTratamiento] =
    useState<IndiceSalud>(INDICE_SALUD_SIN_DATOS)
  const [saludMental, setSaludMental] = useState<IndiceSalud>(INDICE_SALUD_SIN_DATOS)
  const [estadoGeneral, setEstadoGeneral] = useState<EstadoGeneral>(ESTADO_GENERAL_SIN_DATOS)
  const [engagement, setEngagement] = useState<Engagement>(ENGAGEMENT_SIN_DATOS)

  const cargarDatosPanel = useCallback(async () => {
    setCargando(true)
    setError(null)

    try {
      const respuestaBackend =
        await DashboardService.obtenerDashboardCompleto<DashboardBackendResponse>()
      const datosFormateados = mapearDashboardAPIaUI(respuestaBackend)

      let solicitudesPanel = datosFormateados.solicitudes

      try {
        const solicitudesBackend = await obtenerSolicitudesCrudas()
        if (solicitudesBackend.length > 0) {
          solicitudesPanel = ordenarSolicitudesPanel(solicitudesBackend.map(mapearSolicitudApiAPanelUI))
        }
      } catch (requestsError) {
        console.warn("[usePanelClinicoData] fallback solicitudes dashboard:", requestsError)
      }

      setKpis(datosFormateados.kpis)
      setCargaClinica(datosFormateados.cargaClinica)
      setAlertas(datosFormateados.alertas)
      setSolicitudes(solicitudesPanel)
      setAdherenciaTratamiento(datosFormateados.adherenciaTratamiento)
      setSaludMental(datosFormateados.saludMental)
      setEstadoGeneral(datosFormateados.estadoGeneral)
      setEngagement(datosFormateados.engagement)
    } catch (err) {
      console.error("[usePanelClinicoData] error:", err)
      setError("No se pudo cargar el panel clínico. Verifique la conexión con el servidor.")
    } finally {
      setCargando(false)
    }
  }, [])

  useEffect(() => {
    void cargarDatosPanel()
  }, [cargarDatosPanel])

  const solicitudesRecientes = useMemo(() => ordenarSolicitudesPanel(solicitudes).slice(0, 3), [solicitudes])
  const alertasRecientes = useMemo(() => alertas.slice(0, 3), [alertas])

  return {
    cargando,
    error,
    refrescar: cargarDatosPanel,
    kpis,
    adherenciaTratamiento,
    saludMental,
    estadoGeneral,
    cargaClinica,
    engagement,
    solicitudes: solicitudesRecientes,
    alertas: alertasRecientes,
    solicitudesCompletas: solicitudes,
  }
}
