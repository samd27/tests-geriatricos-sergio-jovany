import { PacienteMockData } from '../types/mna.types';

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
   * Consulta los datos demograficos y antropometricos iniciales del paciente desde el servicio mock.
   */
  static async obtenerPaciente(idPaciente: string, token?: string): Promise<PacienteMockData | null> {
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
    mediciones: { peso?: number; estatura?: number },
    token?: string
  ): Promise<PacienteMockData | null> {
    const apiBase = getPacientesApiBase();
    const headers: Record<string, string> = { Accept: 'application/json' };
    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }
    try {
      const res = await fetch(`${apiBase}/api/pacientes/${encodeURIComponent(idPaciente)}`, {
        method: 'PUT',
        headers: { ...headers, 'Content-Type': 'application/json' },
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
