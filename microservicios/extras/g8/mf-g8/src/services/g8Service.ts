import {
  G8PreviewResponseDTO,
  G8RequestDTO,
  HistorialItemDTO,
  OperationResponseDTO,
  OperationStatusResponseDTO,
  TestDetalleResponseDTO,
} from '../types/g8.types';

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
  payload: G8RequestDTO,
  token?: string
): Promise<G8PreviewResponseDTO> {
  const host = getHost();

  try {
    const res = await fetch(`${getApiBase()}/api/tests/g8/preview`, {
      method: 'POST',
      headers: getHeaders(token),
      body: JSON.stringify(payload),
    });
    if (res.ok) return await res.json();
  } catch (ignored) {}

  try {
    const res = await fetch(`http://${host}:80/api/g8/preview`, {
      method: 'POST',
      headers: getHeaders(token),
      body: JSON.stringify(payload),
    });
    if (res.ok) return await res.json();
  } catch (ignored) {}

  const fallbackRes = await fetch(`http://${host}:8017/api/g8/preview`, {
    method: 'POST',
    headers: getHeaders(token),
    body: JSON.stringify(payload),
  });

  if (!fallbackRes.ok) {
    const errorBody = await fallbackRes.json().catch(() => ({}));
    throw new Error(
      errorBody.mensaje || errorBody.message || errorBody.error || `Error al calcular previsualización G8 (HTTP ${fallbackRes.status})`
    );
  }

  return fallbackRes.json();
}

export async function encolarEvaluacion(
  payload: G8RequestDTO,
  token?: string,
  operationId?: string
): Promise<OperationResponseDTO> {
  const host = getHost();
  const opId =
    operationId ||
    (typeof crypto !== 'undefined' && crypto.randomUUID ? crypto.randomUUID() : `op-g8-${Date.now()}`);

  try {
    const res = await fetch(`${getApiBase()}/api/tests/g8/enqueue`, {
      method: 'POST',
      headers: getHeaders(token, opId),
      body: JSON.stringify(payload),
    });
    if (res.ok) return await res.json();
  } catch (ignored) {}

  try {
    const res = await fetch(`http://${host}:80/api/g8/enqueue`, {
      method: 'POST',
      headers: getHeaders(token, opId),
      body: JSON.stringify(payload),
    });
    if (res.ok) return await res.json();
  } catch (ignored) {}

  const fallbackRes = await fetch(`http://${host}:8017/api/g8/enqueue`, {
    method: 'POST',
    headers: getHeaders(token, opId),
    body: JSON.stringify(payload),
  });

  if (!fallbackRes.ok) {
    const errorBody = await fallbackRes.json().catch(() => ({}));
    throw new Error(
      errorBody.mensaje || errorBody.message || errorBody.error || `Error al encolar evaluación G8 (HTTP ${fallbackRes.status})`
    );
  }

  return fallbackRes.json();
}

export async function consultarEstadoOperacion(
  operationId: string,
  token?: string
): Promise<OperationStatusResponseDTO> {
  const host = getHost();

  try {
    const res = await fetch(`${getApiBase()}/api/tests/g8/track/${encodeURIComponent(operationId)}`, {
      headers: getHeaders(token),
    });
    if (res.ok) return await res.json();
  } catch (ignored) {}

  try {
    const res = await fetch(`http://${host}:80/api/g8/track/${encodeURIComponent(operationId)}`, {
      headers: getHeaders(token),
    });
    if (res.ok) return await res.json();
  } catch (ignored) {}

  const fallbackRes = await fetch(`http://${host}:8017/api/g8/track/${encodeURIComponent(operationId)}`, {
    headers: getHeaders(token),
  });

  if (!fallbackRes.ok) {
    const errorBody = await fallbackRes.json().catch(() => ({}));
    throw new Error(
      errorBody.mensaje || errorBody.message || errorBody.error || `Error al consultar estado de operación G8 (HTTP ${fallbackRes.status})`
    );
  }

  return fallbackRes.json();
}

export async function obtenerDetalleTest(
  idTest: number,
  token?: string
): Promise<TestDetalleResponseDTO> {
  const host = getHost();

  try {
    const res = await fetch(`${getApiBase()}/api/tests/g8/${idTest}`, {
      headers: getHeaders(token),
    });
    if (res.ok) return await res.json();
  } catch (ignored) {}

  try {
    const res = await fetch(`http://${host}:80/api/g8/${idTest}`, {
      headers: getHeaders(token),
    });
    if (res.ok) return await res.json();
  } catch (ignored) {}

  const fallbackRes = await fetch(`http://${host}:8017/api/g8/${idTest}`, {
    headers: getHeaders(token),
  });

  if (!fallbackRes.ok) {
    const errorBody = await fallbackRes.json().catch(() => ({}));
    throw new Error(
      errorBody.mensaje || errorBody.message || errorBody.error || `Error al obtener detalle del test G8 #${idTest}`
    );
  }

  return fallbackRes.json();
}

export async function obtenerHistorialPaciente(
  idPaciente: string,
  token?: string
): Promise<HistorialItemDTO[]> {
  const host = getHost();

  try {
    const res = await fetch(`${getApiBase()}/api/tests/g8/paciente/${encodeURIComponent(idPaciente)}/historial`, {
      headers: getHeaders(token),
    });
    if (res.ok) return await res.json();
  } catch (ignored) {}

  try {
    const res = await fetch(`http://${host}:80/api/g8/paciente/${encodeURIComponent(idPaciente)}/historial`, {
      headers: getHeaders(token),
    });
    if (res.ok) return await res.json();
  } catch (ignored) {}

  const fallbackRes = await fetch(
    `http://${host}:8017/api/g8/paciente/${encodeURIComponent(idPaciente)}/historial`,
    {
      headers: getHeaders(token),
    }
  );

  if (!fallbackRes.ok) {
    if (fallbackRes.status === 404) return [];
    const errorBody = await fallbackRes.json().catch(() => ({}));
    throw new Error(
      errorBody.mensaje || errorBody.message || errorBody.error || `Error al obtener historial G8 (HTTP ${fallbackRes.status})`
    );
  }

  return fallbackRes.json();
}

export async function obtenerInfoPaciente(
  idPaciente: string,
  token?: string
): Promise<{ tieneHistorial: boolean; totalTests: number }> {
  const host = getHost();

  try {
    const res = await fetch(`${getApiBase()}/api/tests/g8/paciente/${encodeURIComponent(idPaciente)}/info`, {
      headers: getHeaders(token),
    });
    if (res.ok) return await res.json();
  } catch (ignored) {}

  try {
    const res = await fetch(`http://${host}:80/api/g8/paciente/${encodeURIComponent(idPaciente)}/info`, {
      headers: getHeaders(token),
    });
    if (res.ok) return await res.json();
  } catch (ignored) {}

  const fallbackRes = await fetch(
    `http://${host}:8017/api/g8/paciente/${encodeURIComponent(idPaciente)}/info`,
    {
      headers: getHeaders(token),
    }
  );

  if (!fallbackRes.ok) {
    return { tieneHistorial: false, totalTests: 0 };
  }

  return fallbackRes.json();
}
