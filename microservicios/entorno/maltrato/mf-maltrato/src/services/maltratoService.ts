import {
  HistorialItem,
  OperationResponse,
  PacienteInfo,
  PreviewResponse,
  TestDetalleResponse,
  TestPayload,
  TrackResponse,
} from '../types/maltrato.types';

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

export class MaltratoApiService {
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

  static async previsualizar(payload: TestPayload, token: string): Promise<PreviewResponse> {
    return fetchJson<PreviewResponse>(
      `${getApiBase()}/api/tests/maltrato/preview`,
      {
        method: 'POST',
        headers: this.getHeaders(token),
        body: JSON.stringify(payload),
      },
      'Error al previsualizar test Maltrato'
    );
  }

  static async encolarTest(payload: TestPayload, token: string, idempotencyKey?: string): Promise<OperationResponse> {
    const key = idempotencyKey || `idemp-maltrato-${Date.now()}-${Math.random().toString(36).substring(2, 9)}`;
    return fetchJson<OperationResponse>(
      `${getApiBase()}/api/tests/maltrato/enqueue`,
      {
        method: 'POST',
        headers: this.getHeaders(token, key),
        body: JSON.stringify(payload),
      },
      'Error al registrar test Maltrato'
    );
  }

  static async enviarEvaluacion(payload: TestPayload, token: string, idempotencyKey?: string): Promise<OperationResponse> {
    return this.encolarTest(payload, token, idempotencyKey);
  }

  static async rastrearOperacion(operationId: string, token: string): Promise<TrackResponse> {
    return fetchJson<TrackResponse>(
      `${getApiBase()}/api/tests/maltrato/track/${encodeURIComponent(operationId)}`,
      {
        method: 'GET',
        headers: this.getHeaders(token),
      },
      'Error al rastrear operacion Maltrato'
    );
  }

  static async obtenerDetalle(idTest: number, token: string): Promise<TestDetalleResponse> {
    return fetchJson<TestDetalleResponse>(
      `${getApiBase()}/api/tests/maltrato/${idTest}`,
      {
        method: 'GET',
        headers: this.getHeaders(token),
      },
      'Error al obtener detalle de la evaluacion Maltrato'
    );
  }

  static async obtenerHistorial(idPaciente: string, token: string, page = 1, size = 50): Promise<HistorialItem[]> {
    if (!idPaciente || idPaciente.trim().length === 0) {
      throw new Error('Identificador de paciente requerido');
    }
    return fetchJson<HistorialItem[]>(
      `${getApiBase()}/api/tests/maltrato/pacientes/${encodeURIComponent(idPaciente.trim())}/historial?page=${page}&size=${size}`,
      {
        method: 'GET',
        headers: this.getHeaders(token),
      },
      'Error al obtener historial del paciente'
    );
  }

  static async obtenerInfoPaciente(idPaciente: string, token: string): Promise<PacienteInfo> {
    if (!idPaciente || idPaciente.trim().length === 0) {
      throw new Error('Identificador de paciente requerido');
    }
    return fetchJson<PacienteInfo>(
      `${getApiBase()}/api/tests/maltrato/paciente/${encodeURIComponent(idPaciente.trim())}/info`,
      {
        method: 'GET',
        headers: this.getHeaders(token),
      },
      'Error al obtener informacion del paciente'
    );
  }
}
