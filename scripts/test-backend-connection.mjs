const apiBase = process.env.NEXT_PUBLIC_API_BASE || "http://172.20.12.23:8002/api/v1";
const rootBase = apiBase.replace(/\/api\/v1\/?$/, "");

const checks = [
  {
    name: "API status",
    url: `${apiBase.replace(/\/$/, "")}/status`,
  },
  {
    name: "DB status",
    url: `${apiBase.replace(/\/$/, "")}/db/status`,
  },
  {
    name: "Swagger docs",
    url: `${rootBase}/docs`,
  },
];

const results = [];

for (const check of checks) {
  const startedAt = Date.now();
  try {
    const response = await fetch(check.url, { method: "GET" });
    const elapsed = Date.now() - startedAt;
    const body = await response.text();

    results.push({
      ...check,
      ok: response.ok,
      status: response.status,
      elapsed,
      bodyPreview: body.slice(0, 180).replace(/\s+/g, " ").trim(),
    });
  } catch (error) {
    const elapsed = Date.now() - startedAt;
    results.push({
      ...check,
      ok: false,
      status: 0,
      elapsed,
      bodyPreview: error instanceof Error ? error.message : String(error),
    });
  }
}

console.log("== Verificacion de backend via tunel ==");
console.log(`API base: ${apiBase}`);
console.log("");

let allOk = true;
for (const result of results) {
  const state = result.ok ? "OK" : "ERROR";
  console.log(`[${state}] ${result.name} -> ${result.url}`);
  console.log(`  status=${result.status} tiempo=${result.elapsed}ms`);
  console.log(`  detalle=${result.bodyPreview}`);
  console.log("");
  if (!result.ok) allOk = false;
}

if (!allOk) {
  console.error("Fallaron una o mas verificaciones de conectividad.");
  process.exit(1);
}

console.log("Backend accesible correctamente.");
