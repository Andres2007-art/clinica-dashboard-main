const apiBase = process.env.NEXT_PUBLIC_API_BASE || "http://172.20.12.23:8002/api/v1"
const patientId = process.argv[2]

if (!patientId) {
  console.error("Uso: node scripts/test-patient-view.mjs <patient_id>")
  console.error("Ejemplo: node scripts/test-patient-view.mjs 2")
  process.exit(1)
}

const numericId = String(patientId).replace(/^p/i, "")
const url = `${apiBase.replace(/\/$/, "")}/doctor/patients/${numericId}/patient-view`

const startedAt = Date.now()

try {
  const response = await fetch(url)
  const elapsed = Date.now() - startedAt
  const body = await response.json()

  console.log("== GET patient-view ==")
  console.log(`URL: ${url}`)
  console.log(`status=${response.status} tiempo=${elapsed}ms`)

  if (!response.ok) {
    console.error(JSON.stringify(body, null, 2))
    process.exit(1)
  }

  const resumen = {
    patient: body.patient
      ? {
          id: body.patient.id,
          full_name: body.patient.full_name,
          alert_severity: body.patient.alert_severity,
          status_label: body.patient.status_label,
        }
      : null,
    demographics_count: Array.isArray(body.demographics) ? body.demographics.length : 0,
    care_plan: body.care_plan
      ? {
          treatment: body.care_plan.treatment?.length ?? 0,
          indications: body.care_plan.indications?.length ?? 0,
          follow_up: body.care_plan.follow_up?.length ?? 0,
        }
      : null,
    tabs: body.tabs
      ? Object.fromEntries(
          Object.entries(body.tabs).map(([key, value]) => [
            key,
            Array.isArray(value) ? value.length : 0,
          ]),
        )
      : null,
  }

  console.log("\nResumen:")
  console.log(JSON.stringify(resumen, null, 2))
  console.log("\nPayload completo:")
  console.log(JSON.stringify(body, null, 2))
} catch (error) {
  console.error(`ERROR: ${error instanceof Error ? error.message : String(error)}`)
  process.exit(1)
}
