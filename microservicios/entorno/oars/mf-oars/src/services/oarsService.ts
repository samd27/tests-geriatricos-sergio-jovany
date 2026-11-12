import {
  HistorialItem,
  OperationResponse,
  PreviewResponse,
  RespuestaItem,
  TestDetalleResponse,
  TrackResponse,
} from '../types/oars.types';

export interface EncolarPayload {
  idPaciente: string;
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

  // 1. Intento por Gateway (/api/tests/oars/preview)
  try {
    const res = await fetch(`${getApiBase()}/api/tests/oars/preview`, {
      method: 'POST',
      headers: getHeaders(token),
      body: JSON.stringify(payload),
    });
    if (res.ok) return await res.json();
  } catch (ignored) {}

  // 2. Intento por Reverse Proxy Nginx en puerto 80 (/api/oars/preview)
  try {
    const res = await fetch(`http://${host}:80/api/oars/preview`, {
      method: 'POST',
      headers: getHeaders(token),
      body: JSON.stringify(payload),
    });
    if (res.ok) return await res.json();
  } catch (ignored) {}

  // 3. Fallback directo al microservicio ms-oars (puerto 8014)
  const fallbackRes = await fetch(`http://${host}:8014/api/oars/preview`, {
    method: 'POST',
    headers: getHeaders(token),
    body: JSON.stringify(payload),
  });

  if (!fallbackRes.ok) {
    const errorBody = await fallbackRes.json().catch(() => ({}));
    throw new Error(
      errorBody.message || errorBody.error || `Error al calcular previsualización OARS (HTTP ${fallbackRes.status})`
    );
  }

  return fallbackRes.json();
}

export async function encolarEvaluacion(
  payload: EncolarPayload,
  token?: string,
  operationId?: string
): Promise<OperationResponse> {
  const host = getHost();
  const opId =
    operationId ||
    (typeof crypto !== 'undefined' && crypto.randomUUID ? crypto.randomUUID() : `op-oars-${Date.now()}`);

  // 1. Intento por Gateway (/api/tests/oars/enqueue)
  try {
    const res = await fetch(`${getApiBase()}/api/tests/oars/enqueue`, {
      method: 'POST',
      headers: getHeaders(token, opId),
      body: JSON.stringify(payload),
    });
    if (res.ok) return await res.json();
  } catch (ignored) {}

  // 2. Intento por Reverse Proxy Nginx en puerto 80 (/api/oars/enqueue)
  try {
    const res = await fetch(`http://${host}:80/api/oars/enqueue`, {
      method: 'POST',
      headers: getHeaders(token, opId),
      body: JSON.stringify(payload),
    });
    if (res.ok) return await res.json();
  } catch (ignored) {}

  // 3. Fallback directo al microservicio ms-oars (puerto 8014)
  const fallbackRes = await fetch(`http://${host}:8014/api/oars/enqueue`, {
    method: 'POST',
    headers: getHeaders(token, opId),
    body: JSON.stringify(payload),
  });

  if (!fallbackRes.ok) {
    const errorBody = await fallbackRes.json().catch(() => ({}));
    throw new Error(
      errorBody.message || errorBody.error || `Error al encolar evaluación OARS (HTTP ${fallbackRes.status})`
    );
  }

  return fallbackRes.json();
}

export async function rastrearOperacion(
  idOperacion: string,
  token?: string
): Promise<TrackResponse> {
  const host = getHost();

  // 1. Gateway
  try {
    const res = await fetch(`${getApiBase()}/api/tests/oars/track/${encodeURIComponent(idOperacion)}`, {
      headers: getHeaders(token),
    });
    if (res.ok) return await res.json();
  } catch (ignored) {}

  // 2. Nginx
  try {
    const res = await fetch(`http://${host}:80/api/oars/track/${encodeURIComponent(idOperacion)}`, {
      headers: getHeaders(token),
    });
    if (res.ok) return await res.json();
  } catch (ignored) {}

  // 3. Fallback directo
  const fallbackRes = await fetch(`http://${host}:8014/api/oars/track/${encodeURIComponent(idOperacion)}`, {
    headers: getHeaders(token),
  });

  if (!fallbackRes.ok) {
    throw new Error(`Error al rastrear operación OARS ${idOperacion} (HTTP ${fallbackRes.status})`);
  }

  return fallbackRes.json();
}

export async function obtenerHistorial(
  idPaciente: string,
  token?: string,
  page: number = 1,
  size: number = 50
): Promise<HistorialItem[]> {
  const host = getHost();

  // 1. Gateway
  try {
    const res = await fetch(
      `${getApiBase()}/api/tests/oars/pacientes/${encodeURIComponent(idPaciente)}/historial?page=${page}&size=${size}`,
      { headers: getHeaders(token) }
    );
    if (res.ok) return await res.json();
  } catch (ignored) {}

  // 2. Nginx
  try {
    const res = await fetch(
      `http://${host}:80/api/oars/paciente/${encodeURIComponent(idPaciente)}/historial?page=${page}&size=${size}`,
      { headers: getHeaders(token) }
    );
    if (res.ok) return await res.json();
  } catch (ignored) {}

  // 3. Fallback directo
  const fallbackRes = await fetch(
    `http://${host}:8014/api/oars/paciente/${encodeURIComponent(idPaciente)}/historial?page=${page}&size=${size}`,
    { headers: getHeaders(token) }
  );

  if (!fallbackRes.ok) {
    throw new Error(`Error al consultar historial del paciente ${idPaciente} (HTTP ${fallbackRes.status})`);
  }

  return fallbackRes.json();
}

export async function obtenerDetalle(
  idTest: number,
  token?: string
): Promise<TestDetalleResponse> {
  const host = getHost();

  // 1. Gateway
  try {
    const res = await fetch(`${getApiBase()}/api/tests/oars/${idTest}`, {
      headers: getHeaders(token),
    });
    if (res.ok) return await res.json();
  } catch (ignored) {}

  // 2. Nginx
  try {
    const res = await fetch(`http://${host}:80/api/oars/${idTest}`, {
      headers: getHeaders(token),
    });
    if (res.ok) return await res.json();
  } catch (ignored) {}

  // 3. Fallback directo
  const fallbackRes = await fetch(`http://${host}:8014/api/oars/${idTest}`, {
    headers: getHeaders(token),
  });

  if (!fallbackRes.ok) {
    throw new Error(`No se pudo obtener el detalle del test OARS ${idTest} (HTTP ${fallbackRes.status})`);
  }

  return fallbackRes.json();
}

export async function obtenerInfoPaciente(
  idPaciente: string,
  token?: string
): Promise<{ uidPaciente: string; idPacienteLocal: number; tieneHistorial: boolean; totalTests: number }> {
  const host = getHost();

  // 1. Gateway
  try {
    const res = await fetch(`${getApiBase()}/api/tests/oars/paciente/${encodeURIComponent(idPaciente)}/info`, {
      headers: getHeaders(token),
    });
    if (res.ok) return await res.json();
  } catch (ignored) {}

  // 2. Nginx
  try {
    const res = await fetch(`http://${host}:80/api/oars/paciente/${encodeURIComponent(idPaciente)}/info`, {
      headers: getHeaders(token),
    });
    if (res.ok) return await res.json();
  } catch (ignored) {}

  // 3. Fallback directo
  const fallbackRes = await fetch(`http://${host}:8014/api/oars/paciente/${encodeURIComponent(idPaciente)}/info`, {
    headers: getHeaders(token),
  });

  if (!fallbackRes.ok) {
    throw new Error(`Error al consultar metadatos del paciente ${idPaciente} (HTTP ${fallbackRes.status})`);
  }

  return fallbackRes.json();
}

