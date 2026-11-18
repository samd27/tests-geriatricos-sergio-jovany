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

  try {
    const res = await fetch(`${getApiBase()}/api/tests/diaz-veiga/preview`, {
      method: 'POST',
      headers: getHeaders(token),
      body: JSON.stringify(payload),
    });
    if (res.ok) return await res.json();
  } catch (ignored) {}

  try {
    const res = await fetch(`http://${host}:80/api/diaz-veiga/preview`, {
      method: 'POST',
      headers: getHeaders(token),
      body: JSON.stringify(payload),
    });
    if (res.ok) return await res.json();
  } catch (ignored) {}

  const fallbackRes = await fetch(`http://${host}:8015/api/diaz-veiga/preview`, {
    method: 'POST',
    headers: getHeaders(token),
    body: JSON.stringify(payload),
  });

  if (!fallbackRes.ok) {
    const errorBody = await fallbackRes.json().catch(() => ({}));
    throw new Error(
      errorBody.mensaje || errorBody.message || errorBody.error || `Error al calcular previsualización Díaz-Veiga (HTTP ${fallbackRes.status})`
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
    (typeof crypto !== 'undefined' && crypto.randomUUID ? crypto.randomUUID() : `op-dv-${Date.now()}`);

  try {
    const res = await fetch(`${getApiBase()}/api/tests/diaz-veiga/enqueue`, {
      method: 'POST',
      headers: getHeaders(token, opId),
      body: JSON.stringify(payload),
    });
    if (res.ok) return await res.json();
  } catch (ignored) {}

  try {
    const res = await fetch(`http://${host}:80/api/diaz-veiga/enqueue`, {
      method: 'POST',
      headers: getHeaders(token, opId),
      body: JSON.stringify(payload),
    });
    if (res.ok) return await res.json();
  } catch (ignored) {}

  const fallbackRes = await fetch(`http://${host}:8015/api/diaz-veiga/enqueue`, {
    method: 'POST',
    headers: getHeaders(token, opId),
    body: JSON.stringify(payload),
  });

  if (!fallbackRes.ok) {
    const errorBody = await fallbackRes.json().catch(() => ({}));
    throw new Error(
      errorBody.mensaje || errorBody.message || errorBody.error || `Error al encolar evaluación Díaz-Veiga (HTTP ${fallbackRes.status})`
    );
  }

  return fallbackRes.json();
}

export async function rastrearOperacion(
  idOperacion: string,
  token?: string
): Promise<TrackResponse> {
  const host = getHost();

  try {
    const res = await fetch(`${getApiBase()}/api/tests/diaz-veiga/track/${encodeURIComponent(idOperacion)}`, {
      headers: getHeaders(token),
    });
    if (res.ok) return await res.json();
  } catch (ignored) {}

  try {
    const res = await fetch(`http://${host}:80/api/diaz-veiga/track/${encodeURIComponent(idOperacion)}`, {
      headers: getHeaders(token),
    });
    if (res.ok) return await res.json();
  } catch (ignored) {}

  const fallbackRes = await fetch(`http://${host}:8015/api/diaz-veiga/track/${encodeURIComponent(idOperacion)}`, {
    headers: getHeaders(token),
  });

  if (!fallbackRes.ok) {
    throw new Error(`Error al rastrear operación Díaz-Veiga ${idOperacion} (HTTP ${fallbackRes.status})`);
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

  try {
    const res = await fetch(
      `${getApiBase()}/api/tests/diaz-veiga/paciente/${encodeURIComponent(idPaciente)}/historial?page=${page}&size=${size}`,
      { headers: getHeaders(token) }
    );
    if (res.ok) return await res.json();
  } catch (ignored) {}

  try {
    const res = await fetch(
      `http://${host}:80/api/diaz-veiga/paciente/${encodeURIComponent(idPaciente)}/historial?page=${page}&size=${size}`,
      { headers: getHeaders(token) }
    );
    if (res.ok) return await res.json();
  } catch (ignored) {}

  const fallbackRes = await fetch(
    `http://${host}:8015/api/diaz-veiga/paciente/${encodeURIComponent(idPaciente)}/historial?page=${page}&size=${size}`,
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

  try {
    const res = await fetch(`${getApiBase()}/api/tests/diaz-veiga/${idTest}`, {
      headers: getHeaders(token),
    });
    if (res.ok) return await res.json();
  } catch (ignored) {}

  try {
    const res = await fetch(`http://${host}:80/api/diaz-veiga/${idTest}`, {
      headers: getHeaders(token),
    });
    if (res.ok) return await res.json();
  } catch (ignored) {}

  const fallbackRes = await fetch(`http://${host}:8015/api/diaz-veiga/${idTest}`, {
    headers: getHeaders(token),
  });

  if (!fallbackRes.ok) {
    throw new Error(`No se pudo obtener el detalle del test Díaz-Veiga ${idTest} (HTTP ${fallbackRes.status})`);
  }

  return fallbackRes.json();
}

