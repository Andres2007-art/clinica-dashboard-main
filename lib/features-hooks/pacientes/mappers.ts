import type {
  BackendPatientViewResponse,
  CamposClinicosOrden,
  CreatePatientResponse,
  DemograficosExtraidosOrden,
  ExtractPdfResponse,
  IntakePreviewResponse,
  PacienteListApi,
} from "@/lib/features-hooks/pacientes/types"
import type { EstadoClinico, Paciente } from "@/lib/domain/paciente.model"
import type { OrdenMedicaPersistidaResponse, OrdenPacienteCreado } from "@/lib/domain/orden-medica.model"
import { severidadBackendAEstadoRiesgo } from "@/lib/domain/alerta.model"
import { traducirListaClinica, traducirTextoClinico } from "@/lib/core/localizacion"

function asText(value: unknown, fallback = ""): string {
  return typeof value === "string" && value.trim() ? value.trim() : fallback
}

function asList(value: unknown): string[] {
  if (Array.isArray(value)) return value.filter((v): v is string => typeof v === "string")
  if (typeof value === "string" && value.trim()) {
    return value.split(/[\n,;]+/).map((v) => v.trim()).filter(Boolean)
  }
  return []
}

function asRecord(value: unknown): Record<string, unknown> {
  return value && typeof value === "object" ? (value as Record<string, unknown>) : {}
}

function asNum(value: unknown): number | null {
  const raw = typeof value === "string" ? value.trim() : value
  if (raw === "" || raw == null) return null

  const parsed = Number(raw)
  return Number.isFinite(parsed) ? parsed : null
}

function normalizarSexo(raw: unknown): "" | "F" | "M" {
  const value = asText(raw).toLowerCase()
  if (!value) return ""
  if (value.startsWith("f")) return "F"
  if (value.startsWith("m") || value.startsWith("h")) return "M"
  return ""
}

export function normalizarCedulaPanama(raw: unknown): string {
  const value = asText(raw).toUpperCase()
  if (!value) return ""

  return value
    .replace(/[^A-Z0-9-]/g, "")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "")
}

export function esCedulaPanamaValida(raw: unknown): boolean {
  const value = normalizarCedulaPanama(raw)
  if (!value) return false

  // Cedula panamena natural: provincia-tomo-asiento. Ej: 8-123-4567.
  const match = value.match(/^(\d{1,2})-(\d{1,4})-(\d{1,6})$/)
  if (!match) return false

  const provincia = Number(match[1])
  return provincia >= 1 && provincia <= 13
}

export function normalizarTelefonoPanama(raw: unknown): string {
  const value = asText(raw)
  if (!value) return ""

  const withoutChannel = value.replace(/^whatsapp:/i, "")
  const digits = withoutChannel.replace(/\D/g, "")
  const local = digits.startsWith("507") ? digits.slice(3) : digits

  if (!/^6\d{7}$/.test(local)) return ""
  return `+507${local}`
}

export function esTelefonoPanamaValido(raw: unknown): boolean {
  return Boolean(normalizarTelefonoPanama(raw))
}

function normalizarWhatsapp(raw: unknown): string {
  const telefonoPanama = normalizarTelefonoPanama(raw)
  return telefonoPanama ? `whatsapp:${telefonoPanama}` : ""
}

function normalizarFechaNacimiento(raw: unknown): string {
  const value = asText(raw)
  if (!value) return ""

  if (/^\d{4}-\d{2}-\d{2}$/.test(value)) return value

  const iso = new Date(value)
  if (!Number.isNaN(iso.getTime())) {
    return iso.toISOString().slice(0, 10)
  }

  const slashMatch = value.match(/^(\d{1,2})[/-](\d{1,2})[/-](\d{4})$/)
  if (!slashMatch) return ""

  const [, dia, mes, anio] = slashMatch
  return `${anio}-${mes.padStart(2, "0")}-${dia.padStart(2, "0")}`
}

function calcularEdadDesdeFechaNacimiento(fechaNacimiento: string): number | null {
  if (!fechaNacimiento) return null

  const fecha = new Date(fechaNacimiento)
  if (Number.isNaN(fecha.getTime())) return null

  const hoy = new Date()
  let edad = hoy.getFullYear() - fecha.getFullYear()
  const mesPendiente =
    hoy.getMonth() < fecha.getMonth() ||
    (hoy.getMonth() === fecha.getMonth() && hoy.getDate() < fecha.getDate())

  if (mesPendiente) edad -= 1
  return edad >= 0 ? edad : null
}

function valorDemografico(
  demographics: Array<{ label?: string; value?: unknown }>,
  etiqueta: string,
): string {
  const item = demographics.find(
    (d) => typeof d.label === "string" && d.label.toLowerCase() === etiqueta.toLowerCase(),
  )
  if (!item || item.value == null) return ""
  return String(item.value)
}

function parseDemographicsPerfil(demographics: Array<{ label?: string; value?: unknown }>) {
  const edadRaw = valorDemografico(demographics, "Edad")
  const alertasRaw = valorDemografico(demographics, "Alertas abiertas")
  const solicitudesRaw =
    valorDemografico(demographics, "Solicitudes pendientes") ||
    valorDemografico(demographics, "Tareas pendientes")

  return {
    cedula: valorDemografico(demographics, "Cédula"),
    edad: parseInt(edadRaw, 10) || 0,
    sexo: valorDemografico(demographics, "Sexo"),
    residence: valorDemografico(demographics, "Residencia"),
    ocupacion: valorDemografico(demographics, "Ocupación"),
    onboardingStatus: valorDemografico(demographics, "Estado onboarding"),
    openAlertCount: parseInt(alertasRaw, 10) || 0,
    pendingSolicitudes: parseInt(solicitudesRaw, 10) || 0,
    ultimaActualizacion: valorDemografico(demographics, "Última actualización"),
  }
}

export function mapEstadoClinicoFromSeverity(severityRaw: string): EstadoClinico {
  return severidadBackendAEstadoRiesgo(severityRaw)
}

export function mapPacienteListApiToPaciente(item: PacienteListApi): Paciente {
  const severity = item.alert_severity ?? "informational"

  return {
    id: `p${item.id}`,
    nombre: item.full_name ?? "Paciente sin identificar",
    fechaNacimiento: "",
    edad: item.age ?? 0,
    sexo: (item.sex ?? "").toLowerCase().startsWith("f") ? "F" : "M",
    cedula: normalizarCedulaPanama(item.cedula),
    phoneNumber: normalizarTelefonoPanama(item.contact_id ?? item.phone_number ?? item.phone ?? item.mobile),
    codigoDisplay: item.display_id || `P${item.id}`,
    personalACargo: "",
    nationality: "",
    diagnosticoPrincipal: item.condition || "No especificado",
    residence: item.residence || "No especificada",
    ocupacion: item.occupation || "No especificada",
    alergias: "",
    antecedentesPersonalesPatologicos: "",
    antecedentesFamiliares: "",
    resumenClinico: "",
    tratamientoIndicado: [],
    monitoreoYControl: "",
    laboratoriosReferencia: [],
    indicacionesGenerales: [],
    seguimiento: "",
    seguimientoActivo: [],
    generarAlertaSi: [],
    descripcionAlertaActiva: traducirTextoClinico(item.alert_label || ""),
    openAlertCount: item.open_alert_count ?? 0,
    statusBackend: item.status ?? "active",
    onboardingStatus: item.onboarding_status ?? "",
    estado: mapEstadoClinicoFromSeverity(severity),
    ultimaInteraccion: "",
  }
}

export function transformarViewResponseAPaciente(
  payload: BackendPatientViewResponse,
  stringId: string,
  conditionFallback?: string,
): Paciente {
  const p = payload.patient ?? {}
  const cp = payload.care_plan ?? {}
  const demo = parseDemographicsPerfil(payload.demographics ?? [])
  const severity = asText(p.alert_severity, "informational")
  const statusLabel = asText(p.status_label ?? p.status, "Activo")
  const onboarding = demo.onboardingStatus || asText(p.onboarding_status)
  const monitoreoYControl = asText(
    cp.monitoring_and_control ??
      cp.monitoring ??
      cp.monitoring_control ??
      cp.follow_up ??
      p.follow_up,
  )
  const seguimientoLista = traducirListaClinica(asList(cp.follow_up ?? cp.goals))
  const seguimientoTexto =
    seguimientoLista.join("\n") || traducirTextoClinico(asText(cp.follow_up ?? p.follow_up))

  return {
    id: stringId,
    nombre: asText(p.full_name, "Paciente sin identificar"),
    fechaNacimiento: asText(p.date_of_birth),
    edad: demo.edad || Number(p.age) || 0,
    sexo: (demo.sexo || asText(p.sex)).toLowerCase().startsWith("f") ? "F" : "M",
    cedula: normalizarCedulaPanama(demo.cedula || asText(p.cedula)),
    phoneNumber: normalizarTelefonoPanama(p.contact_id ?? p.phone_number ?? p.phone ?? p.mobile),
    codigoDisplay: asText(p.display_id, stringId.replace(/^p/i, "P")),
    personalACargo: asText(p.assigned_doctor ?? p.primary_doctor ?? p.doctor_name),
    nationality: asText(p.nationality),
    diagnosticoPrincipal:
      conditionFallback || asText(p.condition ?? p.diagnosis, "No especificado"),
    residence: demo.residence || asText(p.residence, "No especificada"),
    ocupacion: demo.ocupacion || asText(p.occupation, "No especificada"),
    alergias: asText(p.allergies, "No registradas"),
    antecedentesPersonalesPatologicos: traducirTextoClinico(asText(p.clinical_summary)),
    antecedentesFamiliares: "",
    resumenClinico: traducirTextoClinico(asText(p.clinical_summary, "Sin resumen clínico registrado.")),
    tratamientoIndicado: traducirListaClinica(asList(cp.treatment ?? cp.medications)),
    monitoreoYControl: traducirTextoClinico(monitoreoYControl),
    laboratoriosReferencia: [],
    indicacionesGenerales: traducirListaClinica(asList(cp.indications)),
    seguimiento: seguimientoTexto,
    seguimientoActivo: seguimientoLista,
    generarAlertaSi: [],
    descripcionAlertaActiva: traducirTextoClinico(asText(p.alert_label)),
    openAlertCount: demo.openAlertCount || Number(p.open_alert_count) || 0,
    statusBackend: statusLabel,
    onboardingStatus: onboarding,
    estado: mapEstadoClinicoFromSeverity(severity),
    ultimaInteraccion: demo.ultimaActualizacion || asText(p.updated_at, "Sin registros recientes"),
  }
}

export function mapearCamposClinicosDesdePdf(
  fields: Record<string, unknown> | undefined,
): CamposClinicosOrden {
  if (!fields) {
    return {
      diagnosticoPrincipal: "",
      residence: "",
      alergias: "",
      resumenClinico: "",
      tratamientoIndicado: [],
      indicacionesGenerales: [],
      seguimientoActivo: "",
      nationality: "",
      ocupacion: "",
    }
  }

  const seguimientoLista = asList(fields.follow_up ?? fields.seguimiento)

  return {
    diagnosticoPrincipal: asText(fields.diagnosis ?? fields.diagnostico),
    residence: asText(fields.residence ?? fields.residencia),
    alergias: asText(fields.allergies ?? fields.alergias),
    resumenClinico: asText(fields.clinical_summary ?? fields.resumen_clinico),
    tratamientoIndicado: asList(fields.current_treatment ?? fields.tratamiento),
    indicacionesGenerales: asList(fields.indications ?? fields.indicaciones),
    seguimientoActivo: seguimientoLista.join("\n") || asText(fields.follow_up ?? fields.seguimiento),
    nationality: asText(fields.nationality ?? fields.nacionalidad),
    ocupacion: asText(fields.occupation ?? fields.ocupacion),
  }
}

export function mapearDemograficosDesdePdf(
  fields: Record<string, unknown> | undefined,
): DemograficosExtraidosOrden {
  const root = asRecord(fields)
  const patientContext = asRecord(
    root.patient_context ?? root.patient ?? root.demographics ?? root.patient_data,
  )

  const nombre = asText(
    patientContext.full_name ??
      patientContext.name ??
      patientContext.patient_name ??
      root.full_name ??
      root.name ??
      root.patient_name,
  )
  const cedula = normalizarCedulaPanama(
    patientContext.cedula ??
      patientContext.document_id ??
      patientContext.id_number ??
      patientContext.identification ??
      root.cedula ??
      root.document_id ??
      root.id_number,
  )
  const fechaNacimiento =
    normalizarFechaNacimiento(
      patientContext.date_of_birth ??
        patientContext.birth_date ??
        patientContext.dob ??
        patientContext.fecha_nacimiento ??
        root.date_of_birth ??
        root.birth_date ??
        root.dob,
    ) || ""
  const edadExtraida =
    asNum(patientContext.age ?? patientContext.edad ?? root.age ?? root.edad) ??
    calcularEdadDesdeFechaNacimiento(fechaNacimiento)

  return {
    nombre,
    cedula,
    phoneNumber: normalizarTelefonoPanama(
      patientContext.contact_id ??
        patientContext.whatsapp ??
        patientContext.phone ??
        patientContext.phone_number ??
        patientContext.mobile ??
        root.contact_id ??
        root.whatsapp ??
        root.phone ??
        root.phone_number ??
        root.mobile,
    ),
    fechaNacimiento: fechaNacimiento || (edadExtraida ? edadAFechaNacimiento(edadExtraida) : ""),
    edad: edadExtraida,
    sexo: normalizarSexo(
      patientContext.sex ??
        patientContext.gender ??
        patientContext.sexo ??
        root.sex ??
        root.gender,
    ),
    nationality: asText(
      patientContext.nationality ?? patientContext.nacionalidad ?? root.nationality ?? root.nacionalidad,
    ),
    residence: asText(
      patientContext.residence ?? patientContext.address ?? patientContext.residencia ?? root.residence,
    ),
    ocupacion: asText(
      patientContext.occupation ?? patientContext.ocupacion ?? root.occupation ?? root.ocupacion,
    ),
  }
}

export function resolverCamposDesdeIntakePreview(
  preview: IntakePreviewResponse,
): Record<string, unknown> | undefined {
  return preview.merged_fields ?? preview.extracted_fields ?? preview.extraction?.fields ?? undefined
}

export function camposClinicosCompletos(campos: CamposClinicosOrden): boolean {
  return Boolean(
    campos.diagnosticoPrincipal.trim() &&
      campos.residence.trim() &&
      campos.alergias.trim() &&
      campos.resumenClinico.trim() &&
      campos.tratamientoIndicado.length > 0 &&
      campos.indicacionesGenerales.length > 0 &&
      campos.seguimientoActivo.trim(),
  )
}

export function edadAFechaNacimiento(edad: number): string {
  const hoy = new Date()
  const fecha = new Date(hoy.getFullYear() - edad, hoy.getMonth(), hoy.getDate())
  return fecha.toISOString().slice(0, 10)
}

function construirMetadataOrdenPdf(fileData?: ExtractPdfResponse | IntakePreviewResponse | null) {
  if (!fileData) return { medical_order_pdf: {}, extraction: {} }

  const esPreview = "merged_fields" in fileData || "extracted_fields" in fileData
  const fields = esPreview
    ? resolverCamposDesdeIntakePreview(fileData as IntakePreviewResponse) ?? {}
    : (fileData as ExtractPdfResponse).fields ?? fileData.extraction ?? {}
  const extraction = esPreview
    ? fileData.extraction ?? fields
    : fileData.extraction ?? fields

  return {
    medical_order_pdf: ("medical_order_pdf" in fileData ? fileData.medical_order_pdf : undefined) ?? {
      file_name: fileData.file_name,
      pages: fileData.pages,
      extracted_text: esPreview
        ? fileData.extraction?.extracted_text
        : (fileData as ExtractPdfResponse).extracted_text,
      fields,
      confidence: fileData.confidence,
      warnings: fileData.warnings,
      missing_fields: fileData.missing_fields,
    },
    extraction,
  }
}

export function mapPacienteToCreatePayload(
  nuevo: Omit<Paciente, "id" | "ultimaInteraccion">,
  fileData?: ExtractPdfResponse | IntakePreviewResponse | null,
) {
  const metadata = construirMetadataOrdenPdf(fileData)
  const esPreview = fileData ? "merged_fields" in fileData || "extracted_fields" in fileData : false
  const fields = esPreview
    ? resolverCamposDesdeIntakePreview(fileData as IntakePreviewResponse)
    : ((fileData as ExtractPdfResponse | null)?.fields ?? fileData?.extraction)
  const root = asRecord(fields)
  const patientContext = asRecord(
    root.patient_context ?? root.patient ?? root.demographics ?? root.patient_data,
  )
  const contactId = normalizarWhatsapp(
    patientContext.contact_id ??
      patientContext.whatsapp ??
      patientContext.phone ??
      patientContext.phone_number ??
      patientContext.mobile ??
      root.contact_id ??
      root.whatsapp ??
      root.phone ??
      root.phone_number ??
      root.mobile,
  )

  return {
    full_name: nuevo.nombre,
    cedula: normalizarCedulaPanama(nuevo.cedula),
    contact_id: contactId || normalizarWhatsapp((nuevo as Paciente & { phoneNumber?: string }).phoneNumber),
    date_of_birth: nuevo.fechaNacimiento,
    sex: nuevo.sexo === "F" ? "femenino" : "masculino",
    nationality: nuevo.nationality || "Panameña",
    occupation: nuevo.ocupacion,
    diagnosis: nuevo.diagnosticoPrincipal,
    residence: nuevo.residence,
    allergies: nuevo.alergias || "Ninguna conocida",
    clinical_summary: nuevo.resumenClinico,
    current_treatment: nuevo.tratamientoIndicado.join(", "),
    indications: nuevo.indicacionesGenerales.join(". "),
    follow_up:
      nuevo.seguimiento || nuevo.monitoreoYControl || nuevo.seguimientoActivo.join(" | ") || "Control regular",
    status: nuevo.statusBackend === "inactive" ? "inactive" : "active",
    medical_order_pdf: metadata.medical_order_pdf,
    extraction: metadata.extraction,
  }
}

export function mapPacienteToUpdatePayload(parcial: Partial<Paciente>) {
  return {
    ...(parcial.nombre != null ? { full_name: parcial.nombre } : {}),
    ...(parcial.cedula != null ? { cedula: normalizarCedulaPanama(parcial.cedula) } : {}),
    ...(parcial.fechaNacimiento != null ? { date_of_birth: parcial.fechaNacimiento } : {}),
    ...(parcial.sexo != null ? { sex: parcial.sexo === "F" ? "femenino" : "masculino" } : {}),
    ...(parcial.nationality != null ? { nationality: parcial.nationality } : {}),
    ...(parcial.ocupacion != null ? { occupation: parcial.ocupacion } : {}),
    ...(parcial.diagnosticoPrincipal != null ? { diagnosis: parcial.diagnosticoPrincipal } : {}),
    ...(parcial.residence != null ? { residence: parcial.residence } : {}),
    ...(parcial.alergias != null ? { allergies: parcial.alergias } : {}),
    ...(parcial.resumenClinico != null ? { clinical_summary: parcial.resumenClinico } : {}),
    ...(parcial.tratamientoIndicado != null
      ? { current_treatment: parcial.tratamientoIndicado.join(", ") }
      : {}),
    ...(parcial.indicacionesGenerales != null
      ? { indications: parcial.indicacionesGenerales.join(". ") }
      : {}),
    ...(parcial.seguimiento != null || parcial.monitoreoYControl != null
      ? { follow_up: parcial.seguimiento ?? parcial.monitoreoYControl ?? "" }
      : {}),
  }
}

export function mapOrdenMedicaPacienteToUpdatePayload(parcial: Partial<Paciente>) {
  const treatment = parcial.tratamientoIndicado ?? []
  const indications = parcial.indicacionesGenerales ?? []
  const followUp = parcial.seguimiento ?? parcial.seguimientoActivo?.join("\n") ?? ""
  const monitoringAndControl = parcial.monitoreoYControl ?? ""

  return {
    care_plan: {
      treatment,
      current_treatment: treatment,
      indications,
      follow_up: followUp ? followUp.split("\n").map((item) => item.trim()).filter(Boolean) : [],
      monitoring_and_control: monitoringAndControl,
    },
    current_treatment: treatment.join(", "),
    treatment,
    indications: indications.join(". "),
    follow_up: followUp || monitoringAndControl,
    monitoring_and_control: monitoringAndControl,
    monitoring_control: monitoringAndControl,
  }
}

export function mapCreateResponseToPaciente(
  data: CreatePatientResponse,
  nuevo: Omit<Paciente, "id" | "ultimaInteraccion">,
): Paciente {
  return {
    ...nuevo,
    id: `p${data.id}`,
    cedula: normalizarCedulaPanama(nuevo.cedula),
    codigoDisplay: data.display_id || `P${data.id}`,
    ultimaInteraccion: new Date().toISOString(),
    onboardingStatus: data.onboarding_status ?? nuevo.onboardingStatus,
    statusBackend: data.status ?? "active",
  }
}

export function aplicarCamposExtraidosPdf(
  fields: Record<string, unknown> | undefined,
): Partial<Omit<Paciente, "id" | "ultimaInteraccion">> {
  const clinicos = mapearCamposClinicosDesdePdf(fields)

  return {
    nationality: clinicos.nationality,
    ocupacion: clinicos.ocupacion,
    diagnosticoPrincipal: clinicos.diagnosticoPrincipal,
    residence: clinicos.residence,
    alergias: clinicos.alergias,
    resumenClinico: clinicos.resumenClinico,
    tratamientoIndicado: clinicos.tratamientoIndicado,
    monitoreoYControl: clinicos.seguimientoActivo,
    indicacionesGenerales: clinicos.indicacionesGenerales,
    seguimiento: clinicos.seguimientoActivo,
    seguimientoActivo: clinicos.seguimientoActivo
      ? clinicos.seguimientoActivo.split("\n").map((item) => item.trim()).filter(Boolean)
      : [],
  }
}

function formatearMedicamentoOrden(med: {
  nombre_generico?: string | null
  dosis?: string | null
  frecuencia?: string | null
  via_administracion?: string | null
  presentacion?: string | null
  indicacion_adicional?: string | null
}): string {
  const partes = [
    med.nombre_generico,
    med.dosis || med.presentacion,
    med.via_administracion,
    med.frecuencia,
    med.indicacion_adicional,
  ]
    .map((item) => asText(item))
    .filter(Boolean)

  return partes.join(" · ")
}

/** Traduce structured_domains / result de POST /orders a campos clínicos de UI. */
export function mapearCamposClinicosDesdeOrden(
  orden: OrdenMedicaPersistidaResponse,
): CamposClinicosOrden {
  const domains = orden.structured_domains ?? orden.result?.structured_domains ?? {}
  const paciente = domains.paciente ?? {}
  const result = orden.result

  const medicamentos = (domains.tratamiento_indicado?.medicamentos ?? [])
    .map(formatearMedicamentoOrden)
    .filter(Boolean)
  const noFarmacologicos = (domains.tratamiento_indicado?.tratamientos_no_farmacologicos ?? [])
    .map((item) => asText(item))
    .filter(Boolean)

  const seguimientoActivo = domains.seguimiento_activo
  const seguimientoLista = Array.isArray(seguimientoActivo)
    ? seguimientoActivo.map((item) => asText(item)).filter(Boolean)
    : asList(seguimientoActivo)

  const seguimientoTexto =
    seguimientoLista.join("\n") ||
    asText(domains.seguimiento) ||
    asText(domains.monitoreo_y_control)

  return {
    diagnosticoPrincipal:
      asText(domains.diagnostico_principal) || asText(result?.primary_diagnosis),
    residence: asText(paciente.residencia) || asText(result?.patient_context?.residence),
    alergias: asText(domains.alergias?.detalle) || "Ninguna conocida",
    resumenClinico:
      asText(domains.resumen_clinico) || asText(result?.clinical_summary),
    tratamientoIndicado: [...medicamentos, ...noFarmacologicos],
    indicacionesGenerales: (domains.indicaciones_generales ?? [])
      .map((item) => asText(item))
      .filter(Boolean),
    seguimientoActivo: seguimientoTexto,
    nationality: "",
    ocupacion: asText(paciente.ocupacion) || asText(result?.patient_context?.occupation),
  }
}

/** Mapea la respuesta de POST /orders al modelo Paciente del dashboard. */
export function mapOrdenMedicaToPaciente(orden: OrdenMedicaPersistidaResponse): Paciente {
  const patientId = orden.patient_id ?? orden.patient?.id
  if (patientId == null) {
    throw new Error("La orden no devolvió un patient_id válido.")
  }

  const patient: OrdenPacienteCreado = orden.patient ?? { id: patientId }
  const domains = orden.structured_domains ?? orden.result?.structured_domains ?? {}
  const domainPaciente = domains.paciente ?? {}
  const context = orden.result?.patient_context ?? {}
  const clinicos = mapearCamposClinicosDesdeOrden(orden)

  const fechaNacimiento =
    normalizarFechaNacimiento(
      patient.date_of_birth ?? context.date_of_birth ?? domainPaciente.fecha_nacimiento,
    ) || ""
  const edad =
    asNum(patient.age ?? domainPaciente.edad) ??
    calcularEdadDesdeFechaNacimiento(fechaNacimiento) ??
    0

  const phoneNumber = normalizarTelefonoPanama(
    patient.contact_id ?? context.phone_number ?? domainPaciente.telefono,
  )

  const sexo = normalizarSexo(patient.sex ?? context.sex ?? domainPaciente.sexo)
  const seguimientoLista = clinicos.seguimientoActivo
    .split("\n")
    .map((item) => item.trim())
    .filter(Boolean)

  return {
    id: `p${patientId}`,
    nombre: asText(
      patient.full_name ?? context.full_name ?? domainPaciente.nombre,
      "Paciente sin nombre",
    ),
    fechaNacimiento,
    edad,
    sexo: sexo === "F" ? "F" : "M",
    cedula: normalizarCedulaPanama(patient.cedula ?? context.cedula ?? domainPaciente.cedula),
    phoneNumber: phoneNumber || undefined,
    codigoDisplay: `P${patientId}`,
    personalACargo: "",
    nationality: "Panameña",
    diagnosticoPrincipal: clinicos.diagnosticoPrincipal,
    residence:
      asText(patient.residence ?? context.residence ?? domainPaciente.residencia) ||
      clinicos.residence ||
      "No especificada",
    ocupacion:
      asText(patient.occupation ?? context.occupation ?? domainPaciente.ocupacion) ||
      clinicos.ocupacion ||
      "No especificada",
    alergias: clinicos.alergias,
    antecedentesPersonalesPatologicos: asText(domains.antecedentes?.personales_patologicos),
    antecedentesFamiliares: asText(domains.antecedentes?.familiares),
    resumenClinico: clinicos.resumenClinico,
    tratamientoIndicado: clinicos.tratamientoIndicado,
    monitoreoYControl: asText(domains.monitoreo_y_control) || clinicos.seguimientoActivo,
    laboratoriosReferencia: [],
    indicacionesGenerales: clinicos.indicacionesGenerales,
    seguimiento: asText(domains.seguimiento) || clinicos.seguimientoActivo,
    seguimientoActivo: seguimientoLista,
    generarAlertaSi: [],
    descripcionAlertaActiva: "",
    estado: "estable",
    statusBackend: "active",
    ultimaInteraccion: new Date().toISOString(),
  }
}
