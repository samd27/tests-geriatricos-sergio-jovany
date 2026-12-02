import { PacienteDemografico } from '../types/carg.types';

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
   * Consulta los datos demográficos y antropométricos iniciales del paciente desde el servicio mock.
   * Permite precargar nombre y edad para mostrarlos en la Top Bar institucional.
   */
  static async obtenerPaciente(idPaciente: string, token?: string): Promise<PacienteDemografico | null> {
    if (!idPaciente) return null;

    const apiBase = getPacientesApiBase();
    const headers: Record<string, string> = { Accept: 'application/json' };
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
          console.info(`[PacienteService] Paciente '${idPaciente}' no encontrado en el mock.`);
          return null;
        }
        throw new Error(`Error HTTP ${res.status}`);
      }

      const data = await res.json();
      return {
        idPaciente: data.idPaciente || idPaciente,
        nombreCompleto: data.nombreCompleto || `${data.nombre || ''} ${data.primerApellido || ''}`.trim(),
        edad: data.edad || 76,
        sexo: data.sexo || 'Desconocido',
        fechaNacimiento: data.fechaNacimiento || '',
      };
    } catch (err) {
      console.warn(`[PacienteService] No se pudo obtener paciente '${idPaciente}' desde ${apiBase}:`, err);
      return null;
    }
  }
}
