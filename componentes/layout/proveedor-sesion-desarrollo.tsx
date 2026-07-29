"use client"

import { useEffect, useState } from "react"
import { AuthService } from "@/lib/infra/auth.service"
import { DESARROLLO_SIN_LOGIN } from "@/lib/core/dev.config"

interface PropiedadesProveedorSesionDesarrollo {
  children: React.ReactNode
}

export function ProveedorSesionDesarrollo({ children }: PropiedadesProveedorSesionDesarrollo) {
  const [listo, setListo] = useState(!DESARROLLO_SIN_LOGIN)

  useEffect(() => {
    if (!DESARROLLO_SIN_LOGIN) return

    void AuthService.ensureSesionDesarrollo().finally(() => {
      setListo(true)
    })
  }, [])

  if (!listo) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#F8FAFC] text-sm text-slate-500">
        Conectando con el backend clínico…
      </div>
    )
  }

  return children
}
