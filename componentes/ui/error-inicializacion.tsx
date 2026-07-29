"use client"

import { AlertTriangle } from "lucide-react"

type PropiedadesErrorInicializacion = {
  nombrePagina: string
  onReintentar: () => void
}

export function ErrorInicializacion({ nombrePagina, onReintentar }: PropiedadesErrorInicializacion) {
  return (
    <div className="rounded-xl border border-red-200 bg-red-50 px-5 py-6 text-center">
      <AlertTriangle className="mx-auto mb-2 size-6 text-red-600" aria-hidden />
      <p className="text-sm font-semibold text-red-700">Error al inicializar {nombrePagina}</p>
      <button
        type="button"
        onClick={onReintentar}
        className="mt-3 rounded bg-red-600 px-3 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-red-700"
      >
        Reintentar inicialización
      </button>
    </div>
  )
}
