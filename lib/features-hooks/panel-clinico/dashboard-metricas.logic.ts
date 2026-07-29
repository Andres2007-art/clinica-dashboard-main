import type { CargaClinica, KpiPanelState } from "@/lib/features-hooks/panel-clinico/types"

export type MetricasDashboardAlertas = {
  /** Alertas urgentes (critical + risk). */
  requierenRevisionHoy: number
  /** Solo severidad `critical`. */
  alertasCriticas: number
  /** Solo severidad `risk`. */
  alertasRiesgo: number
  /** Severidad `informational`. */
  alertasInformativas: number
}

export function calcularMetricasDashboard(
  kpis: KpiPanelState,
  _cargaClinica: CargaClinica,
): MetricasDashboardAlertas {
  const alertasCriticas = kpis.pacientesCriticos
  const alertasRiesgo = kpis.pacientesRiesgo
  const alertasInformativas = kpis.alertasInformativas

  return {
    alertasCriticas,
    alertasRiesgo,
    alertasInformativas,
    requierenRevisionHoy: alertasCriticas + alertasRiesgo,
  }
}

export function formatearHeadlineRevision(cantidad: number): string {
  if (cantidad === 0) {
    return "Ningún paciente requiere revisión inmediata"
  }
  if (cantidad === 1) {
    return "1 paciente requiere revisión hoy"
  }
  return `${cantidad} pacientes requieren revisión hoy`
}
