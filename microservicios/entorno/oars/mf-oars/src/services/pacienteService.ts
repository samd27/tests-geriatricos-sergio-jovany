export interface PacienteMockDataBase {
  id: string;
  idPaciente?: string;
  nombres: string;
  apellidoPaterno: string;
  apellidoMaterno?: string;
  nombreCompleto: string;
  edad: number;
  sexo?: string;
  fechaNacimiento?: string;
  peso?: number;
  estatura?: number;
}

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
   * Consulta los datos demográficos del paciente desde el servicio mock.
   * Precarga nombre y edad para mostrarlos en la Top Bar institucional y el formulario.
   */
  static async obtenerPaciente(idPaciente: string, token?: string): Promise<PacienteMockDataBase | null> {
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

      if (res.ok) {
        const raw = await res.json();
        const nombreCompleto = `${raw.nombres || ''} ${raw.apellidoPaterno || ''} ${raw.apellidoMaterno || ''}`.trim() || raw.nombreCompleto || idPaciente;
        return {
          id: raw.id || idPaciente,
          idPaciente: raw.id || idPaciente,
          nombres: raw.nombres || '',
          apellidoPaterno: raw.apellidoPaterno || '',
          apellidoMaterno: raw.apellidoMaterno || '',
          nombreCompleto,
          edad: Number(raw.edad) || 76,
          sexo: raw.sexo || (raw.nombres?.toLowerCase().endsWith('a') ? 'Femenino' : 'Masculino'),
          peso: raw.peso,
          estatura: raw.estatura,
        };
      }
    } catch (err) {
      console.warn(`[PacienteService] No se pudo conectar a ${apiBase}, usando datos precargados locales:`, err);
    }
    return null;
  }
}


