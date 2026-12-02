import {
  G8PreviewResponseDTO,
  G8RequestDTO,
  HistorialItemDTO,
  OperationResponseDTO,
  OperationStatusResponseDTO,
  TestDetalleResponseDTO,
} from '../types/g8.types';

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
  payload: G8RequestDTO,
  token?: string
): Promise<G8PreviewResponseDTO> {
  return fetchJson<G8PreviewResponseDTO>(
    `${getApiBase()}/api/tests/g8/preview`,
    {
      method: 'POST',
      headers: getHeaders(token),
      body: JSON.stringify(payload),
    },
    'Error al calcular previsualizacion G8'
  );
}

export async function encolarEvaluacion(
  payload: G8RequestDTO,
  token?: string,
  operationId?: string
): Promise<OperationResponseDTO> {
  const opId =
    operationId ||
    (typeof crypto !== 'undefined' && crypto.randomUUID ? crypto.randomUUID() : `op-g8-${Date.now()}`);
  return fetchJson<OperationResponseDTO>(
    `${getApiBase()}/api/tests/g8/enqueue`,
    {
      method: 'POST',
      headers: getHeaders(token, opId),
      body: JSON.stringify(payload),
    },
    'Error al encolar evaluacion G8'
  );
}

export async function consultarEstadoOperacion(
  operationId: string,
  token?: string
): Promise<OperationStatusResponseDTO> {
  return fetchJson<OperationStatusResponseDTO>(
    `${getApiBase()}/api/tests/g8/track/${encodeURIComponent(operationId)}`,
    {
      method: 'GET',
      headers: getHeaders(token),
    },
    'Error al consultar estado de operacion G8'
  );
}

export async function obtenerDetalleTest(
  idTest: number,
  token?: string
): Promise<TestDetalleResponseDTO> {
  return fetchJson<TestDetalleResponseDTO>(
    `${getApiBase()}/api/tests/g8/${idTest}`,
    {
      method: 'GET',
      headers: getHeaders(token),
    },
    'Error al obtener detalle de evaluacion G8'
  );
}

export async function obtenerHistorialPaciente(
  idPaciente: string,
  token?: string
): Promise<HistorialItemDTO[]> {
  if (!idPaciente || idPaciente.trim().length === 0) {
    throw new Error('Identificador de paciente requerido');
  }
  return fetchJson<HistorialItemDTO[]>(
    `${getApiBase()}/api/tests/g8/pacientes/${encodeURIComponent(idPaciente.trim())}/historial`,
    {
      method: 'GET',
      headers: getHeaders(token),
    },
    'Error al obtener historial del paciente'
  );
}

export async function obtenerInfoPaciente(
  idPaciente: string,
  token?: string
): Promise<{ tieneHistorial: boolean; totalTests: number }> {
  if (!idPaciente || idPaciente.trim().length === 0) {
    throw new Error('Identificador de paciente requerido');
  }
  return fetchJson<{ tieneHistorial: boolean; totalTests: number }>(
    `${getApiBase()}/api/tests/g8/pacientes/${encodeURIComponent(idPaciente.trim())}/info`,
    {
      method: 'GET',
      headers: getHeaders(token),
    },
    'Error al obtener informacion del paciente'
  );
}
