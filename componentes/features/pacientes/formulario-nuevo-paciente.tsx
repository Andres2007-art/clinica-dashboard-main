"use client"

import { useState } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { ArrowLeft, CheckCircle2, FileUp, Loader2, ShieldCheck, Upload } from "lucide-react"
import { Button } from "@/componentes/ui/boton"
import { Card } from "@/componentes/ui/tarjeta"
import { crearOrdenYRegistrarPaciente } from "@/lib/infra/orden.repository"
import { cn } from "@/lib/core/utilidades"

const MAX_PDF_BYTES = 10 * 1024 * 1024

function esPdfValido(file: File): string | null {
  const esPdf =
    file.type === "application/pdf" ||
    file.name.toLowerCase().endsWith(".pdf")

  if (!esPdf) return "Solo se admiten archivos PDF."
  if (file.size <= 0) return "El archivo PDF esta vacio."
  if (file.size > MAX_PDF_BYTES) return "El PDF supera el limite de 10 MB."
  return null
}

export function FormularioNuevoPaciente() {
  const router = useRouter()
  const [archivoPdf, setArchivoPdf] = useState<File | null>(null)
  const [archivoNombre, setArchivoNombre] = useState("")
  const [estaGuardando, setEstaGuardando] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const ordenLista = Boolean(archivoPdf)
  const puedeRegistrar = ordenLista && !estaGuardando

  const manejarPdfSeleccionado = (file: File | undefined) => {
    if (!file) return

    const problema = esPdfValido(file)
    if (problema) {
      setArchivoPdf(null)
      setArchivoNombre("")
      setError(problema)
      return
    }

    setArchivoPdf(file)
    setArchivoNombre(file.name)
    setError(null)
  }

  const manejarRegistrarPaciente = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()

    if (!archivoPdf) {
      setError("Adjunte una orden medica en PDF antes de registrar.")
      return
    }

    setEstaGuardando(true)
    setError(null)

    try {
      // Extracción + alta reales: POST /doctor/patients con multipart field `pdf`
      const { paciente } = await crearOrdenYRegistrarPaciente(archivoPdf)
      router.push(`/pacientes/${paciente.id}?origen=pacientes`)
    } catch (err) {
      console.error(err)
      setError(
        err instanceof Error
          ? err.message
          : "No se pudo procesar la orden ni registrar al paciente. Intente nuevamente.",
      )
    } finally {
      setEstaGuardando(false)
    }
  }

  return (
    <form onSubmit={manejarRegistrarPaciente} className="space-y-6">
      <header className="flex items-center justify-between gap-3">
        <Link
          href="/pacientes"
          className="inline-flex rounded-lg border border-border bg-card p-2 text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground"
          aria-label="Volver a pacientes"
        >
          <ArrowLeft className="size-4" />
        </Link>
      </header>

      {error ? (
        <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </div>
      ) : null}

      <div className="rounded-lg border border-[#D2F7F2] bg-[#F4FFFD] px-4 py-3 text-sm text-[#0C3535]">
        Suba la <strong>orden medica en PDF</strong>. El sistema crea el paciente y luego podra ver
        todos sus datos en el perfil.
      </div>

      <div className="grid gap-5 lg:grid-cols-12">
        <div className="space-y-5 lg:col-span-8">
          <Card className="space-y-5 p-5">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 className="text-sm font-bold uppercase tracking-wider text-muted-foreground">
                  Orden medica del paciente
                </h2>
                <p className="mt-1 text-xs text-muted-foreground">
                  Solo hace falta el PDF. Al registrar se crea el paciente.
                </p>
              </div>
              {ordenLista ? (
                <span className="inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-[11px] font-semibold text-emerald-700">
                  <CheckCircle2 className="size-3.5" />
                  PDF listo
                </span>
              ) : null}
            </div>

            <div className="rounded-xl border border-border bg-muted/20 p-4">
              <label
                className={cn(
                  "block cursor-pointer rounded-lg border border-dashed border-border bg-background p-6 text-center hover:bg-accent/50",
                  estaGuardando && "pointer-events-none opacity-70",
                )}
              >
                <input
                  type="file"
                  accept=".pdf,application/pdf"
                  className="hidden"
                  disabled={estaGuardando}
                  onChange={(e) => manejarPdfSeleccionado(e.target.files?.[0])}
                />
                {estaGuardando ? (
                  <Loader2 className="mx-auto mb-3 size-7 animate-spin text-[#00A8A8]" />
                ) : (
                  <FileUp className="mx-auto mb-3 size-7 text-muted-foreground" />
                )}
                <p className="text-sm font-medium text-[#0C3535]">
                  {estaGuardando
                    ? "Extrayendo orden y registrando paciente..."
                    : "Subir orden medica en PDF"}
                </p>
                <p className="mt-1 text-xs text-muted-foreground">
                  {estaGuardando
                    ? "El backend de ordenes esta leyendo el PDF y creando el expediente."
                    : "Solo se admite un archivo PDF por registro. Max. 10 MB."}
                </p>
                {!estaGuardando ? (
                  <span className="mt-3 inline-flex items-center gap-1 rounded-md border border-border px-2.5 py-1.5 text-xs">
                    <Upload className="size-3.5" />
                    Seleccionar archivo
                  </span>
                ) : null}
              </label>

              <p className="mt-3 text-center text-[11px] text-muted-foreground">
                {archivoNombre || "Sin archivo cargado"}
              </p>
            </div>
          </Card>
        </div>

        <div className="space-y-4 lg:col-span-4">
          <Card className="space-y-4 p-5">
            <div className="flex items-center gap-2">
              <ShieldCheck className="size-4 text-[#00A8A8]" />
              <div>
                <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                  Estado del registro
                </p>
                <p className="mt-1 text-[11px] text-muted-foreground">
                  Despues del registro se abre el perfil con los datos de la orden.
                </p>
              </div>
            </div>

            <ul className="space-y-2 text-[11px] text-muted-foreground">
              <li className={cn(ordenLista && "text-emerald-700")}>
                {ordenLista ? "✓" : "○"} Orden medica lista
              </li>
            </ul>
          </Card>

          <div className="flex flex-col gap-2 sm:flex-row lg:justify-end">
            <Button
              type="submit"
              className="bg-[#00A8A8] text-white hover:bg-[#008B8B]"
              disabled={!puedeRegistrar}
            >
              {estaGuardando ? "Registrando..." : "REGISTRAR PACIENTE"}
            </Button>
            <Button
              type="button"
              className="border border-slate-200 bg-transparent text-slate-500 hover:bg-slate-50"
              disabled={estaGuardando}
              onClick={() => router.push("/pacientes")}
            >
              CANCELAR
            </Button>
          </div>
        </div>
      </div>
    </form>
  )
}
