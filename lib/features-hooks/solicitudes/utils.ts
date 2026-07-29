import { formatearFechaHoraEs } from "@/lib/core/localizacion"

export function formatearFechaSolicitud(isoDate: string): string {
  return formatearFechaHoraEs(isoDate)
}
