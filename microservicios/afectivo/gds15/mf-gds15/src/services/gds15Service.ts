import {
  HistorialItem,
  OperationResponse,
  PacienteInfo,
  PreviewResponse,
  TestDetalleResponse,
  TestPayload,
  TrackResponse,
} from '../types/gds15.types';

const getApiBase = (): string => {
  if (process.env.REACT_APP_API_BASE) return process.env.REACT_APP_API_BASE;
  const host = typeof window !== 'undefined' && window.location?.hostname ? window.location.hostname : 'localhost';
  return `http://${host}:8000`;
};

const API_BASE = getApiBase();

export class Gds15ApiService {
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
    const url = `${API_BASE}/api/tests/gds15/preview`;
    const res = await fetch(url, {
      method: 'POST',
      headers: this.getHeaders(token),
      body: JSON.stringify(payload),
    });

    if (!res.ok) {
      const err = await res.json().catch(() => ({ message: 'Error al previsualizar test GDS-15' }));
      throw new Error(err.message || `Error HTTP ${res.status}`);
    }

    return res.json();
  }

  static async encolarTest(payload: TestPayload, token: string, idempotencyKey?: string): Promise<OperationResponse> {
    const key = idempotencyKey || `idemp-gds15-${Date.now()}-${Math.random().toString(36).substring(2, 9)}`;
    const url = `${API_BASE}/api/tests/gds15/enqueue`;
    const res = await fetch(url, {
      method: 'POST',
      headers: this.getHeaders(token, key),
      body: JSON.stringify(payload),
    });

    if (!res.ok) {
      const err = await res.json().catch(() => ({ message: 'Error al registrar test GDS-15' }));
      throw new Error(err.message || `Error HTTP ${res.status}`);
    }

    return res.json();
  }

  static async enviarEvaluacion(payload: TestPayload, token: string, idempotencyKey?: string): Promise<OperationResponse> {
    return this.encolarTest(payload, token, idempotencyKey);
  }

  static async rastrearOperacion(operationId: string, token: string): Promise<TrackResponse> {
    const url = `${API_BASE}/api/tests/gds15/track/${operationId}`;
    const res = await fetch(url, {
      method: 'GET',
      headers: this.getHeaders(token),
    });

    if (!res.ok) {
      const err = await res.json().catch(() => ({ message: 'Error al rastrear operacion' }));
      throw new Error(err.message || `Error HTTP ${res.status}`);
    }

    return res.json();
  }

  static async obtenerDetalle(idTest: number, token: string): Promise<TestDetalleResponse> {
    const url = `${API_BASE}/api/tests/gds15/${idTest}`;
    const res = await fetch(url, {
      method: 'GET',
      headers: this.getHeaders(token),
    });

    if (!res.ok) {
      const err = await res.json().catch(() => ({ message: 'Error al obtener detalle de la evaluacion' }));
      throw new Error(err.message || `Error HTTP ${res.status}`);
    }

    return res.json();
  }

  static async obtenerHistorial(idPaciente: string, token: string, page = 1, size = 50): Promise<HistorialItem[]> {
    const pacienteSanitizado = (idPaciente && idPaciente.trim().length > 0) ? idPaciente.trim() : 'P-001';
    const url = `${API_BASE}/api/tests/gds15/pacientes/${pacienteSanitizado}/historial?page=${page}&size=${size}`;
    let res = await fetch(url, {
      method: 'GET',
      headers: this.getHeaders(token),
    });

    const host = typeof window !== 'undefined' && window.location?.hostname ? window.location.hostname : 'localhost';
    if (!res.ok) {
      const fallbackUrl = `http://${host}:8007/api/gds15/pacientes/${pacienteSanitizado}/historial?page=${page}&size=${size}`;
      try {
        const fallbackRes = await fetch(fallbackUrl, {
          method: 'GET',
          headers: this.getHeaders(token),
        });
        if (fallbackRes.ok) {
          return fallbackRes.json();
        }
      } catch (ignored) {}
    }

    if (!res.ok) {
      const err = await res.json().catch(() => ({ message: 'Error al obtener historial del paciente' }));
      throw new Error(err.message || `Error HTTP ${res.status}`);
    }

    return res.json();
  }

  static async obtenerInfoPaciente(idPaciente: string, token: string): Promise<PacienteInfo> {
    const url = `${API_BASE}/api/tests/gds15/paciente/${idPaciente}/info`;
    const res = await fetch(url, {
      method: 'GET',
      headers: this.getHeaders(token),
    });

    if (!res.ok) {
      const err = await res.json().catch(() => ({ message: 'Error al obtener informacion del paciente' }));
      throw new Error(err.message || `Error HTTP ${res.status}`);
    }

    return res.json();
  }
}

