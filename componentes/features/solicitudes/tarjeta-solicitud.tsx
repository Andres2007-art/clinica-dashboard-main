"use client"

import { useState } from "react"
import { CheckCircle2, Send, XCircle } from "lucide-react"
import { Badge } from "@/componentes/ui/indicador"
import { Button } from "@/componentes/ui/boton"
import {
  resolverNotaDecision,
  solicitudRequiereAtencion,
  solicitudRequiereDecisionMedica,
} from "@/lib/domain/solicitud.model"
import {
  ETIQUETAS_ESTADO,
  ETIQUETAS_URGENCIA,
  type DecisionSolicitud,
  type SolicitudUI,
} from "@/lib/features-hooks/solicitudes/types"
import { cn } from "@/lib/core/utilidades"

const PLANTILLA_MAS_DATOS =
  "Por favor, adjunte más datos clínicos (signos vitales recientes, síntomas detallados o resultados de laboratorio) para poder evaluar su consulta."

const PLANTILLA_REQUIERE_CITA =
  "Su consulta requiere una evaluación presencial. Por favor, agende una cita a través de nuestro canal de atención."

const estilosUrgencia: Record<SolicitudUI["urgency"], string> = {
  urgent: "border-red-200 bg-red-50 text-red-600",
  high: "border-orange-200 bg-orange-50 text-orange-600",
  normal: "border-slate-200 bg-slate-50 text-slate-500",
  low: "border-slate-200 bg-slate-50 text-slate-500",
}

const estilosEstado: Record<SolicitudUI["status"], string> = {
  pending: "border-red-200 bg-red-50 text-red-600",
  in_progress: "border-amber-200 bg-amber-50 text-amber-700",
  approved: "border-emerald-200 bg-emerald-50 text-emerald-600",
  denied: "border-slate-200 bg-slate-100 text-slate-500",
  completed: "border-emerald-200 bg-emerald-50 text-emerald-600",
  cancelled: "border-slate-200 bg-slate-100 text-slate-400",
}

type TarjetaSolicitudProps = {
  solicitud: SolicitudUI
  onDecidir: (id: number, decision: DecisionSolicitud, nota: string) => Promise<void>
}

export function TarjetaSolicitud({ solicitud, onDecidir }: TarjetaSolicitudProps) {
  const [respuesta, setRespuesta] = useState("")
  const [enviandoDecision, setEnviandoDecision] = useState<DecisionSolicitud | null>(null)
  const [errorDecision, setErrorDecision] = useState<string | null>(null)
  const requiereAtencion = solicitudRequiereAtencion(solicitud.status)
  const requiereDecision = solicitudRequiereDecisionMedica(solicitud.status)

  const handleDecidir = async (decision: DecisionSolicitud) => {
    const nota = resolverNotaDecision(respuesta, decision)
    setEnviandoDecision(decision)
    setErrorDecision(null)

    try {
      await onDecidir(solicitud.id, decision, nota)
      setRespuesta("")
    } catch (error) {
      const mensaje = error instanceof Error ? error.message : "No se pudo enviar la decisión."
      setErrorDecision(mensaje)
    } finally {
      setEnviandoDecision(null)
    }
  }

  return (
    <article
      className={cn(
        "flex flex-col gap-0 lg:flex-row lg:items-stretch",
        requiereDecision ? "lg:gap-3" : "",
      )}
    >
      <div
        className={cn(
          "rounded-xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5",
          requiereDecision ? "lg:flex-[3]" : "w-full",
        )}
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <Badge
              variant="outline"
              className={cn(
                "h-6 rounded-full border px-2.5 text-xs font-medium",
                estilosUrgencia[solicitud.urgency],
              )}
            >
              Urgencia: {ETIQUETAS_URGENCIA[solicitud.urgency]}
            </Badge>
            <Badge
              variant="outline"
              className={cn(
                "h-6 rounded-full border px-2.5 text-xs font-medium",
                estilosEstado[solicitud.status],
              )}
            >
              Estado: {ETIQUETAS_ESTADO[solicitud.status]}
            </Badge>
            {solicitud.patientName ? (
              <span className="text-xs font-medium text-[#00A8A8]">{solicitud.patientName}</span>
            ) : null}
          </div>

          {requiereAtencion ? (
            <span className="shrink-0 text-xs text-slate-400">{solicitud.fechaFormateada}</span>
          ) : (
            <span className="flex shrink-0 items-center gap-1.5 text-xs font-medium text-slate-400">
              <CheckCircle2 className="size-3.5" strokeWidth={2} />
              Decisión enviada
            </span>
          )}
        </div>

        <p className="mt-2.5 text-base font-semibold text-slate-800">{solicitud.requestType}</p>
        <p className="mt-1 text-sm leading-relaxed text-slate-600">{solicitud.patientMessage}</p>

        {solicitud.doctorNote ? (
          <div className="mt-3 rounded-lg border border-slate-100 bg-slate-50 px-3 py-2">
            <p className="text-xs font-semibold text-slate-500">Nota del médico</p>
            <p className="mt-1 text-sm text-slate-700">{solicitud.doctorNote}</p>
          </div>
        ) : null}
      </div>

      {requiereDecision && (
        <div className="mt-3 flex flex-col rounded-xl border border-[#D2F7F2] bg-[#E6FBF9]/60 p-4 shadow-sm sm:p-5 lg:mt-0 lg:flex-[2]">
          <div className="mb-3 flex items-center gap-2">
            <Send className="size-4 text-[#00A8A8]" strokeWidth={2} />
            <h3 className="text-sm font-semibold text-slate-700">Decisión clínica</h3>
          </div>

          <textarea
            value={respuesta}
            onChange={(e) => setRespuesta(e.target.value)}
            placeholder="Nota opcional para el paciente..."
            rows={4}
            disabled={enviandoDecision !== null}
            className="min-h-[88px] w-full flex-1 resize-none rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-700 placeholder:text-slate-400 focus:border-[#00A8A8]/40 focus:outline-none focus:ring-2 focus:ring-[#00A8A8]/15"
          />

          {errorDecision ? (
            <p className="mt-3 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
              {errorDecision}
            </p>
          ) : null}

          <div className="mt-3 flex flex-wrap items-center gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="border-slate-200 bg-white text-xs text-slate-600 hover:bg-slate-50"
              onClick={() => setRespuesta(PLANTILLA_MAS_DATOS)}
              disabled={enviandoDecision !== null}
            >
              Por favor, adjunte más datos
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="border-slate-200 bg-white text-xs text-slate-600 hover:bg-slate-50"
              onClick={() => setRespuesta(PLANTILLA_REQUIERE_CITA)}
              disabled={enviandoDecision !== null}
            >
              Requiere cita
            </Button>
            <Button
              type="button"
              size="sm"
              variant="outline"
              className="border-red-200 bg-red-50 text-xs text-red-700 hover:bg-red-100"
              onClick={() => void handleDecidir("denied")}
              disabled={enviandoDecision !== null}
            >
              <XCircle className="mr-1 size-3.5" />
              {enviandoDecision === "denied" ? "Denegando..." : "Denegar"}
            </Button>
            <Button
              type="button"
              size="sm"
              className="ml-auto bg-[#2D3748] text-white hover:bg-[#2D3748]/90"
              onClick={() => void handleDecidir("approved")}
              disabled={enviandoDecision !== null}
            >
              <CheckCircle2 className="mr-1 size-3.5" />
              {enviandoDecision === "approved" ? "Aprobando..." : "Aprobar"}
            </Button>
          </div>
        </div>
      )}
    </article>
  )
}
