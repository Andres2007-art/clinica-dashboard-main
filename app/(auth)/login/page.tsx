import { redirect } from "next/navigation"
import { Suspense } from "react"
import { DESARROLLO_SIN_LOGIN } from "@/lib/core/dev.config"
import { InicioDeSesion } from "@/componentes/ui/inicio-de-sesion"

export default function PaginaLogin() {
  if (DESARROLLO_SIN_LOGIN) {
    redirect("/")
  }

  return (
    <main className="min-h-screen bg-[#F8FAFC]">
      <Suspense fallback={<div>Cargando...</div>}>
        <InicioDeSesion />
      </Suspense>
    </main>
  )
}
