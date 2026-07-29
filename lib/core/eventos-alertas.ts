/** Evento de cliente para refrescar contadores tras mutaciones de alertas. */
export const EVENTO_ALERTAS_ACTUALIZADAS = "alertas:actualizadas"

export function notificarAlertasActualizadas(): void {
  if (typeof window === "undefined") return
  window.dispatchEvent(new CustomEvent(EVENTO_ALERTAS_ACTUALIZADAS))
}
