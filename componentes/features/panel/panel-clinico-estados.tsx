import { ErrorInicializacion } from "@/componentes/ui/error-inicializacion"
import { CargaDatos } from "@/componentes/ui/carga-datos"
import { NOMBRES_ERROR_INICIALIZACION } from "@/lib/core/nombres-pagina-dashboard"

export function PanelClinicoLoading() {
  return <CargaDatos />
}

export function PanelClinicoError({ onReintentar }: { onReintentar: () => void }) {
  return (
    <ErrorInicializacion
      nombrePagina={NOMBRES_ERROR_INICIALIZACION.panelClinico}
      onReintentar={onReintentar}
    />
  )
}

export function PanelClinicoEmpty() {
  return (
    <div className="rounded-xl border border-slate-200 bg-white px-5 py-8 text-center text-slate-500">
      No se registran eventos clinicos pendientes en este bloque.
    </div>
  )
}
