"use client"

import { useEffect, useState } from "react"
import { useRouter, useSearchParams } from "next/navigation"
import {
  AlertTriangle,
  ArrowLeft,
  Edit3,
  FileText,
  Pill,
  Save,
  ShieldCheck,
  User,
  X,
} from "lucide-react"
import Link from "next/link"
import { type Paciente } from "@/lib/domain/paciente.model"
import { configuracionEstado } from "@/lib/domain/alerta.model"
import { actualizarOrdenMedicaPaciente, obtenerVistaPaciente } from "@/lib/infra/paciente.repository"
import { cn } from "@/lib/core/utilidades"

interface PropiedadesVistaPerfilPaciente {
  idPaciente: string
}

function convertirListaATexto(lista?: string[]) {
  return (lista ?? []).join("\n")
}

function convertirTextoALista(texto: string) {
  return texto
    .split("\n")
    .map((item) => item.trim())
    .filter((item) => item.length > 0)
}

function normalizarTexto(texto: string) {
  return texto
    .split("\n")
    .map((item) => item.trim())
    .filter(Boolean)
    .join("\n")
}

function CampoLectura({
  etiqueta,
  valor,
}: {
  etiqueta: string
  valor: string
}) {
  return (
    <div className="space-y-1.5">
      <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">{etiqueta}</p>
      <div className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-800">
        {valor || "Sin dato disponible"}
      </div>
    </div>
  )
}

export function VistaPerfilPaciente({ idPaciente }: PropiedadesVistaPerfilPaciente) {
  const router = useRouter()
  const searchParams = useSearchParams()
  const [pacienteBase, setPacienteBase] = useState<Paciente | null>(null)
  const [estaCargando, setEstaCargando] = useState(true)
  const [errorCarga, setErrorCarga] = useState<string | null>(null)
  const [estaEditandoPlan, setEstaEditandoPlan] = useState(false)
  const [datosFormulario, setDatosFormulario] = useState<Paciente | null>(null)
  const [estaGuardando, setEstaGuardando] = useState(false)
  const [errorGuardado, setErrorGuardado] = useState<string | null>(null)

  const origen = searchParams.get("origen")
  const rutaRegreso = origen === "pacientes" ? "/pacientes" : "/alertas"

  useEffect(() => {
    let activo = true

    const cargarPaciente = async () => {
      setEstaCargando(true)
      setErrorCarga(null)

      try {
        const vista = await obtenerVistaPaciente(idPaciente)
        if (!activo) return

        if (!vista) {
          setPacienteBase(null)
          setDatosFormulario(null)
          return
        }

        setPacienteBase(vista.paciente)
        setDatosFormulario(vista.paciente)
      } catch (error) {
        console.error(error)
        if (!activo) return
        setErrorCarga("No se pudo cargar el perfil de paciente desde el servidor.")
        setPacienteBase(null)
        setDatosFormulario(null)
      } finally {
        if (activo) setEstaCargando(false)
      }
    }

    void cargarPaciente()

    return () => {
      activo = false
    }
  }, [idPaciente])

  if (estaCargando) {
    return (
      <div className="flex flex-col items-center justify-center gap-3 rounded-xl border border-border bg-card px-6 py-16 text-center">
        <p className="text-sm text-muted-foreground">Cargando perfil de paciente...</p>
      </div>
    )
  }

  if (errorCarga) {
    return (
      <div className="flex flex-col items-center justify-center gap-3 rounded-xl border border-red-200 bg-red-50 px-6 py-16 text-center">
        <AlertTriangle className="mb-2 size-10 text-red-500" />
        <p className="text-sm text-red-700">{errorCarga}</p>
        <button
          onClick={() => router.push(rutaRegreso)}
          className="mt-4 inline-flex items-center gap-2 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground"
        >
          <ArrowLeft className="size-4" />
          Volver a pacientes
        </button>
      </div>
    )
  }

  if (!pacienteBase || !datosFormulario) {
    return (
      <div className="flex flex-col items-center justify-center gap-3 rounded-xl border border-border bg-card px-6 py-16 text-center">
        <AlertTriangle className="mb-2 size-10 text-muted-foreground" />
        <h1 className="text-xl font-semibold text-foreground">Perfil no encontrado</h1>
        <p className="text-sm text-muted-foreground">
          El identificador <span className="rounded bg-muted px-1.5 py-0.5 font-mono text-xs">{idPaciente}</span> no
          existe en el listado actual.
        </p>
        <button
          onClick={() => router.push(rutaRegreso)}
          className="mt-4 inline-flex items-center gap-2 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground shadow-sm transition-colors hover:bg-primary/90"
        >
          <ArrowLeft className="size-4" />
          Volver a pacientes
        </button>
      </div>
    )
  }

  const guardarCambiosPlan = async () => {
    if (!datosFormulario) return

    setEstaGuardando(true)
    setErrorGuardado(null)

    const seguimientoNormalizado = normalizarTexto(datosFormulario.seguimiento)
    const monitoreoNormalizado = normalizarTexto(datosFormulario.monitoreoYControl)
    const guardadoExitoso = await actualizarOrdenMedicaPaciente(datosFormulario.id, {
      tratamientoIndicado: datosFormulario.tratamientoIndicado,
      monitoreoYControl: monitoreoNormalizado,
      indicacionesGenerales: datosFormulario.indicacionesGenerales,
      seguimiento: seguimientoNormalizado,
      seguimientoActivo: convertirTextoALista(seguimientoNormalizado),
    })

    if (guardadoExitoso) {
      const actualizado = {
        ...datosFormulario,
        monitoreoYControl: monitoreoNormalizado,
        seguimiento: seguimientoNormalizado,
        seguimientoActivo: convertirTextoALista(seguimientoNormalizado),
      }
      setPacienteBase(actualizado)
      setDatosFormulario(actualizado)
      setEstaEditandoPlan(false)
      router.refresh()
    } else {
      setErrorGuardado("No se pudo persistir la actualizacion de la orden medica en el servidor.")
    }

    setEstaGuardando(false)
  }

  const cfgEstado = configuracionEstado[datosFormulario.estado]

  return (
    <div className="mx-auto max-w-7xl space-y-6 px-4 pb-10 sm:px-6">
      <div className="flex flex-col gap-4 border-b border-border pb-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-4">
          <Link
            href={rutaRegreso}
            className="rounded-xl border border-border bg-card p-2.5 shadow-xs transition-colors hover:bg-secondary"
          >
            <ArrowLeft className="size-5 text-foreground" />
          </Link>
          <div>
            <h2 className="font-sans text-2xl font-bold tracking-tight text-[#0C3535] sm:text-3xl">
              {datosFormulario.nombre}
            </h2>
            <p className="mt-0.5 font-mono text-sm text-muted-foreground">{datosFormulario.cedula}</p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-4 self-start sm:self-center">
          <div className="flex items-center gap-2 text-sm font-medium">
            <span className="text-muted-foreground">Estado:</span>
            <span className="rounded-md border border-slate-200 bg-slate-50 px-3 py-1 text-xs font-bold text-slate-700 shadow-xs">
              {datosFormulario.statusBackend ?? "Activo"}
            </span>
          </div>
          <div className="flex items-center gap-2 text-sm font-medium">
            <span className="text-muted-foreground">Riesgo:</span>
            <span className={cn("rounded-md px-3 py-1 text-xs font-bold shadow-xs", cfgEstado.distintivo)}>
              {cfgEstado.etiqueta}
            </span>
          </div>
        </div>
      </div>

      {errorGuardado ? (
        <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {errorGuardado}
        </div>
      ) : null}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="space-y-6 lg:col-span-5">
          <div className="space-y-5 rounded-xl border border-border bg-card p-6 shadow-xs">
            <div className="flex items-center gap-2 border-b border-border pb-3">
              <User className="size-4 text-primary" />
              <div>
                <h2 className="text-sm font-bold uppercase tracking-wider text-muted-foreground">
                  Perfil del paciente
                </h2>
                <p className="mt-1 text-xs text-muted-foreground">
                  Informacion base registrada desde la orden y el expediente clinico.
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <CampoLectura etiqueta="Edad" valor={String(datosFormulario.edad || "Sin dato")} />
              <CampoLectura
                etiqueta="Sexo"
                valor={datosFormulario.sexo === "F" ? "Femenino" : "Masculino"}
              />
              <CampoLectura etiqueta="Cedula" valor={datosFormulario.cedula} />
              <CampoLectura etiqueta="Nacionalidad" valor={datosFormulario.nationality ?? ""} />
              <CampoLectura etiqueta="Diagnostico" valor={datosFormulario.diagnosticoPrincipal} />
              <CampoLectura etiqueta="Ocupacion" valor={datosFormulario.ocupacion ?? ""} />
              <div className="sm:col-span-2">
                <CampoLectura etiqueta="Residencia" valor={datosFormulario.residence} />
              </div>
              <div className="sm:col-span-2">
                <CampoLectura etiqueta="Alergias" valor={datosFormulario.alergias || "No registradas"} />
              </div>
            </div>

            <div className="space-y-1.5">
              <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Resumen clinico</p>
              <div className="rounded-lg border border-slate-200 bg-white px-4 py-3 text-sm leading-relaxed text-slate-800">
                {datosFormulario.resumenClinico || "Sin resumen clinico registrado."}
              </div>
            </div>
          </div>
        </div>

        <div className="space-y-6 lg:col-span-7">
          <div className="space-y-5 rounded-xl border border-border bg-card p-6 shadow-xs">
            <div className="flex flex-col gap-3 border-b border-border pb-3 sm:flex-row sm:items-start sm:justify-between">
              <div className="flex items-start gap-2">
                <FileText className="mt-0.5 size-4 text-primary" />
                <div>
                  <h2 className="text-sm font-bold uppercase tracking-wider text-muted-foreground">
                    Orden medica derivada del PDF
                  </h2>
                  <p className="mt-1 text-xs text-muted-foreground">
                    El doctor puede ajustar unicamente los bloques operativos derivados de la orden: monitoreo y control,
                    indicaciones generales, seguimiento y tratamiento indicado.
                  </p>
                </div>
              </div>

              {!estaEditandoPlan ? (
                <button
                  onClick={() => setEstaEditandoPlan(true)}
                  className="inline-flex items-center justify-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-700 shadow-xs transition-colors hover:bg-slate-50"
                >
                  <Edit3 className="size-4" />
                  Editar plan
                </button>
              ) : null}
            </div>

            <div className="rounded-lg border border-[#D2F7F2] bg-[#F4FFFD] px-4 py-3 text-xs text-[#0C3535]">
              Estos cambios se guardan en el plan simplificado del paciente, que es la representacion disponible de la
              orden medica dentro del perfil.
            </div>

            <div className="space-y-4">
              <div className="space-y-2">
                <h3 className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-foreground">
                  <Pill className="size-3.5 text-primary" />
                  Tratamiento indicado
                </h3>
                {estaEditandoPlan ? (
                  <textarea
                    value={convertirListaATexto(datosFormulario.tratamientoIndicado)}
                    onChange={(e) =>
                      setDatosFormulario({
                        ...datosFormulario,
                        tratamientoIndicado: convertirTextoALista(e.target.value),
                      })
                    }
                    rows={5}
                    placeholder="Una indicacion por linea..."
                    className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm focus-visible:border-[#00A8A8] focus-visible:ring-2 focus-visible:ring-[#D2F7F2] focus-visible:outline-hidden"
                  />
                ) : (
                  <div className="rounded-lg border border-slate-200 bg-white px-4 py-3 text-sm text-slate-800">
                    {datosFormulario.tratamientoIndicado.length > 0 ? (
                      <ul className="space-y-2">
                        {datosFormulario.tratamientoIndicado.map((item, index) => (
                          <li key={`${item}-${index}`} className="flex items-start gap-2">
                            <span className="mt-1 size-1.5 shrink-0 rounded-full bg-[#00A8A8]" />
                            <span>{item}</span>
                          </li>
                        ))}
                      </ul>
                    ) : (
                      "Sin tratamiento indicado."
                    )}
                  </div>
                )}
              </div>

              <div className="space-y-2">
                <h3 className="text-xs font-bold uppercase tracking-wide text-foreground">Monitoreo y control</h3>
                {estaEditandoPlan ? (
                  <textarea
                    value={datosFormulario.monitoreoYControl}
                    onChange={(e) =>
                      setDatosFormulario({
                        ...datosFormulario,
                        monitoreoYControl: e.target.value,
                      })
                    }
                    rows={4}
                    placeholder="Describe la logica de monitoreo y control..."
                    className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm focus-visible:border-[#00A8A8] focus-visible:ring-2 focus-visible:ring-[#D2F7F2] focus-visible:outline-hidden"
                  />
                ) : (
                  <div className="rounded-lg border border-slate-200 bg-white px-4 py-3 text-sm leading-relaxed text-slate-800">
                    {datosFormulario.monitoreoYControl || "Sin monitoreo y control registrado."}
                  </div>
                )}
              </div>

              <div className="space-y-2">
                <h3 className="text-xs font-bold uppercase tracking-wide text-foreground">Indicaciones generales</h3>
                {estaEditandoPlan ? (
                  <textarea
                    value={convertirListaATexto(datosFormulario.indicacionesGenerales)}
                    onChange={(e) =>
                      setDatosFormulario({
                        ...datosFormulario,
                        indicacionesGenerales: convertirTextoALista(e.target.value),
                      })
                    }
                    rows={5}
                    placeholder="Una indicacion por linea..."
                    className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm focus-visible:border-[#00A8A8] focus-visible:ring-2 focus-visible:ring-[#D2F7F2] focus-visible:outline-hidden"
                  />
                ) : (
                  <div className="rounded-lg border border-slate-200 bg-white px-4 py-3 text-sm text-slate-800">
                    {datosFormulario.indicacionesGenerales.length > 0 ? (
                      <ul className="space-y-2">
                        {datosFormulario.indicacionesGenerales.map((item, index) => (
                          <li key={`${item}-${index}`} className="flex items-start gap-2">
                            <span className="mt-1 size-1.5 shrink-0 rounded-full bg-[#00A8A8]" />
                            <span>{item}</span>
                          </li>
                        ))}
                      </ul>
                    ) : (
                      "Sin indicaciones generales."
                    )}
                  </div>
                )}
              </div>

              <div className="space-y-2">
                <h3 className="text-xs font-bold uppercase tracking-wide text-foreground">Seguimiento</h3>
                {estaEditandoPlan ? (
                  <textarea
                    value={datosFormulario.seguimiento}
                    onChange={(e) =>
                      setDatosFormulario({
                        ...datosFormulario,
                        seguimiento: e.target.value,
                        seguimientoActivo: convertirTextoALista(e.target.value),
                      })
                    }
                    rows={5}
                    placeholder="Una actividad de seguimiento por linea..."
                    className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm focus-visible:border-[#00A8A8] focus-visible:ring-2 focus-visible:ring-[#D2F7F2] focus-visible:outline-hidden"
                  />
                ) : (
                  <div className="rounded-lg border border-slate-200 bg-white px-4 py-3 text-sm text-slate-800">
                    {datosFormulario.seguimientoActivo.length > 0 ? (
                      <ul className="space-y-2">
                        {datosFormulario.seguimientoActivo.map((item, index) => (
                          <li key={`${item}-${index}`} className="flex items-start gap-2">
                            <span className="mt-1 size-1.5 shrink-0 rounded-full bg-[#00A8A8]" />
                            <span>{item}</span>
                          </li>
                        ))}
                      </ul>
                    ) : (
                      "Sin seguimiento registrado."
                    )}
                  </div>
                )}
              </div>
            </div>

            <div className="flex flex-col gap-3 border-t border-border pt-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="inline-flex items-start gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-600">
                <ShieldCheck className="mt-0.5 size-3.5 shrink-0 text-[#00A8A8]" />
                <span>Los cambios se envian al backend usando el plan disponible en el perfil.</span>
              </div>

              {estaEditandoPlan ? (
                <div className="flex flex-col gap-2 sm:flex-row">
                  <button
                    onClick={() => void guardarCambiosPlan()}
                    disabled={estaGuardando}
                    className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#00A8A8] px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-[#008B8B] disabled:opacity-50"
                  >
                    <Save className="size-4" />
                    {estaGuardando ? "Guardando..." : "Guardar plan"}
                  </button>
                  <button
                    onClick={() => {
                      setDatosFormulario(pacienteBase)
                      setEstaEditandoPlan(false)
                    }}
                    className="inline-flex items-center justify-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-600 transition-colors hover:bg-slate-50"
                  >
                    <X className="size-4" />
                    Cancelar
                  </button>
                </div>
              ) : null}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
