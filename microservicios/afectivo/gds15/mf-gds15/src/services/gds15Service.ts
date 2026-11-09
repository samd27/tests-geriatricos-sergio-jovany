import {
  HistorialItem,
  OperationResponse,
  PacienteInfo,
  PreviewResponse,
  TestDetalleResponse,
  TestPayload,
  TrackResponse,
} from '../types/gds15.types';

const getHost = (): string => {
  if (typeof window !== 'undefined' && window.location?.hostname) {
    return window.location.hostname;
  }
  return 'localhost';
};

const getApiBase = (): string => {
  if (process.env.REACT_APP_API_BASE) return process.env.REACT_APP_API_BASE;
  return `http://${getHost()}:8000`;
};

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
    const host = getHost();
    const url = `${getApiBase()}/api/tests/gds15/preview`;

    try {
      const res = await fetch(url, {
        method: 'POST',
        headers: this.getHeaders(token),
        body: JSON.stringify(payload),
      });
      if (res.ok) return res.json();
    } catch (ignored) {}

    const fallbackRes = await fetch(`http://${host}:8007/api/gds15/preview`, {
      method: 'POST',
      headers: this.getHeaders(token),
      body: JSON.stringify(payload),
    });

    if (!fallbackRes.ok) {
      const err = await fallbackRes.json().catch(() => ({ message: 'Error al previsualizar test GDS-15' }));
      throw new Error(err.message || `Error HTTP ${fallbackRes.status}`);
    }

    return fallbackRes.json();
  }

  static async encolarTest(payload: TestPayload, token: string, idempotencyKey?: string): Promise<OperationResponse> {
    const host = getHost();
    const key = idempotencyKey || `idemp-gds15-${Date.now()}-${Math.random().toString(36).substring(2, 9)}`;
    const url = `${getApiBase()}/api/tests/gds15/enqueue`;

    try {
      const res = await fetch(url, {
        method: 'POST',
        headers: this.getHeaders(token, key),
        body: JSON.stringify(payload),
      });
      if (res.ok) return res.json();
    } catch (ignored) {}

    const fallbackRes = await fetch(`http://${host}:8007/api/gds15/enqueue`, {
      method: 'POST',
      headers: this.getHeaders(token, key),
      body: JSON.stringify(payload),
    });

    if (!fallbackRes.ok) {
      const err = await fallbackRes.json().catch(() => ({ message: 'Error al registrar test GDS-15' }));
      throw new Error(err.message || `Error HTTP ${fallbackRes.status}`);
    }

    return fallbackRes.json();
  }

  static async enviarEvaluacion(payload: TestPayload, token: string, idempotencyKey?: string): Promise<OperationResponse> {
    return this.encolarTest(payload, token, idempotencyKey);
  }

  static async rastrearOperacion(operationId: string, token: string): Promise<TrackResponse> {
    const host = getHost();
    const url = `${getApiBase()}/api/tests/gds15/track/${operationId}`;

    try {
      const res = await fetch(url, {
        method: 'GET',
        headers: this.getHeaders(token),
      });
      if (res.ok) return res.json();
    } catch (ignored) {}

    const fallbackRes = await fetch(`http://${host}:8007/api/gds15/track/${operationId}`, {
      method: 'GET',
      headers: this.getHeaders(token),
    });

    if (!fallbackRes.ok) {
      const err = await fallbackRes.json().catch(() => ({ message: 'Error al rastrear operacion' }));
      throw new Error(err.message || `Error HTTP ${fallbackRes.status}`);
    }

    return fallbackRes.json();
  }

  static async obtenerDetalle(idTest: number, token: string): Promise<TestDetalleResponse> {
    const host = getHost();
    const url = `${getApiBase()}/api/tests/gds15/${idTest}`;

    try {
      const res = await fetch(url, {
        method: 'GET',
        headers: this.getHeaders(token),
      });
      if (res.ok) return res.json();
    } catch (ignored) {}

    const fallbackRes = await fetch(`http://${host}:8007/api/gds15/${idTest}`, {
      method: 'GET',
      headers: this.getHeaders(token),
    });

    if (!fallbackRes.ok) {
      const err = await fallbackRes.json().catch(() => ({ message: 'Error al obtener detalle de la evaluacion' }));
      throw new Error(err.message || `Error HTTP ${fallbackRes.status}`);
    }

    return fallbackRes.json();
  }

  static async obtenerHistorial(idPaciente: string, token: string, page = 1, size = 50): Promise<HistorialItem[]> {
    const host = getHost();
    const pacienteSanitizado = (idPaciente && idPaciente.trim().length > 0) ? idPaciente.trim() : 'P-001';
    const url = `${getApiBase()}/api/tests/gds15/pacientes/${encodeURIComponent(pacienteSanitizado)}/historial?page=${page}&size=${size}`;
    let res: Response | undefined;

    try {
      res = await fetch(url, {
        method: 'GET',
        headers: this.getHeaders(token),
      });
      if (res.ok) {
        return res.json();
      }
    } catch (ignored) {}

    try {
      const fallbackUrl = `http://${host}:8007/api/gds15/pacientes/${encodeURIComponent(pacienteSanitizado)}/historial?page=${page}&size=${size}`;
      const fallbackRes = await fetch(fallbackUrl, {
        method: 'GET',
        headers: this.getHeaders(token),
      });
      if (fallbackRes.ok) {
        return fallbackRes.json();
      }
    } catch (ignored) {}

    if (res && !res.ok) {
      const err = await res.json().catch(() => ({ message: 'Error al obtener historial del paciente' }));
      throw new Error(err.message || `Error HTTP ${res.status}`);
    }

    throw new Error('No se pudo conectar con el servicio de GDS-15 para consultar el historial.');
  }

  static async obtenerInfoPaciente(idPaciente: string, token: string): Promise<PacienteInfo> {
    const host = getHost();
    const pacienteSanitizado = (idPaciente && idPaciente.trim().length > 0) ? idPaciente.trim() : 'P-001';
    const url = `${getApiBase()}/api/tests/gds15/paciente/${encodeURIComponent(pacienteSanitizado)}/info`;

    try {
      const res = await fetch(url, {
        method: 'GET',
        headers: this.getHeaders(token),
      });
      if (res.ok) return res.json();
    } catch (ignored) {}

    const fallbackRes = await fetch(`http://${host}:8007/api/gds15/paciente/${encodeURIComponent(pacienteSanitizado)}/info`, {
      method: 'GET',
      headers: this.getHeaders(token),
    });

    if (!fallbackRes.ok) {
      const err = await fallbackRes.json().catch(() => ({ message: 'Error al obtener informacion del paciente' }));
      throw new Error(err.message || `Error HTTP ${fallbackRes.status}`);
    }

    return fallbackRes.json();
  }
}
