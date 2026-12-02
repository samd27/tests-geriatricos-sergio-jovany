import { PacienteMockData } from '../types/frail.types';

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
   * Consulta datos demográficos y antropométricos del paciente desde el servicio mock.
   */
  public static async obtenerPaciente(idPaciente: string, token?: string): Promise<PacienteMockData | null> {
    if (!idPaciente) return null;

    const apiBase = getPacientesApiBase();
    const headers: Record<string, string> = { Accept: 'application/json' };
    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }
    try {
      const response = await fetch(`${apiBase}/api/pacientes/${encodeURIComponent(idPaciente)}`, {
        headers,
      });

      if (response.ok) {
        const data = await response.json();
        return {
          id: data.id || idPaciente,
          nombres: data.nombres || '',
          apellidoPaterno: data.apellidoPaterno || '',
          apellidoMaterno: data.apellidoMaterno || '',
          edad: data.edad || 75,
          peso: data.peso,
          estatura: data.estatura,
          updatedAt: data.updatedAt,
        };
      }
    } catch (e) {}

    // Fallback vía Reverse Proxy (puerto 80)
    try {
      const host = typeof window !== 'undefined' ? (window.location.hostname || 'localhost') : 'localhost';
      const response = await fetch(`http://${host}:80/api/pacientes/${encodeURIComponent(idPaciente)}`, {
        headers,
      });

      if (response.ok) {
        const data = await response.json();
        return {
          id: data.id || idPaciente,
          nombres: data.nombres || '',
          apellidoPaterno: data.apellidoPaterno || '',
          apellidoMaterno: data.apellidoMaterno || '',
          edad: data.edad || 75,
          peso: data.peso,
          estatura: data.estatura,
          updatedAt: data.updatedAt,
        };
      }
    } catch (e) {}

    return null;
  }
}
