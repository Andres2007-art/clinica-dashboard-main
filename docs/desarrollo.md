# Desarrollo

Guia operativa para ejecutar, probar y mantener el proyecto.

## Setup local

1. Instalar dependencias:

```bash
npm install
```

2. Crear `.env.local`:

```bash
NEXT_PUBLIC_API_BASE=http://172.20.12.23:8002/api/v1
```

3. Levantar servidor:

```bash
npm run dev
```

La aplicacion queda disponible normalmente en `http://localhost:3000`.

## Login durante desarrollo

Para usar login real, deja desactivados los flags de mock/bypass y entra por
`/login`.

Para saltar la pantalla de login:

```bash
NEXT_PUBLIC_DESARROLLO_SIN_LOGIN=true
```

Opcionalmente agrega:

```bash
NEXT_PUBLIC_MASTER_DEV_TOKEN=<jwt>
```

Si no hay token maestro, el proveedor intentara usar mock local o credenciales
de desarrollo.

## Scripts npm

| Script | Comando | Descripcion |
| --- | --- | --- |
| `dev` | `next dev` | Servidor local de desarrollo. |
| `build` | `next build` | Compila la app para produccion. |
| `start` | `next start` | Ejecuta la app compilada. |
| `lint` | `eslint .` | Revisa reglas de lint. |
| `test:backend` | `node scripts/test-backend-connection.mjs` | Verifica status, DB status y Swagger docs. |

## Scripts manuales

### Conectividad backend

```bash
npm run test:backend
```

Consulta:

- `{NEXT_PUBLIC_API_BASE}/status`
- `{NEXT_PUBLIC_API_BASE}/db/status`
- `{API_ROOT}/docs`

### Vista de paciente

```bash
node scripts/test-patient-view.mjs <patient_id>
```

Consulta `/doctor/patients/{id}/patient-view`, imprime resumen y payload
completo.

### Extraccion PDF

```bash
node scripts/test-extract-pdf.mjs <ruta.pdf> [...]
```

Envia cada PDF a `/doctor/patients/extract-pdf` con multipart field `file`.

### Probar alertas

```bash
node scripts/probe-alertas-endpoints.mjs
```

Intenta login con credenciales de desarrollo y prueba diferentes queries de
`/doctor/alerts` y `/doctor/dashboard`.

## Docker

Construir y levantar:

```bash
docker compose up --build
```

El servicio se llama `clinical-dashboard-web` y expone `3000:3000`.

El `Dockerfile` usa tres etapas:

1. `deps`: instala dependencias con `npm ci` si existe `package-lock.json`.
2. `builder`: copia la app y ejecuta `npm run build`.
3. `runner`: copia `public`, `.next`, `node_modules` y `package.json`.

## Calidad y verificacion

Antes de entregar cambios de codigo:

```bash
npm run lint
npm run build
```

Para cambios de integracion:

```bash
npm run test:backend
node scripts/probe-alertas-endpoints.mjs
```

Los scripts de backend dependen de red, tunel o VPN configurada. Si el backend
no responde, el fallo no necesariamente indica error del frontend.

## Convenciones de codigo

- Usar TypeScript estricto.
- Mantener nombres de carpetas, componentes y dominio en espanol.
- Usar alias `@/*` para imports internos.
- Mantener modelos puros en `lib/domain`.
- Centralizar fetch en `lib/infra/api-client.ts` y repositorios.
- Poner transformaciones de contratos backend/UI en mappers.
- Usar `lucide-react` para iconos.
- Mantener componentes UI reutilizables en `componentes/ui`.

## Agregar una pantalla nueva

1. Crear la ruta en `app/(dashboard)/.../page.tsx`.
2. Crear componente principal en `componentes/features/<feature>`.
3. Crear tipos y mappers en `lib/features-hooks/<feature>` si hay contrato API.
4. Agregar reglas puras en `lib/domain` si son parte del negocio.
5. Agregar llamadas HTTP en `lib/infra`.
6. Agregar entrada en `BarraLateral` si debe ser navegable.

## Agregar un endpoint

1. Registrar la ruta en `API_ENDPOINTS`.
2. Consumirla con `requestBackend` o `requestOrders`.
3. Crear funcion en el repositorio de dominio correspondiente.
4. Mapear respuesta backend a tipo UI.
5. Mostrar errores claros desde la pantalla.

## Notas de mantenimiento

- `next.config.mjs` tiene `output: "standalone"` para Docker.
- `images.unoptimized=true` evita optimizacion remota de imagenes.
- `tsconfig.json` usa `moduleResolution: "bundler"` y alias `@/*`.
- El listado de pacientes refresca cada 30 segundos cuando no hay busqueda.
- La pantalla de alertas calcula permisos de resolucion leyendo claims del JWT.
