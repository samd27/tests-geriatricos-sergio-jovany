export interface PacienteMockDataBase {
  id: string;
  idPaciente: string;
  nombres: string;
  apellidoPaterno: string;
  apellidoMaterno?: string;
  nombreCompleto: string;
  edad: number;
  sexo: string;
  fechaNacimiento?: string;
}

function getPacientesApiBase(): string {
  if (typeof window !== 'undefined' && window.location) {
    const host = window.location.hostname || 'localhost';
    return `http://${host}:8085`;
  }
  return 'http://localhost:8085';
}

export class PacienteService {
  static async obtenerPaciente(idPaciente: string): Promise<PacienteMockDataBase | null> {
    if (!idPaciente) return null;

    const apiBase = getPacientesApiBase();
    try {
      const res = await fetch(`${apiBase}/api/pacientes/${encodeURIComponent(idPaciente)}`, {
        method: 'GET',
        headers: { Accept: 'application/json' },
      });

      if (res.ok) {
        const raw = await res.json();
        const nombreCompleto =
          `${raw.nombres || ''} ${raw.apellidoPaterno || ''} ${raw.apellidoMaterno || ''}`.trim() ||
          raw.nombreCompleto ||
          idPaciente;
        return {
          id: raw.id || idPaciente,
          idPaciente: raw.id || idPaciente,
          nombres: raw.nombres || '',
          apellidoPaterno: raw.apellidoPaterno || '',
          apellidoMaterno: raw.apellidoMaterno || '',
          nombreCompleto,
          edad: Number(raw.edad) || 76,
          sexo: raw.sexo || (raw.nombres?.toLowerCase().endsWith('a') ? 'Femenino' : 'Masculino'),
        };
      }
    } catch (err) {
      console.warn(`[PacienteService] No se pudo conectar a ${apiBase}, usando respaldo local:`, err);
    }

    return {
      id: idPaciente,
      idPaciente,
      nombres: 'Juan',
      apellidoPaterno: 'Pérez',
      apellidoMaterno: 'González',
      nombreCompleto: 'Juan Pérez González',
      edad: 76,
      sexo: 'Masculino',
    };
  }
}
