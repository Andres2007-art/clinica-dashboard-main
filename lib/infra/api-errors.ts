/** Traduce errores FastAPI (`detail[]`) a mensajes legibles para la UI. */

function traducirLocCampo(loc: unknown): string {
  if (!Array.isArray(loc)) return ""
  const partes = loc.filter((item): item is string | number => item != null).map(String)
  const campo = partes[partes.length - 1] ?? partes.join(".")

  const etiquetas: Record<string, string> = {
    pdf: "PDF de la orden médica",
    file: "Archivo PDF",
    payload: "Payload de intake",
    contact_id: "Teléfono / contact_id",
    body: "Cuerpo de la solicitud",
  }

  return etiquetas[campo] ?? campo.replace(/_/g, " ")
}

export function formatearErrorValidacionApi(raw: unknown, fallback: string): string {
  if (!raw || typeof raw !== "object") return fallback

  const obj = raw as Record<string, unknown>
  const detail = obj.detail

  if (typeof detail === "string" && detail.trim()) return detail

  if (Array.isArray(detail) && detail.length > 0) {
    const mensajes = detail
      .map((item) => {
        if (!item || typeof item !== "object") return ""
        const entry = item as Record<string, unknown>
        const campo = traducirLocCampo(entry.loc)
        const tipo = typeof entry.type === "string" ? entry.type : ""
        const msg = typeof entry.msg === "string" ? entry.msg : ""

        if (tipo === "missing" || /field required/i.test(msg)) {
          return campo ? `Falta el campo requerido: ${campo}.` : "Falta un campo requerido."
        }

        if (campo && msg) return `${campo}: ${msg}`
        return msg
      })
      .filter(Boolean)

    if (mensajes.length > 0) return mensajes.join(" ")
  }

  if (typeof obj.message === "string" && obj.message.trim()) return obj.message
  return fallback
}
