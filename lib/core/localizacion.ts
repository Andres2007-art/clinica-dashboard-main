const LOCALE = "es-PA"

/** Fecha y hora legibles en español (reemplaza meses en inglés tipo Jan, Feb). */
export function formatearFechaHoraEs(isoDate: string): string {
  const date = new Date(isoDate)
  if (Number.isNaN(date.getTime())) return "—"

  const fecha = date.toLocaleDateString(LOCALE, {
    day: "numeric",
    month: "short",
    year: "numeric",
  })
  const hora = date.toLocaleTimeString(LOCALE, {
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  })

  return `${fecha} a las ${hora}`
}

/** Solo fecha en español (sin hora). */
export function formatearFechaEs(isoDate: string): string {
  const date = new Date(isoDate)
  if (Number.isNaN(date.getTime())) return "—"

  return date.toLocaleDateString(LOCALE, {
    day: "numeric",
    month: "short",
    year: "numeric",
  })
}

const TITULOS_ALERTA_EXACTOS: Record<string, string> = {
  "Blood Sugar Monitoring Gap": "Brecha en monitoreo de glucosa",
  "Blood Pressure Monitoring Gap": "Brecha en monitoreo de presión arterial",
  "Atherogenic lipid pattern (high LDL and triglycerides)":
    "Patrón lipídico aterogénico (LDL y triglicéridos elevados)",
  "Elevated HbA1c and fasting glucose (uncontrolled diabetes)":
    "HbA1c y glucosa en ayunas elevados (diabetes no controlada)",
  "Elevated HbA1c / hyperglycemia markers":
    "HbA1c elevada / marcadores de hiperglucemia",
}

const DESCRIPCIONES_ALERTA_EXACTAS: Record<string, string> = {
  "Patient has diabetes or prediabetes context and reported a gap or barrier in glucose monitoring.":
    "El paciente tiene contexto de diabetes o prediabetes e informó una brecha o barrera en el monitoreo de glucosa.",
  "Patient has hypertension context and reported a gap or barrier in blood pressure monitoring.":
    "El paciente tiene contexto de hipertensión e informó una brecha o barrera en el monitoreo de presión arterial.",
  "LDL and triglycerides are elevated, which may increase cardiovascular risk and merits non-routine clinician review of lipid management and lifestyle measures.":
    "El LDL y los triglicéridos están elevados, lo que puede aumentar el riesgo cardiovascular y requiere revisión clínica no rutinaria del manejo lipídico y medidas de estilo de vida.",
  "HbA1c and fasting glucose are elevated, indicating suboptimal glycemic control that may need timely clinician review beyond routine monitoring.":
    "La HbA1c y la glucosa en ayunas están elevadas, lo que indica un control glucémico subóptimo que puede requerir revisión clínica oportuna más allá del monitoreo de rutina.",
  "HbA1c is above typical goal range, and fasting glucose is elevated, indicating impaired glycemic control.":
    "La HbA1c está por encima del rango objetivo habitual y la glucosa en ayunas está elevada, lo que indica un control glucémico alterado.",
}

const SOLICITUDES_EXACTAS: Record<string, string> = {
  "Since your blood test on 2026-05-26, have there been any major diet changes (especially sugary drinks/fast food/alcohol or very fatty meals) or did your weight/exercise routine change?":
    "Desde su análisis de sangre del 26-05-2026, ¿hubo cambios importantes en la dieta (bebidas azucaradas, comida rápida, alcohol o comidas muy grasas) o cambió su peso o rutina de ejercicio?",
  "Since your blood test on 2026-05-26, how have your blood sugar readings been (and do you check them at home)?":
    "Desde su análisis de sangre del 26-05-2026, ¿cómo han estado sus lecturas de glucosa en sangre (y las mide en casa)?",
  "Ask how her glucosa en sangre has been over the past 1–2 weeks, especially whether she has had any recent high readings if she checks at home.":
    "Preguntar cómo ha estado la glucosa en sangre durante las últimas 1–2 semanas, especialmente si la paciente ha tenido lecturas altas recientes al medirla en casa.",
  "Ask how her blood sugar has been over the past 1–2 weeks, especially whether she has had any recent high readings if she checks at home.":
    "Preguntar cómo ha estado la glucosa en sangre durante las últimas 1–2 semanas, especialmente si la paciente ha tenido lecturas altas recientes al medirla en casa.",
}

const TIPOS_SOLICITUD: Record<string, string> = {
  doctor_contact: "Contacto con el médico",
  appointment_request: "Solicitud de cita",
  care_plan_change: "Cambio en plan de cuidado",
  refill_request: "Solicitud de resurtido",
  symptom_report: "Reporte de síntomas",
  lab_review: "Revisión de laboratorio",
  patient_question: "Consulta del paciente",
}

const REEMPLAZOS_FRASE: Array<[RegExp, string]> = [
  [
    /^Since your blood test on (\d{4}-\d{2}-\d{2}), have there been any major diet changes \(especially sugary drinks\/fast food\/alcohol or very fatty meals\) or did your weight\/exercise routine change\?$/i,
    "Desde su análisis de sangre del $1, ¿hubo cambios importantes en la dieta (bebidas azucaradas, comida rápida, alcohol o comidas muy grasas) o cambió su peso o rutina de ejercicio?",
  ],
  [
    /^Since your blood test on (\d{4}-\d{2}-\d{2}), how have your blood sugar readings been \(and do you check them at home\)\?$/i,
    "Desde su análisis de sangre del $1, ¿cómo han estado sus lecturas de glucosa en sangre (y las mide en casa)?",
  ],
  [/^Since your blood test on (\d{4}-\d{2}-\d{2}), /i, "Desde su análisis de sangre del $1, "],
  [/\bPatient has\b/g, "El paciente tiene"],
  [/\bhypertension context\b/gi, "contexto de hipertensión"],
  [/\bdiabetes or prediabetes context\b/gi, "contexto de diabetes o prediabetes"],
  [/\breported a gap or barrier in\b/gi, "informó una brecha o barrera en"],
  [/\bblood pressure monitoring\b/gi, "monitoreo de presión arterial"],
  [/\bglucose monitoring\b/gi, "monitoreo de glucosa"],
  [/\bblood sugar readings\b/gi, "lecturas de glucosa en sangre"],
  [/\bblood sugar\b/gi, "glucosa en sangre"],
  [/\bfasting glucose\b/gi, "glucosa en ayunas"],
  [/\bare elevated\b/gi, "están elevados"],
  [/\bis elevated\b/gi, "está elevado"],
  [/\bis above typical goal range\b/gi, "está por encima del rango objetivo habitual"],
  [/\bindicating suboptimal glycemic control\b/gi, "lo que indica un control glucémico subóptimo"],
  [/\bindicating impaired glycemic control\b/gi, "lo que indica un control glucémico alterado"],
  [/\bbeyond routine monitoring\b/gi, "más allá del monitoreo de rutina"],
  [/\btimely clinician review\b/gi, "revisión clínica oportuna"],
  [/\bnon-routine clinician review\b/gi, "revisión clínica no rutinaria"],
  [/\bcardiovascular risk\b/gi, "riesgo cardiovascular"],
  [/\blipid management\b/gi, "manejo lipídico"],
  [/\blifestyle measures\b/gi, "medidas de estilo de vida"],
  [/\btriglycerides\b/gi, "triglicéridos"],
  [/\bhigh LDL and triglycerides\b/gi, "LDL y triglicéridos elevados"],
  [/\buncontrolled diabetes\b/gi, "diabetes no controlada"],
  [/\bdo you check them at home\b/gi, "las mide en casa"],
  [/\bhave there been any major diet changes\b/gi, "¿hubo cambios importantes en la dieta"],
  [/\bor did your weight\/exercise routine change\b/gi, "o cambió su peso o rutina de ejercicio"],
  [/\bespecially sugary drinks\/fast food\/alcohol or very fatty meals\b/gi, "especialmente bebidas azucaradas, comida rápida, alcohol o comidas muy grasas"],
  [/\bhow have your\b/gi, "¿cómo han estado sus"],
  [/\bwhich may increase\b/gi, "lo que puede aumentar"],
  [/\bmerits\b/gi, "requiere"],
  [/\bthat may need\b/gi, "que puede requerir"],
  [
    /^Ask how (?:her|his|their) (?:blood sugar|glucosa en sangre) has been over the past 1[–-]2 weeks, especially whether (?:she|he|they) has(?: had)? any recent high readings if (?:she|he|they) checks at home\.?$/i,
    "Preguntar cómo ha estado la glucosa en sangre durante las últimas 1–2 semanas, especialmente si la paciente ha tenido lecturas altas recientes al medirla en casa.",
  ],
  [/^Ask how\b/i, "Preguntar cómo"],
  [/\bespecially whether\b/gi, "especialmente si"],
  [/\bhas had any recent high readings\b/gi, "ha tenido lecturas altas recientes"],
  [/\bif she checks at home\b/gi, "al medirla en casa"],
  [/\bover the past 1[–-]2 weeks\b/gi, "durante las últimas 1–2 semanas"],
]

function pareceIngles(texto: string): boolean {
  return /\b(the|and|your|patient|blood|have|since|with|are|is|may|need)\b/i.test(texto)
}

function aplicarReemplazos(texto: string): string {
  let resultado = texto
  for (const [patron, reemplazo] of REEMPLAZOS_FRASE) {
    resultado = resultado.replace(patron, reemplazo)
  }
  return resultado
}

/** Traduce títulos de alertas conocidos o aplica heurísticas sobre texto clínico en inglés. */
export function traducirTituloAlerta(titulo: string): string {
  const limpio = titulo.trim()
  if (!limpio) return titulo
  if (TITULOS_ALERTA_EXACTOS[limpio]) return TITULOS_ALERTA_EXACTOS[limpio]
  if (!pareceIngles(limpio)) return limpio
  return aplicarReemplazos(limpio)
}

/** Traduce descripciones, objetivos de solicitudes y otros párrafos clínicos del backend. */
export function traducirTextoClinico(texto: string): string {
  const limpio = texto.trim()
  if (!limpio) return texto

  if (TITULOS_ALERTA_EXACTOS[limpio]) return TITULOS_ALERTA_EXACTOS[limpio]
  if (DESCRIPCIONES_ALERTA_EXACTAS[limpio]) return DESCRIPCIONES_ALERTA_EXACTAS[limpio]
  if (SOLICITUDES_EXACTAS[limpio]) return SOLICITUDES_EXACTAS[limpio]

  if (!pareceIngles(limpio)) return limpio

  return aplicarReemplazos(limpio)
}

/** Etiqueta legible en español para `task_type` del backend. */
export function traducirTipoSolicitud(taskType: string): string {
  const clave = taskType.toLowerCase().trim().replace(/[\s-]+/g, "_")
  if (TIPOS_SOLICITUD[clave]) return TIPOS_SOLICITUD[clave]

  if (!pareceIngles(taskType.replace(/_/g, " "))) {
    return taskType
      .replace(/_/g, " ")
      .replace(/\b\w/g, (letra) => letra.toUpperCase())
  }

  return taskType
    .replace(/_/g, " ")
    .replace(/\blab\b/gi, "laboratorio")
    .replace(/\bfollow\b/gi, "seguimiento")
    .replace(/\bup\b/gi, "")
    .replace(/\s+/g, " ")
    .trim()
    .replace(/\b\w/g, (letra) => letra.toUpperCase())
}

/** Traduce listas de strings clínicos (indicaciones, seguimiento). */
export function traducirListaClinica(items: string[]): string[] {
  return items.map((item) => traducirTextoClinico(item))
}
