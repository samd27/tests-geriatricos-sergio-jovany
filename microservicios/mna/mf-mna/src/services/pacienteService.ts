import { PacienteMockData } from '../types/mna.types';

function getPacientesApiBase(): string {
  if (typeof window !== 'undefined' && window.location) {
    const host = window.location.hostname || 'localhost';
    return `http://${host}:8085`;
  }
  return 'http://localhost:8085';
}

export class PacienteService {
  /**
   * Consulta los datos demograficos y antropometricos iniciales del paciente desde el servicio mock.
   */
  static async obtenerPaciente(idPaciente: string): Promise<PacienteMockData | null> {
    if (!idPaciente) return null;

    const apiBase = getPacientesApiBase();
    try {
      const res = await fetch(`${apiBase}/api/pacientes/${encodeURIComponent(idPaciente)}`, {
        method: 'GET',
        headers: {
          'Accept': 'application/json',
        },
      });

      if (!res.ok) {
        if (res.status === 404) {
          console.info(`[PacienteService] Paciente '${idPaciente}' no encontrado en el mock.`);
          return null;
        }
        throw new Error(`Error HTTP ${res.status}`);
      }

      const data: PacienteMockData = await res.json();
      return data;
    } catch (err) {
      console.warn(`[PacienteService] No se pudo obtener paciente '${idPaciente}' desde ${apiBase}:`, err);
      return null;
    }
  }

  /**
   * Opcional: permite actualizar peso o estatura en el mock si se desea persistir el cambio en consulta.
   */
  static async actualizarMediciones(
    idPaciente: string,
    mediciones: { peso?: number; estatura?: number }
  ): Promise<PacienteMockData | null> {
    const apiBase = getPacientesApiBase();
    try {
      const res = await fetch(`${apiBase}/api/pacientes/${encodeURIComponent(idPaciente)}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(mediciones),
      });
      if (!res.ok) return null;
      return await res.json();
    } catch (err) {
      console.warn(`[PacienteService] Error al actualizar mediciones en el mock:`, err);
      return null;
    }
  }
}
