import { resolverTokenBearer } from "@/lib/infra/dev-auth.token";

const API_BASE_DEFAULT = "http://172.20.12.23:8002/api/v1";
export const API_BASE = process.env.NEXT_PUBLIC_API_BASE?.trim() || API_BASE_DEFAULT;

export const API_ENDPOINTS = {
  auth: {
    login: "/auth/login",
    me: "/auth/me",
  },
  doctor: {
    dashboard: {
      completo: "/doctor/dashboard",
      pacientes: "/doctor/dashboard/pacientes",
      metricas: "/doctor/dashboard/metricas",
    },
    alerts: {
      list: "/doctor/alerts",
      detail: (alertId: number | string) => `/doctor/alerts/${alertId}`,
      updateStatus: (alertId: number | string) => `/doctor/alerts/${alertId}/status`,
    },
    patients: {
      list: "/doctor/patients",
      detail: (patientId: number | string) => `/doctor/patients/${patientId}/patient-view`,
      update: (patientId: number | string) => `/doctor/patients/${patientId}`,
      create: "/doctor/patients",
      intakePreview: "/doctor/patients/intake-preview",
      extractPdf: "/doctor/patients/extract-pdf",
    },
  },
  requests: {
    list: "/requests",
    approve: (requestId: number | string) => `/request-decisions/${requestId}/approve`,
    deny: (requestId: number | string) => `/request-decisions/${requestId}/deny`,
  },
} as const;

export function buildApiUrl(path: string): string {
  const suffix = path.startsWith("/") ? path : `/${path}`;
  return `/api/backend${suffix}`;
}

function leerTokenSesion(): string | null {
  if (typeof document === "undefined") return null;
  const match = document.cookie.match(/(?:^|;\s*)maxia_session_token=([^;]+)/);
  const cookieToken = match ? decodeURIComponent(match[1]) : null;
  return resolverTokenBearer(cookieToken);
}

export function esBackendNoDisponible(status?: number, error?: unknown): boolean {
  if (status === 503 || status === 502 || status === 504) return true;
  if (error instanceof DOMException && error.name === "AbortError") return false;
  if (error instanceof TypeError) return true;
  if (error instanceof Error && /failed to fetch|network|fetch/i.test(error.message)) {
    return true;
  }
  return false;
}

export async function requestBackend(
  path: string,
  init: RequestInit = {},
): Promise<Response> {
  const token = leerTokenSesion();
  const headers = new Headers(init.headers);

  if (!headers.has("Authorization") && token) {
    headers.set("Authorization", `Bearer ${token}`);
  }

  if (!headers.has("Content-Type") && init.body && !(init.body instanceof FormData)) {
    headers.set("Content-Type", "application/json");
  }

  return fetch(buildApiUrl(path), {
    ...init,
    credentials: "include",
    headers,
    cache: "no-store",
  });
}

export async function requestBackendJson<T>(
  path: string,
  init: RequestInit = {},
): Promise<T | null> {
  const response = await requestBackend(path, init);
  if (!response.ok) return null;

  try {
    const payload = (await response.json()) as unknown;
    if (!payload || typeof payload !== "object") return payload as T;

    const obj = payload as Record<string, unknown>;
    const wrapped = obj.data ?? obj.result ?? obj.payload ?? payload;
    return wrapped as T;
  } catch {
    return null;
  }
}

function extraerPayloadDashboard<T>(payload: unknown): T {
  if (!payload || typeof payload !== "object") {
    throw new Error("Respuesta inválida del dashboard clínico.");
  }

  const obj = payload as Record<string, unknown>;
  const wrapped = obj.data ?? obj.result ?? obj.payload ?? payload;
  return wrapped as T;
}

export const DashboardService = {
  obtenerDashboardCompleto: async <T>(): Promise<T> => {
    const response = await requestBackend(API_ENDPOINTS.doctor.dashboard.completo);

    if (!response.ok || esBackendNoDisponible(response.status)) {
      throw new Error("Error al consultar el servicio de dashboard clínico.");
    }

    const payload = (await response.json()) as unknown;
    return extraerPayloadDashboard<T>(payload);
  },
};

export type FiltrosAlertasClinicas = {
  status?: string;
  severity?: string;
  patient_id?: number;
  limit: number;
  offset: number;
};

function construirQueryAlertas(filtros: FiltrosAlertasClinicas): string {
  const params = new URLSearchParams({
    limit: filtros.limit.toString(),
    offset: filtros.offset.toString(),
  });

  if (filtros.status) params.set("status", filtros.status);
  if (filtros.severity) params.set("severity", filtros.severity);
  if (filtros.patient_id != null) params.set("patient_id", filtros.patient_id.toString());

  return params.toString();
}

export const AlertsService = {
  obtenerAlertasClinicas: async (
    filtros: FiltrosAlertasClinicas,
    init?: RequestInit,
  ): Promise<Response> => {
    const query = construirQueryAlertas(filtros);
    return requestBackend(`${API_ENDPOINTS.doctor.alerts.list}?${query}`, init);
  },

  actualizarEstadoAlerta: async (
    alertId: number | string,
    status: string,
  ): Promise<Response> => {
    return requestBackend(API_ENDPOINTS.doctor.alerts.updateStatus(alertId), {
      method: "PATCH",
      body: JSON.stringify({ status }),
    });
  },

  contarAlertasAbiertas: async (): Promise<number> => {
    const response = await requestBackend(
      `${API_ENDPOINTS.doctor.alerts.list}?${construirQueryAlertas({ status: "open", limit: 1, offset: 0 })}`,
    );

    if (!response.ok) return 0;

    try {
      const raw = (await response.json()) as unknown;
      if (!raw || typeof raw !== "object") return 0;
      const obj = raw as Record<string, unknown>;
      const wrapped = obj.data ?? obj.result ?? obj.payload ?? raw;
      const root = wrapped as Record<string, unknown>;
      const count = Number(root.count);
      return Number.isFinite(count) ? count : 0;
    } catch {
      return 0;
    }
  },

  /** Solo alertas critical + risk abiertas (badge sidebar según dominio). */
  contarAlertasUrgentes: async (): Promise<number> => {
    const queryBase = { status: "open", limit: 1, offset: 0 };

    const [criticasRes, riesgoRes] = await Promise.all([
      requestBackend(
        `${API_ENDPOINTS.doctor.alerts.list}?${construirQueryAlertas({ ...queryBase, severity: "critical" })}`,
      ),
      requestBackend(
        `${API_ENDPOINTS.doctor.alerts.list}?${construirQueryAlertas({ ...queryBase, severity: "risk" })}`,
      ),
    ]);

    const extraerCount = async (response: Response): Promise<number> => {
      if (!response.ok) return 0;
      try {
        const raw = (await response.json()) as unknown;
        if (!raw || typeof raw !== "object") return 0;
        const obj = raw as Record<string, unknown>;
        const wrapped = obj.data ?? obj.result ?? obj.payload ?? raw;
        const root = wrapped as Record<string, unknown>;
        const count = Number(root.count);
        return Number.isFinite(count) ? count : 0;
      } catch {
        return 0;
      }
    };

    const [criticas, riesgo] = await Promise.all([
      extraerCount(criticasRes),
      extraerCount(riesgoRes),
    ]);

    return criticas + riesgo;
  },
};

export const RequestsService = {
  obtenerSolicitudes: async (init?: RequestInit): Promise<Response> => {
    return requestBackend(API_ENDPOINTS.requests.list, init);
  },

  aprobarSolicitud: async (
    requestId: number | string,
    doctorNote: string,
  ): Promise<Response> => {
    return requestBackend(API_ENDPOINTS.requests.approve(requestId), {
      method: "POST",
      body: JSON.stringify({ doctor_note: doctorNote }),
    });
  },

  denegarSolicitud: async (
    requestId: number | string,
    doctorNote: string,
  ): Promise<Response> => {
    return requestBackend(API_ENDPOINTS.requests.deny(requestId), {
      method: "POST",
      body: JSON.stringify({ doctor_note: doctorNote }),
    });
  },
};
