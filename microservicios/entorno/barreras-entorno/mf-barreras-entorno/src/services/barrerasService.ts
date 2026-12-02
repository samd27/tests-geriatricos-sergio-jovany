import {
  HistorialItem,
  OperationResponse,
  PreviewResponse,
  TestDetalleResponse,
  TestPayload,
  TrackResponse,
} from '../types/barreras.types';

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

export class BarrerasApiService {
  private static getHeaders(token: string, idempotencyKey?: string): HeadersInit {
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
    };
    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }
    if (idempotencyKey) {
      headers['idempotency-key'] = idempotencyKey;
      headers['X-Operation-Id'] = idempotencyKey;
    }
    return headers;
  }

  static async encolarTest(payload: TestPayload, token: string, idempotencyKey?: string): Promise<OperationResponse> {
    const key = idempotencyKey || `idemp-barreras-entorno-${Date.now()}-${Math.random().toString(36).substring(2, 9)}`;
    return fetchJson<OperationResponse>(
      `${getApiBase()}/api/tests/barreras-entorno/enqueue`,
      {
        method: 'POST',
        headers: this.getHeaders(token, key),
        body: JSON.stringify(payload),
      },
      'Error al registrar test Barreras'
    );
  }

  static async consultarTrack(operationId: string, token: string): Promise<TrackResponse> {
    return fetchJson<TrackResponse>(
      `${getApiBase()}/api/tests/barreras-entorno/track/${encodeURIComponent(operationId)}`,
      {
        method: 'GET',
        headers: this.getHeaders(token),
      },
      'Error al rastrear operacion Barreras'
    );
  }

  static async obtenerDetalle(idTest: number, token: string): Promise<TestDetalleResponse> {
    return fetchJson<TestDetalleResponse>(
      `${getApiBase()}/api/tests/barreras-entorno/${idTest}`,
      {
        method: 'GET',
        headers: this.getHeaders(token),
      },
      'Error al obtener detalle de la evaluacion Barreras'
    );
  }

  static async obtenerHistorial(idPaciente: string, token: string, page = 1, size = 50): Promise<HistorialItem[]> {
    if (!idPaciente || idPaciente.trim().length === 0) {
      throw new Error('Identificador de paciente requerido');
    }
    return fetchJson<HistorialItem[]>(
      `${getApiBase()}/api/tests/barreras-entorno/pacientes/${encodeURIComponent(idPaciente.trim())}/historial?page=${page}&size=${size}`,
      {
        method: 'GET',
        headers: this.getHeaders(token),
      },
      'Error al obtener historial del paciente'
    );
  }
}
