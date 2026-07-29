# Arquitectura

Este proyecto sigue una separacion por capas ligera: rutas de Next.js,
componentes de UI, logica de feature, dominio e infraestructura.

## Vista general

```text
Usuario
  -> app/* pages/layouts
  -> componentes/features/*
  -> lib/features-hooks/*
  -> lib/infra/*
  -> app/api/backend/* o app/api/orders/*
  -> backends externos
```

## Carpetas principales

### `app/`

Contiene el App Router de Next.js.

- `app/layout.tsx`: layout raiz, fuente Inter y metadata global.
- `app/globals.css`: Tailwind CSS 4, tokens de tema y estilos base.
- `app/(auth)/login/page.tsx`: pantalla de autenticacion.
- `app/(dashboard)/layout.tsx`: layout protegido del dashboard.
- `app/(dashboard)/page.tsx`: panel clinico principal.
- `app/(dashboard)/pacientes/page.tsx`: listado de pacientes.
- `app/(dashboard)/pacientes/nuevo/page.tsx`: alta desde PDF.
- `app/(dashboard)/pacientes/[id]/page.tsx`: perfil de paciente.
- `app/(dashboard)/alertas/page.tsx`: bandeja de alertas.
- `app/(dashboard)/solicitudes/page.tsx`: bandeja de solicitudes.
- `app/api/backend/[...path]/route.ts`: proxy hacia API clinica.
- `app/api/orders/[...path]/route.ts`: proxy legacy alineado a la API clinica.

### `componentes/`

Contiene componentes React. La convencion del proyecto usa nombres en espanol.

- `componentes/layout`: estructura global, sidebar, topbar y proveedor de sesion
  de desarrollo.
- `componentes/ui`: primitivas reutilizables como boton, tarjeta, tabla, tabs,
  input, avatar, carga y error.
- `componentes/features/panel`: widgets del panel clinico.
- `componentes/features/pacientes`: lista, formulario de nuevo paciente y perfil.
- `componentes/features/alertas`: bandeja de alertas.
- `componentes/features/solicitudes`: bandeja y tarjeta de solicitud.

### `lib/core/`

Codigo transversal sin dependencias de UI complejas.

- `dev.config.ts`: flags de desarrollo y token maestro opcional.
- `login.config.ts`: nombre de cookie de sesion.
- `localizacion.ts` y `localizacion-dashboard.ts`: textos y formatos compartidos.
- `nombres-pagina-dashboard.ts`: nombres usados en estados de error.
- `eventos-alertas.ts`: evento custom para refrescar badges de alertas.
- `carga-estandar.ts`: utilidades de estados de carga.
- `utilidades.ts`: helper `cn` para combinar clases.

### `lib/domain/`

Reglas y tipos del dominio. Esta capa debe mantenerse independiente de React y
de fetch.

- `paciente.model.ts`: paciente, estados clinicos, filtros y normalizadores.
- `alerta.model.ts`: severidades, estados visuales y estado de resolucion.
- `solicitud.model.ts`: estados de solicitudes, filtros de pending tasks y
  notas por defecto.
- `orden-medica.model.ts`: contratos de orden medica, instrucciones y respuesta
  de creacion desde PDF.

### `lib/features-hooks/`

Tipos, mappers y hooks por feature.

- `panel-clinico`: mapea `/doctor/dashboard` a KPIs, carga clinica, indices y
  listas resumidas.
- `pacientes`: mapea listados, perfil, demograficos, datos extraidos de PDF y
  payloads de create/update.
- `alertas`: mapea respuestas de `/doctor/alerts` a tarjetas de UI.
- `solicitudes`: mapea solicitudes crudas y pending tasks al modelo de bandeja.
- `use-carga-pagina.ts`: wrapper generico para carga inicial con error.

### `lib/infra/`

Integracion externa y persistencia remota.

- `api-client.ts`: constantes de endpoints, helpers de proxy y servicios
  `DashboardService`, `AlertsService`, `RequestsService`.
- `auth.service.ts`: login, logout, sesion actual y sesion de desarrollo.
- `auth.mock.ts`: credenciales y respuesta mock local.
- `dev-auth.token.ts`: token en memoria para modo desarrollo.
- `paciente.repository.ts`: operaciones de pacientes.
- `orden.repository.ts`: alta de paciente desde orden PDF.
- `solicitud.repository.ts`: lectura y decision de solicitudes.
- `api-errors.ts`: formato de errores de validacion del backend.
- `telemetry.ts`: nombres de eventos y wrappers de telemetria.

## Layout y navegacion

`app/(dashboard)/layout.tsx` envuelve todas las pantallas protegidas con:

- `ProveedorSesionDesarrollo`: asegura sesion cuando el bypass local esta activo.
- `EstructuraApp`: compone `BarraLateral`, `BarraSuperior` y area principal.

La navegacion principal esta en `componentes/layout/barra-lateral.tsx`:

- Panel clinico (`/`)
- Pacientes (`/pacientes`)
- Solicitudes (`/solicitudes`)
- Alertas (`/alertas`)

El badge de alertas se calcula con `AlertsService.contarAlertasUrgentes()` y se
actualiza cuando se dispara `EVENTO_ALERTAS_ACTUALIZADAS`.

## Flujos funcionales

### Panel clinico

1. `PanelClinicoMain` consume `usePanelClinicoData`.
2. El hook llama `DashboardService.obtenerDashboardCompleto()`.
3. El payload se transforma con `mapearDashboardAPIaUI`.
4. El hook intenta enriquecer solicitudes con `obtenerSolicitudesCrudas()`.
5. La pantalla renderiza KPIs, carga clinica, seguimiento, alertas y solicitudes
   recientes.

### Lista de pacientes

1. `ListaDePacientes` llama `listarPacientesDoctor("limit=100&offset=0")`.
2. Cada item se transforma con `mapPacienteListApiToPaciente`.
3. La UI filtra localmente por texto, alerta y estado operativo.
4. La tabla pagina de a 10 elementos.
5. Si no hay busqueda activa, se refresca cada 30 segundos.

### Nuevo paciente desde PDF

1. `FormularioNuevoPaciente` valida que el archivo sea PDF y pese hasta 10 MB.
2. `crearOrdenYRegistrarPaciente` envia multipart `pdf` a `/api/backend/doctor/patients`.
3. La API clinica extrae la orden, crea paciente y devuelve `patient_id`.
4. La respuesta se mapea a `Paciente`.
5. La UI redirige a `/pacientes/[id]?origen=pacientes`.

### Perfil de paciente

1. `VistaPerfilPaciente` carga `obtenerVistaPaciente(id)`.
2. El repositorio consulta `/doctor/patients/{id}/patient-view` y, en paralelo,
   el listado para recuperar condicion.
3. La UI muestra datos base y bloques de orden medica.
4. El doctor puede editar tratamiento, monitoreo, indicaciones y seguimiento.
5. El guardado intenta `PATCH /doctor/patients/{id}` y luego `PUT` como fallback.

### Alertas

1. `AdministradorDeAlertas` consulta `/doctor/alerts` con `status=open`.
2. Los filtros de UI se traducen a `severity` del backend.
3. Los KPIs se calculan con queries separadas para `critical`, `risk` e
   `informational`.
4. La accion Resolver envia `PATCH /doctor/alerts/{id}/status` con
   `{ "status": "closed" }`.
5. Si el token no tiene permisos de escritura, el boton de resolucion queda
   deshabilitado.

### Solicitudes

1. `BandejaSolicitudes` llama `obtenerSolicitudes()`.
2. El repositorio normaliza multiples formas de respuesta (`data`, `result`,
   `payload`, `items`, `requests`).
3. Los mappers separan solicitudes de paciente de tareas clinicas internas.
4. La UI filtra por estado y urgencia.
5. Aprobar/denegar llama a `/request-decisions/{id}/approve` o
   `/request-decisions/{id}/deny`.

## Reglas de dependencias

- `componentes/*` puede usar `lib/core`, `lib/domain`, `lib/features-hooks` y
  `lib/infra`.
- `lib/features-hooks/*` puede usar `lib/domain` y helpers puros.
- `lib/infra/*` puede usar endpoints, mappers y modelos, y es la unica capa que
  debe conocer detalles HTTP.
- `lib/domain/*` no debe importar UI ni infraestructura.

## Manejo de errores

- Los proxies devuelven `503` cuando el backend externo no responde.
- Los repositorios lanzan `Error` con mensajes orientados a la pantalla.
- Los componentes muestran estados de carga y errores locales.
- La bandeja de alertas registra eventos con `trackError` y metricas con
  `trackMetric`.
