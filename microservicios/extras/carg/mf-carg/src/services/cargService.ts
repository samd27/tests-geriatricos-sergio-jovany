import {
  HistorialItem,
  OperationResponse,
  PreviewResponse,
  RespuestaItem,
  TestDetalleResponse,
  TrackResponse,
} from '../types/carg.types';

export interface EncolarPayload {
  idPaciente: string;
  idGeriatra?: string;
  fechaCreacion: string;
  edad?: number;
  observaciones?: string;
  respuestas: RespuestaItem[];
}

const getHost = (): string => {
  if (typeof window !== 'undefined' && window.location?.hostname) {
    return window.location.hostname;
  }
  return 'localhost';
};

const getApiBase = (): string => {
  if (typeof process !== 'undefined' && (process.env as any)?.REACT_APP_API_BASE) {
    return (process.env as any).REACT_APP_API_BASE;
  }
  if (typeof window !== 'undefined' && (window.location.port === '' || window.location.port === '80' || window.location.port === '8080')) {
    return '';
  }
  return `http://${getHost()}:8000`;
};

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
  const host = getHost();

  // 1. Intento por Gateway (/api/tests/carg/preview)
  try {
    const res = await fetch(`${getApiBase()}/api/tests/carg/preview`, {
      method: 'POST',
      headers: getHeaders(token),
      body: JSON.stringify(payload),
    });
    if (res.ok) return await res.json();
  } catch (_) {}

  // 2. Intento por Microservicio directo (:8018)
  try {
    const res = await fetch(`http://${host}:8018/api/carg/preview`, {
      method: 'POST',
      headers: getHeaders(token),
      body: JSON.stringify(payload),
    });
    if (res.ok) return await res.json();
  } catch (_) {}

  // 3. Intento por Proxy inverso (/api/carg/preview)
  const res = await fetch(`/api/carg/preview`, {
    method: 'POST',
    headers: getHeaders(token),
    body: JSON.stringify(payload),
  });
  if (!res.ok) {
    const errorText = await res.text();
    throw new Error(`Error en previsualización (${res.status}): ${errorText}`);
  }
  return await res.json();
}

export async function encolarEvaluacion(
  payload: EncolarPayload,
  token?: string,
  operationId?: string
): Promise<OperationResponse> {
  const opId = operationId || crypto.randomUUID();
  const host = getHost();

  // 1. Intento por Gateway
  try {
    const res = await fetch(`${getApiBase()}/api/tests/carg/enqueue`, {
      method: 'POST',
      headers: getHeaders(token, opId),
      body: JSON.stringify(payload),
    });
    if (res.ok) return await res.json();
  } catch (_) {}

  // 2. Intento directo (:8018)
  try {
    const res = await fetch(`http://${host}:8018/api/carg/enqueue`, {
      method: 'POST',
      headers: getHeaders(token, opId),
      body: JSON.stringify(payload),
    });
    if (res.ok) return await res.json();
  } catch (_) {}

  // 3. Intento por Proxy inverso
  const res = await fetch(`/api/carg/enqueue`, {
    method: 'POST',
    headers: getHeaders(token, opId),
    body: JSON.stringify(payload),
  });
  if (!res.ok) {
    const errorText = await res.text();
    throw new Error(`Error al encolar evaluación (${res.status}): ${errorText}`);
  }
  return await res.json();
}

export async function rastrearOperacion(
  operationId: string,
  token?: string
): Promise<TrackResponse> {
  const host = getHost();

  // 1. Intento por Gateway
  try {
    const res = await fetch(`${getApiBase()}/api/tests/carg/track/${operationId}`, {
      headers: getHeaders(token),
    });
    if (res.ok) return await res.json();
  } catch (_) {}

  // 2. Intento directo (:8018)
  try {
    const res = await fetch(`http://${host}:8018/api/carg/track/${operationId}`, {
      headers: getHeaders(token),
    });
    if (res.ok) return await res.json();
  } catch (_) {}

  // 3. Intento por Proxy inverso
  const res = await fetch(`/api/carg/track/${operationId}`, {
    headers: getHeaders(token),
  });
  if (!res.ok) {
    throw new Error(`Error consultando estado de operación: ${res.status}`);
  }
  return await res.json();
}

export async function obtenerHistorial(
  idPaciente: string,
  token?: string,
  page: number = 1,
  size: number = 50
): Promise<HistorialItem[]> {
  const host = getHost();
  const query = `?page=${page}&size=${size}`;

  // 1. Intento por Gateway
  try {
    const res = await fetch(`${getApiBase()}/api/tests/carg/paciente/${idPaciente}/historial${query}`, {
      headers: getHeaders(token),
    });
    if (res.ok) return await res.json();
  } catch (_) {}

  // 2. Intento directo (:8018)
  try {
    const res = await fetch(`http://${host}:8018/api/carg/paciente/${idPaciente}/historial${query}`, {
      headers: getHeaders(token),
    });
    if (res.ok) return await res.json();
  } catch (_) {}

  // 3. Intento por Proxy inverso
  const res = await fetch(`/api/carg/paciente/${idPaciente}/historial${query}`, {
    headers: getHeaders(token),
  });
  if (!res.ok) {
    throw new Error(`Error obteniendo historial (${res.status})`);
  }
  return await res.json();
}

export async function obtenerDetalle(
  idTest: number,
  token?: string
): Promise<TestDetalleResponse> {
  const host = getHost();

  // 1. Intento por Gateway
  try {
    const res = await fetch(`${getApiBase()}/api/tests/carg/${idTest}`, {
      headers: getHeaders(token),
    });
    if (res.ok) return await res.json();
  } catch (_) {}

  // 2. Intento directo (:8018)
  try {
    const res = await fetch(`http://${host}:8018/api/carg/${idTest}`, {
      headers: getHeaders(token),
    });
    if (res.ok) return await res.json();
  } catch (_) {}

  // 3. Intento por Proxy inverso
  const res = await fetch(`/api/carg/${idTest}`, {
    headers: getHeaders(token),
  });
  if (!res.ok) {
    throw new Error(`Error obteniendo detalle del test (${res.status})`);
  }
  return await res.json();
}
