import {
  HistorialItem,
  OperationResponse,
  PreviewResponse,
  TestDetalleResponse,
  TestPayload,
  TrackResponse,
} from '../types/mna.types';

const getApiBase = (): string => {
  if (process.env.REACT_APP_API_BASE) return process.env.REACT_APP_API_BASE;
  const host = typeof window !== 'undefined' && window.location?.hostname ? window.location.hostname : 'localhost';
  return `http://${host}:8000`;
};

const API_BASE = getApiBase();

export class MnaApiService {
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
    const res = await fetch(`${API_BASE}/api/tests/mna/preview`, {
      method: 'POST',
      headers: this.getHeaders(token),
      body: JSON.stringify(payload),
    });

    if (!res.ok) {
      const err = await res.json().catch(() => ({ message: 'Error al previsualizar test MNA' }));
      throw new Error(err.message || `Error HTTP ${res.status}`);
    }

    return res.json();
  }

  static async encolarTest(payload: TestPayload, token: string, idempotencyKey?: string): Promise<OperationResponse> {
    const key = idempotencyKey || `idemp-mna-${Date.now()}-${Math.random().toString(36).substring(2, 9)}`;
    const res = await fetch(`${API_BASE}/api/tests/mna/enqueue`, {
      method: 'POST',
      headers: this.getHeaders(token, key),
      body: JSON.stringify(payload),
    });

    if (!res.ok) {
      const err = await res.json().catch(() => ({ message: 'Error al registrar test MNA' }));
      throw new Error(err.message || `Error HTTP ${res.status}`);
    }

    return res.json();
  }

  // Alias para compatibilidad con interfaces clínicas
  static async enviarEvaluacion(payload: TestPayload, token: string, idempotencyKey?: string): Promise<OperationResponse> {
    return this.encolarTest(payload, token, idempotencyKey);
  }

  static async consultarTrack(operationId: string, token: string): Promise<TrackResponse> {
    const res = await fetch(`${API_BASE}/api/tests/mna/track/${operationId}`, {
      method: 'GET',
      headers: this.getHeaders(token),
    });

    if (!res.ok) {
      throw new Error(`Error HTTP ${res.status} al consultar estado de la operacion`);
    }

    return res.json();
  }

  // Alias para compatibilidad
  static async rastrearOperacion(operationId: string, token: string): Promise<TrackResponse> {
    return this.consultarTrack(operationId, token);
  }

  static async obtenerHistorial(idPaciente: string, token: string, page = 1, size = 50): Promise<HistorialItem[]> {
    const res = await fetch(`${API_BASE}/api/tests/mna/pacientes/${idPaciente}/historial?page=${page}&size=${size}`, {
      method: 'GET',
      headers: this.getHeaders(token),
    });

    if (!res.ok) {
      const err = await res.json().catch(() => ({ message: 'Error al consultar historial' }));
      throw new Error(err.message || `Error HTTP ${res.status}`);
    }

    return res.json();
  }

  static async obtenerDetalle(idTest: number, token: string): Promise<TestDetalleResponse> {
    const res = await fetch(`${API_BASE}/api/tests/mna/${idTest}`, {
      method: 'GET',
      headers: this.getHeaders(token),
    });

    if (!res.ok) {
      const err = await res.json().catch(() => ({ message: 'Error al obtener detalle del test' }));
      throw new Error(err.message || `Error HTTP ${res.status}`);
    }

    return res.json();
  }
}
