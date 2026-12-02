import {
  HistorialItem,
  OperationResponse,
  PreviewResponse,
  RespuestaItem,
  TestDetalleResponse,
  TrackResponse,
} from '../types/diazVeiga.types';

export interface EncolarPayload {
  idPaciente: string;
  fechaCreacion: string;
  edad?: number;
  observaciones?: string;
  respuestas: RespuestaItem[];
}

const getApiBase = (): string => {
  if (typeof window !== 'undefined' && (window as any).__API_BASE__) {
    return (window as any).__API_BASE__;
  }
  if (typeof process !== 'undefined' && (process.env as any)?.REACT_APP_API_BASE) {
    return (process.env as any).REACT_APP_API_BASE;
  }
  return '';
};

async function fetchJson<T>(url: string, init: RequestInit, fallbackMsg: string): Promise<T> {
  const res = await fetch(url, init);
  if (!res.ok) {
    const errBody = await res.json().catch(() => ({} as Record<string, any>));
    throw new Error(
      errBody.mensaje || errBody.message || errBody.detail || errBody.error || `${fallbackMsg} (HTTP ${res.status})`
    );
  }
  return res.json();
}

function getHeaders(token?: string, operationId?: string): HeadersInit {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    Accept: 'application/json',
  };
  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }
  if (operationId) {
    headers['X-Operation-Id'] = operationId;
    headers['idempotency-key'] = operationId;
  }
  return headers;
}

export async function previsualizarEvaluacion(
  payload: EncolarPayload,
  token?: string
): Promise<PreviewResponse> {
  return fetchJson<PreviewResponse>(
    `${getApiBase()}/api/tests/diaz-veiga/preview`,
    {
      method: 'POST',
      headers: getHeaders(token),
      body: JSON.stringify(payload),
    },
    'Error al calcular previsualizacion Díaz-Veiga'
  );
}

export async function encolarEvaluacion(
  payload: EncolarPayload,
  token?: string,
  operationId?: string
): Promise<OperationResponse> {
  const opId =
    operationId ||
    (typeof crypto !== 'undefined' && crypto.randomUUID ? crypto.randomUUID() : `op-diaz-veiga-${Date.now()}`);
  return fetchJson<OperationResponse>(
    `${getApiBase()}/api/tests/diaz-veiga/enqueue`,
    {
      method: 'POST',
      headers: getHeaders(token, opId),
      body: JSON.stringify(payload),
    },
    'Error al encolar evaluacion Díaz-Veiga'
  );
}

export async function rastrearOperacion(
  idOperacion: string,
  token?: string
): Promise<TrackResponse> {
  return fetchJson<TrackResponse>(
    `${getApiBase()}/api/tests/diaz-veiga/track/${encodeURIComponent(idOperacion)}`,
    {
      method: 'GET',
      headers: getHeaders(token),
    },
    'Error al rastrear operacion Díaz-Veiga'
  );
}

export async function obtenerHistorial(
  idPaciente: string,
  token?: string,
  page: number = 1,
  size: number = 50
): Promise<HistorialItem[]> {
  if (!idPaciente || idPaciente.trim().length === 0) {
    throw new Error('Identificador de paciente requerido');
  }
  return fetchJson<HistorialItem[]>(
    `${getApiBase()}/api/tests/diaz-veiga/pacientes/${encodeURIComponent(idPaciente.trim())}/historial?page=${page}&size=${size}`,
    {
      method: 'GET',
      headers: getHeaders(token),
    },
    'Error al obtener historial del paciente'
  );
}

export async function obtenerDetalle(
  idTest: number,
  token?: string
): Promise<TestDetalleResponse> {
  return fetchJson<TestDetalleResponse>(
    `${getApiBase()}/api/tests/diaz-veiga/${idTest}`,
    {
      method: 'GET',
      headers: getHeaders(token),
    },
    'Error al obtener detalle del test Díaz-Veiga'
  );
}
