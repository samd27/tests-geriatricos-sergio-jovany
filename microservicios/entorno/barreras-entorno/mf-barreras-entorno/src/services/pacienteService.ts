import { PacienteMockData } from '../types/barreras.types';

function getPacientesApiBase(): string {
  if (typeof window !== 'undefined' && (window as any).__PACIENTES_API_BASE__) {
    return (window as any).__PACIENTES_API_BASE__;
  }
  if (typeof process !== 'undefined' && (process.env as any)?.REACT_APP_PACIENTES_API_BASE) {
    return (process.env as any).REACT_APP_PACIENTES_API_BASE;
  }
  return '';
}

export class PacienteService {
  /**
   * Consulta los datos demograficos y antropometricos iniciales del paciente.
   */
  static async obtenerPaciente(idPaciente: string, token?: string): Promise<PacienteMockData | null> {
    if (!idPaciente) return null;

    const apiBase = getPacientesApiBase();
    const headers: Record<string, string> = {
      Accept: 'application/json',
    };
    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }

    try {
      const res = await fetch(`${apiBase}/api/pacientes/${encodeURIComponent(idPaciente)}`, {
        method: 'GET',
        headers,
      });

      if (!res.ok) {
        if (res.status === 404) {
          return null;
        }
        throw new Error(`Error HTTP ${res.status}`);
      }

      const data: PacienteMockData = await res.json();
      return data;
    } catch (err) {
      console.warn(`[PacienteService] No se pudo obtener paciente '${idPaciente}':`, err);
      return null;
    }
  }
}
