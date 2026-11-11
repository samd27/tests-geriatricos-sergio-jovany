import { PacienteMockData } from '../types/frail.types';

function getPacientesApiBase(): string {
  if (typeof window !== 'undefined' && window.location) {
    const host = window.location.hostname || 'localhost';
    return `http://${host}:8085`;
  }
  return 'http://localhost:8085';
}

export class PacienteService {
  /**
   * Consulta datos demográficos y antropométricos del paciente desde el servicio mock.
   */
  public static async obtenerPaciente(idPaciente: string): Promise<PacienteMockData | null> {
    if (!idPaciente) return null;

    const apiBase = getPacientesApiBase();
    try {
      const response = await fetch(`${apiBase}/api/pacientes/${encodeURIComponent(idPaciente)}`, {
        headers: { Accept: 'application/json' },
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
        headers: { Accept: 'application/json' },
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
