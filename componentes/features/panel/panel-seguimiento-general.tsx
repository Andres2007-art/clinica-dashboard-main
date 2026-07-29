"use client"

import { useMemo } from "react"
import { Info } from "lucide-react"
import type { IndiceSaludInput } from "@/lib/features-hooks/panel-clinico/types"
import {
  calcularEstadoGeneral,
  construirFormulaEstadoGeneral,
  formatearTendenciaSemanal,
  getAdherenciaLabel,
  getEstadoGeneralLabel,
  getSaludMentalLabel,
  puedeCalcularEstadoGeneral,
  resolverIndiceSalud,
  TITULOS_SEGUIMIENTO,
} from "@/lib/features-hooks/panel-clinico/seguimiento-general.logic"
import { cn } from "@/lib/core/utilidades"

type DonutIndiceProps = {
  valor: number
  maximo?: number
  colorArco: string
  colorTrack: string
  titulo: string
  subtituloEncabezado?: string
  etiquetaEstado?: string
  variacion?: number
  esPositiva?: boolean
  formulaTexto?: string
  mostrarPorcentaje?: boolean
  tamanoPx?: number
}

function DonutIndice({
  valor,
  maximo = 100,
  colorArco,
  colorTrack,
  titulo,
  subtituloEncabezado,
  etiquetaEstado,
  variacion,
  esPositiva,
  formulaTexto,
  mostrarPorcentaje = true,
  tamanoPx = 120,
}: DonutIndiceProps) {
  const viewSize = tamanoPx
  const radio = Math.round(tamanoPx * 0.35)
  const stroke = Math.max(7, Math.round(tamanoPx * 0.067))
  const center = viewSize / 2
  const circunferencia = 2 * Math.PI * radio
  const progreso = Math.min(100, Math.max(0, (valor / maximo) * 100))
  const offset = circunferencia - (progreso / 100) * circunferencia

  const textoCentro = mostrarPorcentaje ? `${valor}%` : `${valor}/${maximo}`
  const tendencia = formatearTendenciaSemanal(variacion, esPositiva)

  return (
    <div className="flex h-full flex-col items-center justify-center px-3 py-4 text-center">
      <p className="text-sm font-semibold leading-snug text-[#0C3535]">{titulo}</p>
      {subtituloEncabezado ? (
        <p className="mt-0.5 text-xs font-medium text-slate-500">{subtituloEncabezado}</p>
      ) : null}

      <div className="relative my-3 shrink-0" style={{ width: tamanoPx, height: tamanoPx }}>
        <svg viewBox={`0 0 ${viewSize} ${viewSize}`} className="size-full -rotate-90">
          <circle cx={center} cy={center} r={radio} fill="none" stroke={colorTrack} strokeWidth={stroke} />
          <circle
            cx={center}
            cy={center}
            r={radio}
            fill="none"
            stroke={colorArco}
            strokeWidth={stroke}
            strokeLinecap="round"
            strokeDasharray={circunferencia}
            strokeDashoffset={offset}
          />
        </svg>
        <span
          className={cn(
            "absolute inset-0 flex items-center justify-center font-bold text-[#0C3535]",
            mostrarPorcentaje ? "text-2xl" : "text-lg leading-none tracking-tight",
          )}
        >
          {textoCentro}
        </span>
      </div>

      {etiquetaEstado ? (
        <p className="max-w-[11rem] text-xs leading-snug text-slate-600">{etiquetaEstado}</p>
      ) : null}

      {formulaTexto ? (
        <p className="mt-0.5 text-xs leading-snug text-slate-500">{formulaTexto}</p>
      ) : null}

      {tendencia ? (
        <p
          className={cn(
            "mt-1 text-xs font-semibold",
            tendencia.esPositiva ? "text-emerald-600" : "text-red-500",
          )}
        >
          {tendencia.texto}
        </p>
      ) : null}
    </div>
  )
}

type PanelSeguimientoGeneralProps = {
  adherenciaTratamiento?: IndiceSaludInput
  saludMental?: IndiceSaludInput
}

export function PanelSeguimientoGeneral({
  adherenciaTratamiento,
  saludMental,
}: PanelSeguimientoGeneralProps) {
  const adherencia = useMemo(
    () => resolverIndiceSalud(adherenciaTratamiento),
    [adherenciaTratamiento],
  )

  const saludMentalNorm = useMemo(
    () => resolverIndiceSalud(saludMental),
    [saludMental],
  )

  const estadoGeneral = useMemo(() => {
    const formulaTexto = construirFormulaEstadoGeneral()
    const puedeCalcular = puedeCalcularEstadoGeneral(adherencia, saludMentalNorm)
    const valor = puedeCalcular
      ? calcularEstadoGeneral(adherencia.valor, saludMentalNorm.valor)
      : 0

    return {
      valor,
      etiqueta: getEstadoGeneralLabel(
        valor,
        adherencia.tieneDatos,
        saludMentalNorm.tieneDatos,
      ),
      formulaTexto,
    }
  }, [adherencia, saludMentalNorm])

  return (
    <div className="flex h-full flex-col overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
      <div className="border-b border-slate-100 bg-[#E6FBF9]/60 px-4 py-2.5">
        <h2 className="text-base font-semibold text-[#0C3535]">{TITULOS_SEGUIMIENTO.seccion}</h2>
      </div>

      <div className="grid flex-1 grid-cols-1 divide-y divide-slate-200 sm:grid-cols-3 sm:divide-x sm:divide-y-0">
        <DonutIndice
          valor={adherencia.valor}
          colorArco="#0f766e"
          colorTrack="#ccfbf1"
          titulo={TITULOS_SEGUIMIENTO.adherencia}
          etiquetaEstado={getAdherenciaLabel(adherencia.valor, adherencia.tieneDatos)}
          variacion={adherencia.tieneDatos ? adherencia.variacion : undefined}
          esPositiva={adherencia.esPositiva}
        />
        <DonutIndice
          valor={saludMentalNorm.valor}
          colorArco="#7c3aed"
          colorTrack="#ede9fe"
          titulo={TITULOS_SEGUIMIENTO.saludMental}
          etiquetaEstado={getSaludMentalLabel(saludMentalNorm.valor, saludMentalNorm.tieneDatos)}
          variacion={saludMentalNorm.tieneDatos ? saludMentalNorm.variacion : undefined}
          esPositiva={saludMentalNorm.esPositiva}
        />
        <DonutIndice
          valor={estadoGeneral.valor}
          colorArco="#0C3535"
          colorTrack="#D2F7F2"
          titulo={TITULOS_SEGUIMIENTO.estadoGeneral}
          etiquetaEstado={estadoGeneral.etiqueta}
        />
      </div>

      <div className="mt-auto flex items-center gap-1.5 border-t border-slate-100 bg-slate-50/40 px-4 py-2.5 text-xs text-slate-500">
        <Info className="size-3.5 shrink-0" strokeWidth={2} />
        <span>{TITULOS_SEGUIMIENTO.notaPeriodo}</span>
      </div>
    </div>
  )
}
