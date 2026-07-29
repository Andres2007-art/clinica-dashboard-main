"use client"

import { useCallback, useState } from "react"
import { ejecutarCargaEstandar, type ResultadoCargaEstandar } from "@/lib/core/carga-estandar"

export function useCargaPagina(inicialCargando = true) {
  const [cargando, setCargando] = useState(inicialCargando)
  const [errorInicializacion, setErrorInicializacion] = useState(false)

  const ejecutarCarga = useCallback(
    async (
      operacion: (signal?: AbortSignal) => Promise<void>,
      opciones: { silencioso?: boolean; signal?: AbortSignal } = {},
    ): Promise<ResultadoCargaEstandar> => {
      const { silencioso = false, signal } = opciones

      if (!silencioso) {
        setCargando(true)
        setErrorInicializacion(false)
      }

      const resultado = await ejecutarCargaEstandar(operacion, { signal, silencioso })

      if (!silencioso) {
        setCargando(false)
        setErrorInicializacion(resultado === "error")
      }

      return resultado
    },
    [],
  )

  return {
    cargando,
    errorInicializacion,
    ejecutarCarga,
    setErrorInicializacion,
    setCargando,
  }
}
