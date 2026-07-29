const API_BASE = process.env.NEXT_PUBLIC_API_BASE?.trim() || "http://172.20.12.23:8002/api/v1"

const DEV = {
  email: "medico.prueba@maxia.clinical",
  password: "TemporalPassword2026",
}

async function login() {
  const response = await fetch(`${API_BASE}/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email: DEV.email, password: DEV.password }),
  })

  if (!response.ok) {
    // Backend de desarrollo puede exponer /doctor/* sin auth
    return null
  }

  const data = await response.json()
  return data.access_token
}

async function getJson(path, token) {
  const response = await fetch(`${API_BASE}${path}`, {
    headers: {
      Authorization: `Bearer ${token}`,
      Accept: "application/json",
    },
    cache: "no-store",
  })

  const text = await response.text()
  let body
  try {
    body = text ? JSON.parse(text) : null
  } catch {
    body = text
  }

  return { status: response.status, ok: response.ok, body }
}

function unwrap(payload) {
  if (!payload || typeof payload !== "object") return payload
  return payload.data ?? payload.result ?? payload.payload ?? payload
}

function resumirAlertas(listado) {
  const root = unwrap(listado)
  const alerts = Array.isArray(root?.alerts) ? root.alerts : []
  return {
    count: root?.count ?? alerts.length,
    limit: root?.limit,
    offset: root?.offset,
    muestra: alerts.slice(0, 10).map((a) => ({
      id: a.id,
      patient_id: a.patient_id,
      patient_name: a.patient_name,
      severity: a.severity,
      status: a.status,
      title: a.title,
    })),
    severidades: [...new Set(alerts.map((a) => a.severity))],
    estados: [...new Set(alerts.map((a) => a.status))],
  }
}

async function main() {
  console.log("API base:", API_BASE)
  console.log("---")

  const token = await login()
  console.log("[OK]", token ? "Login con token" : "Sin token (endpoints públicos en dev)")

  const dashboard = await getJson("/doctor/dashboard", token)
  console.log("\n=== GET /doctor/dashboard ===")
  console.log("HTTP", dashboard.status)
  if (dashboard.ok) {
    const d = unwrap(dashboard.body)
    console.log("metrics:", JSON.stringify(d?.metrics ?? null, null, 2))
    console.log("clinical_load:", JSON.stringify(d?.clinical_load ?? null, null, 2))
    console.log(
      "recent_alerts (count):",
      Array.isArray(d?.recent_alerts) ? d.recent_alerts.length : 0,
    )
    if (Array.isArray(d?.recent_alerts)) {
      console.log(
        "recent_alerts sample:",
        JSON.stringify(
          d.recent_alerts.slice(0, 5).map((a) => ({
            id: a.id,
            severity: a.severity,
            status: a.status,
            title: a.title,
            patient_name: a.patient_name,
          })),
          null,
          2,
        ),
      )
    }
  } else {
    console.log(dashboard.body)
  }

  const queries = [
    ["Panel sidebar / carga", "status=open&limit=1&offset=0"],
    ["Bandeja KPI críticas", "status=open&severity=critical&limit=1&offset=0"],
    ["Bandeja KPI riesgo (warning)", "status=open&severity=warning&limit=1&offset=0"],
    ["Bandeja KPI riesgo (risk)", "status=open&severity=risk&limit=1&offset=0"],
    ["Bandeja KPI informativas", "status=open&severity=info&limit=1&offset=0"],
    ["Listado bandeja sin status", "limit=6&offset=0"],
    ["Listado bandeja solo open", "status=open&limit=6&offset=0"],
    ["Listado riesgo sin status", "severity=warning&limit=6&offset=0"],
    ["Listado riesgo open", "status=open&severity=warning&limit=6&offset=0"],
    ["Todas open (hasta 50)", "status=open&limit=50&offset=0"],
  ]

  for (const [label, query] of queries) {
    const result = await getJson(`/doctor/alerts?${query}`, token)
    console.log(`\n=== GET /doctor/alerts?${query} ===`)
    console.log(`[${label}] HTTP`, result.status)
    if (result.ok) {
      console.log(JSON.stringify(resumirAlertas(result.body), null, 2))
    } else {
      console.log(result.body)
    }
  }
}

main().catch((error) => {
  console.error("[ERROR]", error.message)
  process.exit(1)
})
