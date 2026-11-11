import {
  HistorialItem,
  OperationResponse,
  PacienteInfo,
  PreviewResponse,
  RespuestaItem,
  TestDetalleResponse,
  TrackResponse,
} from '../types/norton.types';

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
  const host = getHost();
  const payload = {
    idPaciente,
    fechaCreacion: new Date().toISOString().split('T')[0],
    edad: edad && edad > 0 ? edad : undefined,
    respuestas,
    observaciones: observaciones || null,
  };

  try {
    const res = await fetch(`${getApiBase()}/api/tests/norton/preview`, {
      method: 'POST',
      headers: getHeaders(token),
      body: JSON.stringify(payload),
    });
    if (res.ok) return res.json();
  } catch (ignored) { }

  // Fallback directo al microservicio
  const fallbackRes = await fetch(`http://${host}:8012/api/norton/preview`, {
    method: 'POST',
    headers: getHeaders(token),
    body: JSON.stringify(payload),
  });

  if (!fallbackRes.ok) {
    const errorBody = await fallbackRes.json().catch(() => ({}));
    throw new Error(errorBody.message || errorBody.error || `Error al calcular previsualización (HTTP ${fallbackRes.status})`);
  }

  return fallbackRes.json();
}

export async function encolarEvaluacion(
  idPaciente: string,
  respuestas: RespuestaItem[],
  edad?: number,
  observaciones?: string,
  token?: string,
  operationId?: string
): Promise<OperationResponse> {
  const host = getHost();
  const opId = operationId || (crypto && crypto.randomUUID ? crypto.randomUUID() : `op-${Date.now()}`);
  const payload = {
    idPaciente,
    fechaCreacion: new Date().toISOString().split('T')[0],
    edad: edad && edad > 0 ? edad : undefined,
    respuestas,
    observaciones: observaciones || null,
  };

  try {
    const res = await fetch(`${getApiBase()}/api/tests/norton/enqueue`, {
      method: 'POST',
      headers: getHeaders(token, opId),
      body: JSON.stringify(payload),
    });
    if (res.ok) return res.json();
  } catch (ignored) { }

  // Fallback directo al microservicio
  const fallbackRes = await fetch(`http://${host}:8012/api/norton/enqueue`, {
    method: 'POST',
    headers: getHeaders(token, opId),
    body: JSON.stringify(payload),
  });

  if (!fallbackRes.ok) {
    const errorBody = await fallbackRes.json().catch(() => ({}));
    throw new Error(errorBody.message || errorBody.error || `Error al encolar evaluación (HTTP ${fallbackRes.status})`);
  }

  return fallbackRes.json();
}

export async function rastrearOperacion(operationId: string, token?: string): Promise<TrackResponse> {
  const host = getHost();

  try {
    const res = await fetch(`${getApiBase()}/api/tests/norton/track/${encodeURIComponent(operationId)}`, {
      headers: getHeaders(token),
    });
    if (res.ok) return res.json();
  } catch (ignored) { }

  const fallbackRes = await fetch(`http://${host}:8012/api/norton/track/${encodeURIComponent(operationId)}`, {
    headers: getHeaders(token),
  });

  if (!fallbackRes.ok) {
    throw new Error(`Error al rastrear operación (${fallbackRes.status})`);
  }

  return fallbackRes.json();
}

export async function obtenerDetalleTest(idTest: number, token?: string): Promise<TestDetalleResponse> {
  const host = getHost();

  try {
    const res = await fetch(`${getApiBase()}/api/tests/norton/${idTest}`, {
      headers: getHeaders(token),
    });
    if (res.ok) return res.json();
  } catch (ignored) { }

  const fallbackRes = await fetch(`http://${host}:8012/api/norton/${idTest}`, {
    headers: getHeaders(token),
  });

  if (!fallbackRes.ok) {
    throw new Error(`Error al obtener detalle del test (${fallbackRes.status})`);
  }

  return fallbackRes.json();
}

export async function obtenerHistorialPaciente(
  idPaciente: string,
  page = 1,
  size = 50,
  token?: string
): Promise<HistorialItem[]> {
  const host = getHost();
  const query = `page=${page}&size=${size}`;

  try {
    const res = await fetch(`${getApiBase()}/api/tests/norton/pacientes/${encodeURIComponent(idPaciente)}/historial?${query}`, {
      headers: getHeaders(token),
    });
    if (res.ok) return res.json();
  } catch (ignored) { }

  const fallbackRes = await fetch(
    `http://${host}:8012/api/norton/pacientes/${encodeURIComponent(idPaciente)}/historial?${query}`,
    {
      headers: getHeaders(token),
    }
  );

  if (!fallbackRes.ok) {
    throw new Error(`Error al obtener historial del paciente (${fallbackRes.status})`);
  }

  return fallbackRes.json();
}

export async function obtenerInfoPaciente(idPaciente: string, token?: string): Promise<PacienteInfo> {
  const host = getHost();

  try {
    const res = await fetch(`${getApiBase()}/api/tests/norton/paciente/${encodeURIComponent(idPaciente)}/info`, {
      headers: getHeaders(token),
    });
    if (res.ok) return res.json();
  } catch (ignored) { }

  const fallbackRes = await fetch(
    `http://${host}:8012/api/norton/paciente/${encodeURIComponent(idPaciente)}/info`,
    {
      headers: getHeaders(token),
    }
  );

  if (!fallbackRes.ok) {
    throw new Error(`Error al obtener información del paciente (${fallbackRes.status})`);
  }

  return fallbackRes.json();
}

