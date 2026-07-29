"use client"

import { useCallback, useEffect, useMemo, useRef, useState } from "react"
import { useRouter } from "next/navigation"
import {
  Search,
  ChevronDown,
  ChevronLeft,
  ChevronsLeft,
  ChevronsRight,
  UserPlus,
  Eye,
} from "lucide-react"
import { Input } from "@/componentes/ui/entrada"
import { ErrorInicializacion } from "@/componentes/ui/error-inicializacion"
import { CargaDatos } from "@/componentes/ui/carga-datos"
import { cn } from "@/lib/core/utilidades"
import { NOMBRES_ERROR_INICIALIZACION } from "@/lib/core/nombres-pagina-dashboard"
import { configuracionEstado, type EstadoRiesgo } from "@/lib/domain/alerta.model"
import {
  clasificarAlertaLista,
  esPacienteActivo,
  etiquetaSexo,
  type FiltroAlertaLista,
  type FiltroEstadoOperativo,
  type Paciente,
} from "@/lib/domain/paciente.model"
import { mapPacienteListApiToPaciente } from "@/lib/features-hooks/pacientes/mappers"
import { useCargaPagina } from "@/lib/features-hooks/use-carga-pagina"
import { listarPacientesDoctor } from "@/lib/infra/paciente.repository"

const ELEMENTOS_POR_PAGINA = 10
/** Polling con `fetch` para mantener el listado actualizado (sin botón Refrescar). */
const FETCH_TIEMPO_REAL_ACTIVO = true
const INTERVALO_FETCH_MS = 30_000

const opcionesFiltroAlerta: { valor: FiltroAlertaLista; etiqueta: string; color?: string }[] = [
  { valor: "todos", etiqueta: "Todas las alertas" },
  { valor: "critico", etiqueta: "Crítico", color: "text-red-600" },
  { valor: "riesgo", etiqueta: "Riesgo", color: "text-amber-700" },
  { valor: "informativo", etiqueta: "Informativo", color: "text-blue-600" },
  { valor: "sin alerta", etiqueta: "Sin alerta", color: "text-slate-600" },
]

const opcionesFiltroEstado: { valor: FiltroEstadoOperativo; etiqueta: string; color?: string }[] = [
  { valor: "todos", etiqueta: "Todos los Estados" },
  { valor: "activo", etiqueta: "Activo", color: "text-emerald-700" },
  { valor: "inactivo", etiqueta: "Inactivo", color: "text-amber-600" },
]

function etiquetaFiltroAlerta(valor: FiltroAlertaLista) {
  return opcionesFiltroAlerta.find((o) => o.valor === valor)?.etiqueta ?? "Todas las Alertas"
}

function etiquetaFiltroEstado(valor: FiltroEstadoOperativo) {
  return opcionesFiltroEstado.find((o) => o.valor === valor)?.etiqueta ?? "Todos los Estados"
}

/** Sin endpoint de médico asignado en el API; placeholder hasta integración backend. */
const PERSONAL_A_CARGO_MOCK = "-"

function normalizarBusquedaTelefono(valor: string) {
  return valor.replace(/[^\d+]/g, "")
}

function BadgeRiesgoPaciente({ paciente }: { paciente: Paciente }) {
  const tipo = clasificarAlertaLista(paciente)

  if (tipo === "sin alerta") {
    return (
      <span className="inline-flex rounded-md border border-slate-200 bg-white px-2.5 py-1 text-xs font-semibold text-slate-700 shadow-xs">
        Sin alerta
      </span>
    )
  }

  const cfg = configuracionEstado[tipo as EstadoRiesgo]

  return (
    <span
      className={cn(
        "inline-flex rounded-md border px-2.5 py-1 text-xs font-semibold",
        cfg.distintivo,
      )}
    >
      {cfg.etiqueta}
    </span>
  )
}

function BadgeEstadoOperativo({ activo }: { activo: boolean }) {
  return activo ? (
    <span className="inline-flex rounded-md border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-800">
      Activo
    </span>
  ) : (
    <span className="inline-flex rounded-md border border-amber-200 bg-amber-50 px-3 py-1 text-xs font-semibold text-amber-800">
      Inactivo
    </span>
  )
}

function MenuFiltro<T extends string>({
  etiqueta,
  valor,
  opciones,
  onChange,
}: {
  etiqueta: string
  valor: T
  opciones: { valor: T; etiqueta: string; color?: string }[]
  onChange: (valor: T) => void
}) {
  const [abierto, setAbierto] = useState(false)
  const ref = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!abierto) return
    const cerrar = (event: MouseEvent) => {
      if (ref.current && !ref.current.contains(event.target as Node)) setAbierto(false)
    }
    document.addEventListener("mousedown", cerrar)
    return () => document.removeEventListener("mousedown", cerrar)
  }, [abierto])

  return (
    <div ref={ref} className="relative min-w-[190px]">
      <button
        type="button"
        onClick={() => setAbierto((prev) => !prev)}
        className="flex h-10 w-full cursor-pointer items-center justify-between gap-2 rounded-lg border border-slate-200 bg-white px-3 text-sm font-medium text-slate-700 shadow-xs transition-colors hover:bg-slate-50"
      >
        <span className="truncate">{etiqueta}</span>
        <ChevronDown className={cn("size-4 shrink-0 text-slate-400 transition-transform", abierto && "rotate-180")} />
      </button>

      {abierto ? (
        <div className="absolute right-0 z-20 mt-1 min-w-full overflow-hidden rounded-lg border border-slate-200 bg-white py-1 shadow-lg">
          {opciones.map((opcion) => (
            <button
              key={opcion.valor}
              type="button"
              onClick={() => {
                onChange(opcion.valor)
                setAbierto(false)
              }}
              className={cn(
                "flex w-full cursor-pointer px-4 py-2.5 text-left text-sm transition-colors hover:bg-slate-50",
                valor === opcion.valor ? "bg-slate-50 font-semibold" : "font-medium",
                opcion.color,
              )}
            >
              {opcion.etiqueta}
            </button>
          ))}
        </div>
      ) : null}
    </div>
  )
}

export function ListaDePacientes() {
  const router = useRouter()
  const [busqueda, setBusqueda] = useState("")
  const [filtroAlerta, setFiltroAlerta] = useState<FiltroAlertaLista>("todos")
  const [filtroEstado, setFiltroEstado] = useState<FiltroEstadoOperativo>("todos")
  const [paginaActual, setPaginaActual] = useState(1)
  const [pacientesData, setPacientesData] = useState<Paciente[]>([])
  const [totalCount, setTotalCount] = useState(0)
  const { cargando, errorInicializacion, ejecutarCarga } = useCargaPagina()

  const cargarPacientes = useCallback(async (activo: { current: boolean }, silencioso = false) => {
    const resultado = await ejecutarCarga(async () => {
      const query = new URLSearchParams({
        limit: "100",
        offset: "0",
      }).toString()

      const payload = await listarPacientesDoctor(query)
      const pacientesNormalizados = (payload.patients ?? []).map(mapPacienteListApiToPaciente)

      if (!activo.current) return
      setPacientesData(pacientesNormalizados)
      setTotalCount(payload.count ?? pacientesNormalizados.length)
    }, { silencioso })

    if (resultado === "error" && activo.current) {
      setPacientesData([])
      setTotalCount(0)
    }
  }, [ejecutarCarga])

  useEffect(() => {
    const activo = { current: true }
    void cargarPacientes(activo)

    let intervalId: ReturnType<typeof setInterval> | undefined
    if (FETCH_TIEMPO_REAL_ACTIVO && !busqueda.trim()) {
      intervalId = setInterval(() => {
        void cargarPacientes(activo, true)
      }, INTERVALO_FETCH_MS)
    }

    return () => {
      activo.current = false
      if (intervalId) clearInterval(intervalId)
    }
  }, [busqueda, cargarPacientes])

  const pacientesFiltrados = useMemo(() => {
    const textoBusqueda = busqueda.trim().toLowerCase()
    const telefonoBuscado = normalizarBusquedaTelefono(textoBusqueda)
    return pacientesData.filter((paciente) => {
      const alerta = clasificarAlertaLista(paciente)
      const activo = esPacienteActivo(paciente.statusBackend)

      if (filtroAlerta !== "todos" && alerta !== filtroAlerta) return false
      if (filtroEstado === "activo" && !activo) return false
      if (filtroEstado === "inactivo" && activo) return false

      if (
        textoBusqueda &&
        !paciente.nombre.toLowerCase().includes(textoBusqueda) &&
        !paciente.cedula.toLowerCase().includes(textoBusqueda) &&
        !(paciente.phoneNumber ?? "").toLowerCase().includes(textoBusqueda) &&
        !(telefonoBuscado && normalizarBusquedaTelefono(paciente.phoneNumber ?? "").includes(telefonoBuscado)) &&
        !paciente.codigoDisplay.toLowerCase().includes(textoBusqueda) &&
        !paciente.id.toLowerCase().includes(textoBusqueda)
      ) {
        return false
      }

      return true
    })
  }, [busqueda, filtroAlerta, filtroEstado, pacientesData])

  const totalPaginas = Math.ceil(pacientesFiltrados.length / ELEMENTOS_POR_PAGINA) || 1
  const paginaActiva = paginaActual > totalPaginas ? totalPaginas : paginaActual

  const pacientesPaginados = useMemo(() => {
    const inicio = (paginaActiva - 1) * ELEMENTOS_POR_PAGINA
    return pacientesFiltrados.slice(inicio, inicio + ELEMENTOS_POR_PAGINA)
  }, [pacientesFiltrados, paginaActiva])

  const reiniciarPagina = () => setPaginaActual(1)

  if (cargando) {
    return <CargaDatos />
  }

  if (errorInicializacion) {
    return (
      <ErrorInicializacion
        nombrePagina={NOMBRES_ERROR_INICIALIZACION.pacientes}
        onReintentar={() => void cargarPacientes({ current: true })}
      />
    )
  }

  return (
    <div className="space-y-6">
      <header className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
        <div className="space-y-1">
          <h1 className="text-2xl font-bold tracking-tight text-[#0C3535]">Lista de Pacientes</h1>
          <p className="max-w-2xl text-sm text-muted-foreground">
            Información visible de los pacientes registrados para gestión y seguimiento
          </p>
        </div>

        <button
          type="button"
          onClick={() => router.push("/pacientes/nuevo")}
          className="inline-flex h-10 shrink-0 cursor-pointer items-center justify-center gap-2 self-start rounded-lg border border-slate-300 bg-white px-4 text-sm font-semibold text-slate-800 shadow-xs transition-colors hover:bg-slate-50"
        >
          <UserPlus className="size-4" />
          Agregar un nuevo paciente
        </button>
      </header>

      {!FETCH_TIEMPO_REAL_ACTIVO ? (
        <div className="rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
          fetch no colocado
        </div>
      ) : null}

      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
        <div className="flex flex-col gap-3 border-b border-slate-200 p-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="relative w-full lg:max-w-md">
            <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-slate-400" />
            <Input
              value={busqueda}
              onChange={(e) => {
                reiniciarPagina()
                setBusqueda(e.target.value)
              }}
              placeholder="Buscar paciente por cédula, nombre, ID o teléfono"
              className="h-10 border-slate-200 bg-white pl-9 focus-visible:ring-1"
            />
          </div>

          <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
            <MenuFiltro
              etiqueta={etiquetaFiltroAlerta(filtroAlerta)}
              valor={filtroAlerta}
              opciones={opcionesFiltroAlerta}
              onChange={(valor) => {
                reiniciarPagina()
                setFiltroAlerta(valor)
              }}
            />
            <MenuFiltro
              etiqueta={etiquetaFiltroEstado(filtroEstado)}
              valor={filtroEstado}
              opciones={opcionesFiltroEstado}
              onChange={(valor) => {
                reiniciarPagina()
                setFiltroEstado(valor)
              }}
            />
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[980px] text-sm">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/80 text-left text-xs font-semibold uppercase tracking-wide text-slate-500">
                <th className="px-5 py-3.5">Cédula</th>
                <th className="px-5 py-3.5">Paciente</th>
                <th className="px-5 py-3.5">Condición</th>
                <th className="px-5 py-3.5">Personal a cargo</th>
                <th className="px-5 py-3.5">Alerta</th>
                <th className="px-5 py-3.5">Estado</th>
                <th className="px-5 py-3.5 text-right font-semibold">Acción</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {pacientesPaginados.map((paciente) => {
                const activo = esPacienteActivo(paciente.statusBackend)

                return (
                  <tr key={paciente.id} className="transition-colors hover:bg-slate-50/70">
                    <td className="whitespace-nowrap px-5 py-4 font-mono text-sm font-semibold text-slate-800">
                      {paciente.cedula || "Sin cédula"}
                    </td>
                    <td className="px-5 py-4">
                      <div className="space-y-0.5">
                        <p className="font-semibold text-slate-900">{paciente.nombre}</p>
                        <p className="text-xs text-slate-500">{paciente.cedula}</p>
                        <p className="text-xs text-slate-500">{etiquetaSexo(paciente.sexo)}</p>
                      </div>
                    </td>
                    <td className="max-w-[220px] px-5 py-4 text-slate-700">
                      <p className="line-clamp-2">{paciente.diagnosticoPrincipal}</p>
                    </td>
                    <td className="whitespace-nowrap px-5 py-4 text-slate-700">
                      {paciente.personalACargo.trim() || PERSONAL_A_CARGO_MOCK}
                    </td>
                    <td className="whitespace-nowrap px-5 py-4">
                      <BadgeRiesgoPaciente paciente={paciente} />
                    </td>
                    <td className="whitespace-nowrap px-5 py-4">
                      <BadgeEstadoOperativo activo={activo} />
                    </td>
                    <td className="whitespace-nowrap px-5 py-4 text-right">
                      <button
                        type="button"
                        onClick={() => router.push(`/pacientes/${paciente.id}?origen=pacientes`)}
                        className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-[#0C3535] shadow-xs transition-all hover:bg-[#E6FBF9] hover:text-[#00A8A8] focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#00A8A8]"
                      >
                        <Eye className="size-3.5" />
                        Ver más
                      </button>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>

          {pacientesFiltrados.length === 0 ? (
            <div className="border-t border-slate-100 px-5 py-16 text-center text-sm text-muted-foreground">
              No se encontraron pacientes que coincidan con los filtros aplicados.
            </div>
          ) : null}
        </div>

        {pacientesFiltrados.length > 0 ? (
          <div className="flex items-center justify-end gap-3 border-t border-slate-200 px-5 py-4">
            <span className="text-sm text-slate-600">
              Página <span className="font-semibold text-slate-900">{paginaActiva}</span> de{" "}
              <span className="font-semibold text-slate-900">{totalPaginas}</span>
            </span>
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => setPaginaActual(1)}
                disabled={paginaActiva === 1}
                className="inline-flex size-8 cursor-pointer items-center justify-center rounded-md border border-slate-200 text-slate-500 transition-colors hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
                aria-label="Primera página"
              >
                <ChevronsLeft className="size-4" />
              </button>
              <button
                type="button"
                onClick={() => setPaginaActual((prev) => Math.max(prev - 1, 1))}
                disabled={paginaActiva === 1}
                className="inline-flex size-8 cursor-pointer items-center justify-center rounded-md border border-slate-200 text-slate-500 transition-colors hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
                aria-label="Página anterior"
              >
                <ChevronLeft className="size-4" />
              </button>
              <button
                type="button"
                onClick={() => setPaginaActual((prev) => Math.min(prev + 1, totalPaginas))}
                disabled={paginaActiva === totalPaginas}
                className="inline-flex size-8 cursor-pointer items-center justify-center rounded-md border border-slate-200 text-slate-500 transition-colors hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
                aria-label="Página siguiente"
              >
                <ChevronsRight className="size-4" />
              </button>
            </div>
          </div>
        ) : null}
      </div>

      <p className="text-xs text-muted-foreground">
        {totalCount} pacientes registrados
        {FETCH_TIEMPO_REAL_ACTIVO ? " · actualización automática con fetch cada 30 s" : ""}
      </p>
    </div>
  )
}
