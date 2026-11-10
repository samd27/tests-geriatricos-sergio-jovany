import {
  HistorialItem,
  OperationResponse,
  PacienteInfo,
  PreviewResponse,
  TestDetalleResponse,
  TestPayload,
  TrackResponse,
} from '../types/maltrato.types';

const getHost = (): string => {
  return typeof window !== 'undefined' && window.location?.hostname ? window.location.hostname : 'localhost';
};

const getApiBase = (): string => {
  if (process.env.REACT_APP_API_BASE) return process.env.REACT_APP_API_BASE;
  return `http://${getHost()}:8000`;
};

const API_BASE = getApiBase();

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
    const host = getHost();
    const url = `${API_BASE}/api/tests/maltrato/preview`;
    let res: Response;
    try {
      res = await fetch(url, {
        method: 'POST',
        headers: this.getHeaders(token),
        body: JSON.stringify(payload),
      });
      if (!res.ok) {
        const fallbackRes = await fetch(`http://${host}:8011/api/maltrato/preview`, {
          method: 'POST',
          headers: this.getHeaders(token),
          body: JSON.stringify(payload),
        });
        if (fallbackRes.ok) return fallbackRes.json();
      }
    } catch (e: any) {
      res = await fetch(`http://${host}:8011/api/maltrato/preview`, {
        method: 'POST',
        headers: this.getHeaders(token),
        body: JSON.stringify(payload),
      });
    }

    if (!res.ok) {
      const err = await res.json().catch(() => ({ message: 'Error al previsualizar escala de maltrato' }));
      throw new Error(err.message || err.detail || `Error HTTP ${res.status}`);
    }

    return res.json();
  }

  static async encolarTest(payload: TestPayload, token: string, idempotencyKey?: string): Promise<OperationResponse> {
    const host = getHost();
    const key = idempotencyKey || `idemp-maltrato-${Date.now()}-${Math.random().toString(36).substring(2, 9)}`;
    const url = `${API_BASE}/api/tests/maltrato/enqueue`;
    let res: Response;
    try {
      res = await fetch(url, {
        method: 'POST',
        headers: this.getHeaders(token, key),
        body: JSON.stringify(payload),
      });
      if (!res.ok) {
        const fallbackRes = await fetch(`http://${host}:8011/api/maltrato/enqueue`, {
          method: 'POST',
          headers: this.getHeaders(token, key),
          body: JSON.stringify(payload),
        });
        if (fallbackRes.ok) return fallbackRes.json();
      }
    } catch (e: any) {
      res = await fetch(`http://${host}:8011/api/maltrato/enqueue`, {
        method: 'POST',
        headers: this.getHeaders(token, key),
        body: JSON.stringify(payload),
      });
    }

    if (!res.ok) {
      const err = await res.json().catch(() => ({ message: 'Error al registrar evaluación de maltrato' }));
      throw new Error(err.message || err.detail || `Error HTTP ${res.status}`);
    }

    return res.json();
  }

  static async enviarEvaluacion(payload: TestPayload, token: string, idempotencyKey?: string): Promise<OperationResponse> {
    return this.encolarTest(payload, token, idempotencyKey);
  }

  static async rastrearOperacion(operationId: string, token: string): Promise<TrackResponse> {
    const host = getHost();
    const url = `${API_BASE}/api/tests/maltrato/track/${operationId}`;
    let res: Response;
    try {
      res = await fetch(url, {
        method: 'GET',
        headers: this.getHeaders(token),
      });
      if (!res.ok) {
        const fallbackRes = await fetch(`http://${host}:8011/api/maltrato/track/${operationId}`, {
          method: 'GET',
          headers: this.getHeaders(token),
        });
        if (fallbackRes.ok) return fallbackRes.json();
      }
    } catch (e: any) {
      res = await fetch(`http://${host}:8011/api/maltrato/track/${operationId}`, {
        method: 'GET',
        headers: this.getHeaders(token),
      });
    }

    if (!res.ok) {
      const err = await res.json().catch(() => ({ message: 'Error al rastrear operación' }));
      throw new Error(err.message || err.detail || `Error HTTP ${res.status}`);
    }

    return res.json();
  }

  static async obtenerDetalle(idTest: number, token: string): Promise<TestDetalleResponse> {
    const host = getHost();
    const url = `${API_BASE}/api/tests/maltrato/${idTest}`;
    let res: Response;
    try {
      res = await fetch(url, {
        method: 'GET',
        headers: this.getHeaders(token),
      });
      if (!res.ok) {
        const fallbackRes = await fetch(`http://${host}:8011/api/maltrato/${idTest}`, {
          method: 'GET',
          headers: this.getHeaders(token),
        });
        if (fallbackRes.ok) return fallbackRes.json();
      }
    } catch (e: any) {
      res = await fetch(`http://${host}:8011/api/maltrato/${idTest}`, {
        method: 'GET',
        headers: this.getHeaders(token),
      });
    }

    if (!res.ok) {
      const err = await res.json().catch(() => ({ message: 'Error al obtener detalle de la evaluación' }));
      throw new Error(err.message || err.detail || `Error HTTP ${res.status}`);
    }

    return res.json();
  }

  static async obtenerHistorial(idPaciente: string, token: string, page = 1, size = 50): Promise<HistorialItem[]> {
    const host = getHost();
    const pacienteSanitizado = (idPaciente && idPaciente.trim().length > 0) ? idPaciente.trim() : 'P-001';
    const url = `${API_BASE}/api/tests/maltrato/pacientes/${pacienteSanitizado}/historial?page=${page}&size=${size}`;
    let res: Response;

    try {
      res = await fetch(url, {
        method: 'GET',
        headers: this.getHeaders(token),
      });
      if (!res.ok) {
        const fallbackRes = await fetch(`http://${host}:8011/api/maltrato/pacientes/${pacienteSanitizado}/historial?page=${page}&size=${size}`, {
          method: 'GET',
          headers: this.getHeaders(token),
        });
        if (fallbackRes.ok) return fallbackRes.json();
      }
    } catch (e: any) {
      res = await fetch(`http://${host}:8011/api/maltrato/pacientes/${pacienteSanitizado}/historial?page=${page}&size=${size}`, {
        method: 'GET',
        headers: this.getHeaders(token),
      });
    }

    if (!res.ok) {
      const err = await res.json().catch(() => ({ message: 'Error al obtener historial del paciente' }));
      throw new Error(err.message || err.detail || `Error HTTP ${res.status}`);
    }

    return res.json();
  }

  static async obtenerInfoPaciente(idPaciente: string, token: string): Promise<PacienteInfo> {
    const host = getHost();
    const pacienteSanitizado = (idPaciente && idPaciente.trim().length > 0) ? idPaciente.trim() : 'P-001';
    const url = `${API_BASE}/api/tests/maltrato/paciente/${pacienteSanitizado}/info`;
    let res: Response;

    try {
      res = await fetch(url, {
        method: 'GET',
        headers: this.getHeaders(token),
      });
      if (!res.ok) {
        const fallbackRes = await fetch(`http://${host}:8011/api/maltrato/paciente/${pacienteSanitizado}/info`, {
          method: 'GET',
          headers: this.getHeaders(token),
        });
        if (fallbackRes.ok) return fallbackRes.json();
      }
    } catch (e: any) {
      res = await fetch(`http://${host}:8011/api/maltrato/paciente/${pacienteSanitizado}/info`, {
        method: 'GET',
        headers: this.getHeaders(token),
      });
    }

    if (!res.ok) {
      return {
        idPaciente: pacienteSanitizado,
        totalEvaluaciones: 0,
      };
    }

    return res.json();
  }
}

