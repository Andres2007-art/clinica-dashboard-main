"use client"

import { useEffect, useRef, useState } from "react"
import { usePathname } from "next/navigation"
import { LogOut, Menu, MoreVertical, User } from "lucide-react"
import { AuthService, type Usuario } from "@/lib/infra/auth.service"

interface PropiedadesBarraSuperior {
  onMenuClick: () => void
}

const titulosPorRuta: Record<string, { titulo: string; subtitulo: string }> = {
  "/": {
    titulo: "PANEL CLÍNICO",
    subtitulo: "Monitoreo general",
  },
  "/pacientes": {
    titulo: "PACIENTES",
    subtitulo: "Listado de pacientes monitoreados",
  },
  "/pacientes/nuevo": {
    titulo: "DATOS CLÍNICOS",
    subtitulo: "Información general",
  },
  "/pacientes/detalle": {
    titulo: "PERFIL DE PACIENTE",
    subtitulo: "Datos clínicos y plan de atención",
  },
  "/alertas": {
    titulo: "BANDEJA DE ALERTAS",
    subtitulo: "Registro de alertas detectadas durante el seguimiento clínico",
  },
  "/solicitudes": {
    titulo: "BANDEJA DE SOLICITUDES",
    subtitulo: "Solicitudes recibidas que requieren atención y decisión médica",
  },
}

function limpiarNombreVisible(nombre: string): string {
  return nombre.replace(/\s*\([^)]*\)/g, "").replace(/\s+/g, " ").trim()
}

function resolverTituloPagina(pathname: string) {
  if (pathname === "/pacientes/nuevo") return titulosPorRuta["/pacientes/nuevo"]
  if (pathname.startsWith("/pacientes/")) return titulosPorRuta["/pacientes/detalle"]
  return titulosPorRuta[pathname] ?? null
}

export function BarraSuperior({ onMenuClick }: PropiedadesBarraSuperior) {
  const pathname = usePathname()
  const [usuario, setUsuario] = useState<Usuario | null>(null)
  const [menuAbierto, setMenuAbierto] = useState(false)
  const menuRef = useRef<HTMLDivElement>(null)
  const tituloPagina = resolverTituloPagina(pathname)

  useEffect(() => {
    const local = AuthService.obtenerUsuarioActual()
    if (local) {
      setUsuario(local)
      return
    }

    void AuthService.obtenerUsuarioDesdeBackend().then(setUsuario)
  }, [])

  useEffect(() => {
    if (!menuAbierto) return

    const cerrarAlClickExterno = (event: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setMenuAbierto(false)
      }
    }

    document.addEventListener("mousedown", cerrarAlClickExterno)
    return () => document.removeEventListener("mousedown", cerrarAlClickExterno)
  }, [menuAbierto])

  const nombreVisible = limpiarNombreVisible(usuario?.nombre ?? "Usuario clínico")
  const rolVisible =
    usuario?.rol === "administrador"
      ? "Administrador"
      : usuario?.rol === "enfermero"
        ? "Enfermería"
        : "Médico"

  const cerrarSesion = () => {
    setMenuAbierto(false)
    AuthService.logout()
  }

  return (
    <header className="sticky top-0 z-30 flex h-16 w-full items-center justify-between border-b border-border bg-background/95 px-4 backdrop-blur-sm sm:px-6 lg:px-8">
      <div className="flex min-w-0 items-center gap-3">
        <button
          type="button"
          onClick={onMenuClick}
          className="shrink-0 rounded-lg p-2 text-muted-foreground hover:bg-accent hover:text-foreground lg:hidden"
          aria-label="Abrir menú"
        >
          <Menu className="size-5" />
        </button>

        {tituloPagina ? (
          <div className="min-w-0 leading-tight">
            <h1 className="truncate text-base font-bold tracking-tight text-[#00A8A8] sm:text-lg">
              {tituloPagina.titulo}
            </h1>
            <p className="truncate text-xs text-muted-foreground sm:text-sm">{tituloPagina.subtitulo}</p>
          </div>
        ) : null}
      </div>

      <div className="flex shrink-0 items-center gap-3 sm:gap-4">
        <div className="hidden h-5 w-px bg-border sm:block" />

        <div className="flex items-center gap-2 sm:gap-3">
          <div className="hidden text-right leading-tight sm:block">
            <p className="max-w-[180px] truncate text-sm font-semibold text-[#0C3535]">{nombreVisible}</p>
            <p className="text-xs text-muted-foreground">{rolVisible}</p>
          </div>

          <div className="flex size-9 items-center justify-center rounded-full bg-primary/10 text-primary">
            <User className="size-4" />
          </div>

          <div className="relative" ref={menuRef}>
            <button
              type="button"
              onClick={() => setMenuAbierto((prev) => !prev)}
              className="rounded-lg p-1.5 text-muted-foreground hover:bg-accent hover:text-foreground"
              aria-label="Menú de usuario"
              aria-expanded={menuAbierto}
            >
              <MoreVertical className="size-4" />
            </button>

            {menuAbierto ? (
              <div className="absolute right-0 top-full z-50 mt-1 min-w-[180px] rounded-lg border border-border bg-background py-1 shadow-lg">
                <button
                  type="button"
                  onClick={cerrarSesion}
                  className="flex w-full items-center gap-2 px-3 py-2 text-left text-sm text-foreground hover:bg-accent"
                >
                  <LogOut className="size-4" />
                  Cerrar sesión
                </button>
              </div>
            ) : null}
          </div>
        </div>
      </div>
    </header>
  )
}
