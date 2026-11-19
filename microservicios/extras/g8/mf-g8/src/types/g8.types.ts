export type NivelRiesgoG8 = 'NO_VULNERABLE' | 'VULNERABLE';

export interface OpcionRespuestaG8 {
  valor: number;
  etiqueta: string;
  descripcion?: string;
}

export interface PreguntaG8Config {
  id: string;
  numero: number;
  codigo: string;
  titulo: string;
  instruccion?: string;
  opciones: OpcionRespuestaG8[];
}

export interface ResultadoClinicoG8 {
  puntuacionTotal: number; // 0.0 a 17.0
  vulnerable: boolean;    // true si <= 14.0
  nivelRiesgo: NivelRiesgoG8;
  clasificacionClinica: string;
  descripcionClinica: string;
  requiereVgiCompleta: boolean;
  respuestasPorPregunta?: Record<string, number>;
  observaciones?: string;
}

export interface G8RequestDTO {
  idPaciente: string;
  idGeriatra: string;
  respuestas: Record<string, number>;
  observaciones?: string;
}

export interface G8PreviewResponseDTO {
  resultado: ResultadoClinicoG8;
  interpretacion: string;
  descripcion: string;
}

export interface OperationResponseDTO {
  estado: string;
  idOperacion: string;
  analisis: G8PreviewResponseDTO;
}

export interface OperationStatusResponseDTO {
  estado: 'received' | 'processing' | 'done' | 'failed';
  error?: string;
  idOperacion: string;
  idTest?: number;
  folio?: string;
  numeroEvaluacion?: number;
}

export interface HistorialItemDTO {
  idTest: number;
  folio?: string;
  numeroEvaluacion?: number;
  idPaciente: string;
  idGeriatra: string;
  fechaCreacion: string;
  puntuacionTotal: number;
  vulnerable: boolean;
  nivelRiesgo: NivelRiesgoG8;
  clasificacionClinica: string;
  descripcionClinica?: string;
}

export interface TestDetalleResponseDTO {
  idTest: number;
  folio?: string;
  numeroEvaluacion?: number;
  idPaciente: string;
  idGeriatra: string;
  fechaCreacion: string;
  puntuacionTotal: number;
  vulnerable: boolean;
  nivelRiesgo: NivelRiesgoG8;
  clasificacionClinica: string;
  descripcionClinica?: string;
  observaciones?: string;
  respuestas?: Record<string, number>;
}

export interface PacienteData {
  id: string;
  nombres: string;
  apellidoPaterno: string;
  apellidoMaterno?: string;
  edad: number;
}
