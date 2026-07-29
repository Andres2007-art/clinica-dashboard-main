import { readFileSync } from "node:fs"
import { basename } from "node:path"

const apiBase = process.env.NEXT_PUBLIC_API_BASE || "http://172.20.12.23:8002/api/v1"
const url = `${apiBase.replace(/\/$/, "")}/doctor/patients/extract-pdf`

const files = process.argv.slice(2)
if (files.length === 0) {
  console.error("Uso: node scripts/test-extract-pdf.mjs <ruta.pdf> [...]")
  process.exit(1)
}

for (const filePath of files) {
  console.log(`\n=== ${basename(filePath)} ===`)
  const buffer = readFileSync(filePath)
  const form = new FormData()
  form.append("file", new Blob([buffer], { type: "application/pdf" }), basename(filePath))

  const startedAt = Date.now()
  try {
    const response = await fetch(url, { method: "POST", body: form })
    const elapsed = Date.now() - startedAt
    const text = await response.text()
    console.log(`status=${response.status} tiempo=${elapsed}ms`)

    try {
      const json = JSON.parse(text)
      console.log(JSON.stringify(json, null, 2))
    } catch {
      console.log(text.slice(0, 2000))
    }
  } catch (error) {
    console.error(`ERROR: ${error instanceof Error ? error.message : String(error)}`)
  }
}
