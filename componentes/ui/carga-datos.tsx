"use client"

import { Loader2 } from "lucide-react"
import { CARGA_ESTANDAR } from "@/lib/core/carga-estandar"
import { cn } from "@/lib/core/utilidades"

type PropiedadesCargaDatos = {
  className?: string
  alturaMinima?: string
}

export function CargaDatos({
  className,
  alturaMinima = CARGA_ESTANDAR.alturaMinima,
}: PropiedadesCargaDatos) {
  return (
    <div
      className={cn("flex items-center justify-center", alturaMinima, className)}
      role="status"
      aria-live="polite"
      aria-busy="true"
    >
      <Loader2 className="size-10 animate-spin text-[#0C3535]" aria-hidden />
      <span className="sr-only">Cargando datos</span>
    </div>
  )
}
