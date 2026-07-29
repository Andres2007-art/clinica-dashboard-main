"use client"

import React, { useState } from "react"
import { useSearchParams } from "next/navigation"
import { AuthService } from "@/lib/infra/auth.service"
import { MOCK_ACTIVO, MOCK_CREDENTIALS } from "@/lib/infra/auth.mock"
import { LogoBiaCareNet } from "@/componentes/ui/logo-bia-care-net"
import { Button } from "./boton"
import { Input } from "./entrada"

export function InicioDeSesion() {
  const searchParams = useSearchParams()
  const [identificador, setIdentificador] = useState("")
  const [contrasenia, setContrasenia] = useState("")
  const [error, setError] = useState<string | null>(null)
  const [cargando, setCargando] = useState(false)

  const redirigirTrasLogin = () => {
    const callbackUrl = searchParams.get("callbackUrl")
    const destinoSeguro =
      callbackUrl && callbackUrl.startsWith("/") && !callbackUrl.startsWith("//")
        ? callbackUrl
        : "/"

    window.location.assign(destinoSeguro)
  }

  const unirseAlSistema = async (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)
    setCargando(true)

    try {
      const respuesta = await AuthService.login(identificador, contrasenia)
      if (respuesta.exito) {
        redirigirTrasLogin()
      } else {
        setError(respuesta.error || "Ocurrió un error inesperado.")
      }
    } catch {
      setError("Error de conexión con el servicio de autenticación.")
    } finally {
      setCargando(false)
    }
  }

  return (
    <div className="grid min-h-screen w-full overflow-hidden rounded-none bg-[#F8FAFC] lg:grid-cols-2">
      <section className="relative hidden items-center justify-center bg-[#0C3535] px-10 lg:flex">
        <div
          className="absolute inset-0 opacity-35"
          style={{
            backgroundImage:
              "radial-gradient(circle at 20% 20%, rgba(255,255,255,0.18), transparent 38%), radial-gradient(circle at 80% 80%, rgba(210,247,242,0.35), transparent 42%)",
          }}
          aria-hidden="true"
        />
        <div className="relative z-10 flex max-w-md flex-col items-center text-center">
          <LogoBiaCareNet size={88} className="mb-5 drop-shadow-lg" />
          <h1 className="text-4xl font-bold tracking-tight text-white">BIA CARE NET</h1>
          <p className="mt-3 text-lg font-medium text-[#D2F7F2]">Salud en un solo lugar</p>
        </div>
      </section>

      <section className="flex items-center justify-center px-4 py-10 lg:px-10">
        <div className="w-full max-w-md rounded-xl border border-slate-200 bg-white p-8 shadow-sm">
          <div className="mb-6 text-center">
            <h2 className="text-2xl font-bold tracking-tight text-[#00A8A8]">INICIAR SESIÓN</h2>
            <p className="mt-1 text-sm text-[#00A8A8]/80">
              Acceso exclusivo para personal clínico autorizado
            </p>
          </div>

          <form onSubmit={unirseAlSistema} className="space-y-4">
            <div>
              <label
                htmlFor="identificador"
                className="mb-1 block text-xs font-medium uppercase tracking-wider text-[#0C3535]"
              >
                Correo o usuario
              </label>
              <Input
                id="identificador"
                type="text"
                autoComplete="username"
                value={identificador}
                onChange={(e) => setIdentificador(e.target.value)}
                placeholder="correo@institucion.cl o usuario"
                disabled={cargando}
                required
                className="w-full border-slate-200 bg-white focus-visible:border-[#00A8A8] focus-visible:ring-[#D2F7F2]"
              />
            </div>

            <div>
              <label
                htmlFor="contrasenia"
                className="mb-1 block text-xs font-medium uppercase tracking-wider text-[#0C3535]"
              >
                Contraseña
              </label>
              <Input
                id="contrasenia"
                type="password"
                autoComplete="current-password"
                value={contrasenia}
                onChange={(e) => setContrasenia(e.target.value)}
                placeholder="••••••••"
                disabled={cargando}
                required
                className="w-full border-slate-200 bg-white focus-visible:border-[#00A8A8] focus-visible:ring-[#D2F7F2]"
              />
            </div>

            {error ? (
              <div
                role="alert"
                className="rounded-lg border border-red-200 bg-red-50 p-3 text-xs text-red-600"
              >
                {error}
              </div>
            ) : null}

            <Button
              type="submit"
              className="w-full justify-center rounded-lg border-none bg-[#00A8A8] py-2.5 font-medium text-white transition-colors hover:bg-[#008A8A]"
              disabled={cargando}
            >
              {cargando ? "Validando credenciales..." : "Ingresar al Dashboard"}
            </Button>
          </form>

          {MOCK_ACTIVO ? (
            <div className="mt-6 rounded-xl border border-blue-200 bg-blue-50 p-4 text-sm text-blue-900 shadow-sm">
              <div className="mb-1 flex items-center gap-2 font-semibold text-blue-950">
                <span>Modo Desarrollo Local Activo</span>
              </div>
              <p className="mb-2 text-xs text-blue-700">
                El backend de autenticación está desconectado. Use los siguientes datos de prueba:
              </p>
              <div className="select-all space-y-1.5 rounded-lg border border-blue-100 bg-white p-3 font-mono text-xs text-gray-800 shadow-inner">
                <div>
                  <span className="text-gray-400">Usuario:</span> {MOCK_CREDENTIALS.identifier}
                </div>
                <div>
                  <span className="text-gray-400">Contraseña:</span> {MOCK_CREDENTIALS.password}
                </div>
              </div>
            </div>
          ) : null}

          <div className="mt-6 border-t border-slate-100 pt-4 text-center">
            <p className="text-xs text-slate-400">
              {MOCK_ACTIVO
                ? "Sesión simulada localmente. Sin validación del servidor clínico."
                : "Las credenciales son validadas por el servidor clínico."}
            </p>
          </div>
        </div>
      </section>
    </div>
  )
}
