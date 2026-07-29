import { Activity, Clock3, Siren } from "lucide-react"
import type { PacientePrioritarioUI } from "@/lib/features-hooks/panel-clinico/types"
import { cn } from "@/lib/core/utilidades"

type PanelPacientesPrioritariosProps = {
  pacientes: PacientePrioritarioUI[]
}

function severityLabel(severity: string | null): { label: string; className: string } {
  switch ((severity ?? "").toLowerCase()) {
    case "critical":
    case "high":
      return { label: severity ?? "critical", className: "border-rose-200 bg-rose-50 text-rose-700" }
    case "risk":
    case "medium":
    case "low":
      return { label: severity ?? "risk", className: "border-amber-200 bg-amber-50 text-amber-700" }
    case "informational":
      return { label: "informational", className: "border-teal-200 bg-teal-50 text-teal-700" }
    default:
      return { label: "sin severidad", className: "border-slate-200 bg-slate-100 text-slate-500" }
  }
}

function formatTimestamp(value: string | null): string {
  if (!value) return "Sin actividad reciente"
  return new Date(value).toLocaleString("es-CO", {
    day: "2-digit",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  })
}

export function PanelPacientesPrioritarios({ pacientes }: PanelPacientesPrioritariosProps) {
  return (
    <article className="flex h-full min-h-[240px] flex-col rounded-xl border border-slate-200 bg-white shadow-sm">
      <div className="flex items-center justify-between gap-3 border-b border-slate-100 px-4 py-3">
        <div>
          <h2 className="text-base font-semibold text-[#0C3535]">Pacientes prioritarios</h2>
          <p className="mt-1 text-sm text-slate-500">Top del arreglo `priority_patients`.</p>
        </div>
        <Activity className="size-5 text-slate-400" strokeWidth={2} />
      </div>

      {pacientes.length === 0 ? (
        <div className="flex flex-1 items-center justify-center px-4 py-8 text-center text-sm text-slate-500">
          No hay pacientes priorizados para mostrar.
        </div>
      ) : (
        <div className="flex min-h-0 flex-1 flex-col divide-y divide-slate-100 overflow-y-auto">
          {pacientes.slice(0, 5).map((paciente) => {
            const severity = severityLabel(paciente.highestOpenAlertSeverity)

            return (
              <article key={paciente.patientId} className="px-4 py-3">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-slate-800">{paciente.nombre}</p>
                    <p className="mt-0.5 text-xs text-slate-500">
                      Onboarding: {paciente.onboardingStatus || "sin dato"}
                    </p>
                  </div>
                  <div className="rounded-full border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-semibold text-slate-700">
                    Score {paciente.priorityScore}
                  </div>
                </div>

                <div className="mt-3 flex flex-wrap items-center gap-2">
                  <span className={cn("rounded-full border px-2.5 py-1 text-xs font-medium", severity.className)}>
                    <Siren className="mr-1 inline size-3" strokeWidth={2} />
                    {severity.label}
                  </span>
                  <span className="rounded-full border border-slate-200 bg-white px-2.5 py-1 text-xs text-slate-600">
                    {paciente.openAlertCount} alertas
                  </span>
                  <span className="rounded-full border border-slate-200 bg-white px-2.5 py-1 text-xs text-slate-600">
                    {paciente.pendingTaskCount} solicitudes
                  </span>
                </div>

                <div className="mt-3 flex items-center justify-between gap-3 text-xs text-slate-500">
                  <span>{paciente.awaitingPatientResponse ? "Esperando respuesta" : "Sin respuesta pendiente"}</span>
                  <span className="inline-flex items-center gap-1">
                    <Clock3 className="size-3.5" strokeWidth={2} />
                    {formatTimestamp(paciente.lastPatientMessageAt ?? paciente.nextProactiveCheckAt)}
                  </span>
                </div>
              </article>
            )
          })}
        </div>
      )}
    </article>
  )
}
