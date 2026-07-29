export const CARGA_ESTANDAR = {
  reintentosMax: 3,
  reintentoBaseMs: 400,
  duracionMinimaMs: 600,
  alturaMinima: "min-h-[16rem]",
} as const

export type ResultadoCargaEstandar = "success" | "error"

export async function esperarReintentoCarga(intento: number, signal?: AbortSignal): Promise<void> {
  const ms = CARGA_ESTANDAR.reintentoBaseMs * 2 ** intento

  await new Promise<void>((resolve, reject) => {
    const timer = setTimeout(resolve, ms)

    if (!signal) return

    const onAbort = () => {
      clearTimeout(timer)
      reject(new DOMException("Aborted", "AbortError"))
    }

    signal.addEventListener("abort", onAbort, { once: true })
  })
}

export async function ejecutarCargaEstandar(
  operacion: (signal?: AbortSignal) => Promise<void>,
  opciones: { signal?: AbortSignal; silencioso?: boolean } = {},
): Promise<ResultadoCargaEstandar> {
  const { signal, silencioso = false } = opciones
  const inicio = Date.now()

  for (let intento = 0; intento < CARGA_ESTANDAR.reintentosMax; intento++) {
    try {
      await operacion(signal)

      if (!silencioso) {
        const restante = CARGA_ESTANDAR.duracionMinimaMs - (Date.now() - inicio)
        if (restante > 0) {
          await new Promise<void>((resolve) => setTimeout(resolve, restante))
        }
      }

      return "success"
    } catch {
      if (signal?.aborted) return "error"

      if (intento < CARGA_ESTANDAR.reintentosMax - 1) {
        await esperarReintentoCarga(intento, signal)
      }
    }
  }

  return "error"
}
