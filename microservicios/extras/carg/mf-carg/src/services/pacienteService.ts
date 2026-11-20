import { PacienteDemografico } from '../types/carg.types';

function getPacientesApiBase(): string {
  if (typeof window !== 'undefined' && window.location) {
    const host = window.location.hostname || 'localhost';
    return `http://${host}:8085`;
  }
  return 'http://localhost:8085';
}

export class PacienteService {
  /**
   * Consulta los datos demográficos y antropométricos iniciales del paciente desde el servicio mock.
   * Permite precargar nombre y edad para mostrarlos en la Top Bar institucional.
   */
  static async obtenerPaciente(idPaciente: string): Promise<PacienteDemografico | null> {
    if (!idPaciente) return null;

    const apiBase = getPacientesApiBase();
    try {
      const res = await fetch(`${apiBase}/api/pacientes/${encodeURIComponent(idPaciente)}`, {
        method: 'GET',
        headers: {
          Accept: 'application/json',
        },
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
