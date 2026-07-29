"use client"

import { ChevronRight, User } from "lucide-react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { Badge } from "@/componentes/ui/indicador"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/componentes/ui/tabla"
import { configuracionEstado } from "@/lib/domain/alerta.model"
import type { AlertaUI } from "@/lib/features-hooks/panel-clinico/types"
import { cn } from "@/lib/core/utilidades"

function obtenerCodigoPacientePanel(alerta: AlertaUI) {
  return alerta.patientId ? `ID - P${alerta.patientId}` : ""
}

function CeldaPaciente({ alerta, compacto = false }: { alerta: AlertaUI; compacto?: boolean }) {
  const codigoPaciente = obtenerCodigoPacientePanel(alerta)

  return (
    <div className="flex items-start gap-2.5 sm:gap-3">
      <div
        className={cn(
          "flex shrink-0 items-center justify-center rounded-full bg-slate-100 text-slate-400",
          compacto ? "size-9" : "size-10",
        )}
      >
        <User className="size-4" strokeWidth={1.75} />
      </div>
      <div className="min-w-0 space-y-0.5">
        <p className={cn("font-bold leading-tight text-slate-900", compacto ? "text-sm" : "text-base")}>
          {alerta.nombre}
        </p>
        {codigoPaciente ? <p className="text-xs text-slate-500 sm:text-sm">{codigoPaciente}</p> : null}
        {alerta.edad != null && alerta.generoLabel ? (
          <p className="text-xs font-medium text-[#00A8A8] sm:text-sm">
            {alerta.edad} años {alerta.generoLabel}
          </p>
        ) : null}
      </div>
    </div>
  )
}

function FilaAlertaCard({ alerta, onClick }: { alerta: AlertaUI; onClick: () => void }) {
  const config = configuracionEstado[alerta.estado]

  return (
    <article
      role="button"
      tabIndex={0}
      onClick={onClick}
      onKeyDown={(event) => {
        if (event.key === "Enter" || event.key === " ") {
          event.preventDefault()
          onClick()
        }
      }}
      className="group cursor-pointer rounded-lg border border-slate-100 bg-slate-50/40 p-3 transition-colors hover:bg-slate-50 sm:p-3.5"
    >
      <CeldaPaciente alerta={alerta} compacto />
      <p className="mt-2 text-sm font-semibold text-slate-800">{alerta.titulo}</p>
      <p className="mt-1 line-clamp-3 text-sm leading-relaxed text-slate-600">{alerta.mensaje}</p>
      <div className="mt-3 flex items-center justify-between gap-2">
        <Badge
          variant="outline"
          className={cn("rounded-full px-2.5 py-0.5 text-xs font-semibold sm:text-sm", config.distintivo)}
        >
          {config.etiqueta}
        </Badge>
        <div className="flex items-center gap-1.5">
          <span className="text-xs text-slate-500 sm:text-sm">{alerta.tiempoRelativo}</span>
          <ChevronRight className="size-4 shrink-0 text-slate-300 transition-transform group-hover:translate-x-0.5 group-hover:text-slate-400" />
        </div>
      </div>
    </article>
  )
}

export function PanelAlertasRecientes({
  alertas,
  tablaDesktop = true,
}: {
  alertas: AlertaUI[]
  tablaDesktop?: boolean
}) {
  const router = useRouter()

  const irAPaciente = (alerta: AlertaUI) => {
    router.push(`/pacientes/p${alerta.patientId}?origen=panel`)
  }

  return (
    <div className="flex h-full min-h-[220px] flex-col rounded-xl border border-slate-200 bg-white shadow-sm">
      <div className="flex shrink-0 items-center justify-between gap-2 border-b border-slate-100 px-4 py-3 sm:px-5">
        <h2 className="text-base font-semibold text-slate-800 sm:text-lg">Alertas recientes</h2>
        <Link href="/alertas" className="shrink-0 text-sm font-medium text-[#00A8A8] hover:text-[#008A8A]">
          Ver todas
        </Link>
      </div>

      {alertas.length === 0 ? (
        <div className="flex flex-1 items-center justify-center px-4 py-8 text-center text-sm text-slate-500">
          No hay alertas recientes para mostrar.
        </div>
      ) : (
        <>
          <div className="flex min-h-0 flex-1 flex-col gap-2.5 overflow-y-auto px-3 py-3 sm:px-4 lg:hidden">
            {alertas.map((alerta) => (
              <FilaAlertaCard key={alerta.id} alerta={alerta} onClick={() => irAPaciente(alerta)} />
            ))}
          </div>

          <div
            className={cn(
              "hidden min-h-0 flex-1 overflow-hidden px-5 [&_[data-slot=table-container]]:overflow-x-hidden",
              tablaDesktop ? "lg:block" : "",
            )}
          >
            <Table className="w-full table-fixed">
              <TableHeader>
                <TableRow className="border-slate-100 hover:bg-transparent">
                  <TableHead className="h-10 w-[24%] px-0 text-sm font-semibold text-slate-500">Paciente</TableHead>
                  <TableHead className="h-10 w-[46%] px-3 text-sm font-semibold text-slate-500">Alerta</TableHead>
                  <TableHead className="h-10 w-[14%] px-1 text-center text-sm font-semibold text-slate-500">
                    Estado
                  </TableHead>
                  <TableHead className="h-10 w-[16%] px-0 text-sm font-semibold text-slate-500">Hace</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {alertas.map((alerta) => {
                  const config = configuracionEstado[alerta.estado]

                  return (
                    <TableRow
                      key={alerta.id}
                      className="group cursor-pointer border-slate-100 hover:bg-slate-50/50"
                      onClick={() => irAPaciente(alerta)}
                    >
                      <TableCell className="whitespace-normal px-0 py-3.5 align-top">
                        <CeldaPaciente alerta={alerta} />
                      </TableCell>
                      <TableCell className="whitespace-normal px-3 py-3.5 align-top">
                        <p className="text-sm font-semibold text-slate-800">{alerta.titulo}</p>
                        <p className="mt-1 line-clamp-2 text-[15px] leading-relaxed text-slate-600">{alerta.mensaje}</p>
                      </TableCell>
                      <TableCell className="whitespace-normal px-1 py-3.5 align-middle">
                        <div className="flex justify-center">
                          <Badge
                            variant="outline"
                            className={cn(
                              "rounded-full px-3 py-0.5 text-sm font-semibold",
                              config.distintivo,
                            )}
                          >
                            {config.etiqueta}
                          </Badge>
                        </div>
                      </TableCell>
                      <TableCell className="whitespace-normal px-0 py-3.5 align-middle">
                        <div className="flex items-center justify-between gap-1">
                          <span className="text-sm text-slate-500">{alerta.tiempoRelativo}</span>
                          <ChevronRight className="size-4 shrink-0 text-slate-300 transition-transform group-hover:translate-x-0.5 group-hover:text-slate-400" />
                        </div>
                      </TableCell>
                    </TableRow>
                  )
                })}
              </TableBody>
            </Table>
          </div>

          {!tablaDesktop ? (
            <div className="hidden min-h-0 flex-1 flex-col gap-2.5 overflow-y-auto px-3 py-3 sm:px-4 lg:flex">
              {alertas.map((alerta) => (
                <FilaAlertaCard key={alerta.id} alerta={alerta} onClick={() => irAPaciente(alerta)} />
              ))}
            </div>
          ) : null}
        </>
      )}
    </div>
  )
}
