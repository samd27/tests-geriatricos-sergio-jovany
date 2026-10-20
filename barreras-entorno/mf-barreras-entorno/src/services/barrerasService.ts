import { OperationResponse, PreviewResponse, TestPayload, TrackResponse } from '../types/barreras.types';

const API_BASE = process.env.REACT_APP_API_BASE || 'http://localhost:8000';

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

  static async obtenerPreview(payload: TestPayload, token: string): Promise<PreviewResponse> {
    const res = await fetch(`${API_BASE}/api/tests/barreras-entorno/preview`, {
      method: 'POST',
      headers: this.getHeaders(token),
      body: JSON.stringify(payload),
    });

    if (!res.ok) {
      const err = await res.json().catch(() => ({ message: 'Error al obtener preview' }));
      throw new Error(err.message || `Error HTTP ${res.status}`);
    }

    return res.json();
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
}
