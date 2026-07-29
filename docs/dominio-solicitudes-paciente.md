# Dominio de Solicitudes de Paciente

Este documento describe como la aplicacion distingue solicitudes iniciadas por
pacientes de tareas clinicas internas, y como maneja decisiones medicas.

## Objetivo

La bandeja de solicitudes debe mostrar elementos que requieren decision o
atencion del medico porque fueron iniciados por el paciente mediante chat, app,
WhatsApp u otro canal equivalente.

No debe mezclar tareas operativas del plan de cuidado, como recordatorios de
adherencia o seguimiento clinico programado.

## Estados del dominio

Los estados completos estan en `EstadoSolicitudDominio`:

- `pending`
- `in_progress`
- `approved`
- `denied`
- `completed`
- `cancelled`

Para la UI de resumen se reducen a:

- `pending`
- `approved`
- `denied`

Regla:

```text
approved o completed -> approved
denied o cancelled   -> denied
otros                -> pending
```

## Normalizacion de estados

`normalizarEstadoSolicitud(statusRaw)` acepta alias del backend:

- `resolved` se interpreta como `approved`.
- `rejected` se interpreta como `denied`.
- `progress` se interpreta como `in_progress`.
- `closed` se interpreta como `completed`.
- `canceled` se interpreta como `cancelled`.
- valores desconocidos quedan como `pending`.

## Decision medica

Toda solicitud resumida como `pending`:

- requiere atencion clinica;
- puede aprobarse o denegarse desde la bandeja.

Funciones:

- `solicitudRequiereAtencion(status)`
- `solicitudRequiereDecisionMedica(status)`

## Notas por defecto

Si el medico no escribe nota, se usa una nota por defecto:

- aprobar: `Aprobado por el medico.`
- denegar: `Denegado por el medico.`

La funcion `resolverNotaDecision(nota, decision)` centraliza esa regla.

## Identificacion de solicitudes desde `pending_tasks`

La API puede exponer `pending_tasks` como fuente temporal. La UI solo debe
mostrar tareas que representen solicitudes de paciente.

Tipos considerados solicitud:

- `appointment_request`
- `care_plan_change`
- `doctor_contact`
- `lab_review`
- `patient_message`
- `patient_question`
- `patient_request`
- `refill_request`
- `symptom_report`
- `whatsapp_message`

Tipos excluidos porque son tareas clinicas internas:

- `care_instruction`
- `clinical_follow_up`
- `follow_up`
- `lab_follow_up`
- `medication_adherence`

La funcion `esPendingTaskSolicitudPaciente(task)` tambien revisa `title` y
`objective` para detectar textos que mencionen mensajes o solicitudes de
paciente y para excluir textos que representen seguimiento clinico interno.

## Flujo de aprobacion o denegacion

1. `BandejaSolicitudes` llama `obtenerSolicitudes()`.
2. `solicitud.repository.ts` obtiene solicitudes crudas desde `/requests`.
3. `mapearSolicitudApiAUI` transforma cada item a `SolicitudUI`.
4. La tarjeta permite aprobar o denegar cuando corresponde.
5. `decidirSolicitud(id, decision, nota)` resuelve la nota final.
6. Se llama al endpoint de decision:

```text
POST /request-decisions/{id}/approve
POST /request-decisions/{id}/deny
```

Payload:

```json
{
  "doctor_note": "Aprobado por el medico."
}
```

7. Si el backend responde OK, la UI actualiza el estado local de la solicitud.

## Filtros de UI

Estado:

- Todas
- Pendientes
- Aprobadas
- Denegadas

Urgencia:

- Todas
- Alto
- Bajo
- Normal
- Urgente

El orden de presentacion prioriza urgencia y luego fecha de creacion
descendente.

