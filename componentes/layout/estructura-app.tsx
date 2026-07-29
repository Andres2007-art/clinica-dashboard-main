"use client"

import { useState } from "react"
import { BarraLateral } from "./barra-lateral"
import { BarraSuperior } from "./barra-superior"

export function EstructuraApp({ children }: { children: React.ReactNode }) {
  const [barraAbierta, setBarraAbierta] = useState(false)

  return (
    <div className="flex min-h-screen bg-background">
      <BarraLateral open={barraAbierta} onClose={() => setBarraAbierta(false)} />

      <div className="flex min-w-0 flex-1 flex-col">
        <BarraSuperior onMenuClick={() => setBarraAbierta(true)} />

        <main className="flex min-h-0 flex-1 flex-col px-3 py-4 sm:px-4 lg:px-5">
          <div className="mx-auto flex min-h-0 w-full max-w-none flex-1 flex-col">
            {children}
          </div>
        </main>
      </div>
    </div>
  )
}
