import type {
  CargaClinica,
  Engagement,
  EstadoGeneral,
  IndiceSalud,
  KpiPanelState,
} from "@/lib/features-hooks/panel-clinico/types"
import {
  ETIQUETA_SIN_DATOS,
  FORMULA_ESTADO_GENERAL,
} from "@/lib/features-hooks/panel-clinico/seguimiento-general.logic"

export const KPIS_PANEL_VACIOS: KpiPanelState = {
  totalPacientes: 0,
  pacientesCriticos: 0,
  pacientesRiesgo: 0,
  alertasInformativas: 0,
}

export const CARGA_CLINICA_VACIA: CargaClinica = {
  total: 0,
  porcentajePacientes: 0,
  solicitudes: 0,
  alertas: 0,
}

export const INDICE_SALUD_SIN_DATOS: IndiceSalud = {
  valor: 0,
  tieneDatos: false,
  variacion: 0,
  esPositiva: true,
}

export const ESTADO_GENERAL_SIN_DATOS: EstadoGeneral = {
  valor: 0,
  etiqueta: ETIQUETA_SIN_DATOS,
  formulaTexto: FORMULA_ESTADO_GENERAL,
}

export const ENGAGEMENT_SIN_DATOS: Engagement = {
  valor: 0,
  etiqueta: "Sin datos del servidor",
  variacion: 0,
  esPositiva: true,
}
