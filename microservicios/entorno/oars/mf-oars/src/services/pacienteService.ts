export interface PacienteMockDataBase {
  idPaciente: string;
  nombreCompleto: string;
  edad: number;
  sexo: string;
  fechaNacimiento: string;
}

function getPacientesApiBase(): string {
  if (typeof window !== 'undefined' && window.location) {
    const host = window.location.hostname || 'localhost';
    return `http://${host}:8085`;
  }
  return 'http://localhost:8085';
}

export class PacienteService {
  /**
   * Consulta los datos demográficos del paciente desde el servicio mock.
   * Permite precargar nombre y edad para mostrarlos en la Top Bar institucional.
   */
  static async obtenerPaciente(idPaciente: string): Promise<PacienteMockDataBase | null> {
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

      const data: PacienteMockDataBase = await res.json();
      return data;
    } catch (err) {
      console.warn(`[PacienteService] No se pudo obtener paciente '${idPaciente}' desde ${apiBase}:`, err);
      return null;
    }
  }
}

