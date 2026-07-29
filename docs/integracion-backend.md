# Integracion Backend

La aplicacion consume la API clinica por medio de proxies internos de Next.js.
Esto evita exponer llamadas directas desde los componentes y centraliza el
manejo de cookies, headers y URLs.

## Variables de entorno

| Variable | Requerida | Default actual | Uso |
| --- | --- | --- | --- |
| `NEXT_PUBLIC_API_BASE` | Si | `http://172.20.12.23:8002/api/v1` | API clinica principal. |
| `NEXT_PUBLIC_DESARROLLO_SIN_LOGIN` | No | `false` | Bypass de login solo en `NODE_ENV=development`. |
| `NEXT_PUBLIC_MOCK_AUTH` | No | `false` | Usa respuesta local para login. |
| `NEXT_PUBLIC_MASTER_DEV_TOKEN` | No | vacio | JWT manual para desarrollo. |

## Proxies internos

### `/api/backend/[...path]`

Archivo: `app/api/backend/[...path]/route.ts`

Reenvia cualquier metodo HTTP soportado (`GET`, `POST`, `PUT`, `PATCH`,
`DELETE`) hacia `API_BASE`.

Ejemplo:

```text
GET /api/backend/doctor/patients?limit=100&offset=0
-> GET {NEXT_PUBLIC_API_BASE}/doctor/patients?limit=100&offset=0
```

### `/api/orders/[...path]`

Archivo: `app/api/orders/[...path]/route.ts`

Reenvia hacia `NEXT_PUBLIC_API_BASE`.

Ejemplo:

```text
POST /api/orders/orders
-> POST {NEXT_PUBLIC_API_BASE}/doctor/patients
```

## Headers y token

Los proxies:

- eliminan `host`, `connection` y `content-length`;
- preservan query string y metodo HTTP;
- soportan body de texto y `multipart/form-data`;
- leen la cookie `maxia_session_token`;
- agregan `Authorization: Bearer <token>` cuando la solicitud no trae ya un
  header `Authorization`.

El cliente browser usa:

- `requestBackend(path, init)` para API clinica.
- `requestBackendJson<T>(path, init)` cuando se espera JSON envuelto.

## Endpoints usados

Los endpoints viven en `API_ENDPOINTS` dentro de `lib/infra/api-client.ts`.

### Auth

| Metodo | Endpoint | Uso |
| --- | --- | --- |
| `POST` | `/auth/login` | Login real. |
| `GET` | `/auth/me` | Refrescar usuario actual desde backend. |

### Dashboard medico

| Metodo | Endpoint | Uso |
| --- | --- | --- |
| `GET` | `/doctor/dashboard` | Panel completo. |
| `GET` | `/doctor/dashboard/pacientes` | Endpoint disponible para pacientes del dashboard. |
| `GET` | `/doctor/dashboard/metricas` | Endpoint disponible para metricas. |

### Pacientes

| Metodo | Endpoint | Uso |
| --- | --- | --- |
| `GET` | `/doctor/patients` | Listado paginado. |
| `GET` | `/doctor/patients/{id}/patient-view` | Perfil clinico completo. |
| `POST` | `/doctor/patients` | Crear paciente manual/API clinica. |
| `PATCH` | `/doctor/patients/{id}` | Actualizar paciente o plan. |
| `PUT` | `/doctor/patients/{id}` | Fallback de actualizacion. |
| `POST` | `/doctor/patients/extract-pdf` | Extraccion analitica de PDF. |
| `POST` | `/doctor/patients/intake-preview` | Preview de intake desde PDF. |

### Ordenes

| Metodo | Endpoint | Uso |
| --- | --- | --- |
| `POST` | `/doctor/patients` | Crear paciente + plan desde PDF. |
| `POST` | `/patients/{id}/orders` | Crear orden para paciente existente. |

El flujo activo de nuevo paciente usa `POST /doctor/patients` en la API clinica con
multipart field `pdf`.

### Alertas

| Metodo | Endpoint | Uso |
| --- | --- | --- |
| `GET` | `/doctor/alerts` | Listar alertas con filtros. |
| `GET` | `/doctor/alerts/{id}` | Detalle disponible. |
| `PATCH` | `/doctor/alerts/{id}/status` | Cambiar estado de alerta. |

Filtros principales:

- `status=open`
- `severity=critical`
- `severity=risk`
- `severity=informational`
- `limit`
- `offset`
- `patient_id`

### Solicitudes

| Metodo | Endpoint | Uso |
| --- | --- | --- |
| `GET` | `/requests` | Listar solicitudes. |
| `POST` | `/request-decisions/{id}/approve` | Aprobar solicitud. |
| `POST` | `/request-decisions/{id}/deny` | Denegar solicitud. |

Payload de decision:

```json
{
  "doctor_note": "Texto de la nota medica"
}
```

## Formas de respuesta toleradas

Los repositorios aceptan respuestas directas o envueltas:

```json
{ "data": {} }
{ "result": {} }
{ "payload": {} }
{}
```

Para listas de solicitudes tambien se toleran:

```json
{ "items": [] }
{ "requests": [] }
```

Algunas respuestas pueden llegar como texto JSON; `solicitud.repository.ts`
intenta parsearlas antes de mapear.

## Autenticacion y cookies

`AuthService.login` envia email/username y password a `/auth/login`. Si el login
es exitoso, guarda:

- `maxia_session_token`: token de acceso.
- `maxia_user_data`: usuario normalizado para la UI.

`AuthService.logout` borra ambas cookies y redirige a `/login`.

## Modo desarrollo

`NEXT_PUBLIC_DESARROLLO_SIN_LOGIN=true` solo tiene efecto en desarrollo. El
proveedor de sesion intenta, en orden:

1. reutilizar cookie existente;
2. usar `NEXT_PUBLIC_MASTER_DEV_TOKEN`;
3. usar mock local si `NEXT_PUBLIC_MOCK_AUTH=true`;
4. autenticar con credenciales de desarrollo definidas en `auth.mock.ts`.

## Severidades y estados

La UI usa nombres en espanol:

- `critico`
- `riesgo`
- `estable`
- `informativo`

El backend usa valores en ingles:

- `critical`
- `risk`
- `informational`

La traduccion vive en `lib/domain/alerta.model.ts` y en los mappers de alertas.
