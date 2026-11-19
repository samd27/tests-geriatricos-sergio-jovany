import {
  AafpPreviewResponseDTO,
  AafpRequestDTO,
  HistorialItemDTO,
  OperationResponseDTO,
  OperationStatusResponseDTO,
  TestDetalleResponseDTO,
} from '../types/aafp.types';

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
  payload: AafpRequestDTO,
  token?: string
): Promise<AafpPreviewResponseDTO> {
  const host = getHost();

  try {
    const res = await fetch(`${getApiBase()}/api/tests/aafp/preview`, {
      method: 'POST',
      headers: getHeaders(token),
      body: JSON.stringify(payload),
    });
    if (res.ok) return await res.json();
  } catch (ignored) {}

  try {
    const res = await fetch(`http://${host}:80/api/aafp/preview`, {
      method: 'POST',
      headers: getHeaders(token),
      body: JSON.stringify(payload),
    });
    if (res.ok) return await res.json();
  } catch (ignored) {}

  const fallbackRes = await fetch(`http://${host}:8016/api/aafp/preview`, {
    method: 'POST',
    headers: getHeaders(token),
    body: JSON.stringify(payload),
  });

  if (!fallbackRes.ok) {
    const errorBody = await fallbackRes.json().catch(() => ({}));
    throw new Error(
      errorBody.mensaje || errorBody.message || errorBody.error || `Error al calcular previsualización AAFP (HTTP ${fallbackRes.status})`
    );
  }

  return fallbackRes.json();
}

export async function encolarEvaluacion(
  payload: AafpRequestDTO,
  token?: string,
  operationId?: string
): Promise<OperationResponseDTO> {
  const host = getHost();
  const opId =
    operationId ||
    (typeof crypto !== 'undefined' && crypto.randomUUID ? crypto.randomUUID() : `op-aafp-${Date.now()}`);

  try {
    const res = await fetch(`${getApiBase()}/api/tests/aafp/enqueue`, {
      method: 'POST',
      headers: getHeaders(token, opId),
      body: JSON.stringify(payload),
    });
    if (res.ok) return await res.json();
  } catch (ignored) {}

  try {
    const res = await fetch(`http://${host}:80/api/aafp/enqueue`, {
      method: 'POST',
      headers: getHeaders(token, opId),
      body: JSON.stringify(payload),
    });
    if (res.ok) return await res.json();
  } catch (ignored) {}

  const fallbackRes = await fetch(`http://${host}:8016/api/aafp/enqueue`, {
    method: 'POST',
    headers: getHeaders(token, opId),
    body: JSON.stringify(payload),
  });

  if (!fallbackRes.ok) {
    const errorBody = await fallbackRes.json().catch(() => ({}));
    throw new Error(
      errorBody.mensaje || errorBody.message || errorBody.error || `Error al encolar evaluación AAFP (HTTP ${fallbackRes.status})`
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
    const res = await fetch(`${getApiBase()}/api/tests/aafp/track/${encodeURIComponent(operationId)}`, {
      headers: getHeaders(token),
    });
    if (res.ok) return await res.json();
  } catch (ignored) {}

  try {
    const res = await fetch(`http://${host}:80/api/aafp/track/${encodeURIComponent(operationId)}`, {
      headers: getHeaders(token),
    });
    if (res.ok) return await res.json();
  } catch (ignored) {}

  const fallbackRes = await fetch(`http://${host}:8016/api/aafp/track/${encodeURIComponent(operationId)}`, {
    headers: getHeaders(token),
  });

  if (!fallbackRes.ok) {
    const errorBody = await fallbackRes.json().catch(() => ({}));
    throw new Error(
      errorBody.mensaje || errorBody.message || errorBody.error || `Error al consultar estado de operación AAFP (HTTP ${fallbackRes.status})`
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
    const res = await fetch(`${getApiBase()}/api/tests/aafp/${idTest}`, {
      headers: getHeaders(token),
    });
    if (res.ok) return await res.json();
  } catch (ignored) {}

  try {
    const res = await fetch(`http://${host}:80/api/aafp/${idTest}`, {
      headers: getHeaders(token),
    });
    if (res.ok) return await res.json();
  } catch (ignored) {}

  const fallbackRes = await fetch(`http://${host}:8016/api/aafp/${idTest}`, {
    headers: getHeaders(token),
  });

  if (!fallbackRes.ok) {
    const errorBody = await fallbackRes.json().catch(() => ({}));
    throw new Error(
      errorBody.mensaje || errorBody.message || errorBody.error || `Error al obtener detalle del test AAFP #${idTest}`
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
    const res = await fetch(`${getApiBase()}/api/tests/aafp/paciente/${encodeURIComponent(idPaciente)}/historial`, {
      headers: getHeaders(token),
    });
    if (res.ok) return await res.json();
  } catch (ignored) {}

  try {
    const res = await fetch(`http://${host}:80/api/aafp/paciente/${encodeURIComponent(idPaciente)}/historial`, {
      headers: getHeaders(token),
    });
    if (res.ok) return await res.json();
  } catch (ignored) {}

  const fallbackRes = await fetch(
    `http://${host}:8016/api/aafp/paciente/${encodeURIComponent(idPaciente)}/historial`,
    {
      headers: getHeaders(token),
    }
  );

  if (!fallbackRes.ok) {
    if (fallbackRes.status === 404) return [];
    const errorBody = await fallbackRes.json().catch(() => ({}));
    throw new Error(
      errorBody.mensaje || errorBody.message || errorBody.error || `Error al obtener historial AAFP (HTTP ${fallbackRes.status})`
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
    const res = await fetch(`${getApiBase()}/api/tests/aafp/paciente/${encodeURIComponent(idPaciente)}/info`, {
      headers: getHeaders(token),
    });
    if (res.ok) return await res.json();
  } catch (ignored) {}

  try {
    const res = await fetch(`http://${host}:80/api/aafp/paciente/${encodeURIComponent(idPaciente)}/info`, {
      headers: getHeaders(token),
    });
    if (res.ok) return await res.json();
  } catch (ignored) {}

  const fallbackRes = await fetch(
    `http://${host}:8016/api/aafp/paciente/${encodeURIComponent(idPaciente)}/info`,
    {
      headers: getHeaders(token),
    }
  );

  if (!fallbackRes.ok) {
    return { tieneHistorial: false, totalTests: 0 };
  }

  return fallbackRes.json();
}
