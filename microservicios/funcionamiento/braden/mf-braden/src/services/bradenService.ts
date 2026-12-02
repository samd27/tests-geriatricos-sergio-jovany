import {
  HistorialItem,
  OperationResponse,
  PacienteInfo,
  PreviewResponse,
  RespuestaItem,
  TestDetalleResponse,
  TrackResponse,
} from '../types/braden.types';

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
  idPaciente: string,
  respuestas: RespuestaItem[],
  edad?: number,
  observaciones?: string,
  token?: string
): Promise<PreviewResponse> {
  const payload = {
    idPaciente,
    fechaCreacion: new Date().toISOString().split('T')[0],
    edad: edad && edad > 0 ? edad : undefined,
    respuestas,
    observaciones: observaciones || null,
  };
  return fetchJson<PreviewResponse>(
    `${getApiBase()}/api/tests/braden/preview`,
    {
      method: 'POST',
      headers: getHeaders(token),
      body: JSON.stringify(payload),
    },
    'Error al calcular previsualizacion Braden'
  );
}

export async function encolarEvaluacion(
  idPaciente: string,
  respuestas: RespuestaItem[],
  edad?: number,
  observaciones?: string,
  token?: string,
  operationId?: string
): Promise<OperationResponse> {
  const opId = operationId || (typeof crypto !== 'undefined' && crypto.randomUUID ? crypto.randomUUID() : `op-braden-${Date.now()}`);
  const payload = {
    idPaciente,
    fechaCreacion: new Date().toISOString().split('T')[0],
    edad: edad && edad > 0 ? edad : undefined,
    respuestas,
    observaciones: observaciones || null,
  };
  return fetchJson<OperationResponse>(
    `${getApiBase()}/api/tests/braden/enqueue`,
    {
      method: 'POST',
      headers: getHeaders(token, opId),
      body: JSON.stringify(payload),
    },
    'Error al encolar evaluacion de Braden'
  );
}

export async function rastrearOperacion(operationId: string, token?: string): Promise<TrackResponse> {
  return fetchJson<TrackResponse>(
    `${getApiBase()}/api/tests/braden/track/${encodeURIComponent(operationId)}`,
    {
      method: 'GET',
      headers: getHeaders(token),
    },
    'Error al rastrear operacion Braden'
  );
}

export async function obtenerDetalleTest(idTest: number, token?: string): Promise<TestDetalleResponse> {
  return fetchJson<TestDetalleResponse>(
    `${getApiBase()}/api/tests/braden/${idTest}`,
    {
      method: 'GET',
      headers: getHeaders(token),
    },
    'No se pudo obtener el detalle del test Braden'
  );
}

export async function obtenerHistorialPaciente(
  idPaciente: string,
  page: number = 1,
  size: number = 20,
  token?: string
): Promise<HistorialItem[]> {
  if (!idPaciente || idPaciente.trim().length === 0) {
    throw new Error('Identificador de paciente requerido');
  }
  return fetchJson<HistorialItem[]>(
    `${getApiBase()}/api/tests/braden/pacientes/${encodeURIComponent(idPaciente.trim())}/historial?page=${page}&size=${size}`,
    {
      method: 'GET',
      headers: getHeaders(token),
    },
    'Error al consultar historial del paciente'
  );
}

export async function obtenerInfoPaciente(idPaciente: string, token?: string): Promise<PacienteInfo> {
  if (!idPaciente || idPaciente.trim().length === 0) {
    throw new Error('Identificador de paciente requerido');
  }
  return fetchJson<PacienteInfo>(
    `${getApiBase()}/api/tests/braden/pacientes/${encodeURIComponent(idPaciente.trim())}/info`,
    {
      method: 'GET',
      headers: getHeaders(token),
    },
    'Error al consultar metadatos del paciente'
  );
}
