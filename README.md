# Clinica Dashboard

Dashboard clinico de BIA CARE NET construido con Next.js App Router, React 19,
TypeScript y Tailwind CSS 4. La aplicacion permite al personal clinico revisar
metricas operativas, pacientes, solicitudes de pacientes y alertas medicas,
integrado con la API clinica.

## Contenido de la documentacion

- [docs/arquitectura.md](docs/arquitectura.md): capas, carpetas, rutas y flujo de datos.
- [docs/integracion-backend.md](docs/integracion-backend.md): variables, proxies, endpoints y autenticacion.
- [docs/desarrollo.md](docs/desarrollo.md): setup local, scripts, Docker y verificacion.
- [docs/dominio-solicitudes-paciente.md](docs/dominio-solicitudes-paciente.md): reglas de solicitudes.

## Stack

- Next.js 16 con App Router.
- React 19.
- TypeScript estricto.
- Tailwind CSS 4, shadcn y componentes UI locales.
- Lucide React para iconografia.
- Docker con build standalone de Next.js.

## Requisitos

- Node.js 22 o compatible con Next.js 16.
- npm.
- Acceso a la API clinica configurada en `NEXT_PUBLIC_API_BASE`.

## Instalacion

```bash
npm install
```

Crea un archivo `.env.local` tomando como base `.env.example`:

```bash
NEXT_PUBLIC_API_BASE=http://172.20.12.23:8002/api/v1
```

Variables opcionales:

```bash
NEXT_PUBLIC_DESARROLLO_SIN_LOGIN=true
NEXT_PUBLIC_MOCK_AUTH=true
NEXT_PUBLIC_MASTER_DEV_TOKEN=<jwt>
```

## Scripts

```bash
npm run dev           # servidor local de desarrollo
npm run build         # build de produccion
npm run start         # ejecutar build de produccion
npm run lint          # eslint
npm run test:backend  # prueba de conectividad con backend clinico
```

Scripts de diagnostico adicionales:

```bash
node scripts/test-patient-view.mjs <patient_id>
node scripts/test-extract-pdf.mjs <ruta.pdf>
node scripts/probe-alertas-endpoints.mjs
```

## Rutas de la aplicacion

| Ruta | Pantalla | Proposito |
| --- | --- | --- |
| `/login` | Inicio de sesion | Autentica contra `/auth/login` o usa mock/bypass de desarrollo. |
| `/` | Panel clinico | KPIs, carga clinica, alertas y solicitudes recientes. |
| `/pacientes` | Lista de pacientes | Busqueda, filtros, paginacion y acceso al perfil. |
| `/pacientes/nuevo` | Nuevo paciente | Crea paciente desde una orden medica PDF. |
| `/pacientes/[id]` | Perfil del paciente | Perfil clinico y edicion de bloques operativos del plan. |
| `/solicitudes` | Bandeja de solicitudes | Aprueba o deniega solicitudes iniciadas por pacientes. |
| `/alertas` | Bandeja de alertas | Lista, filtra y resuelve alertas abiertas. |

## Backends y proxies internos

El frontend no llama directamente a los backends desde la UI. Usa rutas internas
de Next.js para reenviar solicitudes:

- `/api/backend/*` reenvia a `NEXT_PUBLIC_API_BASE`.
- `/api/orders/*` mantiene compatibilidad y reenvia a `NEXT_PUBLIC_API_BASE`.

Los proxies copian el token `maxia_session_token` como `Authorization: Bearer`
cuando el header no viene definido.

## Autenticacion

El login real usa `POST /auth/login` en la API clinica. La sesion queda en:

- `maxia_session_token`: JWT de sesion.
- `maxia_user_data`: usuario normalizado para UI.

El archivo `proxy.ts` protege las rutas de la aplicacion:

- redirige a `/login` cuando no hay token;
- redirige a `/` cuando un usuario autenticado entra a `/login`;
- permite bypass local si `NEXT_PUBLIC_DESARROLLO_SIN_LOGIN=true` y
  `NODE_ENV=development`.

## Docker

```bash
docker compose up --build
```

El contenedor expone la aplicacion en `http://localhost:3000`. La imagen usa
Node 22 Alpine, ejecuta `npm ci`, construye la app y arranca `npm start`.

## Estructura resumida

```text
app/                 Rutas App Router, layouts y proxies API internos.
componentes/         Componentes de layout, UI y features.
lib/core/            Configuracion, utilidades y constantes transversales.
lib/domain/          Tipos y reglas puras del dominio clinico.
lib/features-hooks/  Mappers, tipos y hooks por feature.
lib/infra/           Clientes HTTP, repositorios y servicios de auth.
public/              Assets estaticos.
scripts/             Probes manuales contra backend.
```

## Convenciones importantes

- La UI, carpetas y tipos usan nombres en espanol.
- Las llamadas HTTP salen por `lib/infra/api-client.ts`.
- Los repositorios de `lib/infra/*repository.ts` encapsulan operaciones de cada dominio.
- Los mappers convierten contratos del backend a modelos de UI.
- Los modelos de `lib/domain` no deben depender de React ni de infraestructura.

## Verificacion rapida

```bash
npm run lint
npm run build
npm run test:backend
```

`npm run test:backend` requiere que `NEXT_PUBLIC_API_BASE` apunte a un backend
accesible desde la maquina local.
