import { OperationResponse, PreviewResponse, TestPayload, TrackResponse } from '../types/barreras.types';

const getApiBase = (): string => {
  if (process.env.REACT_APP_API_BASE) return process.env.REACT_APP_API_BASE;
  const host = typeof window !== 'undefined' && window.location?.hostname ? window.location.hostname : 'localhost';
  return `http://${host}:8000`;
};

const API_BASE = getApiBase();

export class BarrerasApiService {
  private static getHeaders(token: string, idempotencyKey?: string): HeadersInit {
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    };
    if (idempotencyKey) {
      headers['idempotency-key'] = idempotencyKey;
    }
    return headers;
  }


  static async encolarTest(payload: TestPayload, token: string, idempotencyKey: string): Promise<OperationResponse> {
    const res = await fetch(`${API_BASE}/api/tests/barreras-entorno/enqueue`, {
      method: 'POST',
      headers: this.getHeaders(token, idempotencyKey),
      body: JSON.stringify(payload),
    });

    if (!res.ok) {
      const err = await res.json().catch(() => ({ message: 'Error al guardar test' }));
      throw new Error(err.message || `Error HTTP ${res.status}`);
    }

    return res.json();
  }

  static async consultarTrack(operationId: string, token: string): Promise<TrackResponse> {
    const res = await fetch(`${API_BASE}/api/tests/barreras-entorno/track/${operationId}`, {
      method: 'GET',
      headers: this.getHeaders(token),
    });

    if (!res.ok) {
      throw new Error(`Error HTTP ${res.status} al consultar estado`);
    }

    return res.json();
  }

  static async obtenerHistorial(idPaciente: string, token: string, page = 1, size = 50): Promise<import('../types/barreras.types').HistorialItem[]> {
    const res = await fetch(`${API_BASE}/api/tests/barreras-entorno/pacientes/${idPaciente}/historial?page=${page}&size=${size}`, {
      method: 'GET',
      headers: this.getHeaders(token),
    });

    if (!res.ok) {
      const err = await res.json().catch(() => ({ message: 'Error al consultar historial' }));
      throw new Error(err.message || `Error HTTP ${res.status} al consultar historial`);
    }

    return res.json();
  }

  static async obtenerDetalle(idTest: number, token: string): Promise<import('../types/barreras.types').TestDetalleResponse> {
    const res = await fetch(`${API_BASE}/api/tests/barreras-entorno/${idTest}`, {
      method: 'GET',
      headers: this.getHeaders(token),
    });

    if (!res.ok) {
      const err = await res.json().catch(() => ({ message: 'Error al obtener detalle del test' }));
      throw new Error(err.message || `Error HTTP ${res.status} al obtener detalle`);
    }

    return res.json();
  }
}
