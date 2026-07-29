"use client"

import { useEffect, useState } from "react"
import { usePathname, useRouter } from "next/navigation"
import {
  LayoutDashboard,
  Users,
  Bell,
  Inbox,
  X,
} from "lucide-react"
import { LogoBiaCareNet } from "@/componentes/ui/logo-bia-care-net"
import { EVENTO_ALERTAS_ACTUALIZADAS } from "@/lib/core/eventos-alertas"
import { AlertsService } from "@/lib/infra/api-client"
import { cn } from "@/lib/core/utilidades"

export function BarraLateral({
  open,
  onClose,
}: {
  open: boolean
  onClose: () => void
}) {
  const router = useRouter()
  const pathname = usePathname() // Detecta de forma automática en qué página está el usuario
  const [alertasUrgentes, setAlertasUrgentes] = useState(0)

  useEffect(() => {
    let activo = true

    async function cargarBadgeAlertas() {
      try {
        const count = await AlertsService.contarAlertasUrgentes()
        if (!activo) return
        setAlertasUrgentes(count)
      } catch (error) {
        console.error("No se pudo cargar el badge de alertas:", error)
        if (!activo) return
        setAlertasUrgentes(0)
      }
    }

    void cargarBadgeAlertas()

    const onActualizadas = () => {
      void cargarBadgeAlertas()
    }

    window.addEventListener(EVENTO_ALERTAS_ACTUALIZADAS, onActualizadas)

    return () => {
      activo = false
      window.removeEventListener(EVENTO_ALERTAS_ACTUALIZADAS, onActualizadas)
    }
  }, [pathname])

  const elementosNavegacion = [
    { label: "Panel clínico", icon: LayoutDashboard, path: "/" },
    { label: "Pacientes", icon: Users, path: "/pacientes" },
    { label: "Solicitudes", icon: Inbox, path: "/solicitudes" },
    { label: "Alertas", icon: Bell, path: "/alertas", badge: alertasUrgentes },
  ]

  return (
    <>
      {/* Backdrop para móviles */}
      {open && (
        <div
          className="fixed inset-0 z-30 bg-foreground/40 lg:hidden"
          onClick={onClose}
          aria-hidden="true"
        />
      )}

      <aside
        className={cn(
          "fixed inset-y-0 left-0 z-40 flex w-64 flex-col border-r border-slate-100 bg-white text-slate-400 transition-transform duration-300 lg:static lg:translate-x-0",
          open ? "translate-x-0" : "-translate-x-full",
        )}
      >
        {/* Cabecera de la Sidebar */}
        <div className="flex items-center justify-between gap-2 px-6 py-5">
          <div className="flex items-center gap-2.5">
            <LogoBiaCareNet size={40} />
            <div className="leading-tight">
              <p className="text-base font-semibold text-[#0C3535]">
                BIA CARE NET
              </p>
              <p className="text-xs text-slate-400">
                Salud Ocupacional
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="text-slate-400 hover:text-[#00A8A8] lg:hidden"
            aria-label="Cerrar menú"
          >
            <X className="size-5" />
          </button>
        </div>

        {/* Navegación Principal */}
        <nav className="flex-1 space-y-1 px-3 py-2">
          {elementosNavegacion.map((item) => {
            // Verifica de manera dinámica si la ruta actual coincide con el ítem del menú
            const isActive =
              item.path === "/"
                ? pathname === "/"
                : pathname === item.path || pathname.startsWith(`${item.path}/`)

            return (
              <button
                type="button"
                key={item.label}
                onClick={() => {
                  router.push(item.path)
                  onClose() // Cierra la sidebar automáticamente en móviles tras navegar
                }}
                className={cn(
                  "flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm transition-colors",
                  isActive
                    ? "bg-[#E6FBF9] font-semibold text-[#00A8A8] ring-1 ring-[#D2F7F2]"
                    : "font-medium text-slate-400 hover:bg-slate-50 hover:text-[#00A8A8]",
                )}
              >
                <item.icon className="size-[18px] shrink-0" />
                <span className="flex-1 text-left">{item.label}</span>
                {item.badge && (
                  <span
                    className={cn(
                      "flex size-5 items-center justify-center rounded-full text-[11px] font-semibold",
                      isActive
                        ? "bg-[#00A8A8]/10 text-[#00A8A8]"
                        : "bg-red-50 text-red-600",
                    )}
                  >
                    {item.badge}
                  </span>
                )}
              </button>
            )
          })}
        </nav>
      </aside>
    </>
  )
}
